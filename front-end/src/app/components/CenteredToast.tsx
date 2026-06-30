import { motion } from "motion/react";
import { CheckCircle2, AlertCircle, X, Info } from "lucide-react";
import { createPortal } from "react-dom";

interface CenteredToastProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  type?: 'success' | 'error' | 'info' | 'warning';
  onClose?: () => void;
}

export const CenteredToast = ({ title, description, icon, type = 'success', onClose }: CenteredToastProps) => {
  const getIcon = () => {
    if (icon) return icon;
    switch (type) {
      case 'success': return <CheckCircle2 className="w-8 h-8" />;
      case 'error': return <X className="w-8 h-8" />;
      case 'warning': return <AlertCircle className="w-8 h-8" />;
      case 'info': return <Info className="w-8 h-8" />;
      default: return <CheckCircle2 className="w-8 h-8" />;
    }
  };

  const getColors = () => {
    switch (type) {
      case 'success': return 'bg-green-500/20 text-green-500';
      case 'error': return 'bg-red-500/20 text-red-500';
      case 'warning': return 'bg-orange-500/20 text-orange-500';
      case 'info': return 'bg-blue-500/20 text-blue-500';
      default: return 'bg-green-500/20 text-green-500';
    }
  };

  const content = (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
      className="fixed inset-0 flex items-center justify-center z-[9999] pointer-events-none"
    >
      <div className="bg-gray-900/95 backdrop-blur-xl border border-gray-800 p-8 rounded-[32px] shadow-2xl flex flex-col items-center gap-4 min-w-[280px] max-w-[85vw] text-center pointer-events-auto relative">
        {onClose && (
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-gray-500 hover:text-white transition-colors rounded-full hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${getColors()}`}>
          {getIcon()}
        </div>
        <div>
          <h3 className="text-xl font-bold text-white mb-1">{title}</h3>
          <p className="text-sm text-gray-400 font-medium">{description}</p>
        </div>
      </div>
    </motion.div>
  );

  if (typeof window === "undefined" || !document.body) {
    return null;
  }

  return createPortal(content, document.body);
};
