import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Wifi, 
  QrCode, 
  Smartphone, 
  Monitor, 
  RefreshCw, 
  Copy, 
  Check, 
  Camera, 
  CameraOff, 
  Radio, 
  ShieldCheck, 
  Info, 
  Zap, 
  Laptop,
  CheckCircle2,
  AlertTriangle,
  X,
  Loader2,
  HelpCircle,
  ArrowRight,
  RotateCcw,
  Server
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import jsQR from 'jsqr';
import { useLanSync, ConnectedPeer } from '../hooks/useLanSync';
import { cleanServerAddress } from '../lib/apiConfig';

interface LanSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInline?: boolean;
  forcedMode?: 'server' | 'client';
}

interface ConnectionFeedback {
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
  latencyMs?: number;
  url?: string;
  details?: string;
}

export default function LanSyncModal({ isOpen, onClose, isInline = false, forcedMode }: LanSyncModalProps) {
  const {
    networkInfo,
    peers,
    latencyMs,
    isConnected,
    isLoading,
    syncState,
    lastSyncTime,
    serverUrl,
    isCustomServer,
    refreshNetworkInfo,
    measurePing,
    saveCustomServerUrl,
    resetToDefaultServer,
    triggerFullSync,
    testConnection
  } = useLanSync();

  const [activeTab, setActiveTab] = useState<'server' | 'client'>(() => {
    if (forcedMode) return forcedMode;
    const isMobile = typeof navigator !== 'undefined' && (/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth < 768);
    return isMobile ? 'client' : 'server';
  });

  useEffect(() => {
    if (forcedMode) {
      setActiveTab(forcedMode);
    }
  }, [forcedMode]);
  const [copied, setCopied] = useState(false);
  const [manualIp, setManualIp] = useState('');
  const [manualPort, setManualPort] = useState('3000');
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectFeedback, setConnectFeedback] = useState<ConnectionFeedback | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState<string | null>(null);
  const [isFacingBack, setIsFacingBack] = useState(true);

  // Initialisation des champs avec le serveur actuellement configuré
  useEffect(() => {
    if (serverUrl && isCustomServer) {
      try {
        const clean = serverUrl.replace(/^https?:\/\//i, '');
        const parts = clean.split(':');
        if (parts[0]) setManualIp(parts[0]);
        if (parts[1]) setManualPort(parts[1]);
      } catch (e) {}
    }
  }, [serverUrl, isCustomServer]);

  // Camera scanner references
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Host URL calculation
  const hostIp = networkInfo?.ip || 'localhost';
  const hostPort = networkInfo?.port || 3000;
  const directAccessUrl = `http://${hostIp}:${hostPort}`;

  // Copy to clipboard
  const handleCopyUrl = () => {
    navigator.clipboard.writeText(directAccessUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Stop camera stream safely
  const stopScanner = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsScanning(false);
  }, []);

  // Tester et appliquer une URL serveur avec retour visuel complet
  const applyAndTestServer = useCallback(async (targetUrl: string) => {
    setIsConnecting(true);
    setConnectFeedback(null);

    const formattedUrl = cleanServerAddress(targetUrl);
    const testResult = await testConnection(formattedUrl);

    setIsConnecting(false);

    if (testResult.success) {
      saveCustomServerUrl(formattedUrl);
      setConnectFeedback({
        type: 'success',
        title: 'Connexion établie avec succès !',
        message: 'Votre terminal est désormais synchronisé avec l\'ordinateur principal.',
        latencyMs: testResult.latencyMs,
        url: formattedUrl
      });
      // Rapatriement automatique des données
      triggerFullSync();
    } else {
      setConnectFeedback({
        type: 'error',
        title: 'Impossible de joindre le PC',
        message: testResult.error || 'Délai d\'attente dépassé sans réponse du serveur.',
        details: 'Vérifiez que le PC et votre téléphone sont connectés au même réseau Wi-Fi local et que le programme est en cours d\'exécution sur le PC.',
        url: formattedUrl
      });
    }
  }, [cleanServerAddress, testConnection, saveCustomServerUrl, triggerFullSync]);

  // Frame processing loop for QR scanner
  const scanLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) {
      animationFrameRef.current = requestAnimationFrame(scanLoop);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      animationFrameRef.current = requestAnimationFrame(scanLoop);
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'dontInvert',
    });

    if (code && code.data) {
      try {
        const detected = code.data.trim();
        setScanSuccess(detected);
        stopScanner();

        // Extraire l'IP et le port
        applyAndTestServer(detected);
      } catch (e) {
        console.error("Erreur de décodage QR:", e);
      }
      return;
    }

    animationFrameRef.current = requestAnimationFrame(scanLoop);
  }, [applyAndTestServer, stopScanner]);

  // Start camera stream
  const startScanner = async () => {
    setScanError(null);
    setScanSuccess(null);
    setConnectFeedback(null);
    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: isFacingBack ? { ideal: 'environment' } : { ideal: 'user' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setIsScanning(true);
        animationFrameRef.current = requestAnimationFrame(scanLoop);
      }
    } catch (err: any) {
      console.error("Erreur accès caméra:", err);
      setScanError("Impossible d'accéder à la caméra. Vérifiez les autorisations de votre navigateur ou utilisez la saisie manuelle ci-contre.");
      setIsScanning(false);
    }
  };

  // Flip camera
  const toggleCameraDirection = () => {
    setIsFacingBack((prev) => !prev);
    if (isScanning) {
      stopScanner();
      setTimeout(startScanner, 200);
    }
  };

  // Cleanup on unmount or tab switch
  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, [stopScanner]);

  // Handle manual IP connection
  const handleConnectManual = (e: React.FormEvent) => {
    e.preventDefault();
    setConnectFeedback(null);

    const rawIp = manualIp.trim();
    if (!rawIp) {
      setConnectFeedback({
        type: 'error',
        title: 'Adresse IP manquante',
        message: 'Veuillez saisir l\'adresse IP de votre PC (ex: 192.168.100.2 ou l\'adresse affichée sur l\'écran de votre ordinateur).'
      });
      return;
    }

    const targetUrl = cleanServerAddress(rawIp, manualPort || '3000');
    applyAndTestServer(targetUrl);
  };

  // Bouton de pré-remplissage avec l'IP détectée du serveur
  const handleUseDetectedIp = () => {
    if (networkInfo?.ip && networkInfo.ip !== 'localhost' && networkInfo.ip !== '127.0.0.1') {
      setManualIp(networkInfo.ip);
      setManualPort(String(networkInfo.port || 3000));
    }
  };

  if (!isOpen && !isInline) return null;

  const content = (
    <div className={isInline ? "w-full flex flex-col space-y-5" : "flex flex-col h-full bg-slate-50/50"}>
      {/* Top Banner & Mode Switcher (modal uniquement) */}
      <div className={isInline ? "w-full" : "p-6 bg-white border-b border-slate-200"}>
        {!isInline && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2.5">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black ${
                  activeTab === 'server'
                    ? 'bg-blue-500/10 text-blue-600'
                    : 'bg-indigo-500/10 text-indigo-600'
                }`}>
                  {activeTab === 'server' ? (
                    <Monitor size={22} className="stroke-[2.5]" />
                  ) : (
                    <Smartphone size={22} className="stroke-[2.5]" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                    {activeTab === 'server'
                      ? 'Poste Principal (PC)'
                      : 'Terminal Mobile / Scanner'}
                    <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border bg-emerald-50 text-emerald-600 border-emerald-200">
                      Sans Internet Requis
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {activeTab === 'server'
                      ? 'Générez le QR Code et gérez les smartphones et tablettes connectés au serveur local.'
                      : 'Scannez le QR Code affiché sur l\'écran de votre ordinateur ou entrez son adresse IP.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Tab Selector - Masqué si un mode est expressément forcé */}
            {!forcedMode && (
              <div className="flex flex-wrap items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 self-start sm:self-auto gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('server');
                    stopScanner();
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'server'
                      ? 'bg-white text-blue-600 shadow-sm border border-slate-200/60'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Monitor size={15} />
                  Poste Local (PC)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('client')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'client'
                      ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/60'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Smartphone size={15} />
                  Terminal Mobile
                </button>
              </div>
            )}
          </div>
        )}

        {/* Connection Status Cards adaptées au mode */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {activeTab === 'server' ? (
            <>
              <div className="p-3.5 bg-white border border-slate-200/90 shadow-2xs rounded-2xl">
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                  Statut du Serveur
                </span>
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                  <span className="text-xs font-black text-slate-800">
                    {isConnected ? 'Opérationnel' : 'Hors Ligne'}
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-white border border-slate-200/90 shadow-2xs rounded-2xl">
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                  Adresse IP Locale
                </span>
                <span className="text-xs font-black font-mono text-blue-600">
                  {networkInfo?.ip ? `${networkInfo.ip}:${networkInfo.port}` : 'Détection en cours...'}
                </span>
              </div>

              <div className="p-3.5 bg-white border border-slate-200/90 shadow-2xs rounded-2xl">
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                  Appareils Connectés
                </span>
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Radio size={14} className="text-emerald-500" />
                  {peers.length} appareil(s) actif(s)
                </span>
              </div>

              <div className="p-3.5 bg-white border border-slate-200/90 shadow-2xs rounded-2xl">
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                  Latence LAN
                </span>
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Zap size={14} className={latencyMs !== null ? 'text-amber-500' : 'text-slate-300'} />
                  {latencyMs !== null ? `${latencyMs} ms` : '—'}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="p-3.5 bg-white border border-slate-200/90 shadow-2xs rounded-2xl">
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                  Liaison au PC
                </span>
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                  <span className="text-xs font-black text-slate-800">
                    {isConnected ? 'Connecté au PC' : 'Non Connecté'}
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-white border border-slate-200/90 shadow-2xs rounded-2xl">
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                  Serveur PC Actif
                </span>
                <span className="text-xs font-black font-mono text-indigo-600 truncate block" title={serverUrl}>
                  {serverUrl ? serverUrl.replace(/^https?:\/\//i, '') : (networkInfo?.ip ? `${networkInfo.ip}:3000` : 'En attente')}
                </span>
              </div>

              <div className="p-3.5 bg-white border border-slate-200/90 shadow-2xs rounded-2xl">
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                  Synchronisation
                </span>
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <RefreshCw size={14} className={syncState === 'syncing' ? 'animate-spin text-blue-600' : 'text-emerald-500'} />
                  {syncState === 'syncing' ? 'En cours...' : 'Prêt'}
                </span>
              </div>

              <div className="p-3.5 bg-white border border-slate-200/90 shadow-2xs rounded-2xl">
                <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                  Latence LAN
                </span>
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Zap size={14} className={latencyMs !== null ? 'text-amber-500' : 'text-slate-300'} />
                  {latencyMs !== null ? `${latencyMs} ms` : '—'}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Tab Content */}
      <div className={isInline ? "w-full" : "p-6 flex-1 overflow-y-auto"}>
        {activeTab === 'server' ? (
          /* =========================================================================
             PANEL A: POSTE PRINCIPAL (PC) - AFFICHAGE DU QR CODE POUR LES APPAREILS
             ========================================================================= */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: QR Code & Direct Link */}
            <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col items-center text-center">
              <div className="w-full flex items-center justify-between mb-4">
                <span className="text-xs font-black text-slate-400 uppercase tracking-wider">
                  Appairage Instantané
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200">
                  QR Code Actif
                </span>
              </div>

              {/* QR Code Container */}
              <div className="p-4 bg-white border-2 border-slate-100 rounded-3xl shadow-inner my-2">
                <QRCodeSVG
                  value={directAccessUrl}
                  size={200}
                  level="M"
                  includeMargin={true}
                  className="rounded-xl"
                />
              </div>

              <p className="text-xs text-slate-500 font-medium mt-3 max-w-xs">
                Scannez ce code avec l'appareil photo de votre smartphone ou tablette pour le connecter instantanément.
              </p>

              {/* Direct Access Box */}
              <div className="w-full mt-4 p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                <div className="text-left overflow-hidden mr-2">
                  <span className="text-[9px] font-black uppercase text-slate-400 block">Lien d'accès local :</span>
                  <span className="text-xs font-mono font-bold text-slate-800 truncate block">
                    {directAccessUrl}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-blue-600 hover:border-blue-300 transition-colors shadow-sm shrink-0"
                  title="Copier le lien"
                >
                  {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                </button>
              </div>

              <button
                type="button"
                onClick={() => refreshNetworkInfo()}
                className="mt-3 text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1.5 cursor-pointer py-1"
              >
                <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
                Actualiser l'adresse réseau
              </button>
            </div>

            {/* Right Column: Instructions & Connected Devices */}
            <div className="lg:col-span-7 space-y-6">
              {/* How it works card */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <h4 className="text-sm font-black text-slate-800 mb-3 flex items-center gap-2">
                  <ShieldCheck size={18} className="text-emerald-600" />
                  Fonctionnement Réseau Local (100% Autonome)
                </h4>
                <div className="space-y-2.5 text-xs text-slate-600 leading-relaxed font-medium">
                  <div className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">1</div>
                    <p>Connectez le PC et votre smartphone au même modem Wi-Fi (même sans ligne Internet active).</p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">2</div>
                    <p>Sur votre smartphone, ouvrez Saned Clinic puis allez dans <strong>Passerelle LAN &gt; Terminal Mobile</strong>.</p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">3</div>
                    <p>Scannez le QR Code ci-contre ou saisissez l'adresse IP <strong className="font-mono text-blue-600">{networkInfo?.ip || '192.168.x.x'}</strong>.</p>
                  </div>
                </div>
              </div>

              {/* Active Peers List */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Laptop size={18} className="text-purple-600" />
                    <h4 className="text-sm font-black text-slate-800">
                      Terminaux & Téléphones Connectés en Direct
                    </h4>
                  </div>
                  <span className="text-[11px] font-black text-purple-700 bg-purple-50 px-2.5 py-1 rounded-xl border border-purple-200">
                    {peers.length} en ligne
                  </span>
                </div>

                {/* Connected Peers list */}
                <div className="space-y-2.5 max-h-56 overflow-y-auto">
                  {peers.length > 0 ? (
                    peers.map((peer, idx) => (
                      <div
                        key={`${peer.id || "peer"}-${idx}`}
                        className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between hover:border-slate-300 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                            {peer.deviceType === 'mobile' ? <Smartphone size={18} /> : <Laptop size={18} />}
                          </div>
                          <div>
                            <div className="text-xs font-black text-slate-800 flex items-center gap-2">
                              {peer.deviceName || 'Terminal Mobile'}
                              <span className="text-[9px] font-bold text-slate-400">ID: {peer.id.substring(0, 5)}</span>
                            </div>
                            <div className="text-[10px] font-mono text-slate-500">
                              IP: {peer.ip} • Connecté à {new Date(peer.connectedAt).toLocaleTimeString('fr-FR')}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] font-black text-emerald-600 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            En Ligne
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 bg-slate-50/50 border border-dashed border-slate-200 rounded-2xl text-center text-xs text-slate-500 font-medium">
                      En attente de connexion de votre premier smartphone ou terminal...
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* =========================================================================
             PANEL B: TERMINAL MOBILE / SCANNER (SUR LE SMARTPHONE OU TABLETTE)
             ========================================================================= */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Live Camera Scanner */}
            <div className="lg:col-span-6 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Camera size={18} className="text-blue-600" />
                  <h4 className="text-sm font-black text-slate-800">
                    Scanner de Caméra Intégré
                  </h4>
                </div>
                {isScanning && (
                  <button
                    type="button"
                    onClick={toggleCameraDirection}
                    className="text-[11px] font-bold text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors"
                  >
                    Changer d'objectif
                  </button>
                )}
              </div>

              {/* Scanner Viewport */}
              <div className="relative w-full aspect-square max-w-sm mx-auto bg-slate-900 rounded-3xl overflow-hidden flex items-center justify-center border-2 border-slate-200">
                <video
                  ref={videoRef}
                  className={`w-full h-full object-cover ${isScanning ? 'block' : 'hidden'}`}
                />
                <canvas ref={canvasRef} className="hidden" />

                {!isScanning && (
                  <div className="p-6 text-center text-white/80 space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-white/10 mx-auto flex items-center justify-center text-white">
                      <Camera size={28} />
                    </div>
                    <div className="text-xs font-black text-white">
                      Caméra inactive
                    </div>
                    <p className="text-[11px] text-white/60 max-w-xs">
                      Activez la caméra pour scanner le QR Code affiché sur l'écran de votre ordinateur.
                    </p>
                  </div>
                )}

                {/* Target overlay reticle during active scan */}
                {isScanning && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-52 h-52 border-2 border-blue-400/90 rounded-2xl relative shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
                      <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-blue-500 rounded-tl -mt-1 -ml-1" />
                      <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-blue-500 rounded-tr -mt-1 -mr-1" />
                      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-blue-500 rounded-bl -mb-1 -ml-1" />
                      <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-blue-500 rounded-br -mb-1 -mr-1" />
                      <div className="w-full h-0.5 bg-blue-400 absolute top-1/2 left-0 animate-bounce opacity-70" />
                    </div>
                  </div>
                )}
              </div>

              {scanError && (
                <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 font-bold flex items-center gap-2">
                  <AlertTriangle size={16} className="shrink-0" />
                  {scanError}
                </div>
              )}

              {scanSuccess && (
                <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 font-bold flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                  <span>Code QR détecté : <strong>{scanSuccess}</strong></span>
                </div>
              )}

              <div className="mt-4 flex gap-2">
                {!isScanning ? (
                  <button
                    type="button"
                    onClick={startScanner}
                    className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95"
                  >
                    <Camera size={16} />
                    Démarrer le Scanner de Caméra
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopScanner}
                    className="flex-1 py-3 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95"
                  >
                    <CameraOff size={16} />
                    Arrêter la Caméra
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Manual Setup & Force Sync */}
            <div className="lg:col-span-6 space-y-6">
              {/* Manual IP input card */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-2 text-slate-800 font-black text-sm mb-2">
                  <Monitor size={18} className="text-slate-600" />
                  Saisie Manuelle de l'Adresse IP du PC
                </div>
                <p className="text-xs text-slate-500 font-medium mb-4">
                  Saisissez l'adresse IP affichée sur l'écran de votre ordinateur (onglet <strong>Poste Principal PC</strong>).
                </p>

                {/* Pre-fill suggestion pill if detected */}
                {networkInfo?.ip && networkInfo.ip !== 'localhost' && networkInfo.ip !== '127.0.0.1' && (
                  <div className="mb-4 p-2.5 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between text-xs">
                    <span className="text-blue-800 font-bold">
                      IP Détectée : <code className="font-mono font-black">{networkInfo.ip}</code>
                    </span>
                    <button
                      type="button"
                      onClick={handleUseDetectedIp}
                      className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[11px] font-black transition-all cursor-pointer"
                    >
                      Utiliser cette adresse
                    </button>
                  </div>
                )}

                <form onSubmit={handleConnectManual} className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                        Adresse IP Locale du PC
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: 192.168.100.2"
                        value={manualIp}
                        onChange={(e) => setManualIp(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs font-bold text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-400 block mb-1">
                        Port
                      </label>
                      <input
                        type="text"
                        placeholder="3000"
                        value={manualPort}
                        onChange={(e) => setManualPort(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs font-bold text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={isConnecting}
                      className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {isConnecting ? (
                        <>
                          <Loader2 size={15} className="animate-spin text-blue-400" />
                          <span>Vérification de la connexion...</span>
                        </>
                      ) : (
                        <>
                          <Check size={15} />
                          <span>Enregistrer et Connecter</span>
                        </>
                      )}
                    </button>
                    {isCustomServer && (
                      <button
                        type="button"
                        onClick={resetToDefaultServer}
                        className="py-3 px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-black transition-all flex items-center gap-1 cursor-pointer"
                        title="Revenir à l'hôte local par défaut"
                      >
                        <RotateCcw size={14} />
                        Réinitialiser
                      </button>
                    )}
                  </div>
                </form>

                {/* Connection Feedback Message Box */}
                {connectFeedback && (
                  <div
                    className={`mt-4 p-4 rounded-2xl border text-xs leading-relaxed ${
                      connectFeedback.type === 'success'
                        ? 'bg-emerald-50/90 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50/90 border-rose-200 text-rose-900'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {connectFeedback.type === 'success' ? (
                        <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle size={18} className="text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1.5 flex-1">
                        <div className="font-black text-sm flex items-center justify-between">
                          <span>{connectFeedback.title}</span>
                          {connectFeedback.latencyMs !== undefined && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                              {connectFeedback.latencyMs} ms
                            </span>
                          )}
                        </div>
                        <p className="font-medium text-xs">{connectFeedback.message}</p>
                        {connectFeedback.url && (
                          <div className="font-mono text-[11px] font-bold opacity-80">
                            Serveur cible : {connectFeedback.url}
                          </div>
                        )}
                        {connectFeedback.details && (
                          <div className="mt-2 pt-2 border-t border-rose-200/60 text-[11px] space-y-1">
                            <span className="font-black block text-rose-800">Points à vérifier :</span>
                            <ul className="list-disc pl-4 space-y-0.5 font-medium text-rose-700">
                              <li>Le PC et ce smartphone doivent être sur le <strong>même réseau Wi-Fi / modem</strong>.</li>
                              <li>Le logiciel Saned Clinic doit être <strong>ouvert sur votre ordinateur</strong>.</li>
                              <li>Vérifiez que le pare-feu Windows autorise les connexions entrantes sur le <strong>port 3000</strong>.</li>
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Current Active Server Badge */}
                <div className="mt-4 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase block">Serveur actif configuré :</span>
                    <span className="font-mono font-black text-blue-600">{serverUrl}</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await measurePing();
                      if (res !== null) {
                        setConnectFeedback({
                          type: 'success',
                          title: 'Serveur joignable',
                          message: `Ping réussi avec le serveur PC. Latence : ${res} ms.`,
                          latencyMs: res
                        });
                      } else {
                        setConnectFeedback({
                          type: 'error',
                          title: 'Ping échoué',
                          message: 'Le serveur PC ne répond pas au test de ping.',
                          details: 'Vérifiez l\'adresse IP et le réseau Wi-Fi.'
                        });
                      }
                    }}
                    className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl text-[11px] font-black text-slate-700 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  >
                    <Zap size={13} className="text-amber-500" />
                    Tester Ping
                  </button>
                </div>
              </div>

              {/* Force Full Synchronization */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <RefreshCw size={18} className="text-emerald-600" />
                    <h4 className="text-sm font-black text-slate-800">
                      Synchronisation Intégrale Forcée
                    </h4>
                  </div>
                  {lastSyncTime && (
                    <span className="text-[10px] font-bold text-slate-400">
                      Dernière synchro : {lastSyncTime}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  Rapatrie immédiatement l'ensemble des patients, rendez-vous et historiques depuis la base de données principale du PC vers ce terminal.
                </p>

                <button
                  type="button"
                  onClick={() => triggerFullSync()}
                  disabled={syncState === 'syncing'}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-60"
                >
                  <RefreshCw size={15} className={syncState === 'syncing' ? 'animate-spin' : ''} />
                  {syncState === 'syncing'
                    ? 'Synchronisation en cours...'
                    : syncState === 'synced'
                    ? 'Base de données synchronisée avec succès !'
                    : 'Lancer la Synchronisation Complète'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer info notice */}
      <div className={isInline
        ? "px-4 py-3 bg-blue-50/80 rounded-2xl border border-blue-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-blue-800 font-medium"
        : "p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 font-medium"
      }>
        <div className="flex items-center gap-2">
          <Info size={15} className="text-blue-500 shrink-0" />
          <span>Toutes les communications circulent exclusivement dans votre réseau local sécurisé. Aucune donnée ne quitte votre cabinet.</span>
        </div>
        {!isInline && (
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black cursor-pointer transition-all self-end sm:self-auto"
          >
            Fermer
          </button>
        )}
      </div>
    </div>
  );

  // If used inside UnifiedSettingsModal (inline view)
  if (isInline) {
    return content;
  }

  // Standalone Popup Dialog
  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-[2rem] shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 w-9 h-9 rounded-2xl bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-500 border border-slate-200 flex items-center justify-center transition-all cursor-pointer active:scale-90 z-20"
          title="Fermer"
        >
          <X size={16} />
        </button>
        {content}
      </div>
    </div>
  );
}
