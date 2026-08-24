/**
 * Central State Management Store for Daily Tasks Manager
 * Encapsulates LocalStorage persistence, reactive event dispatching, and sample data seeding.
 */

import { generateId } from './utils/helpers.js';
import { getTodayDateString, getWeekStartAndEnd } from './utils/dateUtils.js';

const STORAGE_KEYS = {
  TASKS: 'dtm_tasks_v1',
  WEEKLY_GOALS: 'dtm_weekly_goals_v1',
  SIX_MONTH_GOALS: 'dtm_six_month_goals_v1',
  CATEGORIES: 'dtm_categories_v1',
  SETTINGS: 'dtm_settings_v1'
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

    this.init();
  }

  init() {
    this.loadSettings();
    this.loadCategories();
    this.loadTasks();
    this.loadWeeklyGoals();
    this.loadSixMonthGoals();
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
        try { cb(data); } catch (err) { console.error('Subscription error:', err); }
      });
    }
    // Always trigger generic stateChange listener
    if (event !== 'stateChange' && this.subscribers.has('stateChange')) {
      this.subscribers.get('stateChange').forEach(cb => {
        try { cb({ event, data }); } catch (err) { console.error('State change listener error:', err); }
      });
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
      console.warn('Failed to load settings:', e);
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
  // TASKS MANAGEMENT
  // ==========================================
  loadTasks() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.TASKS);
      if (saved) {
        this.tasks = JSON.parse(saved);
      } else {
        this.seedInitialTasks();
      }
    } catch (e) {
      console.warn('Failed to load tasks:', e);
      this.seedInitialTasks();
    }
  }

  seedInitialTasks() {
    const today = getTodayDateString();
    
    // Calculate past dates for historical demo data
    const d = new Date();
    const yesterdayDate = new Date(d);
    yesterdayDate.setDate(d.getDate() - 1);
    const yesterday = yesterdayDate.toISOString().split('T')[0];

    const twoDaysAgoDate = new Date(d);
    twoDaysAgoDate.setDate(d.getDate() - 2);
    const twoDaysAgo = twoDaysAgoDate.toISOString().split('T')[0];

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
      // Historical tasks for Yesterday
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
      },
      {
        id: generateId(),
        title: 'Core Java Concurrency Revisions',
        description: 'Reviewed synchronized blocks, Volatile, and Atomic variables.',
        date: yesterday,
        deadline: '18:00',
        priority: 'medium',
        category: 'Study',
        completed: true,
        completedAt: new Date(yesterdayDate.setHours(19, 30)).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: 'Draft Project Milestone Report',
        description: 'Sent weekly progress summary to project mentor.',
        date: yesterday,
        deadline: '21:00',
        priority: 'low',
        category: 'Work',
        completed: true,
        completedAt: new Date(yesterdayDate.setHours(21, 15)).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      // Historical tasks for 2 Days Ago
      {
        id: generateId(),
        title: 'Dockerize Frontend Application',
        description: 'Multi-stage Dockerfile build for lightweight deployment.',
        date: twoDaysAgo,
        deadline: '16:00',
        priority: 'high',
        category: 'Project',
        completed: true,
        completedAt: new Date(twoDaysAgoDate.setHours(16, 45)).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: generateId(),
        title: 'Complete 5 Binary Tree Practice Problems',
        description: 'Inorder, preorder, postorder, and lowest common ancestor.',
        date: twoDaysAgo,
        deadline: '12:00',
        priority: 'high',
        category: 'Study',
        completed: true,
        completedAt: new Date(twoDaysAgoDate.setHours(14, 0)).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
    this.saveTasks();
  }

  saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(this.tasks));
      this.notify('tasksChange', this.tasks);
    } catch (e) {
      console.error('Failed to save tasks:', e);
    }
  }

  addTask({ title, description = '', date, deadline = '', priority = 'medium', category = 'Other' }) {
    if (!title || !title.trim()) return null;

    const newTask = {
      id: generateId(),
      title: title.trim(),
      description: description.trim(),
      date: date || getTodayDateString(),
      deadline: deadline || '',
      priority: priority.toLowerCase(),
      category: category || 'Other',
      completed: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.tasks.unshift(newTask);
    this.saveTasks();
    return newTask;
  }

  updateTask(id, updates) {
    const idx = this.tasks.findIndex(t => t.id === id);
    if (idx === -1) return null;

    const existing = this.tasks[idx];
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    // If completed status changed
    if (updates.completed !== undefined && updates.completed !== existing.completed) {
      updated.completedAt = updates.completed ? new Date().toISOString() : null;
    }

    this.tasks[idx] = updated;
    this.saveTasks();
    return updated;
  }

  toggleTaskCompletion(id) {
    const task = this.tasks.find(t => t.id === id);
    if (!task) return null;

    return this.updateTask(id, {
      completed: !task.completed
    });
  }

  deleteTask(id) {
    const initialLen = this.tasks.length;
    this.tasks = this.tasks.filter(t => t.id !== id);
    if (this.tasks.length !== initialLen) {
      this.saveTasks();
      return true;
    }
    return false;
  }

  getTaskById(id) {
    return this.tasks.find(t => t.id === id) || null;
  }

  getTasksByDate(dateStr) {
    return this.tasks.filter(t => t.date === dateStr);
  }

  getTodayTasks() {
    return this.getTasksByDate(getTodayDateString());
  }

  // ==========================================
  // WEEKLY GOALS MANAGEMENT
  // ==========================================
  loadWeeklyGoals() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WEEKLY_GOALS);
      if (saved) {
        this.weeklyGoals = JSON.parse(saved);
      } else {
        this.seedInitialWeeklyGoals();
      }
    } catch (e) {
      this.seedInitialWeeklyGoals();
    }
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
      },
      {
        id: generateId(),
        title: 'Read 3 chapters of System Design',
        description: 'Rate limiting, message queues, and distributed cache.',
        target: 3,
        currentProgress: 2,
        unit: 'chapters',
        startDate: week.startStr,
        endDate: week.endStr,
        createdAt: new Date().toISOString()
      }
    ];
    this.saveWeeklyGoals();
  }

  saveWeeklyGoals() {
    try {
      localStorage.setItem(STORAGE_KEYS.WEEKLY_GOALS, JSON.stringify(this.weeklyGoals));
      this.notify('weeklyGoalsChange', this.weeklyGoals);
    } catch (e) {
      console.error('Failed to save weekly goals:', e);
    }
  }

  addWeeklyGoal({ title, description = '', target = 10, currentProgress = 0, unit = 'items', startDate, endDate }) {
    if (!title || !title.trim()) return null;
    const week = getWeekStartAndEnd();

    const newGoal = {
      id: generateId(),
      title: title.trim(),
      description: description.trim(),
      target: Number(target) || 1,
      currentProgress: Number(currentProgress) || 0,
      unit: unit.trim() || 'items',
      startDate: startDate || week.startStr,
      endDate: endDate || week.endStr,
      createdAt: new Date().toISOString()
    };

    this.weeklyGoals.unshift(newGoal);
    this.saveWeeklyGoals();
    return newGoal;
  }

  updateWeeklyGoal(id, updates) {
    const idx = this.weeklyGoals.findIndex(g => g.id === id);
    if (idx === -1) return null;

    const existing = this.weeklyGoals[idx];
    const updated = {
      ...existing,
      ...updates
    };

    if (updates.target !== undefined) updated.target = Number(updates.target) || 1;
    if (updates.currentProgress !== undefined) {
      updated.currentProgress = Math.max(0, Math.min(Number(updates.currentProgress) || 0, updated.target));
    }

    this.weeklyGoals[idx] = updated;
    this.saveWeeklyGoals();
    return updated;
  }

  incrementWeeklyGoalProgress(id, delta = 1) {
    const goal = this.weeklyGoals.find(g => g.id === id);
    if (!goal) return null;

    const nextProgress = Math.max(0, Math.min(goal.target, goal.currentProgress + delta));
    return this.updateWeeklyGoal(id, { currentProgress: nextProgress });
  }

  deleteWeeklyGoal(id) {
    const initialLen = this.weeklyGoals.length;
    this.weeklyGoals = this.weeklyGoals.filter(g => g.id !== id);
    if (this.weeklyGoals.length !== initialLen) {
      this.saveWeeklyGoals();
      return true;
    }
    return false;
  }

  // ==========================================
  // 6-MONTH GOALS MANAGEMENT
  // ==========================================
  loadSixMonthGoals() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SIX_MONTH_GOALS);
      if (saved) {
        this.sixMonthGoals = JSON.parse(saved);
      } else {
        this.seedInitialSixMonthGoals();
      }
    } catch (e) {
      this.seedInitialSixMonthGoals();
    }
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
    this.saveSixMonthGoals();
  }

  saveSixMonthGoals() {
    try {
      localStorage.setItem(STORAGE_KEYS.SIX_MONTH_GOALS, JSON.stringify(this.sixMonthGoals));
      this.notify('sixMonthGoalsChange', this.sixMonthGoals);
    } catch (e) {
      console.error('Failed to save 6-month goals:', e);
    }
  }

  addSixMonthGoal({ title, description = '', startDate = '', targetDate = '', milestones = [], notes = '' }) {
    if (!title || !title.trim()) return null;

    const formattedMilestones = (milestones || []).map(m => ({
      id: m.id || generateId(),
      title: (typeof m === 'string' ? m : m.title).trim(),
      completed: !!m.completed
    })).filter(m => m.title);

    const completedCount = formattedMilestones.filter(m => m.completed).length;
    const progress = formattedMilestones.length > 0 
      ? Math.round((completedCount / formattedMilestones.length) * 100) 
      : 0;

    const newGoal = {
      id: generateId(),
      title: title.trim(),
      description: description.trim(),
      startDate: startDate || '2026-08',
      targetDate: targetDate || '2027-02',
      progress,
      milestones: formattedMilestones,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.sixMonthGoals.unshift(newGoal);
    this.saveSixMonthGoals();
    return newGoal;
  }

  updateSixMonthGoal(id, updates) {
    const idx = this.sixMonthGoals.findIndex(g => g.id === id);
    if (idx === -1) return null;

    const existing = this.sixMonthGoals[idx];
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    // Recalculate progress based on milestones if milestones exist
    if (updated.milestones && updated.milestones.length > 0) {
      const completedCount = updated.milestones.filter(m => m.completed).length;
      updated.progress = Math.round((completedCount / updated.milestones.length) * 100);
    }

    this.sixMonthGoals[idx] = updated;
    this.saveSixMonthGoals();
    return updated;
  }

  toggleMilestone(goalId, milestoneId) {
    const goal = this.sixMonthGoals.find(g => g.id === goalId);
    if (!goal || !goal.milestones) return null;

    const milestone = goal.milestones.find(m => m.id === milestoneId);
    if (!milestone) return null;

    milestone.completed = !milestone.completed;
    return this.updateSixMonthGoal(goalId, { milestones: [...goal.milestones] });
  }

  addMilestone(goalId, milestoneTitle) {
    const goal = this.sixMonthGoals.find(g => g.id === goalId);
    if (!goal || !milestoneTitle || !milestoneTitle.trim()) return null;

    const newMilestone = {
      id: generateId(),
      title: milestoneTitle.trim(),
      completed: false
    };

    const updatedMilestones = [...(goal.milestones || []), newMilestone];
    return this.updateSixMonthGoal(goalId, { milestones: updatedMilestones });
  }

  deleteMilestone(goalId, milestoneId) {
    const goal = this.sixMonthGoals.find(g => g.id === goalId);
    if (!goal || !goal.milestones) return null;

    const updatedMilestones = goal.milestones.filter(m => m.id !== milestoneId);
    return this.updateSixMonthGoal(goalId, { milestones: updatedMilestones });
  }

  deleteSixMonthGoal(id) {
    const initialLen = this.sixMonthGoals.length;
    this.sixMonthGoals = this.sixMonthGoals.filter(g => g.id !== id);
    if (this.sixMonthGoals.length !== initialLen) {
      this.saveSixMonthGoals();
      return true;
    }
    return false;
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
  // BACKUP, RESTORE & RESET
  // ==========================================
  exportAllData() {
    return JSON.stringify({
      version: '1.0',
      exportedAt: new Date().toISOString(),
      tasks: this.tasks,
      weeklyGoals: this.weeklyGoals,
      sixMonthGoals: this.sixMonthGoals,
      categories: this.categories,
      settings: this.settings
    }, null, 2);
  }

  importData(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (data.tasks) this.tasks = data.tasks;
      if (data.weeklyGoals) this.weeklyGoals = data.weeklyGoals;
      if (data.sixMonthGoals) this.sixMonthGoals = data.sixMonthGoals;
      if (data.categories) this.categories = data.categories;
      if (data.settings) this.settings = { ...DEFAULT_SETTINGS, ...data.settings };

      this.saveTasks();
      this.saveWeeklyGoals();
      this.saveSixMonthGoals();
      this.saveCategories();
      this.saveSettings();
      return true;
    } catch (e) {
      console.error('Import failed:', e);
      return false;
    }
  }

  resetAllData() {
    localStorage.removeItem(STORAGE_KEYS.TASKS);
    localStorage.removeItem(STORAGE_KEYS.WEEKLY_GOALS);
    localStorage.removeItem(STORAGE_KEYS.SIX_MONTH_GOALS);
    localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);

    this.init();
    this.notify('stateChange', { event: 'reset' });
  }
}

export const store = new Store();
