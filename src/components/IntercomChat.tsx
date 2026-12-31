import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Send, 
  Image as ImageIcon, 
  X, 
  Trash2, 
  User, 
  Sparkles,
  ArrowRightLeft,
  Check,
  CheckCheck,
  RotateCw,
  Download,
  ArrowLeft
} from "lucide-react";
import { useSanedDz } from "../context/SanedDzContext";
import { io, Socket } from "socket.io-client";
import { isStaticWebWithoutServer } from "../lib/staticWebFallback";

// Target types
export type ChatTarget = "infirmiere" | "medecin1" | "medecin2";

export interface ChatMessage {
  id: string;
  target: ChatTarget;
  sender: "me" | ChatTarget;
  senderName: string;
  text?: string;
  image?: string; // base64 representation compressed
  voice?: string; // base64 or blob url
  duration?: number; // duration in seconds
  timestamp: number;
  seen?: boolean | number;
  seenAt?: number;
}

interface IntercomChatProps {
  currentRole: "doctor" | "nurse";
  activeChat: ChatTarget | null;
  onCloseChat: () => void;
  onOpenChat: (target: ChatTarget) => void;
  lang?: string;
}

export function IntercomChat({ currentRole, activeChat, onCloseChat, onOpenChat, lang: propLang }: IntercomChatProps) {
  const currentLang = propLang || (typeof window !== "undefined" ? (localStorage.getItem("lang") || "fr") : "fr");
  const isRtl = currentLang === "ar";
  const { 
    registerViewRole
  } = useSanedDz();

  useEffect(() => {
    if (currentRole) {
      registerViewRole(currentRole);
    }
  }, [currentRole, registerViewRole]);

  // Primary states
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isCompacting, setIsCompacting] = useState(false);
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  // Floating bubble management
  const [isBubbleActive, setIsBubbleActive] = useState(false);
  const [floatingTarget, setFloatingTarget] = useState<ChatTarget | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hasNewMessage, setHasNewMessage] = useState<Record<ChatTarget, boolean>>({
    infirmiere: false,
    medecin1: false,
    medecin2: false
  });

  // Image lightbox preview state
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    senderName: string;
    timestamp: number;
  } | null>(null);
  const [previewRotation, setPreviewRotation] = useState(0);

  // Close preview on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && previewImage) {
        setPreviewImage(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewImage]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const syncChannelRef = useRef<BroadcastChannel | null>(null);
  const socketRef = useRef<Socket | null>(null);

  // Current user's identity in the intercom system
  const myRole: ChatTarget = currentRole === "nurse" ? "infirmiere" : "medecin1";
  const myDisplayName = currentRole === "nurse" 
    ? (isRtl ? "الممرضة" : "Infirmière") 
    : (isRtl ? "الطبيب" : "Docteur");

  // Targets metadata translations
  const targetNames: Record<ChatTarget, string> = {
    infirmiere: isRtl ? "الممرضة" : "Infirmière",
    medecin1: isRtl ? "الطبيب" : "Docteur",
    medecin2: isRtl ? "الطبيب" : "Docteur"
  };

  // Read message list on load & Sync with server + BroadcastChannel + Socket.io
  useEffect(() => {
    // 1. Initial read from localStorage
    try {
      const saved = localStorage.getItem("intercom_chats_system");
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        const now = Date.now();
        const fresh = parsed.filter(m => (now - m.timestamp) < 24 * 60 * 60 * 1000);
        setMessages(fresh);
      }
    } catch (e) {
      console.error("Failed to load intercom chat logs:", e);
    }

    // 2. Fetch shared messages from server API (persisted across reloads and devices)
    fetch("/api/intercom/messages")
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data.messages)) {
          const serverMessages = data.messages as ChatMessage[];
          localStorage.setItem("intercom_chats_system", JSON.stringify(serverMessages));
          setMessages(serverMessages);
        }
      })
      .catch(err => console.warn("Failed to fetch intercom history from server:", err));

    // Common handler for any incoming message
    const handleIncomingMessage = (incomingMsg: ChatMessage) => {
      if (!incomingMsg || !incomingMsg.id) return;

      setMessages(prev => {
        if (prev.some(m => m.id === incomingMsg.id)) return prev;
        const updated = [...prev, incomingMsg];
        localStorage.setItem("intercom_chats_system", JSON.stringify(updated));
        return updated;
      });

      // Is message addressed to me and sent by the other party?
      const isForMe = incomingMsg.target === myRole || (currentRole === "doctor" && incomingMsg.target.startsWith("medecin"));
      const isFromOther = incomingMsg.sender !== myRole;

      if (isForMe && isFromOther && incomingMsg.sender !== "me") {
        const peerTarget = incomingMsg.sender as ChatTarget;
        // Play notification chime
        playSynthesizedNotification();

        // If not actively chatting with the sender, show unread badge and floating bubble
        if (activeChat !== peerTarget) {
          setHasNewMessage(prev => ({
            ...prev,
            [peerTarget]: true
          }));
          setFloatingTarget(peerTarget);
          setIsBubbleActive(true);
        }
      }
    };

    // Read receipt sync handler
    const handleMessagesReadEvent = (readData: { readerRole?: string; senderTarget?: string; messageIds?: string[]; seenAt?: number }) => {
      if (!readData) return;
      const readTimestamp = readData.seenAt || Date.now();
      setMessages(prev => {
        let hasChanges = false;
        const updated = prev.map(m => {
          if (readData.messageIds && Array.isArray(readData.messageIds) && readData.messageIds.includes(m.id)) {
            if (!m.seen) hasChanges = true;
            return { ...m, seen: true, seenAt: m.seenAt || readTimestamp };
          }
          if (readData.senderTarget && (m.sender === myRole || m.sender === "me") && m.target === readData.readerRole) {
            if (!m.seen) hasChanges = true;
            return { ...m, seen: true, seenAt: m.seenAt || readTimestamp };
          }
          return m;
        });
        if (hasChanges) {
          localStorage.setItem("intercom_chats_system", JSON.stringify(updated));
          return updated;
        }
        return prev;
      });
    };

    const applyClearedPayload = (payload?: { ids?: string[]; myRole?: string; activeChat?: string; currentRole?: string }) => {
      if (!payload || (!payload.ids?.length && !(payload.myRole && payload.activeChat))) {
        setMessages([]);
        localStorage.removeItem("intercom_chats_system");
        return;
      }
      const clearedIdSet = new Set((payload.ids || []).map(String));
      setMessages(prev => {
        const remaining = prev.filter(m => {
          if (clearedIdSet.has(String(m.id))) return false;
          if (payload.myRole && payload.activeChat) {
            const isThisConvo =
              (m.sender === payload.myRole && m.target === payload.activeChat) ||
              (m.sender === payload.activeChat && (m.target === payload.myRole || (payload.currentRole === "doctor" && m.target.startsWith("medecin")))) ||
              (m.target === payload.activeChat && m.sender === "me");
            if (isThisConvo) return false;
          }
          return true;
        });
        localStorage.setItem("intercom_chats_system", JSON.stringify(remaining));
        return remaining;
      });
    };

    // 3. Cross-tab synchronization via BroadcastChannel
    try {
      const channel = new BroadcastChannel("intercom_chats_channel_sync");
      channel.onmessage = (event) => {
        const { type, message, readData, clearData } = event.data || {};
        if (type === "NEW_MESSAGE" && message) {
          handleIncomingMessage(message);
        } else if (type === "MESSAGES_READ" && readData) {
          handleMessagesReadEvent(readData);
        } else if (type === "CLEAR_CHAT") {
          applyClearedPayload(clearData);
        }
      };
      syncChannelRef.current = channel;
    } catch (e) {
      console.warn("BroadcastChannel context error:", e);
    }

    // 4. Multi-device / LAN / Cloud synchronization via Socket.io
    if (!isStaticWebWithoutServer()) {
      try {
        const socket = io(window.location.origin, {
          transports: ["websocket", "polling"],
          reconnectionAttempts: 10,
          reconnectionDelay: 1000
        });
        socketRef.current = socket;

      socket.on("intercom-chat-receive", (incomingMsg: ChatMessage) => {
        handleIncomingMessage(incomingMsg);
      });

      socket.on("intercom-chat-read", (readData: any) => {
        handleMessagesReadEvent(readData);
      });

      socket.on("intercom-chat-cleared", (payload?: any) => {
        applyClearedPayload(payload);
      });
      } catch (err) {
        console.error("Socket.io connection error in IntercomChat:", err);
      }
    }

    return () => {
      if (syncChannelRef.current) {
        syncChannelRef.current.close();
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [activeChat, currentRole, myRole]);

  // Mark messages from active chat partner as read when viewed
  useEffect(() => {
    if (!activeChat) return;

    const unreadMessages = messages.filter(m => {
      const isFromPeer = m.sender === activeChat;
      const isToMe = m.target === myRole || (currentRole === "doctor" && m.target.startsWith("medecin"));
      const isUnread = !m.seen || m.seen === 0;
      return isFromPeer && isToMe && isUnread;
    });

    if (unreadMessages.length > 0) {
      const unreadIds = unreadMessages.map(m => m.id);
      const seenAt = Date.now();

      // 1. Notify server
      fetch("/api/intercom/messages/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          readerRole: myRole,
          senderTarget: activeChat,
          messageIds: unreadIds
        })
      }).catch(err => console.warn("Failed to mark messages as read on server:", err));

      // 2. Emit via socket
      if (socketRef.current) {
        socketRef.current.emit("intercom-chat-read", {
          readerRole: myRole,
          senderTarget: activeChat,
          messageIds: unreadIds,
          seenAt
        });
      }

      // 3. Broadcast across tabs
      if (syncChannelRef.current) {
        syncChannelRef.current.postMessage({
          type: "MESSAGES_READ",
          readData: {
            readerRole: myRole,
            senderTarget: activeChat,
            messageIds: unreadIds,
            seenAt
          }
        });
      }

      // 4. Update local state
      setMessages(prev => {
        const updated = prev.map(m => unreadIds.includes(m.id) ? { ...m, seen: true, seenAt } : m);
        localStorage.setItem("intercom_chats_system", JSON.stringify(updated));
        return updated;
      });
    }
  }, [activeChat, messages, myRole, currentRole]);

  // Scroll to bottom on updates
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, activeChat]);

  // Turn off bubble active state, reset confirm, and auto-focus input when chat opens
  useEffect(() => {
    if (activeChat) {
      setIsBubbleActive(false);
      setShowConfirmClear(false);

      const focusInput = () => {
        if (inputRef.current) {
          inputRef.current.focus({ preventScroll: true });
        }
      };

      focusInput();
      const rafId = requestAnimationFrame(focusInput);
      const timer1 = window.setTimeout(focusInput, 60);
      const timer2 = window.setTimeout(focusInput, 260);

      return () => {
        cancelAnimationFrame(rafId);
        window.clearTimeout(timer1);
        window.clearTimeout(timer2);
      };
    }
  }, [activeChat]);

  // Listen for keyboard back-arrow key (ArrowLeft), Backspace, or Escape to collapse chat to bubble
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activeChat) return;

      // Check if user is typing in a text field
      const activeEl = document.activeElement;
      const isTyping = activeEl && (
        activeEl.tagName === "INPUT" ||
        activeEl.tagName === "TEXTAREA" ||
        (activeEl as HTMLElement).isContentEditable
      );

      // Support ArrowLeft (Left arrow), Backspace (if not typing), and Escape
      const isBackKey = e.key === "Backspace" || e.key === "ArrowLeft" || e.key === "Escape";

      if (isBackKey) {
        if (e.key === "Backspace" && isTyping) {
          // Do not collapse when deleting character
          return;
        }
        if (e.key === "ArrowLeft" && isTyping) {
          // Do not collapse when navigating text
          return;
        }

        // Collapse the active chat window to bubble
        e.preventDefault();
        handleCollapseToBubble();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeChat]);

  // Tone generator for notification sounds
  const playSynthesizedNotification = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(698.46, ctx.currentTime); // F5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);  // A5
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {}
  };

  // Helper: Client side physical JPEG Compressor strictly scaling/resizing image under 130KB limit
  const compressImageFile = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          // Target scale size max 850px downscale
          const maxDim = 850;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(e.target?.result as string);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);

          // Binary JPEG quality search loop
          let quality = 0.85;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);

          // 130KB base64 boundary factoring standard 1.33 overhead padding
          while (dataUrl.length > 130 * 1024 * 1.33 && quality > 0.1) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }

          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error("Erreur de chargement d'image."));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Erreur de lecture du fichier."));
      reader.readAsDataURL(file);
    });
  };

  // Send message helper (Real-time to peer and server, NO automated mock bot replies)
  const sendMessage = (payload: { text?: string; image?: string; voice?: string; duration?: number }) => {
    if (!activeChat) return;

    const newMessage: ChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      target: activeChat,
      sender: myRole,
      senderName: myDisplayName,
      timestamp: Date.now(),
      ...payload
    };

    // 1. Update local state & localStorage
    setMessages(prev => {
      const updated = [...prev, newMessage];
      localStorage.setItem("intercom_chats_system", JSON.stringify(updated));
      return updated;
    });

    // 2. Broadcast across tabs via BroadcastChannel
    if (syncChannelRef.current) {
      syncChannelRef.current.postMessage({
        type: "NEW_MESSAGE",
        message: newMessage
      });
    }

    // 3. Broadcast across devices via Socket.io
    if (socketRef.current) {
      socketRef.current.emit("intercom-chat-send", newMessage);
    }

    // 4. Persist to server API
    fetch("/api/intercom/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newMessage)
    }).catch(err => console.warn("Failed to persist intercom message to server:", err));
  };

  // Helper to clear messages for current active conversation
  const handleClearCurrentChat = () => {
    if (!activeChat) return;
    const isConvoMessage = (m: ChatMessage) =>
      (m.sender === myRole && m.target === activeChat) ||
      (m.sender === activeChat && (m.target === myRole || (currentRole === "doctor" && m.target.startsWith("medecin")))) ||
      (m.target === activeChat && m.sender === "me");

    const clearedIds = messages.filter(isConvoMessage).map(m => m.id);

    setMessages(prev => {
      const remaining = prev.filter(m => !isConvoMessage(m));
      localStorage.setItem("intercom_chats_system", JSON.stringify(remaining));
      return remaining;
    });

    const clearData = {
      ids: clearedIds,
      myRole,
      activeChat,
      currentRole
    };

    if (syncChannelRef.current) {
      syncChannelRef.current.postMessage({ type: "CLEAR_CHAT", clearData });
    }

    fetch("/api/intercom/messages", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clearData)
    }).catch(err => console.warn("Failed to clear intercom conversation on server:", err));
  };

  // Handle Text Submission
  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    sendMessage({ text: inputText.trim() });
    setInputText("");
  };

  // Image Input selector change compression
  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompacting(true);
    try {
      const compressedBase64 = await compressImageFile(file);
      sendMessage({ image: compressedBase64 });
    } catch (err) {
      console.error(err);
      alert("Erreur lors de la compression de l'image.");
    } finally {
      setIsCompacting(false);
      // reset input form
      e.target.value = "";
    }
  };

  // Open image in full-size preview
  const handleOpenImagePreview = (msg: ChatMessage) => {
    if (!msg.image) return;
    setPreviewImage({
      url: msg.image,
      senderName: msg.senderName,
      timestamp: msg.timestamp
    });
    setPreviewRotation(0);
  };

  // Download previewed image to device
  const handleDownloadImage = (e: React.MouseEvent, url: string, senderName: string) => {
    e.stopPropagation();
    try {
      const link = document.createElement("a");
      link.href = url;
      link.download = `photo-${senderName.toLowerCase().replace(/[^a-z0-9]/gi, "_")}-${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Erreur de téléchargement d'image:", err);
    }
  };

  // Collapse active window into floating bubble head (click outside behavior)
  const handleCollapseToBubble = () => {
    if (activeChat) {
      setFloatingTarget(activeChat);
      setIsBubbleActive(true);
      onCloseChat();
    }
  };

  // Handle click on floating bubble to maximize chat logs
  const handleRestoreBubble = (target: ChatTarget) => {
    setHasNewMessage(prev => ({
      ...prev,
      [target]: false
    }));
    onOpenChat(target);
    setIsBubbleActive(false);
  };

  // Check if message belongs to current user
  const isMessageMine = (msg: ChatMessage) => {
    if (msg.sender === myRole) return true;
    if (msg.sender === "me") {
      if (currentRole === "doctor" && (msg.senderName.toLowerCase().includes("doc") || msg.target === "infirmiere")) return true;
      if (currentRole === "nurse" && (msg.senderName.toLowerCase().includes("inf") || msg.target.startsWith("medecin"))) return true;
    }
    return false;
  };

  // Render chat list messages for active conversation
  const filteredMessages = activeChat
    ? messages.filter((m) => {
        // Direct conversation match between me and activeChat
        if (m.sender === myRole && m.target === activeChat) return true;
        if (m.sender === activeChat && (m.target === myRole || (currentRole === "doctor" && m.target.startsWith("medecin")))) return true;

        // Fallbacks for older stored messages
        if (currentRole === "doctor") {
          if (m.target === activeChat && (m.sender === "me" || m.sender === "medecin1" || m.sender === "medecin2")) return true;
          if (m.sender === activeChat && (m.target === "medecin1" || m.target === "medecin2" || (m.target as any) === "me")) return true;
        } else {
          // Nurse
          if (m.target === "infirmiere" && (m.sender === activeChat || m.sender === "me")) return true;
          if (m.sender === "infirmiere" && m.target === activeChat) return true;
        }
        return false;
      })
    : [];

  return (
    <>
      {/* 1. MAIN EXPANDED MESSENGER WINDOW */}
      <AnimatePresence>
        {activeChat && (
          <>
            {/* Click-outside backdrop that closes active chat window */}
            <div 
              className="fixed inset-0 z-[100] bg-slate-950/20 backdrop-blur-[1px] transition-opacity cursor-default"
              onClick={onCloseChat}
            />

            <motion.div
              id="active-messenger-body"
              initial={{ opacity: 0, y: 50, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.98 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className={`fixed inset-0 sm:inset-auto sm:bottom-4 sm:right-6 z-[101] w-full sm:max-w-[420px] h-[100dvh] sm:h-[min(580px,calc(100dvh-2rem))] bg-slate-900 border-0 sm:border ${
                activeChat === "infirmiere" ? "sm:border-pink-700/60" : "sm:border-slate-800"
              } rounded-none sm:rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden text-slate-100 font-sans`}
              dir={isRtl ? "rtl" : "ltr"}
            >
              {/* Profile Header */}
              <div
                className={`px-3 py-2.5 sm:px-4 sm:py-3.5 ${
                  activeChat === "infirmiere"
                    ? "bg-[#be185d] border-b border-pink-700/60"
                    : "bg-[#1872be] border-b border-sky-700/60"
                } flex items-center justify-between shrink-0`}
              >
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  {/* Mobile Back / Collapse Button */}
                  <button
                    onClick={handleCollapseToBubble}
                    className={`sm:hidden p-1.5 -ml-1 ${
                      activeChat === "infirmiere"
                        ? "text-pink-100 hover:text-white hover:bg-pink-800/70"
                        : "text-slate-400 hover:text-white hover:bg-slate-800"
                    } rounded-xl transition-colors shrink-0 cursor-pointer`}
                    title={isRtl ? "تصغير" : "Réduire"}
                  >
                    <ArrowLeft size={18} />
                  </button>

                  <div className="relative shrink-0">
                    <div
                      className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr ${
                        activeChat === "infirmiere"
                          ? "from-pink-400 to-rose-500"
                          : "from-blue-600 to-indigo-600"
                      } flex items-center justify-center border border-white/20 shadow-md`}
                    >
                      <User size={16} className="text-white sm:w-4.5 sm:h-4.5" />
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 sm:w-3 sm:h-3 bg-emerald-500 border-2 border-slate-900 rounded-full animate-pulse" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-black text-white leading-tight truncate">
                      {targetNames[activeChat]}
                    </h4>
                    <span className="text-[9px] sm:text-[10px] text-emerald-300 font-extrabold uppercase tracking-widest flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-ping" />
                      {isRtl ? "متصل الآن" : "En ligne"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  {/* Clear conversation history */}
                  <button
                    onClick={() => setShowConfirmClear(prev => !prev)}
                    className={`w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                      showConfirmClear
                        ? "bg-rose-950/80 border-rose-700 text-rose-400 ring-2 ring-rose-500/30"
                        : activeChat === "infirmiere"
                          ? "text-pink-100 hover:text-white bg-pink-950/50 hover:bg-pink-900/70 border-pink-700/60"
                          : "text-slate-400 hover:text-rose-400 bg-slate-800 hover:bg-slate-700/80 border-slate-700"
                    }`}
                    title={isRtl ? "مسح المحادثة" : "Effacer la discussion"}
                  >
                    <Trash2 size={16} />
                  </button>

                  {/* Minimiser sous forme de bulle (Desktop only, mobile has back button on the left) */}
                  <button
                    onClick={handleCollapseToBubble}
                    className={`hidden sm:inline-flex w-10 h-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                      activeChat === "infirmiere"
                        ? "text-pink-100 hover:text-white bg-pink-950/50 hover:bg-pink-900/70 border-pink-700/60"
                        : "text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700/80 border-slate-700"
                    }`}
                    title={isRtl ? "تصغير إلى فقاعة" : "Minimiser sous forme de bulle"}
                  >
                    <ArrowRightLeft size={16} />
                  </button>

                  {/* Séparateur vertical */}
                  <div className={`h-5 w-px ${activeChat === "infirmiere" ? "bg-pink-700/60" : "bg-slate-800"}`} />

                  {/* Fermer */}
                  <button
                    onClick={onCloseChat}
                    className={`w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                      activeChat === "infirmiere"
                        ? "text-pink-100 hover:text-white bg-pink-950/50 hover:bg-rose-600 border-pink-700/60 hover:border-rose-400"
                        : "text-slate-300 hover:text-white bg-slate-800 hover:bg-rose-600 border-slate-700 hover:border-rose-500"
                    }`}
                    title={isRtl ? "إغلاق المحادثة" : "Fermer le chat"}
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>

              {/* Clear Discussion Confirmation Banner */}
              <AnimatePresence>
                {showConfirmClear && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-rose-950/90 border-b border-rose-800/80 px-3 py-2 sm:px-4 sm:py-2.5 flex items-center justify-between gap-2 text-xs shrink-0 z-10"
                  >
                    <div className="flex items-center gap-2 text-rose-200 min-w-0">
                      <Trash2 size={14} className="shrink-0 text-rose-400" />
                      <span className="font-semibold truncate">{isRtl ? "مسح هذه المحادثة ؟" : "Effacer cette discussion ?"}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          handleClearCurrentChat();
                          setShowConfirmClear(false);
                        }}
                        className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold text-xs shadow-sm transition-all active:scale-95 cursor-pointer"
                      >
                        {isRtl ? "تأكيد" : "Confirmer"}
                      </button>
                      <button
                        onClick={() => setShowConfirmClear(false)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs transition-all active:scale-95 cursor-pointer"
                      >
                        {isRtl ? "إلغاء" : "Annuler"}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Chat Message Window */}
              <div
                className={`flex-1 overflow-y-auto p-4 space-y-4 ${
                  activeChat === "infirmiere" ? "bg-[#f9a8d4]" : "bg-[#b8d9ea]"
                } divide-y-0 scrollbar-thin scrollbar-thumb-slate-800`}
              >
                {filteredMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center border ${
                        activeChat === "infirmiere"
                          ? "bg-pink-950/35 border-pink-700/40"
                          : "bg-sky-900/15 border-sky-800/25"
                      }`}
                    >
                      <Sparkles className={activeChat === "infirmiere" ? "text-pink-100" : "text-sky-900"} size={18} />
                    </div>
                    <div>
                      <h5
                        className={`text-xs font-black uppercase tracking-wider ${
                          activeChat === "infirmiere" ? "text-pink-950" : "text-sky-950"
                        }`}
                      >
                        {isRtl ? "خط آمن ومشفّر" : "Ligne sécurisée"}
                      </h5>
                      <p
                        className={`text-[11px] mt-1 max-w-[240px] ${
                          activeChat === "infirmiere" ? "text-pink-950/75 font-medium" : "text-sky-950/75 font-medium"
                        }`}
                      >
                        {isRtl
                          ? "المحادثات والملفات المتبادلة متزامنة مباشرة ويتم مسحها بعد 24 ساعة."
                          : "Les conversations et fichiers échangés sont synchronisés en direct et purgés après 24h."}
                      </p>
                    </div>
                  </div>
                ) : (
                  filteredMessages.map((msg, idx) => {
                    const isMe = isMessageMine(msg);
                    const isSeen = Boolean(msg.seen) || msg.seen === 1;
                    return (
                      <div
                        key={`msg-${msg.id || idx}-${idx}`}
                        className={`flex flex-col ${isMe ? "items-end" : "items-start"} space-y-0.5`}
                      >
                        <div className="max-w-[88%] sm:max-w-[80%] flex items-end gap-1.5 sm:gap-2">
                          {!isMe && (
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 border ${
                                activeChat === "infirmiere"
                                  ? "bg-pink-900/90 border-pink-700 text-pink-200"
                                  : "bg-slate-800/80 border-slate-700 text-blue-400"
                              }`}
                            >
                              {msg.senderName.substring(0, 1)}
                            </div>
                          )}

                          <div
                            className={`rounded-2xl text-xs font-medium shadow-md leading-relaxed whitespace-pre-wrap select-text ${
                              msg.text ? "px-3.5 py-2.5" : "p-1.5"
                            } ${
                              isMe
                                ? activeChat === "infirmiere"
                                  ? "bg-[#db2777] text-white rounded-br-none"
                                  : "bg-blue-600 text-white rounded-br-none"
                                : activeChat === "infirmiere"
                                  ? "bg-pink-950/90 text-pink-50 rounded-bl-none border border-pink-800/60"
                                  : "bg-slate-800 text-slate-100 rounded-bl-none border border-slate-700/50"
                            }`}
                          >
                            {/* TEXT payload */}
                            {msg.text && <p>{msg.text}</p>}

                            {/* COMPRESSED IMAGE payload */}
                            {msg.image && (
                              <div
                                onClick={() => handleOpenImagePreview(msg)}
                                className={`relative ${msg.text ? "mt-2" : ""} group cursor-pointer overflow-hidden rounded-xl border border-white/15 bg-slate-900/60 hover:border-cyan-400/60 transition-all duration-200 hover:shadow-lg hover:shadow-cyan-950/40`}
                                title="Cliquer pour afficher l'image en grand format"
                              >
                                <img
                                  src={msg.image}
                                  alt="Pièce jointe"
                                  className="max-h-60 sm:max-h-72 max-w-full rounded-xl object-contain mx-auto transition-transform duration-300 group-hover:scale-[1.02]"
                                  referrerPolicy="no-referrer"
                                />
                                {/* Subtle dark overlay on hover */}
                                <div className="absolute inset-0 bg-slate-950/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                                <span className="absolute bottom-1 right-1 bg-slate-950/85 text-[8px] font-black uppercase text-slate-300 px-1.5 py-0.5 rounded-md border border-white/10 tracking-wider pointer-events-none">
                                  &lt; 130 KB
                                </span>
                              </div>
                            )}

                          </div>
                        </div>

                        {/* Status & time indicator under the message bubble */}
                        <div className={`flex items-center gap-1.5 px-1 mt-0.5 select-none ${isMe ? "justify-end" : "justify-start pl-8"}`}>
                          <span
                            className={`text-[9px] font-medium ${
                              activeChat === "infirmiere" ? "text-pink-950/75" : "text-slate-400/80"
                            }`}
                          >
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>

                          {isMe && (
                            isSeen ? (
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md border shadow-xs tracking-wide ${
                                  activeChat === "infirmiere"
                                    ? "text-pink-100 bg-pink-900/80 border-pink-400/40"
                                    : "text-cyan-300 bg-cyan-950/60 border-cyan-400/30"
                                }`}
                              >
                                <span>{isRtl ? "تمت القراءة" : "Vu"}</span>
                                <CheckCheck
                                  size={12}
                                  className={`${activeChat === "infirmiere" ? "text-pink-200" : "text-cyan-300"} stroke-[2.5]`}
                                />
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center text-[10px] opacity-80 ${
                                  activeChat === "infirmiere" ? "text-pink-950/80" : "text-slate-400"
                                }`}
                                title={isRtl ? "تم الإرسال" : "Envoyé"}
                              >
                                <Check size={11} className="stroke-[2]" />
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Bottom Input Area Bar */}
              <div
                className={`p-2 sm:p-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] sm:pb-3 ${
                  activeChat === "infirmiere"
                    ? "bg-[#9d174d] border-t border-pink-700/60"
                    : "bg-[#1872be] border-t border-sky-700/60"
                } shrink-0`}
              >
                <form onSubmit={handleSendText} className="flex items-center gap-1.5 sm:gap-2">
                  <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                    {/* Attachment: JPEG compression */}
                    <label
                      className={`p-2 sm:p-2.5 rounded-xl border transition-colors cursor-pointer relative shrink-0 ${
                        activeChat === "infirmiere"
                          ? "text-pink-100 hover:text-white hover:bg-pink-800/70 border-pink-700/60"
                          : "text-slate-400 hover:text-white hover:bg-slate-800 border-slate-800"
                      }`}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                        disabled={isCompacting}
                      />
                      {isCompacting ? (
                        <div className="w-4 h-4 border-2 border-slate-400 border-t-white rounded-full animate-spin" />
                      ) : (
                        <ImageIcon size={16} />
                      )}
                    </label>
                  </div>

                  <input
                    ref={inputRef}
                    type="text"
                    autoFocus
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={isRtl ? "...اكتب رسالة" : "Écrire un message..."}
                    className={`flex-1 min-w-0 bg-[#fdfdff] font-sans border rounded-xl px-3 py-2 sm:px-3.5 sm:py-2.5 text-xs text-[#100202] placeholder-slate-500 focus:outline-none focus:ring-1 transition-all font-medium ${
                      activeChat === "infirmiere"
                        ? "border-pink-800/60 focus:border-pink-400 focus:ring-pink-400/50"
                        : "border-slate-800 focus:border-blue-500/70 focus:ring-blue-500/50"
                    }`}
                  />

                  <button
                    type="submit"
                    disabled={!inputText.trim()}
                    className={`p-2 sm:p-2.5 ${
                      activeChat === "infirmiere"
                        ? "bg-pink-500 hover:bg-pink-400"
                        : "bg-blue-600 hover:bg-blue-500"
                    } disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-all shadow-md active:scale-95 cursor-pointer shrink-0`}
                    title={isRtl ? "إرسال" : "Envoyer"}
                  >
                    <Send size={16} />
                  </button>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 2. CHAT BUBBLE HEAD (Messenger Style Dropping circles on screen side) */}
      <AnimatePresence>
        {isBubbleActive && floatingTarget && (
          <motion.div
            drag
            dragMomentum={false}
            dragElastic={0.1}
            onDragStart={() => setIsDragging(true)}
            onDragEnd={(_event, info) => {
              setIsDragging(false);
              // Check proximity to the trash container at the bottom center of the screen
              if (
                info.point.y > window.innerHeight - 150 &&
                Math.abs(info.point.x - window.innerWidth / 2) < 110
              ) {
                // Dragged into direct trash can! Hide the bubble head
                setIsBubbleActive(false);
                setFloatingTarget(null);
              }
            }}
            onClick={() => {
              // Only open if they weren't dragging it
              if (!isDragging) {
                handleRestoreBubble(floatingTarget);
              }
            }}
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.3 }}
            transition={{ duration: 0.3 }}
            whileHover={{ scale: 1.08 }}
            className={`fixed right-6 top-[35%] z-[999] w-16 h-16 rounded-full flex items-center justify-center cursor-move p-0.5 border shadow-[0_10px_35px_rgba(0,0,0,0.6)] select-none ${
              hasNewMessage[floatingTarget]
                ? "bg-gradient-to-tr from-pink-500 via-purple-600 to-indigo-600 border-pink-400 shadow-[0_10px_25px_rgba(235,59,200,0.5)]"
                : "bg-gradient-to-tr from-[#1e293b] to-[#0f172a] border-slate-700/80 hover:border-slate-500 shadow-slate-950/60"
            }`}
            style={{
              touchAction: "none"
            }}
          >
            {/* Animating Inner Body to avoid dragging conflict */}
            <motion.div
              animate={hasNewMessage[floatingTarget] ? {
                rotate: [-6, 6, -6, 0],
                y: [0, -10, 0, -5, 0]
              } : {}}
              transition={hasNewMessage[floatingTarget] ? {
                rotate: { repeat: Infinity, duration: 1.8, ease: "easeInOut" },
                y: { repeat: Infinity, duration: 2.2, ease: "easeInOut" },
              } : {}}
              className="w-full h-full rounded-full flex items-center justify-center relative overflow-hidden"
            >
              {/* Soft inner photo background */}
              <div className="w-full h-full rounded-full bg-slate-900 border border-white/5 flex items-center justify-center relative overflow-hidden">
                <User size={24} className={hasNewMessage[floatingTarget] ? "text-pink-300 animate-pulse" : "text-blue-400"} />
                
                {/* Target initial label */}
                <div className="absolute inset-0 bg-slate-950/45 flex items-center justify-center text-white text-[10px] font-black uppercase select-none opacity-0 hover:opacity-100 transition-opacity">
                  {floatingTarget.substring(0, 3)}
                </div>
              </div>
            </motion.div>

            {/* Left float visual tag text indicator (desktop only) */}
            <div className="hidden sm:block absolute right-[72px] bg-slate-950/95 text-[#67e8f9] text-[9px] font-extrabold px-3 py-1.5 rounded-full border border-cyan-500/30 whitespace-nowrap shadow-2xl tracking-wide uppercase select-none pointer-events-none">
              {floatingTarget === "infirmiere" ? (isRtl ? "الممرضة" : "Infirmière") : (isRtl ? "الطبيب" : "Docteur")}
            </div>

            {/* Notification Badge counter overlay on active messages */}
            {hasNewMessage[floatingTarget] && (
              <span className="absolute -top-1 -right-1 bg-gradient-to-r from-pink-500 to-rose-600 text-[9px] font-black text-white w-5 h-5 rounded-full flex items-center justify-center shadow-lg border border-white/20 animate-bounce">
                1
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. TRASH CUP DROPZONE TARGET (Only displays during screen movement of floating bubble) */}
      <AnimatePresence>
        {isDragging && (
          <motion.div
            id="intercom-trash-zone"
            initial={{ opacity: 0, y: 70, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 70, scale: 0.8 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] bg-gradient-to-t from-red-600 to-rose-500 text-white flex flex-col items-center justify-center p-4 rounded-full w-24 h-24 shadow-[0_12px_40px_rgba(239,68,68,0.5)] border border-rose-450 hover:bg-rose-500 hover:scale-110 transition-all duration-200"
          >
            <Trash2 size={24} className="animate-bounce" />
            <span className="text-[9px] font-black uppercase mt-1 tracking-widest text-rose-100">{isRtl ? "إخفاء" : "Cacher"}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. FULLSCREEN PHOTO LIGHTBOX VIEWER */}
      <AnimatePresence>
        {previewImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100000] bg-black/80 flex flex-col items-center justify-between p-3 sm:p-6 select-none"
            onClick={() => setPreviewImage(null)}
          >
            {/* Top Toolbar */}
            <div
              className="w-full max-w-4xl flex items-center justify-between py-2.5 px-4 rounded-2xl bg-slate-900/95 border border-slate-800 shadow-2xl z-20"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold">
                  <ImageIcon size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-cyan-400 flex items-center gap-2">
                    {previewImage.senderName}
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    {new Date(previewImage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(previewImage.timestamp).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-1.5">
                {/* Rotate */}
                <button
                  type="button"
                  onClick={() => setPreviewRotation(prev => (prev + 90) % 360)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/60 transition-colors cursor-pointer"
                  title={isRtl ? "تدوير 90°" : "Pivoter à 90°"}
                >
                  <RotateCw size={16} />
                </button>

                {/* Download */}
                <button
                  type="button"
                  onClick={(e) => handleDownloadImage(e, previewImage.url, previewImage.senderName)}
                  className="p-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white border border-blue-400/40 transition-colors cursor-pointer shadow-md"
                  title={isRtl ? "تحميل الصورة" : "Télécharger l'image"}
                >
                  <Download size={16} />
                </button>

                {/* Close */}
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="p-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border border-rose-500/40 transition-colors cursor-pointer ml-1 shadow-md"
                  title={isRtl ? "إغلاق (Échap)" : "Fermer (Échap)"}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Main Image Display Area */}
            <div
              className="flex-1 w-full flex items-center justify-center p-2 sm:p-4 overflow-hidden"
              onClick={() => setPreviewImage(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="relative max-w-full max-h-full flex items-center justify-center cursor-default"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={previewImage.url}
                  alt="Aperçu"
                  style={{
                    transform: previewRotation ? `rotate(${previewRotation}deg)` : undefined,
                    transition: 'transform 0.2s ease-out'
                  }}
                  className="max-h-[80vh] max-w-[92vw] object-contain rounded-2xl shadow-2xl border border-white/10"
                  referrerPolicy="no-referrer"
                />
              </motion.div>
            </div>

            {/* Helper Caption */}
            <div
              className="py-1 px-4 text-center text-xs text-slate-400 font-medium"
              onClick={(e) => e.stopPropagation()}
            >
              <span>{isRtl ? "انقر خارج الصورة أو اضغط Échap للإغلاق" : "Cliquez en dehors de l'image ou appuyez sur Échap pour fermer"}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
