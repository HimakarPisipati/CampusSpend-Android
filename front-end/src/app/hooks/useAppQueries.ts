import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getUserProfile,
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  getBudgets,
  addBudget,
  updateBudget,
  deleteBudget,
  getSavingsGoals,
  getDues,
  getReminders,
} from "../../api/services";

export const queryKeys = {
  userProfile: ["userProfile"] as const,
  transactions: ["transactions"] as const,
  budgets: ["budgets"] as const,
  savings: ["savings"] as const,
  dues: ["dues"] as const,
  reminders: ["reminders"] as const,
};

// ==========================================
// 📖 READ QUERIES (Zero-Latency Cache Hits)
// ==========================================

export function useUserProfile() {
  return useQuery({
    queryKey: queryKeys.userProfile,
    queryFn: async () => {
      const res = await getUserProfile();
      return res.data;
    },
  });
}

export function useTransactions() {
  return useQuery<any[]>({
    queryKey: queryKeys.transactions,
    queryFn: async () => {
      const res = await getTransactions();
      return Array.isArray(res.data) ? res.data : [];
    },
    initialData: () =>
      (useQueryClient().getQueryData(queryKeys.transactions) as any[]) ?? undefined,
  });
}

export function useBudgets() {
  return useQuery<any[]>({
    queryKey: queryKeys.budgets,
    queryFn: async () => {
      const res = await getBudgets();
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export function useSavingsGoals() {
  return useQuery<any[]>({
    queryKey: queryKeys.savings,
    queryFn: async () => {
      const res = await getSavingsGoals();
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export function useDues() {
  return useQuery<any[]>({
    queryKey: queryKeys.dues,
    queryFn: async () => {
      const res = await getDues();
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

export function useReminders() {
  return useQuery<any[]>({
    queryKey: queryKeys.reminders,
    queryFn: async () => {
      const res = await getReminders();
      return Array.isArray(res.data) ? res.data : [];
    },
  });
}

// ==========================================
// ⚡ OPTIMISTIC TRANSACTION MUTATIONS
// ==========================================

export function useAddTransaction() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (newTx: any) => {
      const res = await addTransaction(newTx);
      return res.data;
    },
    onMutate: async (newTx) => {
      await qc.cancelQueries({ queryKey: queryKeys.transactions });
      const previousTransactions =
        qc.getQueryData<any[]>(queryKeys.transactions) || [];

      const optimisticItem = {
        ...newTx,
        _id: newTx._id || `temp-${Date.now()}`,
        createdAt: new Date().toISOString(),
        __optimistic: true,
      };

      qc.setQueryData<any[]>(queryKeys.transactions, (old = []) => [
        optimisticItem,
        ...old,
      ]);

      return { previousTransactions };
    },
    onError: (_err, _newTx, context) => {
      if (context?.previousTransactions) {
        qc.setQueryData(queryKeys.transactions, context.previousTransactions);
      }
      toast.error("Failed to save transaction. Changes rolled back.");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: queryKeys.transactions });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
    },
  });
}

export function useUpdateTransaction() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await updateTransaction(id, data);
      return res.data;
    },
    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: queryKeys.transactions });
      const previousTransactions =
        qc.getQueryData<any[]>(queryKeys.transactions) || [];

      qc.setQueryData<any[]>(queryKeys.transactions, (old = []) =>
        old.map((tx) => (tx._id === id || tx.id === id ? { ...tx, ...data } : tx))
      );

      return { previousTransactions };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousTransactions) {
        qc.setQueryData(queryKeys.transactions, context.previousTransactions);
      }
      toast.error("Failed to update transaction. Changes rolled back.");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: queryKeys.transactions });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
    },
  });
}

export function useDeleteTransaction() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await deleteTransaction(id);
      return res.data;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: queryKeys.transactions });
      const previousTransactions =
        qc.getQueryData<any[]>(queryKeys.transactions) || [];

      qc.setQueryData<any[]>(queryKeys.transactions, (old = []) =>
        old.filter((tx) => tx._id !== id && tx.id !== id)
      );

      return { previousTransactions };
    },
    onError: (_err, _id, context) => {
      if (context?.previousTransactions) {
        qc.setQueryData(queryKeys.transactions, context.previousTransactions);
      }
      toast.error("Failed to delete transaction. Restored.");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: queryKeys.transactions });
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
    },
  });
}

// ==========================================
// 💰 OPTIMISTIC BUDGET MUTATIONS
// ==========================================

export function useAddBudget() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (newBudget: any) => {
      const res = await addBudget(newBudget);
      return res.data;
    },
    onMutate: async (newBudget) => {
      await qc.cancelQueries({ queryKey: queryKeys.budgets });
      const previousBudgets = qc.getQueryData<any[]>(queryKeys.budgets) || [];

      qc.setQueryData<any[]>(queryKeys.budgets, (old = []) => [
        { ...newBudget, _id: `temp-${Date.now()}` },
        ...old,
      ]);

      return { previousBudgets };
    },
    onError: (_err, _newBudget, context) => {
      if (context?.previousBudgets) {
        qc.setQueryData(queryKeys.budgets, context.previousBudgets);
      }
      toast.error("Failed to create budget. Changes rolled back.");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
    },
  });
}

export function useUpdateBudget() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await updateBudget(id, data);
      return res.data;
    },
    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: queryKeys.budgets });
      const previousBudgets = qc.getQueryData<any[]>(queryKeys.budgets) || [];

      qc.setQueryData<any[]>(queryKeys.budgets, (old = []) =>
        old.map((b) => (b._id === id || b.id === id ? { ...b, ...data } : b))
      );

      return { previousBudgets };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousBudgets) {
        qc.setQueryData(queryKeys.budgets, context.previousBudgets);
      }
      toast.error("Failed to update budget. Changes rolled back.");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
    },
  });
}

export function useDeleteBudget() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await deleteBudget(id);
      return res.data;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: queryKeys.budgets });
      const previousBudgets = qc.getQueryData<any[]>(queryKeys.budgets) || [];

      qc.setQueryData<any[]>(queryKeys.budgets, (old = []) =>
        old.filter((b) => b._id !== id && b.id !== id)
      );

      return { previousBudgets };
    },
    onError: (_err, _id, context) => {
      if (context?.previousBudgets) {
        qc.setQueryData(queryKeys.budgets, context.previousBudgets);
      }
      toast.error("Failed to delete budget. Restored.");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budgets });
    },
  });
}
