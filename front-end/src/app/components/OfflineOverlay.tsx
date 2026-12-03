import React, { useState, useEffect } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { Network } from '@capacitor/network';
import { motion, AnimatePresence } from 'motion/react';

export function OfflineOverlay() {
  const [isOffline, setIsOffline] = useState(false);
  const [checking, setChecking] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    let active = true;
    let listenerPromise: Promise<any> | null = null;
    let webOnlineCleanup: (() => void) | null = null;

    // 1. Initial check
    const checkNetwork = async () => {
      try {
        const status = await Network.getStatus();
        if (active) {
          setIsOffline(!status.connected);
        }
      } catch (err) {
        console.error('Error checking network status:', err);
        if (active) {
          setIsOffline(!navigator.onLine);
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    };

    checkNetwork();

    // 2. Setup listeners
    const setupListeners = async () => {
      try {
        listenerPromise = Network.addListener('networkStatusChange', (status) => {
          if (active) {
            setIsOffline((prevOffline) => {
              if (prevOffline && status.connected) {
                // If we were offline and now we are online, trigger a reload to refresh dashboard values
                window.location.reload();
              }
              return !status.connected;
            });
          }
        });
        await listenerPromise;
      } catch (err) {
        console.error('Error setting up native network listener:', err);
        // Fallback to standard web listeners
        const handleOnline = () => {
          if (active) {
            setIsOffline((prevOffline) => {
              if (prevOffline) {
                window.location.reload();
              }
              return false;
            });
          }
        };
        const handleOffline = () => {
          if (active) setIsOffline(true);
        };
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        webOnlineCleanup = () => {
          window.removeEventListener('online', handleOnline);
          window.removeEventListener('offline', handleOffline);
        };
      }
    };

    setupListeners();

    return () => {
      active = false;
      if (listenerPromise) {
        listenerPromise.then((handle) => {
          if (handle && typeof handle.remove === 'function') {
            handle.remove();
          }
        });
      }
      if (webOnlineCleanup) {
        webOnlineCleanup();
      }
    };
  }, []);

  const handleRetry = async () => {
    setIsRetrying(true);
    // Add a tiny delay to simulate a real check/give the network a second to bind
    await new Promise((resolve) => setTimeout(resolve, 800));
    try {
      const status = await Network.getStatus();
      if (status.connected) {
        setIsOffline(false);
        // Fully restore/refresh data by reloading the application
        window.location.reload();
      } else {
        // Still offline, remain on this screen
        setIsOffline(true);
      }
    } catch (err) {
      if (navigator.onLine) {
        setIsOffline(false);
        window.location.reload();
      } else {
        window.location.reload();
      }
    } finally {
      setIsRetrying(false);
    }
  };

  if (checking || !isOffline) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[9999] bg-white/60 dark:bg-gray-950/60 backdrop-blur-xl flex flex-col items-center justify-center p-4 selection:bg-purple-500/30"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: 'spring', duration: 0.5 }}
          className="bg-white/90 dark:bg-gray-900/90 backdrop-blur-md p-8 rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.15)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5)] max-w-sm w-full text-center border border-white/40 dark:border-gray-800/40 relative overflow-hidden"
        >
          {/* Decorative subtle background gradient blobs */}
          <div className="absolute -top-16 -left-16 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

          <motion.div
            animate={{
              y: [0, -4, 0],
            }}
            transition={{
              repeat: Infinity,
              duration: 2.5,
              ease: 'easeInOut',
            }}
            className="w-20 h-20 bg-gradient-to-tr from-red-500/10 to-pink-500/10 dark:from-red-500/20 dark:to-pink-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-red-500/20 shadow-inner"
          >
            <WifiOff className="w-10 h-10 text-red-500 dark:text-red-400" />
          </motion.div>

          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 tracking-tight">
            No Internet Connection
          </h2>
          <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed mb-8 px-2">
            Unable to fetch data due to no internet. Please check your network connection and try again.
          </p>

          <Button
            onClick={handleRetry}
            disabled={isRetrying}
            className="w-full h-12 bg-gradient-to-r from-[var(--accent)] to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:from-[var(--accent)]/50 disabled:to-blue-600/50 text-white rounded-2xl font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-all duration-300 transform active:scale-95"
          >
            <RefreshCw className={`w-5 h-5 ${isRetrying ? 'animate-spin' : ''}`} />
            {isRetrying ? 'Checking connection...' : 'Retry'}
          </Button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

