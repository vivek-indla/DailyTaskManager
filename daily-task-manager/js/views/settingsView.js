/**
 * Settings View Controller
 * Manage themes, categories, sounds, JSON export/import backup, and data reset.
 */

import { store } from '../store.js';
import { modal } from '../components/modal.js';
import { toast } from '../components/toast.js';
import { escapeHtml } from '../utils/helpers.js';

class SettingsView {
  constructor() {
    this.container = null;
  }

  render(container) {
    this.container = container;
    const settings = store.settings;
    const categories = store.categories;

    this.container.innerHTML = `
      <div class="settings-view animate-fade-in">
        <!-- Header -->
        <div>
          <h1 style="font-size:1.65rem;font-weight:800;display:flex;align-items:center;gap:0.6rem;">
            <i data-lucide="settings" style="color:var(--primary-500)"></i>
            <span>Preferences & Settings</span>
          </h1>
          <p style="font-size:0.88rem;color:var(--text-secondary);margin-top:0.2rem;">
            Customize your workflow environment, categories, and manage data backups.
          </p>
        </div>

        <!-- 1. Appearance & Theme -->
        <div class="settings-section-card">
          <h2 class="card-title" style="font-size:1.1rem;">
            <i data-lucide="palette" style="color:var(--primary-500)"></i>
            <span>Appearance & Themes</span>
          </h2>

          <div class="settings-row">
            <div class="settings-label-group">
              <span class="settings-label">Color Theme</span>
              <span class="settings-desc">Choose between dark obsidian mode or crisp light mode</span>
            </div>
            <div class="flex items-center gap-2">
              <button class="btn btn-sm ${settings.theme === 'dark' ? 'btn-primary' : 'btn-secondary'}" id="theme-dark-btn">
                <i data-lucide="moon" style="width:14px;height:14px;"></i>
                <span>Dark</span>
              </button>
              <button class="btn btn-sm ${settings.theme === 'light' ? 'btn-primary' : 'btn-secondary'}" id="theme-light-btn">
                <i data-lucide="sun" style="width:14px;height:14px;"></i>
                <span>Light</span>
              </button>
            </div>
          </div>

          <div class="settings-row">
            <div class="settings-label-group">
              <span class="settings-label">Audio & Celebration Chimes</span>
              <span class="settings-desc">Play pleasant synthesized audio chimes when tasks/goals are completed</span>
            </div>
            <div>
              <button class="btn btn-sm ${settings.soundEnabled ? 'btn-primary' : 'btn-secondary'}" id="toggle-sound-btn">
                <i data-lucide="${settings.soundEnabled ? 'volume-2' : 'volume-x'}" style="width:14px;height:14px;"></i>
                <span>${settings.soundEnabled ? 'Enabled' : 'Muted'}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 2. Categories Management -->
        <div class="settings-section-card">
          <div class="flex justify-between items-center">
            <h2 class="card-title" style="font-size:1.1rem;">
              <i data-lucide="tags" style="color:var(--accent-purple)"></i>
              <span>Manage Categories</span>
            </h2>
            <button class="btn btn-secondary btn-sm" id="add-category-btn">
              <i data-lucide="plus"></i>
              <span>+ Custom Category</span>
            </button>
          </div>

          <p style="font-size:0.84rem;color:var(--text-secondary);">
            Organize tasks with standard and custom color-coded categories:
          </p>

          <div class="category-manager-list" id="settings-category-list">
            ${categories.map(cat => {
              const isDefault = ['Study', 'Work', 'Personal', 'Fitness', 'Project', 'Other'].includes(cat.name);
              return `
                <div class="category-tag-pill" data-cat-id="${cat.id}">
                  <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${cat.color}"></span>
                  <span>${escapeHtml(cat.name)}</span>
                  ${!isDefault ? `
                    <button class="task-action-btn delete" data-action="delete-cat" title="Delete Category" style="width:20px;height:20px;padding:0;margin-left:0.2rem;">
                      <i data-lucide="x" style="width:12px;height:12px;"></i>
                    </button>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- 3. Backup & Data Management -->
        <div class="settings-section-card">
          <h2 class="card-title" style="font-size:1.1rem;">
            <i data-lucide="database" style="color:var(--success-500)"></i>
            <span>Data Storage & Portability</span>
          </h2>
          <p style="font-size:0.84rem;color:var(--text-secondary);">
            Your tasks and goals are persisted locally in your browser's storage. You can backup all data to a JSON file or import backups anytime.
          </p>

          <div class="flex items-center gap-3 flex-wrap" style="margin-top:0.5rem;">
            <button class="btn btn-secondary" id="export-json-btn">
              <i data-lucide="download"></i>
              <span>Export Data (JSON)</span>
            </button>

            <label class="btn btn-secondary" style="cursor:pointer;margin:0;">
              <i data-lucide="upload"></i>
              <span>Import Data (JSON)</span>
              <input type="file" id="import-json-file" accept=".json" style="display:none;" />
            </label>

            <button class="btn btn-danger" id="reset-data-btn" style="margin-left:auto;">
              <i data-lucide="rotate-ccw"></i>
              <span>Reset to Sample Data</span>
            </button>
          </div>
        </div>
      </div>
    `;

    if (window.lucide) window.lucide.createIcons({ root: this.container });
    this.bindEvents();
  }

  bindEvents() {
    // Theme Buttons
    const darkBtn = document.getElementById('theme-dark-btn');
    if (darkBtn) {
      darkBtn.onclick = () => {
        store.setTheme('dark');
        this.render(this.container);
      };
    }

    const lightBtn = document.getElementById('theme-light-btn');
    if (lightBtn) {
      lightBtn.onclick = () => {
        store.setTheme('light');
        this.render(this.container);
      };
    }

    // Audio Sound toggle
    const soundBtn = document.getElementById('toggle-sound-btn');
    if (soundBtn) {
      soundBtn.onclick = () => {
        const enabled = store.toggleSound();
        toast.info(enabled ? 'Sound effects enabled' : 'Sound effects muted');
        this.render(this.container);
      };
    }

    // Add custom category
    const addCatBtn = document.getElementById('add-category-btn');
    if (addCatBtn) {
      addCatBtn.onclick = () => modal.openCategoryModal();
    }

    // Delete custom category
    const catList = document.getElementById('settings-category-list');
    if (catList) {
      catList.onclick = (e) => {
        const deleteBtn = e.target.closest('[data-action="delete-cat"]');
        if (!deleteBtn) return;
        const pill = deleteBtn.closest('.category-tag-pill');
        const catId = pill.dataset.catId;
        store.deleteCategory(catId);
        toast.info('Category removed');
        this.render(this.container);
      };
    }

    // Export JSON
    const exportBtn = document.getElementById('export-json-btn');
    if (exportBtn) {
      exportBtn.onclick = () => {
        const dataStr = store.exportAllData();
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `daily_tasks_backup_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Backup JSON downloaded');
      };
    }

    // Import JSON
    const importInput = document.getElementById('import-json-file');
    if (importInput) {
      importInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
          const success = store.importData(event.target.result);
          if (success) {
            toast.success('Data imported successfully!');
            this.render(this.container);
          } else {
            toast.error('Invalid JSON backup file format');
          }
        };
        reader.readAsText(file);
      };
    }

    // Reset Data
    const resetBtn = document.getElementById('reset-data-btn');
    if (resetBtn) {
      resetBtn.onclick = () => {
        modal.openDeleteConfirmModal({
          title: 'Reset to Sample Data',
          message: 'Are you sure you want to reset all tasks and goals to default sample data? Your current custom tasks will be overwritten.',
          onConfirm: () => {
            store.resetAllData();
            toast.success('Reset completed with fresh demo tasks');
            this.render(this.container);
          }
        });
      };
    }
  }
}

export const settingsView = new SettingsView();
