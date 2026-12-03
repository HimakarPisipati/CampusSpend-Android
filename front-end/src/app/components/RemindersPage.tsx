import { useEffect, useMemo, useState } from "react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
    Bell, Plus, X, Trash2, CalendarDays, RefreshCcw,
    ChevronLeft, ChevronRight, CheckCircle2, Clock, AlertCircle,
} from "lucide-react";
import { getReminders, addReminder, updateReminder, deleteReminder } from "../../api/services";
import { LocalNotifications } from '@capacitor/local-notifications';
import { toast } from "sonner";
import { CustomModal } from "./CustomModal";
import { CenteredToast } from "./CenteredToast";

// ✅ Matches the production backend's mapReminder() output
type Reminder = {
    _id: string;
    user: string;
    title: string;
    amount: number;
    description: string;
    reminderDate: string;      // reminder_date from DB
    isRecurring: boolean;      // is_recurring from DB
    isPaid: boolean;           // is_paid from DB
    lastNotifiedAt: string | null;
    createdAt: string;
};

export function RemindersPage() {
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);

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

    // Calendar state
    const today = new Date();
    const [calendarDate, setCalendarDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

    // Form state
    const [title, setTitle] = useState("");
    const [amount, setAmount] = useState("");
    const [description, setDescription] = useState("");
    const [reminderDate, setReminderDate] = useState(today.toISOString().split("T")[0]);
    const [isRecurring, setIsRecurring] = useState(false);

    const loadReminders = async () => {
        try {
            setLoading(true);
            const res = await getReminders();
            setReminders(Array.isArray(res.data) ? res.data : []);
        } catch (err: any) {
            console.error("Load reminders error:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadReminders();
        
        const requestPermissions = async () => {
            try {
                if (typeof window !== "undefined") {
                   await LocalNotifications.requestPermissions();
                }
            } catch (e) {
                console.error("Local notifications permission error", e);
            }
        };
        requestPermissions();
    }, []);

    // ✅ Re-schedule local notifications for existing unpaid reminders on mount
    // This handles app kill/restart scenarios where scheduled notifications are lost
    useEffect(() => {
        const rescheduleReminders = async () => {
            if (reminders.length === 0) return;
            
            try {
                const permStatus = await LocalNotifications.checkPermissions();
                if (permStatus.display !== 'granted') {
                    const req = await LocalNotifications.requestPermissions();
                    if (req.display !== 'granted') return;
                }

                const now = new Date();
                const upcomingUnpaid = reminders.filter(
                    r => !r.isPaid && new Date(r.reminderDate) > now
                );

                for (const r of upcomingUnpaid) {
                    const date = new Date(r.reminderDate);
                    // Set notification for 9:00 AM on the reminder day
                    date.setHours(9, 0, 0, 0);

                    // Skip if the notification time has already passed
                    if (date <= now) continue;

                    // Generate a stable numeric ID from the reminder ID
                    const notificationId = Math.abs(
                        r._id.split('').reduce((a: number, b: string) => {
                            a = ((a << 5) - a) + b.charCodeAt(0);
                            return a & a;
                        }, 0)
                    ) % 100000;

                    await LocalNotifications.schedule({
                        notifications: [
                            {
                                title: `Reminder: ${r.title}`,
                                body: `You have a pending reminder to pay ₹${r.amount} for ${r.title}.`,
                                id: notificationId,
                                schedule: { at: date, allowWhileIdle: true },
                                channelId: 'reminder_alerts',
                            }
                        ]
                    });
                }
                console.log(`[Reminders] Re-scheduled ${upcomingUnpaid.length} upcoming reminder notifications`);
            } catch (e) {
                console.error("Error re-scheduling reminder notifications", e);
            }
        };

        rescheduleReminders();
    }, [reminders]);

    // ——— Stats ———
    const now = new Date();
    const upcoming = useMemo(
        () => reminders.filter((r) => !r.isPaid && new Date(r.reminderDate) >= now),
        [reminders]
    );
    const overdue = useMemo(
        () => reminders.filter((r) => !r.isPaid && new Date(r.reminderDate) < now),
        [reminders]
    );
    const paid = useMemo(() => reminders.filter((r) => r.isPaid), [reminders]);

    // ——— Calendar helpers ———
    const calYear = calendarDate.getFullYear();
    const calMonth = calendarDate.getMonth();
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const monthName = calendarDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

    const reminderDays = useMemo(() => {
        const days = new Set<number>();
        reminders.forEach((r) => {
            const d = new Date(r.reminderDate);
            // 1. Direct match
            if (d.getFullYear() === calYear && d.getMonth() === calMonth) {
                days.add(d.getDate());
            } 
            // 2. Recurring match (if started before this month)
            else if (r.isRecurring) {
                const startDate = new Date(r.reminderDate);
                if (startDate < new Date(calYear, calMonth + 1, 1)) {
                    days.add(startDate.getDate());
                }
            }
        });
        return days;
    }, [reminders, calYear, calMonth]);

    const todayDay = today.getDate();
    const isCurrentMonth = today.getFullYear() === calYear && today.getMonth() === calMonth;

    // ——— Panel: reminders for selected calendar month ———
    const panelReminders = useMemo(() => {
        return reminders
            .flatMap((r) => {
                const d = new Date(r.reminderDate);
                // 1. Direct match
                if (d.getFullYear() === calYear && d.getMonth() === calMonth) {
                    return [r];
                }

                // 2. Recurring projection: if it started before this month, show it in THIS month too
                if (r.isRecurring) {
                    const startDate = new Date(r.reminderDate);
                    const viewMonthStart = new Date(calYear, calMonth, 1);
                    
                    // If the reminder date is in the past relative to the viewed month
                    if (startDate < viewMonthStart) {
                        // Project it to the viewed month
                        const projectedDate = new Date(calYear, calMonth, startDate.getDate());
                        return [{
                            ...r,
                            reminderDate: projectedDate.toISOString(),
                            isProjected: true // Internal flag for UI if needed
                        }];
                    }
                }
                return [];
            })
            .sort((a, b) => new Date(a.reminderDate).getTime() - new Date(b.reminderDate).getTime());
    }, [reminders, calYear, calMonth]);

    const resetForm = () => {
        setTitle("");
        setAmount("");
        setDescription("");
        setReminderDate(today.toISOString().split("T")[0]);
        setIsRecurring(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setSubmitting(true);
            // ✅ Field names match production backend's addReminder()
            await addReminder({
                title,
                amount: Number(amount),
                description,
                reminderDate,
                isRecurring,
            });

            // Schedule Local Notification
            try {
                const date = new Date(reminderDate);
                // Set notification for 9:00 AM on the reminder day
                date.setHours(9, 0, 0, 0);

                // If time has already passed today, schedule it for 1 minute from now
                if (date < new Date()) {
                    date.setTime(new Date().getTime() + 60000); 
                }

                await LocalNotifications.schedule({
                    notifications: [
                        {
                            title: `Reminder: ${title}`,
                            body: `You have a pending reminder to pay ₹${amount} for ${title}.`,
                            id: new Date().getTime() % 100000,
                            schedule: { at: date, allowWhileIdle: true },
                        }
                    ]
                });
            } catch (e) {
                console.error("Local notification schedule error", e);
            }

            setShowModal(false);
            resetForm();
            await loadReminders();

            // ✅ Sleek Success Notification
            toast.custom((t) => (
                <CenteredToast 
                    title="Reminder Set ✅"
                    description="Your reminder was successfully created and scheduled."
                    icon={<Bell className="w-8 h-8" />}
                    type="success"
                    onClose={() => toast.dismiss(t)}
                />
            ), { duration: 2500 });
        } catch (err: any) {
            toast.error(err?.response?.data?.message || "Failed to create reminder ❌");
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ Field names match production backend's updateReminder()
    const handleMarkPaid = async (r: Reminder) => {
        if (r.isPaid) return;
        try {
            await updateReminder(r._id, { isPaid: true, isRecurring: r.isRecurring });
            await loadReminders();
            
            // ✅ Sleek Success Notification
            toast.custom((t) => (
                <CenteredToast 
                    title="Payment Recorded ✅"
                    description="Reminder marked as paid successfully!"
                    icon={<CheckCircle2 className="w-8 h-8" />}
                    type="success"
                    onClose={() => toast.dismiss(t)}
                />
            ), { duration: 2500 });
        } catch (err: any) {
            toast.error(err?.response?.data?.message || "Failed to update ❌");
        }
    };

    const handleDelete = async (id: string) => {
        setModalConfig({
            isOpen: true,
            type: 'danger',
            title: 'Are you sure?',
            message: 'This action will permanently delete this reminder. This cannot be undone.',
            confirmText: 'Delete',
            showCancel: true,
            onConfirm: async () => {
                try {
                    setModalConfig(prev => ({ ...prev, isOpen: false }));
                    setReminders((prev) => prev.filter((r) => r._id !== id));
                    await deleteReminder(id);

                } catch (err: any) {
                    toast.error(err?.response?.data?.message || "Failed to delete ❌");
                    loadReminders();
                }
            }
        });
    };

    const formatDate = (dateStr: string) => {
        const d = new Date(dateStr);
        return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    };

    return (
        <div className="space-y-6">
            {/* ——— Page Header ——— */}
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--accent)] to-blue-500 flex items-center justify-center">
                        <CalendarDays className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Reminders</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {upcoming.length} upcoming
                            {overdue.length > 0 && (
                                <span className="ml-2 text-red-500">• {overdue.length} overdue</span>
                            )}
                        </p>
                    </div>
                </div>
                <Button
                    onClick={() => { resetForm(); setShowModal(true); }}
                    className="bg-gradient-to-r from-[var(--accent)] to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Reminder
                </Button>
            </div>

            {/* ——— Stats Cards ——— */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="p-4 sm:p-5 bg-gradient-to-br from-[var(--accent)] to-blue-500 border-0 shadow-lg text-white">
                    <div className="flex items-center gap-2 mb-3">
                        <Bell className="w-4 h-4 opacity-80" />
                        <span className="text-xs font-semibold uppercase tracking-wider opacity-80">Upcoming</span>
                    </div>
                    <p className="text-3xl sm:text-4xl font-bold">{upcoming.length}</p>
                </Card>
                <Card className="p-4 sm:p-5 bg-gradient-to-br from-orange-500 to-red-500 border-0 shadow-lg text-white">
                    <div className="flex items-center gap-2 mb-3">
                        <AlertCircle className="w-4 h-4 opacity-80" />
                        <span className="text-xs font-semibold uppercase tracking-wider opacity-80">Overdue</span>
                    </div>
                    <p className="text-3xl sm:text-4xl font-bold">{overdue.length}</p>
                </Card>
                <Card className="p-4 sm:p-5 bg-gradient-to-br from-green-500 to-emerald-500 border-0 shadow-lg text-white">
                    <div className="flex items-center gap-2 mb-3">
                        <CheckCircle2 className="w-4 h-4 opacity-80" />
                        <span className="text-xs font-semibold uppercase tracking-wider opacity-80">Paid</span>
                    </div>
                    <p className="text-3xl sm:text-4xl font-bold">{paid.length}</p>
                </Card>
            </div>

            {/* ——— Calendar + Side Panel ——— */}
            <div className="grid lg:grid-cols-2 gap-6">
                {/* Calendar */}
                <Card className="p-5 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg">
                    <div className="flex items-center justify-between mb-4">
                        <button
                            onClick={() => setCalendarDate(new Date(calYear, calMonth - 1, 1))}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <h3 className="text-base font-bold text-gray-900 dark:text-white">{monthName}</h3>
                        <button
                            onClick={() => setCalendarDate(new Date(calYear, calMonth + 1, 1))}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Day labels */}
                    <div className="grid grid-cols-7 mb-2">
                        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                            <div key={d} className="text-center text-xs font-semibold text-gray-400 dark:text-gray-500 py-1">
                                {d}
                            </div>
                        ))}
                    </div>

                    {/* Day grid */}
                    <div className="grid grid-cols-7 gap-0.5">
                        {Array.from({ length: firstDay }).map((_, i) => (
                            <div key={`empty-${i}`} />
                        ))}
                        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                            const hasReminder = reminderDays.has(day);
                            const isToday = isCurrentMonth && day === todayDay;
                            return (
                                <div
                                    key={day}
                                    className={`relative flex flex-col items-center justify-center h-10 w-full rounded-lg text-sm font-medium transition-colors
                                        ${isToday
                                            ? "bg-gradient-to-br from-[var(--accent)] to-blue-500 text-white"
                                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                                        }`}
                                >
                                    {day}
                                    {hasReminder && (
                                        <span className={`absolute bottom-1 w-1.5 h-1.5 rounded-full ${isToday ? "bg-white" : "bg-purple-500"}`} />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </Card>

                {/* Upcoming Reminders Panel */}
                <Card className="p-5 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
                        {monthName} Reminders
                    </h3>

                    {loading ? (
                        <div className="flex items-center justify-center h-40">
                            <p className="text-gray-400 dark:text-gray-500">Loading...</p>
                        </div>
                    ) : panelReminders.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-40 gap-3">
                            <CalendarDays className="w-12 h-12 text-gray-300 dark:text-gray-600" />
                            <p className="text-gray-500 dark:text-gray-400 font-medium">No upcoming reminders</p>
                            <p className="text-sm text-gray-400 dark:text-gray-500">Click '+ Add Reminder' to get started.</p>
                        </div>
                    ) : (
                        <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                            {panelReminders.map((r) => {
                                const isOverdue = !r.isPaid && new Date(r.reminderDate) < now;
                                return (
                                    <div
                                        key={r._id}
                                        className={`flex flex-col xs:flex-row items-start xs:items-center justify-between p-3 rounded-xl border transition-colors gap-2
                                            ${r.isPaid
                                                ? "border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 opacity-70"
                                                : isOverdue
                                                ? "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20"
                                                : "border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                                            }`}
                                    >
                                        <div className="flex items-center gap-3 flex-1 min-w-0 w-full">
                                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0
                                                ${r.isPaid ? "bg-green-100 dark:bg-green-900/30" : isOverdue ? "bg-red-100 dark:bg-red-900/30" : "bg-purple-100 dark:bg-purple-900/30"}`}>
                                                {r.isPaid ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : isOverdue ? <AlertCircle className="w-5 h-5 text-red-500" /> : <Clock className="w-5 h-5 text-[var(--accent)]" />}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className={`font-semibold text-sm truncate ${r.isPaid ? "text-gray-400 dark:text-gray-500 line-through" : "text-gray-900 dark:text-white"}`}>
                                                    {r.title}
                                                </p>
                                                <div className="flex items-center gap-2 text-[10px] sm:text-xs text-gray-500 dark:text-gray-400">
                                                    <span>{formatDate(r.reminderDate)}</span>
                                                    {r.isRecurring && (
                                                        <span className="flex items-center gap-0.5 text-[var(--accent)]">
                                                            <RefreshCcw className="w-3 h-3" /> Monthly
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between xs:justify-end gap-2 w-full xs:w-auto shrink-0 border-t xs:border-0 border-gray-100 dark:border-gray-700 pt-2 xs:pt-0">
                                            <span className={`text-sm font-bold ${r.isPaid ? "text-gray-400 line-through" : "text-gray-900 dark:text-white"}`}>
                                                ₹{Number(r.amount).toLocaleString()}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                {!r.isPaid && (
                                                    <button
                                                        onClick={() => handleMarkPaid(r)}
                                                        className="text-[10px] font-semibold text-[var(--accent)] dark:text-[var(--accent)] hover:bg-purple-50 dark:hover:bg-purple-900/20 px-2 py-1 rounded-lg transition-colors border border-purple-100 dark:border-purple-800"
                                                    >
                                                        Paid
                                                    </button>
                                                )}
                                                <button onClick={() => handleDelete(r._id)} className="text-gray-400 hover:text-red-500 p-1 transition-colors">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </Card>
            </div>

            {/* ——— All Reminders List ——— */}
            {!loading && reminders.length > 0 && (
                <Card className="p-5 bg-white/80 dark:bg-gray-800 backdrop-blur-sm border-0 shadow-lg">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
                        All Reminders
                    </h3>
                    <div className="space-y-3">
                        {reminders.map((r) => {
                            const isOverdue = !r.isPaid && new Date(r.reminderDate) < now;
                            return (
                                <div
                                    key={r._id}
                                    className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border transition-colors gap-4
                                        ${r.isPaid
                                            ? "border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/10 opacity-60"
                                            : isOverdue
                                            ? "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/10"
                                            : "border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                                        }`}
                                >
                                    <div className="flex items-center gap-4 flex-1 min-w-0 w-full">
                                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0
                                            ${r.isPaid ? "bg-green-100 dark:bg-green-900/30" : isOverdue ? "bg-red-100 dark:bg-red-900/30" : "bg-purple-100 dark:bg-purple-900/30"}`}>
                                            {r.isPaid ? <CheckCircle2 className="w-6 h-6 text-green-500" /> : isOverdue ? <AlertCircle className="w-6 h-6 text-red-500" /> : <Bell className="w-6 h-6 text-[var(--accent)]" />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className={`font-semibold text-gray-900 dark:text-white truncate ${r.isPaid ? "line-through opacity-60" : ""}`}>
                                                {r.title}
                                            </p>
                                            <div className="flex flex-wrap items-center gap-x-2 text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                                                {r.description && <span className="truncate max-w-[120px] sm:max-w-[160px]">{r.description}</span>}
                                                {r.description && <span>•</span>}
                                                <span>{formatDate(r.reminderDate)}</span>
                                                {r.isRecurring && (
                                                    <span className="flex items-center gap-0.5 text-[var(--accent)] text-xs font-medium">
                                                        <RefreshCcw className="w-3 h-3" /> Recurring
                                                    </span>
                                                )}
                                                {isOverdue && !r.isPaid && (
                                                    <span className="text-xs font-semibold text-red-500 bg-red-100 dark:bg-red-900/30 px-1.5 py-0.5 rounded-full">
                                                        Overdue
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto mt-2 sm:mt-0 pt-3 sm:pt-0 border-t sm:border-0 border-gray-100 dark:border-gray-700">
                                        <span className={`text-lg font-bold ${r.isPaid ? "text-gray-400 line-through" : "text-gray-900 dark:text-white"}`}>
                                            ₹{Number(r.amount).toLocaleString()}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            {!r.isPaid && (
                                                <button
                                                    onClick={() => handleMarkPaid(r)}
                                                    className="text-sm font-semibold text-[var(--accent)] dark:text-[var(--accent)] hover:bg-purple-50 dark:hover:bg-purple-900/20 px-3 py-1.5 rounded-lg transition-colors border border-purple-200 dark:border-purple-800"
                                                >
                                                    Mark Paid
                                                </button>
                                            )}
                                            <button onClick={() => handleDelete(r._id)} className="text-gray-400 hover:text-red-500 p-1 transition-colors">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Card>
            )}

            {/* ——— New Reminder Modal ——— */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <Card className="w-full max-w-md bg-white dark:bg-gray-800 p-6 shadow-2xl relative">
                        <button
                            onClick={() => { setShowModal(false); resetForm(); }}
                            className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--accent)] to-blue-500 flex items-center justify-center">
                                <CalendarDays className="w-5 h-5 text-white" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white">New Reminder</h3>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Title */}
                            <div>
                                <Label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                    Reminder Title <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    placeholder="e.g. Electricity Bill, Rent, Netflix"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    className="mt-1 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                                    required
                                />
                            </div>

                            {/* Amount */}
                            <div>
                                <Label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                    <span className="mr-1">₹</span>Amount <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    type="number"
                                    placeholder="0"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    className="mt-1 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                                    required
                                    min={1}
                                />
                            </div>

                            {/* Description */}
                            <div>
                                <Label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                    Description <span className="text-gray-400 font-normal">(optional)</span>
                                </Label>
                                <Input
                                    placeholder="e.g. Monthly rent for hostel room"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="mt-1 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                                />
                            </div>

                            {/* Reminder Date */}
                            <div>
                                <Label className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                                    <CalendarDays className="w-4 h-4" />
                                    Reminder Date <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    type="date"
                                    value={reminderDate}
                                    onChange={(e) => setReminderDate(e.target.value)}
                                    className="mt-1 dark:bg-gray-700 dark:text-white dark:border-gray-600"
                                    required
                                />
                            </div>

                            {/* Repeat Monthly Toggle */}
                            <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50">
                                <div className="flex items-center gap-3">
                                    <RefreshCcw className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900 dark:text-white">Repeat Monthly</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Auto-renew reminder every month on this date</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsRecurring((prev) => !prev)}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none
                                        ${isRecurring ? "bg-gradient-to-r from-[var(--accent)] to-blue-500" : "bg-gray-300 dark:bg-gray-600"}`}
                                >
                                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform ${isRecurring ? "translate-x-6" : "translate-x-1"}`} />
                                </button>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-2">
                                <Button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex-1 h-12 bg-gradient-to-r from-[var(--accent)] to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold disabled:opacity-70"
                                >
                                    {submitting ? "Creating..." : "Create Reminder"}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => { setShowModal(false); resetForm(); }}
                                    className="h-12 px-6 dark:bg-gray-700 dark:text-white dark:border-gray-600"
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
