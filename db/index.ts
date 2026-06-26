import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { scheduleReviewReminder, cancelTaskReminder } from '@/utils/notification';

let db: any;

if (Platform.OS === 'web') {
  db = {
    execSync: () => {},
    runSync: () => {},
    getAllSync: () => [],
  };
} else {
  db = SQLite.openDatabaseSync('synapse.db');
}

export interface Revision {
  id: number;
  title: string;
  icon: string;
  color: string;
  notes: string;
  todo_list: string;
  reminder_time: string;
  priority: number; // 3 = High, 2 = Medium, 1 = Low
  created_at: number;
  next_review: number;
  category_id?: number;
}

export interface Category {
  id: number;
  name: string;
}

export const initDB = () => {
  if (Platform.OS === 'web') return;
  
  db.execSync(`
    PRAGMA foreign_keys = ON;
    
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS revisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      icon TEXT DEFAULT 'book',
      color TEXT DEFAULT '#ff6b6b',
      notes TEXT,
      todo_list TEXT DEFAULT '[]',
      reminder_time TEXT DEFAULT '09:00',
      priority INTEGER DEFAULT 3,
      created_at INTEGER DEFAULT (unixepoch() * 1000),
      interval INTEGER DEFAULT 1,
      next_review INTEGER DEFAULT (unixepoch() * 1000),
      attachments TEXT DEFAULT '[]',
      category_id INTEGER,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );
  `);
};

export const createCategory = (name: string) => {
    if (Platform.OS === 'web') return;
    db.runSync('INSERT INTO categories (name) VALUES (?)', [name]);
};

export const getCategories = (): Category[] => {
    if (Platform.OS === 'web') return [];
    return db.getAllSync('SELECT * FROM categories');
};

export const getRevisions = (): Revision[] => {
  if (Platform.OS === 'web') return [];
  // Sort Logic:
  // 1. Priority DESC (3->2->1)
  // 2. Created At ASC (Oldest first)
  return db.getAllSync('SELECT * FROM revisions ORDER BY priority DESC, created_at ASC');
};

export const createRevision = (
  title: string, 
  icon: string, 
  priority: 'High' | 'Medium' | 'Low', // Accepts string from UI
  notes: string, 
  todoList: string,
  reminderTime: string,
  attachments: string,
  categoryId?: number
) => {
  if (Platform.OS === 'web') return;
  
  const now = Date.now();
  const immediateDue = 0; 
  
  let validCategoryId = categoryId || null;
  if (validCategoryId) {
    try {
        const check = db.getAllSync('SELECT id FROM categories WHERE id = ?', [validCategoryId]);
        if (!check || check.length === 0) validCategoryId = null;
    } catch (e) {
        validCategoryId = null;
    }
  }

  // AUTO-ASSIGN COLORS & VALUES
  let color = '#ff6b6b'; // Default Red (High)
  let priorityVal = 3;

  if (priority === 'Medium') {
      color = '#ffa94d'; // Orange
      priorityVal = 2;
  } else if (priority === 'Low') {
      color = '#51cf66'; // Green
      priorityVal = 1;
  }
  
  db.runSync(
    // Add 'attachments' to the INSERT statement
    'INSERT INTO revisions (title, icon, color, notes, todo_list, reminder_time, priority, created_at, next_review, category_id, attachments) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', 
    [title, icon, color, notes, todoList, reminderTime, priorityVal, now, immediateDue, validCategoryId, attachments]
  );
};

export const bumpRevisionDate = async (id: number, intervalType: 'relearn' | 'hard' | 'good' | 'easy' | number, title: string) => {
    if (Platform.OS === 'web') return;
    
    let days = 1;
    if (typeof intervalType === 'number') {
        days = intervalType;
    } else {
        switch (intervalType) {
            case 'relearn': days = 1; break;
            case 'hard': days = 2; break;
            case 'good': days = 4; break;
            case 'easy': days = 7; break;
        }
    }

    const result = db.getAllSync('SELECT reminder_time FROM revisions WHERE id = ?', [id]);
    const timeString = result[0]?.reminder_time || '09:00';
    const [hours, minutes] = timeString.split(':').map(Number);

    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + days);
    targetDate.setHours(hours, minutes, 0, 0);

    const future = targetDate.getTime();

    db.runSync('UPDATE revisions SET next_review = ? WHERE id = ?', [future, id]);

    const secondsUntil = Math.floor((future - Date.now()) / 1000);
    if (secondsUntil > 0) {
        // 2. PASS ID HERE so we can track it
        await scheduleReviewReminder(id, title, secondsUntil);
    }
};

export const updateRevisionReminderTime = (id: number, newTime: string) => {
  if (Platform.OS === 'web') return;
  db.runSync('UPDATE revisions SET reminder_time = ? WHERE id = ?', [newTime, id]);
};
export const updateRevisionAttachments = (id: number, newAttachments: string) => {
  if (Platform.OS === 'web') return;
  db.runSync('UPDATE revisions SET attachments = ? WHERE id = ?', [newAttachments, id]);
};
export const deleteCategory = (id: number) => {
  if (Platform.OS === 'web') return;
  db.runSync('DELETE FROM revisions WHERE category_id = ?', [id]);
  db.runSync('DELETE FROM categories WHERE id = ?', [id]);
};

export const deleteRevision = (id: number) => {
  if (Platform.OS === 'web') return;
  
  // 3. CANCEL NOTIFICATION BEFORE DELETING
  cancelTaskReminder(id); 
  
  db.runSync('DELETE FROM revisions WHERE id = ?', [id]);
};

export const updateRevisionNotes = (id: number, newNotes: string) => {
  if (Platform.OS === 'web') return;
  db.runSync('UPDATE revisions SET notes = ? WHERE id = ?', [newNotes, id]);
};

export const updateRevisionTodoList = (id: number, newTodoList: string) => {
  if (Platform.OS === 'web') return;
  db.runSync('UPDATE revisions SET todo_list = ? WHERE id = ?', [newTodoList, id]);
};