import { motion, AnimatePresence } from "motion/react";
import { useEffect, useState } from "react";
import { Wallet } from "lucide-react";

interface SplashScreenProps {
  onComplete: () => void;
  userMode?: string;
}

export function SplashScreen({ onComplete, userMode = 'student' }: SplashScreenProps) {
  const isEmployee = userMode === 'employee';
  const [showLogo, setShowLogo] = useState(false);
  const [showText, setShowText] = useState(false);
  const [showSlogan, setShowSlogan] = useState(false);

  useEffect(() => {
    // Sequence of animations
    const logoTimer = setTimeout(() => setShowLogo(true), 200);
    const textTimer = setTimeout(() => setShowText(true), 800);
    const sloganTimer = setTimeout(() => setShowSlogan(true), 1400);
    const completeTimer = setTimeout(() => onComplete(), 3000);

    return () => {
      clearTimeout(logoTimer);
      clearTimeout(textTimer);
      clearTimeout(sloganTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gray-900 overflow-hidden">
      {/* Background Glow */}
      <motion.div
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 0.15, scale: 1 }}
        transition={{ duration: 1.5, ease: "easeOut" }}
        className={`absolute w-[500px] h-[500px] ${isEmployee ? 'bg-blue-600' : 'bg-[var(--accent)]'} rounded-full blur-[120px]`}
      />
      
      <div className="relative flex flex-col items-center">
        {/* Logo Animation */}
        <AnimatePresence>
          {showLogo && (
            <motion.div
              initial={{ scale: 0, rotate: -180, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ 
                type: "spring",
                stiffness: 260,
                damping: 20,
                duration: 0.8 
              }}
              className={`w-24 h-24 bg-gradient-to-br ${isEmployee ? 'from-blue-500 to-cyan-500' : 'from-[var(--accent)] to-blue-500'} rounded-2xl flex items-center justify-center shadow-2xl ${isEmployee ? 'shadow-blue-500/20' : 'shadow-purple-500/20'} mb-8`}
            >
              <Wallet className="w-12 h-12 text-white" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Brand Name Animation */}
        <div className="overflow-hidden h-12 mb-2">
          <AnimatePresence>
            {showText && (
              <motion.h1
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="text-4xl font-bold text-white tracking-tight"
              >
                CampusSpend
              </motion.h1>
            )}
          </AnimatePresence>
        </div>

        {/* Slogan Animation */}
        <div className="overflow-hidden h-6">
          <AnimatePresence>
            {showSlogan && (
              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className={`${isEmployee ? 'text-blue-400' : 'text-[var(--accent)]'} font-medium tracking-wide`}
              >
                Spend Smart, Save Smarter
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Loading Bar (Zomato style subtle indicator) */}
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: "40%" }}
        transition={{ duration: 2.5, ease: "easeInOut" }}
        className={`absolute bottom-12 h-0.5 bg-gradient-to-r from-transparent ${isEmployee ? 'via-blue-500' : 'via-purple-500'} to-transparent opacity-50`}
      />
    </div>
  );
}
