import React, { useState, useEffect, useRef } from "react";
import { 
  
  
  
  
  
  Tv,
  Upload,
  FileVideo,
  
} from "lucide-react";

interface LocalVideo {
  id: string;
  title: string;
  url: string;
  size: string;
  type: string;
  duration?: string;
}

interface Props {
  lang: "fr" | "ar" | "en";
  onClose: () => void;
}

export default function DoctorVideoScreen({ lang, onClose }: Props) {
  const [activeVideo, setActiveVideo] = useState<LocalVideo | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoPlayerRef = useRef<HTMLVideoElement>(null);

  // Revoke object URL on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (activeVideo) {
        try {
          URL.revokeObjectURL(activeVideo.url);
        } catch (e) {}
      }
    };
  }, [activeVideo]);

  const handleFiles = (fileList: FileList) => {
    if (fileList.length > 0) {
      const file = fileList[0];
      if (file.type.startsWith("video/")) {
        // Revoke the old video URL if exists
        if (activeVideo) {
          try {
            URL.revokeObjectURL(activeVideo.url);
          } catch (e) {}
        }

        const objectUrl = URL.createObjectURL(file);
        setActiveVideo({
          id: "local-" + Date.now(),
          title: file.name,
          url: objectUrl,
          size: (file.size / (1024 * 1024)).toFixed(1) + " Mo",
          type: file.type
        });
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="bg-slate-950 rounded-[3rem] border border-slate-800 shadow-[0_25px_60px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col hover:border-slate-700 transition-colors text-slate-100 p-1">
      {/* Top Video Header */}
      <div className="px-6 sm:px-8 py-5 border-b border-slate-900 bg-slate-900/60 backdrop-blur-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shadow-lg">
            <Tv size={22} className="stroke-[2.5]" />
          </div>
          <div className="text-left">
            <h2 className="text-lg font-black tracking-tight uppercase text-white flex items-center gap-2">
              {lang === "ar" ? "شاشة وسائط العيادة" : "Écran Multimédia Clinique"}
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[9px] border border-indigo-500/30 font-black tracking-wider uppercase">
                {lang === "ar" ? "ملف محلي" : "Vidéo Locale"}
              </span>
            </h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">
              {lang === "ar" ? "تشغيل الفيديوهات مباشرة من جهاز الكمبيوتر في وضع ملء الشاشة" : "Chambre de diffusion ou d'attente à partir d'un fichier local"}
            </p>
          </div>
        </div>

        {/* Action controls */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
          {/* File Input (hidden) */}
          <input 
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="video/*"
            className="hidden"
          />

          <button
            onClick={triggerFileInput}
            className="px-5 py-2.5 rounded-xl bg-indigo-650 hover:bg-indigo-600 text-white text-xs font-black uppercase tracking-wider transition-all border border-indigo-600 shadow-[0_2px_10px_rgba(99,102,241,0.2)] flex items-center gap-2"
          >
            <Upload size={14} />
            <span>{lang === "ar" ? "اختر فيديو" : "Choisir une vidéo"}</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-350 hover:text-white text-xs font-black uppercase tracking-wider transition-all border border-slate-700/50"
          >
            {lang === "ar" ? "عودة للوحة" : "Retour"}
          </button>
        </div>
      </div>

      {/* Main Single Column Content */}
      <div className="p-6 flex flex-col gap-4">
        
        {/* Cinema Screen Container - Styled to fit comfortably within the viewport without overflowing */}
        <div className="w-full max-h-[55vh] min-h-[250px] md:min-h-[380px] lg:min-h-[440px] aspect-video bg-black rounded-[2.5rem] overflow-hidden border border-slate-800 shadow-2xl relative group flex flex-col justify-center items-center">
          {activeVideo ? (
            <video
              ref={videoPlayerRef}
              key={activeVideo.id}
              src={activeVideo.url}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain bg-black transition-all"
            />
          ) : (
            <div 
              onClick={triggerFileInput}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className="flex flex-col items-center justify-center p-8 text-center space-y-4 text-slate-400 bg-slate-900/10 hover:bg-slate-900/20 w-full h-full cursor-pointer transition-all border-2 border-dashed border-slate-800 hover:border-indigo-500 rounded-[2rem] group"
            >
              <div className="w-16 h-16 rounded-3xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20 group-hover:scale-110 transition-transform">
                <Upload size={32} />
              </div>
              <div>
                <h3 className="text-white font-extrabold text-base uppercase tracking-wider">
                  {lang === "ar" ? "اسحب ملف الفيديو هنا أو انقر للاختيار" : "Glissez-déposez votre vidéo ici ou cliquez pour choisir"}
                </h3>
                <p className="text-xs text-slate-400 mt-1.5 max-w-md mx-auto leading-relaxed">
                  {lang === "ar" 
                    ? "اختر أي فيديو تثقيفي طبي أو ترفيهي (.mp4, .webm...) لعرضه بكفاءة وسرعة للمرضى" 
                    : "Sélectionnez un fichier vidéo d'éducation thérapeutique ou d'ambiance (.mp4, .webm...) à diffuser directement."}
                </p>
              </div>
              <span className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md">
                {lang === "ar" ? "اختر ملف فيديو" : "Parcourir l'ordinateur"}
              </span>
            </div>
          )}
        </div>

        {/* Optional video details info bar at the feet */}
        {activeVideo && (
          <div className="flex items-center justify-between px-5 py-3.5 bg-slate-900/40 border border-slate-900/60 rounded-[1.8rem]">
            <div className="flex items-center gap-3">
              <FileVideo size={16} className="text-indigo-400" />
              <div className="text-left">
                <span className="text-[9px] text-indigo-300 font-extrabold uppercase tracking-widest">{activeVideo.size}</span>
                <span className="text-xs font-bold text-slate-300 truncate max-w-md block leading-tight">{activeVideo.title}</span>
              </div>
            </div>

            <button
              onClick={() => {
                if (activeVideo) {
                  try {
                    URL.revokeObjectURL(activeVideo.url);
                  } catch (e) {}
                }
                setActiveVideo(null);
              }}
              className="text-slate-500 hover:text-rose-400 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 p-1 px-3 rounded-lg hover:bg-rose-500/10"
            >
              <span>{lang === "ar" ? "إغلاق الفيديو" : "Fermer"}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
