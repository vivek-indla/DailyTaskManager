/**
 * Calendar View Controller
 * Month view calendar with task status markers and historical daily task breakdown drawer.
 */

import { store } from '../store.js';
import { modal } from '../components/modal.js';
import { sound } from '../audio.js';
import { getTodayDateString, formatMonthYear, formatFullDate, formatTime, getMonthDaysMatrix } from '../utils/dateUtils.js';
import { escapeHtml, calculateRate } from '../utils/helpers.js';

class CalendarView {
  constructor() {
    this.container = null;
    const now = new Date();
    this.currentYear = now.getFullYear();
    this.currentMonth = now.getMonth();
    this.selectedDate = getTodayDateString();
  }

  render(container) {
    this.container = container;
    const monthMatrix = getMonthDaysMatrix(this.currentYear, this.currentMonth);
    const monthTitle = formatMonthYear(this.currentYear, this.currentMonth);
    const todayStr = getTodayDateString();

    const selectedTasks = store.getTasksByDate(this.selectedDate);
    const totalSelected = selectedTasks.length;
    const completedSelected = selectedTasks.filter(t => t.completed).length;
    const pendingSelected = totalSelected - completedSelected;
    const rateSelected = calculateRate(completedSelected, totalSelected);
    const selectedDateFormatted = formatFullDate(this.selectedDate);

    this.container.innerHTML = `
      <div class="calendar-view animate-fade-in">
        <!-- Main Calendar Column -->
        <div class="calendar-main-card">
          <!-- Calendar Header & Navigation -->
          <div class="calendar-nav-bar">
            <div>
              <h1 class="calendar-month-title">${monthTitle}</h1>
              <p style="font-size:0.84rem;color:var(--text-secondary);">Click any date to inspect historical tasks</p>
            </div>
            <div class="flex items-center gap-2">
              <button class="btn btn-secondary btn-sm" id="cal-today-btn">Today</button>
              <button class="btn btn-secondary btn-icon" id="cal-prev-btn" title="Previous Month">
                <i data-lucide="chevron-left" style="width:16px;height:16px;"></i>
              </button>
              <button class="btn btn-secondary btn-icon" id="cal-next-btn" title="Next Month">
                <i data-lucide="chevron-right" style="width:16px;height:16px;"></i>
              </button>
            </div>
          </div>

          <!-- Calendar Days Grid -->
          <div class="calendar-grid">
            <!-- Day of Week Headers -->
            <div class="calendar-day-header">Sun</div>
            <div class="calendar-day-header">Mon</div>
            <div class="calendar-day-header">Tue</div>
            <div class="calendar-day-header">Wed</div>
            <div class="calendar-day-header">Thu</div>
            <div class="calendar-day-header">Fri</div>
            <div class="calendar-day-header">Sat</div>

            <!-- 35/42 Day Cells -->
            ${monthMatrix.map(cell => {
              const dayTasks = store.getTasksByDate(cell.dateStr);
              const hasTasks = dayTasks.length > 0;
              const pendingCount = dayTasks.filter(t => !t.completed).length;
              const isAllCompleted = hasTasks && pendingCount === 0;
              const isTodayCell = cell.dateStr === todayStr;
              const isSelectedCell = cell.dateStr === this.selectedDate;

              return `
                <div class="calendar-day-cell ${cell.isCurrentMonth ? '' : 'other-month'} ${isTodayCell ? 'today' : ''} ${isSelectedCell ? 'selected' : ''}" data-date="${cell.dateStr}">
                  <div class="flex justify-between items-center">
                    <span class="day-number">${cell.dayNum}</span>
                    ${isTodayCell ? `<span style="font-size:0.65rem;color:var(--primary-500);font-weight:700;">TODAY</span>` : ''}
                  </div>

                  <div class="calendar-day-markers">
                    ${hasTasks ? `
                      <span class="day-task-count-pill" style="color:${isAllCompleted ? 'var(--success-500)' : 'var(--warning-500)'}">
                        ${dayTasks.length} ${isAllCompleted ? '✓' : 'tasks'}
                      </span>
                    ` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Selected Date Details Column -->
        <div class="calendar-detail-card">
          <div class="card-header" style="margin-bottom:0.75rem;">
            <div>
              <div style="font-size:0.78rem;font-weight:700;color:var(--primary-500);text-transform:uppercase;">Selected Date</div>
              <h2 style="font-size:1.15rem;font-weight:800;color:var(--text-main);">${selectedDateFormatted}</h2>
            </div>
            <button class="btn btn-primary btn-sm" id="cal-add-date-task-btn">
              <i data-lucide="plus"></i>
              <span>+ Add</span>
            </button>
          </div>

          <!-- Date Stats Pill Bar -->
          <div class="flex justify-between items-center" style="background:var(--bg-surface);padding:0.75rem 1rem;border-radius:var(--radius-md);border:1px solid var(--border-subtle);">
            <div>
              <span style="font-size:0.72rem;color:var(--text-muted);display:block;">Total</span>
              <strong style="font-size:1rem;color:var(--text-main);">${totalSelected}</strong>
            </div>
            <div>
              <span style="font-size:0.72rem;color:var(--text-muted);display:block;">Completed</span>
              <strong style="font-size:1rem;color:var(--success-500);">${completedSelected}</strong>
            </div>
            <div>
              <span style="font-size:0.72rem;color:var(--text-muted);display:block;">Pending</span>
              <strong style="font-size:1rem;color:var(--warning-500);">${pendingSelected}</strong>
            </div>
            <div>
              <span style="font-size:0.72rem;color:var(--text-muted);display:block;">Rate</span>
              <strong style="font-size:1rem;color:var(--primary-400);">${rateSelected}%</strong>
            </div>
          </div>

          <!-- Task List for Selected Date -->
          <div class="task-list" id="calendar-tasks-list">
            ${selectedTasks.length === 0 ? `
              <div class="empty-state" style="padding:2rem 1rem;">
                <div class="empty-state-icon" style="width:48px;height:48px;margin-bottom:0.75rem;">
                  <i data-lucide="calendar" style="width:24px;height:24px;"></i>
                </div>
                <h4 style="font-size:0.95rem;font-weight:700;color:var(--text-main);">No Tasks for this Date</h4>
                <p style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:1rem;">Add tasks or choose another date from the calendar grid.</p>
                <button class="btn btn-secondary btn-sm" id="cal-empty-add-btn">+ Add Task</button>
              </div>
            ` : selectedTasks.map(task => {
              const isCompleted = task.completed;
              const formattedTime = task.deadline ? formatTime(task.deadline) : '';

              return `
                <div class="task-item ${isCompleted ? 'completed' : ''}" data-task-id="${task.id}" style="padding:0.75rem 1rem;">
                  <div class="task-left">
                    <div class="custom-checkbox-container" data-action="toggle">
                      <div class="custom-checkbox" style="width:20px;height:20px;">
                        <i data-lucide="check" style="width:12px;height:12px;stroke-width:3;"></i>
                      </div>
                    </div>
                    <div class="task-content">
                      <div class="task-title" style="font-size:0.88rem;">${escapeHtml(task.title)}</div>
                      <div class="task-meta">
                        <span class="badge badge-priority ${task.priority}">${task.priority}</span>
                        <span class="badge badge-category">${escapeHtml(task.category)}</span>
                        ${formattedTime ? `<span class="badge badge-time">${formattedTime}</span>` : ''}
                      </div>
                    </div>
                  </div>

                  <div class="task-actions">
                    <button class="task-action-btn edit" data-action="edit" title="Edit Task" style="width:28px;height:28px;">
                      <i data-lucide="edit-2" style="width:13px;height:13px;"></i>
                    </button>
                    <button class="task-action-btn delete" data-action="delete" title="Delete Task" style="width:28px;height:28px;">
                      <i data-lucide="trash-2" style="width:13px;height:13px;"></i>
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    if (window.lucide) window.lucide.createIcons({ root: this.container });
    this.bindEvents();
  }

  bindEvents() {
    // Navigation Buttons
    const prevBtn = document.getElementById('cal-prev-btn');
    if (prevBtn) {
      prevBtn.onclick = () => {
        if (this.currentMonth === 0) {
          this.currentMonth = 11;
          this.currentYear--;
        } else {
          this.currentMonth--;
        }
        this.render(this.container);
      };
    }

    const nextBtn = document.getElementById('cal-next-btn');
    if (nextBtn) {
      nextBtn.onclick = () => {
        if (this.currentMonth === 11) {
          this.currentMonth = 0;
          this.currentYear++;
        } else {
          this.currentMonth++;
        }
        this.render(this.container);
      };
    }

    const todayBtn = document.getElementById('cal-today-btn');
    if (todayBtn) {
      todayBtn.onclick = () => {
        const now = new Date();
        this.currentYear = now.getFullYear();
        this.currentMonth = now.getMonth();
        this.selectedDate = getTodayDateString();
        this.render(this.container);
      };
    }

    // Add task for this date
    const addDateTaskBtn = document.getElementById('cal-add-date-task-btn');
    if (addDateTaskBtn) {
      addDateTaskBtn.onclick = () => modal.openTaskModal(null, this.selectedDate);
    }

    const emptyAddBtn = document.getElementById('cal-empty-add-btn');
    if (emptyAddBtn) {
      emptyAddBtn.onclick = () => modal.openTaskModal(null, this.selectedDate);
    }

    // Date Cell Selection
    const cells = this.container.querySelectorAll('.calendar-day-cell');
    cells.forEach(cell => {
      cell.onclick = () => {
        const dateStr = cell.dataset.date;
        if (dateStr) {
          this.selectedDate = dateStr;
          this.render(this.container);
        }
      };
    });

    // Task Actions in Selected Date Drawer
    const listEl = document.getElementById('calendar-tasks-list');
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

export const calendarView = new CalendarView();
