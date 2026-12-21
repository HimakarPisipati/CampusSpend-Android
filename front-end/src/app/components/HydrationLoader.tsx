import { motion, AnimatePresence } from "motion/react";
import { useEffect, useState, useRef } from "react";
import { Wallet, CheckCircle2, Sparkles } from "lucide-react";
import { queryClient } from "../lib/queryClient";
import {
  getUserProfile,
  getTransactions,
  getBudgets,
  getSavingsGoals,
  getDues,
  getReminders,
} from "../../api/services";

interface HydrationLoaderProps {
  onComplete: () => void;
  userMode?: string;
}

interface HydrationTask {
  key: readonly string[];
  label: string;
  fetcher: () => Promise<any>;
}

export function HydrationLoader({
  onComplete,
  userMode = "student",
}: HydrationLoaderProps) {
  const isEmployee = userMode === "employee";
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("Authenticating session...");
  const [completedCount, setCompletedCount] = useState(0);
  const hasStarted = useRef(false);

  const tasks: HydrationTask[] = [
    {
      key: ["userProfile"],
      label: "Authenticating session...",
      fetcher: async () => {
        const res = await getUserProfile();
        return res.data;
      },
    },
    {
      key: ["transactions"],
      label: "Syncing expenses...",
      fetcher: async () => {
        const res = await getTransactions();
        return Array.isArray(res.data) ? res.data : [];
      },
    },
    {
      key: ["budgets"],
      label: "Loading budget limits...",
      fetcher: async () => {
        const res = await getBudgets();
        return Array.isArray(res.data) ? res.data : [];
      },
    },
    {
      key: ["savings"],
      label: "Syncing savings goals...",
      fetcher: async () => {
        const res = await getSavingsGoals();
        return Array.isArray(res.data) ? res.data : [];
      },
    },
    {
      key: ["dues"],
      label: "Checking pending dues...",
      fetcher: async () => {
        const res = await getDues();
        return Array.isArray(res.data) ? res.data : [];
      },
    },
    {
      key: ["reminders"],
      label: "Building analytics dashboard...",
      fetcher: async () => {
        const res = await getReminders();
        return Array.isArray(res.data) ? res.data : [];
      },
    },
  ];

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    let resolved = 0;
    const total = tasks.length;

    const runHydration = async () => {
      await Promise.allSettled(
        tasks.map(async (task) => {
          try {
            const data = await task.fetcher();
            queryClient.setQueryData(task.key, data);
          } catch (err) {
            console.warn(`Hydration warning for ${task.key[0]}:`, err);
          } finally {
            resolved += 1;
            const nextProgress = Math.round((resolved / total) * 100);
            setCompletedCount(resolved);
            setProgress(nextProgress);
            if (resolved < total) {
              setStatusText(tasks[resolved]?.label || "Finalizing workspace...");
            } else {
              setStatusText("Workspace ready!");
            }
          }
        })
      );

      // Brief pause at 100% for smooth visual completion
      setTimeout(() => {
        onComplete();
      }, 350);
    };

    runHydration();
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gray-950 overflow-hidden px-6">
      {/* Ambient Gradient Orbs */}
      <motion.div
        initial={{ opacity: 0.1, scale: 0.8 }}
        animate={{ opacity: [0.15, 0.28, 0.15], scale: [0.95, 1.08, 0.95] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className={`absolute w-[420px] h-[420px] rounded-full blur-[130px] ${
          isEmployee
            ? "bg-gradient-to-tr from-blue-600 to-cyan-500"
            : "bg-gradient-to-tr from-[var(--accent)] to-indigo-500"
        }`}
      />

      <div className="relative z-10 flex flex-col items-center w-full max-w-sm">
        {/* Pulsing Brand Icon */}
        <div className="relative mb-8">
          <motion.div
            animate={{
              scale: [1, 1.25, 1],
              opacity: [0.4, 0.75, 0.4],
            }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className={`absolute inset-0 rounded-3xl blur-xl ${
              isEmployee
                ? "bg-gradient-to-br from-blue-500 to-cyan-400"
                : "bg-gradient-to-br from-[var(--accent)] to-indigo-400"
            }`}
          />
          <motion.div
            initial={{ scale: 0, rotate: -180, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20, duration: 0.8 }}
            className={`relative w-24 h-24 rounded-2xl flex items-center justify-center shadow-2xl border border-white/15 bg-gradient-to-br ${
              isEmployee
                ? "from-blue-500 via-indigo-500 to-cyan-500 shadow-blue-500/30"
                : "from-[var(--accent)] via-indigo-500 to-blue-500 shadow-purple-500/30"
            }`}
          >
            <Wallet className="w-12 h-12 text-white" />
          </motion.div>
        </div>

        {/* Brand Title */}
        <motion.h1
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
          className="text-4xl font-bold text-white tracking-tight mb-2"
        >
          CampusSpend
        </motion.h1>
        <motion.p
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4, ease: "easeOut" }}
          className={`text-sm font-medium tracking-wide mb-8 flex items-center gap-1.5 ${
            isEmployee ? "text-blue-400" : "text-[var(--accent)]"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Spend Smart, Save Smarter
        </motion.p>

        {/* Progress Bar */}
        <div className="w-full bg-gray-800/80 border border-white/10 rounded-full h-2.5 overflow-hidden mb-4 p-0.5">
          <motion.div
            className={`h-full rounded-full bg-gradient-to-r ${
              isEmployee
                ? "from-blue-500 via-cyan-400 to-teal-400"
                : "from-[var(--accent)] via-indigo-400 to-cyan-400"
            }`}
            initial={{ width: "0%" }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        </div>

        {/* Dynamic Status & Percentage */}
        <div className="w-full flex items-center justify-between text-xs text-gray-300 font-medium">
          <AnimatePresence mode="wait">
            <motion.span
              key={statusText}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="flex items-center gap-1.5"
            >
              {progress === 100 ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              )}
              {statusText}
            </motion.span>
          </AnimatePresence>
          <span className="tabular-nums text-gray-400">
            {progress}% ({completedCount}/{tasks.length})
          </span>
        </div>
      </div>
    </div>
  );
}
