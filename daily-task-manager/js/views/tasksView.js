/**
 * Daily Tasks View Controller
 * Complete task management center with advanced multi-filtering, search, sorting, and batch actions.
 */

import { store } from '../store.js';
import { modal } from '../components/modal.js';
import { sound } from '../audio.js';
import { toast } from '../components/toast.js';
import { getTodayDateString, formatShortDate, formatTime, isPastDate } from '../utils/dateUtils.js';
import { escapeHtml } from '../utils/helpers.js';

class TasksView {
  constructor() {
    this.container = null;
    this.searchQuery = '';
    this.statusFilter = 'all'; // 'all' | 'pending' | 'completed'
    this.priorityFilter = 'all'; // 'all' | 'high' | 'medium' | 'low'
    this.categoryFilter = 'all';
    this.dateFilter = 'all'; // 'all' | 'today' | 'upcoming' | 'past' | 'custom'
    this.customDate = '';
    this.sortBy = 'newest'; // 'newest' | 'priority' | 'time' | 'title'
  }

  render(container) {
    this.container = container;
    const categories = store.categories;
    const filteredTasks = this.getFilteredTasks();

    this.container.innerHTML = `
      <div class="tasks-view animate-fade-in">
        <!-- Header & Action Row -->
        <div class="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 style="font-size:1.65rem;font-weight:800;display:flex;align-items:center;gap:0.6rem;">
              <i data-lucide="check-square" style="color:var(--primary-500)"></i>
              <span>Daily Tasks</span>
            </h1>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-top:0.2rem;">
              Manage, organize, filter, and track all your tasks with precision.
            </p>
          </div>
          <div class="flex items-center gap-3">
            <button class="btn btn-primary" id="tasks-add-btn">
              <i data-lucide="plus"></i>
              <span>+ Add Task</span>
            </button>
          </div>
        </div>

        <!-- Filter & Search Toolbar -->
        <div class="tasks-toolbar">
          <!-- Search Bar -->
          <div style="position:relative;flex:1;min-width:240px;">
            <i data-lucide="search" style="position:absolute;left:0.85rem;top:50%;transform:translateY(-50%);width:16px;height:16px;color:var(--text-muted);"></i>
            <input type="text" id="tasks-search-input" class="form-input" style="padding-left:2.5rem;" placeholder="Search by title, description, category..." value="${escapeHtml(this.searchQuery)}" />
          </div>

          <!-- Status Filters -->
          <div class="tasks-filter-group">
            <button class="filter-pill ${this.statusFilter === 'all' ? 'active' : ''}" data-status="all">All (${store.tasks.length})</button>
            <button class="filter-pill ${this.statusFilter === 'pending' ? 'active' : ''}" data-status="pending">Pending</button>
            <button class="filter-pill ${this.statusFilter === 'completed' ? 'active' : ''}" data-status="completed">Completed</button>
          </div>

          <!-- Dropdown Selectors -->
          <div class="flex items-center gap-2 flex-wrap">
            <!-- Category Filter -->
            <select class="tasks-select-filter" id="filter-category-select">
              <option value="all" ${this.categoryFilter === 'all' ? 'selected' : ''}>All Categories</option>
              ${categories.map(c => `
                <option value="${escapeHtml(c.name)}" ${this.categoryFilter === c.name ? 'selected' : ''}>
                  ${escapeHtml(c.name)}
                </option>
              `).join('')}
            </select>

            <!-- Priority Filter -->
            <select class="tasks-select-filter" id="filter-priority-select">
              <option value="all" ${this.priorityFilter === 'all' ? 'selected' : ''}>All Priorities</option>
              <option value="high" ${this.priorityFilter === 'high' ? 'selected' : ''}>High Priority</option>
              <option value="medium" ${this.priorityFilter === 'medium' ? 'selected' : ''}>Medium Priority</option>
              <option value="low" ${this.priorityFilter === 'low' ? 'selected' : ''}>Low Priority</option>
            </select>

            <!-- Date Filter -->
            <select class="tasks-select-filter" id="filter-date-select">
              <option value="all" ${this.dateFilter === 'all' ? 'selected' : ''}>All Dates</option>
              <option value="today" ${this.dateFilter === 'today' ? 'selected' : ''}>Today</option>
              <option value="past" ${this.dateFilter === 'past' ? 'selected' : ''}>Past / Overdue</option>
            </select>

            <!-- Sort By -->
            <select class="tasks-select-filter" id="sort-by-select">
              <option value="newest" ${this.sortBy === 'newest' ? 'selected' : ''}>Newest First</option>
              <option value="priority" ${this.sortBy === 'priority' ? 'selected' : ''}>Priority (High-Low)</option>
              <option value="time" ${this.sortBy === 'time' ? 'selected' : ''}>Deadline Time</option>
              <option value="title" ${this.sortBy === 'title' ? 'selected' : ''}>Title (A-Z)</option>
            </select>
          </div>
        </div>

        <!-- Task List Header & Count -->
        <div class="flex justify-between items-center" style="font-size:0.85rem;color:var(--text-secondary);padding:0 0.25rem;">
          <span>Showing <strong>${filteredTasks.length}</strong> tasks</span>
          ${filteredTasks.length > 0 ? `
            <div class="flex gap-2">
              <button class="btn btn-ghost btn-sm" id="batch-complete-btn" title="Mark all filtered tasks as completed">
                <i data-lucide="check-check" style="width:14px;height:14px;color:var(--success-500)"></i>
                <span>Complete All</span>
              </button>
            </div>
          ` : ''}
        </div>

        <!-- Tasks Cards Container -->
        <div class="task-list" id="tasks-page-list">
          ${this.renderTaskListHtml(filteredTasks)}
        </div>
      </div>
    `;

    if (window.lucide) window.lucide.createIcons({ root: this.container });
    this.bindEvents();
  }

  getFilteredTasks() {
    let list = [...store.tasks];
    const todayStr = getTodayDateString();

    // 1. Text Search
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      list = list.filter(t => 
        (t.title && t.title.toLowerCase().includes(q)) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.category && t.category.toLowerCase().includes(q)) ||
        (t.priority && t.priority.toLowerCase().includes(q)) ||
        (t.date && t.date.includes(q))
      );
    }

    // 2. Status Filter
    if (this.statusFilter === 'pending') {
      list = list.filter(t => !t.completed);
    } else if (this.statusFilter === 'completed') {
      list = list.filter(t => t.completed);
    }

    // 3. Priority Filter
    if (this.priorityFilter !== 'all') {
      list = list.filter(t => t.priority === this.priorityFilter);
    }

    // 4. Category Filter
    if (this.categoryFilter !== 'all') {
      list = list.filter(t => t.category === this.categoryFilter);
    }

    // 5. Date Filter
    if (this.dateFilter === 'today') {
      list = list.filter(t => t.date === todayStr);
    } else if (this.dateFilter === 'past') {
      list = list.filter(t => isPastDate(t.date));
    }

    // 6. Sorting
    const priorityWeights = { high: 3, medium: 2, low: 1 };
    list.sort((a, b) => {
      if (this.sortBy === 'priority') {
        return (priorityWeights[b.priority] || 0) - (priorityWeights[a.priority] || 0);
      }
      if (this.sortBy === 'time') {
        return (a.deadline || '99:99').localeCompare(b.deadline || '99:99');
      }
      if (this.sortBy === 'title') {
        return (a.title || '').localeCompare(b.title || '');
      }
      // default: newest first
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

    return list;
  }

  renderTaskListHtml(tasks) {
    if (!tasks || tasks.length === 0) {
      return `
        <div class="card empty-state">
          <div class="empty-state-icon">
            <i data-lucide="inbox" style="width:32px;height:32px;color:var(--text-muted)"></i>
          </div>
          <h3 class="empty-state-title">No Tasks Found</h3>
          <p class="empty-state-text">No tasks match your current filters or search criteria. Try adjusting your filters or create a new task.</p>
          <button class="btn btn-primary btn-sm" id="tasks-empty-add-btn">
            <i data-lucide="plus"></i>
            <span>+ Create Task</span>
          </button>
        </div>
      `;
    }

    const todayStr = getTodayDateString();

    return tasks.map(task => {
      const isCompleted = task.completed;
      const isOverdue = !isCompleted && isPastDate(task.date);
      const formattedDate = task.date === todayStr ? 'Today' : formatShortDate(task.date);
      const formattedTime = task.deadline ? formatTime(task.deadline) : '';

      return `
        <div class="task-item ${isCompleted ? 'completed' : ''}" data-task-id="${task.id}">
          <div class="task-left">
            <div class="custom-checkbox-container" data-action="toggle">
              <div class="custom-checkbox">
                <i data-lucide="check" style="width:14px;height:14px;stroke-width:3;"></i>
              </div>
            </div>
            <div class="task-content">
              <div class="task-title">${escapeHtml(task.title)}</div>
              ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
              
              <div class="task-meta">
                <span class="badge badge-priority ${task.priority}">${task.priority}</span>
                <span class="badge badge-category">${escapeHtml(task.category)}</span>
                <span class="badge badge-time ${isOverdue ? 'overdue' : ''}">
                  <i data-lucide="${isOverdue ? 'alert-circle' : 'calendar'}" style="width:11px;height:11px;"></i>
                  ${formattedDate} ${formattedTime ? `at ${formattedTime}` : ''} ${isOverdue ? '(Overdue)' : ''}
                </span>
                ${isCompleted && task.completedAt ? `
                  <span class="badge badge-completed-at">
                    <i data-lucide="check" style="width:10px;height:10px;"></i> Completed
                  </span>
                ` : ''}
              </div>
            </div>
          </div>

          <div class="task-actions">
            <button class="task-action-btn edit" data-action="edit" title="Edit Task">
              <i data-lucide="edit-2" style="width:15px;height:15px;"></i>
            </button>
            <button class="task-action-btn delete" data-action="delete" title="Delete Task">
              <i data-lucide="trash-2" style="width:15px;height:15px;"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  bindEvents() {
    // Add task buttons
    const addBtn = document.getElementById('tasks-add-btn');
    if (addBtn) addBtn.onclick = () => modal.openTaskModal();

    const emptyAddBtn = document.getElementById('tasks-empty-add-btn');
    if (emptyAddBtn) emptyAddBtn.onclick = () => modal.openTaskModal();

    // Search input
    const searchInput = document.getElementById('tasks-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        this.searchQuery = e.target.value;
        this.render(this.container);
      };
    }

    // Status filter buttons
    const statusPills = this.container.querySelectorAll('[data-status]');
    statusPills.forEach(pill => {
      pill.onclick = () => {
        this.statusFilter = pill.dataset.status;
        this.render(this.container);
      };
    });

    // Select filters
    const categorySelect = document.getElementById('filter-category-select');
    if (categorySelect) {
      categorySelect.onchange = (e) => {
        this.categoryFilter = e.target.value;
        this.render(this.container);
      };
    }

    const prioritySelect = document.getElementById('filter-priority-select');
    if (prioritySelect) {
      prioritySelect.onchange = (e) => {
        this.priorityFilter = e.target.value;
        this.render(this.container);
      };
    }

    const dateSelect = document.getElementById('filter-date-select');
    if (dateSelect) {
      dateSelect.onchange = (e) => {
        this.dateFilter = e.target.value;
        this.render(this.container);
      };
    }

    const sortSelect = document.getElementById('sort-by-select');
    if (sortSelect) {
      sortSelect.onchange = (e) => {
        this.sortBy = e.target.value;
        this.render(this.container);
      };
    }

    // Batch Complete Button
    const batchCompleteBtn = document.getElementById('batch-complete-btn');
    if (batchCompleteBtn) {
      batchCompleteBtn.onclick = async () => {
        const filtered = this.getFilteredTasks();
        let updatedCount = 0;
        for (const t of filtered) {
          if (!t.completed) {
            await store.updateTask(t.id || t._id, { completed: true });
            updatedCount++;
          }
        }
        if (updatedCount > 0) {
          sound.playGoalVictory();
          sound.triggerConfetti();
          toast.success(`Marked ${updatedCount} tasks as completed!`);
          this.render(this.container);
        }
      };
    }

    // Task Item actions (toggle, edit, delete)
    const listEl = document.getElementById('tasks-page-list');
    if (listEl) {
      listEl.onclick = async (e) => {
        const item = e.target.closest('.task-item');
        if (!item) return;
        const taskId = item.dataset.taskId;
        const task = store.getTaskById(taskId);
        if (!task) return;

        const actionEl = e.target.closest('[data-action]');
        if (!actionEl) return;
        const action = actionEl.dataset.action;

        if (action === 'toggle') {
          const updated = await store.toggleTaskCompletion(taskId);
          if (updated && updated.completed) {
            sound.playTaskComplete();
          }
          this.render(this.container);
        } else if (action === 'edit') {
          modal.openTaskModal(task);
        } else if (action === 'delete') {
          modal.openDeleteConfirmModal({
            title: 'Delete Task',
            message: `Are you sure you want to delete "${task.title}"?`,
            onConfirm: async () => {
              await store.deleteTask(taskId);
              this.render(this.container);
            }
          });
        }
      };
    }
  }
}

export const tasksView = new TasksView();
