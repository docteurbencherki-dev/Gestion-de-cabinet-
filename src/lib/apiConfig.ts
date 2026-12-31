/**
 * Configuration et redirection dynamique des appels API vers le serveur PC (LAN Sync)
 */

export const SANED_LAN_SERVER_KEY = 'saned_lan_server_url';

/**
 * Nettoie et formate une adresse serveur saisie par l'utilisateur
 * Supporte :
 * - 192.168.100.2
 * - 192.168.100.2:3000
 * - http://192.168.100.2:3000
 * - http://192.168.100.2:3000/
 */
export function cleanServerAddress(input: string, fallbackPort = '3000'): string {
  if (!input) return '';
  let cleaned = input.trim();

  // Retirer les espaces et slashes finaux
  cleaned = cleaned.replace(/\/+$/, '');

  // Si l'utilisateur a entré http:// ou https://
  const hasProtocol = /^https?:\/\//i.test(cleaned);
  let protocol = 'http://';
  let hostPort = cleaned;

  if (hasProtocol) {
    const match = cleaned.match(/^(https?:\/\/)(.*)$/i);
    if (match) {
      protocol = match[1].toLowerCase();
      hostPort = match[2];
    }
  }

  // Nettoyer hostPort
  hostPort = hostPort.replace(/\/+$/, '');

  // Vérifier si un port est déjà inclus dans hostPort (ex: 192.168.1.15:3000)
  const portMatch = hostPort.match(/^([^:]+):(\d+)$/);
  if (portMatch) {
    const host = portMatch[1];
    const port = portMatch[2];
    return `${protocol}${host}:${port}`;
  }

  // Si pas de port, ajouter fallbackPort
  const portToUse = fallbackPort ? fallbackPort.trim() : '3000';
  return `${protocol}${hostPort}:${portToUse}`;
}

/**
 * Récupère l'URL de base active pour les requêtes API
 */
export function getApiBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  
  try {
    const custom = localStorage.getItem(SANED_LAN_SERVER_KEY);
    if (custom && custom.trim().length > 0) {
      return custom.trim().replace(/\/+$/, '');
    }
  } catch (e) {
    // Ignore localStorage access issues
  }

  // Si on est dans Capacitor/Cordova ou sur mobile où l'origin est localhost
  // mais qu'aucun serveur distant n'est spécifié, on retourne window.location.origin
  return window.location.origin;
}

/**
 * Définit et diffuse l'URL du serveur PC configuré
 */
export function setApiBaseUrl(url: string | null): void {
  if (typeof window === 'undefined') return;

  if (!url || !url.trim()) {
    localStorage.removeItem(SANED_LAN_SERVER_KEY);
    window.dispatchEvent(new CustomEvent('saned:server-changed', {
      detail: { url: window.location.origin, isCustom: false }
    }));
  } else {
    const formatted = cleanServerAddress(url);
    localStorage.setItem(SANED_LAN_SERVER_KEY, formatted);
    window.dispatchEvent(new CustomEvent('saned:server-changed', {
      detail: { url: formatted, isCustom: true }
    }));
  }
}

/**
 * Teste la connectivité directe avec un serveur PC (timeout court)
 */
export async function testServerReachability(targetUrl: string, timeoutMs = 4000): Promise<{
  success: boolean;
  latencyMs: number;
  data?: any;
  error?: string;
}> {
  const cleanUrl = targetUrl.replace(/\/+$/, '');
  const startTime = performance.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${cleanUrl}/api/network/info`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    const latency = Math.round(performance.now() - startTime);

    if (response.ok) {
      const data = await response.json();
      return { success: true, latencyMs: latency, data };
    } else {
      // Fallback vers /api/local-ip si /api/network/info n'est pas encore dispo
      const fallbackRes = await fetch(`${cleanUrl}/api/local-ip`, {
        method: 'GET',
        signal: controller.signal
      });
      if (fallbackRes.ok) {
        const ipData = await fallbackRes.json();
        return { success: true, latencyMs: latency, data: ipData };
      }
      return {
        success: false,
        latencyMs: latency,
        error: `Le serveur a répondu avec le statut ${response.status} (${response.statusText})`
      };
    }
  } catch (err: any) {
    clearTimeout(timeoutId);
    const latency = Math.round(performance.now() - startTime);
    if (err.name === 'AbortError') {
      return {
        success: false,
        latencyMs: latency,
        error: `Délai dépassé (${timeoutMs / 1000}s). Le serveur PC ne répond pas.`
      };
    }
    return {
      success: false,
      latencyMs: latency,
      error: err.message || 'Impossible de joindre le serveur'
    };
  }
}

/**
 * Initialise l'intercepteur global pour fetch
 * Redirige de manière transparente tous les appels '/api/...' vers l'adresse IP du PC
 * si une adresse personnalisée a été enregistrée.
 * Protégé contre les environnements où window.fetch possède seulement un getter.
 */
let isFetchInterceptorInstalled = false;

export function setupApiFetchInterceptor(): void {
  if (typeof window === 'undefined' || isFetchInterceptorInstalled) return;

  try {
    const originalFetch = window.fetch;
    if (!originalFetch) return;

    const interceptedFetch = async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      try {
        const customServer = localStorage.getItem(SANED_LAN_SERVER_KEY);

        if (customServer && customServer.trim()) {
          const cleanServer = customServer.trim().replace(/\/+$/, '');

          if (typeof input === 'string') {
            if (input.startsWith('/api/')) {
              input = `${cleanServer}${input}`;
            } else if (input.startsWith('http://localhost/api/')) {
              input = input.replace('http://localhost', cleanServer);
            } else if (input.startsWith('https://localhost/api/')) {
              input = input.replace('https://localhost', cleanServer);
            }
          } else if (input instanceof URL) {
            if (input.pathname.startsWith('/api/') && (input.hostname === 'localhost' || input.hostname === '127.0.0.1')) {
              const parsedServer = new URL(cleanServer);
              input.protocol = parsedServer.protocol;
              input.host = parsedServer.host;
            }
          } else if (input instanceof Request) {
            const originalUrl = input.url;
            if (originalUrl.includes('/api/')) {
              const urlObj = new URL(originalUrl);
              if (urlObj.hostname === 'localhost' || urlObj.hostname === '127.0.0.1') {
                const parsedServer = new URL(cleanServer);
                urlObj.protocol = parsedServer.protocol;
                urlObj.host = parsedServer.host;
                input = new Request(urlObj.toString(), input);
              }
            }
          }
        }
      } catch (e) {
        // Fallback silencieux en cas d'erreur de réécriture
      }

      return originalFetch.call(window, input, init);
    };

    let assigned = false;

    // Tentative 1 : Object.defineProperty sur window
    try {
      Object.defineProperty(window, 'fetch', {
        value: interceptedFetch,
        writable: true,
        configurable: true,
        enumerable: true
      });
      assigned = true;
    } catch (e1) {}

    // Tentative 2 : Object.defineProperty sur Window.prototype
    if (!assigned && typeof Window !== 'undefined' && Window.prototype) {
      try {
        Object.defineProperty(Window.prototype, 'fetch', {
          value: interceptedFetch,
          writable: true,
          configurable: true,
          enumerable: true
        });
        assigned = true;
      } catch (e2) {}
    }

    // Tentative 3 : Affectation directe simple avec try-catch
    if (!assigned) {
      try {
        (window as any).fetch = interceptedFetch;
        assigned = true;
      } catch (e3) {}
    }

    isFetchInterceptorInstalled = assigned;
  } catch (err) {
    console.warn("Intercepteur fetch non appliqué (environnement restreint):", err);
  }
}
