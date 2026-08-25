/**
 * Main Application Bootstrap & Router for Daily Tasks Manager
 * Connected to Python Flask Backend & MongoDB Atlas Persistent Database.
 */

import { api } from './api.js';
import { store } from './store.js';
import { sidebar } from './components/sidebar.js';
import { modal } from './components/modal.js';
import { authModal } from './components/authModal.js';
import { toast } from './components/toast.js';

import { dashboardView } from './views/dashboardView.js';
import { tasksView } from './views/tasksView.js';
import { weeklyGoalsView } from './views/weeklyGoalsView.js';
import { sixMonthGoalsView } from './views/sixMonthGoalsView.js';
import { calendarView } from './views/calendarView.js';
import { progressView } from './views/progressView.js';
import { settingsView } from './views/settingsView.js';

class App {
  constructor() {
    this.currentView = 'dashboard';
    this.contentArea = null;
  }

  init() {
    this.contentArea = document.getElementById('main-content-area');
    
    // Initialize Sidebar Navigation
    sidebar.init((viewName) => this.navigateTo(viewName));

    // Initialize Header Controls
    this.initHeaderControls();

    // Global Event Listeners
    this.initGlobalEvents();

    // Update User Header Profile Badge
    this.updateUserHeader();

    // Render Initial View
    this.navigateTo('dashboard');
  }

  navigateTo(viewName) {
    this.currentView = viewName;
    if (!this.contentArea) return;

    window.scrollTo({ top: 0, behavior: 'smooth' });

    switch (viewName) {
      case 'dashboard':
        dashboardView.render(this.contentArea);
        break;
      case 'tasks':
        tasksView.render(this.contentArea);
        break;
      case 'weekly-goals':
        weeklyGoalsView.render(this.contentArea);
        break;
      case 'six-month-goals':
        sixMonthGoalsView.render(this.contentArea);
        break;
      case 'calendar':
        calendarView.render(this.contentArea);
        break;
      case 'progress':
        progressView.render(this.contentArea);
        break;
      case 'settings':
        settingsView.render(this.contentArea);
        break;
      default:
        dashboardView.render(this.contentArea);
    }
  }

  updateUserHeader() {
    const userBtn = document.getElementById('header-user-btn');
    const userNameLabel = document.getElementById('header-user-name');
    const userAvatar = document.getElementById('header-user-avatar');

    if (!userBtn || !userNameLabel || !userAvatar) return;

    const user = store.currentUser || api.getUser();
    if (user && api.isAuthenticated()) {
      const initial = (user.name || user.email || 'U')[0].toUpperCase();
      userNameLabel.textContent = user.name || user.email.split('@')[0];
      userNameLabel.style.display = 'inline-block';
      userAvatar.textContent = initial;
      userBtn.title = `Logged in as ${user.name || user.email} (Click to manage)`;
    } else {
      userNameLabel.textContent = 'Sign In';
      userNameLabel.style.display = 'inline-block';
      userAvatar.innerHTML = '<i data-lucide="user" style="width:14px;height:14px;"></i>';
      userBtn.title = 'Sign In / Connect to Cloud Database';
      if (window.lucide) window.lucide.createIcons({ root: userAvatar });
    }
  }

  initHeaderControls() {
    // User Auth Header Button
    const userBtn = document.getElementById('header-user-btn');
    if (userBtn) {
      userBtn.onclick = () => {
        if (api.isAuthenticated() && store.currentUser) {
          modal.openDeleteConfirmModal({
            title: 'Account & Cloud Sync',
            message: `You are signed in as ${store.currentUser.name || store.currentUser.email}. Would you like to sign out?`,
            onConfirm: () => {
              api.logout();
              toast.info('Signed out successfully.');
            }
          });
          // Adjust button label for confirm modal
          const confirmBtn = document.querySelector('#modal-backdrop .btn-danger');
          if (confirmBtn) confirmBtn.textContent = 'Sign Out';
        } else {
          authModal.open('login', (user) => {
            this.updateUserHeader();
            this.navigateTo(this.currentView);
          });
        }
      };
    }

    // Header Theme Toggle Button
    const themeBtn = document.getElementById('header-theme-toggle-btn');
    if (themeBtn) {
      themeBtn.onclick = () => {
        const newTheme = store.toggleTheme();
        toast.info(`Switched to ${newTheme} mode`);
        this.navigateTo(this.currentView);
      };
    }

    // Header "+ New Task" Button
    const headerAddBtn = document.getElementById('header-add-task-btn');
    if (headerAddBtn) {
      headerAddBtn.onclick = () => modal.openTaskModal();
    }

    // Header Search Input
    const headerSearch = document.getElementById('header-global-search');
    if (headerSearch) {
      headerSearch.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const val = headerSearch.value.trim();
          tasksView.searchQuery = val;
          sidebar.navigateTo('tasks');
          this.navigateTo('tasks');
        }
      });
    }

    // Notification Dropdown Action
    const notifBtn = document.getElementById('header-notifications-btn');
    if (notifBtn) {
      notifBtn.onclick = () => {
        const todayStats = store.getTodayStats();
        toast.info(`You have ${todayStats.pending} pending tasks remaining for today!`);
      };
    }
  }

  initGlobalEvents() {
    // Listen for auth changes
    window.addEventListener('auth-changed', (e) => {
      this.updateUserHeader();
      this.navigateTo(this.currentView);
    });

    // Listen for programmatic navigation requests from inner widgets
    window.addEventListener('navigate-to', (e) => {
      const targetView = e.detail;
      sidebar.navigateTo(targetView);
      this.navigateTo(targetView);
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
      const isInput = activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select';

      // Global Search shortcut (Ctrl+K or Cmd+K)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const headerSearch = document.getElementById('header-global-search');
        if (headerSearch) {
          headerSearch.focus();
          headerSearch.select();
        }
        return;
      }

      // Quick 'N' shortcut for New Task
      if (!isInput && e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const modalBackdrop = document.getElementById('modal-backdrop');
        if (!modalBackdrop || !modalBackdrop.classList.contains('active')) {
          e.preventDefault();
          modal.openTaskModal();
        }
      }
    });

    // Subscribe to store updates to keep UI synced
    store.subscribe('tasksChange', () => {
      if (this.currentView === 'dashboard' || this.currentView === 'tasks' || this.currentView === 'calendar' || this.currentView === 'progress') {
        this.navigateTo(this.currentView);
      }
    });

    store.subscribe('weeklyGoalsChange', () => {
      if (this.currentView === 'dashboard' || this.currentView === 'weekly-goals') {
        this.navigateTo(this.currentView);
      }
    });

    store.subscribe('sixMonthGoalsChange', () => {
      if (this.currentView === 'six-month-goals') {
        this.navigateTo(this.currentView);
      }
    });
  }
}

// Bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
});
