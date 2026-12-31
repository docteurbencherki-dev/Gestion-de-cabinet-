import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { isStaticWebWithoutServer } from "../lib/staticWebFallback";

export type CallStatus = "idle" | "calling" | "connected";

interface SanedDzContextType {
  status: CallStatus;
  callerRole: "doctor" | "nurse" | null;
  currentViewRole: "doctor" | "nurse" | null;
  registerViewRole: (role: "doctor" | "nurse") => void;
  callNurse: (target?: string) => void;
  callDoctor: (target?: string) => void;
  acceptCall: () => void;
  endCall: () => void;
  isIncoming: boolean;
  callTarget: string | null;
}

const SanedDzContext = createContext<SanedDzContextType | undefined>(undefined);

export function SanedDzProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<CallStatus>("idle");
  const [callerRole, setCallerRole] = useState<"doctor" | "nurse" | null>(null);
  const [isIncoming, setIsIncoming] = useState(false);
  const [currentViewRole, setCurrentViewRole] = useState<"doctor" | "nurse" | null>(null);
  const [callTarget, setCallTarget] = useState<string | null>(null);

  // References to bypass React closures issues inside socket event handlers
  const statusRef = useRef<CallStatus>("idle");
  const currentViewRoleRef = useRef<"doctor" | "nurse" | null>(null);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    currentViewRoleRef.current = currentViewRole;
  }, [currentViewRole]);

  // Mic streaming refs
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  
  // Simulated BroadcastChannel for Live Local Network Sim (Perfect for Electron / Tabs)
  const channelRef = useRef<BroadcastChannel | null>(null);
  
  // Real-time socket reference for cross-device support (Works on Mobile & Desktop)
  const socketRef = useRef<any>(null);
  
  // Synthesizer for elegant notification alerts and call ringtops
  const audioContextRef = useRef<AudioContext | null>(null);

  const playSynthesizedSound = (type: "call" | "accept" | "end") => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      if (type === "call") {
        // High-low friendly chime for alert
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc1.type = "sine";
        osc1.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc1.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15); // E5

        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(293.66, ctx.currentTime); // D4
        osc2.frequency.setValueAtTime(329.63, ctx.currentTime + 0.15); // E4

        gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);

        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc1.start();
        osc2.start();
        osc1.stop(ctx.currentTime + 0.4);
        osc2.stop(ctx.currentTime + 0.4);
      } else if (type === "accept") {
        // Double friendly success beep
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16); // G5

        gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === "end") {
        // Soft descending tone
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(440, ctx.currentTime); // A4
        osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.25); // A3

        gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      }
    } catch (e) {
      console.warn("Audio Context sound failed (blocked by browser policy until interaction):", e);
    }
  };

  useEffect(() => {
    const handleIncomingCallEvent = (data: any) => {
      const { type, role } = data;
      
      if (type === "CALL_START") {
        setStatus("calling");
        setCallerRole(role);
        setCallTarget(data.target || null);
        setIsIncoming(true);
        playSynthesizedSound("call");
      } else if (type === "CALL_ACCEPT") {
        setStatus("connected");
        setIsIncoming(false);
        playSynthesizedSound("accept");
      } else if (type === "CALL_END") {
        setStatus("idle");
        setCallerRole(null);
        setCallTarget(null);
        setIsIncoming(false);
        playSynthesizedSound("end");
      } else if (type === "AUDIO_STREAM") {
        // Play local tab broadcasted audio without feedback
        const { audio, senderRole } = data;
        if (senderRole !== currentViewRoleRef.current && statusRef.current === "connected") {
          const player = new Audio(audio);
          player.play().catch(() => {});
        }
      }
    };

    // 1. We instantiate BroadcastChannel to simulate inter-device / inter-window local network
    try {
      const channel = new BroadcastChannel("saned-dz-local-network");
      channelRef.current = channel;

      channel.onmessage = (event) => {
        handleIncomingCallEvent(event.data);
      };
    } catch (err) {
      console.error("BroadcastChannel is not supported in this sandbox framework environment:", err);
    }

    // 2. Real-time Multi-device local network socket.io configuration (works across mobile and desktop!)
    if (!isStaticWebWithoutServer()) {
      try {
        const socketInstance = io(window.location.origin);
        socketRef.current = socketInstance;

      socketInstance.on("saned-broadcast-receive", (data: any) => {
        handleIncomingCallEvent(data);
      });

      // Handle real-time duplex intercom voice streaming across devices
      socketInstance.on("saned-audio-stream-receive", (data: any) => {
        const { audio, senderRole } = data;
        const myRole = currentViewRoleRef.current;
        // Don't play back if it's an echo from self
        if (myRole && senderRole && myRole === senderRole) {
          return;
        }
        if (statusRef.current === "connected" && audio) {
          const audioPlayer = new Audio(audio);
          audioPlayer.play().catch((e) => {
            console.warn("Audio stream chunk play warning:", e);
          });
        }
      });
      } catch (err) {
        console.error("Failed to connect socket.io client for Saned DZ:", err);
      }
    }

    return () => {
      if (channelRef.current) {
        channelRef.current.close();
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  // 3. Microphone voice streamer: broadcasts speech chunks when call state is "connected"
  useEffect(() => {
    if (status !== "connected") {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
        } catch (e) {}
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
      mediaRecorderRef.current = null;
      return;
    }

    let isSubscribed = true;

    async function activateMicrophoneStream() {
      try {
        console.log("Requesting mic stream for walkie-talkie role:", currentViewRoleRef.current);
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        if (!isSubscribed) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        mediaStreamRef.current = stream;

        // Interval-based slice recorder to ensure each chunk has a valid header and plays cleanly
        const sliceInterval = setInterval(() => {
          if (!isSubscribed || statusRef.current !== "connected" || !mediaStreamRef.current) return;
          
          let recorder: MediaRecorder;
          try {
            recorder = new MediaRecorder(mediaStreamRef.current, { mimeType: "audio/webm;codecs=opus" });
          } catch (err) {
            recorder = new MediaRecorder(mediaStreamRef.current);
          }

          const chunks: Blob[] = [];
          recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) chunks.push(e.data);
          };

          recorder.onstop = () => {
            if (chunks.length > 0 && isSubscribed && statusRef.current === "connected") {
              const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
              const reader = new FileReader();
              reader.readAsDataURL(blob);
              reader.onloadend = () => {
                const base64data = reader.result as string;
                if (base64data && isSubscribed && statusRef.current === "connected") {
                  if (socketRef.current) {
                    socketRef.current.emit("saned-audio-stream", {
                      audio: base64data,
                      senderRole: currentViewRoleRef.current,
                    });
                  }
                  if (channelRef.current) {
                    channelRef.current.postMessage({
                      type: "AUDIO_STREAM",
                      audio: base64data,
                      senderRole: currentViewRoleRef.current,
                    });
                  }
                }
              };
            }
          };

          recorder.start();
          setTimeout(() => {
            if (recorder.state === "recording") {
              try { recorder.stop(); } catch (e) {}
            }
          }, 450);
        }, 500);

        mediaRecorderRef.current = { stop: () => clearInterval(sliceInterval) } as any;
      } catch (err) {
        console.warn("Failed to activate microphone voice transmission:", err);
      }
    }

    const timer = setTimeout(() => {
      activateMicrophoneStream();
    }, 150);

    return () => {
      isSubscribed = false;
      clearTimeout(timer);
      if (mediaRecorderRef.current) {
        try { mediaRecorderRef.current.stop(); } catch (e) {}
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      mediaRecorderRef.current = null;
      mediaStreamRef.current = null;
    };
  }, [status]);

  const registerViewRole = (role: "doctor" | "nurse") => {
    setCurrentViewRole(role);
  };

  const callNurse = (target?: string) => {
    setCurrentViewRole("doctor");
    setStatus("calling");
    setCallerRole("doctor");
    setCallTarget(target || null);
    setIsIncoming(false);
    playSynthesizedSound("call");

    const eventPayload = { type: "CALL_START", role: "doctor", target };
    if (socketRef.current) {
      socketRef.current.emit("saned-broadcast", eventPayload);
    }
    if (channelRef.current) {
      channelRef.current.postMessage(eventPayload);
    }
  };

  const callDoctor = (target?: string) => {
    setCurrentViewRole("nurse");
    setStatus("calling");
    setCallerRole("nurse");
    setCallTarget(target || null);
    setIsIncoming(false);
    playSynthesizedSound("call");

    const eventPayload = { type: "CALL_START", role: "nurse", target };
    if (socketRef.current) {
      socketRef.current.emit("saned-broadcast", eventPayload);
    }
    if (channelRef.current) {
      channelRef.current.postMessage(eventPayload);
    }
  };

  const acceptCall = () => {
    setStatus("connected");
    setIsIncoming(false);
    playSynthesizedSound("accept");

    const eventPayload = { type: "CALL_ACCEPT", role: currentViewRole || "nurse" };
    if (socketRef.current) {
      socketRef.current.emit("saned-broadcast", eventPayload);
    }
    if (channelRef.current) {
      channelRef.current.postMessage(eventPayload);
    }
  };

  const endCall = () => {
    setStatus("idle");
    setCallerRole(null);
    setCallTarget(null);
    setIsIncoming(false);
    playSynthesizedSound("end");

    const eventPayload = { type: "CALL_END" };
    if (socketRef.current) {
      socketRef.current.emit("saned-broadcast", eventPayload);
    }
    if (channelRef.current) {
      channelRef.current.postMessage(eventPayload);
    }
  };

  return (
    <SanedDzContext.Provider
      value={{
        status,
        callerRole,
        currentViewRole,
        registerViewRole,
        callNurse,
        callDoctor,
        acceptCall,
        endCall,
        isIncoming,
        callTarget,
      }}
    >
      {children}
    </SanedDzContext.Provider>
  );
}

export function useSanedDz() {
  const context = useContext(SanedDzContext);
  if (!context) {
    throw new Error("useSanedDz must be used within a SanedDzProvider");
  }
  return context;
}
