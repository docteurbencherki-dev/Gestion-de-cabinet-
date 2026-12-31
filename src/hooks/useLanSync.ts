import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  getApiBaseUrl, 
  setApiBaseUrl, 
  cleanServerAddress, 
  testServerReachability,
  SANED_LAN_SERVER_KEY 
} from '../lib/apiConfig';

export interface ConnectedPeer {
  id: string;
  ip: string;
  deviceType: string;
  deviceName: string;
  connectedAt: string;
  lastSeen: string;
}

export interface LanNetworkInfo {
  success: boolean;
  ip: string;
  port: number;
  url: string;
  activePeersCount: number;
  peers: ConnectedPeer[];
  serverTime: string;
  pairingToken: string;
  status: string;
}

export function useLanSync() {
  const [networkInfo, setNetworkInfo] = useState<LanNetworkInfo | null>(null);
  const [peers, setPeers] = useState<ConnectedPeer[]>([]);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState<string>(() => {
    return getApiBaseUrl();
  });

  const socketRef = useRef<Socket | null>(null);

  // Synchroniser l'état local si un événement 'saned:server-changed' est émis
  useEffect(() => {
    const handleServerChange = (e: any) => {
      const newUrl = e.detail?.url || getApiBaseUrl();
      setServerUrl(newUrl);
    };

    window.addEventListener('saned:server-changed', handleServerChange);
    return () => {
      window.removeEventListener('saned:server-changed', handleServerChange);
    };
  }, []);

  // Fetch local network info from current server
  const refreshNetworkInfo = useCallback(async () => {
    try {
      setIsLoading(true);
      const targetUrl = serverUrl.replace(/\/+$/, '');
      const res = await fetch(`${targetUrl}/api/network/info`);
      if (res.ok) {
        const data = await res.json();
        setNetworkInfo(data);
        if (data.peers) setPeers(data.peers);
        setIsConnected(true);
      } else {
        // Fallback to /api/local-ip if /api/network/info is not yet available
        const ipRes = await fetch(`${targetUrl}/api/local-ip`);
        if (ipRes.ok) {
          const ipData = await ipRes.json();
          const port = window.location.port ? parseInt(window.location.port, 10) : 3000;
          setNetworkInfo({
            success: true,
            ip: ipData.ip || 'localhost',
            port,
            url: `http://${ipData.ip || 'localhost'}:${port}`,
            activePeersCount: 1,
            peers: [],
            serverTime: new Date().toISOString(),
            pairingToken: '',
            status: 'active'
          });
          setIsConnected(true);
        }
      }
    } catch (err) {
      console.warn("Impossible de récupérer les informations réseau LAN:", err);
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, [serverUrl]);

  // Measure latency (ping/pong)
  const measurePing = useCallback((): Promise<number | null> => {
    return new Promise((resolve) => {
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        const start = performance.now();
        fetch(`${serverUrl.replace(/\/+$/, '')}/api/local-ip`)
          .then((r) => {
            if (r.ok) {
              const diff = Math.round(performance.now() - start);
              setLatencyMs(diff);
              resolve(diff);
            } else {
              setLatencyMs(null);
              resolve(null);
            }
          })
          .catch(() => {
            setLatencyMs(null);
            resolve(null);
          });
        return;
      }

      const start = Date.now();
      const onPong = (data: any) => {
        socket.off('lan:pong', onPong);
        const elapsed = Date.now() - (data?.clientTime || start);
        setLatencyMs(elapsed);
        resolve(elapsed);
      };

      socket.once('lan:pong', onPong);
      socket.emit('lan:ping', { time: start });

      setTimeout(() => {
        socket.off('lan:pong', onPong);
        resolve(null);
      }, 3000);
    });
  }, [serverUrl]);

  // Update custom server URL (e.g. when connecting phone to PC IP)
  const saveCustomServerUrl = useCallback((url: string) => {
    const cleanUrl = cleanServerAddress(url);
    setApiBaseUrl(cleanUrl);
    setServerUrl(cleanUrl);
  }, []);

  const resetToDefaultServer = useCallback(() => {
    setApiBaseUrl(null);
    setServerUrl(window.location.origin);
  }, []);

  // Tester la connexion vers une URL spécifique
  const testConnection = useCallback(async (targetUrl: string) => {
    const formatted = cleanServerAddress(targetUrl);
    return await testServerReachability(formatted);
  }, []);

  // Set up socket listener for LAN peer updates
  useEffect(() => {
    refreshNetworkInfo();

    const hasCustomServer =
      typeof window !== 'undefined' && Boolean(window.localStorage.getItem(SANED_LAN_SERVER_KEY));
    if (import.meta.env.VITE_STATIC_PAGES_MODE === 'true' && !hasCustomServer) {
      return;
    }

    const targetUrl = serverUrl.replace(/\/+$/, '');
    const socket = io(targetUrl, {
      reconnectionAttempts: 5,
      timeout: 4000,
      query: {
        deviceName: typeof navigator !== 'undefined' && navigator.userAgent.includes('Mobile') ? 'Smartphone' : 'Poste Médecin',
        deviceType: typeof navigator !== 'undefined' && navigator.userAgent.includes('Mobile') ? 'mobile' : 'desktop'
      }
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      measurePing();
      socket.emit('lan:register', {
        deviceName: typeof navigator !== 'undefined' && navigator.userAgent.includes('Mobile') ? 'Smartphone' : 'Poste Médecin',
        deviceType: typeof navigator !== 'undefined' && navigator.userAgent.includes('Mobile') ? 'mobile' : 'desktop'
      });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      setLatencyMs(null);
    });

    socket.on('lan:peers-updated', (updatedPeers: ConnectedPeer[]) => {
      setPeers(updatedPeers);
      setNetworkInfo((prev) => prev ? {
        ...prev,
        activePeersCount: updatedPeers.length,
        peers: updatedPeers
      } : null);
    });

    return () => {
      socket.disconnect();
    };
  }, [serverUrl, refreshNetworkInfo, measurePing]);

  // Trigger manual full sync
  const triggerFullSync = useCallback(async (): Promise<{ success: boolean; count?: number }> => {
    setSyncState('syncing');
    return new Promise((resolve) => {
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        // Fallback to REST
        fetch(`${serverUrl.replace(/\/+$/, '')}/api/patients`)
          .then((r) => r.json())
          .then((data) => {
            setSyncState('synced');
            setLastSyncTime(new Date().toLocaleTimeString('fr-FR'));
            setTimeout(() => setSyncState('idle'), 3000);
            resolve({ success: true, count: Array.isArray(data) ? data.length : 0 });
          })
          .catch((err) => {
            console.error("Échec de synchronisation:", err);
            setSyncState('error');
            setTimeout(() => setSyncState('idle'), 3000);
            resolve({ success: false });
          });
        return;
      }

      const onSyncResponse = (res: any) => {
        socket.off('lan:full-sync-response', onSyncResponse);
        if (res?.success) {
          setSyncState('synced');
          setLastSyncTime(new Date().toLocaleTimeString('fr-FR'));
          setTimeout(() => setSyncState('idle'), 3000);
          resolve({ success: true, count: res?.patients?.length || 0 });
        } else {
          setSyncState('error');
          setTimeout(() => setSyncState('idle'), 3000);
          resolve({ success: false });
        }
      };

      socket.once('lan:full-sync-response', onSyncResponse);
      socket.emit('lan:full-sync-request');

      setTimeout(() => {
        socket.off('lan:full-sync-response', onSyncResponse);
        resolve({ success: false });
      }, 5000);
    });
  }, [serverUrl]);

  // Broadcast any entity change
  const broadcastSyncPush = useCallback((entity: string, action: string, data: any) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('lan:sync-push', {
        entity,
        action,
        data,
        timestamp: new Date().toISOString()
      });
    }
  }, []);

  return {
    networkInfo,
    peers,
    latencyMs,
    isConnected,
    isLoading,
    syncState,
    lastSyncTime,
    serverUrl,
    isCustomServer: (typeof window !== 'undefined' ? localStorage.getItem(SANED_LAN_SERVER_KEY) : null) !== null,
    refreshNetworkInfo,
    measurePing,
    saveCustomServerUrl,
    resetToDefaultServer,
    triggerFullSync,
    broadcastSyncPush,
    testConnection,
  };
}

