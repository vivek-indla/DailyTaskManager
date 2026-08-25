/**
 * Dashboard View Controller
 * Landing page featuring greeting hero, 4 statistics cards, today's tasks widget,
 * real-time donut chart, and weekly goals snapshot.
 */

import { store } from '../store.js';
import { modal } from '../components/modal.js';
import { sound } from '../audio.js';
import { getTodayDateString, formatFullDate, getGreeting, formatTime } from '../utils/dateUtils.js';
import { escapeHtml, getRandomQuote, calculateRate } from '../utils/helpers.js';

class DashboardView {
  constructor() {
    this.container = null;
    this.donutChart = null;
    this.currentQuote = getRandomQuote();
  }

  render(container) {
    this.container = container;
    const todayStr = getTodayDateString();
    const fullDate = formatFullDate(todayStr);
    const greeting = getGreeting();
    const stats = store.getOverallStats();
    const todayStats = store.getTodayStats();
    const weeklyGoals = store.weeklyGoals.slice(0, 4);

    this.container.innerHTML = `
      <div class="dashboard-view animate-fade-in">
        <!-- 1. Hero Greeting Banner -->
        <div class="greeting-banner">
          <div class="greeting-left">
            <div class="greeting-date">${fullDate}</div>
            <h1 class="greeting-title">${greeting}</h1>
            <div class="greeting-quote-box">
              <i data-lucide="quote" style="width:16px;height:16px;color:var(--primary-400)"></i>
              <span id="dashboard-quote-text">"${escapeHtml(this.currentQuote.text)}"</span>
              <button class="quote-refresh-btn" id="refresh-quote-btn" title="Get new inspiration">
                <i data-lucide="refresh-cw" style="width:14px;height:14px;"></i>
              </button>
            </div>
          </div>
          <div class="greeting-right">
            <button class="btn btn-primary" id="dash-add-task-btn">
              <i data-lucide="plus"></i>
              <span>+ Add Task</span>
            </button>
          </div>
        </div>

        <!-- 2. Statistics Cards Grid -->
        <div class="stats-grid">
          <!-- Card 1: Total Tasks -->
          <div class="stat-card">
            <div class="stat-icon-wrapper total">
              <i data-lucide="check-square" style="width:26px;height:26px;"></i>
            </div>
            <div class="stat-info">
              <span class="stat-label">Total Tasks</span>
              <span class="stat-value" id="stat-total-tasks">${stats.total}</span>
              <span class="stat-subtext">
                <i data-lucide="layers" style="width:12px;height:12px;"></i> All created tasks
              </span>
            </div>
          </div>

          <!-- Card 2: Completed Tasks -->
          <div class="stat-card">
            <div class="stat-icon-wrapper completed">
              <i data-lucide="check-circle" style="width:26px;height:26px;"></i>
            </div>
            <div class="stat-info">
              <span class="stat-label">Completed</span>
              <span class="stat-value" id="stat-completed-tasks" style="color:var(--success-500)">${stats.completed}</span>
              <span class="stat-subtext">
                <i data-lucide="trending-up" style="width:12px;height:12px;color:var(--success-500)"></i> Finished tasks
              </span>
            </div>
          </div>

          <!-- Card 3: Pending Tasks -->
          <div class="stat-card">
            <div class="stat-icon-wrapper pending">
              <i data-lucide="clock" style="width:26px;height:26px;"></i>
            </div>
            <div class="stat-info">
              <span class="stat-label">Pending</span>
              <span class="stat-value" id="stat-pending-tasks" style="color:var(--warning-500)">${stats.pending}</span>
              <span class="stat-subtext">
                <i data-lucide="alert-circle" style="width:12px;height:12px;color:var(--warning-500)"></i> Needs attention
              </span>
            </div>
          </div>

          <!-- Card 4: Completion Rate -->
          <div class="stat-card">
            <div class="stat-icon-wrapper rate">
              <i data-lucide="pie-chart" style="width:26px;height:26px;"></i>
            </div>
            <div class="stat-info">
              <span class="stat-label">Completion Rate</span>
              <span class="stat-value" id="stat-rate-value" style="color:var(--primary-400)">${stats.rate}%</span>
              <span class="stat-subtext">
                <i data-lucide="activity" style="width:12px;height:12px;color:var(--primary-400)"></i> completed / total
              </span>
            </div>
          </div>
        </div>

        <!-- 3. Two-Column Dashboard Content Grid -->
        <div class="dashboard-grid">
          <!-- Left Column: Today's Tasks Section -->
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">
                  <i data-lucide="calendar-check" style="color:var(--primary-500)"></i>
                  <span>Today's Tasks</span>
                </h2>
                <div class="card-subtitle">
                  ${todayStats.completed} of ${todayStats.total} tasks completed today (${todayStats.rate}%)
                </div>
              </div>
              <button class="btn btn-secondary btn-sm" id="dash-view-all-tasks-btn">
                <span>View All Tasks</span>
                <i data-lucide="chevron-right" style="width:14px;height:14px;"></i>
              </button>
            </div>

            <!-- Quick Inline Add Task Bar -->
            <form class="quick-add-task-bar" id="quick-add-task-form">
              <i data-lucide="plus" style="width:18px;height:18px;color:var(--primary-500);flex-shrink:0;"></i>
              <input type="text" id="quick-add-input" class="quick-add-task-input" placeholder="Quickly add a task for today (Press Enter)..." />
              <button type="submit" class="btn btn-primary btn-sm">Add</button>
            </form>

            <!-- Tasks List Container -->
            <div class="task-list" id="dashboard-today-task-list">
              ${this.renderTodayTasksHtml(todayStats.tasks)}
            </div>
          </div>

          <!-- Right Column: Analytics & Weekly Goals Snapshot -->
          <div class="dashboard-sidebar-widgets">
            <!-- Donut Progress Widget -->
            <div class="card">
              <div class="card-header">
                <h3 class="card-title" style="font-size:1.05rem">
                  <i data-lucide="donut" style="color:var(--accent-purple)"></i>
                  <span>Task Breakdown</span>
                </h3>
              </div>

              <div class="chart-container-sm">
                <canvas id="dashboard-donut-chart"></canvas>
                <div class="donut-center-text">
                  <div class="donut-rate-value" id="donut-center-rate">${stats.rate}%</div>
                  <div class="donut-rate-label">Completed</div>
                </div>
              </div>

              <div class="flex justify-between items-center" style="margin-top:0.75rem;padding:0.75rem 1rem;background:var(--bg-surface);border-radius:var(--radius-md);">
                <div class="flex items-center gap-2">
                  <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--success-500)"></span>
                  <span style="font-size:0.82rem;font-weight:600;color:var(--text-secondary)">Completed: <strong>${stats.completed}</strong></span>
                </div>
                <div class="flex items-center gap-2">
                  <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--warning-500)"></span>
                  <span style="font-size:0.82rem;font-weight:600;color:var(--text-secondary)">Pending: <strong>${stats.pending}</strong></span>
                </div>
              </div>
            </div>

            <!-- Weekly Goals Snapshot Widget -->
            <div class="card">
              <div class="card-header">
                <h3 class="card-title" style="font-size:1.05rem">
                  <i data-lucide="target" style="color:var(--primary-500)"></i>
                  <span>Weekly Goals</span>
                </h3>
                <button class="btn btn-ghost btn-sm" id="dash-view-weekly-goals-btn" style="padding:0.2rem 0.5rem;font-size:0.75rem">
                  View All
                </button>
              </div>

              <div class="flex flex-col gap-3">
                ${weeklyGoals.length === 0 ? `
                  <div style="font-size:0.85rem;color:var(--text-muted);text-align:center;padding:1rem 0;">No weekly goals set yet.</div>
                ` : weeklyGoals.map(g => {
                  const rate = calculateRate(g.currentProgress, g.target);
                  return `
                    <div style="display:flex;flex-direction:column;gap:0.35rem;">
                      <div class="flex justify-between items-center" style="font-size:0.82rem;font-weight:600;">
                        <span style="color:var(--text-main);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px;">${escapeHtml(g.title)}</span>
                        <span style="font-family:var(--font-mono);color:var(--text-secondary);">${g.currentProgress}/${g.target} ${g.unit} (${rate}%)</span>
                      </div>
                      <div class="progress-bar-container">
                        <div class="progress-bar-fill ${rate>=100?'success':''}" style="width:${rate}%"></div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    if (window.lucide) window.lucide.createIcons({ root: this.container });

    this.initDonutChart(stats.completed, stats.pending);
    this.bindEvents();
  }

  renderTodayTasksHtml(tasks) {
    if (!tasks || tasks.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-state-icon">
            <i data-lucide="check-circle-2" style="width:32px;height:32px;color:var(--success-500)"></i>
          </div>
          <h3 class="empty-state-title">No Tasks for Today</h3>
          <p class="empty-state-text">Your day is clear! Add a task and start making progress toward your goals.</p>
          <button class="btn btn-primary btn-sm" id="empty-state-add-task-btn">
            <i data-lucide="plus"></i>
            <span>+ Add Task</span>
          </button>
        </div>
      `;
    }

    return tasks.map(task => {
      const isCompleted = task.completed;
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
                ${formattedTime ? `
                  <span class="badge badge-time">
                    <i data-lucide="clock" style="width:10px;height:10px;"></i>
                    ${formattedTime}
                  </span>
                ` : ''}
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

  initDonutChart(completed, pending) {
    const ctx = document.getElementById('dashboard-donut-chart');
    if (!ctx || !window.Chart) return;

    if (this.donutChart) {
      this.donutChart.destroy();
    }

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const total = completed + pending;

    const chartData = total === 0 ? [0, 1] : [completed, pending];
    const chartColors = total === 0 
      ? ['#6366F1', isLight ? '#E2E8F0' : '#1E293B'] 
      : ['#10B981', '#F59E0B'];

    this.donutChart = new window.Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Completed', 'Pending'],
        datasets: [{
          data: chartData,
          backgroundColor: chartColors,
          borderWidth: 0,
          hoverOffset: 4,
          cutout: '76%'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: total > 0,
            callbacks: {
              label: (item) => ` ${item.label}: ${item.raw} tasks`
            }
          }
        },
        animation: {
          duration: 600
        }
      }
    });
  }

  bindEvents() {
    // Top Banner Add Task Button
    const addBtn = document.getElementById('dash-add-task-btn');
    if (addBtn) addBtn.onclick = () => modal.openTaskModal();

    // Empty state Add Task Button
    const emptyBtn = document.getElementById('empty-state-add-task-btn');
    if (emptyBtn) emptyBtn.onclick = () => modal.openTaskModal();

    // Refresh quote button
    const refreshQuoteBtn = document.getElementById('refresh-quote-btn');
    if (refreshQuoteBtn) {
      refreshQuoteBtn.onclick = () => {
        this.currentQuote = getRandomQuote();
        const quoteEl = document.getElementById('dashboard-quote-text');
        if (quoteEl) quoteEl.textContent = `"${this.currentQuote.text}"`;
      };
    }

    // View all tasks button
    const viewTasksBtn = document.getElementById('dash-view-all-tasks-btn');
    if (viewTasksBtn) {
      viewTasksBtn.onclick = () => {
        const event = new CustomEvent('navigate-to', { detail: 'tasks' });
        window.dispatchEvent(event);
      };
    }

    // View weekly goals button
    const viewGoalsBtn = document.getElementById('dash-view-weekly-goals-btn');
    if (viewGoalsBtn) {
      viewGoalsBtn.onclick = () => {
        const event = new CustomEvent('navigate-to', { detail: 'weekly-goals' });
        window.dispatchEvent(event);
      };
    }

    // Quick Add Task Form Submit
    const quickForm = document.getElementById('quick-add-task-form');
    if (quickForm) {
      quickForm.onsubmit = async (e) => {
        e.preventDefault();
        const input = document.getElementById('quick-add-input');
        const title = input.value.trim();
        if (title) {
          await store.addTask({ title, date: getTodayDateString() });
          input.value = '';
          this.render(this.container);
        }
      };
    }

    // Task Item Actions (Delegation)
    const taskListEl = document.getElementById('dashboard-today-task-list');
    if (taskListEl) {
      taskListEl.onclick = async (e) => {
        const taskItem = e.target.closest('.task-item');
        if (!taskItem) return;
        const taskId = taskItem.dataset.taskId;
        const task = store.getTaskById(taskId);
        if (!task) return;

        const actionEl = e.target.closest('[data-action]');
        if (!actionEl) return;
        const action = actionEl.dataset.action;

        if (action === 'toggle') {
          const updated = await store.toggleTaskCompletion(taskId);
          if (updated && updated.completed) {
            sound.playTaskComplete();
            // Check if all tasks today are completed
            const todayStats = store.getTodayStats();
            if (todayStats.total > 0 && todayStats.completed === todayStats.total) {
              sound.triggerConfetti();
            }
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

export const dashboardView = new DashboardView();
