import React from "react";
import { CheckCircle2, AlertTriangle, X } from "lucide-react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { motion, AnimatePresence } from "motion/react";

interface CustomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  title: string;
  message: string;
  type?: 'success' | 'warning' | 'danger' | 'info';
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
}

export function CustomModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  type = 'info',
  confirmText = 'Done',
  cancelText = 'Cancel',
  showCancel = false
}: CustomModalProps) {
  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center text-green-600 dark:text-green-400 mb-6 scale-110">
          <CheckCircle2 className="w-12 h-12" />
        </div>;
      case 'warning':
      case 'danger':
        return <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center text-red-600 dark:text-red-400 mb-6 scale-110">
          <AlertTriangle className="w-12 h-12" />
        </div>;
      default:
        return <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 mb-6 scale-110">
          <CheckCircle2 className="w-12 h-12" />
        </div>;
    }
  };

  const getButtonClass = () => {
    switch (type) {
      case 'success':
        return "bg-blue-600 hover:bg-blue-700 text-white w-full h-12 rounded-xl text-lg font-bold shadow-lg shadow-blue-500/25";
      case 'danger':
        return "bg-red-600 hover:bg-red-700 text-white flex-1 h-12 rounded-xl font-bold shadow-lg shadow-red-500/25";
      default:
        return "bg-gray-900 hover:bg-black text-white flex-1 h-12 rounded-xl font-bold shadow-lg shadow-gray-900/25";
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          
          {/* Modal Card */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            <Card className="w-full max-w-[340px] bg-white dark:bg-gray-800 p-8 pt-10 rounded-[32px] border-0 shadow-2xl relative flex flex-col items-center text-center">
              <button 
                onClick={onClose}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              {getIcon()}

              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 leading-tight">
                {title}
              </h3>
              
              <p className="text-gray-500 dark:text-gray-400 mb-8 leading-relaxed text-sm px-2">
                {message}
              </p>

              <div className="flex gap-3 w-full">
                {showCancel && (
                  <Button
                    variant="outline"
                    onClick={onClose}
                    className="flex-1 h-12 border-2 border-gray-100 dark:border-gray-700 rounded-xl font-bold dark:text-white"
                  >
                    {cancelText}
                  </Button>
                )}
                <Button
                  onClick={() => {
                    if (onConfirm) onConfirm();
                    else onClose();
                  }}
                  className={getButtonClass()}
                >
                  {confirmText}
                </Button>
              </div>
            </Card>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
