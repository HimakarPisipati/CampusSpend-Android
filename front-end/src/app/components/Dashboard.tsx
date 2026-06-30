import { getCurrencySymbol } from "../../utils/currency";
import { useState, useEffect, useMemo, useRef } from 'react';
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Badge } from "./ui/badge";
import {
  LayoutDashboard, Receipt, Wallet, Target, BarChart3, Settings,
  Bell, TrendingUp, TrendingDown, HandCoins, Briefcase,
  ChevronRight, Menu, X, Smartphone, CreditCard, Banknote, DollarSign, CalendarDays, RepeatIcon, Sparkles,
  User, LogOut, Mail, CheckCircle2, AlertCircle, Info, Clock, Check, Camera,
  Image, Zap, ArrowLeft, HelpCircle, Loader2
} from "lucide-react";
import { getCategoryIcon, getCategoryColor } from "../data/mockData";
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion, AnimatePresence } from "motion/react";

// ✅ Import Both Services
import { 
  getTransactions, getBudgets, getDues, getSalaries, getReminders, getUserProfile,
  getNotifications, markNotificationAsRead, markAllNotificationsAsRead, updateProfile,
  scanReceipt, addTransaction
} from "../../api/services";
import { toast } from "sonner";
import { TutorialOverlay } from './TutorialOverlay';
import { CategoryIcon } from './CategoryIcon';
import { checkBudgetThresholds } from '../utils/budgetNotifier';

// Robust date parsing helper
function formatDateToYYYYMMDD(dateStr?: string): string {
  if (!dateStr) return new Date().toISOString().split('T')[0];
  
  // Try to parse using native Date first
  const parsed = new Date(dateStr);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }
  
  // Handle common patterns like DD/MM/YYYY or DD-MM-YYYY
  const parts = dateStr.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (parts) {
    const day = parseInt(parts[1], 10);
    const month = parseInt(parts[2], 10) - 1; // 0-indexed
    const year = parseInt(parts[3], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
  }

  // Handle YYYY/MM/DD or YYYY-MM-DD
  const parts2 = dateStr.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (parts2) {
    const year = parseInt(parts2[1], 10);
    const month = parseInt(parts2[2], 10) - 1;
    const day = parseInt(parts2[3], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
  }

  // Fallback to today
  return new Date().toISOString().split('T')[0];
}

interface DashboardProps {
  onNavigate: (page: string) => void;
  currentPage: string;
  userMode?: string;
  children?: React.ReactNode;
  setScannedTransactionData?: (data: any) => void;
}

export function Dashboard({ onNavigate, currentPage, userMode = 'student', children, setScannedTransactionData }: DashboardProps) {
  const isEmployee = userMode === 'employee';

  // Theme colors based on mode
  const theme = isEmployee
    ? {
      gradient: 'from-blue-500 to-cyan-500',
      gradientHover: 'from-blue-600 to-cyan-600',
      sidebarActive: 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg',
      textGradient: 'from-blue-600 to-cyan-600',
      bgGradient: 'from-blue-50 via-cyan-50 to-teal-50',
      label: 'CampusSpend Pro',
    }
    : {
      gradient: 'from-purple-500 to-blue-500',
      gradientHover: 'from-purple-600 to-blue-600',
      sidebarActive: 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg',
      textGradient: 'from-purple-600 to-blue-600',
      bgGradient: 'from-purple-50 via-blue-50 to-green-50',
      label: 'CampusSpend',
    };
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // ✅ State for Real Data
  const [transactions, setTransactions] = useState<any[]>([]);
  const [totalBudget, setTotalBudget] = useState(0);
  const [duesData, setDuesData] = useState<any[]>([]);
  const [salaryData, setSalaryData] = useState<any>(null);
  const [remindersData, setRemindersData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialLoadDone, setIsInitialLoadDone] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [userName, setUserName] = useState("");
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  // AI Scanning State
  const [showScanModal, setShowScanModal] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanStep, setScanStep] = useState<'upload' | 'scanning' | 'complete'>('upload');
  const [scannedData, setScannedData] = useState<any>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 📷 Live PhonePe-Style QR/Receipt Scanner State
  const [showLiveScanner, setShowLiveScanner] = useState(false);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Start Camera Feed
  const startCamera = async () => {
    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => console.error("Error playing video stream", e));
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      setCameraError("Camera access denied or unavailable.");
    }
  };

  // Stop Camera Feed
  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
  };

  // Handle opening/closing scanner
  useEffect(() => {
    if (showLiveScanner) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [showLiveScanner]);

  // Unified File processor
  const processReceiptFile = async (file: File) => {
    try {
      setScanning(true);
      setShowScanModal(true);
      setScanStep('scanning');
      
      const formData = new FormData();
      formData.append("receipt", file);

      const res = await scanReceipt(formData);
      
      if (res.data.success) {
        setScannedData(res.data.data);
        setScanStep('complete');
      }
    } catch (err: any) {
      console.error("Scan failed", err);
      const errorMsg = err?.response?.data?.message || "AI Scan failed";
      toast.error(`${errorMsg}. Please enter manually. ❌`);
      setShowScanModal(false);
      setScanStep('upload');
    } finally {
      setScanning(false);
    }
  };

  // Capture current camera video frame
  const handleCaptureImage = () => {
    if (!videoRef.current) return;
    try {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob(async (blob) => {
        if (!blob) {
          toast.error("Failed to capture image ❌");
          return;
        }
        
        const file = new File([blob], "scanned_receipt.jpg", { type: "image/jpeg" });
        
        stopCamera();
        setShowLiveScanner(false);
        await processReceiptFile(file);
      }, "image/jpeg");
    } catch (err) {
      console.error("Capture failed", err);
      toast.error("Failed to capture image from camera ❌");
    }
  };

  // Toggle Hardware Torch (if supported)
  const handleToggleTorch = () => {
    if (!cameraStream) return;
    try {
      const track = cameraStream.getVideoTracks()[0];
      if (track) {
        const capabilities = track.getCapabilities() as any;
        if (capabilities && capabilities.torch) {
          track.applyConstraints({
            advanced: [{ torch: !isTorchOn }]
          } as any).then(() => {
            setIsTorchOn(!isTorchOn);
          }).catch(err => {
            console.error("Torch constraint failed", err);
            setIsTorchOn(!isTorchOn);
          });
        } else {
          setIsTorchOn(!isTorchOn);
          toast.info("Flashlight hardware not supported. 🔦");
        }
      }
    } catch (err) {
      setIsTorchOn(!isTorchOn);
    }
  };

  // 📷 AI Receipt Scanner Logic (via upload)
  const handleScanReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    stopCamera();
    setShowLiveScanner(false);
    await processReceiptFile(file);
  };

  const handleUseScannedData = async () => {
    if (!scannedData) return;
    
    try {
      if (setScannedTransactionData) {
        setScannedTransactionData(scannedData);
      }
      
      setShowScanModal(false);
      setScanStep('upload');
      setScannedData(null);
      
      // Redirect to transactions page
      onNavigate('transactions');
      
      toast.success("Redirecting to Transactions to review and save! 🚀");
    } catch (err) {
      console.error("Failed to redirect scanned transaction:", err);
      toast.error("Failed to handle scanned transaction ❌");
    }
  };

  // ✅ Close user menu on click outside
  useEffect(() => {
    if (!isUserMenuOpen) return;
    
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.user-menu-container')) {
        setIsUserMenuOpen(false);
      }
    };

    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [isUserMenuOpen]);

  // ✅ Get user name on mount
  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user.name) setUserName(user.name);
        if (user.email) setUserEmail(user.email);
      } catch (e) { console.error("Error parsing user from localStorage", e); }
    }
    
    // Also fetch fresh profile to stay in sync
    getUserProfile().then(res => {
      if (res.data) {
        if (res.data.name) setUserName(res.data.name);
        if (res.data.email) setUserEmail(res.data.email);
        // Sync back to localStorage
        const existing = JSON.parse(localStorage.getItem("user") || "{}");
        localStorage.setItem("user", JSON.stringify({ ...existing, ...res.data }));
      }
    }).catch(err => console.error("Error fetching user profile", err));
  }, []);

  useEffect(() => {
    const isDemo = localStorage.getItem("isDemo") === "true";
    const userStr = localStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : {};
    const tutorialDone = user.tutorialCompleted || 
                         localStorage.getItem("tutorial_completed") === "true" ||
                         sessionStorage.getItem("tutorial_completed") === "true";
    
    if (!tutorialDone && currentPage === 'dashboard' && (isDemo || user._id)) {
      setShowTutorial(true);
    }
  }, [currentPage, userName, localStorage.getItem("user")]);

  // ✅ Fetch Transactions AND Budgets
  useEffect(() => {
    const loadData = async () => {
      if (currentPage === 'dashboard') {
        try {
          if (!isInitialLoadDone) {
            setLoading(true);
          }

          // 1. Fetch Transactions
          const transRes = await getTransactions();
          const transData = Array.isArray(transRes.data) ? transRes.data : [];
          const sorted = transData.sort((a: any, b: any) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          setTransactions(sorted);

          // 2. Fetch Budgets & Calculate Total
          const budgetRes = await getBudgets();

          // Safety check: ensure budgetRes.data is an array
          const budgetData = Array.isArray(budgetRes.data) ? budgetRes.data : [];
          
          const globalBudget = budgetData.find((b: any) => b.category?.toLowerCase() === "general");
          const total = globalBudget ? (Number(globalBudget.amount) || Number(globalBudget.limit) || 0) : budgetData.reduce((sum: number, b: any) => sum + (Number(b.amount) || Number(b.limit) || 0), 0);
          setTotalBudget(total);

          // 3. Fetch Dues
          try {
            const duesRes = await getDues();
            setDuesData(Array.isArray(duesRes.data) ? duesRes.data : []);
          } catch { setDuesData([]); }

          // 4. Fetch Salary (Employee Mode)
          if (isEmployee) {
            try {
              const salaryRes = await getSalaries();
              const entries = Array.isArray(salaryRes.data) ? salaryRes.data : [];
              if (entries.length > 0) setSalaryData(entries[0]);
            } catch { setSalaryData(null); }
          }

          // 5. Fetch Reminders
          try {
            const remindersRes = await getReminders();
            const allReminders = Array.isArray(remindersRes.data) ? remindersRes.data : [];
            const upcoming = allReminders
              .filter((r: any) => !r.isPaid)
              .sort((a: any, b: any) => new Date(a.reminderDate).getTime() - new Date(b.reminderDate).getTime())
              .slice(0, 3);
            setRemindersData(upcoming);
          } catch { setRemindersData([]); }

        } catch (error) {
          console.error("Failed to load dashboard data", error);
        } finally {
          setLoading(false);
          setIsInitialLoadDone(true);
        }
      }
    };

    loadData();
  }, [currentPage, refreshTrigger]);

  // ✅ Fetch Notifications
  const fetchNotifications = async () => {
    try {
      const res = await getNotifications();
      const data = Array.isArray(res.data) ? res.data : [];
      setNotifications(data);
      setUnreadCount(data.filter((n: any) => !n.is_read).length);
      
      // ✅ Trigger push/local notifications for budget alerts, reminders, dues
      // Pass prefetched data to avoid a redundant API call
      checkBudgetThresholds(data);
    } catch (err) {
      console.error("Error fetching notifications", err);
    }
  };

  useEffect(() => {
    if (currentPage !== 'landing') {
      fetchNotifications();
      // Poll for notifications every 30 seconds
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [currentPage]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationAsRead(id);
      fetchNotifications();
    } catch (err) {
      console.error("Error marking notification as read", err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead();
      fetchNotifications();
    } catch (err) {
      console.error("Error marking all read", err);
    }
  };

  // ✅ Calculate Dynamic Values
  const { balance, monthlySpent, categoryData, weeklyData, forecast } = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let income = 0;
    let expense = 0;
    let monthExpense = 0;
    const catMap: { [key: string]: number } = {};
    const last7DaysMap: { [key: string]: number } = {};

    // Initialize last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayName = d.toLocaleDateString('en-IN', { weekday: 'short' });
      last7DaysMap[dayName] = 0;
    }

    transactions.forEach((t) => {
      const amount = Number(t.amount) || 0;
      const tDate = new Date(t.date);

      if (t.type === 'income') {
        income += amount;
      } else {
        expense += amount;

        if (tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear) {
          monthExpense += amount;
          const catName = t.category;
          const isSavingsTransfer = catName === 'Savings Sweep' || catName === 'Savings Refund' || catName === 'Manual Savings';
          
          if (!isSavingsTransfer) {
            if (!catMap[catName]) catMap[catName] = 0;
            catMap[catName] += amount;
          }
        }

        const dayName = tDate.toLocaleDateString('en-IN', { weekday: 'short' });
        const diffTime = Math.abs(now.getTime() - tDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays <= 7 && last7DaysMap[dayName] !== undefined) {
          last7DaysMap[dayName] += amount;
        }
      }
    });

    return {
      balance: income - expense,
      monthlySpent: monthExpense,
      categoryData: Object.keys(catMap).filter(key => catMap[key] > 0).map(key => ({ name: key, value: catMap[key] })),
      weeklyData: Object.keys(last7DaysMap).map(key => ({ day: key, amount: last7DaysMap[key] })),
      forecast: (() => {
        const dayOfMonth = now.getDate();
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
        const dailyAvg = monthExpense / dayOfMonth;
        const projected = dailyAvg * daysInMonth;
        return {
          projected,
          isAtRisk: projected > totalBudget && totalBudget > 0,
          overBudgetAmount: Math.max(0, projected - totalBudget)
        };
      })()
    };
  }, [transactions, totalBudget]);

  // Spend by payment method
  const spendByPayment = useMemo(() => {
    const map: { [key: string]: number } = { upi: 0, cash: 0, card: 0 };
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    transactions.forEach((t) => {
      const tDate = new Date(t.date);
      if (t.type === 'expense' && tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear) {
        const pm = (t.paymentMethod || 'cash').toLowerCase();
        if (map[pm] !== undefined) map[pm] += Number(t.amount) || 0;
      }
    });
    return map;
  }, [transactions]);

  // Dues summary
  const duesSummary = useMemo(() => {
    let youllGet = 0;
    let youOwe = 0;
    duesData.forEach((d) => {
      if (d.settled) return;
      if (d.type === 'pending') youllGet += Number(d.amount) || 0;
      else youOwe += Number(d.amount) || 0;
    });
    return { youllGet, youOwe };
  }, [duesData]);

  // Dynamic Budget Calculations
  const budgetRemaining = totalBudget - monthlySpent;
  const budgetProgress = totalBudget > 0 ? Math.min(Math.round((monthlySpent / totalBudget) * 100), 100) : 0;

  const baseMenuItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'transactions', icon: Receipt, label: 'Transactions' },
    { id: 'budgets', icon: Wallet, label: 'Budgets' },
    { id: 'savings', icon: Target, label: 'Savings Goals' },
    { id: 'dues', icon: HandCoins, label: isEmployee ? 'EMI / Loans' : 'Dues' },
    { id: 'reminders', icon: CalendarDays, label: 'Reminders' },
    { id: 'chat', icon: Sparkles, label: 'CampusSense' },
  ];

  const employeeOnlyItems = [
    { id: 'salary', icon: Briefcase, label: 'Salary' },
  ];

  const menuItems = [
    ...baseMenuItems,
    ...(isEmployee ? employeeOnlyItems : []),
    { id: 'analytics', icon: BarChart3, label: 'Analytics' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("isDemo");
    sessionStorage.removeItem("demo_db");
    sessionStorage.removeItem("tutorial_completed");
    onNavigate('login');
  };

  if (currentPage === 'dashboard' && loading) {
    return (
      <div className="fixed inset-0 z-[9998] flex flex-col items-center justify-center bg-gray-950 overflow-hidden select-none">
        {/* Background Glow */}
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 0.15, scale: 1 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className={`absolute w-[600px] h-[600px] ${isEmployee ? 'bg-blue-600' : 'bg-purple-600'} rounded-full blur-[140px] pointer-events-none`}
        />

        <div className="relative flex flex-col items-center max-w-sm w-full text-center px-6">
          {/* Logo Container with rotating loading border */}
          <div className="relative w-28 h-28 mb-8">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
              className={`absolute inset-0 rounded-[2.5rem] bg-gradient-to-tr ${isEmployee ? 'from-blue-500 via-cyan-400 to-transparent' : 'from-purple-500 via-blue-400 to-transparent'} p-[3px]`}
            >
              <div className="w-full h-full bg-gray-950 rounded-[2.5rem]" />
            </motion.div>
            
            <div className={`absolute inset-[3px] bg-gradient-to-br ${isEmployee ? 'from-blue-500 to-cyan-500' : 'from-purple-500 to-blue-500'} rounded-[2.3rem] flex items-center justify-center shadow-xl`}>
              <Wallet className="w-12 h-12 text-white animate-pulse" />
            </div>
          </div>

          <h2 className="text-3xl font-extrabold text-white mb-2 tracking-tight">
            Initializing {isEmployee ? 'CampusSpend Pro' : 'CampusSpend'}
          </h2>
          <p className="text-gray-400 font-medium text-sm mb-8">
            Fetching your accounts, budgets, and transactions...
          </p>

          {/* Interactive, dynamic steps to show progress */}
          <div className="w-full bg-white/5 dark:bg-gray-800/40 backdrop-blur-md border border-white/5 rounded-3xl p-6 space-y-4 text-left shadow-lg">
            <div className="flex items-center gap-3">
              <Loader2 className={`w-4 h-4 animate-spin ${isEmployee ? 'text-blue-400' : 'text-purple-400'}`} />
              <span className="text-xs font-semibold text-gray-300">Synchronizing transactions...</span>
            </div>
            <div className="flex items-center gap-3">
              <Loader2 className={`w-4 h-4 animate-spin ${isEmployee ? 'text-blue-400' : 'text-purple-400'}`} />
              <span className="text-xs font-semibold text-gray-300">Checking budgets and thresholds...</span>
            </div>
            <div className="flex items-center gap-3">
              <Loader2 className={`w-4 h-4 animate-spin ${isEmployee ? 'text-blue-400' : 'text-purple-400'}`} />
              <span className="text-xs font-semibold text-gray-300">Loading dues and salary details...</span>
            </div>
          </div>
        </div>

        {/* Dynamic status progress line */}
        <div className="absolute bottom-16 w-48 h-1 bg-gray-800 rounded-full overflow-hidden">
          <motion.div
            initial={{ left: "-100%" }}
            animate={{ left: "100%" }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
            className={`absolute top-0 bottom-0 w-24 bg-gradient-to-r ${isEmployee ? 'from-blue-500 to-cyan-500' : 'from-purple-500 to-blue-500'} rounded-full`}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br ${theme.bgGradient} dark:from-gray-900 dark:via-gray-900 dark:to-gray-900 transition-colors duration-300`}>

      {/* Sidebar - Desktop */}
      <aside className="hidden lg:block fixed left-0 top-0 h-screen w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 z-40 transition-colors duration-300">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 pb-2">
            <div className="flex items-center gap-2 mb-4">
              <div className={`w-10 h-10 bg-gradient-to-br ${theme.gradient} rounded-xl flex items-center justify-center`}>
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <span className={`text-xl font-bold bg-gradient-to-r ${theme.textGradient} bg-clip-text text-transparent`}>
                {theme.label}
              </span>
            </div>
          </div>

          {/* Scrollable Nav */}
          <nav id="tutorial-nav" className="flex-1 overflow-y-auto px-6 space-y-2 scrollbar-hide">
            {menuItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id || (currentPage === 'transactions-history' && item.id === 'transactions');
              return (
                <motion.button
                  key={item.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ 
                    scale: 1.02, 
                    x: 8,
                    backgroundColor: isActive ? undefined : "rgba(0,0,0,0.05)"
                  }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onNavigate(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all relative group ${isActive
                    ? theme.sidebarActive
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                    }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="active-pill"
                      className="absolute left-0 w-1 h-6 bg-white rounded-r-full"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    />
                  )}
                  <Icon className={`w-5 h-5 transition-transform group-hover:rotate-12 ${isActive ? 'text-white' : ''}`} />
                  <span className="font-medium">{item.label}</span>
                </motion.button>
              );
            })}
          </nav>


        </div>
      </aside>

      {/* ✅ RESTORED: Mobile Sidebar Logic */}
      {isSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setIsSidebarOpen(false)}></div>
          <aside className="absolute left-0 top-0 h-screen w-64 bg-white dark:bg-gray-800 transition-colors pt-safe">
            <div className="p-6">
              <div className="flex items-center justify-between mb-8">
                <span className="text-xl font-bold text-gray-900 dark:text-white">CampusSpend</span>
                <Button variant="ghost" size="sm" onClick={() => setIsSidebarOpen(false)}>
                  <X className="w-5 h-5 dark:text-gray-400" />
                </Button>
              </div>
              <nav className="space-y-2">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentPage === item.id || (currentPage === 'transactions-history' && item.id === 'transactions');
                  return (
                    <motion.button
                      key={item.id}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        onNavigate(item.id);
                        setIsSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive
                        ? theme.sidebarActive
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                        }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </motion.button>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        {/* Top Bar */}
        <header id="tutorial-header" className="sticky top-0 z-30 bg-white/80 dark:bg-gray-900/80 backdrop-blur-lg border-b border-gray-200 dark:border-gray-800 transition-colors pt-safe">
          <div className="flex items-center justify-between px-4 lg:px-8 py-4">
            <div className="flex items-center gap-4">
              {/* ✅ RESTORED: Mobile Menu Trigger */}
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden dark:text-white"
                onClick={() => setIsSidebarOpen(true)}
              >
                <Menu className="w-6 h-6" />
              </Button>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white capitalize">
                {currentPage}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              {localStorage.getItem("isDemo") === "true" && (
                <Badge variant="outline" className="hidden md:flex items-center gap-1.5 border-orange-200 bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800">
                  <Sparkles className="w-3.5 h-3.5" />
                  Demo Mode
                </Badge>
              )}

              {/* Notifications Dropdown Trigger */}
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  variant="ghost"
                  size="sm"
                  className="relative w-10 h-10 p-0 rounded-full border border-gray-200 dark:border-gray-700 dark:hover:bg-gray-800 transition-all"
                  onClick={() => setIsNotificationsOpen(true)}
                >
                  <Bell className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                  {unreadCount > 0 && (
                    <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-gray-900" />
                  )}
                </Button>
              </motion.div>

              <div className="relative user-menu-container">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="w-10 h-10 p-0 rounded-full overflow-hidden border border-gray-200 dark:border-gray-700 dark:hover:bg-gray-800 transition-all"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsUserMenuOpen(!isUserMenuOpen);
                    }}
                  >
                    <div className={`w-full h-full bg-gradient-to-br ${theme.gradient} flex items-center justify-center text-white`}>
                      <User className="w-5 h-5" />
                    </div>
                  </Button>
                </motion.div>

                {/* Dropdown Menu */}
                <AnimatePresence>
                  {isUserMenuOpen && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 top-full pt-2 z-50 min-w-[240px]"
                    >
                      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 overflow-hidden">
                        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50">
                          <div className="flex items-center gap-3 mb-3">
                            <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${theme.gradient} flex items-center justify-center text-white font-bold`}>
                              {userName.charAt(0).toUpperCase() || "U"}
                            </div>
                            <div className="overflow-hidden">
                              <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                                {userName || "User"}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                {userEmail || "No email provided"}
                              </p>
                            </div>
                          </div>
                          <div className={`px-2 py-1 rounded-lg bg-gradient-to-r ${theme.gradient} text-[10px] font-bold text-white uppercase tracking-wider inline-block`}>
                            {isEmployee ? "Pro Account" : "Student Account"}
                          </div>
                        </div>
                        <div className="p-2">
                          <button 
                            onClick={() => {
                              onNavigate('settings');
                              setIsUserMenuOpen(false);
                            }}
                            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-xl transition-colors"
                          >
                            <Settings className="w-4 h-4" />
                            <span>Account Settings</span>
                          </button>
                          <button 
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-colors"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>{localStorage.getItem("isDemo") === "true" ? "Exit Demo" : "Logout"}</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>


        {currentPage === 'dashboard' && !loading && (
          <main className="p-4 lg:p-8 pb-24 lg:pb-8">
            {/* Balance Cards */}
            <div id="tutorial-balance" className="grid md:grid-cols-3 gap-6 mb-8">
              <motion.div whileHover={{ y: -8 }} transition={{ type: "spring", stiffness: 300 }}>
                <Card className={`p-6 bg-gradient-to-br ${theme.gradient} text-white border-0 shadow-xl h-full`}>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-white/70 text-sm">Available Funds</p>
                      <h2 className="text-3xl font-bold mt-2">
                        {loading ? "..." : `${getCurrencySymbol()}${budgetRemaining.toLocaleString()}`}
                      </h2>
                    </div>
                    <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                      <Wallet className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <TrendingUp className="w-4 h-4" />
                    <span>Based on your monthly budget</span>
                  </div>
                </Card>
              </motion.div>

              <motion.div whileHover={{ y: -8 }} transition={{ type: "spring", stiffness: 300 }}>
                <Card className="p-6 bg-gradient-to-br from-orange-500 to-red-500 text-white border-0 shadow-xl h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-orange-100 text-sm">This Month Spent</p>
                      <h2 className="text-3xl font-bold mt-2">
                        {loading ? "..." : `${getCurrencySymbol()}${monthlySpent.toLocaleString()}`}
                      </h2>
                    </div>
                    <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                      <TrendingDown className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span>of {getCurrencySymbol()}{totalBudget.toLocaleString()} budget</span>
                  </div>
                </Card>
              </motion.div>

              <motion.div whileHover={{ y: -8 }} transition={{ type: "spring", stiffness: 300 }}>
                <Card className="p-6 bg-gradient-to-br from-green-500 to-teal-500 text-white border-0 shadow-xl h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-green-100 text-sm">Monthly Budget</p>
                      <h2 className="text-3xl font-bold mt-2">
                        {loading ? "..." : `${getCurrencySymbol()}${totalBudget.toLocaleString()}`}
                      </h2>
                    </div>
                    <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                      <Target className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span>
                      {totalBudget > 0 ? `${Math.max(0, 100 - budgetProgress)}% left` : "No budget set"}
                    </span>
                  </div>
                </Card>
              </motion.div>
            </div>

            {/* Spend Mode & Pending Dues */}
            <div className="grid lg:grid-cols-2 gap-6 mb-8">
              {/* Spend Mode */}
              <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Spend Mode</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`${isEmployee ? 'text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300' : 'text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300'}`}
                    onClick={() => onNavigate('transactions-history')}
                  >
                    View All
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <motion.div whileHover={{ scale: 1.05 }} className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600 transition-colors hover:border-blue-200 dark:hover:border-blue-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-blue-500 uppercase">UPI</span>
                      <Smartphone className="w-5 h-5 text-blue-500" />
                    </div>
                    <p className="text-xl font-bold text-gray-900 dark:text-white">{getCurrencySymbol()}{spendByPayment.upi.toLocaleString()}</p>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }} className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600 transition-colors hover:border-green-200 dark:hover:border-green-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-green-500 uppercase">Cash</span>
                      <Banknote className="w-5 h-5 text-green-500" />
                    </div>
                    <p className="text-xl font-bold text-gray-900 dark:text-white">{getCurrencySymbol()}{spendByPayment.cash.toLocaleString()}</p>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }} className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600 transition-colors hover:border-purple-200 dark:hover:border-purple-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-xs font-bold uppercase ${isEmployee ? 'text-cyan-500' : 'text-purple-500'}`}>Card</span>
                      <CreditCard className={`w-5 h-5 ${isEmployee ? 'text-cyan-500' : 'text-purple-500'}`} />
                    </div>
                    <p className="text-xl font-bold text-gray-900 dark:text-white">{getCurrencySymbol()}{spendByPayment.card.toLocaleString()}</p>
                  </motion.div>
                </div>
              </Card>

              {/* Pending Dues */}
              <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <HandCoins className={`w-5 h-5 ${isEmployee ? 'text-blue-500' : 'text-purple-500'}`} />
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">{isEmployee ? 'Active EMIs' : 'Pending Dues'}</h3>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`${isEmployee ? 'text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300' : 'text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300'}`}
                    onClick={() => onNavigate('dues')}
                  >
                    View All
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">You'll Get</p>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">{getCurrencySymbol()}{duesSummary.youllGet.toLocaleString()}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">You Owe</p>
                    <p className="text-2xl font-bold text-red-600 dark:text-red-400">{getCurrencySymbol()}{duesSummary.youOwe.toLocaleString()}</p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Employee Mode: Salary & Tax Summary */}
            {isEmployee && salaryData && (
              <div className="grid lg:grid-cols-2 gap-6 mb-8">
                <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg">
                  <div className="flex items-center gap-2 mb-4">
                    <DollarSign className="w-5 h-5 text-blue-500" />
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Salary Overview</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Gross Salary</p>
                      <p className="text-xl font-bold text-blue-600 dark:text-blue-400">{getCurrencySymbol()}{salaryData.grossSalary?.toLocaleString()}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800">
                      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Net Salary</p>
                      <p className="text-xl font-bold text-green-600 dark:text-green-400">{getCurrencySymbol()}{salaryData.netSalary?.toLocaleString()}</p>
                    </div>
                  </div>
                </Card>

                <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-blue-500" />
                      <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Tax & Deductions</h3>
                    </div>
                    <Button variant="ghost" size="sm" className="text-blue-600 dark:text-blue-400" onClick={() => onNavigate('salary')}>
                      View All <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600">
                      <p className="text-xs text-gray-500 dark:text-gray-400">PF</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{getCurrencySymbol()}{salaryData.pf?.toLocaleString()}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Tax</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{getCurrencySymbol()}{salaryData.tax?.toLocaleString()}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Insurance</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{getCurrencySymbol()}{salaryData.insurance?.toLocaleString()}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Other</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{getCurrencySymbol()}{salaryData.otherDeductions?.toLocaleString()}</p>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {/* AI Insights & Forecast */}
            <div className="grid md:grid-cols-1 gap-6 mb-8">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <Card className={`p-6 border-0 shadow-xl overflow-hidden relative ${forecast?.isAtRisk ? 'bg-red-50 dark:bg-red-900/10' : 'bg-indigo-50 dark:bg-indigo-900/10'}`}>
                  {/* Decorative Sparkles */}
                  <div className="absolute top-[-20px] right-[-20px] opacity-10">
                    <Sparkles size={120} className={forecast?.isAtRisk ? 'text-red-500' : 'text-indigo-500'} />
                  </div>
                  
                  <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${forecast?.isAtRisk ? 'bg-red-500' : 'bg-indigo-500'}`}>
                        <TrendingUp className="w-7 h-7 text-white" />
                      </div>
                      <div>
                        <h3 className={`text-lg font-bold ${forecast?.isAtRisk ? 'text-red-700 dark:text-red-400' : 'text-indigo-700 dark:text-indigo-400'}`}>
                          CampusSense Forecast
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Based on your spending habits this month</p>
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row gap-8 items-center">
                      <div className="text-center md:text-left">
                        <p className="text-xs uppercase tracking-wider font-bold text-gray-400 mb-1">Projected Total</p>
                        <p className={`text-2xl font-black ${forecast?.isAtRisk ? 'text-red-600' : 'text-gray-900 dark:text-white'}`}>
                          {getCurrencySymbol()}{Math.round(forecast?.projected || 0).toLocaleString()}
                        </p>
                      </div>

                      <div className="h-10 w-[1px] bg-gray-200 dark:bg-gray-700 hidden md:block" />

                      <div className="max-w-[300px]">
                        {forecast?.isAtRisk ? (
                          <div className="flex items-start gap-2 text-red-600 dark:text-red-400">
                            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                            <p className="text-sm font-medium">
                              Warning: You are on track to exceed your budget by <span className="font-bold">{getCurrencySymbol()}{Math.round(forecast?.overBudgetAmount || 0).toLocaleString()}</span>. Consider cutting back!
                            </p>
                          </div>
                        ) : (
                          <div className="flex items-start gap-2 text-green-600 dark:text-green-400">
                            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                            <p className="text-sm font-medium">
                              Great job! You are on track to stay within your budget this month. Keep it up!
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </div>

            {/* Charts */}
            <div id="tutorial-charts" className="grid lg:grid-cols-2 gap-6 mb-8">
              <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg dark:text-white">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Spending by Category</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`${isEmployee ? 'text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300' : 'text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300'}`}
                    onClick={() => onNavigate('transactions-history')}
                  >
                    View All
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  {categoryData.length > 0 ? (
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={`hsl(${index * 45}, 70%, 50%)`} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400">
                      No expense data yet
                    </div>
                  )}
                </ResponsiveContainer>
              </Card>

              <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg dark:text-white">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Weekly Spending</h3>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="day" stroke="#9CA3AF" />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1F2937', borderColor: '#374151', color: '#fff' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="amount"
                      stroke={isEmployee ? '#3b82f6' : '#8b5cf6'}
                      strokeWidth={3}
                      dot={{ fill: isEmployee ? '#3b82f6' : '#8b5cf6', r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            </div>

            {/* ✅ Upcoming Reminders Widget */}
            <Card id="tutorial-reminders" className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg mb-8">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CalendarDays className={`w-5 h-5 ${isEmployee ? 'text-blue-500' : 'text-purple-500'}`} />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Upcoming Reminders</h3>
                </div>
                <Button
                  variant="ghost" size="sm"
                  className={`${isEmployee ? 'text-blue-600 dark:text-blue-400' : 'text-purple-600 dark:text-purple-400'}`}
                  onClick={() => onNavigate('reminders')}
                >
                  View All <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
              <div className="space-y-3">
                {remindersData.length > 0 ? (
                  remindersData.map((r: any) => {
                    const isOverdue = new Date(r.reminderDate) < new Date();
                    return (
                      <div key={r._id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isOverdue ? 'bg-red-100 dark:bg-red-900/30' : 'bg-purple-100 dark:bg-purple-900/30'}`}>
                            <CalendarDays className={`w-4 h-4 ${isOverdue ? 'text-red-500' : 'text-purple-500'}`} />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-1.5">
                              {r.title}
                              {r.isRecurring && <RepeatIcon className="w-3 h-3 text-purple-400" />}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {new Date(r.reminderDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              {isOverdue && <span className="text-red-500 ml-1 font-medium">· Overdue</span>}
                            </p>
                          </div>
                        </div>
                        <p className={`font-bold text-base ${isOverdue ? 'text-red-500' : 'text-purple-600 dark:text-purple-400'}`}>
                          {getCurrencySymbol()}{Number(r.amount).toLocaleString()}
                        </p>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-gray-500 dark:text-gray-400 border-2 border-dashed border-gray-100 dark:border-gray-700 rounded-xl">
                    <p className="text-sm">No upcoming reminders</p>
                    <p className="text-xs mt-1">Set reminders to track your bills</p>
                  </div>
                )}
              </div>
            </Card>

            {/* ✅ RESTORED: Recent Transactions Table */}
            <Card id="tutorial-recent" className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Recent Transactions</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  className="dark:text-gray-400 dark:hover:bg-gray-700"
                  onClick={() => onNavigate('transactions')}
                >
                  View All
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
              <div className="space-y-4">
                {loading ? (
                  <p className="text-center text-gray-500 py-4">Loading transactions...</p>
                ) : transactions.length === 0 ? (
                  <p className="text-center text-gray-500 py-4">No recent transactions</p>
                ) : (
                  transactions.slice(0, 6).map((transaction) => (
                    <div
                      key={transaction._id || transaction.id}
                      className="flex items-center justify-between p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 ${getCategoryColor(transaction.category)} rounded-xl flex items-center justify-center shadow-inner shrink-0`}>
                          <CategoryIcon name={getCategoryIcon(transaction.category)} className="text-white" size={24} />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">{transaction.note || transaction.description || "Transaction"}</p>
                          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                            <span>{transaction.category}</span>
                            <span>•</span>
                            <span>{new Date(transaction.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</span>
                            <Badge variant="outline" className="ml-2 border-gray-300 dark:border-gray-600 dark:text-gray-300">
                              {transaction.paymentMethod ? transaction.paymentMethod.toUpperCase() : "UPI"}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className={`text-lg font-semibold ${transaction.type === 'expense' ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                        {transaction.type === 'expense' ? '-' : '+'}{getCurrencySymbol()}{transaction.amount}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </main>
        )}

        {/* Render other pages */}
        {currentPage !== 'dashboard' && children && (
          <main className="p-4 lg:p-8 pb-24 lg:pb-8">
            {children}
          </main>
        )}
      </div>

      {showTutorial && (
        <TutorialOverlay 
          userMode={userMode} 
          onNavigate={onNavigate}
          onComplete={() => {
            setShowTutorial(false);
            localStorage.setItem("tutorial_completed", "true");
            sessionStorage.setItem("tutorial_completed", "true");
            // Also persist to backend for real users or localStorage for demo
            updateProfile({ tutorialCompleted: true }).then(res => {
              if (res.data) {
                const existing = JSON.parse(localStorage.getItem("user") || "{}");
                localStorage.setItem("user", JSON.stringify({ ...existing, ...res.data }));
              }
            }).catch(err => console.error("Error updating tutorial status", err));
          }} 
        />
      )}
      {/* Notifications Panel (Global) */}
      {isNotificationsOpen && (
        <>
          <div className="fixed inset-0 z-[100] bg-black/5 dark:bg-black/20" onClick={() => setIsNotificationsOpen(false)}></div>
          <div className="fixed top-20 right-4 left-4 md:left-auto md:w-96 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 overflow-hidden z-[110] animate-in fade-in zoom-in duration-200">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between bg-gray-50/50 dark:bg-gray-900/50">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-900 dark:text-white">Notifications</h3>
                {unreadCount > 0 && (
                  <Badge className="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400 border-0">
                    {unreadCount} New
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3">
                {unreadCount > 0 && (
                  <button 
                    onClick={handleMarkAllRead}
                    className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline"
                  >
                    Mark all read
                  </button>
                )}
                <button onClick={() => setIsNotificationsOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="max-h-[400px] overflow-y-auto scrollbar-hide">
              {notifications.length > 0 ? (
                notifications.map((n) => (
                  <div 
                    key={n.id}
                    onClick={() => !n.is_read && handleMarkAsRead(n.id)}
                    className={`p-4 border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer relative ${!n.is_read ? 'bg-purple-50/30 dark:bg-purple-900/10' : ''}`}
                  >
                    {!n.is_read && (
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-purple-500"></div>
                    )}
                    <div className="flex gap-3">
                      <div className={`mt-1 shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
                        n.type === 'success' ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' :
                        n.type === 'warning' ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' :
                        n.type === 'error' ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' :
                        'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                      }`}>
                        {n.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> :
                         n.type === 'warning' ? <AlertCircle className="w-4 h-4" /> :
                         n.type === 'error' ? <X className="w-4 h-4" /> :
                         <Info className="w-4 h-4" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <p className={`text-sm font-bold ${!n.is_read ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'}`}>
                            {n.title}
                          </p>
                          <span className="text-[10px] text-gray-400 dark:text-gray-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-2">
                          {n.message}
                        </p>
                        {n.email_sent && (
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-green-600 dark:text-green-400 uppercase tracking-wider">
                            <Mail className="w-3 h-3" />
                            Email Sent
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center">
                  <div className="w-16 h-16 bg-gray-50 dark:bg-gray-700/50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Bell className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                  </div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No notifications yet</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">We'll notify you here</p>
                </div>
              )}
            </div>

            {notifications.length > 0 && (
              <div className="p-3 bg-gray-50/50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-gray-700 text-center">
                <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                  Showing last 50 notifications
                </p>
              </div>
            )}
          </div>
        </>
      )}
      {/* 📸 Floating Camera Button (PhonePe Style) - ONLY ON DASHBOARD */}
      {currentPage === 'dashboard' && (
        <>
          <div className="fixed bottom-6 right-6 z-[120] lg:bottom-10 lg:right-10">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleScanReceipt}
            />
            <motion.div
              whileHover={{ scale: 1.1, rotate: 5 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowLiveScanner(true)}
              className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center shadow-2xl shadow-orange-500/40 border-4 border-white dark:border-gray-800 transition-all cursor-pointer group z-20"
            >
              <Camera className="w-8 h-8 text-white" />
              
              {/* Tooltip */}
              <div className="absolute bottom-full right-0 mb-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-40">
                <div className="bg-gray-900 text-white text-xs font-bold py-2 px-4 rounded-xl shadow-xl whitespace-nowrap">
                  Scan Receipt ✨
                </div>
              </div>
            </motion.div>
          </div>

          {/* PhonePe-Style QR/Receipt Live Scanner Overlay */}
          <AnimatePresence>
            {showLiveScanner && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black z-[250] flex flex-col justify-between text-white font-sans"
              >
                {/* Inline CSS for scanning line animation */}
                <style dangerouslySetInnerHTML={{__html: `
                  @keyframes scan-animation {
                    0% { top: 0%; }
                    50% { top: 100%; }
                    100% { top: 0%; }
                  }
                  .animate-scan-line {
                    animation: scan-animation 3s infinite ease-in-out;
                  }
                `}} />

                {/* Video backdrop for live camera preview */}
                <div className="absolute inset-0 z-0 overflow-hidden flex items-center justify-center bg-black">
                  {!cameraError ? (
                    <video
                      ref={videoRef}
                      playsInline
                      autoPlay
                      muted
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center px-6 max-w-sm">
                      <Camera className="w-16 h-16 mx-auto mb-4 text-orange-500 animate-pulse" />
                      <p className="text-lg font-bold mb-2">Camera Unavailable</p>
                      <p className="text-gray-400 text-sm">
                        Please tap <span className="text-orange-400 font-bold">Upload Receipt</span> below to select an image from your device.
                      </p>
                    </div>
                  )}
                </div>

                {/* Viewfinder overlays to create the clear square cutout */}
                <div className="absolute inset-0 z-10 pointer-events-none">
                  {/* Top Mask */}
                  <div className="absolute top-0 left-0 right-0 h-[22%] bg-black/60 backdrop-blur-[1px]" />
                  {/* Bottom Mask */}
                  <div className="absolute bottom-0 left-0 right-0 h-[38%] bg-black/60 backdrop-blur-[1px]" />
                  {/* Left Mask */}
                  <div className="absolute top-[22%] bottom-[38%] left-0 w-[12%] bg-black/60 backdrop-blur-[1px]" />
                  {/* Right Mask */}
                  <div className="absolute top-[22%] bottom-[38%] right-0 w-[12%] bg-black/60 backdrop-blur-[1px]" />

                  {/* Cutout Box border with neon purple corners (PhonePe style) */}
                  <div className="absolute top-[22%] bottom-[38%] left-[12%] right-[12%] rounded-3xl border border-white/20 overflow-hidden">
                    {/* Glowing Purple Corner Accents */}
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-purple-500 rounded-tl-2xl" />
                    <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-purple-500 rounded-tr-2xl" />
                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-purple-500 rounded-bl-2xl" />
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-purple-500 rounded-br-2xl" />

                    {/* Scanning Laser Line */}
                    {!cameraError && (
                      <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent shadow-[0_0_15px_#8b5cf6] animate-scan-line" />
                    )}
                  </div>
                </div>

                {/* Top Header Controls (Active UI) */}
                <div className="relative z-20 p-6 pt-safe flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent">
                  <button
                    onClick={() => {
                      stopCamera();
                      setShowLiveScanner(false);
                    }}
                    className="p-3 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition-all text-white"
                  >
                    <ArrowLeft className="w-6 h-6" />
                  </button>

                  <div className="text-center flex-1 mx-4">
                    <h2 className="text-lg font-extrabold tracking-wide uppercase text-white drop-shadow-md">
                      Scan Receipt
                    </h2>
                    <p className="text-xs text-gray-300 font-medium tracking-tight mt-0.5">
                      CampusSpend • AI Powered OCR
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      toast.info("Hold your receipt inside the square frame to extract and save expense details! ✨", { duration: 5000 });
                    }}
                    className="p-3 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition-all text-white"
                  >
                    <HelpCircle className="w-6 h-6" />
                  </button>
                </div>

                {/* Bottom Controls Panel (Active UI) */}
                <div className="relative z-20 p-6 pb-safe bg-gradient-to-t from-black/90 via-black/85 to-transparent flex flex-col items-center gap-6">
                  
                  {/* Prompt Text */}
                  <p className="text-sm font-semibold tracking-wide text-gray-300 drop-shadow-sm text-center">
                    {!cameraError ? "Align receipt or code within the frame" : "Select a photo to proceed with OCR scanning"}
                  </p>

                  {/* Core Action Buttons */}
                  <div className="flex items-center justify-center gap-10 w-full max-w-sm">
                    {/* Gallery/Upload Button */}
                    <div className="flex flex-col items-center gap-2">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="w-14 h-14 rounded-full bg-white/10 hover:bg-white/20 active:scale-90 border border-white/15 flex items-center justify-center cursor-pointer transition-all shadow-xl"
                      >
                        <Image className="w-6 h-6 text-white" />
                      </button>
                      <span className="text-xs font-bold text-gray-300">Upload QR</span>
                    </div>

                    {/* Shutter Capture Button */}
                    {!cameraError && (
                      <button
                        onClick={handleCaptureImage}
                        className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center p-1 hover:scale-105 active:scale-90 transition-all cursor-pointer bg-transparent shadow-2xl"
                      >
                        <div className="w-full h-full rounded-full bg-white hover:bg-orange-500 transition-colors duration-200" />
                      </button>
                    )}

                    {/* Flashlight/Torch Toggle Button */}
                    <div className="flex flex-col items-center gap-2">
                      <button
                        onClick={handleToggleTorch}
                        className={`w-14 h-14 rounded-full border flex items-center justify-center cursor-pointer transition-all shadow-xl active:scale-90 ${
                          isTorchOn 
                            ? 'bg-orange-500 border-orange-400 text-white shadow-orange-500/30' 
                            : 'bg-white/10 border-white/15 hover:bg-white/20 text-white'
                        }`}
                      >
                        <Zap className={`w-6 h-6 ${isTorchOn ? 'fill-white animate-pulse' : ''}`} />
                      </button>
                      <span className="text-xs font-bold text-gray-300">Torch</span>
                    </div>
                  </div>


                </div>

              </motion.div>
            )}
          </AnimatePresence>

          {/* AI Scanning Modal (Global) */}
          <AnimatePresence>
            {showScanModal && (
              <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[200] p-4">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="bg-gray-900 rounded-[32px] overflow-hidden max-w-lg w-full shadow-2xl border border-gray-800"
                >
                  {/* Header */}
                  <div className="p-6 pb-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-500/20">
                        <Sparkles className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white">AI Receipt Scanner</h3>
                        <p className="text-gray-400 text-xs">Powered by Google Gemini Vision</p>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-gray-400 hover:text-white"
                      onClick={() => setShowScanModal(false)}
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>

                  <div className="p-6 pt-0 space-y-6">
                    {scanStep === 'scanning' ? (
                      <div className="py-12 text-center">
                        <div className="relative w-24 h-24 mx-auto mb-6">
                          <div className="w-full h-full bg-indigo-500/10 rounded-2xl flex items-center justify-center">
                            <Receipt className="w-10 h-10 text-indigo-400" />
                          </div>
                          <motion.div
                            animate={{ top: ['0%', '100%', '0%'] }}
                            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                            className="absolute left-0 right-0 h-0.5 bg-indigo-400 shadow-[0_0_10px_rgba(129,140,248,0.8)] z-10"
                          />
                        </div>
                        <h3 className="text-lg font-bold text-white mb-2">Scanning Receipt...</h3>
                        <p className="text-gray-400 text-sm">Extracting transaction details</p>
                      </div>
                    ) : (
                      <>
                        {/* Status Bar */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                            <div className="w-5 h-5 rounded-full border-2 border-emerald-400 flex items-center justify-center">
                              <CheckCircle2 className="w-3 h-3" />
                            </div>
                            Extraction Complete
                          </div>
                          <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                            {scannedData?.confidence || 95}% confidence
                          </Badge>
                        </div>

                        {/* Results Card */}
                        <div className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50 space-y-6">
                          <div className="grid grid-cols-2 gap-6">
                            <div>
                              <p className="text-gray-500 text-xs uppercase font-bold tracking-wider mb-1">Amount</p>
                              <p className="text-2xl font-bold text-white">{getCurrencySymbol()}{scannedData?.amount}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 text-xs uppercase font-bold tracking-wider mb-1">Date</p>
                              <p className="text-lg font-semibold text-white">{scannedData?.date}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 text-xs uppercase font-bold tracking-wider mb-1">Merchant</p>
                              <p className="text-lg font-bold text-white leading-tight">{scannedData?.merchant}</p>
                            </div>
                            <div>
                              <p className="text-gray-500 text-xs uppercase font-bold tracking-wider mb-1">Category</p>
                              <Badge className="bg-gray-700 text-gray-200 hover:bg-gray-700">{scannedData?.category}</Badge>
                            </div>
                          </div>

                          {scannedData?.items && scannedData.items.length > 0 && (
                            <div className="pt-4 border-t border-gray-700/50">
                              <div className="flex items-center gap-2 text-gray-400 text-xs font-bold uppercase tracking-wider mb-3">
                                <RepeatIcon className="w-3 h-3" />
                                Items Found
                              </div>
                              <div className="space-y-2">
                                {scannedData.items.map((item: any, idx: number) => (
                                  <div key={idx} className="flex justify-between items-center">
                                    <span className="text-gray-300 text-sm">{item.name}</span>
                                    <span className="text-white font-bold text-sm">{getCurrencySymbol()}{item.price}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Footer Actions */}
                        <div className="flex gap-3 pt-2">
                          <Button 
                            className="flex-1 h-14 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-500/20"
                            onClick={handleUseScannedData}
                          >
                            <CheckCircle2 className="w-5 h-5 mr-2" />
                            Use This Data
                          </Button>
                          <div className="relative">
                            <Button 
                              variant="outline" 
                              onClick={() => fileInputRef.current?.click()}
                              className="h-14 bg-gray-800 border-gray-700 text-white hover:bg-gray-700 rounded-2xl px-6 font-bold"
                            >
                              Rescan
                            </Button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}