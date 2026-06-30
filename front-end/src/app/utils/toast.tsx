import { toast as sonnerToast } from "sonner";
import { CheckCircle2, AlertCircle, Info, XCircle } from "lucide-react";

const PremiumToast = ({ message, type }: { message: string, type: 'success' | 'error' | 'info' | 'warning' }) => {
  const icons = {
    success: <CheckCircle2 className="w-6 h-6 text-green-500" />,
    error: <XCircle className="w-6 h-6 text-red-500" />,
    info: <Info className="w-6 h-6 text-blue-500" />,
    warning: <AlertCircle className="w-6 h-6 text-orange-500" />,
  };

  const colors = {
    success: "border-green-500/20 bg-green-50/90 dark:bg-green-900/20",
    error: "border-red-500/20 bg-red-50/90 dark:bg-red-900/20",
    info: "border-blue-500/20 bg-blue-50/90 dark:bg-blue-900/20",
    warning: "border-orange-500/20 bg-orange-50/90 dark:bg-orange-900/20",
  };

  return (
    <div className={`flex items-center gap-3 px-6 py-4 rounded-2xl border backdrop-blur-md shadow-2xl animate-in fade-in zoom-in duration-300 ${colors[type]}`}>
      {icons[type]}
      <p className="text-sm font-bold text-gray-900 dark:text-white leading-tight">
        {message}
      </p>
    </div>
  );
};

export const toast = {
  success: (message: string) => 
    sonnerToast.custom((t) => <PremiumToast message={message} type="success" />, { duration: 3000 }),
  error: (message: string) => 
    sonnerToast.custom((t) => <PremiumToast message={message} type="error" />, { duration: 4000 }),
  info: (message: string) => 
    sonnerToast.custom((t) => <PremiumToast message={message} type="info" />, { duration: 3000 }),
  warning: (message: string) => 
    sonnerToast.custom((t) => <PremiumToast message={message} type="warning" />, { duration: 4000 }),
};
