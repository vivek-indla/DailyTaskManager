/**
 * Central State Management Store for Daily Tasks Manager
 * Connected to Python Flask Backend & MongoDB Atlas Persistent Storage.
 * Retains high-performance reactive subscriber pattern and local UI caching.
 */

import { api } from './api.js';
import { toast } from './components/toast.js';
import { generateId } from './utils/helpers.js';
import { getTodayDateString, getWeekStartAndEnd } from './utils/dateUtils.js';

const STORAGE_KEYS = {
  CATEGORIES: 'dtm_categories_v1',
  SETTINGS: 'dtm_settings_v1',
  CACHE_TASKS: 'dtm_cache_tasks_v1',
  CACHE_WEEKLY_GOALS: 'dtm_cache_weekly_goals_v1',
  CACHE_SIX_MONTH_GOALS: 'dtm_cache_six_month_goals_v1'
};

const DEFAULT_CATEGORIES = [
  { id: 'cat_study', name: 'Study', color: '#6366F1', icon: 'book-open' },
  { id: 'cat_work', name: 'Work', color: '#3B82F6', icon: 'briefcase' },
  { id: 'cat_personal', name: 'Personal', color: '#EC4899', icon: 'user' },
  { id: 'cat_fitness', name: 'Fitness', color: '#10B981', icon: 'activity' },
  { id: 'cat_project', name: 'Project', color: '#8B5CF6', icon: 'code' },
  { id: 'cat_other', name: 'Other', color: '#64748B', icon: 'tag' }
];

const DEFAULT_SETTINGS = {
  theme: 'dark',
  soundEnabled: true,
  autoCelebration: true
};

class Store {
  constructor() {
    this.subscribers = new Map();
    this.tasks = [];
    this.weeklyGoals = [];
    this.sixMonthGoals = [];
    this.categories = [];
    this.settings = { ...DEFAULT_SETTINGS };
    this.currentUser = api.getUser();
    this.isSyncing = false;
    this.isInitialized = false;

    this.init();
  }

  async init() {
    this.loadSettings();
    this.loadCategories();
    this.loadLocalCache();

    // Listen for auth change events
    window.addEventListener('auth-changed', async (e) => {
      this.currentUser = e.detail?.user || null;
      if (e.detail?.isAuthenticated) {
        await this.syncFromBackend();
      } else {
        this.tasks = [];
        this.weeklyGoals = [];
        this.sixMonthGoals = [];
        this.notify('stateChange', { event: 'auth-reset' });
      }
    });

    // Auto-verify existing auth session
    if (api.isAuthenticated()) {
      try {
        const user = await api.getMe();
        this.currentUser = user;
      } catch (err) {
        console.warn('Session verification notice:', err.message);
      }
    }

    // Hydrate state from MongoDB Atlas
    await this.syncFromBackend();
    this.isInitialized = true;
  }

  // ==========================================
  // SUBSCRIPTION EVENT SYSTEM
  // ==========================================
  subscribe(event, callback) {
    if (!this.subscribers.has(event)) {
      this.subscribers.set(event, new Set());
    }
    this.subscribers.get(event).add(callback);
    return () => this.subscribers.get(event).delete(callback);
  }

  notify(event, data) {
    if (this.subscribers.has(event)) {
      this.subscribers.get(event).forEach(cb => {
        try { cb(data); } catch (err) { console.error('Subscription callback error:', err); }
      });
    }
    if (event !== 'stateChange' && this.subscribers.has('stateChange')) {
      this.subscribers.get('stateChange').forEach(cb => {
        try { cb({ event, data }); } catch (err) { console.error('State change callback error:', err); }
      });
    }
  }

  // ==========================================
  // SYNC & BACKEND HYDRATION
  // ==========================================
  async syncFromBackend() {
    if (!api.isAuthenticated()) {
      // If not authenticated, ensure demo/sample tasks exist for preview
      if (this.tasks.length === 0) {
        this.seedInitialTasks();
      }
      if (this.weeklyGoals.length === 0) {
        this.seedInitialWeeklyGoals();
      }
      if (this.sixMonthGoals.length === 0) {
        this.seedInitialSixMonthGoals();
      }
      this.notify('tasksChange', this.tasks);
      this.notify('weeklyGoalsChange', this.weeklyGoals);
      this.notify('sixMonthGoalsChange', this.sixMonthGoals);
      return;
    }

    this.isSyncing = true;
    this.notify('syncStatusChange', { isSyncing: true });

    try {
      const [tasks, weeklyGoals, sixMonthGoals] = await Promise.all([
        api.getTasks(),
        api.getWeeklyGoals(),
        api.getSixMonthGoals()
      ]);

      // Normalize MongoDB ID to id property
      this.tasks = (tasks || []).map(t => ({ ...t, id: t.id || t._id }));
      this.weeklyGoals = (weeklyGoals || []).map(g => ({ ...g, id: g.id || g._id }));
      this.sixMonthGoals = (sixMonthGoals || []).map(g => ({ ...g, id: g.id || g._id }));

      this.saveLocalCache();

      this.notify('tasksChange', this.tasks);
      this.notify('weeklyGoalsChange', this.weeklyGoals);
      this.notify('sixMonthGoalsChange', this.sixMonthGoals);
    } catch (err) {
      console.warn('Backend sync note:', err.message);
      if (err.isNetworkError) {
        toast.warning('Working offline. Data will sync once the server is reached.');
      }
    } finally {
      this.isSyncing = false;
      this.notify('syncStatusChange', { isSyncing: false });
    }
  }

  loadLocalCache() {
    try {
      const cachedTasks = localStorage.getItem(STORAGE_KEYS.CACHE_TASKS);
      if (cachedTasks) this.tasks = JSON.parse(cachedTasks);

      const cachedWeekly = localStorage.getItem(STORAGE_KEYS.CACHE_WEEKLY_GOALS);
      if (cachedWeekly) this.weeklyGoals = JSON.parse(cachedWeekly);

      const cachedSixMonth = localStorage.getItem(STORAGE_KEYS.CACHE_SIX_MONTH_GOALS);
      if (cachedSixMonth) this.sixMonthGoals = JSON.parse(cachedSixMonth);
    } catch (e) {
      console.warn('Failed to parse local cache:', e);
    }
  }

  saveLocalCache() {
    try {
      localStorage.setItem(STORAGE_KEYS.CACHE_TASKS, JSON.stringify(this.tasks));
      localStorage.setItem(STORAGE_KEYS.CACHE_WEEKLY_GOALS, JSON.stringify(this.weeklyGoals));
      localStorage.setItem(STORAGE_KEYS.CACHE_SIX_MONTH_GOALS, JSON.stringify(this.sixMonthGoals));
    } catch (e) {
      console.warn('Cache write error:', e);
    }
  }

  // ==========================================
  // SETTINGS MANAGEMENT
  // ==========================================
  loadSettings() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (saved) {
        this.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch (e) {
      this.settings = { ...DEFAULT_SETTINGS };
    }
    document.documentElement.setAttribute('data-theme', this.settings.theme);
  }

  saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
      document.documentElement.setAttribute('data-theme', this.settings.theme);
      this.notify('settingsChange', this.settings);
    } catch (e) {
      console.error('Failed to save settings:', e);
    }
  }

  setTheme(theme) {
    this.settings.theme = theme;
    this.saveSettings();
  }

  toggleTheme() {
    const nextTheme = this.settings.theme === 'dark' ? 'light' : 'dark';
    this.setTheme(nextTheme);
    return nextTheme;
  }

  toggleSound(enabled) {
    this.settings.soundEnabled = enabled !== undefined ? enabled : !this.settings.soundEnabled;
    this.saveSettings();
    return this.settings.soundEnabled;
  }

  // ==========================================
  // CATEGORIES MANAGEMENT
  // ==========================================
  loadCategories() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (saved) {
        this.categories = JSON.parse(saved);
      } else {
        this.categories = [...DEFAULT_CATEGORIES];
        this.saveCategories();
      }
    } catch (e) {
      this.categories = [...DEFAULT_CATEGORIES];
    }
  }

  saveCategories() {
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(this.categories));
      this.notify('categoriesChange', this.categories);
    } catch (e) {
      console.error('Failed to save categories:', e);
    }
  }

  addCategory(name, color = '#6366F1', icon = 'tag') {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const exists = this.categories.some(c => c.name.toLowerCase() === trimmed.toLowerCase());
    if (exists) return null;

    const newCategory = {
      id: 'cat_' + generateId(),
      name: trimmed,
      color,
      icon
    };
    this.categories.push(newCategory);
    this.saveCategories();
    return newCategory;
  }

  deleteCategory(id) {
    this.categories = this.categories.filter(c => c.id !== id);
    this.saveCategories();
  }

  // ==========================================
  // TASKS MANAGEMENT (ASYNC PERSISTED)
  // ==========================================
  async addTask({ title, description = '', date, deadline = '', priority = 'medium', category = 'Other' }) {
    if (!title || !title.trim()) return null;

    const taskPayload = {
      title: title.trim(),
      description: description.trim(),
      date: date || getTodayDateString(),
      deadline: deadline || '',
      priority: priority.toLowerCase(),
      category: category || 'Other',
      completed: false
    };

    if (api.isAuthenticated()) {
      try {
        const createdTask = await api.createTask(taskPayload);
        const normalized = { ...createdTask, id: createdTask.id || createdTask._id };
        this.tasks.unshift(normalized);
        this.saveLocalCache();
        this.notify('tasksChange', this.tasks);
        return normalized;
      } catch (err) {
        toast.error(err.message || 'Failed to save task to backend');
        throw err;
      }
    } else {
      // Local fallback for guest preview
      const newTask = {
        ...taskPayload,
        id: generateId(),
        completedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.tasks.unshift(newTask);
      this.saveLocalCache();
      this.notify('tasksChange', this.tasks);
      return newTask;
    }
  }

  async updateTask(id, updates) {
    const idx = this.tasks.findIndex(t => t.id === id || t._id === id);
    if (idx === -1) return null;

    const existing = this.tasks[idx];
    const taskId = existing.id || existing._id;

    if (api.isAuthenticated()) {
      try {
        const updated = await api.updateTask(taskId, updates);
        const normalized = { ...updated, id: updated.id || updated._id };
        this.tasks[idx] = normalized;
        this.saveLocalCache();
        this.notify('tasksChange', this.tasks);
        return normalized;
      } catch (err) {
        toast.error(err.message || 'Failed to update task in backend');
        throw err;
      }
    } else {
      const updated = {
        ...existing,
        ...updates,
        updatedAt: new Date().toISOString()
      };
      if (updates.completed !== undefined && updates.completed !== existing.completed) {
        updated.completedAt = updates.completed ? new Date().toISOString() : null;
      }
      this.tasks[idx] = updated;
      this.saveLocalCache();
      this.notify('tasksChange', this.tasks);
      return updated;
    }
  }

  async toggleTaskCompletion(id) {
    const task = this.tasks.find(t => t.id === id || t._id === id);
    if (!task) return null;

    const taskId = task.id || task._id;
    const nextCompleted = !task.completed;

    if (api.isAuthenticated()) {
      try {
        const updated = await api.toggleTaskCompletion(taskId, nextCompleted);
        const normalized = { ...updated, id: updated.id || updated._id };
        const idx = this.tasks.findIndex(t => t.id === taskId || t._id === taskId);
        if (idx !== -1) this.tasks[idx] = normalized;
        this.saveLocalCache();
        this.notify('tasksChange', this.tasks);
        return normalized;
      } catch (err) {
        toast.error(err.message || 'Failed to update completion status in backend');
        throw err;
      }
    } else {
      return this.updateTask(taskId, { completed: nextCompleted });
    }
  }

  async deleteTask(id) {
    const task = this.tasks.find(t => t.id === id || t._id === id);
    if (!task) return false;
    const taskId = task.id || task._id;

    if (api.isAuthenticated()) {
      try {
        await api.deleteTask(taskId);
        this.tasks = this.tasks.filter(t => t.id !== taskId && t._id !== taskId);
        this.saveLocalCache();
        this.notify('tasksChange', this.tasks);
        return true;
      } catch (err) {
        toast.error(err.message || 'Failed to delete task from backend');
        return false;
      }
    } else {
      this.tasks = this.tasks.filter(t => t.id !== taskId && t._id !== taskId);
      this.saveLocalCache();
      this.notify('tasksChange', this.tasks);
      return true;
    }
  }

  getTaskById(id) {
    return this.tasks.find(t => t.id === id || t._id === id) || null;
  }

  getTasksByDate(dateStr) {
    return this.tasks.filter(t => t.date === dateStr);
  }

  getTodayTasks() {
    return this.getTasksByDate(getTodayDateString());
  }

  // ==========================================
  // WEEKLY GOALS (ASYNC PERSISTED)
  // ==========================================
  async addWeeklyGoal({ title, description = '', target = 10, currentProgress = 0, unit = 'items', startDate, endDate }) {
    if (!title || !title.trim()) return null;
    const week = getWeekStartAndEnd();

    const goalPayload = {
      title: title.trim(),
      description: description.trim(),
      target: Number(target) || 1,
      currentProgress: Number(currentProgress) || 0,
      unit: unit.trim() || 'items',
      startDate: startDate || week.startStr,
      endDate: endDate || week.endStr
    };

    if (api.isAuthenticated()) {
      try {
        const created = await api.createWeeklyGoal(goalPayload);
        const normalized = { ...created, id: created.id || created._id };
        this.weeklyGoals.unshift(normalized);
        this.saveLocalCache();
        this.notify('weeklyGoalsChange', this.weeklyGoals);
        return normalized;
      } catch (err) {
        toast.error(err.message || 'Failed to save weekly goal');
        throw err;
      }
    } else {
      const newGoal = {
        ...goalPayload,
        id: generateId(),
        createdAt: new Date().toISOString()
      };
      this.weeklyGoals.unshift(newGoal);
      this.saveLocalCache();
      this.notify('weeklyGoalsChange', this.weeklyGoals);
      return newGoal;
    }
  }

  async updateWeeklyGoal(id, updates) {
    const idx = this.weeklyGoals.findIndex(g => g.id === id || g._id === id);
    if (idx === -1) return null;

    const existing = this.weeklyGoals[idx];
    const goalId = existing.id || existing._id;

    if (api.isAuthenticated()) {
      try {
        const updated = await api.updateWeeklyGoal(goalId, updates);
        const normalized = { ...updated, id: updated.id || updated._id };
        this.weeklyGoals[idx] = normalized;
        this.saveLocalCache();
        this.notify('weeklyGoalsChange', this.weeklyGoals);
        return normalized;
      } catch (err) {
        toast.error(err.message || 'Failed to update weekly goal');
        throw err;
      }
    } else {
      const updated = { ...existing, ...updates };
      if (updates.target !== undefined) updated.target = Number(updates.target) || 1;
      if (updates.currentProgress !== undefined) {
        updated.currentProgress = Math.max(0, Math.min(Number(updates.currentProgress) || 0, updated.target));
      }
      this.weeklyGoals[idx] = updated;
      this.saveLocalCache();
      this.notify('weeklyGoalsChange', this.weeklyGoals);
      return updated;
    }
  }

  async incrementWeeklyGoalProgress(id, delta = 1) {
    const goal = this.weeklyGoals.find(g => g.id === id || g._id === id);
    if (!goal) return null;

    const nextProgress = Math.max(0, Math.min(goal.target, goal.currentProgress + delta));
    return this.updateWeeklyGoal(id, { currentProgress: nextProgress });
  }

  async deleteWeeklyGoal(id) {
    const goal = this.weeklyGoals.find(g => g.id === id || g._id === id);
    if (!goal) return false;
    const goalId = goal.id || goal._id;

    if (api.isAuthenticated()) {
      try {
        await api.deleteWeeklyGoal(goalId);
        this.weeklyGoals = this.weeklyGoals.filter(g => g.id !== goalId && g._id !== goalId);
        this.saveLocalCache();
        this.notify('weeklyGoalsChange', this.weeklyGoals);
        return true;
      } catch (err) {
        toast.error(err.message || 'Failed to delete weekly goal');
        return false;
      }
    } else {
      this.weeklyGoals = this.weeklyGoals.filter(g => g.id !== goalId && g._id !== goalId);
      this.saveLocalCache();
      this.notify('weeklyGoalsChange', this.weeklyGoals);
      return true;
    }
  }

  // ==========================================
  // 6-MONTH GOALS (ASYNC PERSISTED)
  // ==========================================
  async addSixMonthGoal({ title, description = '', startDate = '', targetDate = '', milestones = [], notes = '' }) {
    if (!title || !title.trim()) return null;

    const formattedMilestones = (milestones || []).map(m => ({
      id: m.id || generateId(),
      title: (typeof m === 'string' ? m : m.title).trim(),
      completed: !!m.completed
    })).filter(m => m.title);

    const goalPayload = {
      title: title.trim(),
      description: description.trim(),
      startDate: startDate || '2026-08',
      targetDate: targetDate || '2027-02',
      milestones: formattedMilestones,
      notes: notes.trim()
    };

    if (api.isAuthenticated()) {
      try {
        const created = await api.createSixMonthGoal(goalPayload);
        const normalized = { ...created, id: created.id || created._id };
        this.sixMonthGoals.unshift(normalized);
        this.saveLocalCache();
        this.notify('sixMonthGoalsChange', this.sixMonthGoals);
        return normalized;
      } catch (err) {
        toast.error(err.message || 'Failed to save 6-month goal');
        throw err;
      }
    } else {
      const completedCount = formattedMilestones.filter(m => m.completed).length;
      const progress = formattedMilestones.length > 0 
        ? Math.round((completedCount / formattedMilestones.length) * 100) 
        : 0;

      const newGoal = {
        ...goalPayload,
        id: generateId(),
        progress,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.sixMonthGoals.unshift(newGoal);
      this.saveLocalCache();
      this.notify('sixMonthGoalsChange', this.sixMonthGoals);
      return newGoal;
    }
  }

  async updateSixMonthGoal(id, updates) {
    const idx = this.sixMonthGoals.findIndex(g => g.id === id || g._id === id);
    if (idx === -1) return null;

    const existing = this.sixMonthGoals[idx];
    const goalId = existing.id || existing._id;

    if (api.isAuthenticated()) {
      try {
        const updated = await api.updateSixMonthGoal(goalId, updates);
        const normalized = { ...updated, id: updated.id || updated._id };
        this.sixMonthGoals[idx] = normalized;
        this.saveLocalCache();
        this.notify('sixMonthGoalsChange', this.sixMonthGoals);
        return normalized;
      } catch (err) {
        toast.error(err.message || 'Failed to update 6-month goal');
        throw err;
      }
    } else {
      const updated = {
        ...existing,
        ...updates,
        updatedAt: new Date().toISOString()
      };
      if (updated.milestones && updated.milestones.length > 0) {
        const completedCount = updated.milestones.filter(m => m.completed).length;
        updated.progress = Math.round((completedCount / updated.milestones.length) * 100);
      }
      this.sixMonthGoals[idx] = updated;
      this.saveLocalCache();
      this.notify('sixMonthGoalsChange', this.sixMonthGoals);
      return updated;
    }
  }

  async toggleMilestone(goalId, milestoneId) {
    const goal = this.sixMonthGoals.find(g => g.id === goalId || g._id === goalId);
    if (!goal || !goal.milestones) return null;

    const gId = goal.id || goal._id;
    const milestone = goal.milestones.find(m => m.id === milestoneId);
    if (!milestone) return null;

    const nextCompleted = !milestone.completed;

    if (api.isAuthenticated()) {
      try {
        const updated = await api.toggleMilestone(gId, milestoneId, nextCompleted);
        const normalized = { ...updated, id: updated.id || updated._id };
        const idx = this.sixMonthGoals.findIndex(g => g.id === gId || g._id === gId);
        if (idx !== -1) this.sixMonthGoals[idx] = normalized;
        this.saveLocalCache();
        this.notify('sixMonthGoalsChange', this.sixMonthGoals);
        return normalized;
      } catch (err) {
        toast.error(err.message || 'Failed to toggle milestone in backend');
        throw err;
      }
    } else {
      milestone.completed = nextCompleted;
      return this.updateSixMonthGoal(gId, { milestones: [...goal.milestones] });
    }
  }

  async addMilestone(goalId, milestoneTitle) {
    const goal = this.sixMonthGoals.find(g => g.id === goalId || g._id === goalId);
    if (!goal || !milestoneTitle || !milestoneTitle.trim()) return null;

    const newMilestone = {
      id: generateId(),
      title: milestoneTitle.trim(),
      completed: false
    };

    const updatedMilestones = [...(goal.milestones || []), newMilestone];
    return this.updateSixMonthGoal(goal.id || goal._id, { milestones: updatedMilestones });
  }

  async deleteMilestone(goalId, milestoneId) {
    const goal = this.sixMonthGoals.find(g => g.id === goalId || g._id === goalId);
    if (!goal || !goal.milestones) return null;

    const updatedMilestones = goal.milestones.filter(m => m.id !== milestoneId);
    return this.updateSixMonthGoal(goal.id || goal._id, { milestones: updatedMilestones });
  }

  async deleteSixMonthGoal(id) {
    const goal = this.sixMonthGoals.find(g => g.id === id || g._id === id);
    if (!goal) return false;
    const goalId = goal.id || goal._id;

    if (api.isAuthenticated()) {
      try {
        await api.deleteSixMonthGoal(goalId);
        this.sixMonthGoals = this.sixMonthGoals.filter(g => g.id !== goalId && g._id !== goalId);
        this.saveLocalCache();
        this.notify('sixMonthGoalsChange', this.sixMonthGoals);
        return true;
      } catch (err) {
        toast.error(err.message || 'Failed to delete 6-month goal');
        return false;
      }
    } else {
      this.sixMonthGoals = this.sixMonthGoals.filter(g => g.id !== goalId && g._id !== goalId);
      this.saveLocalCache();
      this.notify('sixMonthGoalsChange', this.sixMonthGoals);
      return true;
    }
  }

  // ==========================================
  // DYNAMIC COMPUTED METRICS
  // ==========================================
  getOverallStats() {
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, pending, rate };
  }

  getTodayStats() {
    const todayStr = getTodayDateString();
    const todayTasks = this.tasks.filter(t => t.date === todayStr);
    const total = todayTasks.length;
    const completed = todayTasks.filter(t => t.completed).length;
    const pending = total - completed;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, pending, rate, tasks: todayTasks };
  }

  getWeeklyStats() {
    const { startStr, endStr } = getWeekStartAndEnd();
    const weekTasks = this.tasks.filter(t => t.date >= startStr && t.date <= endStr);
    const total = weekTasks.length;
    const completed = weekTasks.filter(t => t.completed).length;
    const pending = total - completed;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, pending, rate, startStr, endStr };
  }

  getMonthlyStats(year = new Date().getFullYear(), month = new Date().getMonth()) {
    const monthStr = String(month + 1).padStart(2, '0');
    const prefix = `${year}-${monthStr}`;
    const monthTasks = this.tasks.filter(t => t.date && t.date.startsWith(prefix));
    const total = monthTasks.length;
    const completed = monthTasks.filter(t => t.completed).length;
    const pending = total - completed;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, pending, rate };
  }

  // ==========================================
  // SEED SAMPLE DATA FOR PREVIEW/FALLBACK
  // ==========================================
  seedInitialTasks() {
    const today = getTodayDateString();
    const d = new Date();
    const yesterdayDate = new Date(d);
    yesterdayDate.setDate(d.getDate() - 1);
    const yesterday = yesterdayDate.toISOString().split('T')[0];

    this.tasks = [
      {
        id: generateId(),
        title: 'Complete DSA Sliding Window Problems',
        description: 'Solve 4 hard problems on LeetCode covering maximum subarray and minimum window substring.',
        date: today,
        deadline: '10:30',
        priority: 'high',
        category: 'Study',
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: 'Complete Java Assignment',
        description: 'Implement multi-threaded producer-consumer queue and write unit tests.',
        date: today,
        deadline: '14:00',
        priority: 'medium',
        category: 'Study',
        completed: true,
        completedAt: new Date(Date.now() - 3600000).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: 'Study Machine Learning',
        description: 'Read chapter 4 on Random Forests and Gradient Boosting architectures.',
        date: today,
        deadline: '16:30',
        priority: 'high',
        category: 'Study',
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: 'Daily 30-Minute Cardio & Stretching',
        description: 'Morning 5km jog followed by full body mobility session.',
        date: today,
        deadline: '07:30',
        priority: 'medium',
        category: 'Fitness',
        completed: true,
        completedAt: new Date(Date.now() - 18000000).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: 'Review Pull Request for Team Project',
        description: 'Review backend API endpoint implementations and verify error response schemas.',
        date: today,
        deadline: '11:00',
        priority: 'high',
        category: 'Work',
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: 'Plan Weekly Meal Prep',
        description: 'Prepare grocery list for high protein meals and snacks.',
        date: today,
        deadline: '20:00',
        priority: 'low',
        category: 'Personal',
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: 'System Design Architecture Diagrams',
        description: 'Designed database cache and load balancer cluster diagram.',
        date: yesterday,
        deadline: '15:00',
        priority: 'high',
        category: 'Project',
        completed: true,
        completedAt: new Date(yesterdayDate.setHours(17, 0)).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
    this.saveLocalCache();
  }

  seedInitialWeeklyGoals() {
    const week = getWeekStartAndEnd();
    this.weeklyGoals = [
      {
        id: generateId(),
        title: 'Complete 20 DSA problems',
        description: 'Focus on sliding window, two pointers, and binary search patterns.',
        target: 20,
        currentProgress: 12,
        unit: 'problems',
        startDate: week.startStr,
        endDate: week.endStr,
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: 'Finish ML preprocessing module',
        description: 'Data cleaning, feature encoding, scaling, and PCA pipeline.',
        target: 1,
        currentProgress: 1,
        unit: 'module',
        startDate: week.startStr,
        endDate: week.endStr,
        createdAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: 'Complete project frontend',
        description: 'Build responsive components, animations, and dark mode.',
        target: 100,
        currentProgress: 80,
        unit: '%',
        startDate: week.startStr,
        endDate: week.endStr,
        createdAt: new Date().toISOString()
      }
    ];
    this.saveLocalCache();
  }

  seedInitialSixMonthGoals() {
    this.sixMonthGoals = [
      {
        id: generateId(),
        title: 'Become Strong in Machine Learning',
        description: 'Master core machine learning fundamentals, classical algorithms, deep neural nets, and end-to-end production deployment.',
        startDate: '2026-08',
        targetDate: '2027-02',
        progress: 43,
        milestones: [
          { id: generateId(), title: 'Python fundamentals & OOP', completed: true },
          { id: generateId(), title: 'NumPy & Vectorized operations', completed: true },
          { id: generateId(), title: 'Pandas & Exploratory Data Analysis', completed: true },
          { id: generateId(), title: 'Machine Learning algorithms (Regression, Trees, SVM)', completed: false },
          { id: generateId(), title: 'Deep Learning (PyTorch & CNNs/Transformers)', completed: false },
          { id: generateId(), title: 'ML End-to-End Capstone Project', completed: false },
          { id: generateId(), title: 'Deployment with FastAPI & Docker', completed: false }
        ],
        notes: 'Targeting Kaggle Competitions and building a full portfolio of 3 production-grade ML applications.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: 'Master Full-Stack Cloud Architecture',
        description: 'Deep dive into scalable distributed systems, microservices, cloud-native deployments, and database optimization.',
        startDate: '2026-07',
        targetDate: '2027-01',
        progress: 50,
        milestones: [
          { id: generateId(), title: 'Advanced Modern JavaScript & TypeScript', completed: true },
          { id: generateId(), title: 'Frontend Architecture & State Management', completed: true },
          { id: generateId(), title: 'High-Throughput Backend REST/GraphQL APIs', completed: true },
          { id: generateId(), title: 'SQL & NoSQL Database Indexing & Caching', completed: false },
          { id: generateId(), title: 'Kubernetes & CI/CD Pipelines', completed: false },
          { id: generateId(), title: 'AWS Cloud Solutions Architect Certification', completed: false }
        ],
        notes: 'Building high availability distributed caching engine and real-time event streaming showcase.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
    this.saveLocalCache();
  }

  // ==========================================
  // BACKUP & RESTORE
  // ==========================================
  exportAllData() {
    return JSON.stringify({
      version: '2.0',
      exportedAt: new Date().toISOString(),
      tasks: this.tasks,
      weeklyGoals: this.weeklyGoals,
      sixMonthGoals: this.sixMonthGoals,
      categories: this.categories,
      settings: this.settings
    }, null, 2);
  }

  async importData(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (data.tasks) this.tasks = data.tasks;
      if (data.weeklyGoals) this.weeklyGoals = data.weeklyGoals;
      if (data.sixMonthGoals) this.sixMonthGoals = data.sixMonthGoals;
      if (data.categories) this.categories = data.categories;
      if (data.settings) this.settings = { ...DEFAULT_SETTINGS, ...data.settings };

      this.saveLocalCache();
      this.saveCategories();
      this.saveSettings();
      this.notify('stateChange', { event: 'imported' });
      return true;
    } catch (e) {
      console.error('Import failed:', e);
      return false;
    }
  }

  async resetAllData() {
    localStorage.removeItem(STORAGE_KEYS.CACHE_TASKS);
    localStorage.removeItem(STORAGE_KEYS.CACHE_WEEKLY_GOALS);
    localStorage.removeItem(STORAGE_KEYS.CACHE_SIX_MONTH_GOALS);
    localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);

    this.init();
    this.notify('stateChange', { event: 'reset' });
  }
}

export const store = new Store();
