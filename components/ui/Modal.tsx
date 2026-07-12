
import React from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';

interface ModalProps {
  children: React.ReactNode;
  title: string;
  onClose: () => void;
}

const Modal: React.FC<ModalProps> = ({ children, title, onClose }) => {
  return (
    <div 
        className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto"
        onClick={onClose}
    >
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="bg-brand-surface/90 backdrop-blur-2xl border border-brand-border rounded-2xl shadow-card-glow w-full max-w-2xl p-6 md:p-8 relative my-8 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Dynamic header neon indicator strip */}
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-brand-primary via-brand-secondary to-brand-accent shadow-[0_0_10px_rgba(0,242,254,0.4)]"></div>

        <div className="flex justify-between items-center mb-6 pt-2">
          <h2 className="text-xl md:text-2xl font-bold font-display tracking-wide text-white">{title}</h2>
          <button 
            onClick={onClose} 
            className="text-brand-text-dark hover:text-white p-1.5 rounded-full hover:bg-white/5 transition-all duration-200"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="text-brand-text-light">
          {children}
        </div>
      </motion.div>
    </div>
  );
};

export default Modal;
