import { useEffect, useMemo, useState } from "react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { X, Plus, Pencil, Check, Trash2, CreditCard, Wallet as WalletIcon, Smartphone, Home, Car, GraduationCap, Landmark, HandCoins, CheckCircle2, Info } from "lucide-react";
import { getDues, addDue, updateDue, deleteDue } from "../../api/services";
import { toast } from "sonner";
import { CustomModal } from "./CustomModal";
import { CenteredToast } from "./CenteredToast";

type Due = {
    _id: string;
    type: "pending" | "debt";
    personName: string;
    description: string;
    amount: number;
    date: string;
    settled: boolean;
    paymentMethod?: string;
};

interface DuesPageProps {
    userMode?: string;
}

export function DuesPage({ userMode = 'student' }: DuesPageProps) {
    const isEmployee = userMode === 'employee';
    const [dues, setDues] = useState<Due[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<"pending" | "debt">("pending");
    const [showModal, setShowModal] = useState(false);
    const [editingDue, setEditingDue] = useState<Due | null>(null);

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

    // Form state
    const [personName, setPersonName] = useState("");
    const [description, setDescription] = useState("");
    const [amount, setAmount] = useState("");
    const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
    const [paymentMethod, setPaymentMethod] = useState<string>("");

    // Labels based on mode
    const labels = isEmployee
        ? {
            title: "EMI & Loans",
            tabPending: "Active EMIs",
            tabDebt: "Paid EMIs",
            summaryPending: "Total Monthly EMI",
            summaryDebt: "Total Paid Off",
            nameLabel: "Loan Name",
            namePlaceholder: "e.g., Home Loan — SBI",
            descLabel: "EMI Details",
            descPlaceholder: "e.g., 20-year tenure, 8.5% rate",
            addPending: "Add EMI",
            addDebt: "Add Paid EMI",
            settleText: "Mark Paid",
            emptyPending: "active EMI",
            emptyDebt: "paid EMI",
            modalPending: "EMI",
            modalDebt: "Paid EMI",
            gradientPending: "bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500",
            gradientDebt: "bg-gradient-to-r from-green-600 via-green-500 to-emerald-500",
            btnPending: "bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700",
            btnDebt: "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600",
            tabActivePending: "bg-gradient-to-r from-blue-600 to-cyan-600 text-white",
            tabActiveDebt: "bg-gradient-to-r from-green-500 to-emerald-500 text-white",
            amountColorPending: "text-blue-600",
            amountColorDebt: "text-green-600",
            settleColorPending: "text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20",
            paymentSelected: "border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
        }
        : {
            title: "Dues & Debts",
            tabPending: "Pending (Get)",
            tabDebt: "Debts (Pay)",
            summaryPending: "Total to Receive",
            summaryDebt: "Total to Pay",
            nameLabel: "Person Name",
            namePlaceholder: "e.g., Abhay",
            descLabel: "Description",
            descPlaceholder: "e.g., Canteen lunch",
            addPending: "Add Pending",
            addDebt: "Add Debt",
            settleText: "Settle",
            emptyPending: "pending",
            emptyDebt: "debt",
            modalPending: "Pending",
            modalDebt: "Debt",
            gradientPending: "bg-gradient-to-r from-[var(--accent)] via-purple-500 to-blue-500",
            gradientDebt: "bg-gradient-to-r from-red-600 via-red-500 to-orange-500",
            btnPending: "bg-gradient-to-r from-[var(--accent)] to-blue-600 hover:from-purple-700 hover:to-blue-700",
            btnDebt: "bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600",
            tabActivePending: "bg-gradient-to-r from-[var(--accent)] to-blue-600 text-white",
            tabActiveDebt: "bg-gradient-to-r from-red-500 to-orange-500 text-white",
            amountColorPending: "text-green-600",
            amountColorDebt: "text-red-600",
            settleColorPending: "text-[var(--accent)] hover:bg-purple-50 dark:hover:bg-purple-900/20",
            paymentSelected: "border-[var(--accent-border)] bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
        };

    const loadDues = async () => {
        try {
            setLoading(true);
            const res = await getDues();
            setDues(res.data);
        } catch (err: any) {
            console.error("Load Dues Error:", err);
            toast.error(err?.response?.data?.message || "Failed to load entries ❌");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDues();
    }, []);

    const filteredDues = useMemo(() => {
        return dues.filter((d) => d.type === activeTab && !d.settled);
    }, [dues, activeTab]);

    const totalAmount = useMemo(() => {
        return filteredDues.reduce((sum, d) => sum + Number(d.amount), 0);
    }, [filteredDues]);

    const settledDues = useMemo(() => {
        return dues.filter((d) => d.type === activeTab && d.settled);
    }, [dues, activeTab]);

    const resetForm = () => {
        setPersonName("");
        setDescription("");
        setAmount("");
        setDate(new Date().toISOString().split("T")[0]);
        setPaymentMethod("");
        setEditingDue(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const payload = {
                type: activeTab,
                personName,
                description,
                amount: Number(amount),
                date: new Date(date).toISOString(),
                paymentMethod: paymentMethod || null,
            };

            if (editingDue) {
                await updateDue(editingDue._id, payload);
            } else {
                await addDue(payload);
            }

            setShowModal(false);
            resetForm();
            await loadDues();

            // ✅ Sleek Success Notification
            toast.custom((t) => (
                <CenteredToast 
                    title={editingDue ? 'Update Success ✅' : 'Entry Added ✅'}
                    description={editingDue ? 'Your entry was successfully updated.' : 'Your entry was successfully added.'}
                    icon={<CheckCircle2 className="w-8 h-8" />}
                    type="success"
                    onClose={() => toast.dismiss(t)}
                />
            ), { duration: 2500 });
        } catch (err: any) {
            console.error("Save Due Error:", err);
            toast.error(err?.response?.data?.message || "Failed to save ❌");
        }
    };

    const handleEdit = (d: Due) => {
        setEditingDue(d);
        setPersonName(d.personName);
        setDescription(d.description || "");
        setAmount(String(d.amount));
        setDate(d.date ? new Date(d.date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]);
        setPaymentMethod(d.paymentMethod || "");
        setShowModal(true);
    };

    const handleSettle = async (d: Due) => {
        const confirmMsg = isEmployee
            ? `Mark ₹${d.amount} EMI for "${d.personName}" as paid?`
            : `Mark ₹${d.amount} from ${d.personName} as settled?`;

        setModalConfig({
            isOpen: true,
            type: 'info',
            title: 'Confirm Settlement',
            message: confirmMsg,
            confirmText: 'Settle',
            showCancel: true,
            onConfirm: async () => {
                try {
                    setModalConfig(prev => ({ ...prev, isOpen: false }));
                    await updateDue(d._id, { settled: true });
                    await loadDues();

                    // ✅ Sleek Success Notification
                    toast.custom((t) => (
                        <CenteredToast 
                            title="Settlement Success ✅"
                            description={`The entry for ${d.personName} has been marked as settled.`}
                            icon={<CheckCircle2 className="w-8 h-8" />}
                            type="success"
                            onClose={() => toast.dismiss(t)}
                        />
                    ), { duration: 2500 });
                } catch (err: any) {
                    toast.error(err?.response?.data?.message || "Failed to update ❌");
                }
            }
        });
    };

    const handleDelete = async (id: string) => {
        setModalConfig({
            isOpen: true,
            type: 'danger',
            title: 'Are you sure?',
            message: 'This action will permanently delete this entry. This cannot be undone.',
            confirmText: 'Delete',
            showCancel: true,
            onConfirm: async () => {
                try {
                    setModalConfig(prev => ({ ...prev, isOpen: false }));
                    setDues((prev) => prev.filter((d) => d._id !== id));
                    await deleteDue(id);

                } catch (err: any) {
                    toast.error(err?.response?.data?.message || "Failed to delete ❌");
                    loadDues();
                }
            }
        });
    };

    // EMI loan type icons for employee mode
    const getLoanIcon = (name: string) => {
        const lower = name.toLowerCase();
        if (lower.includes("home") || lower.includes("house")) return <Home className="w-5 h-5 text-blue-500" />;
        if (lower.includes("car") || lower.includes("vehicle") || lower.includes("auto")) return <Car className="w-5 h-5 text-cyan-500" />;
        if (lower.includes("education") || lower.includes("student")) return <GraduationCap className="w-5 h-5 text-[var(--accent)]" />;
        return <Landmark className="w-5 h-5 text-blue-500" />;
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    {isEmployee && <Landmark className="w-6 h-6 text-blue-500" />}
                    {!isEmployee && <HandCoins className="w-6 h-6 text-[var(--accent)]" />}
                    {labels.title}
                </h2>
            </div>

            {/* Tab Switcher */}
            <div className="flex gap-3">
                <Button
                    onClick={() => setActiveTab("pending")}
                    className={`rounded-full px-6 ${activeTab === "pending"
                        ? labels.tabActivePending
                        : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                        }`}
                >
                    {labels.tabPending}
                </Button>
                <Button
                    onClick={() => setActiveTab("debt")}
                    className={`rounded-full px-6 ${activeTab === "debt"
                        ? labels.tabActiveDebt
                        : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                        }`}
                >
                    {labels.tabDebt}
                </Button>
            </div>

            {/* Summary Card */}
            <Card
                className={`p-6 border-0 shadow-lg text-white ${activeTab === "pending"
                    ? labels.gradientPending
                    : labels.gradientDebt
                    }`}
            >
                <p className="text-sm font-medium opacity-90 uppercase tracking-wider">
                    {activeTab === "pending" ? labels.summaryPending : labels.summaryDebt}
                </p>
                <p className="text-4xl font-bold mt-2">₹{totalAmount.toLocaleString()}</p>
                <p className="text-sm opacity-75 mt-1">{filteredDues.length} active entries</p>
            </Card>

            {/* Add Button */}
            <div className="flex justify-end">
                <Button
                    onClick={() => {
                        resetForm();
                        setShowModal(true);
                    }}
                    className={`${activeTab === "pending" ? labels.btnPending : labels.btnDebt}`}
                >
                    <Plus className="w-4 h-4 mr-2" />
                    {activeTab === "pending" ? labels.addPending : labels.addDebt}
                </Button>
            </div>

            {/* Active List */}
            <Card className="p-4 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 shadow-lg">
                <div className="space-y-3">
                    {loading ? (
                        <div className="text-center py-8">
                            <p className="text-gray-500 dark:text-gray-400">Loading...</p>
                        </div>
                    ) : filteredDues.length === 0 ? (
                        <div className="text-center py-8">
                            <p className="text-gray-500 dark:text-gray-400 text-lg">No {activeTab === "pending" ? labels.emptyPending : labels.emptyDebt} entries</p>
                            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Add one to get started</p>
                        </div>
                    ) : (
                        filteredDues.map((d) => (
                            <div
                                key={d._id}
                                className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors gap-4"
                            >
                                <div className="flex items-center gap-3 flex-1 min-w-0 w-full">
                                    {isEmployee && (
                                        <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center shrink-0">
                                            {getLoanIcon(d.personName)}
                                        </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-gray-900 dark:text-gray-100 text-lg truncate">{d.personName}</p>
                                        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                                            {d.description && <span className="truncate max-w-[120px] sm:max-w-[200px]">{d.description}</span>}
                                            {d.description && <span>•</span>}
                                            <span>
                                                {new Date(d.date).toLocaleDateString("en-IN", {
                                                    day: "numeric",
                                                    month: "numeric",
                                                    year: "numeric",
                                                })}
                                            </span>
                                        </div>
                                        {d.paymentMethod && (
                                            <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 uppercase font-bold tracking-tight">
                                                {d.paymentMethod}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-0 border-gray-100 dark:border-gray-700">
                                    <span className={`text-xl font-extrabold ${activeTab === "pending" ? labels.amountColorPending : labels.amountColorDebt}`}>
                                        ₹{Number(d.amount).toLocaleString()}
                                    </span>

                                    <div className="flex items-center gap-2">
                                        <Button variant="ghost" size="icon" className="text-gray-400 hover:text-blue-600 sm:w-8 sm:h-8" onClick={() => handleEdit(d)}>
                                            <Pencil className="w-4 h-4" />
                                        </Button>

                                        <button
                                            onClick={() => handleSettle(d)}
                                            className={`text-sm font-bold px-3 py-1.5 rounded-lg transition-colors border ${activeTab === "pending"
                                                ? `${labels.settleColorPending} border-purple-100 dark:border-purple-800`
                                                : "text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 border-red-100 dark:border-red-800"
                                                }`}
                                        >
                                            {labels.settleText}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </Card>

            {/* Settled/Paid List */}
            {settledDues.length > 0 && (
                <>
                    <h3 className="text-lg font-semibold text-gray-600 dark:text-gray-400 mt-6">
                        {isEmployee ? "Paid Off" : "Settled"}
                    </h3>
                    <Card className="p-4 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 shadow-lg opacity-70">
                        <div className="space-y-2">
                            {settledDues.map((d) => (
                                <div
                                    key={d._id}
                                    className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-gray-700"
                                >
                                    <div className="flex items-center gap-3">
                                        <Check className="w-5 h-5 text-green-500" />
                                        <div>
                                            <p className="font-medium text-gray-600 dark:text-gray-400 line-through">{d.personName}</p>
                                            <p className="text-xs text-gray-400">{d.description}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-gray-500 line-through">₹{Number(d.amount).toLocaleString()}</span>
                                        <Button variant="ghost" size="icon" className="text-gray-400 hover:text-red-600" onClick={() => handleDelete(d._id)}>
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                </>
            )}

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 flex items-start justify-center z-50 p-4 backdrop-blur-sm overflow-y-auto">
                    <Card className="w-full max-w-md bg-white dark:bg-gray-800 p-6 shadow-2xl relative my-auto">
                        <button
                            onClick={() => {
                                setShowModal(false);
                                resetForm();
                            }}
                            className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <h3 className="text-xl font-bold mb-5 text-gray-900 dark:text-white">
                            {editingDue ? "Edit" : "Add"} {activeTab === "pending" ? labels.modalPending : labels.modalDebt}
                        </h3>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <Label className="dark:text-gray-300">{labels.nameLabel}</Label>
                                <Input
                                    placeholder={labels.namePlaceholder}
                                    value={personName}
                                    onChange={(e) => setPersonName(e.target.value)}
                                    className="mt-1 dark:bg-gray-700 dark:text-white"
                                    required
                                />
                            </div>
                            <div>
                                <Label className="dark:text-gray-300">{labels.descLabel}</Label>
                                <Input
                                    placeholder={labels.descPlaceholder}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="mt-1 dark:bg-gray-700 dark:text-white"
                                />
                            </div>
                            <div>
                                <Label className="dark:text-gray-300">{isEmployee ? "EMI Amount (₹)" : "Amount (₹)"}</Label>
                                <Input
                                    type="number"
                                    placeholder="0"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    className="mt-1 text-xl dark:bg-gray-700 dark:text-white"
                                    required
                                    min={1}
                                />
                            </div>
                            <div>
                                <Label className="dark:text-gray-300">{isEmployee ? "EMI Date" : "Date"}</Label>
                                <Input
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                    className="mt-1 dark:bg-gray-700 dark:text-white"
                                    required
                                />
                            </div>

                            {/* Payment Method (Optional) */}
                            <div>
                                <Label className="dark:text-gray-300">Payment Method <span className="text-gray-400 font-normal">(optional)</span></Label>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-1">
                                    {[
                                        { value: "cash", label: "Cash", icon: WalletIcon },
                                        { value: "upi", label: "UPI", icon: Smartphone },
                                        { value: "card", label: "Card", icon: CreditCard },
                                    ].map((pm) => {
                                        const Icon = pm.icon;
                                        const isSelected = paymentMethod === pm.value;
                                        return (
                                            <button
                                                key={pm.value}
                                                type="button"
                                                onClick={() => setPaymentMethod(isSelected ? "" : pm.value)}
                                                className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border-2 transition-all text-sm font-semibold
                                                    ${isSelected
                                                        ? labels.paymentSelected
                                                        : "border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-500"
                                                    }`}
                                            >
                                                <Icon className="w-4 h-4" />
                                                {pm.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button
                                    type="submit"
                                    className={`flex-1 h-12 rounded-xl text-white font-bold transition-all ${activeTab === "pending" ? labels.btnPending : labels.btnDebt}`}
                                >
                                    {editingDue ? "Save Changes" : "Add Entry"}
                                </button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        setShowModal(false);
                                        resetForm();
                                    }}
                                    className="h-12 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                                >
                                    Cancel
                                </Button>
                            </div>
                        </form>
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
