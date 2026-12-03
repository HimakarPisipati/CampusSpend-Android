import { getNotifications } from "../../api/services";
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

/**
 * Creates the Android notification channel for budget alerts.
 * Must be called once on app startup before scheduling any notifications.
 */
export const initBudgetAlertChannel = async () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
        await LocalNotifications.createChannel({
            id: 'budget_alerts',
            name: 'Budget Alerts',
            description: 'Notifications when your spending crosses budget thresholds (25%, 50%, 75%, 100%)',
            importance: 5, // high
            visibility: 1, // public
            sound: 'default',
            vibration: true,
        });
        console.log('[BudgetNotifier] budget_alerts channel created');
    } catch (err) {
        console.error('[BudgetNotifier] Channel creation error:', err);
    }
};

/**
 * Creates the Android notification channel for reminder alerts.
 * Must be called once on app startup before scheduling any notifications.
 */
export const initReminderAlertChannel = async () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
        await LocalNotifications.createChannel({
            id: 'reminder_alerts',
            name: 'Reminder Alerts',
            description: 'Notifications for upcoming bill reminders and payment due dates',
            importance: 5, // high
            visibility: 1, // public
            sound: 'default',
            vibration: true,
        });
        console.log('[BudgetNotifier] reminder_alerts channel created');
    } catch (err) {
        console.error('[BudgetNotifier] Reminder channel creation error:', err);
    }
};

/**
 * Checks the notifications API for unread budget/reminder/due alerts,
 * and pushes them as native mobile notifications if not already sent.
 * 
 * @param prefetchedNotifications - If provided, skips the API call and uses these.
 *                                  Avoids redundant fetches when called from Dashboard polling.
 */
export const checkBudgetThresholds = async (prefetchedNotifications?: any[]) => {
    if (!Capacitor.isNativePlatform()) return;
    try {
        let notifications = prefetchedNotifications;
        if (!notifications) {
            const res = await getNotifications();
            notifications = Array.isArray(res.data) ? res.data : [];
        }

        // Filter for unread budget alerts, reminders, and dues
        const unreadAlerts = notifications.filter((n: any) => 
            !n.is_read && n.title && (
                n.title.includes('Budget Alert') || 
                n.title.includes('Reminder') || 
                n.title.includes('Due Alert')
            )
        );

        if (unreadAlerts.length === 0) return;

        const storageKey = 'pushed_budget_notifs';
        const pushedRaw = localStorage.getItem(storageKey);
        const pushedIds: number[] = pushedRaw ? JSON.parse(pushedRaw) : [];

        let newPushes = false;

        for (const alert of unreadAlerts) {
            if (!pushedIds.includes(alert.id)) {
                // Ensure permissions
                if (typeof window !== "undefined") {
                    const permStatus = await LocalNotifications.checkPermissions();
                    if (permStatus.display !== 'granted') {
                        await LocalNotifications.requestPermissions();
                    }
                }

                // Convert UUID string to a numeric ID for Capacitor
                const numericId = alert.id.split('-').reduce((acc: number, part: string) => acc + parseInt(part, 16), 0) % 1000000;

                // Determine which channel to use
                let channelId = 'budget_alerts';
                if (alert.title.includes('Reminder')) {
                    channelId = 'reminder_alerts';
                } else if (alert.title.includes('Due Alert')) {
                    channelId = 'due_reminders';
                }

                await LocalNotifications.schedule({
                    notifications: [
                        {
                            title: alert.title,
                            body: alert.message,
                            id: numericId || new Date().getTime() % 100000,
                            // Fire immediately (100ms from now)
                            schedule: { at: new Date(new Date().getTime() + 100) },
                            channelId,
                        }
                    ]
                });

                pushedIds.push(alert.id);
                newPushes = true;
                console.log(`[BudgetNotifier] Pushed notification: "${alert.title}"`);
            }
        }

        if (newPushes) {
            localStorage.setItem(storageKey, JSON.stringify(pushedIds));
        }

    } catch (error) {
        console.error("Error evaluating budget thresholds:", error);
    }
};

/**
 * Convenience function to be called after adding/updating an expense.
 * Waits a short delay for the backend to create the budget alert notification,
 * then checks and pushes any new alerts.
 */
export const triggerBudgetCheckAfterExpense = async () => {
    // Wait 2 seconds for the backend to process the budget alert
    await new Promise(resolve => setTimeout(resolve, 2000));
    await checkBudgetThresholds();
};
