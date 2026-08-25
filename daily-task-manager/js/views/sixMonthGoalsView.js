/**
 * 6-Month Goals View Controller
 * Long-term strategic goal roadmap with interactive milestone checklists, dynamic progress computation, and notes.
 */

import { store } from '../store.js';
import { modal } from '../components/modal.js';
import { sound } from '../audio.js';
import { escapeHtml } from '../utils/helpers.js';

class SixMonthGoalsView {
  constructor() {
    this.container = null;
  }

  render(container) {
    this.container = container;
    const goals = store.sixMonthGoals;

    this.container.innerHTML = `
      <div class="six-month-goals-view animate-fade-in">
        <!-- Header -->
        <div class="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 style="font-size:1.65rem;font-weight:800;display:flex;align-items:center;gap:0.6rem;">
              <i data-lucide="rocket" style="color:var(--primary-500)"></i>
              <span>6-Month Strategic Goals</span>
            </h1>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-top:0.2rem;">
              Break down long-term ambitions into actionable, milestone-driven roadmaps.
            </p>
          </div>
          <button class="btn btn-primary" id="add-six-month-goal-btn">
            <i data-lucide="plus"></i>
            <span>+ New 6-Month Goal</span>
          </button>
        </div>

        <!-- Goals Container -->
        <div class="flex flex-col gap-4" id="six-month-goals-list">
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
        <div class="card empty-state">
          <div class="empty-state-icon">
            <i data-lucide="compass" style="width:32px;height:32px;color:var(--primary-500)"></i>
          </div>
          <h3 class="empty-state-title">No 6-Month Goals Established</h3>
          <p class="empty-state-text">Establish your North Star milestones for the next 6 months to guide your daily tasks.</p>
          <button class="btn btn-primary btn-sm" id="empty-add-six-month-btn">
            <i data-lucide="plus"></i>
            <span>+ Create Strategic Goal</span>
          </button>
        </div>
      `;
    }

    return goals.map(goal => {
      const milestones = goal.milestones || [];
      const completedCount = milestones.filter(m => m.completed).length;
      const totalMilestones = milestones.length;
      const progressPercent = totalMilestones > 0 ? Math.round((completedCount / totalMilestones) * 100) : goal.progress || 0;
      const isCompleted = progressPercent >= 100 && totalMilestones > 0;

      return `
        <div class="long-term-goal-card" data-goal-id="${goal.id}">
          <div class="flex justify-between items-start flex-wrap gap-3">
            <div style="display:flex;flex-direction:column;gap:0.35rem;flex:1;min-width:260px;">
              <h2 style="font-size:1.25rem;font-weight:800;color:var(--text-main);">${escapeHtml(goal.title)}</h2>
              ${goal.description ? `<p style="font-size:0.88rem;color:var(--text-secondary);line-height:1.5;">${escapeHtml(goal.description)}</p>` : ''}
              
              <div class="flex items-center gap-3" style="font-size:0.78rem;color:var(--text-muted);margin-top:0.25rem;">
                <span class="flex items-center gap-1">
                  <i data-lucide="calendar" style="width:13px;height:13px;"></i>
                  Start: <strong>${goal.startDate || 'Aug 2026'}</strong>
                </span>
                <span>→</span>
                <span class="flex items-center gap-1">
                  <i data-lucide="flag" style="width:13px;height:13px;"></i>
                  Target: <strong>${goal.targetDate || 'Feb 2027'}</strong>
                </span>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <button class="task-action-btn edit" data-action="edit" title="Edit Goal">
                <i data-lucide="edit-2" style="width:16px;height:16px;"></i>
              </button>
              <button class="task-action-btn delete" data-action="delete" title="Delete Goal">
                <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
              </button>
            </div>
          </div>

          <!-- Overall Goal Progress Bar -->
          <div style="display:flex;flex-direction:column;gap:0.45rem;">
            <div class="flex justify-between items-center" style="font-size:0.88rem;font-weight:700;">
              <span style="color:var(--text-secondary);">Overall Progress</span>
              <span style="font-family:var(--font-mono);color:${isCompleted?'var(--success-500)':'var(--primary-400)'}">
                ${completedCount} / ${totalMilestones} Milestones (${progressPercent}%)
              </span>
            </div>
            <div class="progress-bar-container" style="height:10px;">
              <div class="progress-bar-fill ${isCompleted ? 'success' : ''}" style="width: ${progressPercent}%;"></div>
            </div>
          </div>

          <!-- Milestones Checklist -->
          <div class="milestones-section">
            <div class="milestones-header">
              <span class="flex items-center gap-2">
                <i data-lucide="check-circle" style="width:16px;height:16px;color:var(--primary-500)"></i>
                <span>Milestone Roadmap</span>
              </span>
              <span style="font-size:0.75rem;color:var(--text-muted);">Click milestone to toggle completion</span>
            </div>

            <div class="flex flex-col gap-1" id="milestones-list-${goal.id}">
              ${milestones.map(m => `
                <div class="milestone-item ${m.completed ? 'completed' : ''}" data-milestone-id="${m.id}">
                  <div class="milestone-left" data-action="toggle-milestone">
                    <div class="milestone-checkbox">
                      <i data-lucide="check" style="width:12px;height:12px;stroke-width:3.5;"></i>
                    </div>
                    <span class="milestone-title">${escapeHtml(m.title)}</span>
                  </div>
                  <button class="task-action-btn delete" data-action="delete-milestone" title="Delete Milestone" style="width:24px;height:24px;">
                    <i data-lucide="x" style="width:13px;height:13px;"></i>
                  </button>
                </div>
              `).join('')}
            </div>

            <!-- Quick Add Milestone Inline Form -->
            <form class="add-milestone-form" data-action="add-milestone-form">
              <input type="text" class="add-milestone-input" placeholder="+ Add a step/milestone (Press Enter)..." required />
              <button type="submit" class="btn btn-secondary btn-sm" style="padding:0.35rem 0.75rem;font-size:0.78rem;">Add Step</button>
            </form>
          </div>

          ${goal.notes ? `
            <div style="background:var(--bg-surface);padding:0.85rem 1rem;border-radius:var(--radius-md);border-left:3px solid var(--primary-500);font-size:0.82rem;color:var(--text-secondary);display:flex;align-items:flex-start;gap:0.6rem;">
              <i data-lucide="info" style="width:16px;height:16px;color:var(--primary-500);flex-shrink:0;margin-top:2px;"></i>
              <div>
                <strong style="color:var(--text-main);display:block;margin-bottom:0.15rem;">Strategic Notes & References:</strong>
                <span>${escapeHtml(goal.notes)}</span>
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  bindEvents() {
    const addBtn = document.getElementById('add-six-month-goal-btn');
    if (addBtn) addBtn.onclick = () => modal.openSixMonthGoalModal();

    const emptyAddBtn = document.getElementById('empty-add-six-month-btn');
    if (emptyAddBtn) emptyAddBtn.onclick = () => modal.openSixMonthGoalModal();

    const listEl = document.getElementById('six-month-goals-list');
    if (listEl) {
      // Milestone Form Submissions
      listEl.addEventListener('submit', async (e) => {
        const form = e.target.closest('[data-action="add-milestone-form"]');
        if (!form) return;
        e.preventDefault();
        const card = form.closest('.long-term-goal-card');
        const goalId = card.dataset.goalId;
        const input = form.querySelector('.add-milestone-input');
        const title = input.value.trim();

        if (title) {
          await store.addMilestone(goalId, title);
          this.render(this.container);
        }
      });

      // Milestone Clicks & Actions
      listEl.addEventListener('click', async (e) => {
        const card = e.target.closest('.long-term-goal-card');
        if (!card) return;
        const goalId = card.dataset.goalId;
        const goal = store.sixMonthGoals.find(g => g.id === goalId || g._id === goalId);
        if (!goal) return;

        // Toggle Milestone
        const toggleMilestoneEl = e.target.closest('[data-action="toggle-milestone"]');
        if (toggleMilestoneEl) {
          const item = toggleMilestoneEl.closest('.milestone-item');
          const milestoneId = item.dataset.milestoneId;
          const updatedGoal = await store.toggleMilestone(goalId, milestoneId);
          if (updatedGoal) {
            sound.playTaskComplete();
            if (updatedGoal.progress >= 100) {
              sound.playGoalVictory();
              sound.triggerConfetti();
            }
          }
          this.render(this.container);
          return;
        }

        // Delete Milestone
        const deleteMilestoneEl = e.target.closest('[data-action="delete-milestone"]');
        if (deleteMilestoneEl) {
          const item = deleteMilestoneEl.closest('.milestone-item');
          const milestoneId = item.dataset.milestoneId;
          await store.deleteMilestone(goalId, milestoneId);
          this.render(this.container);
          return;
        }

        // Edit Goal
        const editBtn = e.target.closest('.task-action-btn.edit');
        if (editBtn) {
          modal.openSixMonthGoalModal(goal);
          return;
        }

        // Delete Goal
        const deleteBtn = e.target.closest('.task-action-btn.delete');
        if (deleteBtn) {
          modal.openDeleteConfirmModal({
            title: 'Delete 6-Month Goal',
            message: `Are you sure you want to delete "${goal.title}"?`,
            onConfirm: async () => {
              await store.deleteSixMonthGoal(goalId);
              this.render(this.container);
            }
          });
        }
      });
    }
  }
}

export const sixMonthGoalsView = new SixMonthGoalsView();
