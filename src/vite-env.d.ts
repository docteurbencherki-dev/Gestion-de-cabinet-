/// <reference types="vite/client" />

interface Window {
  electronAPI?: {
    isElectron?: boolean;
    platform?: string;
    minimizeWindow?: () => Promise<boolean>;
    maximizeWindow?: () => Promise<boolean>;
    isMaximized?: () => Promise<boolean>;
    toggleFullScreen?: () => Promise<boolean>;
    isFullScreen?: () => Promise<boolean>;
    toggleFullscreen?: () => Promise<boolean>;
    isFullscreen?: () => Promise<boolean>;
    closeWindow?: () => Promise<boolean>;
    onFullscreenChange?: (callback: (isFs: boolean) => void) => () => void;
    printDocument?: (options: {
      html: string;
      title?: string;
      silent?: boolean;
      format?: "A4" | "A5" | "auto";
      orientation?: "portrait" | "landscape";
      pageSize?: string | { width: number; height: number };
      landscape?: boolean;
    }) => Promise<{ success: boolean; failureReason?: string }>;
    openPdfSystem?: (data: { base64: string; filename: string }) => Promise<{ success: boolean; path?: string; error?: string }>;
  };
}
