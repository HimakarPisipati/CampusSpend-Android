import { useState, useEffect, useMemo } from 'react';
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Progress } from "./ui/progress";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { CategoryIcon } from "./CategoryIcon";
import { getCategoryIcon } from "../data/mockData";
import {
  Target,
  Plus,
  TrendingUp,
  X,
  DollarSign,
  Trash2,
  Pencil
} from "lucide-react";

// Import services
import {
  getSavingsGoals,
  addSavingsGoal,
  updateSavingsGoal,
  deleteSavingsGoal,
  sweepSavingsGoals,
  getBudgets,
  getTransactions,
  addTransaction
} from "../../api/services";
import { toast } from "sonner";
import { queryClient } from "../lib/queryClient";
import { CustomModal } from "./CustomModal";

interface SavingsPageProps {
  userMode?: string;
}

export function SavingsPage({ userMode = 'student' }: SavingsPageProps) {
  const isEmployee = userMode === 'employee';
  const accentGradient = isEmployee ? 'from-blue-600 to-cyan-600' : 'from-[var(--accent)] to-blue-600';
  const accentBg = isEmployee ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-purple-100 dark:bg-purple-900/30';
  const accentBorder = isEmployee ? 'border-blue-300 dark:border-blue-700' : 'border-purple-300 dark:border-purple-700';

  const [goals, setGoals] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sweeping, setSweeping] = useState(false);
  const [isCreatingGoal, setIsCreatingGoal] = useState(false);

  // Month & Year Filter States
  const currentMonthIndex = new Date().getMonth();
  const currentYearVal = new Date().getFullYear();
  const [selectedMonth, setSelectedMonth] = useState(currentMonthIndex);
  const [selectedYear, setSelectedYear] = useState(currentYearVal);

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showContributeModal, setShowContributeModal] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState<any>(null);

  // Forms
  const [contributeAmount, setContributeAmount] = useState('');
  
  // Create Form State
  const [newName, setNewName] = useState("");
  const [newTarget, setNewTarget] = useState("");
  const [newEmoji, setNewEmoji] = useState("🎯");
  const [newPriority, setNewPriority] = useState(100);

  // Edit Form State
  const [editName, setEditName] = useState("");
  const [editTarget, setEditTarget] = useState("");
  const [editEmoji, setEditEmoji] = useState("🎯");
  const [editPriority, setEditPriority] = useState(100);

  // Modal configs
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

  const loadData = async () => {
    try {
      setLoading(true);
      const [goalsRes, budgetsRes, transRes] = await Promise.all([
        getSavingsGoals(),
        getBudgets().catch(() => ({ data: [] })),
        getTransactions().catch(() => ({ data: [] }))
      ]);
      setGoals(goalsRes.data);
      setBudgets(budgetsRes.data);
      setTransactions(transRes.data);
    } catch (error) {
      console.error("Failed to load savings page data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute Unspent Budget & Saved Sum Dynamically
  const { unspentBudget, savedThisMonth } = useMemo(() => {
    // 1. Calculate total budget
    const globalBudget = budgets.find((b: any) => b.category?.toLowerCase() === "general");
    const totalBudget = globalBudget ? (Number(globalBudget.amount) || 0) : budgets.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);

    // 2. Sum expenses/savings for selected month & year
    let monthlySpent = 0;
    let savedSum = 0;

    transactions.forEach((t) => {
      const amount = Number(t.amount) || 0;
      const tDate = new Date(t.date);
      
      if (tDate.getMonth() === selectedMonth && tDate.getFullYear() === selectedYear) {
        if (t.type === 'expense' || t.type === 'sweep' || t.type === 'savings_transfer') {
          monthlySpent += amount;
          
          if (
            t.category === 'Savings Sweep' ||
            t.category === 'Manual Savings' ||
            t.category === 'Savings' ||
            t.category === 'Savings Transfer' ||
            t.type === 'sweep'
          ) {
            savedSum += amount;
          } else if (t.category === 'Savings Refund') {
            savedSum += amount; // refund amount is negative, so it correctly reduces savedSum
          }
        }
      }
    });

    const totalSweptToGoals = goals.reduce(
      (acc: number, goal: any) =>
        acc +
        Math.min(
          Number(goal.currentAmount ?? goal.current_amount ?? 0),
          Number(goal.targetAmount ?? goal.target_amount ?? 0) || Infinity
        ),
      0
    );

    const effectiveSavedThisMonth = Math.max(0, Math.max(savedSum, totalSweptToGoals));
    const effectiveMonthlySpent = monthlySpent + (savedSum === 0 ? totalSweptToGoals : 0);

    return {
      unspentBudget: Math.max(0, totalBudget - effectiveMonthlySpent),
      savedThisMonth: effectiveSavedThisMonth,
    };
  }, [budgets, transactions, goals, selectedMonth, selectedYear]);

  const handleContribute = async (goalId: string) => {
    const amount = parseFloat(contributeAmount);
    const goal = goals.find(g => (g._id || g.id) === goalId);

    if (amount > 0 && goal) {
      try {
        const newAmount = (Number(goal.currentAmount) || 0) + amount;
        await updateSavingsGoal(goalId, { currentAmount: newAmount });
        await addTransaction({
          type: 'expense',
          amount: amount,
          category: 'Manual Savings',
          note: `Manual contribution to ${goal.name}`,
          date: new Date().toISOString(),
          paymentMethod: 'cash'
        });
        setContributeAmount('');
        setShowContributeModal(null);
        await loadData();

        // Success Modal
        setModalConfig({
          isOpen: true,
          type: 'success',
          title: 'Contribution Added',
          message: `Successfully added ₹${amount.toLocaleString()} to ${goal.name}!`,
          confirmText: 'Great!',
          showCancel: false,
          onConfirm: () => setModalConfig(prev => ({ ...prev, isOpen: false }))
        });
      } catch (error) {
        toast.error("Failed to update savings goal ❌");
      }
    }
  };

  const handleCreateGoal = async () => {
    if (isCreatingGoal) return;
    if (!newName || !newTarget) return toast.error("Please fill in name and target");
    try {
      setIsCreatingGoal(true);
      await addSavingsGoal({
        name: newName,
        targetAmount: Number(newTarget),
        currentAmount: 0,
        emoji: newEmoji,
        priorityWeight: Number(newPriority)
      });
      setNewName("");
      setNewTarget("");
      setNewEmoji("🎯");
      setNewPriority(100);
      setShowAddModal(false);
      await Promise.all([
        loadData(),
        queryClient.invalidateQueries({ queryKey: ["savings"] }),
      ]);

      // Success Modal
      setModalConfig({
        isOpen: true,
        type: 'success',
        title: 'Goal Created',
        message: `Your new goal "${newName}" has been set up successfully!`,
        confirmText: 'Let\'s Save!',
        showCancel: false,
        onConfirm: () => setModalConfig(prev => ({ ...prev, isOpen: false }))
      });
    } catch (error) {
      toast.error("Failed to create goal ❌");
    } finally {
      setIsCreatingGoal(false);
    }
  };

  const handleEditGoalClick = (goal: any) => {
    setShowEditModal(goal);
    setEditName(goal.name);
    setEditTarget(goal.targetAmount.toString());
    setEditEmoji(goal.emoji || "🎯");
    setEditPriority(goal.priorityWeight !== undefined ? goal.priorityWeight : 100);
  };

  const handleUpdateGoal = async () => {
    if (!editName || !editTarget) return toast.error("Please fill in name and target");
    try {
      await updateSavingsGoal(showEditModal._id || showEditModal.id, {
        name: editName,
        targetAmount: Number(editTarget),
        emoji: editEmoji,
        priorityWeight: Number(editPriority)
      });
      setShowEditModal(null);
      await loadData();

      // Success Modal
      setModalConfig({
        isOpen: true,
        type: 'success',
        title: 'Goal Updated',
        message: `Your savings goal "${editName}" was successfully updated!`,
        confirmText: 'Done',
        showCancel: false,
        onConfirm: () => setModalConfig(prev => ({ ...prev, isOpen: false }))
      });
    } catch (error) {
      toast.error("Failed to update goal ❌");
    }
  };

  const handleDelete = async (id: string) => {
    setModalConfig({
      isOpen: true,
      type: 'danger',
      title: 'Delete Goal?',
      message: 'Are you sure you want to delete this savings goal? This action cannot be undone.',
      confirmText: 'Delete',
      showCancel: true,
      onConfirm: async () => {
        try {
          setModalConfig(prev => ({ ...prev, isOpen: false }));
          await deleteSavingsGoal(id);
          loadData();
          toast.success("Goal deleted ✅");
        } catch (error) {
          console.error("Failed to delete goal");
          toast.error("Failed to delete goal ❌");
        }
      }
    });
  };

  const handleManualSweep = async () => {
    const incompleteGoals = goals.filter(
      (g: any) => (Number(g.currentAmount) || 0) < (Number(g.targetAmount) || 0)
    );

    if (incompleteGoals.length === 0) {
      toast.info("All your active savings goals are fully funded! Create a new goal to sweep your unspent budget.");
      return;
    }

    const parsedAmount = typeof unspentBudget === 'number'
      ? unspentBudget
      : parseFloat(String(unspentBudget || '').replace(/[^0-9.]/g, ''));

    if (!parsedAmount || isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Please enter or select a valid sweep amount greater than ₹0.");
      return;
    }

    const targetGoal = incompleteGoals[0];

    try {
      setSweeping(true);
      const res = await sweepSavingsGoals({
        goalId: targetGoal._id || targetGoal.id,
        amount: Number(parsedAmount),
        sweepAmount: Number(parsedAmount),
      });
      if (res.data && res.data.success) {
        await Promise.all([
          loadData(),
          queryClient.invalidateQueries({ queryKey: ["savings"] }),
          queryClient.invalidateQueries({ queryKey: ["budgets"] }),
          queryClient.invalidateQueries({ queryKey: ["transactions"] }),
          queryClient.invalidateQueries({ queryKey: ["userProfile"] }),
        ]);
        const sweptCount = res.data.transferred ? res.data.transferred.length : 0;
        
        if (sweptCount > 0) {
          const sweptMsg = res.data.transferred
            .map((t: any) => `• ${t.emoji || '🎯'} ${t.name}: +₹${t.amountTransferred.toLocaleString()}`)
            .join("\n");

          setModalConfig({
            isOpen: true,
            type: 'success',
            title: 'Budget Sweep Executed!',
            message: `Proportional sweep successfully allocated unspent funds:\n\n${sweptMsg}`,
            confirmText: 'Awesome!',
            showCancel: false,
            onConfirm: () => setModalConfig(prev => ({ ...prev, isOpen: false }))
          });
        } else {
          toast.info(res.data.message || "No unspent budget was found to sweep.");
        }
      } else {
        toast.error(res.data.message || "Sweep failed ❌");
      }
    } catch (error: any) {
      console.error("Sweep Error:", error?.response?.data || error);
      toast.error(
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        error?.message ||
        "Failed to sweep unspent budget ❌"
      );
    } finally {
      setSweeping(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Filters & Add button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Savings Goals</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Track and manage your financial milestones</p>
        </div>
        <div className="flex items-center gap-3 self-end sm:self-auto">
          {/* Month Dropdown */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none cursor-pointer min-w-[120px] w-[120px]"
          >
            {months.map((m, idx) => (
              <option key={m} value={idx} className="bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
                {m}
              </option>
            ))}
          </select>

          {/* Year Dropdown */}
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-700 rounded-xl px-3 py-2 text-sm focus:outline-none cursor-pointer min-w-[90px] w-[90px]"
          >
            {[selectedYear - 1, selectedYear, selectedYear + 1, selectedYear + 2].map((y) => (
              <option key={y} value={y} className="bg-white dark:bg-gray-900 text-gray-900 dark:text-white">
                {y}
              </option>
            ))}
          </select>

          {/* New Goal Button */}
          <Button
            onClick={() => setShowAddModal(true)}
            className="bg-gradient-to-r from-[var(--accent)] to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold rounded-xl"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Goal
          </Button>
        </div>
      </div>

      {/* Two Side-by-Side Cards (Unspent & Saved) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Saved This Month Card */}
        <Card className="p-6 bg-gradient-to-br from-indigo-950/40 to-slate-900/40 dark:bg-gray-800/40 border border-white/5 shadow-xl relative overflow-hidden rounded-2xl min-h-[140px] flex flex-col justify-center">
          <p className="text-gray-400 text-sm font-semibold mb-1">Saved This Month</p>
          <h3 className="text-4xl font-extrabold text-white">
            ₹{savedThisMonth.toLocaleString()}
          </h3>
          <div className="absolute right-0 bottom-0 w-32 h-32 bg-purple-500/5 rounded-full blur-2xl pointer-events-none" />
        </Card>

        {/* Unspent Budget Card */}
        <Card className="p-6 bg-gradient-to-br from-indigo-950/40 to-slate-900/40 dark:bg-gray-800/40 border border-white/5 shadow-xl relative overflow-hidden rounded-2xl min-h-[140px] flex justify-between items-center">
          <div>
            <p className="text-gray-400 text-sm font-semibold mb-1">Unspent Budget</p>
            <h3 className="text-4xl font-extrabold text-white">
              ₹{unspentBudget.toLocaleString()}
            </h3>
          </div>
          <Button
            onClick={handleManualSweep}
            disabled={sweeping || unspentBudget <= 0 || goals.filter((g: any) => (Number(g.currentAmount) || 0) < (Number(g.targetAmount) || 0)).length === 0}
            className="bg-[var(--accent)] hover:bg-purple-700 text-white border-0 px-4 py-2.5 text-xs font-semibold rounded-xl shadow-md active:scale-95 transition-transform"
          >
            {sweeping
              ? "Sweeping..."
              : goals.length > 0 && goals.filter((g: any) => (Number(g.currentAmount) || 0) < (Number(g.targetAmount) || 0)).length === 0
              ? "All Goals Completed 🎉"
              : "Sweep to Goal"}
          </Button>
          <div className="absolute right-0 bottom-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
        </Card>
      </div>

      {/* Savings Goals Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {loading ? (
          <p className="text-gray-500 dark:text-gray-400 col-span-2 text-center py-8">Loading goals...</p>
        ) : goals.map((goal) => {
          const current = Number(goal.currentAmount) || 0;
          const target = Number(goal.targetAmount) || 1;
          const percentage = Math.min((current / target) * 100, 100);
          const remaining = Math.max(target - current, 0);

          const iconName = getCategoryIcon(goal.name);
          const hasCustomIcon = iconName !== '💰';

          return (
            <Card key={goal._id || goal.id} className="p-6 bg-white/80 dark:bg-gray-800/40 backdrop-blur-sm border border-white/5 shadow-lg hover:shadow-xl transition-all relative group dark:text-white rounded-2xl">

              {/* Goal Card Actions */}
              <div className="absolute top-6 right-6 flex items-center gap-2">
                <button
                  onClick={() => handleEditGoalClick(goal)}
                  className="text-gray-400 dark:text-gray-500 hover:text-[var(--accent)] dark:hover:text-[var(--accent)] transition-colors p-1"
                  title="Edit Goal"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(goal._id || goal.id)}
                  className="text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1"
                  title="Delete Goal"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Title & priority block */}
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-2xl bg-[var(--accent)]/20 dark:bg-purple-500/20 flex items-center justify-center flex-shrink-0 text-white text-3xl">
                  {hasCustomIcon ? (
                    <CategoryIcon name={iconName} size={30} className="text-[var(--accent)] dark:text-[var(--accent)]" />
                  ) : (
                    goal.emoji || "🎯"
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-lg leading-tight capitalize">{goal.name}</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 font-medium">
                    ₹{Math.min(current, target).toLocaleString()} saved • {goal.priorityWeight !== undefined ? goal.priorityWeight : 100}% Priority
                  </p>
                </div>
              </div>

              {/* Progress and Targets */}
              <div className="space-y-3 mb-6">
                <Progress
                  value={percentage}
                  className="h-2 bg-gray-100 dark:bg-gray-700 [&>div]:bg-gradient-to-r [&>div]:from-[var(--accent)] [&>div]:to-blue-500"
                />
                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{Math.round(percentage)}% complete</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    Goal: ₹{target.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Goal Footer info */}
              <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2">
                {percentage < 100 ? (
                  <>
                    <span>₹{remaining.toLocaleString()} more to reach your goal! {goal.emoji || "🎯"}</span>
                    <button
                      onClick={() => setShowContributeModal(goal._id || goal.id)}
                      className="ml-auto text-[var(--accent)] dark:text-[var(--accent)] font-semibold hover:underline"
                    >
                      Add Money
                    </button>
                  </>
                ) : (
                  <span className="text-green-600 dark:text-green-400 font-semibold">🎉 Goal Achieved! Congratulations!</span>
                )}
              </div>
            </Card>
          );
        })}

        {/* Add New Goal Card placeholder */}
        <Card 
          onClick={() => setShowAddModal(true)}
          className="p-6 bg-transparent dark:bg-gray-800/10 backdrop-blur-sm border-2 border-dashed border-gray-300 dark:border-gray-700 hover:border-[var(--accent-border)] dark:hover:border-[var(--accent-border)] transition-all cursor-pointer rounded-2xl flex flex-col items-center justify-center gap-4 min-h-[200px]"
        >
          <div className="w-16 h-16 bg-[var(--accent)]/10 dark:bg-purple-900/30 rounded-2xl flex items-center justify-center text-[var(--accent)] dark:text-[var(--accent)]">
            <Plus className="w-8 h-8" />
          </div>
          <div className="text-center">
            <p className="font-bold text-gray-900 dark:text-white text-lg">Create New Goal</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Start saving for something special</p>
          </div>
        </Card>
      </div>

      {/* Contribute Modal */}
      {showContributeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md bg-white dark:bg-gray-800 p-6 dark:text-white">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold">Add Money to Goal</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowContributeModal(null)} className="dark:text-gray-400">
                <X className="w-5 h-5" />
              </Button>
            </div>

            {(() => {
              const goal = goals.find(g => (g._id || g.id) === showContributeModal);
              if (!goal) return null;

              return (
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="text-5xl mb-3">{goal.emoji}</div>
                    <h4 className="font-semibold text-lg">{goal.name}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Current: ₹{(Number(goal.currentAmount) || 0).toLocaleString()} / ₹{(Number(goal.targetAmount) || 0).toLocaleString()}
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="amount" className="dark:text-gray-300">Amount to Add (₹)</Label>
                    <div className="relative mt-2">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <Input
                        id="amount"
                        type="number"
                        placeholder="0"
                        value={contributeAmount}
                        onChange={(e) => setContributeAmount(e.target.value)}
                        className="pl-10 text-xl h-14 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={() => handleContribute(goal._id || goal.id)}
                      className="flex-1 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white"
                    >
                      Add to Goal
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowContributeModal(null)}
                      className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              );
            })()}
          </Card>
        </div>
      )}

      {/* Add Goal Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md bg-white dark:bg-gray-800 p-6 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold">Create Savings Goal</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowAddModal(false)} className="dark:text-gray-400">
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="space-y-5">
              <div>
                <Label className="dark:text-gray-300">Goal Name</Label>
                <Input
                  placeholder="e.g., New Laptop"
                  className="mt-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              
              <div>
                <Label className="dark:text-gray-300">Target Amount (₹)</Label>
                <Input
                  type="number"
                  placeholder="0"
                  className="mt-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <Label className="dark:text-gray-300">Priority Level: {newPriority}%</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setNewPriority(0)}
                    className="text-xs text-[var(--accent)] hover:text-purple-700 dark:text-[var(--accent)] dark:hover:text-purple-300 h-auto p-0"
                  >
                    Set Later (0%)
                  </Button>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={newPriority}
                  onChange={(e) => setNewPriority(Number(e.target.value))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-gray-200 dark:bg-gray-700 accent-purple-600 dark:accent-purple-400"
                />
                <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 leading-normal">
                  Determines this goal's share of unspent budget during automated or manual sweeps.
                </p>
              </div>

              <div>
                <Label className="dark:text-gray-300">Select Emoji</Label>
                <div className="grid grid-cols-6 gap-2 mt-2">
                  {['🎧', '💻', '📱', '🏖️', '🎮', '📚', '✈️', '🏠', '🚗', '⌚', '👟', '🎸'].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setNewEmoji(emoji)}
                      className={`text-3xl p-2 rounded-lg transition-colors ${newEmoji === emoji
                          ? `${accentBg} border ${accentBorder}`
                          : "hover:bg-gray-100 dark:hover:bg-gray-700"
                        }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                type="button"
                disabled={isCreatingGoal}
                onClick={handleCreateGoal}
                className={`w-full bg-gradient-to-r ${accentGradient} text-white font-semibold`}
              >
                {isCreatingGoal ? "Creating..." : "Create Goal"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Edit Goal Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md bg-white dark:bg-gray-800 p-6 dark:text-white max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold">Edit Savings Goal</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowEditModal(null)} className="dark:text-gray-400">
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="space-y-5">
              <div>
                <Label className="dark:text-gray-300">Goal Name</Label>
                <Input
                  placeholder="e.g., New Laptop"
                  className="mt-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>

              <div>
                <Label className="dark:text-gray-300">Target Amount (₹)</Label>
                <Input
                  type="number"
                  placeholder="0"
                  className="mt-2 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={editTarget}
                  onChange={(e) => setEditTarget(e.target.value)}
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <Label className="dark:text-gray-300">Priority Level: {editPriority}%</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditPriority(0)}
                    className="text-xs text-[var(--accent)] hover:text-purple-700 dark:text-[var(--accent)] dark:hover:text-purple-300 h-auto p-0"
                  >
                    Set Later (0%)
                  </Button>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={editPriority}
                  onChange={(e) => setEditPriority(Number(e.target.value))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-gray-200 dark:bg-gray-700 accent-purple-600 dark:accent-purple-400"
                />
                <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 leading-normal">
                  Determines this goal's share of unspent budget during automated or manual sweeps.
                </p>
              </div>

              <div>
                <Label className="dark:text-gray-300">Select Emoji</Label>
                <div className="grid grid-cols-6 gap-2 mt-2">
                  {['🎧', '💻', '📱', '🏖️', '🎮', '📚', '✈️', '🏠', '🚗', '⌚', '👟', '🎸'].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setEditEmoji(emoji)}
                      className={`text-3xl p-2 rounded-lg transition-colors ${editEmoji === emoji
                          ? `${accentBg} border ${accentBorder}`
                          : "hover:bg-gray-100 dark:hover:bg-gray-700"
                        }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={handleUpdateGoal}
                  className={`flex-1 bg-gradient-to-r ${accentGradient} text-white font-semibold`}
                >
                  Save Changes
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowEditModal(null)}
                  className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  Cancel
                </Button>
              </div>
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
    </div>
  );
}