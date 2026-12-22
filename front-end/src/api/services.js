import API from "./api";
import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';

const uuid = () => Math.random().toString(36).substring(2, 15);

// Storage Helpers (Local Mode)
const getData = async (key) => {
    const { value } = await Preferences.get({ key });
    return value ? JSON.parse(value) : [];
};

const setData = async (key, value) => {
    await Preferences.set({ key, value: JSON.stringify(value) });
};

// Check if user prefers Cloud
const isCloud = () => {
    return true; // Always return true to enforce cloud storage across platforms
};

// ==============================
// 🔐 AUTHENTICATION (Always Cloud)
// ==============================
export const login = (data) => API.post("/auth/login", data);
export const signup = (data) => API.post("/auth/signup", data);
export const verifyOtp = (data) => API.post("/auth/verify-otp", data);
export const resendOtp = (data) => API.post("/auth/resend-otp", data);
export const forgotPassword = (data) => API.post("/auth/forgot-password", data);
export const resetPassword = (data) => API.post("/auth/reset-password", data);
export const changePassword = (data) => API.put("/auth/change-password", data);
export const deleteAccount = (data) => API.delete("/auth/delete-account", { data });
export const updateProfile = (data) => API.put("/auth/update-profile", data);
export const getUserProfile = () => API.get("/auth/me");
export const switchMode = (data) => API.post("/auth/switch-mode", data);
export const requestEmailChange = (data) => API.post("/auth/request-email-change", data);
export const verifyEmailChange = (data) => API.post("/auth/verify-email-change", data);

export const registerUser = signup;
export const loginUser = login;

// ==============================
// 💸 TRANSACTIONS
// ==============================
export const getTransactions = async () => {
    if (isCloud()) return API.get("/transactions");
    return { data: await getData("transactions") };
};
export const addTransaction = async (data) => {
    if (isCloud()) return API.post("/transactions", data);

    const items = await getData("transactions");
    const newItem = { ...data, _id: uuid() };
    await setData("transactions", [...items, newItem]);
    return { data: newItem };
};
export const deleteTransaction = async (id) => {
    if (isCloud()) return API.delete(`/transactions/${id}`);

    const items = await getData("transactions");
    await setData("transactions", items.filter(i => i._id !== id));
    return { data: { message: "Deleted" } };
};
export const updateTransaction = async (id, data) => {
    if (isCloud()) return API.put(`/transactions/${id}`, data);

    const items = await getData("transactions");
    const index = items.findIndex(i => i._id === id);
    if (index !== -1) items[index] = { ...items[index], ...data };
    await setData("transactions", items);
    return { data: items[index] };
};

// ==============================
// 💰 BUDGETS
// ==============================
export const getBudgets = async () => {
    if (isCloud()) return API.get("/budgets");
    return { data: await getData("budgets") };
};
export const addBudget = async (data) => {
    if (isCloud()) return API.post("/budgets", data);

    const items = await getData("budgets");
    const newItem = { ...data, _id: uuid() };
    await setData("budgets", [...items, newItem]);
    return { data: newItem };
};
export const updateBudget = async (id, data) => {
    if (isCloud()) return API.put(`/budgets/${id}`, data);

    const items = await getData("budgets");
    const index = items.findIndex(i => i._id === id);
    if (index !== -1) items[index] = { ...items[index], ...data };
    await setData("budgets", items);
    return { data: items[index] };
};
export const deleteBudget = async (id) => {
    if (isCloud()) return API.delete(`/budgets/${id}`);

    const items = await getData("budgets");
    await setData("budgets", items.filter(i => i._id !== id));
    return { data: { message: "Deleted" } };
};

export const getBudget = getBudgets;
export const saveBudget = addBudget;

// ==============================
// 🎯 SAVINGS GOALS
// ==============================
export const getSavingsGoals = async () => {
    if (isCloud()) return API.get("/savings");
    return { data: await getData("savings") };
};
export const rolloverBudget = async (data = {}) => {
    return API.post("/savings/rollover-budget", data);
};
export const addSavingsGoal = async (data) => {
    if (isCloud()) return API.post("/savings", data);

    const items = await getData("savings");
    const newItem = { ...data, _id: uuid() };
    await setData("savings", [...items, newItem]);
    return { data: newItem };
};
export const updateSavingsGoal = async (id, data) => {
    if (isCloud()) return API.put(`/savings/${id}`, data);

    const items = await getData("savings");
    const index = items.findIndex(i => i._id === id);
    if (index !== -1) items[index] = { ...items[index], ...data };
    await setData("savings", items);
    return { data: items[index] };
};
export const deleteSavingsGoal = async (id) => {
    if (isCloud()) return API.delete(`/savings/${id}`);

    const items = await getData("savings");
    await setData("savings", items.filter(i => i._id !== id));
    return { data: { message: "Deleted" } };
};
export const sweepSavingsGoals = async (payload = {}) => {
    if (!isCloud()) {
        return { data: { message: "Sweeping only supported on cloud storage." } };
    }

    let token = localStorage.getItem("token");
    if (!token) {
        const pref = await Preferences.get({ key: "token" });
        token = pref?.value || null;
    }

    if (!token) {
        throw new Error("Session expired. Please log in again.");
    }

    const headers = { Authorization: `Bearer ${token}` };
    if (Capacitor.isNativePlatform()) {
        console.log("[Sweep Request Mobile]", {
            url: "/savings/sweep",
            headers,
            data: payload,
        });
    }

    return API.post("/savings/sweep", payload, { headers });
};

// ==============================
// 📋 DUES & DEBTS
// ==============================
export const getDues = async () => {
    if (isCloud()) return API.get("/dues");
    return { data: await getData("dues") };
};
export const addDue = async (data) => {
    if (isCloud()) return API.post("/dues", data);

    const items = await getData("dues");
    const newItem = { ...data, _id: uuid() };
    await setData("dues", [...items, newItem]);
    return { data: newItem };
};
export const updateDue = async (id, data) => {
    if (isCloud()) return API.put(`/dues/${id}`, data);

    const items = await getData("dues");
    const index = items.findIndex(i => i._id === id);
    if (index !== -1) items[index] = { ...items[index], ...data };
    await setData("dues", items);
    return { data: items[index] };
};
export const deleteDue = async (id) => {
    if (isCloud()) return API.delete(`/dues/${id}`);

    const items = await getData("dues");
    await setData("dues", items.filter(i => i._id !== id));
    return { data: { message: "Deleted" } };
};

// ==============================
// 💼 SALARY (Employee Mode)
// ==============================
export const getSalaries = async () => {
    if (isCloud()) return API.get("/salary");
    return { data: await getData("salary") };
};
export const addSalary = async (data) => {
    if (isCloud()) return API.post("/salary", data);

    const items = await getData("salary");
    const newItem = { ...data, _id: uuid() };
    await setData("salary", [...items, newItem]);
    return { data: newItem };
};
export const updateSalary = async (id, data) => {
    if (isCloud()) return API.put(`/salary/${id}`, data);

    const items = await getData("salary");
    const index = items.findIndex(i => i._id === id);
    if (index !== -1) items[index] = { ...items[index], ...data };
    await setData("salary", items);
    return { data: items[index] };
};
export const deleteSalary = async (id) => {
    if (isCloud()) return API.delete(`/salary/${id}`);

    const items = await getData("salary");
    await setData("salary", items.filter(i => i._id !== id));
    return { data: { message: "Deleted" } };
};

// ==============================
// 🔔 REMINDERS
// ==============================
export const getReminders = async () => {
    if (isCloud()) return API.get("/reminders");
    return { data: await getData("reminders") };
};
export const addReminder = async (data) => {
    if (isCloud()) return API.post("/reminders", data);

    const items = await getData("reminders");
    const newItem = { ...data, _id: uuid(), isPaid: false };
    await setData("reminders", [...items, newItem]);
    return { data: newItem };
};
export const updateReminder = async (id, data) => {
    if (isCloud()) return API.put(`/reminders/${id}`, data);

    const items = await getData("reminders");
    const index = items.findIndex(i => i._id === id);
    if (index !== -1) items[index] = { ...items[index], ...data };
    await setData("reminders", items);
    return { data: items[index] };
};
export const deleteReminder = async (id) => {
    if (isCloud()) return API.delete(`/reminders/${id}`);

    const items = await getData("reminders");
    await setData("reminders", items.filter(i => i._id !== id));
    return { data: { message: "Deleted" } };
};

// ==============================
// ⭐ REVIEWS & COMMUNITY
// ==============================
export const getReviews = () => API.get("/reviews");
export const getMyReviews = () => API.get("/reviews/me");
export const addReview = (data) => API.post("/reviews", data);
export const updateReview = (id, data) => API.put(`/reviews/${id}`, data);
export const deleteReview = (id) => API.delete(`/reviews/${id}`);

// ==============================
// 🎫 SUPPORT & COMMUNITY ANNOUNCEMENTS
// ==============================
export const getMyTickets = () => API.get("/support/my-tickets");
export const getAnnouncements = () => API.get("/support/announcements");
export const submitTicket = (data) => API.post("/support", data);

// ==============================
// 🔔 NOTIFICATIONS
// ==============================
export const getNotifications = () => API.get("/notifications");
export const markNotificationAsRead = (id) => API.put(`/notifications/${id}/read`);
export const markAllNotificationsAsRead = () => API.put("/notifications/read-all");

export const scanReceipt = (formData) => API.post("/ai/scan-receipt", formData, {
    headers: { "Content-Type": undefined }
});

export const categorizeExpense = (description, userMode) => API.post("/ai/categorize", { description, userMode });

export const chatWithAI = (message, history) => API.post("/ai/chat", { message, history });

// Event Budgeting APIs
export const getEvents = () => API.get("/events");
export const createEvent = (data) => API.post("/events", data);
export const getEventById = (id) => API.get(`/events/${id}`);
export const updateEvent = (id, data) => API.put(`/events/${id}`, data);
export const deleteEvent = (id) => API.delete(`/events/${id}`);
export const addEventItem = (eventId, data) => API.post(`/events/${eventId}/items`, data);
export const updateEventItem = (itemId, data) => API.put(`/events/items/${itemId}`, data);
export const deleteEventItem = (itemId) => API.delete(`/events/items/${itemId}`);
export const payEventItem = (itemId, data) => API.post(`/events/items/${itemId}/pay`, data);