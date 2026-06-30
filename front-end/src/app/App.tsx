import { useEffect, useState } from "react";
import { LoginPage } from "./components/LoginPage";
import { SignupPage } from "./components/SignupPage";
import { Dashboard } from "./components/Dashboard";
import { TransactionsPage } from "./components/TransactionsPage";
import { BudgetsPage } from "./components/BudgetsPage";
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
import { StatusBar, Style } from '@capacitor/status-bar';
import { initDueReminders } from "./utils/dueReminderNotifier";
import { initBudgetAlertChannel, initReminderAlertChannel, checkBudgetThresholds } from "./utils/budgetNotifier";
import { LocalNotifications } from '@capacitor/local-notifications';
import { Toaster } from 'sonner';

export default function App() {
  const token = localStorage.getItem("token");

  // Force dark theme globally
  useEffect(() => {
    document.documentElement.classList.add("dark");
    localStorage.setItem("theme", "dark");
    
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
    const currentMode = localStorage.getItem("userMode") || "student";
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

  // Default to "dashboard" if logged in, else "login"
  const [currentPage, setCurrentPage] = useState<string>(
    token ? "dashboard" : "login"
  );

  const [userMode, setUserMode] = useState<string>(() => {
    return localStorage.getItem("userMode") || "student";
  });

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
    }
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  const handleModeChange = (mode: string) => {
    setUserMode(mode);
    localStorage.setItem("userMode", mode);
    
    // 🔥 Change App Icon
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
    <>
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
        {currentPage === "savings" && <SavingsPage userMode={userMode} />}
        {currentPage === "dues" && <DuesPage userMode={userMode} />}
        {currentPage === "salary" && <SalaryPage />}
        {currentPage === "reminders" && <RemindersPage />}
        {currentPage === "chat" && <ChatPage />}
        {currentPage === "analytics" && <AnalyticsPage userMode={userMode} />}
        {currentPage === "settings" && <SettingsPage onNavigate={handleNavigate} userMode={userMode} onModeChange={handleModeChange} />}
      </Dashboard>
      <Toaster 
        richColors 
        position="top-center" 
      />
    </>
  );
}