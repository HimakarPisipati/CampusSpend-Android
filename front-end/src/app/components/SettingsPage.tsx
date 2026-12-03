import { useState, useEffect, useRef } from "react";
import { useTheme, AccentColor } from "../../context/ThemeContext";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import {
  User, Bell, Palette, Lock, Download, Trash2, Moon, Sun, X, AlertTriangle, ShieldCheck, KeyRound, Briefcase, GraduationCap, Star, Edit2, MessageSquare, Headphones, FileText, HelpCircle, ChevronRight, Wallet, Globe, Zap, CheckCircle2, Megaphone
} from "lucide-react";
import { COUNTRY_CURRENCY_MAP, CURRENCY_SYMBOLS } from "../../utils/currency";

// ✅ Import updateProfile here
import { changePassword, deleteAccount, updateProfile, getUserProfile, forgotPassword, resetPassword, switchMode, getReviews, getMyReviews, addReview, updateReview, deleteReview, requestEmailChange, verifyEmailChange } from "../../api/services";
import { Textarea } from "./ui/textarea";
import { toast } from "sonner";
import { CustomModal } from "./CustomModal";
import { CenteredToast } from "./CenteredToast";
import { PasswordStrengthMeter, isPasswordStrong } from "./PasswordStrengthMeter";

interface SettingsPageProps {
  onNavigate: (page: string) => void;
  userMode?: string;
  onModeChange?: (mode: string) => void;
}

export function SettingsPage({ onNavigate, userMode = 'employee', onModeChange }: SettingsPageProps) {
  const { accentColor, setAccentColor, themeMode, toggleThemeMode } = useTheme();
  const [autoRolloverEnabled, setAutoRolloverEnabled] = useState<boolean>(() => {
    return localStorage.getItem("autoRolloverEnabled") === "true";
  });
  const [rolloverStrategy, setRolloverStrategy] = useState<"highest_priority" | "split_proportionally">(() => {
    return (localStorage.getItem("rolloverStrategy") as "highest_priority" | "split_proportionally") || "highest_priority";
  });

  const handleRolloverToggle = async (enabled: boolean) => {
    setAutoRolloverEnabled(enabled);
    localStorage.setItem("autoRolloverEnabled", String(enabled));
    try {
      await updateProfile({ auto_rollover_enabled: enabled, rollover_strategy: rolloverStrategy });
      toast.success(enabled ? "Auto-rollover enabled!" : "Auto-rollover disabled");
    } catch {
      toast.error("Failed to save rollover preference");
    }
  };

  const handleRolloverStrategyChange = async (strategy: "highest_priority" | "split_proportionally") => {
    setRolloverStrategy(strategy);
    localStorage.setItem("rolloverStrategy", strategy);
    try {
      await updateProfile({ auto_rollover_enabled: autoRolloverEnabled, rollover_strategy: strategy });
      toast.success("Rollover strategy updated");
    } catch {
      toast.error("Failed to update rollover strategy");
    }
  };

  const accentOptions = [
    { id: "coral", label: "Coral", swatch: "from-rose-500 to-orange-500" },
    { id: "royal", label: "Royal", swatch: "from-indigo-600 to-[var(--accent-border)]" },
    { id: "electric", label: "Electric", swatch: "from-[var(--accent)] to-blue-500" },
    { id: "cyan", label: "Cyan", swatch: "from-cyan-500 to-blue-500" },
    { id: "emerald", label: "Emerald", swatch: "from-emerald-500 to-teal-500" },
    { id: "vibrant", label: "Vibrant", swatch: "from-fuchsia-500 to-pink-500" },
  ];

  const handleAccentSelect = (id: string) => {
    if (userMode === "employee") return;
    setAccentColor(id as AccentColor);
    toast.success(`Accent color updated to ${id.charAt(0).toUpperCase() + id.slice(1)}`);
  };
  // --- THEME STATE ---
  const [darkMode, setDarkMode] = useState(true);

  // --- NOTIFICATION STATE ---
  const [notifications, setNotifications] = useState(true);
  const [budgetAlerts, setBudgetAlerts] = useState(true);
  const [budgetModel, setBudgetModel] = useState<'old' | 'new'>('old');

  // --- PROFILE STATE ---
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("India");
  const [currency, setCurrency] = useState("INR");

  const handleCountryChange = (selectedCountry: string) => {
    setCountry(selectedCountry);
    setCurrency(COUNTRY_CURRENCY_MAP[selectedCountry] || "INR");
  };

  // --- MODAL STATES ---
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // --- FORM STATES ---
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [deleteConfirmationPassword, setDeleteConfirmationPassword] = useState("");
  const [isNewPasswordFocused, setIsNewPasswordFocused] = useState(false);
  const [isResetNewPasswordFocused, setIsResetNewPasswordFocused] = useState(false);

  // Mode switch warning state
  const [showModeSwitchModal, setShowModeSwitchModal] = useState(false);
  const [pendingMode, setPendingMode] = useState<string | null>(null);
  const [switchConfirmText, setSwitchConfirmText] = useState("");
  const [switchLoading, setSwitchLoading] = useState(false);
  const [loading, setLoading] = useState(false);

  // Modal states
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    type: 'success' | 'warning' | 'danger' | 'info';
    title: string;
    message: string;
    confirmText?: string;
    onConfirm?: () => void;
    showCancel?: boolean;
  }>({
    isOpen: false,
    type: 'info',
    title: '',
    message: '',
  });

  // --- FORGOT PASSWORD (OTP) STATE ---
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState<"otp" | "newPassword" | "success">("otp");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // --- REVIEWS STATE ---
  const [allReviews, setAllReviews] = useState<any[]>([]);
  const [myReviews, setMyReviews] = useState<any[]>([]);
  const [reviewTab, setReviewTab] = useState<'all' | 'me'>('all');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  
  // --- EMAIL CHANGE OTP STATE ---
  const [showEmailOtpModal, setShowEmailOtpModal] = useState(false);
  const [emailOtp, setEmailOtp] = useState(["", "", "", "", "", ""]);
  const [originalEmail, setOriginalEmail] = useState("");
  const emailOtpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const currentUser = JSON.parse(localStorage.getItem("user") || "null");


  // ✅ LOAD USER DATA FROM SERVER (The Robust Way)
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const { data } = await getUserProfile();

        // Update State with real database values
        setName(data.name || "");
        setEmail(data.email || "");
        setOriginalEmail(data.email || "");
        setCountry(data.country || "India");
        setCurrency(data.currency || "INR");
        setBudgetModel(data.budgetModel || 'old');

        // Sync user mode from backend
        if (data.userMode && onModeChange) {
          onModeChange(data.userMode);
        }

        // Optional: Update local storage to keep it in sync
        localStorage.setItem("user", JSON.stringify(data));

      } catch (error) {
        console.error("Failed to fetch profile:", error);
        // Fallback: Try loading from local storage if API fails
        const storedUser = localStorage.getItem("user");
        if (storedUser && storedUser !== "undefined") {
          const user = JSON.parse(storedUser);
          setName(user.name || "");
          setEmail(user.email || "");
          setOriginalEmail(user.email || "");
          setCountry(user.country || "India");
          setCurrency(user.currency || "INR");
        }
      }
    };

    fetchUserData();
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    try {
      setReviewsLoading(true);
      const [allRes, myRes] = await Promise.all([
        getReviews(),
        getMyReviews()
      ]);
      setAllReviews(allRes.data);
      setMyReviews(myRes.data);
    } catch (err) {
      console.error("Failed to fetch reviews:", err);
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleModeSwitchRequest = (mode: string) => {
    setModalConfig({
      isOpen: true,
      type: 'warning',
      title: `Switch to ${mode === 'employee' ? 'Employee' : 'Student'} Mode?`,
      message: `Switching modes will permanently delete all your current data (transactions, budgets, savings, etc.). This action cannot be undone.`,
      confirmText: 'Yes, Switch & Reset',
      showCancel: true,
      onConfirm: async () => {
        try {
          setModalConfig(prev => ({ ...prev, isOpen: false }));
          setLoading(true);
          await switchMode({ newMode: mode });
          if (onModeChange) onModeChange(mode);
          localStorage.setItem('userMode', mode);
          // ✅ Sleek Success Notification
          toast.custom((t) => (
            <CenteredToast 
              title="Mode Switched ✅"
              description={`Successfully switched to ${mode === 'employee' ? 'Employee' : 'Student'} mode. All data has been reset.`}
              icon={<Zap className="w-8 h-8" />}
              type="success"
              onClose={() => toast.dismiss(t)}
            />
          ), { duration: 2500 });
        } catch (err: any) {
          toast.error(err?.response?.data?.message || 'Failed to switch mode ❌');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment) return;
    setLoading(true);
    try {
      if (editingReviewId) {
        await updateReview(editingReviewId, { rating, comment });
      } else {
        await addReview({ rating, comment });
        
        // ✅ Sleek Success Notification for Review
        toast.custom((t) => (
          <CenteredToast 
            title="Review Submitted ✅"
            description="Thank you for your feedback! Your review has been posted successfully."
            icon={<MessageSquare className="w-8 h-8" />}
            type="success"
            onClose={() => toast.dismiss(t)}
          />
        ), { duration: 2500 });
      }
      setComment("");
      setRating(5);
      setEditingReviewId(null);
      fetchReviews();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to submit review");
    } finally {
      setLoading(false);
    }
  };

  const handleEditReview = (review: any) => {
    setEditingReviewId(review.id);
    setRating(review.rating);
    setComment(review.comment);
    // Scroll to form? 
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  const handleDeleteReview = async (id: string) => {
    setModalConfig({
      isOpen: true,
      type: 'danger',
      title: 'Delete Review?',
      message: 'Are you sure you want to delete this review?',
      confirmText: 'Delete',
      showCancel: true,
      onConfirm: async () => {
        try {
          setModalConfig(prev => ({ ...prev, isOpen: false }));
          await deleteReview(id);
          fetchReviews();

        } catch (err: any) {
          toast.error(err?.response?.data?.message || "Failed to delete review");
        }
      }
    });
  };


  // Theme class is managed globally by ThemeContext

  // ✅ HANDLE SAVE PROFILE (Real Logic)
  const handleSaveProfile = async () => {
    try {
      setLoading(true);

      // 1. Detect Email Change
      if (email.toLowerCase() !== originalEmail.toLowerCase()) {
        // Trigger Email Change OTP Flow
        try {
          await requestEmailChange({ newEmail: email });
          setShowEmailOtpModal(true);
          setResendCooldown(60);
          return; // Stop here, wait for OTP
        } catch (err: any) {
          toast.custom((t) => (
            <CenteredToast 
              title="Error ❌"
              description={err?.response?.data?.message || "Failed to initiate email change"}
              type="error"
              onClose={() => toast.dismiss(t)}
            />
          ), { duration: 3000 });
          setEmail(originalEmail);
          return;
        }
      }

      // 2. Call API for other updates
      const { data } = await updateProfile({ name, country, currency });

      // 3. Update Local Storage safely
      let storedUser = localStorage.getItem("user");

      if (storedUser === "undefined") {
        storedUser = "{}";
      }

      const currentUser = JSON.parse(storedUser || "{}");
      const updatedUser = { ...currentUser, name: data.name, country: data.country, currency: data.currency };

      localStorage.setItem("user", JSON.stringify(updatedUser));

      // 4. Success Message
      toast.custom((t) => (
        <CenteredToast 
          title="Profile Updated ✅"
          description={data.message || "Your profile information has been successfully updated."}
          icon={<User className="w-8 h-8" />}
          type="success"
          onClose={() => toast.dismiss(t)}
        />
      ), { duration: 2500 });

    } catch (error: any) {
      console.error("Update failed", error);
      toast.error(error.response?.data?.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmailChange = async () => {
    setLoading(true);
    try {
      const { data } = await verifyEmailChange({ otp: emailOtp.join("") });
      
      // Update local storage and state
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("token", data.user.token);
      
      setOriginalEmail(data.user.email);
      setEmail(data.user.email);
      setShowEmailOtpModal(false);
      setEmailOtp(["", "", "", "", "", ""]);
      
      toast.custom((t) => (
        <CenteredToast 
          title="Verified! ✅"
          description={data.message || "Email updated successfully!"}
          icon={<ShieldCheck className="w-8 h-8" />}
          type="success"
          onClose={() => toast.dismiss(t)}
        />
      ), { duration: 2500 });
      
      // Also update other profile info (name, country, currency) that might have been changed
      const updateRes = await updateProfile({ name, country, currency });
      
      // Keep local storage up to date with everything
      const storedUser = localStorage.getItem("user");
      const currentUser = JSON.parse(storedUser || "{}");
      const updatedUser = { ...currentUser, name, email: data.user.email, country, currency };
      localStorage.setItem("user", JSON.stringify(updatedUser));

      // Final Success Notification for overall profile update
      toast.custom((t) => (
        <CenteredToast 
          title="Profile Updated ✅"
          description={updateRes.data?.message || "Your profile has been fully synchronized."}
          icon={<User className="w-8 h-8" />}
          type="success"
          onClose={() => toast.dismiss(t)}
        />
      ), { duration: 2500 });

    } catch (err: any) {
      toast.custom((t) => (
        <CenteredToast 
          title="Verification Failed ❌"
          description={err?.response?.data?.message || "Invalid or expired code"}
          type="error"
          onClose={() => toast.dismiss(t)}
        />
      ), { duration: 3000 });
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmailOtp = async () => {
    if (resendCooldown > 0) return;
    try {
      await requestEmailChange({ newEmail: email });
      setResendCooldown(60);
      toast.info("New code sent to your email ✅");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to resend code ❌");
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      return toast.error("New passwords do not match!");
    }
    if (!isPasswordStrong(newPassword)) {
      return toast.error("Please ensure your password meets all strength criteria! 🔒");
    }

    try {
      setLoading(true);
      await changePassword({ currentPassword, newPassword });
      // ✅ Sleek Success Notification
      toast.custom((t) => (
        <CenteredToast 
          title="Password Updated ✅"
          description="Your password has been successfully changed."
          icon={<CheckCircle2 className="w-8 h-8" />}
          type="success"
          onClose={() => toast.dismiss(t)}
        />
      ), { duration: 2500 });
      setShowPasswordModal(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  // --- FORGOT PASSWORD HANDLERS ---
  const handleStartForgotPassword = async () => {
    if (!email) return toast.error("Email not found. Please update your profile first.");
    setLoading(true);
    try {
      await forgotPassword({ email });
      setForgotMode(true);
      setForgotStep("otp");
      setResendCooldown(60);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to send OTP ❌");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      const chars = value.replace(/\D/g, "").split("").slice(0, 6);
      const newOtp = [...otp];
      chars.forEach((char, i) => { if (index + i < 6) newOtp[index + i] = char; });
      setOtp(newOtp);
      otpRefs.current[Math.min(index + chars.length, 5)]?.focus();
      return;
    }
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) otpRefs.current[index - 1]?.focus();
  };

  const handleVerifyAndReset = async () => {
    if (resetNewPassword !== resetConfirmPassword) return toast.error("Passwords don't match!");
    if (!isPasswordStrong(resetNewPassword)) return toast.error("Please ensure your password meets all strength criteria! 🔒");
    setLoading(true);
    try {
      await resetPassword({ email, otp: otp.join(""), newPassword: resetNewPassword });
      setForgotStep("success");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to reset password ❌");
    } finally {
      setLoading(false);
    }
  };

  const handleResendForgotOtp = async () => {
    if (resendCooldown > 0) return;
    try {
      await forgotPassword({ email });
      setResendCooldown(60);
      toast.success("OTP resent to your email ✅");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to resend OTP ❌");
    }
  };

  const closeForgotPassword = () => {
    setForgotMode(false);
    setForgotStep("otp");
    setOtp(["", "", "", "", "", ""]);
    setResetNewPassword("");
    setResetConfirmPassword("");
    setShowPasswordModal(false);
  };

  // ✅ HANDLE DELETE ACCOUNT
  const handleDeleteAccount = async () => {
    if (!deleteConfirmationPassword) return toast.error("Please enter your password");

    setModalConfig({
      isOpen: true,
      type: 'danger',
      title: 'Delete Account Permanently?',
      message: 'Are you absolutely sure? This action cannot be undone and all your data will be lost forever.',
      confirmText: 'Yes, Delete Everything',
      showCancel: true,
      onConfirm: async () => {
        try {
          setModalConfig(prev => ({ ...prev, isOpen: false }));
          setLoading(true);
          await deleteAccount({ password: deleteConfirmationPassword });

          // Cleanup and Redirect

          localStorage.clear();
          sessionStorage.clear();
          onNavigate("login");
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Failed to delete account");
        } finally {
          setLoading(false);
        }
      }
    });
  };

  return (
    <div className="space-y-6 relative animate-in fade-in duration-500 pb-20">

      {/* 1. Profile Settings Card */}
      <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg transition-colors">
        <div className="flex items-center gap-3 mb-6">
          <div className={`w-12 h-12 bg-gradient-to-br ${userMode === 'employee' ? 'from-blue-500 to-cyan-500' : 'from-[var(--accent)] to-blue-500'} rounded-full flex items-center justify-center`}>
            <User className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Profile Settings</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Manage your account information</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <Label className="dark:text-gray-300">Full Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 dark:bg-gray-700 dark:text-white dark:border-gray-600"
            />
          </div>
          <div>
            <Label className="dark:text-gray-300">Email</Label>
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 bg-gray-100 dark:bg-gray-600 dark:text-gray-300 "
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="dark:text-gray-300">Country</Label>
              <div className="relative mt-2">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <select
                  value={country}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="w-full pl-10 pr-10 h-10 rounded-md border border-gray-200 bg-white text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white outline-none focus:border-[var(--accent-border)] focus:ring-2 focus:ring-purple-200 transition-all appearance-none cursor-pointer"
                >
                  {Object.keys(COUNTRY_CURRENCY_MAP).sort().map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>
            
            <div>
              <Label className="dark:text-gray-300">Currency</Label>
              <div className="relative mt-2">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">
                  {CURRENCY_SYMBOLS[currency] || "₹"}
                </span>
                <Input
                  value={currency}
                  disabled
                  className="pl-10 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 cursor-not-allowed opacity-70"
                />
              </div>
            </div>
          </div>

          <Button
            onClick={handleSaveProfile}
            disabled={loading}
            className={`bg-gradient-to-r ${userMode === 'employee' ? 'from-blue-600 to-cyan-600' : 'from-[var(--accent)] to-blue-600'} text-white w-full h-11 rounded-xl shadow-lg hover:shadow-xl transition-all font-bold`}
          >
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </Card>

      {/* 2. Appearance & Notifications Card */}
      <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg transition-colors">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-pink-500 rounded-full flex items-center justify-center">
            <Palette className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Appearance</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Customize look and feel</p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Notifications Toggle */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-xl transition-colors">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-blue-500" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Notifications</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Enable push notifications</p>
              </div>
            </div>
            <Switch checked={notifications} onCheckedChange={setNotifications} />
          </div>

          {/* Savings & Rollover Section */}
          <div className="p-4 bg-gray-50 dark:bg-gray-700/70 rounded-xl space-y-3 border border-gray-200/60 dark:border-gray-600/50">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  Auto-Rollover Unspent Budget to Savings Goals
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Automatically deposit surplus monthly budget into your active savings goals at the end of each billing cycle.
                </p>
              </div>
              <Switch checked={autoRolloverEnabled} onCheckedChange={handleRolloverToggle} />
            </div>

            {autoRolloverEnabled && (
              <div className="pt-2 border-t border-gray-200 dark:border-gray-600">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Goal Priority Strategy
                </label>
                <select
                  value={rolloverStrategy}
                  onChange={(e) =>
                    handleRolloverStrategyChange(
                      e.target.value as "highest_priority" | "split_proportionally"
                    )
                  }
                  className="w-full h-10 px-3 rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white"
                >
                  <option value="highest_priority">Highest Priority Goal (Primary / Earliest)</option>
                  <option value="split_proportionally">Split Proportionally Across Active Goals</option>
                </select>
              </div>
            )}
          </div>

          {/* Theme Mode Toggle (Light / Dark) */}
          <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl transition-colors flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                Appearance
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {themeMode === "dark" ? "Dark theme active" : "Light theme active"}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleThemeMode}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] text-white hover:opacity-90 transition-opacity"
            >
              Switch to {themeMode === "dark" ? "Light" : "Dark"}
            </button>
          </div>

          {/* Accent Color Selector (Student Mode Only) */}
          {userMode === "student" ? (
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-xl transition-colors space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  ACCENT COLOR
                </p>
                <span className="text-xs font-medium capitalize text-[var(--accent)] dark:text-[var(--accent)]">
                  {accentColor}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {accentOptions.map((opt) => {
                  const isActive = accentColor === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleAccentSelect(opt.id)}
                      className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border-2 transition-all ${
                        isActive
                          ? "border-[var(--accent-border)] bg-purple-500/10 scale-[1.02]"
                          : "border-transparent bg-white/60 dark:bg-gray-800/60 hover:border-gray-300 dark:hover:border-gray-600"
                      }`}
                    >
                      <span className={`w-6 h-6 rounded-full bg-gradient-to-br ${opt.swatch} shadow-sm`} />
                      <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between p-4 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Theme: Enterprise Default (Monochrome / Slate)
              </span>
              <span className="px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                Locked
              </span>
            </div>
          )}

        </div>
      </Card>

      {/* 2.5 Mode Switch Card */}
      <Card id="tutorial-settings-mode" className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg transition-colors">
        <div className="flex items-center gap-3 mb-6">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${userMode === 'employee' ? 'bg-gradient-to-br from-blue-500 to-cyan-500' : 'bg-gradient-to-br from-[var(--accent)] to-blue-500'}`}>
            {userMode === 'employee' ? <Briefcase className="w-6 h-6 text-white" /> : <GraduationCap className="w-6 h-6 text-white" />}
          </div>
          <div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">User Mode</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Switch between Student and Employee mode</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              if (userMode === 'student') return; // already student
              handleModeSwitchRequest('student');
            }}
            className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${userMode === 'student'
              ? 'border-[var(--accent-border)] bg-purple-50 dark:bg-purple-900/30'
              : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
              }`}
          >
            <GraduationCap className={`w-6 h-6 ${userMode === 'student' ? 'text-[var(--accent)] dark:text-[var(--accent)]' : 'text-gray-400'}`} />
            <div className="text-left">
              <p className={`font-semibold ${userMode === 'student' ? 'text-purple-700 dark:text-purple-300' : 'text-gray-600 dark:text-gray-400'}`}>Student</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Pocket money, campus life</p>
            </div>
          </button>

          <button
            onClick={() => {
              if (userMode === 'employee') return; // already employee
              handleModeSwitchRequest('employee');
            }}
            className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${userMode === 'employee'
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
              : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
              }`}
          >
            <Briefcase className={`w-6 h-6 ${userMode === 'employee' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`} />
            <div className="text-left">
              <p className={`font-semibold ${userMode === 'employee' ? 'text-blue-700 dark:text-blue-300' : 'text-gray-600 dark:text-gray-400'}`}>Employee</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Salary, tax & deductions</p>
            </div>
          </button>
        </div>
      </Card>
      {/* 3. Security Section */}
      <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg transition-colors">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-full flex items-center justify-center">
            <Lock className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Security</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Keep your account secure</p>
          </div>
        </div>

        <div className="space-y-3">
          <Button
            variant="outline"
            onClick={() => setShowPasswordModal(true)}
            className="w-full justify-start dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600"
          >
            Change Password
          </Button>
        </div>
      </Card>

      {/* 4. Data & Privacy Section */}
      <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg transition-colors">
        <div className="flex items-center gap-3 mb-6">
          <div className={`w-12 h-12 bg-gradient-to-br ${userMode === 'employee' ? 'from-blue-500 to-cyan-500' : 'from-indigo-500 to-purple-500'} rounded-full flex items-center justify-center`}>
            <Download className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Data & Privacy</h3>
        </div>

        <Button
          variant="outline"
          onClick={() => setShowDeleteModal(true)}
          className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 dark:bg-gray-700 dark:hover:bg-red-900/20 dark:border-gray-600"
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Delete Account
        </Button>
      </Card>

      {/* 4.5 Support & Help Section */}
      <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg transition-colors">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-emerald-500 rounded-full flex items-center justify-center">
            <HelpCircle className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Support & Help</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Get assistance and read our policies</p>
          </div>
        </div>

        <div className="space-y-3">
          <button
            onClick={() => onNavigate('help-center')}
            className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all group"
          >
            <div className="flex items-center gap-3">
              <HelpCircle className={`w-5 h-5 ${userMode === 'employee' ? 'text-blue-500' : 'text-[var(--accent)]'}`} />
              <div className="text-left">
                <p className="font-medium text-gray-900 dark:text-white">Help Center</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Tutorials and guides</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={() => onNavigate('announcements')}
            className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all group"
          >
            <div className="flex items-center gap-3">
              <Megaphone className={`w-5 h-5 ${userMode === 'employee' ? 'text-blue-500' : 'text-[var(--accent)]'}`} />
              <div className="text-left">
                <p className="font-medium text-gray-900 dark:text-white">Community Announcements</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Stay updated on latest news</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={() => onNavigate('contact-us')}
            className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all group"
          >
            <div className="flex items-center gap-3">
              <Headphones className={`w-5 h-5 ${userMode === 'employee' ? 'text-blue-500' : 'text-[var(--accent)]'}`} />
              <div className="text-left">
                <p className="font-medium text-gray-900 dark:text-white">Contact Us</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Get in touch with support</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={() => onNavigate('privacy-policy')}
            className="w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all group"
          >
            <div className="flex items-center gap-3">
              <FileText className={`w-5 h-5 ${userMode === 'employee' ? 'text-blue-500' : 'text-[var(--accent)]'}`} />
              <div className="text-left">
                <p className="font-medium text-gray-900 dark:text-white">Privacy Policy</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Our terms and data usage</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </Card>

      {/* 5. Reviews Management Section */}
      <Card className="p-6 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg transition-colors">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-full flex items-center justify-center">
            <MessageSquare className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Community & Reviews</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Share your feedback and see what others say</p>
          </div>
        </div>

        {/* Write a Review Sub-section */}
        <div className="mb-8 p-6 bg-gray-50 dark:bg-gray-700/50 rounded-2xl border border-gray-100 dark:border-gray-700">
          <h4 className="font-semibold text-gray-900 dark:text-white mb-4">
            {editingReviewId ? "Edit your review" : "Write a new review"}
          </h4>
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="focus:outline-none transition-transform active:scale-90"
                >
                  <Star
                    className={`w-6 h-6 ${rating >= star ? "fill-yellow-400 text-yellow-400" : "text-gray-300 dark:text-gray-600"}`}
                  />
                </button>
              ))}
            </div>
            <Textarea
              placeholder="Tell us what you think about CampusSpend..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="dark:bg-gray-800 dark:border-gray-700 min-h-[100px]"
              required
            />
            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={loading}
                className={`bg-gradient-to-r ${userMode === 'employee' ? 'from-blue-600 to-cyan-600' : 'from-[var(--accent)] to-blue-600'} text-white rounded-xl h-11 px-6 font-bold`}
              >
                {loading ? "Submitting..." : (editingReviewId ? "Update Review" : "Post Review")}
              </Button>
              {editingReviewId && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditingReviewId(null);
                    setComment("");
                    setRating(5);
                  }}
                  className="dark:text-gray-400"
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </div>

        {/* View Reviews Sub-section */}
        <div className="space-y-4">
          <div className="flex gap-4 border-b border-gray-100 dark:border-gray-700 mb-4">
            <button
              onClick={() => setReviewTab('all')}
              className={`pb-2 px-1 text-sm font-medium transition-colors border-b-2 ${reviewTab === 'all'
                ? (userMode === 'employee' ? 'border-blue-500 text-blue-600' : 'border-[var(--accent-border)] text-[var(--accent)]')
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
            >
              All Users ({allReviews.length})
            </button>
            <button
              onClick={() => setReviewTab('me')}
              className={`pb-2 px-1 text-sm font-medium transition-colors border-b-2 ${reviewTab === 'me'
                ? (userMode === 'employee' ? 'border-blue-500 text-blue-600' : 'border-[var(--accent-border)] text-[var(--accent)]')
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                }`}
            >
              Made by You ({myReviews.length})
            </button>
          </div>

          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {(reviewTab === 'all' ? allReviews : myReviews).length === 0 ? (
              <div className="text-center py-8 text-gray-500 italic">
                No reviews found in this category.
              </div>
            ) : (
              (reviewTab === 'all' ? allReviews : myReviews).map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl border border-gray-100 dark:border-gray-700/50"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex gap-0.5 mb-1">
                        {[...Array(rev.rating)].map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                        ))}
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300 font-medium mb-1">
                        {rev.user_name} <span className="text-[10px] text-gray-500 dark:text-gray-400 font-normal ml-2 capitalize">({rev.user_mode})</span>
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400 italic">"{rev.comment}"</p>
                    </div>
                    {currentUser && (currentUser._id === rev.user_id || currentUser.id === rev.user_id) && (

                      <div className="flex gap-1 ml-4">
                        <button
                          onClick={() => handleEditReview(rev)}
                          className="p-1.5 hover:bg-white dark:hover:bg-gray-600 rounded-lg text-gray-500 transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteReview(rev.id)}
                          className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg text-red-500 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </Card>

      {/* MODALS */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md bg-white dark:bg-gray-800 p-6 shadow-2xl relative">
            <button
              onClick={closeForgotPassword}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            {!forgotMode && (
              <>
                <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Change Password</h3>
                <div className="space-y-4">
                  <div>
                    <Label className="dark:text-gray-300">Current Password</Label>
                    <Input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="mt-1 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <Label className="dark:text-gray-300">New Password</Label>
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      onFocus={() => setIsNewPasswordFocused(true)}
                      onBlur={() => setIsNewPasswordFocused(false)}
                      className="mt-1 dark:bg-gray-700 dark:text-white"
                    />
                    <PasswordStrengthMeter password={newPassword} isFocused={isNewPasswordFocused} />
                  </div>
                  <div>
                    <Label className="dark:text-gray-300">Confirm New Password</Label>
                    <Input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="mt-1 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <Button onClick={handleChangePassword} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                    {loading ? "Updating..." : "Update Password"}
                  </Button>

                  <div className="relative my-2">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200 dark:border-gray-700"></div></div>
                    <div className="relative flex justify-center text-xs"><span className="px-2 bg-white dark:bg-gray-800 text-gray-500">or</span></div>
                  </div>

                  <button
                    onClick={handleStartForgotPassword}
                    disabled={loading}
                    className={`w-full flex items-center justify-center gap-2 text-sm ${userMode === 'employee' ? 'text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300' : 'text-[var(--accent)] dark:text-[var(--accent)] hover:text-purple-700 dark:hover:text-purple-300'} font-medium py-2`}
                  >
                    <KeyRound className="w-4 h-4" />
                    {loading ? "Sending OTP..." : "Forgot Password? Reset via OTP"}
                  </button>
                </div>
              </>
            )}

            {forgotMode && forgotStep === "otp" && (
              <>
                <div className="text-center mb-6">
                  <div className={`w-14 h-14 bg-gradient-to-br ${userMode === 'employee' ? 'from-blue-500 to-cyan-500' : 'from-[var(--accent)] to-blue-500'} rounded-2xl flex items-center justify-center mx-auto mb-3`}>
                    <ShieldCheck className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">Enter verification code</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">We sent a 6-digit code to</p>
                  <p className={`text-sm font-semibold ${userMode === 'employee' ? 'text-blue-600 dark:text-blue-400' : 'text-[var(--accent)] dark:text-[var(--accent)]'}`}>{email}</p>
                </div>

                <div className="flex justify-center gap-2 mb-6">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => { otpRefs.current[index] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className={`w-11 h-13 text-center text-lg font-bold border-2 border-gray-200 dark:border-gray-600 rounded-xl 
                        ${userMode === 'employee' ? 'focus:border-blue-500 focus:ring-2 focus:ring-blue-200' : 'focus:border-[var(--accent-border)] focus:ring-2 focus:ring-purple-200'} outline-none transition-all
                        bg-gray-50 dark:bg-gray-700 dark:text-white hover:bg-white dark:hover:bg-gray-600`}
                      autoFocus={index === 0}
                    />
                  ))}
                </div>

                <Button
                  onClick={() => {
                    if (otp.join("").length !== 6) return toast.error("Please enter the full 6-digit code");
                    setForgotStep("newPassword");
                  }}
                  disabled={otp.join("").length !== 6}
                  className={`w-full h-11 bg-gradient-to-r ${userMode === 'employee' ? 'from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700' : 'from-[var(--accent)] to-blue-600 hover:from-purple-700 hover:to-blue-700'} mb-3`}
                >
                  Verify Code
                </Button>

                <div className="text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Didn't receive the code?{" "}
                    {resendCooldown > 0 ? (
                      <span className="text-gray-400">Resend in {resendCooldown}s</span>
                    ) : (
                      <button onClick={handleResendForgotOtp} className={`${userMode === 'employee' ? 'text-blue-600 dark:text-blue-400 hover:text-blue-700' : 'text-[var(--accent)] dark:text-[var(--accent)] hover:text-purple-700'} font-semibold`}>Resend OTP</button>
                    )}
                  </p>
                </div>

                <div className="mt-4 text-center">
                  <button onClick={() => { setForgotMode(false); setOtp(["", "", "", "", "", ""]); }} className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300">
                    ← Back to change password
                  </button>
                </div>
              </>
            )}

            {forgotMode && forgotStep === "newPassword" && (
              <>
                <div className="text-center mb-6">
                  <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <Lock className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">Set new password</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Choose a strong password</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label className="dark:text-gray-300">New Password</Label>
                    <Input type="password" placeholder="••••••••" value={resetNewPassword} onChange={(e) => setResetNewPassword(e.target.value)} onFocus={() => setIsResetNewPasswordFocused(true)} onBlur={() => setIsResetNewPasswordFocused(false)} className="mt-1 dark:bg-gray-700 dark:text-white" required />
                    <PasswordStrengthMeter password={resetNewPassword} isFocused={isResetNewPasswordFocused} />
                  </div>
                  <div>
                    <Label className="dark:text-gray-300">Confirm Password</Label>
                    <Input type="password" placeholder="••••••••" value={resetConfirmPassword} onChange={(e) => setResetConfirmPassword(e.target.value)} className="mt-1 dark:bg-gray-700 dark:text-white" minLength={6} required />
                  </div>
                  <Button onClick={handleVerifyAndReset} disabled={loading} className="w-full h-11 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700">
                    {loading ? "Resetting..." : "Reset Password"}
                  </Button>
                </div>
              </>
            )}

            {forgotMode && forgotStep === "success" && (
              <div className="text-center">
                <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl">✅</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Password Reset!</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">Your password has been updated successfully.</p>
                <Button onClick={closeForgotPassword} className={`w-full bg-gradient-to-r ${userMode === 'employee' ? 'from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700' : 'from-[var(--accent)] to-blue-600 hover:from-purple-700 hover:to-blue-700'}`}>
                  Done
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md bg-white dark:bg-gray-800 p-6 shadow-2xl relative border-2 border-red-100 dark:border-red-900">
            <button
              onClick={() => setShowDeleteModal(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 text-red-600 dark:text-red-400">
              <AlertTriangle className="w-8 h-8" />
              <h3 className="text-xl font-bold">Delete Account?</h3>
            </div>

            <p className="text-gray-600 dark:text-gray-300 mb-4 text-sm">
              This action is <strong>permanent</strong>. All your transactions, budgets, and savings data will be wiped immediately.
            </p>

            <div className="space-y-4">
              <div>
                <Label className="dark:text-gray-300">Enter your password to confirm</Label>
                <Input
                  type="password"
                  placeholder="Your Password"
                  value={deleteConfirmationPassword}
                  onChange={(e) => setDeleteConfirmationPassword(e.target.value)}
                  className="mt-1 dark:bg-gray-700 dark:text-white border-red-200 dark:border-red-900 focus:ring-red-500"
                />
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setShowDeleteModal(false)} className="flex-1 dark:bg-gray-700 dark:text-white dark:border-gray-600">
                  Cancel
                </Button>
                <Button onClick={handleDeleteAccount} disabled={loading} className="flex-1 bg-red-600 hover:bg-red-700 text-white">
                  {loading ? "Deleting..." : "Delete Permanently"}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ✅ Email Verification Modal */}
      {showEmailOtpModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] p-8 max-w-md w-full shadow-2xl border border-white/20 animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-start mb-6">
              <div className={`w-14 h-14 bg-gradient-to-br ${userMode === 'employee' ? 'from-blue-500 to-cyan-500' : 'from-[var(--accent)] to-blue-500'} rounded-2xl flex items-center justify-center shadow-lg`}>
                <ShieldCheck className="w-8 h-8 text-white" />
              </div>
              <button 
                onClick={() => {
                  setShowEmailOtpModal(false);
                  setEmail(originalEmail);
                }} 
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Verify New Email</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              We've sent a 6-digit verification code to <span className="font-semibold text-gray-900 dark:text-gray-200">{email}</span>. Please enter it below to confirm your new email.
            </p>

            <div className="flex justify-between gap-2 mb-8">
              {emailOtp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (emailOtpRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (!/^\d*$/.test(value)) return;
                    const newOtp = [...emailOtp];
                    newOtp[index] = value;
                    setEmailOtp(newOtp);
                    if (value && index < 5) emailOtpRefs.current[index + 1]?.focus();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Backspace" && !emailOtp[index] && index > 0) emailOtpRefs.current[index - 1]?.focus();
                  }}
                  className="w-12 h-14 text-center text-2xl font-bold bg-gray-50 dark:bg-gray-700 border-2 border-gray-100 dark:border-gray-600 rounded-xl focus:border-blue-500 dark:focus:border-blue-400 outline-none transition-all dark:text-white"
                />
              ))}
            </div>

            <Button
              onClick={handleVerifyEmailChange}
              disabled={loading || emailOtp.some(d => !d)}
              className={`w-full h-14 rounded-2xl text-lg font-bold shadow-xl transition-all active:scale-95 bg-gradient-to-r ${userMode === 'employee' ? 'from-blue-600 to-cyan-600' : 'from-[var(--accent)] to-blue-600'} text-white`}
            >
              {loading ? "Verifying..." : "Verify & Update Email"}
            </Button>

            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Didn't receive the code?{" "}
                <button
                  onClick={handleResendEmailOtp}
                  disabled={resendCooldown > 0}
                  className={`${resendCooldown > 0 ? "text-gray-400" : "text-blue-600 hover:underline font-semibold"} transition-colors`}
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend Code"}
                </button>
              </p>
            </div>
          </div>
        </div>
      )}

      <CustomModal
        isOpen={modalConfig.isOpen}
        onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
        onConfirm={modalConfig.onConfirm}
        title={modalConfig.title}
        message={modalConfig.message}
        type={modalConfig.type}
        confirmText={modalConfig.confirmText}
        showCancel={modalConfig.showCancel}
      />
    </div>
  );
}
