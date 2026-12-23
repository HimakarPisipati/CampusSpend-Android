import { useState, useEffect, useMemo } from "react";
import {
  CalendarHeart,
  Plus,
  ArrowLeft,
  Trash2,
  Edit2,
  Phone,
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  X,
  Sparkles,
  Wallet,
  Cake,
  Gem,
  Plane,
  PartyPopper,
  ListChecks,
  History,
  PieChart as PieChartIcon,
  Receipt,
} from "lucide-react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
} from "recharts";
import {
  getEvents,
  createEvent,
  getEventById,
  updateEvent,
  deleteEvent,
  addEventItem,
  updateEventItem,
  deleteEventItem,
  payEventItem,
} from "../../api/services";
import { queryClient } from "../lib/queryClient";
import { getCurrencySymbol } from "../../utils/currency";

interface EventsPageProps {
  userMode?: string;
}

const CHART_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

const EVENT_TYPES = [
  { id: "birthday", label: "Birthday", icon: Cake, preview: "Cake, Venue, Decorations" },
  { id: "marriage", label: "Marriage / Wedding", icon: Gem, preview: "Venue, Catering, Photography, Decor, Invitations, Clothing" },
  { id: "trip", label: "Trip / Travel", icon: Plane, preview: "Transport, Hotel / Stay, Food & Dining" },
  { id: "fest", label: "College Fest", icon: PartyPopper, preview: "Stage & Sound, Prizes, Refreshments" },
  { id: "other", label: "Custom Event", icon: CalendarHeart, preview: "Start with a clean slate" },
];

function getEventIcon(type: string) {
  const found = EVENT_TYPES.find((t) => t.id === type);
  return found ? found.icon : CalendarHeart;
}

function getDaysLeftText(dateStr?: string) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diff = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const formatted = target.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  if (diff > 0) return `${formatted} • ${diff} days left`;
  if (diff === 0) return `${formatted} • Today`;
  return `${formatted} • ${Math.abs(diff)} days ago`;
}

export function EventsPage({ userMode = "student" }: EventsPageProps) {
  const isEmployee = userMode === "employee";
  const accentBg = isEmployee
    ? "bg-blue-600 hover:bg-blue-700 text-white"
    : "bg-gradient-to-r from-[var(--accent)] to-[var(--accent-border)] hover:opacity-95 text-white";
  const accentText = isEmployee ? "text-blue-600 dark:text-blue-400" : "text-[var(--accent)]";
  const accentBadge = isEmployee
    ? "bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30"
    : "bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent-border)]/30";
  const currency = getCurrencySymbol();

  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "upcoming" | "active" | "completed">("all");
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [eventDetail, setEventDetail] = useState<any | null>(null);
  const [detailTab, setDetailTab] = useState<"items" | "breakdown" | "payments">("items");
  const [itemFilter, setItemFilter] = useState<"all" | "unpaid" | "partial" | "paid">("all");

  // Create / Edit Event Modal
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any | null>(null);
  const [evName, setEvName] = useState("");
  const [evType, setEvType] = useState("marriage");
  const [evDate, setEvDate] = useState("");
  const [evBudget, setEvBudget] = useState("");
  const [evStatus, setEvStatus] = useState("active");
  const [usePresets, setUsePresets] = useState(true);

  // Add / Edit Item Modal
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [itemTitle, setItemTitle] = useState("");
  const [itemCategory, setItemCategory] = useState("General");
  const [itemVendor, setItemVendor] = useState("");
  const [itemPhone, setItemPhone] = useState("");
  const [itemCost, setItemCost] = useState("");
  const [itemDueDate, setItemDueDate] = useState("");

  // Pay Modal
  const [payingItem, setPayingItem] = useState<any | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState("UPI");
  const [syncTx, setSyncTx] = useState(true);

  // Confirm Delete Modal
  const [confirmAction, setConfirmAction] = useState<{ title: string; onConfirm: () => void } | null>(null);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const res = await getEvents();
      const list = (res.data || []).map((ev: any) => ({
        ...ev,
        id: ev.id ?? ev._id,
        totalBudget: Number(ev.totalBudget ?? ev.total_budget ?? 0),
        totalPaid: Number(ev.totalPaid ?? ev.total_paid ?? 0),
        remainingDues: Number(ev.remainingDues ?? ev.remaining_dues ?? 0),
        totalEstimated: Number(ev.totalEstimated ?? ev.total_estimated ?? 0),
      }));
      setEvents(list);
    } catch {
      toast.error("Failed to load events");
    } finally {
      setLoading(false);
    }
  };

  const loadEventDetail = async (id: number) => {
    try {
      const res = await getEventById(id);
      const data = res.data;
      if (data?.event) {
        const ev = data.event;
        const s = data.summary || {};
        setEventDetail({
          ...ev,
          ...data,
          id: ev.id ?? ev._id ?? id,
          totalBudget: Number(data.totalBudget ?? s.totalBudget ?? ev.totalBudget ?? ev.total_budget ?? 0),
          totalPaid: Number(data.totalPaid ?? s.totalPaid ?? ev.totalPaid ?? ev.total_paid ?? 0),
          remainingDues: Number(data.remainingDues ?? s.remainingDues ?? ev.remainingDues ?? ev.remaining_dues ?? 0),
          totalEstimated: Number(data.totalEstimated ?? s.totalEstimated ?? ev.totalEstimated ?? ev.total_estimated ?? 0),
        });
      } else {
        setEventDetail({
          ...data,
          id: data?.id ?? data?._id ?? id,
          totalBudget: Number(data?.totalBudget ?? data?.total_budget ?? 0),
          totalPaid: Number(data?.totalPaid ?? data?.total_paid ?? 0),
          remainingDues: Number(data?.remainingDues ?? data?.remaining_dues ?? 0),
          totalEstimated: Number(data?.totalEstimated ?? data?.total_estimated ?? 0),
        });
      }
    } catch {
      toast.error("Failed to load event details");
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId !== null) {
      loadEventDetail(selectedEventId);
    } else {
      setEventDetail(null);
    }
  }, [selectedEventId]);

  const filteredEvents = useMemo(() => {
    if (filter === "all") return events;
    return events.filter((e) => (e.status || "upcoming") === filter);
  }, [events, filter]);

  const totals = useMemo(() => {
    const activeCount = events.filter((e) => e.status !== "completed").length;
    const totalBudget = events.reduce((s, e) => s + Number(e.totalBudget || 0), 0);
    const totalDues = events.reduce((s, e) => s + Number(e.remainingDues || 0), 0);
    return { activeCount, totalBudget, totalDues };
  }, [events]);

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evName.trim()) {
      toast.error("Event name is required");
      return;
    }
    try {
      if (editingEvent) {
        await updateEvent((editingEvent.id ?? editingEvent._id), {
          name: evName.trim(),
          eventType: evType,
          event_type: evType,
          eventDate: evDate || null,
          event_date: evDate || null,
          totalBudget: Number(evBudget || 0),
          total_budget: Number(evBudget || 0),
          status: evStatus,
        });
        toast.success("Event updated");
        if (selectedEventId === (editingEvent.id ?? editingEvent._id)) loadEventDetail((editingEvent.id ?? editingEvent._id));
      } else {
        await createEvent({
          name: evName.trim(),
          eventType: evType,
          event_type: evType,
          eventDate: evDate || null,
          event_date: evDate || null,
          totalBudget: Number(evBudget || 0),
          total_budget: Number(evBudget || 0),
          status: evStatus,
          usePresets: false,
          use_presets: false,
        });
        toast.success("Event created");
      }
      setShowEventModal(false);
      setEditingEvent(null);
      loadEvents();
    } catch {
      toast.error("Failed to save event");
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemTitle.trim() || !selectedEventId) return;
    try {
      const payload = {
        title: itemTitle.trim(),
        category: itemCategory || "General",
        vendorName: itemVendor.trim(),
        vendor_name: itemVendor.trim(),
        vendorPhone: itemPhone.trim(),
        vendor_phone: itemPhone.trim(),
        estimatedCost: Number(itemCost || 0),
        estimated_cost: Number(itemCost || 0),
        dueDate: itemDueDate || null,
        due_date: itemDueDate || null,
      };
      if (editingItem) {
        await updateEventItem((editing(item.id ?? item._id) ?? editingItem._id), payload);
        toast.success("Item updated");
      } else {
        await addEventItem(selectedEventId, payload);
        toast.success("Item added");
      }
      setShowItemModal(false);
      setEditingItem(null);
      loadEventDetail(selectedEventId);
      loadEvents();
    } catch {
      toast.error("Failed to save item");
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingItem || !selectedEventId) return;
    const amt = Number(payAmount || 0);
    if (amt <= 0) {
      toast.error("Enter a valid payment amount");
      return;
    }
    try {
      await payEventItem((payingItem.id ?? payingItem._id), {
        amount: amt,
        paymentMode: payMode,
        payment_mode: payMode,
        syncToTransactions: syncTx,
        sync_to_transactions: syncTx,
      });
      toast.success("Payment recorded");
      if (syncTx) {
        queryClient.invalidateQueries();
      }
      setPayingItem(null);
      loadEventDetail(selectedEventId);
      loadEvents();
    } catch {
      toast.error("Failed to record payment");
    }
  };

  const openCreateEvent = () => {
    setEditingEvent(null);
    setEvName("");
    setEvType("marriage");
    setEvDate("");
    setEvBudget("");
    setEvStatus("active");
    setUsePresets(true);
    setShowEventModal(true);
  };

  const openEditEvent = (ev: any) => {
    setEditingEvent(ev);
    setEvName(ev.name || "");
    setEvType(ev.event_type ?? ev.eventType ?? "other");
    const d = ev.event_date ?? ev.eventDate;
    setEvDate(d ? String(d).split("T")[0] : "");
    setEvBudget(String(ev.total_budget ?? ev.totalBudget ?? ""));
    setEvStatus(ev.status || "upcoming");
    setShowEventModal(true);
  };

  const openAddItem = () => {
    setEditingItem(null);
    setItemTitle("");
    setItemCategory("General");
    setItemVendor("");
    setItemPhone("");
    setItemCost("");
    setItemDueDate("");
    setShowItemModal(true);
  };

  const openEditItem = (item: any) => {
    setEditingItem(item);
    setItemTitle(item.title || "");
    setItemCategory(item.category || "General");
    setItemVendor(item.vendor_name ?? item.vendorName ?? "");
    setItemPhone(item.vendor_phone ?? item.vendorPhone ?? "");
    setItemCost(String(item.estimated_cost ?? item.estimatedCost ?? ""));
    const d = item.due_date ?? item.dueDate;
    setItemDueDate(d ? String(d).split("T")[0] : "");
    setShowItemModal(true);
  };

  const selectedTypeObj = EVENT_TYPES.find((t) => t.id === evType) || EVENT_TYPES[4];

  // --- DETAIL VIEW (/events/:id) ---
  if (selectedEventId !== null && eventDetail) {
    const items = eventDetail.items || [];
    const baseItems =
      itemFilter === "all" ? items : items.filter((i: any) => (i.status || "unpaid") === itemFilter);
    const filteredItems = [...baseItems].sort((a: any, b: any) => {
      const aPaid = a.status === "paid" ? 1 : 0;
      const bPaid = b.status === "paid" ? 1 : 0;
      return aPaid - bPaid;
    });
    const payments = eventDetail.payments || [];
    const unpaidCount = items.filter((i: any) => i.status !== "paid").length;
    const computedEstimated = items.reduce(
      (s: number, i: any) => s + Number(i.estimated_cost ?? i.estimatedCost ?? 0),
      0
    );
    const computedPaid = items.reduce(
      (s: number, i: any) => s + Number(i.paid_amount ?? i.paidAmount ?? 0),
      0
    );
    const computedRemaining = items.reduce(
      (s: number, i: any) =>
        s + Math.max(0, Number(i.estimated_cost ?? i.estimatedCost ?? 0) - Number(i.paid_amount ?? i.paidAmount ?? 0)),
      0
    );
    const displayPaid = items.length > 0 ? computedPaid : Number(eventDetail.totalPaid || 0);
    const displayRemaining = items.length > 0 ? computedRemaining : Number(eventDetail.remainingDues || 0);
    const displayEstimated = items.length > 0 ? computedEstimated : Number(eventDetail.totalEstimated || 0);
    const budgetPct =
      Number(eventDetail.totalBudget) > 0
        ? Math.round((displayPaid / Number(eventDetail.totalBudget)) * 100)
        : 0;
    const EvIcon = getEventIcon(eventDetail.event_type);

    const categoryMap: Record<string, number> = {};
    items.forEach((i: any) => {
      const cat = i.category || "General";
      categoryMap[cat] = (categoryMap[cat] || 0) + Number(i.estimated_cost || 0);
    });
    const chartData = Object.entries(categoryMap).map(([name, value]) => ({ name, value }));

    return (
      <div className="space-y-4 pt-2 pb-28">
        {/* Back Link */}
        <button
          type="button"
          onClick={() => setSelectedEventId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Events
        </button>

        {/* Event Header */}
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${accentBadge}`}>
              <EvIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white truncate">
                  {eventDetail.name}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 capitalize">
                  {eventDetail.event_type || "Event"}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${accentBadge}`}>
                  {eventDetail.status || "active"}
                </span>
              </div>
              {eventDetail.event_date && (
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{getDaysLeftText(eventDetail.event_date)}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openEditEvent(eventDetail)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Edit2 className="w-3.5 h-3.5" /> Edit Event
            </button>
            <button
              type="button"
              onClick={() =>
                setConfirmAction({
                  title: `Delete "${eventDetail.name}"?`,
                  onConfirm: async () => {
                    await deleteEvent((eventDetail.id ?? eventDetail._id));
                    toast.success("Event deleted");
                    setSelectedEventId(null);
                    loadEvents();
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Event
            </button>
          </div>
        </div>

        {/* Over-Budget Banner */}
        {eventDetail.isOverBudget && (
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 flex items-center gap-2 text-amber-800 dark:text-amber-300 text-xs font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Estimated items ({currency}{Number(eventDetail.totalEstimated || 0).toLocaleString()}) exceed your budget ({currency}{Number(eventDetail.totalBudget || 0).toLocaleString()}).
            </span>
          </div>
        )}

        {/* 3 Summary Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex-row items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                TOTAL BUDGET
              </p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {currency}{Number(eventDetail.totalBudget || 0).toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Estimated items: {currency}{displayEstimated.toLocaleString()}
              </p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accentBadge}`}>
              <Wallet className="w-5 h-5" />
            </div>
          </Card>

          <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex-row items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                PAID SO FAR
              </p>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {currency}{displayPaid.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {budgetPct}% of budget used
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </Card>

          <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex-row items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                REMAINING DUES
              </p>
              <p className={`text-xl font-bold mt-0.5 ${displayRemaining > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                {currency}{displayRemaining.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {unpaidCount} unpaid / partial items
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </Card>
        </div>

        {/* Segmented Tabs + Add Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {[
              { id: "items", label: `Expenses & Services (${items.length})`, icon: Receipt },
              { id: "breakdown", label: "Breakdown", icon: PieChartIcon },
              { id: "payments", label: `Payment History (${payments.length})`, icon: History },
            ].map((t) => {
              const Icon = t.icon;
              const active = detailTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDetailTab(t.id as any)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 transition-all ${
                    active
                      ? accentBg
                      : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
          <Button size="sm" onClick={openAddItem} className={`rounded-full px-4 ${accentBg} shrink-0`}>
            <Plus className="w-4 h-4 mr-1" /> Add Expense / Service
          </Button>
        </div>

        {detailTab === "items" && (
          <div className="space-y-3">
            <div className="flex gap-1.5 overflow-x-auto scrollbar-hide">
              {(["all", "unpaid", "partial", "paid"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setItemFilter(f)}
                  className={`px-3.5 py-1 rounded-full text-xs font-semibold capitalize shrink-0 border transition-all ${
                    itemFilter === f
                      ? accentBadge
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {filteredItems.length === 0 ? (
              <Card className="p-6 text-center rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
                No items found. Tap "+ Add Expense / Service" to add a vendor or expense.
              </Card>
            ) : (
              filteredItems.map((item: any) => {
                const est = Number(item.estimated_cost ?? item.estimatedCost ?? 0);
                const paid = Number(item.paid_amount ?? item.paidAmount ?? 0);
                const due = Math.max(0, est - paid);
                const isPaid = item.status === "paid" || (est > 0 && due <= 0);
                return (
                  <Card
                    key={(item.id ?? item._id)}
                    className={`p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-3 transition-opacity ${isPaid ? "opacity-70" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className={`font-bold text-slate-900 dark:text-white text-sm ${isPaid ? "line-through text-slate-400 dark:text-slate-500" : ""}`}>
                          {item.title}
                        </h4>
                        <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {item.category}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                            item.status === "paid"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                              : item.status === "partial"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                              : "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
                          }`}
                        >
                          {item.status || "unpaid"}
                        </span>
                      </div>
                    </div>

                    {(item.vendor_name || item.vendor_phone) && (
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        {item.vendor_name && <span>Vendor: {item.vendor_name}</span>}
                        {item.vendor_phone && (
                          <a href={`tel:${item.vendor_phone}`} className={`inline-flex items-center gap-1 ${accentText} hover:underline`}>
                            <Phone className="w-3 h-3" /> {item.vendor_phone}
                          </a>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                          ESTIMATED
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {currency}{est.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                          PAID
                        </span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {currency}{paid.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                          REMAINING
                        </span>
                        <span className={`font-bold ${due > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                          {currency}{due.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        size="sm"
                        onClick={() => {
                          setPayingItem(item);
                          setPayAmount(String(due > 0 ? due : est));
                          setPayMode("UPI");
                          setSyncTx(true);
                        }}
                        className={`flex-1 h-9 rounded-full text-xs font-semibold ${accentBg}`}
                      >
                        <CreditCard className="w-3.5 h-3.5 mr-1.5" /> Pay / Mark Paid
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditItem(item)}
                        className="h-9 px-3 rounded-full border-slate-200 dark:border-slate-700"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 px-3 rounded-full border-slate-200 dark:border-slate-700 text-rose-500 hover:text-rose-600"
                        onClick={() =>
                          setConfirmAction({
                            title: `Delete "${item.title}"?`,
                            onConfirm: async () => {
                              await deleteEventItem((item.id ?? item._id));
                              toast.success("Item deleted");
                              loadEventDetail(selectedEventId);
                              loadEvents();
                            },
                          })
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        )}

        {detailTab === "breakdown" && (
          <div className="space-y-3">
            <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                Category Breakdown
              </h3>
              {chartData.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
                  Add items to view category breakdown.
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={85}
                        paddingAngle={4}
                      >
                        {chartData.map((_, idx) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Payment Mode Breakdown (UPI, Cash &amp; More)
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {["UPI", "Cash", "Card", "Bank Transfer"].map((mode) => {
                  const modeTotal = payments
                    .filter((p: any) => (p.payment_mode ?? p.paymentMode ?? "UPI").toLowerCase() === mode.toLowerCase())
                    .reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
                  return (
                    <div
                      key={mode}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                    >
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{mode}</p>
                      <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                        {currency}{modeTotal.toLocaleString()}
                      </p>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {detailTab === "payments" && (
          <div className="space-y-2.5">
            {payments.length === 0 ? (
              <Card className="p-6 text-center rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
                No payments recorded yet.
              </Card>
            ) : (
              payments.map((p: any) => (
                <Card
                  key={p.id}
                  className="p-3.5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex-row items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {p.item_title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {p.payment_mode} • {new Date(p.payment_date).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {currency}{Number(p.amount).toLocaleString()}
                    </p>
                    {p.synced_to_transactions && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 font-medium">
                        Synced
                      </span>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* Add/Edit Item Modal */}
        {showItemModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 pb-24 sm:pb-4">
            <Card className="w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex-row items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white">
                  {editingItem ? "Edit Expense / Service" : "Add Expense / Service"}
                </h3>
                <Button variant="ghost" size="sm" onClick={() => setShowItemModal(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <form onSubmit={handleSaveItem} className="flex-1 overflow-y-auto p-4 space-y-3">
                <div>
                  <Label>Title</Label>
                  <Input value={itemTitle} onChange={(e) => setItemTitle(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Category</Label>
                    <select
                      value={itemCategory}
                      onChange={(e) => setItemCategory(e.target.value)}
                      className="w-full h-10 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                    >
                      <option value="General">General</option>
                      <option value="Venue">Venue</option>
                      <option value="Food">Food</option>
                      <option value="Photography">Photography</option>
                      <option value="Decor">Decor</option>
                      <option value="Travel">Travel</option>
                      <option value="Stay">Stay</option>
                      <option value="Stationery">Stationery</option>
                      <option value="Apparel">Apparel</option>
                      <option value="Logistics">Logistics</option>
                      <option value="Awards">Awards</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <Label>Estimated Cost</Label>
                    <Input type="number" value={itemCost} onChange={(e) => setItemCost(e.target.value)} required />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Vendor Name (Optional)</Label>
                    <Input value={itemVendor} onChange={(e) => setItemVendor(e.target.value)} placeholder="e.g., Royal Caterers" />
                  </div>
                  <div>
                    <Label>Vendor Phone (Optional)</Label>
                    <Input value={itemPhone} onChange={(e) => setItemPhone(e.target.value)} placeholder="e.g., 9876543210" />
                  </div>
                </div>
                <div className="pb-2">
                  <Label>Due Date (Optional)</Label>
                  <Input type="date" value={itemDueDate} onChange={(e) => setItemDueDate(e.target.value)} />
                </div>
                <div className="sticky bottom-0 -mx-4 -mb-4 p-4 pb-6 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex gap-2">
                  <Button type="button" variant="outline" className="rounded-full" onClick={() => setShowItemModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className={`flex-1 rounded-full ${accentBg}`}>
                    Save Item
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}

        {/* Pay Modal */}
        {payingItem && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 pb-24 sm:pb-4">
            <Card className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <div className="flex-row items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Pay: {payingItem.title}
                </h3>
                <Button variant="ghost" size="sm" onClick={() => setPayingItem(null)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <form onSubmit={handleRecordPayment} className="space-y-3">
                <div>
                  <Label>Amount</Label>
                  <Input type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required />
                </div>
                <div>
                  <Label>Payment Mode</Label>
                  <select
                    value={payMode}
                    onChange={(e) => setPayMode(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncTx}
                    onChange={(e) => setSyncTx(e.target.checked)}
                    className="rounded"
                  />
                  Also log in main Transactions
                </label>
                <div className="flex gap-2 pt-2">
                  <Button type="button" variant="outline" className="rounded-full" onClick={() => setPayingItem(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" className={`flex-1 rounded-full ${accentBg}`}>
                    Record Payment
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}

        {/* Confirm Modal */}
        {confirmAction && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[70] p-4">
            <Card className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <p className="font-semibold text-slate-900 dark:text-white">{confirmAction.title}</p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 rounded-full" onClick={() => setConfirmAction(null)}>
                  Cancel
                </Button>
                <Button
                  className="flex-1 rounded-full bg-rose-600 hover:bg-rose-700 text-white"
                  onClick={async () => {
                    try {
                      await confirmAction.onConfirm();
                      setConfirmAction(null);
                    } catch (err: any) {
                      toast.error(err?.response?.data?.message || "Action failed. Please try again.");
                    }
                  }}
                >
                  Delete
                </Button>
              </div>
            </Card>
          </div>
        )}
        {/* Edit Event Modal (also available in Detail View) */}
        {showEventModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 pb-24 sm:pb-4">
            <Card className="w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentBadge}`}>
                    <CalendarHeart className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {editingEvent ? "Edit Event Budget" : "Create Event Budget"}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Manage expenses, vendor quotes & advance payments
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setShowEventModal(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <form onSubmit={handleSaveEvent} className="flex-1 overflow-y-auto p-5 space-y-4">
                <div>
                  <Label className="text-xs font-semibold">Event Name</Label>
                  <Input value={evName} onChange={(e) => setEvName(e.target.value)} required className="mt-1.5" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-semibold">Event Date</Label>
                    <Input type="date" value={evDate} onChange={(e) => setEvDate(e.target.value)} className="mt-1.5" />
                  </div>
                  <div>
                    <Label className="text-xs font-semibold">Total Budget ({currency})</Label>
                    <Input type="number" value={evBudget} onChange={(e) => setEvBudget(e.target.value)} required className="mt-1.5" />
                  </div>
                </div>
                <div>
                  <Label className="text-xs font-semibold mb-2 block">Status</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["upcoming", "active", "completed"] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setEvStatus(s)}
                        className={`py-2 rounded-full text-xs font-semibold capitalize border transition-all ${
                          evStatus === s
                            ? accentBadge
                            : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sticky bottom-0 -mx-5 -mb-5 p-4 pb-6 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-end gap-2">
                  <Button type="button" variant="outline" className="rounded-full px-5" onClick={() => setShowEventModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className={`rounded-full px-6 ${accentBg}`}>
                    Save Changes
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        )}
      </div>
    );
  }

  // --- EVENTS OVERVIEW (/events) ---
  return (
    <div className="space-y-4 pt-2 pb-28">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarHeart className={`w-6 h-6 shrink-0 ${accentText}`} />
            <span>Event Budgeting</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Plan weddings, trips, birthdays, and fests separately from your monthly budget
          </p>
        </div>
        <Button onClick={openCreateEvent} className={`rounded-full px-4 shrink-0 ${accentBg}`}>
          <Plus className="w-4 h-4 mr-1" /> New Event
        </Button>
      </div>

      {/* 3 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex-row items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              ACTIVE EVENTS
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">{totals.activeCount}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {events.length} total events
            </p>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accentBadge}`}>
            <Sparkles className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex-row items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              TOTAL EVENT BUDGETS
            </p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {currency}{totals.totalBudget.toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Allocated across all events
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
            <Wallet className="w-5 h-5" />
          </div>
        </Card>

        <Card className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex-row items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              REMAINING DUES
            </p>
            <p className={`text-2xl font-bold mt-0.5 ${totals.totalDues > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}>
              {currency}{totals.totalDues.toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {totals.totalDues > 0 ? "Pending vendor dues" : "All event items settled"}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </Card>
      </div>

      {/* Filter Pills Row */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        {(["all", "upcoming", "active", "completed"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize shrink-0 transition-all ${
              filter === f
                ? accentBg
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Empty State or Event Cards */}
      {loading ? (
        <Card className="p-8 text-center rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
          Loading events...
        </Card>
      ) : filteredEvents.length === 0 ? (
        <div className="p-10 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-center space-y-3">
          <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${accentBadge}`}>
            <CalendarHeart className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">No Events Planned Yet</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
            Create your first event budget to track vendor quotes, advance payments, and remaining dues.
          </p>
          <Button onClick={openCreateEvent} className={`rounded-full px-5 ${accentBg}`}>
            <Plus className="w-4 h-4 mr-1" /> New Event
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredEvents.map((ev) => {
            const pct =
              Number(ev.totalBudget) > 0
                ? Math.min(100, Math.round((Number(ev.totalPaid || 0) / Number(ev.totalBudget)) * 100))
                : 0;
            const dues = Number(ev.remainingDues || 0);
            const EvIcon = getEventIcon(ev.event_type);
            return (
              <Card
                key={(ev.id ?? ev._id)}
                onClick={() => setSelectedEventId((ev.id ?? ev._id))}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 cursor-pointer hover:shadow-md transition-shadow space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentBadge}`}>
                      <EvIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 dark:text-white truncate">{ev.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 capitalize flex items-center gap-1.5 mt-0.5">
                        <span>{ev.event_type || "event"}</span>
                        {ev.event_date && (
                          <>
                            <span>•</span>
                            <Clock className="w-3 h-3" />
                            <span>{new Date(ev.event_date).toLocaleDateString()}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  {dues > 0 ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 shrink-0">
                      Due {currency}{dues.toLocaleString()}
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> All Settled
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>Paid: {currency}{Number(ev.totalPaid || 0).toLocaleString()}</span>
                    <span>Budget: {currency}{Number(ev.totalBudget || 0).toLocaleString()}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isEmployee ? "bg-blue-600" : "bg-[var(--accent)]"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Event Modal (Three-Zone Layout) */}
      {showEventModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 pb-24 sm:pb-4">
          <Card className="w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentBadge}`}>
                  <CalendarHeart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {editingEvent ? "Edit Event Budget" : "Create Event Budget"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Manage expenses, vendor quotes & advance payments
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowEventModal(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Scrollable Body */}
            <form onSubmit={handleSaveEvent} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <Label className="text-xs font-semibold">Event Name</Label>
                <Input
                  value={evName}
                  onChange={(e) => setEvName(e.target.value)}
                  placeholder="e.g., Wedding, Goa Trip, Tech Fest"
                  required
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold mb-2 block">Event Type</Label>
                <div className="grid grid-cols-2 gap-2">
                  {EVENT_TYPES.map((t) => {
                    const Icon = t.icon;
                    const active = evType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setEvType(t.id)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium transition-all text-left ${
                          active
                            ? accentBadge
                            : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold">Event Date</Label>
                  <Input
                    type="date"
                    value={evDate}
                    onChange={(e) => setEvDate(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">Total Budget ({currency})</Label>
                  <Input
                    type="number"
                    value={evBudget}
                    onChange={(e) => setEvBudget(e.target.value)}
                    placeholder="e.g., 50000"
                    required
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div className="pb-2">
                <Label className="text-xs font-semibold mb-2 block">Status</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(["upcoming", "active", "completed"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setEvStatus(s)}
                      className={`py-2 rounded-full text-xs font-semibold capitalize border transition-all ${
                        evStatus === s
                          ? accentBadge
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="pt-4 mt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <Button type="button" variant="outline" className="rounded-full px-5" onClick={() => setShowEventModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" className={`rounded-full px-6 ${accentBg}`}>
                  {editingEvent ? "Save Changes" : "Create Event"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
