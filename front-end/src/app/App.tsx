import { useEffect, useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { ScannerProvider } from "../context/ScannerContext";
import { ThemeProvider } from "../context/ThemeContext";
import { HydrationLoader } from "./components/HydrationLoader";
import { rolloverBudget } from "../api/services";
import { Toaster, toast } from 'sonner';
import { LoginPage } from "./components/LoginPage";
import { SignupPage } from "./components/SignupPage";
import { Dashboard } from "./components/Dashboard";
import { TransactionsPage } from "./components/TransactionsPage";
import { BudgetsPage } from "./components/BudgetsPage";
import { EventsPage } from "./components/EventsPage";
import { SavingsPage } from "./components/SavingsPage";
import { AnalyticsPage } from "./components/AnalyticsPage";
import { SettingsPage } from "./components/SettingsPage";
import { ForgotPasswordPage } from "./components/ForgotPasswordPage";
import { DuesPage } from "./components/DuesPage";
import { SalaryPage } from "./components/SalaryPage";
import { RemindersPage } from "./components/RemindersPage";
import { ChatPage } from "./components/ChatPage";
import { HelpCenterPage } from "./components/HelpCenterPage";
import { ContactUsPage } from "./components/ContactUsPage";
import { PrivacyPolicyPage } from "./components/PrivacyPolicyPage";
import { AnnouncementsScreen } from "./components/AnnouncementsScreen";
import { SplashScreen } from "./components/SplashScreen";
import { AppIcon } from "@capacitor-community/app-icon";
import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from '@capacitor/status-bar';
import { initDueReminders } from "./utils/dueReminderNotifier";
import { initBudgetAlertChannel, initReminderAlertChannel, checkBudgetThresholds } from "./utils/budgetNotifier";
import { LocalNotifications } from '@capacitor/local-notifications';

export default function App() {
  const token = localStorage.getItem("token");

  // Theme & accent initialization is managed by ThemeProvider
  useEffect(() => {
    
    if (!Capacitor.isNativePlatform()) return;

    // Configure native status bar
    try {
      StatusBar.setOverlaysWebView({ overlay: true });
      StatusBar.setStyle({ style: Style.Dark }); // 'Dark' means light icons for dark backgrounds
      
      // Request notifications permission and init
      LocalNotifications.requestPermissions().then(async (res) => {
        console.log("Notification permission:", res.display);
        // Initialize all notification channels
        await initDueReminders();
        await initBudgetAlertChannel();
        await initReminderAlertChannel();
        // Check for any pending alerts on startup
        checkBudgetThresholds();
      });
    } catch (e) {
      console.log("Plugin initialization error", e);
    }
  }, []);

  // 🔥 Sync App Icon on mount to ensure it matches the mode
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const currentMode = localStorage.getItem("userMode") || "employee";
    try {
      AppIcon.change({ 
        name: currentMode === 'employee' ? 'EmployeeIcon' : 'StudentIcon', 
        suppressNotification: true 
      });
    } catch (e) {
      console.log("AppIcon sync error:", e);
    }
  }, []);

  const [showSplash, setShowSplash] = useState(true);
  const [isHydrated, setIsHydrated] = useState(false);

  // Client-side idempotent rollover check on new month launch
  useEffect(() => {
    if (!isHydrated) return;
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const lastProcessed = localStorage.getItem("lastRolloverProcessedMonth");
    if (lastProcessed === currentMonthKey) return;

    rolloverBudget()
      .then((res) => {
        localStorage.setItem("lastRolloverProcessedMonth", currentMonthKey);
        if (res.data?.executed && res.data?.depositedAmount > 0) {
          queryClient.invalidateQueries({ queryKey: ["savings"] });
          queryClient.invalidateQueries({ queryKey: ["transactions"] });
          queryClient.invalidateQueries({ queryKey: ["userProfile"] });
          const firstAlloc = res.data.allocations?.[0];
          if (firstAlloc) {
            toast.success(
              `🎉 Great job! ₹${res.data.depositedAmount} left over from last month was automatically deposited into '${firstAlloc.goalName}'. ₹${firstAlloc.remainingTarget} left to reach your goal!`
            );
          }
        }
      })
      .catch(() => {
        // Silent fallback if offline or disabled
      });
  }, [isHydrated]);

  // Default to "dashboard" if logged in, else "login"
  const [currentPage, setCurrentPage] = useState<string>(
    token ? "dashboard" : "login"
  );

  const [userMode, setUserMode] = useState<string>(() => {
    const saved = localStorage.getItem("userMode");
    if (!saved) {
      localStorage.setItem("userMode", "employee");
      return "employee";
    }
    return saved;
  });

  // Sync theme mode & accent lock on document root
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.mode = userMode;
    if (userMode === "employee") {
      root.dataset.accent = "default";
    } else {
      root.dataset.accent = localStorage.getItem("studentAccentColor") || "electric";
    }
  }, [userMode]);

  const [scannedTransactionData, setScannedTransactionData] = useState<any>(null);

  const protectedPages = [
    "dashboard",
    "transactions",
    "budgets",
    "savings",
    "dues",
    "salary",
    "reminders",
    "chat",
    "analytics",
    "settings",
    "help-center",
    "contact-us",
    "privacy-policy",
    "announcements"
  ];

  const handleNavigate = (page: string) => {
    if (page === "login") {
      localStorage.removeItem("token");
      queryClient.clear();
      setIsHydrated(false);
    }
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  const handleModeChange = (mode: string) => {
    setUserMode(mode);
    localStorage.setItem("userMode", mode);
    
    // 🔥 Change App Icon
    if (!Capacitor.isNativePlatform()) return;
    try {
      AppIcon.change({ 
        name: mode === 'employee' ? 'EmployeeIcon' : 'StudentIcon', 
        suppressNotification: true 
      }).catch(err => console.log("Icon change error:", err));
    } catch (e) {
      console.log("AppIcon plugin error:", e);
    }
  };

  // 🔐 PROTECTION LOGIC
  useEffect(() => {
    const currentToken = localStorage.getItem("token");
    if (protectedPages.includes(currentPage) && !currentToken) {
      setCurrentPage("login");
    }
  }, [currentPage]);

  // Sync userMode
  useEffect(() => {
    const storedMode = localStorage.getItem("userMode");
    if (storedMode && storedMode !== userMode) {
      setUserMode(storedMode);
    }
  }, [currentPage]);

  if (showSplash) {
    return <SplashScreen userMode={userMode} onComplete={() => setShowSplash(false)} />;
  }

  const currentToken = localStorage.getItem("token");
  if (currentToken && !isHydrated && protectedPages.includes(currentPage)) {
    return (
      <QueryClientProvider client={queryClient}>
        <HydrationLoader userMode={userMode} onComplete={() => setIsHydrated(true)} />
      </QueryClientProvider>
    );
  }

  if (currentPage === "login") {
    return <LoginPage onNavigate={handleNavigate} />;
  }

  if (currentPage === "signup") {
    return <SignupPage onNavigate={handleNavigate} />;
  }

  if (currentPage === "forgot-password") {
    return <ForgotPasswordPage onNavigate={handleNavigate} />;
  }

  // Support Pages (Non-dashboard layout)
  if (currentPage === "help-center") {
    return <HelpCenterPage onNavigate={handleNavigate} userMode={userMode} />;
  }

  if (currentPage === "contact-us") {
    return <ContactUsPage onNavigate={handleNavigate} userMode={userMode} />;
  }

  if (currentPage === "privacy-policy") {
    return <PrivacyPolicyPage onNavigate={handleNavigate} userMode={userMode} />;
  }

  if (currentPage === "announcements") {
    return <AnnouncementsScreen onNavigate={handleNavigate} userMode={userMode} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ScannerProvider>
        <Dashboard 
        onNavigate={handleNavigate} 
        currentPage={currentPage} 
        userMode={userMode}
        setScannedTransactionData={setScannedTransactionData}
      >
        {(currentPage === "transactions" || currentPage === "transactions-history") && (
          <TransactionsPage 
            userMode={userMode} 
            scannedTransactionData={scannedTransactionData}
            clearScannedTransactionData={() => setScannedTransactionData(null)}
            initialViewMode={currentPage === "transactions-history" ? "history" : "list"}
          />
        )}
        {currentPage === "budgets" && <BudgetsPage userMode={userMode} />}
        {currentPage === "events" && <EventsPage userMode={userMode} />}
        {currentPage === "savings" && <SavingsPage userMode={userMode} />}
        {currentPage === "dues" && <DuesPage userMode={userMode} />}
        {currentPage === "salary" && <SalaryPage />}
        {currentPage === "reminders" && <RemindersPage />}
        {currentPage === "chat" && <ChatPage />}
        {currentPage === "analytics" && <AnalyticsPage userMode={userMode} />}
        {currentPage === "settings" && <SettingsPage onNavigate={handleNavigate} userMode={userMode} onModeChange={handleModeChange} />}
      </Dashboard>
      </ScannerProvider>
      </ThemeProvider>
      <Toaster 
        position="top-center"
        duration={2200}
        closeButton
        style={{ top: "50%", transform: "translateY(-50%)" }}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: "w-[320px] rounded-2xl bg-white dark:bg-[#111827] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 shadow-2xl p-6 flex flex-col items-center text-center gap-3 relative",
            title: "text-base font-bold",
            description: "text-xs text-slate-500 dark:text-slate-400",
            icon: "w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto",
            closeButton: "absolute top-3 right-3 text-slate-400 hover:text-slate-900 dark:hover:text-white bg-transparent border-0",
          },
        }}
      />
    </QueryClientProvider>
  );
}