import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { PatientPhoto } from '../../types';

interface DossierPhotoLightboxModalProps {
  viewPhotoUrl: string | null;
  setViewPhotoUrl: (url: string | null) => void;
  viewPhotoGallery: PatientPhoto[];
  viewPhotoIndex: number;
  setViewPhotoIndex: (index: number) => void;
}

export const DossierPhotoLightboxModal: React.FC<DossierPhotoLightboxModalProps> = ({
  viewPhotoUrl,
  setViewPhotoUrl,
  viewPhotoGallery,
  viewPhotoIndex,
  setViewPhotoIndex,
}) => {
  React.useEffect(() => {
    if (!viewPhotoUrl) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewPhotoUrl(null);
      } else if (e.key === 'ArrowRight') {
        if (viewPhotoGallery.length > 1) {
          e.preventDefault();
          const nextIndex =
            (viewPhotoIndex + 1) % viewPhotoGallery.length;
          setViewPhotoIndex(nextIndex);
          setViewPhotoUrl(viewPhotoGallery[nextIndex].url);
        }
      } else if (e.key === 'ArrowLeft') {
        if (viewPhotoGallery.length > 1) {
          e.preventDefault();
          const nextIndex =
            (viewPhotoIndex - 1 + viewPhotoGallery.length) %
            viewPhotoGallery.length;
          setViewPhotoIndex(nextIndex);
          setViewPhotoUrl(viewPhotoGallery[nextIndex].url);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewPhotoUrl, setViewPhotoUrl, viewPhotoGallery, viewPhotoIndex, setViewPhotoIndex]);

  if (!viewPhotoUrl) return null;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 bg-black/80 z-[9999] flex items-center justify-center p-4 sm:p-6"
        onClick={() => setViewPhotoUrl(null)}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative max-w-4xl w-full bg-white rounded-[2.5rem] p-3 shadow-2xl z-10"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => setViewPhotoUrl(null)}
            className="absolute -top-4 -right-4 w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-2xl text-slate-900 hover:text-rose-600 transition-all hover:scale-110 active:scale-95 z-30 border border-slate-100"
          >
            <X size={28} />
          </button>

          {viewPhotoGallery.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const nextIndex =
                    (viewPhotoIndex - 1 + viewPhotoGallery.length) %
                    viewPhotoGallery.length;
                  setViewPhotoIndex(nextIndex);
                  setViewPhotoUrl(viewPhotoGallery[nextIndex].url);
                }}
                className="absolute -left-16 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 hover:bg-white/40 backdrop-blur-md rounded-full flex items-center justify-center shadow-2xl text-white transition-all hover:scale-110 active:scale-95 z-20 border border-white/30 hidden md:flex"
              >
                <ChevronLeft size={32} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const nextIndex =
                    (viewPhotoIndex + 1) % viewPhotoGallery.length;
                  setViewPhotoIndex(nextIndex);
                  setViewPhotoUrl(viewPhotoGallery[nextIndex].url);
                }}
                className="absolute -right-16 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 hover:bg-white/40 backdrop-blur-md rounded-full flex items-center justify-center shadow-2xl text-white transition-all hover:scale-110 active:scale-95 z-20 border border-white/30 hidden md:flex"
              >
                <ChevronRight size={32} />
              </button>

              <div className="absolute -bottom-16 left-0 right-0 flex justify-center gap-6 md:hidden">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const nextIndex =
                      (viewPhotoIndex - 1 + viewPhotoGallery.length) %
                      viewPhotoGallery.length;
                    setViewPhotoIndex(nextIndex);
                    setViewPhotoUrl(viewPhotoGallery[nextIndex].url);
                  }}
                  className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/30 active:scale-90 transition-transform"
                >
                  <ChevronLeft size={32} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const nextIndex =
                      (viewPhotoIndex + 1) % viewPhotoGallery.length;
                    setViewPhotoIndex(nextIndex);
                    setViewPhotoUrl(viewPhotoGallery[nextIndex].url);
                  }}
                  className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/30 active:scale-90 transition-transform"
                >
                  <ChevronRight size={32} />
                </button>
              </div>
            </>
          )}

          <div className="rounded-[2rem] overflow-hidden bg-white border-4 border-white shadow-inner">
            <img
              src={viewPhotoUrl}
              alt="Patient view"
              className="w-full h-auto max-h-[75vh] object-contain mx-auto"
              onDoubleClick={() => setViewPhotoUrl(null)}
            />
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
