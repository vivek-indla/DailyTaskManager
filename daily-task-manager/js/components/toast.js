/**
 * Toast Notification Component
 */

import { escapeHtml } from '../utils/helpers.js';

class ToastManager {
  constructor() {
    this.container = null;
  }

  ensureContainer() {
    if (!this.container) {
      this.container = document.getElementById('toast-container');
      if (!this.container) {
        this.container = document.createElement('div');
        this.container.id = 'toast-container';
        this.container.className = 'toast-container';
        document.body.appendChild(this.container);
      }
    }
  }

  show(message, type = 'info', duration = 3000) {
    this.ensureContainer();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type} animate-fade-in`;

    const iconName = type === 'success' ? 'check-circle' : type === 'error' ? 'alert-circle' : 'info';
    
    toast.innerHTML = `
      <i data-lucide="${iconName}" style="width:18px;height:18px;color:${type==='success'?'var(--success-500)':type==='error'?'var(--danger-500)':'var(--primary-500)'}"></i>
      <span class="toast-message">${escapeHtml(message)}</span>
    `;

    this.container.appendChild(toast);
    
    if (window.lucide) {
      window.lucide.createIcons({ root: toast });
    }

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 250);
    }, duration);
  }

  success(msg) { this.show(msg, 'success'); }
  error(msg) { this.show(msg, 'error'); }
  info(msg) { this.show(msg, 'info'); }
}

export const toast = new ToastManager();
