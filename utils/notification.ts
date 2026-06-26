import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const DAILY_ID = 'daily-end-of-day-reminder';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// 1. UPDATE: Accept 'id' to link notification to the task
export async function scheduleReviewReminder(id: number, title: string, seconds: number) {
  if (seconds <= 0) return;

  // Cancel any previous reminder for this specific task first
  await cancelTaskReminder(id);

  await Notifications.scheduleNotificationAsync({
    identifier: id.toString(), // <--- SET ID HERE
    content: {
      title: "Ready to Revise! 🧠",
      body: `Your topic "${title}" is now due for review.`,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      repeats: false,
      seconds: seconds, 
    },
  });
}

// 2. NEW: Function to cancel a specific task's notification
export async function cancelTaskReminder(id: number) {
  await Notifications.cancelScheduledNotificationAsync(id.toString());
}

export async function updateDailyReminder(hasDueTasks: boolean) {
  await Notifications.cancelScheduledNotificationAsync(DAILY_ID);

  if (!hasDueTasks) return;

  const now = new Date();
  const target = new Date();
  target.setHours(22, 0, 0, 0); // 10:00 PM

  const diffInSeconds = (target.getTime() - now.getTime()) / 1000;

  if (diffInSeconds > 0) {
    await Notifications.scheduleNotificationAsync({
      identifier: DAILY_ID,
      content: {
        title: "Wrap up your day! 🌙",
        body: "You still have pending tasks. Finish them before midnight!",
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: diffInSeconds,
        repeats: false,
      },
    });
  }
}

export async function registerForPushNotificationsAsync() {
  if (Platform.OS === 'web') return;
  
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== 'granted') return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }
}