import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { updateDue } from '../../api/services';
import { toast } from "sonner";

export const initDueReminders = async () => {
  if (!Capacitor.isNativePlatform()) return;
  try {
    // Create Android Notification Channels
    await LocalNotifications.createChannel({
      id: 'due_reminders',
      name: 'Due Reminders',
      description: 'Notifications for upcoming dues and payments',
      importance: 5, // high
      visibility: 1, // public
      sound: 'default',
      vibration: true,
    });

    await LocalNotifications.createChannel({
      id: 'reminder_alerts',
      name: 'Reminder Alerts',
      description: 'Notifications for upcoming bill reminders and payment due dates',
      importance: 5, // high
      visibility: 1, // public
      sound: 'default',
      vibration: true,
    });

    await LocalNotifications.createChannel({
      id: 'budget_alerts',
      name: 'Budget Alerts',
      description: 'Notifications when spending crosses budget thresholds',
      importance: 5, // high
      visibility: 1, // public
      sound: 'default',
      vibration: true,
    });

    // Register action types
    await LocalNotifications.registerActionTypes({
      types: [
        {
          id: 'DUE_REMINDER',
          actions: [
            {
              id: 'mark_paid',
              title: 'Mark Paid',
              foreground: true,
            },
            {
              id: 'reschedule',
              title: 'Reschedule',
              foreground: true,
            },
          ],
        },
      ],
    });

    // Listen for action clicks
    await LocalNotifications.addListener('localNotificationActionPerformed', async (action) => {
      const { notification, actionId } = action;
      const dueId = notification.extra?.dueId;

      if (!dueId) return;

      if (actionId === 'mark_paid') {
        try {
          await updateDue(dueId, { settled: true });
          toast.success('Due marked as settled! ✅');
          // Optionally trigger a reload in the UI if possible, or just rely on the next fetch
        } catch (err) {
          console.error('Failed to settle due via notification:', err);
        }
      } else if (actionId === 'reschedule') {
        // In a real app, you might navigate to the dues page or show a picker.
        // For now, we can just alert or navigate.
        toast.info('Please go to the Dues section to reschedule your reminder.');
        // If we had a router, we would navigate here.
        window.location.hash = '#dues'; // Primitive navigation fallback
      }
    });
  } catch (err) {
    console.error('Error initializing due reminders:', err);
  }
};

export const scheduleDueReminder = async (due: any) => {
  if (!Capacitor.isNativePlatform()) return;
  if (!due.reminderAt) return;

  const reminderDate = new Date(due.reminderAt);
  if (reminderDate <= new Date()) return; // Don't schedule for past

  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      const request = await LocalNotifications.requestPermissions();
      if (request.display !== 'granted') {
        console.warn('Notification permissions denied');
        return;
      }
    }

    // Generate a unique ID for the notification (hash the dueId or use a sequence)
    const notificationId = Math.abs(due._id.split('').reduce((a: any, b: any) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a }, 0)) % 100000;

    await LocalNotifications.schedule({
      notifications: [
        {
          title: `Reminder: ${due.type === 'debt' ? 'Pay' : 'Receive'} ₹${due.amount}`,
          body: `${due.personName}: ${due.description || 'No description'}`,
          id: notificationId,
          schedule: { at: reminderDate, allowWhileIdle: true },
          actionTypeId: 'DUE_REMINDER',
          channelId: 'due_reminders',
          extra: {
            dueId: due._id
          },
          sound: 'default'
        },
      ],
    });

    console.log(`Scheduled reminder for due ${due._id} at ${reminderDate}`);
  } catch (err) {
    console.error('Failed to schedule due reminder:', err);
  }
};

export const cancelDueReminder = async (dueId: string) => {
  if (!Capacitor.isNativePlatform()) return;
    try {
        const notificationId = Math.abs(dueId.split('').reduce((a: any, b: any) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a }, 0)) % 100000;
        await LocalNotifications.cancel({ notifications: [{ id: notificationId }] });
    } catch (err) {
        console.error('Failed to cancel due reminder:', err);
    }
}
