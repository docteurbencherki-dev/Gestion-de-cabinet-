import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle } from 'lucide-react';
import { getTranslation, Language } from '../../lib/translations';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  type?: 'danger' | 'warning' | 'info';
  isAlert?: boolean;
  lang?: Language;
  isAbsolute?: boolean;
  zIndex?: number;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  type = 'danger',
  isAlert = false,
  lang = 'fr',
  isAbsolute = false,
  zIndex
}) => {
  const dict = getTranslation(lang);
  const confirmText = isAlert ? 'OK' : dict.common.confirm;
  const cancelText = dict.common.cancel;

  const colors = {
    danger: 'from-rose-500 to-rose-600 shadow-rose-200 text-rose-500 bg-rose-50',
    warning: 'from-amber-500 to-amber-600 shadow-amber-200 text-amber-500 bg-amber-50',
    info: 'from-blue-500 to-blue-600 shadow-blue-200 text-blue-500 bg-blue-50'
  };

  const btnColors = {
    danger: 'bg-rose-600 hover:bg-rose-700 shadow-rose-200',
    warning: 'bg-amber-600 hover:bg-amber-700 shadow-amber-200',
    info: 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'
  };

  const dialogNode = (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={zIndex ? { zIndex } : undefined}
            className={`${isAbsolute ? 'absolute rounded-3xl' : 'fixed'} inset-0 bg-slate-900/60 backdrop-blur-sm z-[999]`}
            onClick={onCancel}
          />
          <div
            style={zIndex ? { zIndex: zIndex + 10 } : undefined}
            className={`${isAbsolute ? 'absolute rounded-3xl' : 'fixed'} inset-0 flex items-center justify-center p-4 z-[1000] pointer-events-none`}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="pointer-events-auto w-full max-w-sm bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100"
            >
              <div className="p-8 text-center">
                <div className={`w-20 h-20 mx-auto rounded-3xl ${colors[type].split(' ').slice(3).join(' ')} flex items-center justify-center mb-6 shadow-inner`}>
                  <AlertCircle size={40} className={colors[type].split(' ')[2]} />
                </div>
                
                <h3 className="text-2xl font-black text-slate-900 mb-2">
                  {title}
                </h3>
                
                <p className="text-slate-500 font-medium leading-relaxed">
                  {message}
                </p>
              </div>

              <div className="p-6 bg-slate-50 flex gap-3">
                {!isAlert && (
                  <button
                    onMouseEnter={() => {}} 
                    onClick={onCancel}
                    className="flex-1 py-4 bg-white text-slate-500 rounded-2xl font-bold border border-slate-200 hover:bg-slate-100 transition-all active:scale-95"
                  >
                    {cancelText}
                  </button>
                )}
                <button
                  onClick={() => {
                    onConfirm();
                    if (isAlert) onCancel(); // Auto-close alerts on confirm
                  }}
                  className={`flex-1 py-4 text-white rounded-2xl font-bold shadow-lg transition-all active:scale-95 ${btnColors[type]}`}
                >
                  {confirmText}
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );

  if (!isAbsolute && typeof document !== 'undefined') {
    return createPortal(dialogNode, document.body);
  }

  return dialogNode;
};

export default ConfirmDialog;
