/**
 * Sidebar and Navigation Controller
 */

import { store } from '../store.js';

class SidebarController {
  constructor() {
    this.currentView = 'dashboard';
    this.sidebarEl = null;
    this.backdropEl = null;
    this.onNavigateCallback = null;
  }

  init(onNavigate) {
    this.onNavigateCallback = onNavigate;
    this.sidebarEl = document.getElementById('sidebar');
    this.backdropEl = document.getElementById('sidebar-backdrop');

    // Sidebar Toggle Button
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    if (toggleBtn) {
      toggleBtn.onclick = () => this.toggleSidebar();
    }

    if (this.backdropEl) {
      this.backdropEl.onclick = () => this.closeSidebar();
    }

    // Sidebar Nav Items
    const navItems = document.querySelectorAll('.nav-item, .bottom-nav-item');
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const view = item.dataset.view;
        if (view) {
          this.navigateTo(view);
          this.closeSidebar();
        }
      });
    });

    // Subscribe to store changes to update sidebar badge counters
    store.subscribe('tasksChange', () => this.updateBadges());
    this.updateBadges();
  }

  navigateTo(viewName) {
    this.currentView = viewName;
    
    // Update active class on desktop sidebar
    document.querySelectorAll('.nav-item').forEach(item => {
      if (item.dataset.view === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Update active class on mobile bottom nav
    document.querySelectorAll('.bottom-nav-item').forEach(item => {
      if (item.dataset.view === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    if (this.onNavigateCallback) {
      this.onNavigateCallback(viewName);
    }
  }

  toggleSidebar() {
    if (this.sidebarEl) {
      this.sidebarEl.classList.toggle('open');
      if (this.backdropEl) {
        this.backdropEl.classList.toggle('active', this.sidebarEl.classList.contains('open'));
      }
    }
  }

  closeSidebar() {
    if (this.sidebarEl) {
      this.sidebarEl.classList.remove('open');
      if (this.backdropEl) {
        this.backdropEl.classList.remove('active');
      }
    }
  }

  updateBadges() {
    const todayStats = store.getTodayStats();
    const overallStats = store.getOverallStats();

    // Update Daily Tasks Pending Badge
    const taskBadge = document.getElementById('nav-task-badge');
    if (taskBadge) {
      taskBadge.textContent = todayStats.pending > 0 ? todayStats.pending : '';
      taskBadge.style.display = todayStats.pending > 0 ? 'inline-block' : 'none';
    }

    // Update Sidebar Quick Progress Widget
    const progressFill = document.getElementById('sidebar-quick-progress-fill');
    const progressText = document.getElementById('sidebar-quick-progress-text');
    if (progressFill && progressText) {
      progressFill.style.width = `${todayStats.rate}%`;
      progressText.textContent = `${todayStats.completed}/${todayStats.total} (${todayStats.rate}%)`;
    }
  }
}

export const sidebar = new SidebarController();
