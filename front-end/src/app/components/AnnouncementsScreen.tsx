import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import {
  ArrowLeft,
  Megaphone,
  Calendar,
  AlertTriangle,
  Info,
  Sparkles,
  RefreshCw,
  Wallet
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { getAnnouncements } from "../../api/services";

interface AnnouncementsScreenProps {
  onNavigate: (page: string) => void;
  userMode?: string;
}

export function AnnouncementsScreen({ onNavigate, userMode = "student" }: AnnouncementsScreenProps) {
  const isEmp = userMode === "employee";
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.documentElement.classList.add("dark");
    localStorage.setItem("theme", "dark");
  }, []);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await getAnnouncements();
      setAnnouncements(res.data || []);
    } catch (err) {
      console.error("Failed to load announcements:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  // Helper to color code category
  const getCategoryStyles = (category: string) => {
    const cat = category?.toLowerCase();
    if (cat === "warning" || cat === "alert") {
      return {
        bg: "bg-amber-500/10 text-amber-500 border-amber-500/20",
        icon: <AlertTriangle className="w-4 h-4 text-amber-500" />,
        label: "Warning"
      };
    }
    if (cat === "update" || cat === "feature") {
      return {
        bg: "bg-purple-500/10 text-[var(--accent)] border-[var(--accent-border)]/20",
        icon: <Sparkles className="w-4 h-4 text-[var(--accent)]" />,
        label: "Update"
      };
    }
    // Default info
    return {
      bg: "bg-blue-500/10 text-blue-500 border-blue-500/20",
      icon: <Info className="w-4 h-4 text-blue-500" />,
      label: "Info"
    };
  };

  return (
    <div className={`min-h-screen bg-gradient-to-br ${isEmp ? 'from-blue-50 via-cyan-50 to-green-50' : 'from-purple-50 via-blue-50 to-green-50'} dark:from-gray-900 dark:via-gray-950 dark:to-gray-900 transition-colors duration-300 pb-20 pt-safe`}>
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-lg border-b border-gray-200 dark:border-gray-800 transition-colors pt-safe">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigate("settings")}
                className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white -ml-2"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back
              </Button>
              <div className="h-6 w-px bg-gray-300 dark:bg-gray-700" />
            </div>
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 bg-gradient-to-br ${isEmp ? 'from-blue-500 to-cyan-500' : 'from-[var(--accent)] to-blue-500'} rounded-lg flex items-center justify-center`}>
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <span className={`text-lg font-bold bg-gradient-to-r ${isEmp ? 'from-blue-600 to-cyan-600' : 'from-[var(--accent)] to-blue-600'} bg-clip-text text-transparent`}>
                {isEmp ? 'CampusSpend Pro' : 'CampusSpend'}
              </span>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Header */}
      <section className="relative overflow-hidden py-16 lg:py-20 pt-[calc(4rem+var(--safe-area-top))]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className={`inline-flex items-center gap-2 px-4 py-2 ${isEmp ? 'bg-blue-100 dark:bg-blue-900/40' : 'bg-purple-100 dark:bg-purple-900/40'} rounded-full mb-6`}>
            <Megaphone className={`w-4 h-4 ${isEmp ? 'text-blue-600 dark:text-blue-400' : 'text-[var(--accent)] dark:text-[var(--accent)]'}`} />
            <span className={`text-sm ${isEmp ? 'text-blue-600 dark:text-blue-400' : 'text-[var(--accent)] dark:text-[var(--accent)]'} font-medium`}>Stay Informed</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white mb-4">
            Announcements
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto font-normal">
            Keep up to date with the latest features, security bulletins, and community updates from the CampusSpend team.
          </p>
        </div>

        {/* Decorative gradients */}
        <div className={`absolute top-0 left-1/4 w-72 h-72 ${isEmp ? 'bg-blue-300 dark:bg-blue-800' : 'bg-purple-300 dark:bg-purple-800'} rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-3xl opacity-15 animate-pulse`} />
        <div className={`absolute top-10 right-1/4 w-72 h-72 ${isEmp ? 'bg-cyan-300 dark:bg-cyan-800' : 'bg-blue-300 dark:bg-blue-800'} rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-3xl opacity-15 animate-pulse delay-1000`} />
      </section>

      {/* Content */}
      <section className="pb-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-20 text-center space-y-4"
              >
                <div className={`w-10 h-10 border-4 border-t-transparent ${isEmp ? 'border-blue-500' : 'border-[var(--accent-border)]'} rounded-full animate-spin mx-auto`}></div>
                <p className="text-gray-500 dark:text-gray-400 text-sm">Loading announcements...</p>
              </motion.div>
            ) : announcements.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="py-16 text-center space-y-4 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-200 dark:border-gray-800"
              >
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto text-gray-400 dark:text-gray-500">
                  <Megaphone className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">All caught up!</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 max-w-xs mx-auto">
                    There are no community announcements at this time. Check back later!
                  </p>
                </div>
                <Button variant="outline" onClick={fetchAnnouncements} className="mt-2">
                  <RefreshCw className="w-4 h-4 mr-2" /> Refresh
                </Button>
              </motion.div>
            ) : (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-6"
              >
                {announcements.map((ann, idx) => {
                  const style = getCategoryStyles(ann.category);
                  return (
                    <motion.div
                      key={ann.id || idx}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                    >
                      <Card className="p-6 border-0 shadow-lg bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:shadow-xl transition-all duration-300 border border-gray-100 dark:border-gray-700/50 overflow-hidden relative group">
                        {/* Elegant light effect on hover */}
                        <div className={`absolute top-0 left-0 w-1.5 h-full ${isEmp ? 'bg-gradient-to-b from-blue-500 to-cyan-500' : 'bg-gradient-to-b from-[var(--accent)] to-blue-500'}`} />
                        
                        <div className="flex flex-col gap-3">
                          <div className="flex items-center justify-between gap-4">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border flex items-center gap-1.5 ${style.bg}`}>
                              {style.icon}
                              {style.label}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {new Date(ann.created_at || ann.date).toLocaleDateString("en-IN", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })}
                            </span>
                          </div>

                          <h3 className="text-xl font-bold text-gray-900 dark:text-white leading-tight">
                            {ann.title}
                          </h3>

                          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed font-normal">
                            {ann.content || ann.message}
                          </p>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
