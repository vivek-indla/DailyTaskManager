/**
 * Weekly Goals View Controller
 * Manage current week's targets, interactive progress bars, counters, and celebration cues.
 */

import { store } from '../store.js';
import { modal } from '../components/modal.js';
import { sound } from '../audio.js';
import { getWeekStartAndEnd } from '../utils/dateUtils.js';
import { escapeHtml, calculateRate } from '../utils/helpers.js';

class WeeklyGoalsView {
  constructor() {
    this.container = null;
  }

  render(container) {
    this.container = container;
    const week = getWeekStartAndEnd();
    const goals = store.weeklyGoals;

    const totalGoals = goals.length;
    const completedGoals = goals.filter(g => g.currentProgress >= g.target).length;
    const overallWeekRate = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

    this.container.innerHTML = `
      <div class="weekly-goals-view animate-fade-in">
        <!-- Header -->
        <div class="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 style="font-size:1.65rem;font-weight:800;display:flex;align-items:center;gap:0.6rem;">
              <i data-lucide="target" style="color:var(--primary-500)"></i>
              <span>Weekly Goals</span>
            </h1>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-top:0.2rem;">
              Set weekly commitments and track your incremental progress.
            </p>
          </div>
          <button class="btn btn-primary" id="add-weekly-goal-btn">
            <i data-lucide="plus"></i>
            <span>+ New Weekly Goal</span>
          </button>
        </div>

        <!-- Week Info Card -->
        <div class="week-navigation-header">
          <div class="flex items-center gap-3">
            <div style="width:42px;height:42px;border-radius:var(--radius-md);background:rgba(99,102,241,0.12);color:var(--primary-500);display:flex;align-items:center;justify-content:center;">
              <i data-lucide="calendar" style="width:22px;height:22px;"></i>
            </div>
            <div>
              <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);letter-spacing:0.05em;">Current Week</div>
              <div style="font-size:1.1rem;font-weight:800;color:var(--text-main);">${week.displayRange}</div>
            </div>
          </div>

          <div class="flex items-center gap-4">
            <div style="text-align:right;">
              <div style="font-size:0.75rem;font-weight:600;color:var(--text-muted);">Goals Completed</div>
              <div style="font-size:1.15rem;font-weight:800;color:var(--success-500);font-family:var(--font-heading);">${completedGoals} / ${totalGoals} (${overallWeekRate}%)</div>
            </div>
          </div>
        </div>

        <!-- Goals Cards Grid -->
        <div class="goals-grid" id="weekly-goals-grid">
          ${this.renderGoalsHtml(goals)}
        </div>
      </div>
    `;

    if (window.lucide) window.lucide.createIcons({ root: this.container });
    this.bindEvents();
  }

  renderGoalsHtml(goals) {
    if (!goals || goals.length === 0) {
      return `
        <div class="card empty-state" style="grid-column:1/-1">
          <div class="empty-state-icon">
            <i data-lucide="crosshair" style="width:32px;height:32px;color:var(--primary-500)"></i>
          </div>
          <h3 class="empty-state-title">No Weekly Goals Yet</h3>
          <p class="empty-state-text">Set your milestones for this week to maintain focus and momentum.</p>
          <button class="btn btn-primary btn-sm" id="empty-add-weekly-goal-btn">
            <i data-lucide="plus"></i>
            <span>+ Create First Goal</span>
          </button>
        </div>
      `;
    }

    return goals.map(goal => {
      const rate = calculateRate(goal.currentProgress, goal.target);
      const isCompleted = goal.currentProgress >= goal.target;

      return `
        <div class="goal-card ${isCompleted ? 'completed' : ''}" data-goal-id="${goal.id}">
          <div class="goal-header">
            <div class="goal-title-wrapper">
              <div class="goal-title">${escapeHtml(goal.title)}</div>
              ${goal.description ? `<div style="font-size:0.82rem;color:var(--text-secondary);line-height:1.4;">${escapeHtml(goal.description)}</div>` : ''}
            </div>
            <div class="flex items-center gap-1">
              <button class="task-action-btn edit" data-action="edit" title="Edit Goal">
                <i data-lucide="edit-2" style="width:14px;height:14px;"></i>
              </button>
              <button class="task-action-btn delete" data-action="delete" title="Delete Goal">
                <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
              </button>
            </div>
          </div>

          <div class="goal-progress-section">
            <div class="goal-progress-header">
              <span style="color:var(--text-secondary);font-size:0.82rem;">Progress</span>
              <span class="goal-count-display">
                <strong>${goal.currentProgress}</strong> / ${goal.target} ${escapeHtml(goal.unit)}
                <span style="color:${isCompleted?'var(--success-500)':'var(--primary-400)'};margin-left:0.3rem;">(${rate}%)</span>
              </span>
            </div>

            <div class="progress-bar-container">
              <div class="progress-bar-fill ${isCompleted ? 'success' : ''}" style="width: ${rate}%"></div>
            </div>

            <div class="flex justify-between items-center" style="margin-top:0.35rem;">
              <span class="badge ${isCompleted ? 'badge-priority low' : 'badge-priority medium'}">
                ${isCompleted ? '🎉 Goal Achieved!' : 'In Progress'}
              </span>

              <!-- Quick Increment / Decrement Counter -->
              <div class="goal-counter-controls">
                <button class="goal-counter-btn" data-action="decrement" title="Decrement (-1)">-</button>
                <button class="goal-counter-btn" data-action="increment" title="Increment (+1)">+</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  bindEvents() {
    const addBtn = document.getElementById('add-weekly-goal-btn');
    if (addBtn) addBtn.onclick = () => modal.openWeeklyGoalModal();

    const emptyAddBtn = document.getElementById('empty-add-weekly-goal-btn');
    if (emptyAddBtn) emptyAddBtn.onclick = () => modal.openWeeklyGoalModal();

    const gridEl = document.getElementById('weekly-goals-grid');
    if (gridEl) {
      gridEl.onclick = async (e) => {
        const card = e.target.closest('.goal-card');
        if (!card) return;
        const goalId = card.dataset.goalId;
        const goal = store.weeklyGoals.find(g => g.id === goalId || g._id === goalId);
        if (!goal) return;

        const actionEl = e.target.closest('[data-action]');
        if (!actionEl) return;
        const action = actionEl.dataset.action;

        if (action === 'increment') {
          const updated = await store.incrementWeeklyGoalProgress(goalId, 1);
          if (updated && updated.currentProgress >= updated.target) {
            sound.playGoalVictory();
            sound.triggerConfetti();
          } else {
            sound.playTaskComplete();
          }
          this.render(this.container);
        } else if (action === 'decrement') {
          await store.incrementWeeklyGoalProgress(goalId, -1);
          this.render(this.container);
        } else if (action === 'edit') {
          modal.openWeeklyGoalModal(goal);
        } else if (action === 'delete') {
          modal.openDeleteConfirmModal({
            title: 'Delete Weekly Goal',
            message: `Are you sure you want to delete "${goal.title}"?`,
            onConfirm: async () => {
              await store.deleteWeeklyGoal(goalId);
              this.render(this.container);
            }
          });
        }
      };
    }
  }
}

export const weeklyGoalsView = new WeeklyGoalsView();
