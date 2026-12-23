import { useEffect, useMemo, useState, useRef } from "react";
import { getEvents, addEventItem } from "../../api/services";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import {
  X,
  Plus,
  Download,
  Search,
  CreditCard,
  Wallet as WalletIcon,
  Smartphone,
  Trash2,
  Pencil,
  CalendarPlus,
  ArrowDownLeft,
  ArrowUpRight,
  Utensils,
  Car,
  ShoppingBag,
  Home,
  BookOpen,
  Gamepad2,
  Activity,
  MoreHorizontal,
  Zap,
  Paperclip,
  TrendingUp,
  Play,
  CheckCircle2,
  AlertCircle,
  Info,
  Sparkles,
  Receipt,
  SlidersHorizontal
} from "lucide-react";

// Category Icon Mapping
const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Utensils: <Utensils className="w-full h-full" />,
  Car: <Car className="w-full h-full" />,
  ShoppingBag: <ShoppingBag className="w-full h-full" />,
  Home: <Home className="w-full h-full" />,
  BookOpen: <BookOpen className="w-full h-full" />,
  Gamepad2: <Gamepad2 className="w-full h-full" />,
  Activity: <Activity className="w-full h-full" />,
  MoreHorizontal: <MoreHorizontal className="w-full h-full" />,
  Zap: <Zap className="w-full h-full" />,
  Paperclip: <Paperclip className="w-full h-full" />,
  TrendingUp: <TrendingUp className="w-full h-full" />,
  Play: <Play className="w-full h-full" />,
};

const RenderCategoryIcon = ({ iconName }: { iconName: string }) => {
  return CATEGORY_ICONS[iconName] || <MoreHorizontal className="w-full h-full" />;
};

import { CenteredToast } from "./CenteredToast";

import { categories, getCategoryIcon, getCategoryColor, getCategories } from "../data/mockData";

// ✅ Import backend services (Ensure deleteTransaction is exported from here)
import { scanReceipt, categorizeExpense } from "../../api/services";
import {
  useTransactions,
  useBudgets,
  useAddTransaction,
  useUpdateTransaction,
  useDeleteTransaction,
  queryKeys,
} from "../hooks/useAppQueries";
import { useQueryClient } from "@tanstack/react-query";
import { triggerBudgetCheckAfterExpense } from "../utils/budgetNotifier";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { CustomModal } from "./CustomModal";
import { getCurrencySymbol } from "../../utils/currency";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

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

  // Handle DD/MM/YY or DD-MM-YY (2-digit year)
  const parts2Digit = dateStr.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2})$/);
  if (parts2Digit) {
    const day = parseInt(parts2Digit[1], 10);
    const month = parseInt(parts2Digit[2], 10) - 1;
    let year = parseInt(parts2Digit[3], 10);
    year = year + 2000; // Assume 21st century (e.g. 26 -> 2026)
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

type BackendTransaction = {
  _id: string;
  userId: string;
  type: "expense" | "income";
  amount: number;
  category: string;
  note?: string;
  paymentMethod?: "cash" | "upi" | "card";
  date: string;
  createdAt?: string;
  updatedAt?: string;
};

interface TransactionsPageProps {
  userMode?: string;
  scannedTransactionData?: any;
  clearScannedTransactionData?: () => void;
  initialViewMode?: 'list'|'history';
}

export function TransactionsPage({ 
  userMode = 'student', 
  scannedTransactionData, 
  clearScannedTransactionData,
  initialViewMode = 'list'
}: TransactionsPageProps) {
  const activeCategories = getCategories(userMode);
  const isEmployee = userMode === 'employee';
  const gradient = isEmployee ? 'from-blue-500 to-cyan-500' : 'from-[var(--accent)] to-pink-500';
  const buttonGradient = isEmployee ? 'from-blue-600 to-cyan-600' : 'from-[var(--accent)] to-pink-600';
  const [currencySymbol, setCurrencySymbol] = useState("₹");
  const [viewMode, setViewMode] = useState<'list'|'history'>(initialViewMode);
  const [historyMonth, setHistoryMonth] = useState(new Date().getMonth());
  const [historyYear, setHistoryYear] = useState(new Date().getFullYear());
  const gradientHover = isEmployee ? 'hover:from-blue-700 hover:to-cyan-700' : 'hover:from-purple-700 hover:to-blue-700';
  const paymentSelected = isEmployee ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' : 'border-[var(--accent-border)] bg-purple-50 dark:bg-purple-900/30';
  const [showAddModal, setShowAddModal] = useState(false);
  const [eventModalTx, setEventModalTx] = useState<any | null>(null);
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [targetEventId, setTargetEventId] = useState<string>("");
  const [addedToEventIds, setAddedToEventIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("addedToEventTxIds") || "[]");
    } catch {
      return [];
    }
  });

  const openAddToEvent = async (tx: any) => {
    setEventModalTx(tx);
    try {
      const res = await getEvents();
      const list = res.data || [];
      setEventsList(list);
      if (list.length > 0) {
        setTargetEventId(String(list[0].id ?? list[0]._id));
      }
    } catch {
      toast.error("Failed to load events");
    }
  };

  const handleConfirmAddToEvent = async () => {
    if (!eventModalTx || !targetEventId) {
      toast.error("Please select an event");
      return;
    }
    try {
      const amt = Number(eventModalTx.amount || 0);
      await addEventItem(targetEventId, {
        title: eventModalTx.description || eventModalTx.category || "Transaction",
        category: eventModalTx.category || "General",
        estimatedCost: amt,
        estimated_cost: amt,
      });
      toast.success("Added to event!");
      const txId = String(eventModalTx._id ?? eventModalTx.id ?? "");
      if (txId) {
        const updated = [...addedToEventIds, txId];
        setAddedToEventIds(updated);
        localStorage.setItem("addedToEventTxIds", JSON.stringify(updated));
      }
      setEventModalTx(null);
    } catch {
      toast.error("Failed to add to event");
    }
  };
  const [editingTransaction, setEditingTransaction] = useState<BackendTransaction | null>(null);
  const [filterType, setFilterType] = useState<"all" | "expense" | "income">("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [timeFilter, setTimeFilter] = useState<"all" | "24h" | "3d" | "1w" | "1m">("all");
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  // Backend data
  const qc = useQueryClient();
  const { data: transactions = [], isLoading: txLoading } = useTransactions();
  const { data: budgetsData = [] } = useBudgets();
  const addTxMutation = useAddTransaction();
  const updateTxMutation = useUpdateTransaction();
  const deleteTxMutation = useDeleteTransaction();
  const loading = txLoading && transactions.length === 0;
  const [userData, setUserData] = useState<{ name: string, email: string, _id: string } | null>(null);
  const [globalBudget, setGlobalBudget] = useState(0);

  // Add transaction form state
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [description, setDescription] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "UPI" | "Card">("UPI");
  const [transactionType, setTransactionType] = useState<"expense" | "income">("expense");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  // AI Scanning State
  const [showScanModal, setShowScanModal] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [scanStep, setScanStep] = useState<'upload' | 'scanning' | 'complete'>('upload');
   const [scannedData, setScannedData] = useState<any>(null);
   const fileInputRef = useRef<HTMLInputElement>(null);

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

  const loadTransactions = async () => {
    await qc.invalidateQueries({ queryKey: queryKeys.transactions });
  };

  useEffect(() => {
    // Fetch User Data from localStorage
    const storedUser = localStorage.getItem("user");
    if (storedUser && storedUser !== "undefined") {
      try {
        setUserData(JSON.parse(storedUser));
      } catch (err) {
        console.error("Failed to parse user data", err);
      }
    }
  }, []);

  useEffect(() => {
    const global = budgetsData.find((b: any) => b.category === 'General' || b.category === 'Global' || b.category === 'Others');
    if (global) setGlobalBudget(Number(global.amount));
  }, [budgetsData]);

  // Pre-fill scanned receipt data and show add modal
  useEffect(() => {
    if (scannedTransactionData) {
      const { amount, merchant, category: scanCat, paymentMethod: scanPay, date: scanDate } = scannedTransactionData;
      
      setEditingTransaction(null);
      
      // Clean amount: strip all except digits and decimal point
      const cleanAmountStr = amount !== undefined && amount !== null 
        ? String(amount).replace(/[^0-9.]/g, '') 
        : '';
      setAmount(cleanAmountStr);
      
      // Match category or default to 'Food'
      const matchedCategory = activeCategories.some(c => c.name === scanCat) 
        ? scanCat 
        : (scanCat ? scanCat.charAt(0).toUpperCase() + scanCat.slice(1).toLowerCase() : "Food");
      
      setCategory(matchedCategory);
      
      // Match payment method
      const cleanPay = (scanPay || "").toLowerCase();
      if (cleanPay === "cash") {
        setPaymentMethod("Cash");
      } else if (cleanPay === "card" || cleanPay === "credit card" || cleanPay === "debit card") {
        setPaymentMethod("Card");
      } else {
        setPaymentMethod("UPI");
      }
      
      setTransactionType("expense");
      
      // Safe Year & Age Filter: If date is from a different year or more than 180 days ago,
      // default it to today's date, and add the original date as a note in the description so it immediately appears at the top!
      let finalDateStr = new Date().toISOString().split("T")[0];
      let originalDateNote = "";
      
      if (scanDate) {
        const safeDateString = formatDateToYYYYMMDD(scanDate);
        const parsedYear = new Date(safeDateString).getFullYear();
        const currentYear = new Date().getFullYear();
        const diffTime = Math.abs(new Date().getTime() - new Date(safeDateString).getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (parsedYear !== currentYear || diffDays > 180) {
          finalDateStr = new Date().toISOString().split("T")[0];
          originalDateNote = ` (Receipt Date: ${scanDate})`;
        } else {
          finalDateStr = safeDateString;
        }
      }
      
      setDate(finalDateStr);
      setDescription(merchant ? `Scanned: ${merchant}${originalDateNote}` : `Scanned Receipt${originalDateNote}`);
      
      setShowAddModal(true);
      
      // Clear the scanned data so it doesn't trigger again
      if (clearScannedTransactionData) {
        clearScannedTransactionData();
      }
    }
  }, [scannedTransactionData, activeCategories, clearScannedTransactionData]);

  // ✅ New Delete Handler
  const handleDeleteTransaction = async (id: string) => {
    setModalConfig({
      isOpen: true,
      type: 'danger',
      title: 'Are you sure?',
      message: 'This action will permanently delete this transaction from your history. This cannot be undone.',
      confirmText: 'Delete',
      showCancel: true,
      onConfirm: async () => {
        try {
          setModalConfig(prev => ({ ...prev, isOpen: false }));
          await deleteTxMutation.mutateAsync(id);

          // ✅ Sleek Success Notification
          toast.custom((t) => (
            <CenteredToast 
              title="Transaction Deleted ✅"
              description="Your transaction has been removed from your history."
              icon={<Trash2 className="w-8 h-8" />}
              type="success"
              onClose={() => toast.dismiss(t)}
            />
          ), { duration: 2500 });
        } catch (err: any) {
          console.log(err);
          toast.error(err?.response?.data?.message || "Failed to delete transaction ❌");
          // Revert if failed
          loadTransactions();
        }
      }
    });
  };

  // Edit handler — pre-fills form and opens modal
  const handleEditTransaction = (t: BackendTransaction) => {
    setEditingTransaction(t);
    setAmount(String(t.amount));
    setCategory(t.category);
    setDescription(t.note || "");
    setTransactionType(t.type);
    setPaymentMethod(
      t.paymentMethod === "cash" ? "Cash" : t.paymentMethod === "upi" ? "UPI" : "Card"
    );
    setDate(t.date ? new Date(t.date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]);
    setShowAddModal(true);
  };

  // Convert backend paymentMethod -> UI label
  const paymentLabel = (m?: "cash" | "upi" | "card") => {
    if (!m) return "UPI";
    if (m === "cash") return "Cash";
    if (m === "upi") return "UPI";
    return "Card";
  };

  // 🏷️ Smart Categorization Logic (NLP)
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (description.length > 5 && !editingTransaction) {
        try {
          setIsCategorizing(true);
          const res = await categorizeExpense(description, userMode);
          if (res.data.success) {
            const rawCat = res.data.category;
            console.log("AI Auto-categorization returned:", rawCat);
            
            if (rawCat) {
              // 1. Normalize the returned category string (remove spaces, trailing periods, convert to lowercase)
              const cleanRaw = rawCat.replace(/[.*+?^${}()|[\]\\]/g, "").trim().toLowerCase();
              
              // 2. Map common categories returned by LLM to our activeCategories
              let matchedCat = null;
              
              // Simple dictionary for common variations
              const categoryMap: { [key: string]: string } = {
                "health": "Healthcare",
                "healthcare": "Healthcare",
                "others": "Other",
                "other": "Other",
                "commute": "Commute",
                "transport": "Transport",
                "travel": "Transport",
                "rent / emi": "Rent / EMI",
                "rent": "Rent",
                "education": "Education",
                "bills": "Utilities", 
                "utilities": "Utilities",
                "office supplies": "Office Supplies",
                "investments": "Investments",
                "investment": "Investments",
                "subscriptions": "Subscriptions",
                "subscription": "Subscriptions",
                "food": "Food",
                "shopping": "Shopping",
                "entertainment": "Entertainment"
              };
              
              const mappedName = categoryMap[cleanRaw];
              if (mappedName && activeCategories.some(c => c.name === mappedName)) {
                matchedCat = mappedName;
              } else {
                // Try fuzzy/case-insensitive exact match
                const found = activeCategories.find(c => c.name.toLowerCase() === cleanRaw);
                if (found) {
                  matchedCat = found.name;
                }
              }
              
              if (matchedCat) {
                setCategory(matchedCat);
              } else {
                // Fallback to "Other" or "Food" if no match
                const fallback = activeCategories.some(c => c.name === "Other") ? "Other" : "Food";
                setCategory(fallback);
              }
            }
          }
        } catch (err) {
          console.error("Auto-categorization failed", err);
        } finally {
          setIsCategorizing(false);
        }
      }
    }, 1500); // 1.5s debounce

    return () => clearTimeout(timer);
  }, [description, userMode, editingTransaction, activeCategories]);

  // 📷 AI Receipt Scanner Logic
  const handleScanReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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

  const handleUseScannedData = async () => {
    if (!scannedData) return;
    
    try {
      const { amount, merchant, category, paymentMethod, date } = scannedData;
      
      // Parse date safely to avoid crashes
      const safeDateString = formatDateToYYYYMMDD(date);
      
      // Safe Year & Age Filter: If date is from a different year or more than 180 days ago,
      // default it to today's date, and add the original date as a note in the description so it immediately appears at the top!
      let finalDateStr = safeDateString;
      let originalDateNote = "";
      
      if (safeDateString) {
        const parsedYear = new Date(safeDateString).getFullYear();
        const currentYear = new Date().getFullYear();
        const diffTime = Math.abs(new Date().getTime() - new Date(safeDateString).getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (parsedYear !== currentYear || diffDays > 180) {
          finalDateStr = new Date().toISOString().split("T")[0];
          originalDateNote = ` (Receipt Date: ${date || safeDateString})`;
        }
      }
      
      const parsedDate = new Date(finalDateStr);
      
      const cleanPaymentMethod = (paymentMethod || "").toLowerCase();
      const payload = {
        type: "expense",
        amount: Math.max(0, Number(amount) || 0),
        category: category || "Food",
        note: merchant ? `Scanned: ${merchant}${originalDateNote}` : `Scanned Receipt${originalDateNote}`,
        paymentMethod: cleanPaymentMethod === "upi" ? "upi" : cleanPaymentMethod === "card" ? "card" : "cash",
        date: parsedDate.toISOString(),
      };

      await addTxMutation.mutateAsync(payload);
      toast.success("Transaction saved successfully! ✅");
      
      setShowScanModal(false);
      setScanStep('upload');
      setScannedData(null);
      
      // Immediately refresh the transactions list
      await loadTransactions();

      // Clear filters so the new transaction is guaranteed to be visible
      setFilterType("all");
      setSelectedCategory("all");
      setSearchQuery("");
      setTimeFilter("all");
      
      // Trigger budget checks and notifications
      triggerBudgetCheckAfterExpense();
    } catch (err) {
      console.error("Failed to save transaction:", err);
      toast.error("Failed to save scanned transaction ❌");
    }
  };

  const historyData = useMemo(() => {
    let income = 0;
    let expense = 0;
    const catMap: { [key: string]: number } = {};
    const modeMap: { [key: string]: number } = {};

    transactions.forEach((t) => {
      const tDate = new Date(t.date);
      if (tDate.getMonth() === historyMonth && tDate.getFullYear() === historyYear) {
        const amount = Number(t.amount) || 0;
        if (t.type === 'income') {
          income += amount;
        } else {
          expense += amount;
          // Ignore internal savings transfers for category breakdown
          const isSavingsTransfer = t.category === 'Savings Sweep' || t.category === 'Savings Refund' || t.category === 'Manual Savings';
          if (!isSavingsTransfer) {
            catMap[t.category] = (catMap[t.category] || 0) + amount;
          }
          
          const pm = t.paymentMethod || 'cash';
          modeMap[pm] = (modeMap[pm] || 0) + amount;
        }
      }
    });

    const categoryData = Object.keys(catMap)
      .filter(k => catMap[k] > 0)
      .map(k => ({ name: k, value: catMap[k] }))
      .sort((a, b) => b.value - a.value);

    const modeData = Object.keys(modeMap)
      .filter(k => modeMap[k] > 0)
      .map(k => ({ name: k.charAt(0).toUpperCase() + k.slice(1), value: modeMap[k] }))
      .sort((a, b) => b.value - a.value);

    return { income, expense, categoryData, modeData };
  }, [transactions, historyMonth, historyYear]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const matchesType = filterType === "all" || t.type === filterType;
      const matchesCategory = selectedCategory === "all" || t.category === selectedCategory;
      const matchesSearch =
        (t.note || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesType || !matchesCategory || !matchesSearch) return false;

      if (timeFilter !== "all") {
        const txTime = new Date(t.date).getTime();
        const now = new Date().getTime();
        let limit = 0;
        if (timeFilter === "24h") limit = 24 * 60 * 60 * 1000;
        else if (timeFilter === "3d") limit = 3 * 24 * 60 * 60 * 1000;
        else if (timeFilter === "1w") limit = 7 * 24 * 60 * 60 * 1000;
        else if (timeFilter === "1m") limit = 30 * 24 * 60 * 60 * 1000;
        
        return (now - txTime) <= limit;
      }

      return true;
    });
  }, [transactions, filterType, selectedCategory, searchQuery, timeFilter]);

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const pm =
        paymentMethod === "Cash" ? "cash" : paymentMethod === "UPI" ? "upi" : "card";

      // Clean amount: keep only digits and decimal point, convert to float
      const cleanAmount = Number(String(amount).replace(/[^0-9.]/g, ""));
      if (isNaN(cleanAmount) || cleanAmount <= 0) {
        toast.error("Please enter a valid positive amount. ❌");
        return;
      }

      // Check valid date
      const parsedDate = new Date(date);
      if (isNaN(parsedDate.getTime())) {
        toast.error("Please enter a valid date. ❌");
        return;
      }

      const payload = {
        type: transactionType,
        amount: cleanAmount,
        category,
        note: description,
        paymentMethod: pm,
        date: parsedDate.toISOString(),
      };

      if (editingTransaction) {
        // UPDATE existing transaction
        await updateTxMutation.mutateAsync({ id: editingTransaction._id, data: payload });

      } else {
        // ADD new transaction
        await addTxMutation.mutateAsync(payload);

      }

      if (transactionType === "expense") {
        triggerBudgetCheckAfterExpense();
      }

      setShowAddModal(false);
      await loadTransactions();

      // Clear filters so the new transaction is guaranteed to be visible
      setFilterType("all");
      setSelectedCategory("all");
      setSearchQuery("");
      setTimeFilter("all");
      
      // ✅ Sleek Success Notification
      toast.custom((t) => (
        <CenteredToast 
          title={editingTransaction ? 'Update Success ✅' : 'Transaction Added ✅'}
          description={editingTransaction ? 'Your transaction was successfully updated.' : 'Your transaction was successfully added to your history.'}
          icon={<CheckCircle2 className="w-8 h-8" />}
          type="success"
          onClose={() => toast.dismiss(t)}
        />
      ), { duration: 2500 });

      setAmount("");
      setDescription("");
      setCategory("Food");
      setPaymentMethod("UPI");
      setTransactionType("expense");
      setDate(new Date().toISOString().split("T")[0]);
      setEditingTransaction(null);
    } catch (err: any) {
      console.log(err);
      toast.error(err?.response?.data?.message || "Failed to save transaction ❌");
    }
  };

  // PDF Export
  const handleExportPDF = async () => {
    try {
      const doc = new jsPDF();
      const now = new Date();
      const primaryColor = isEmployee ? [30, 58, 138] : [102, 51, 153]; // Rich Blue for Employee, Deep Purple for Student
      const accentColor = isEmployee ? [8, 145, 178] : [128, 90, 213]; // Cyan for Employee, Light Purple for Student

      // --- Font Setup & Currency Fallback ---
      const currency = getCurrencySymbol();
      const safeCurrency = currency === "₹" ? "Rs." : currency; // jsPDF default fonts don't support the ₹ symbol
      
      doc.setFont("helvetica");

      // --- Header Branding ---
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(0, 0, 210, 40, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(24);
      doc.setFont("helvetica", "bold");
      doc.text(isEmployee ? "CampusSpend Pro" : "CampusSpend", 14, 25);

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(isEmployee ? "Professional Financial Management" : "Student Expense Management", 14, 32);

      doc.setFontSize(14);
      doc.text("FINANCIAL STATEMENT", 200, 25, { align: "right" });
      doc.setFontSize(10);
      doc.text(`${now.toLocaleDateString("en-IN")} | ${now.toLocaleTimeString("en-IN")}`, 200, 32, { align: "right" });

      // --- Summary Section ---
      const totalIncome = filteredTransactions.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
      const totalExpense = filteredTransactions.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);

      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFontSize(16);
      doc.text("Executive Summary", 14, 55);

      // Summary boxes
      const boxWidth = 58;
      const spacing = 4;

      // Box 1: Total Budget
      doc.setFillColor(240, 255, 240);
      doc.rect(14, 60, boxWidth, 25, 'F');
      doc.setTextColor(0, 100, 0);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text("TOTAL BUDGET", 18, 68);
      doc.setFontSize(12);
      doc.text(`${safeCurrency} ${globalBudget.toLocaleString()}`, 18, 78);

      // Box 2: Expense
      doc.setFillColor(255, 240, 240);
      doc.rect(14 + (boxWidth + spacing), 60, boxWidth, 25, 'F');
      doc.setTextColor(150, 0, 0);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text("TOTAL EXPENSES", 14 + (boxWidth + spacing) + 4, 68);
      doc.setFontSize(12);
      doc.text(`${safeCurrency} ${totalExpense.toLocaleString()}`, 14 + (boxWidth + spacing) + 4, 78);

      // Box 3: Budget Remaining
      const remaining = globalBudget - totalExpense;
      const budgetBoxColor = globalBudget > 0 ? (remaining >= 0 ? [235, 248, 255] : [255, 241, 242]) : [248, 250, 252];
      const budgetTextColor = remaining < 0 ? [153, 27, 27] : (isEmployee ? [30, 58, 138] : [102, 51, 153]);

      doc.setFillColor(budgetBoxColor[0], budgetBoxColor[1], budgetBoxColor[2]);
      doc.rect(14 + 2 * (boxWidth + spacing), 60, boxWidth, 25, 'F');
      doc.setTextColor(budgetTextColor[0], budgetTextColor[1], budgetTextColor[2]);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text("BUDGET LEFT", 14 + 2 * (boxWidth + spacing) + 4, 68);
      doc.setFontSize(12);
      doc.text(`${safeCurrency} ${globalBudget > 0 ? remaining.toLocaleString() : 'N/A'}`, 14 + 2 * (boxWidth + spacing) + 4, 78);

      // --- User & Filter Details ---
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("ACCOUNT HOLDER DETAILS", 14, 100);

      doc.setTextColor(80, 80, 80);
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.text(`Name: ${userData?.name || 'N/A'}`, 14, 107);
      doc.text(`Email: ${userData?.email || 'N/A'}`, 14, 113);
      doc.text(`User ID: ${userData?._id || 'N/A'}`, 14, 119);
      doc.text(`Account Type: ${isEmployee ? "Pro Professional" : "Standard Student"}`, 14, 125);

      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFont("helvetica", "bold");
      doc.text("REPORT SCOPE", 110, 100);
      doc.setTextColor(80, 80, 80);
      doc.setFont("helvetica", "normal");
      doc.text(`Type: ${filterType === "all" ? "All Transactions" : filterType === "expense" ? "Expenses Only" : "Income Only"}`, 110, 107);
      doc.text(`Category: ${selectedCategory === "all" ? "All Categories" : selectedCategory}`, 110, 113);
      doc.text(`Period: Up to ${now.toLocaleDateString("en-IN")}`, 110, 119);
      doc.text(`Status: Certified Final`, 110, 125);

      // --- Table Section ---
      const tableData = filteredTransactions.map((t) => [
        new Date(t.date).toLocaleDateString("en-IN"),
        t.type.charAt(0).toUpperCase() + t.type.slice(1),
        t.category,
        t.note || "-",
        (t.paymentMethod || "cash").toUpperCase(),
        `${safeCurrency} ${Number(t.amount).toLocaleString()}`,
      ]);

      autoTable(doc, {
        startY: 135,
        head: [["Date", "Type", "Category", "Note", "Payment", "Amount"]],
        body: tableData,
        theme: "striped",
        headStyles: {
          fillColor: primaryColor as [number, number, number],
          textColor: 255,
          fontStyle: "bold",
          fontSize: 10,
          halign: "center"
        },
        columnStyles: {
          0: { halign: "center" },
          1: { halign: "center" },
          2: { halign: "center" },
          3: { halign: "left" },
          4: { halign: "center" },
          5: { halign: "right", fontStyle: "bold" }
        },
        alternateRowStyles: { fillColor: [252, 251, 255] },
        styles: {
          fontSize: 9,
          cellPadding: 5,
          overflow: 'linebreak',
          textColor: [40, 40, 40]
        },
        margin: { left: 14, right: 14 },
      });

      // --- Verification Stamp ---
      const lastTable = (doc as any).lastAutoTable;
      const finalY = lastTable ? lastTable.finalY : 200;
      const stampY = Math.min(finalY + 20, 260);

      doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setLineWidth(0.5);
      doc.rect(14, stampY, 80, 15);

      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.text(`DIGITALLY VERIFIED ${isEmployee ? 'PRO' : 'STANDARD'} STATEMENT`, 18, stampY + 6);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7);
      doc.text(`This statement is generated digitally by ${isEmployee ? 'CampusSpend Pro' : 'CampusSpend'}`, 18, stampY + 10);
      doc.text("and does not require a physical signature.", 18, stampY + 13);

      // --- Footer ---
      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.setLineWidth(0.2);
        doc.line(14, 282, 196, 282);

        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(
          `${isEmployee ? "CampusSpend Pro" : "CampusSpend"} Finance Report | Page ${i} of ${pageCount} | Generated for ${userData?.name || 'User'}`,
          105,
          288,
          { align: "center" }
        );
      }

      const pdfName = `CampusSpend_Report_${now.toISOString().split("T")[0]}.pdf`;
      
      if (Capacitor.isNativePlatform()) {
        // --- Mobile Native Logic ---
        toast.info("Preparing your report... 📄", {
          description: "Generating professional financial statement",
          duration: 2000
        });
        
        try {
          const pdfBase64 = doc.output('datauristring').split(',')[1];
          
          const savedFile = await Filesystem.writeFile({
            path: pdfName,
            data: pdfBase64,
            directory: Directory.Cache,
          });

          await Share.share({
            title: 'CampusSpend Report',
            text: 'Financial Statement',
            url: savedFile.uri,
            dialogTitle: 'Save or Share Report',
          });

          toast.custom((t) => (
            <CenteredToast 
              title="PDF Generated"
              description="Your report is ready and the share menu has opened."
              icon={<CheckCircle2 className="w-8 h-8" />}
              type="success"
              onClose={() => toast.dismiss(t)}
            />
          ), { duration: 2500 });
        } catch (shareError: any) {
          // If share is canceled, don't show a big error, just a sleek info/warning
          if (shareError.message?.includes('canceled') || shareError.message?.includes('cancelled')) {
             toast.custom((t) => (
               <CenteredToast 
                 title="Share Canceled ✅"
                 description="PDF was generated but was canceled."
                 icon={<AlertCircle className="w-8 h-8" />}
                 type="info"
                 onClose={() => toast.dismiss(t)}
               />
             ), { duration: 2500 });
          } else {
            throw shareError;
          }
        }
      } else {
        // --- Web Browser Logic ---
        doc.save(pdfName);
        toast.custom((t) => (
          <CenteredToast 
            title="PDF Downloaded"
            description="Your report has been saved to your downloads."
            icon={<CheckCircle2 className="w-8 h-8" />}
            type="success"
            onClose={() => toast.dismiss(t)}
          />
        ), { duration: 2500 });
      }
    } catch (error: any) {
      console.error("PDF Generation Error:", error);
      toast.custom((t) => (
        <CenteredToast 
          title="Failed to generate PDF"
          description={error.message || "Unknown error occurred"}
          icon={<X className="w-8 h-8" />}
          type="error"
          onClose={() => toast.dismiss(t)}
        />
      ), { duration: 2500 });
    }
  };

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  return (
    <>
      <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 w-full sm:w-auto">
          {/* View Mode Toggle */}
          <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-full mr-2 shrink-0">
            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${viewMode === 'list' ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
            >
              List
            </button>
            <button
              onClick={() => setViewMode('history')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${viewMode === 'history' ? 'bg-white dark:bg-gray-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
            >
              History
            </button>
          </div>

          {viewMode === 'list' && (
            <>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setFilterType("all")}
                className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-200 shadow-sm border ${
                  filterType === "all"
                    ? `bg-gradient-to-r ${gradient} text-white border-transparent`
                    : "bg-white/80 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                }`}
              >
                All
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setFilterType("expense")}
                className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-200 shadow-sm border ${
                  filterType === "expense"
                    ? "bg-red-500 text-white border-transparent shadow-red-500/20"
                    : "bg-red-500/5 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 hover:bg-red-500/10"
                }`}
              >
                Expenses
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setFilterType("income")}
                className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-200 shadow-sm border ${
                  filterType === "income"
                    ? "bg-green-500 text-white border-transparent shadow-green-500/20"
                    : "bg-green-500/5 dark:bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20 hover:bg-green-500/10"
                }`}
              >
                Income
              </motion.button>
            </>
          )}

          {viewMode === 'history' && (
            <div className="flex items-center gap-2">
              <select
                value={historyMonth}
                onChange={(e) => setHistoryMonth(Number(e.target.value))}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {monthNames.map((m, idx) => <option key={m} value={idx}>{m}</option>)}
              </select>
              <select
                value={historyYear}
                onChange={(e) => setHistoryYear(Number(e.target.value))}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {[...Array(5)].map((_, i) => {
                  const y = new Date().getFullYear() - 2 + i;
                  return <option key={y} value={y}>{y}</option>;
                })}
              </select>
            </div>
          )}
        </div>

        {viewMode === 'list' && (
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <Button 
              variant="outline" 
              onClick={handleExportPDF}
              className="w-full sm:w-auto justify-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            
            {/* AI Scan Button */}
            <div className="relative w-full sm:w-auto">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                className="hidden"
                onChange={handleScanReceipt}
                disabled={scanning}
              />
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:w-auto justify-center border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-400"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Scan Receipt
              </Button>
            </div>

            <Button
              onClick={() => setShowAddModal(true)}
              className={`col-span-2 sm:col-auto w-full sm:w-auto justify-center bg-gradient-to-r ${gradient} hover:opacity-90`}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Transaction
            </Button>
          </div>
        )}
      </div>

      {viewMode === 'history' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 shadow-lg">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Spend Mode</h3>
            <ResponsiveContainer width="100%" height={300}>
              {historyData.modeData.length > 0 ? (
                <PieChart>
                  <Pie
                    data={historyData.modeData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {historyData.modeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'][index % 5]} />
                    ))}
                  </Pie>
                  <RechartsTooltip itemStyle={{ color: '#fff' }} contentStyle={{ backgroundColor: '#1F2937', borderColor: '#374151' }} />
                </PieChart>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400">No data for this month</div>
              )}
            </ResponsiveContainer>
          </Card>

          <Card className="p-6 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 shadow-lg">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Category Breakdown</h3>
            <ResponsiveContainer width="100%" height={300}>
              {historyData.categoryData.length > 0 ? (
                <BarChart data={historyData.categoryData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="name" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <RechartsTooltip itemStyle={{ color: '#fff' }} contentStyle={{ backgroundColor: '#1F2937', borderColor: '#374151' }} cursor={{ fill: 'transparent' }} />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} name="Spent">
                      {historyData.categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6', '#f97316'][index % 8]} />
                      ))}
                    </Bar>
                </BarChart>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400">No data for this month</div>
              )}
            </ResponsiveContainer>
          </Card>
        </div>
      ) : (
        <>
        {/* Search and Filters */}
        <Card className="p-4 sm:p-6 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 shadow-lg space-y-4">
          <div className="flex gap-2 items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                placeholder="Search by note or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-12 bg-gray-50/50 dark:bg-gray-900/50 border-gray-200 dark:border-gray-700 rounded-xl focus-visible:ring-offset-0 focus-visible:ring-1 focus-visible:ring-indigo-500"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setIsFilterExpanded(!isFilterExpanded)}
              className={`relative h-12 w-12 p-0 flex items-center justify-center rounded-xl border-gray-200 dark:border-gray-700 shrink-0 transition-all ${
                isFilterExpanded 
                  ? isEmployee ? 'border-blue-500 bg-blue-50/50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400' : 'border-[var(--accent-border)] bg-purple-50/50 text-[var(--accent)] dark:bg-purple-950/30 dark:text-[var(--accent)]'
                  : 'bg-white/80 dark:bg-gray-900/80 hover:bg-gray-50 dark:hover:bg-gray-900 text-gray-600 dark:text-gray-400'
              }`}
            >
              <SlidersHorizontal className="w-5 h-5" />
              {(timeFilter !== "all" || selectedCategory !== "all") && (
                <span className={`absolute top-2 right-2 w-2 h-2 rounded-full animate-pulse ${isEmployee ? 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]' : 'bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.8)]'}`} />
              )}
            </Button>
          </div>

          {/* Collapsible Advanced Filters Drawer */}
          <AnimatePresence>
            {isFilterExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                className="overflow-hidden space-y-4 pt-2 border-t border-gray-100 dark:border-gray-700"
              >
                {/* Time Period Filter */}
                <div>
                  <Label className="text-xs uppercase font-bold tracking-wider text-gray-500 dark:text-gray-400">Time Period</Label>
                  <div className="flex gap-2 overflow-x-auto scrollbar-none pb-2 mt-2 -mx-4 px-4 sm:mx-0 sm:px-0">
                    {[
                      { value: "all", label: "All Time" },
                      { value: "24h", label: "Last 24 Hours" },
                      { value: "3d", label: "Last 3 Days" },
                      { value: "1w", label: "Last 1 Week" },
                      { value: "1m", label: "Last 1 Month" }
                    ].map((p) => {
                      const isActive = timeFilter === p.value;
                      return (
                        <motion.button
                          key={p.value}
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setTimeFilter(p.value as any)}
                          className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all duration-200 ${
                            isActive
                              ? isEmployee ? 'bg-blue-600 text-white border-transparent shadow-sm' : 'bg-[var(--accent)] text-white border-transparent shadow-sm'
                              : 'bg-gray-50/50 dark:bg-gray-900/50 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                          }`}
                        >
                          {p.label}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Category Filter */}
                <div>
                  <Label className="text-xs uppercase font-bold tracking-wider text-gray-500 dark:text-gray-400 mb-2 block">Category</Label>
                  <div className="flex gap-2 overflow-x-auto scrollbar-none pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSelectedCategory("all")}
                      className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all duration-200 ${
                        selectedCategory === "all"
                          ? isEmployee ? 'bg-blue-600 text-white border-transparent shadow-sm' : 'bg-[var(--accent)] text-white border-transparent shadow-sm'
                          : 'bg-gray-50/50 dark:bg-gray-900/50 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      All Categories
                    </motion.button>
                    {activeCategories.map((cat) => {
                      const isActive = selectedCategory === cat.name;
                      return (
                        <motion.button
                          key={cat.name}
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSelectedCategory(cat.name)}
                          className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all duration-200 flex items-center gap-1.5 ${
                            isActive
                              ? isEmployee ? 'bg-blue-600 text-white border-transparent shadow-sm' : 'bg-[var(--accent)] text-white border-transparent shadow-sm'
                              : 'bg-gray-50/50 dark:bg-gray-900/50 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                          }`}
                        >
                          <div className="w-3.5 h-3.5 text-current">
                            <RenderCategoryIcon iconName={cat.icon} />
                          </div>
                          {cat.name}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>

        {/* Transactions List */}
        <Card className="p-6 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 shadow-lg">
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600 dark:text-gray-400">Loading transactions...</p>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-12 px-4 bg-gray-50/30 dark:bg-gray-900/10 rounded-2xl border border-dashed border-gray-200 dark:border-gray-800 max-w-md mx-auto"
            >
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 bg-gradient-to-br ${isEmployee ? 'from-blue-500/10 to-cyan-500/10 text-blue-500' : 'from-[var(--accent)]/10 to-blue-500/10 text-[var(--accent)]'}`}>
                <Search className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">No transactions found</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 max-w-xs mx-auto">
                We couldn't find any transactions matching your active filter criteria. Try adjusting your query or resets.
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {(searchQuery || selectedCategory !== "all" || timeFilter !== "all" || filterType !== "all") && (
                  <Button
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("all");
                      setTimeFilter("all");
                      setFilterType("all");
                    }}
                    className={`bg-gradient-to-r ${gradient} ${gradientHover} font-semibold text-white px-5 rounded-xl shadow-md`}
                  >
                    Reset All Filters
                  </Button>
                )}
              </div>
            </motion.div>
          ) : (
            filteredTransactions.map((transaction) => (
              <div
                key={transaction._id}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors border border-gray-100 dark:border-gray-700 gap-4"
              >
                <div className="flex items-center gap-4 flex-1 min-w-0 w-full">
                  <div
                    className={`w-12 h-12 ${getCategoryColor(
                      transaction.category
                    )} rounded-xl flex items-center justify-center p-2.5 shrink-0 text-white`}
                  >
                    <RenderCategoryIcon iconName={getCategoryIcon(transaction.category)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {transaction.note || "No description"}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mt-1">
                      <span className="font-medium text-gray-800 dark:text-gray-200">{transaction.category}</span>
                      <span className="text-gray-300 dark:text-gray-600">•</span>
                      <span>
                        {new Date(transaction.date).toLocaleDateString("en-IN", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-tight">
                        {paymentLabel(transaction.paymentMethod)}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* ✅ Updated Right Side: Amount + Delete Button */}
                <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-0 border-gray-100 dark:border-gray-700">
                  <div className="flex flex-col items-start sm:items-end gap-1">
                    <div
                      className={`text-lg font-bold ${transaction.type === "expense" ? "text-red-600" : "text-green-600"
                        }`}
                    >
                      {transaction.type === "expense" ? "-" : "+"}{getCurrencySymbol()}
                      {transaction.amount.toLocaleString()}
                    </div>
                    <Badge
                      variant="secondary"
                      className={`text-[10px] uppercase font-bold
                        ${transaction.type === "expense"
                          ? "bg-red-100 text-red-700"
                          : "bg-green-100 text-green-700"
                        }`}
                    >
                      {transaction.type}
                    </Badge>
                  </div>

                  {/* Edit & Delete Buttons */}
                  <div className="flex items-center gap-2">
                    {!(transaction.description || "").startsWith("Event Payment:") &&
                      !(transaction.description || "").startsWith("Event (") &&
                      !addedToEventIds.includes(String(transaction._id ?? transaction.id ?? "")) && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Add to Event"
                          className="text-gray-400 hover:text-[var(--accent)] hover:bg-gray-100 dark:hover:bg-gray-700"
                          onClick={() => openAddToEvent(transaction)}
                        >
                          <CalendarPlus className="w-4 h-4" />
                        </Button>
                      )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                      onClick={() => handleEditTransaction(transaction)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                      onClick={() => handleDeleteTransaction(transaction._id)}
                    >
                      <Trash2 className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Add Transaction Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden bg-white dark:bg-gray-800">
            <div className="shrink-0 bg-white dark:bg-gray-800 p-6 border-b border-gray-200 dark:border-gray-700 z-10">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {editingTransaction ? "Edit Transaction" : "Add Transaction"}
                </h3>
                <Button variant="ghost" size="sm" onClick={() => { setShowAddModal(false); setEditingTransaction(null); }}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <form onSubmit={handleAddTransaction} className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Transaction Type Toggle */}
              <div>
                <Label className="mb-3 block">Transaction Type</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTransactionType("expense")}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${transactionType === "expense"
                      ? "border-red-500 bg-red-500/10"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                      }`}
                  >
                    <ArrowDownLeft className={`w-6 h-6 ${transactionType === "expense" ? "text-red-500" : "text-gray-400"}`} />
                    <div className={`font-semibold text-sm ${transactionType === "expense" ? "text-red-500" : "text-gray-500"}`}>Expense</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransactionType("income")}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${transactionType === "income"
                      ? "border-green-500 bg-green-500/10"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                      }`}
                  >
                    <ArrowUpRight className={`w-6 h-6 ${transactionType === "income" ? "text-green-500" : "text-gray-400"}`} />
                    <div className={`font-semibold text-sm ${transactionType === "income" ? "text-green-500" : "text-gray-500"}`}>Income</div>
                  </button>
                </div>
              </div>

              {/* Amount */}
              <div>
                <Label htmlFor="amount">Amount ({getCurrencySymbol()})</Label>
                <Input
                  id="amount"
                  type="number"
                  step="any"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="text-2xl h-14 mt-2"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <div className="flex justify-between items-center">
                  <Label htmlFor="description">Description</Label>
                  {isCategorizing && (
                    <span className={`flex items-center gap-1.5 text-xs font-semibold ${isEmployee ? 'text-blue-600 dark:text-blue-400' : 'text-[var(--accent)] dark:text-[var(--accent)]'} animate-pulse`}>
                      <Sparkles className="w-3.5 h-3.5 animate-spin-slow" />
                      AI Categorizing...
                    </span>
                  )}
                </div>
                <Input
                  id="description"
                  type="text"
                  placeholder="e.g., Lunch at canteen"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-2"
                  required
                />
              </div>

              {/* Category Selection */}
              <div>
                <Label className="mb-3 block">Category</Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {activeCategories.map((cat) => (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => setCategory(cat.name)}
                      className={`p-3 sm:p-4 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${category === cat.name
                        ? paymentSelected
                        : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500"
                        }`}
                    >
                      <div className="w-8 h-8 sm:w-10 sm:h-10">
                        <RenderCategoryIcon iconName={cat.icon} />
                      </div>
                      <div className="text-xs font-medium">{cat.name}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <Label className="mb-3 block">Payment Method</Label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("Cash")}
                    className={`p-4 rounded-xl border-2 transition-all ${paymentMethod === "Cash"
                      ? paymentSelected
                      : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500"
                      }`}
                  >
                    <WalletIcon className="w-6 h-6 mx-auto mb-2" />
                    <div className="text-sm font-semibold">Cash</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("UPI")}
                    className={`p-4 rounded-xl border-2 transition-all ${paymentMethod === "UPI"
                      ? paymentSelected
                      : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500"
                      }`}
                  >
                    <Smartphone className="w-6 h-6 mx-auto mb-2" />
                    <div className="text-sm font-semibold">UPI</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("Card")}
                    className={`p-4 rounded-xl border-2 transition-all ${paymentMethod === "Card"
                      ? paymentSelected
                      : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500"
                      }`}
                  >
                    <CreditCard className="w-6 h-6 mx-auto mb-2" />
                    <div className="text-sm font-semibold">Card</div>
                  </button>
                </div>
              </div>

              {/* Date */}
              <div>
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-2"
                  required
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 pt-4">
              <div className="sticky bottom-0 -mx-6 -mb-6 p-4 pb-6 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex gap-3">
                <Button
                  type="submit"
                  className={`flex-1 h-12 ${transactionType === "expense"
                    ? "bg-red-500 hover:bg-red-600"
                    : "bg-green-500 hover:bg-green-600"
                    }`}
                >
                  Save {editingTransaction ? "Changes" : (transactionType === "expense" ? "Expense" : "Income")}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setShowAddModal(false); setEditingTransaction(null); }}
                  className="h-12"
                >
                  Cancel
                </Button>
              </div>
              </div>
            </form>
          </Card>
        </div>
      )}
      </>
      )}
    </div>

      {eventModalTx && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <Card className="w-full max-w-sm bg-white dark:bg-gray-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900 dark:text-white">Add to Event</h3>
              <Button variant="ghost" size="sm" onClick={() => setEventModalTx(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {eventModalTx.description || eventModalTx.category} • {getCurrencySymbol()}{Number(eventModalTx.amount || 0).toLocaleString()}
            </p>
            {eventsList.length === 0 ? (
              <p className="text-xs text-amber-500">No events found. Create an event in the Events tab first.</p>
            ) : (
              <select
                value={targetEventId}
                onChange={(e) => setTargetEventId(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm text-gray-900 dark:text-white"
              >
                {eventsList.map((ev: any) => (
                  <option key={ev.id ?? ev._id} value={String(ev.id ?? ev._id)}>
                    {ev.name}
                  </option>
                ))}
              </select>
            )}
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setEventModalTx(null)}>
                Cancel
              </Button>
              <Button
                className="flex-1 bg-[var(--accent)] text-white hover:opacity-90"
                disabled={eventsList.length === 0}
                onClick={handleConfirmAddToEvent}
              >
                Add to Event
              </Button>
            </div>
          </Card>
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
    </>
  );
}
