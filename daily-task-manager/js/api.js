/**
 * REST API Client for Daily Tasks Manager
 * Connects frontend views and store directly to Flask Backend & MongoDB Atlas.
 */

// Default API base URL; customizable via global window or localStorage for production Vercel deployment
const getApiBaseUrl = () => {
  // Check if Vite / build environment injected VITE_API_URL
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/+$/, '');
  }
  if (window.__ENV__ && window.__ENV__.VITE_API_URL) {
    return window.__ENV__.VITE_API_URL.replace(/\/+$/, '');
  }
  const customUrl = localStorage.getItem('dtm_api_url');
  if (customUrl) {
    return customUrl.replace(/\/+$/, '');
  }
  // Production backend
return 'https://daily-task-manager-backend.onrender.com/api';
};

class ApiClient {
  constructor() {
    this.tokenKey = 'dtm_token';
    this.userKey = 'dtm_user';
  }

  getBaseUrl() {
    return getApiBaseUrl();
  }

  getToken() {
    return localStorage.getItem(this.tokenKey);
  }

  setToken(token) {
    if (token) {
      localStorage.setItem(this.tokenKey, token);
    } else {
      localStorage.removeItem(this.tokenKey);
    }
  }

  getUser() {
    try {
      const u = localStorage.getItem(this.userKey);
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  }

  setUser(user) {
    if (user) {
      localStorage.setItem(this.userKey, JSON.stringify(user));
    } else {
      localStorage.removeItem(this.userKey);
    }
  }

  isAuthenticated() {
    return !!this.getToken();
  }

  logout() {
    this.setToken(null);
    this.setUser(null);
    window.dispatchEvent(new CustomEvent('auth-changed', { detail: { isAuthenticated: false } }));
  }

  async request(endpoint, options = {}) {
    const baseUrl = this.getBaseUrl();
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${baseUrl}${cleanEndpoint}`;

    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        // Token expired or invalid
        console.warn('Authentication expired or unauthorized request.');
        if (this.isAuthenticated()) {
          this.logout();
        }
      }

      if (!response.ok) {
        const errorMsg = data.message || `Request failed with status ${response.status}`;
        const error = new Error(errorMsg);
        error.status = response.status;
        error.data = data;
        throw error;
      }

      return data;
    } catch (err) {
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        const connError = new Error('Unable to connect to the server. Please check your network or verify the backend is running.');
        connError.isNetworkError = true;
        throw connError;
      }
      throw err;
    }
  }

  // ==========================================
  // 1. HEALTH CHECK
  // ==========================================
  async checkHealth() {
    return this.request('/health', { method: 'GET' });
  }

  // ==========================================
  // 2. AUTHENTICATION
  // ==========================================
  async register(name, email, password) {
    const res = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
    if (res.token) {
      this.setToken(res.token);
      this.setUser(res.user);
      window.dispatchEvent(new CustomEvent('auth-changed', { detail: { isAuthenticated: true, user: res.user } }));
    }
    return res;
  }

  async login(email, password) {
    const res = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (res.token) {
      this.setToken(res.token);
      this.setUser(res.user);
      window.dispatchEvent(new CustomEvent('auth-changed', { detail: { isAuthenticated: true, user: res.user } }));
    }
    return res;
  }

  async getMe() {
    try {
      const res = await this.request('/auth/me', { method: 'GET' });
      if (res.user) {
        this.setUser(res.user);
      }
      return res.user;
    } catch (e) {
      this.logout();
      return null;
    }
  }

  // ==========================================
  // 3. TASKS CRUD & COMPLETE
  // ==========================================
  async getTasks(params = {}) {
    const searchParams = new URLSearchParams();
    if (params.date) searchParams.append('date', params.date);
    if (params.status && params.status !== 'all') searchParams.append('status', params.status);
    if (params.priority && params.priority !== 'all') searchParams.append('priority', params.priority);
    if (params.category && params.category !== 'all') searchParams.append('category', params.category);
    if (params.search) searchParams.append('search', params.search);

    const query = searchParams.toString();
    const endpoint = query ? `/tasks?${query}` : '/tasks';
    const res = await this.request(endpoint, { method: 'GET' });
    return res.tasks || [];
  }

  async getTask(taskId) {
    const res = await this.request(`/tasks/${taskId}`, { method: 'GET' });
    return res.task;
  }

  async createTask(taskData) {
    const res = await this.request('/tasks', {
      method: 'POST',
      body: JSON.stringify(taskData)
    });
    return res.task;
  }

  async updateTask(taskId, updates) {
    const res = await this.request(`/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
    return res.task;
  }

  async toggleTaskCompletion(taskId, completed) {
    const res = await this.request(`/tasks/${taskId}/complete`, {
      method: 'PATCH',
      body: JSON.stringify({ completed })
    });
    return res.task;
  }

  async deleteTask(taskId) {
    const res = await this.request(`/tasks/${taskId}`, {
      method: 'DELETE'
    });
    return res.success;
  }

  // ==========================================
  // 4. WEEKLY GOALS
  // ==========================================
  async getWeeklyGoals() {
    const res = await this.request('/goals/weekly', { method: 'GET' });
    return res.goals || [];
  }

  async createWeeklyGoal(goalData) {
    const res = await this.request('/goals/weekly', {
      method: 'POST',
      body: JSON.stringify(goalData)
    });
    return res.goal;
  }

  async updateWeeklyGoal(goalId, updates) {
    const res = await this.request(`/goals/weekly/${goalId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
    return res.goal;
  }

  async deleteWeeklyGoal(goalId) {
    const res = await this.request(`/goals/weekly/${goalId}`, {
      method: 'DELETE'
    });
    return res.success;
  }

  // ==========================================
  // 5. 6-MONTH GOALS & MILESTONES
  // ==========================================
  async getSixMonthGoals() {
    const res = await this.request('/goals/six-month', { method: 'GET' });
    return res.goals || [];
  }

  async createSixMonthGoal(goalData) {
    const res = await this.request('/goals/six-month', {
      method: 'POST',
      body: JSON.stringify(goalData)
    });
    return res.goal;
  }

  async updateSixMonthGoal(goalId, updates) {
    const res = await this.request(`/goals/six-month/${goalId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
    return res.goal;
  }

  async toggleMilestone(goalId, milestoneId, completed) {
    const res = await this.request(`/goals/six-month/${goalId}/milestones/${milestoneId}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed })
    });
    return res.goal;
  }

  async deleteSixMonthGoal(goalId) {
    const res = await this.request(`/goals/six-month/${goalId}`, {
      method: 'DELETE'
    });
    return res.success;
  }

  // ==========================================
  // 6. PROGRESS & DASHBOARD ANALYTICS
  // ==========================================
  async getDashboardStats() {
    return this.request('/progress/dashboard', { method: 'GET' });
  }

  async getDailyStats(date) {
    const endpoint = date ? `/progress/daily?date=${date}` : '/progress/daily';
    return this.request(endpoint, { method: 'GET' });
  }

  async getWeeklyStats(startDate, endDate) {
    let endpoint = '/progress/weekly';
    if (startDate && endDate) {
      endpoint += `?startDate=${startDate}&endDate=${endDate}`;
    }
    return this.request(endpoint, { method: 'GET' });
  }

  async getMonthlyStats(year, month) {
    let endpoint = '/progress/monthly';
    if (year && month) {
      endpoint += `?year=${year}&month=${month}`;
    }
    return this.request(endpoint, { method: 'GET' });
  }

  async getProgressHistory(days = 14) {
    const res = await this.request(`/progress/history?days=${days}`, { method: 'GET' });
    return res.history || [];
  }

  async getCategoryDistribution() {
    const res = await this.request('/progress/categories', { method: 'GET' });
    return res.distribution || {};
  }
}

export const api = new ApiClient();
