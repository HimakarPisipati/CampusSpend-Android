import { useState } from "react";
import {
  Home,
  PieChart,
  Camera,
  BarChart3,
  MoreHorizontal,
  PiggyBank,
  Users,
  Bell,
  Sparkles,
  Settings,
  X,
  CalendarDays,
  Receipt,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useScanner } from "../../context/ScannerContext";

interface BottomNavProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onScanClick?: () => void;
  userMode?: string;
}

export function BottomNav({
  currentPage,
  onNavigate,
  onScanClick,
  userMode = "employee",
}: BottomNavProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const { openScanner } = useScanner();
  const isStudent = userMode === "student";

  const leftItems = [
    { id: "dashboard", label: "Home", icon: Home },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
  ];

  const moreItems = [
    { id: "transactions", label: "Transactions", icon: Receipt },
    { id: "budgets", label: "Budgets", icon: PieChart },
    { id: "savings", label: "Savings Goals", icon: PiggyBank },
    { id: "dues", label: "Dues & Splits", icon: Users },
    { id: "reminders", label: "Reminders", icon: Bell },
    { id: "chat", label: "CampusSense", icon: Sparkles },
    { id: "settings", label: "Settings & Profile", icon: Settings },
  ];

  const renderNavItem = (item: { id: string; label: string; icon: any }) => {
    const Icon = item.icon;
    const isActive = currentPage === item.id;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          setMoreOpen(false);
          onNavigate(item.id);
        }}
        aria-label={item.label}
        className={`flex items-center justify-center transition-all duration-200 ${
          isActive
            ? `bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent-border)]/40 px-5 py-2 rounded-full ${
                isStudent ? "shadow-[0_0_16px_var(--accent-glow)]" : ""
              }`
            : "text-zinc-400 hover:text-white px-3 py-2"
        }`}
      >
        <Icon className="w-5 h-5" />
      </button>
    );
  };

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 shadow-lg pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="max-w-lg mx-auto flex items-center justify-around px-4 py-2">
          {leftItems.map(renderNavItem)}

          {/* Center Camera Scanner Action */}
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              window.dispatchEvent(new CustomEvent('campusspend:open-scanner'));
            }}
            aria-label="Scan Receipt"
            className="p-3 bg-slate-900 dark:bg-zinc-800 rounded-full hover:bg-slate-800 dark:hover:bg-zinc-700 active:scale-95 transition-all text-white shadow-md"
          >
            <Camera className="w-6 h-6 stroke-[2]" />
          </button>

          {renderNavItem({ id: "events", label: "Events", icon: CalendarDays })}

          {/* More Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMoreOpen((prev) => !prev)}
            aria-label="More"
            className={`flex items-center justify-center transition-all duration-200 ${
              moreOpen
                ? "bg-[var(--accent)]/20 text-[var(--accent)] px-5 py-2 rounded-full"
                : "text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white px-3 py-2"
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
        </div>

        {/* Android Home Indicator */}
        <div className="w-32 h-1 bg-slate-300 dark:bg-white/40 rounded-full mx-auto mt-1" />
      </nav>

      {/* More Bottom Sheet Drawer */}
      <AnimatePresence>
        {moreOpen && (
          <div className="fixed inset-0 z-40 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="relative w-full max-w-lg bg-white/95 dark:bg-zinc-900/95 backdrop-blur-lg border-t border-slate-200 dark:border-zinc-800 rounded-t-3xl p-6 pb-28 z-50 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">More Modules</h3>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="p-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {moreItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onNavigate(item.id);
                      }}
                      className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all ${
                        isActive
                          ? "bg-[var(--accent)]/15 border-[var(--accent-border)] text-[var(--accent)]"
                          : "bg-slate-50 dark:bg-zinc-950/60 border-slate-200 dark:border-zinc-800/80 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800/70 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                      <span className="text-xs font-medium text-center">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
