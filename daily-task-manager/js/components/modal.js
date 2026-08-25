/**
 * Modal Manager for Daily Tasks Manager
 * Handles Task Modal, Weekly Goal Modal, 6-Month Goal Modal, and Delete Confirmation Modal.
 */

import { store } from '../store.js';
import { toast } from './toast.js';
import { getTodayDateString } from '../utils/dateUtils.js';
import { escapeHtml } from '../utils/helpers.js';

class ModalManager {
  constructor() {
    this.modalBackdrop = null;
    this.currentOnConfirm = null;
    this.init();
  }

  init() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeAll();
      }
    });
  }

  getBackdrop() {
    if (!this.modalBackdrop) {
      this.modalBackdrop = document.getElementById('modal-backdrop');
    }
    return this.modalBackdrop;
  }

  closeAll() {
    const backdrop = this.getBackdrop();
    if (backdrop) {
      backdrop.classList.remove('active');
      backdrop.innerHTML = '';
    }
    this.currentOnConfirm = null;
  }

  // ==========================================
  // 1. TASK MODAL (ADD & EDIT)
  // ==========================================
  openTaskModal(taskToEdit = null, initialDate = null) {
    const isEdit = !!taskToEdit;
    const today = initialDate || getTodayDateString();
    const categories = store.categories;

    const currentTitle = isEdit ? taskToEdit.title : '';
    const currentDesc = isEdit ? taskToEdit.description : '';
    const currentDate = isEdit ? taskToEdit.date : today;
    const currentDeadline = isEdit ? (taskToEdit.deadline || '') : '';
    const currentPriority = isEdit ? taskToEdit.priority : 'medium';
    const currentCategory = isEdit ? taskToEdit.category : 'Study';

    const backdrop = this.getBackdrop();
    backdrop.innerHTML = `
      <div class="modal-content animate-scale-in" id="task-modal" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div class="modal-title">
            <i data-lucide="${isEdit ? 'edit-3' : 'plus-circle'}" style="color:var(--primary-500)"></i>
            <span>${isEdit ? 'Edit Task' : 'Add New Task'}</span>
          </div>
          <button class="modal-close-btn" id="modal-close-btn" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <form id="task-form">
          <div class="modal-body">
            <!-- Task Title -->
            <div class="form-group">
              <label class="form-label" for="task-title-input">Task Title <span class="required">*</span></label>
              <input type="text" id="task-title-input" class="form-input" placeholder="e.g., Complete DSA Sliding Window Problems" value="${escapeHtml(currentTitle)}" required autofocus />
            </div>

            <!-- Description -->
            <div class="form-group">
              <label class="form-label" for="task-desc-input">Description <span style="font-weight:400;color:var(--text-muted)">(Optional)</span></label>
              <textarea id="task-desc-input" class="form-textarea" placeholder="Add relevant details, links, or notes...">${escapeHtml(currentDesc)}</textarea>
            </div>

            <!-- Date & Time Row -->
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="task-date-input">Date <span class="required">*</span></label>
                <input type="date" id="task-date-input" class="form-input" value="${currentDate}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="task-time-input">Deadline / Time</label>
                <input type="time" id="task-time-input" class="form-input" value="${currentDeadline}" />
              </div>
            </div>

            <!-- Priority Selector -->
            <div class="form-group">
              <label class="form-label">Priority</label>
              <div class="priority-pill-group" id="priority-selector">
                <div class="priority-pill low ${currentPriority === 'low' ? 'active' : ''}" data-priority="low">
                  <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--priority-low)"></span> Low
                </div>
                <div class="priority-pill medium ${currentPriority === 'medium' ? 'active' : ''}" data-priority="medium">
                  <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--priority-medium)"></span> Medium
                </div>
                <div class="priority-pill high ${currentPriority === 'high' ? 'active' : ''}" data-priority="high">
                  <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--priority-high)"></span> High
                </div>
              </div>
              <input type="hidden" id="task-priority-input" value="${currentPriority}" />
            </div>

            <!-- Category Selector -->
            <div class="form-group">
              <label class="form-label" for="task-category-input">Category</label>
              <select id="task-category-input" class="form-select">
                ${categories.map(c => `
                  <option value="${escapeHtml(c.name)}" ${c.name === currentCategory ? 'selected' : ''}>
                    ${escapeHtml(c.name)}
                  </option>
                `).join('')}
              </select>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
            <button type="submit" class="btn btn-primary" id="modal-submit-btn">
              <i data-lucide="${isEdit ? 'save' : 'plus'}"></i>
              <span>${isEdit ? 'Save Changes' : 'Add Task'}</span>
            </button>
          </div>
        </form>
      </div>
    `;

    backdrop.classList.add('active');
    if (window.lucide) window.lucide.createIcons({ root: backdrop });

    // Wire up events
    document.getElementById('modal-close-btn').onclick = () => this.closeAll();
    document.getElementById('modal-cancel-btn').onclick = () => this.closeAll();

    // Priority pill toggles
    const priorityPills = backdrop.querySelectorAll('.priority-pill');
    const priorityHiddenInput = document.getElementById('task-priority-input');
    priorityPills.forEach(pill => {
      pill.onclick = () => {
        priorityPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        priorityHiddenInput.value = pill.dataset.priority;
      };
    });

    // Form submit
    const form = document.getElementById('task-form');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const title = document.getElementById('task-title-input').value.trim();
      const description = document.getElementById('task-desc-input').value.trim();
      const date = document.getElementById('task-date-input').value;
      const deadline = document.getElementById('task-time-input').value;
      const priority = priorityHiddenInput.value;
      const category = document.getElementById('task-category-input').value;

      if (!title) {
        toast.error('Task title is required');
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      try {
        if (isEdit) {
          await store.updateTask(taskToEdit.id || taskToEdit._id, {
            title,
            description,
            date,
            deadline,
            priority,
            category
          });
          toast.success('Task updated successfully');
        } else {
          await store.addTask({
            title,
            description,
            date,
            deadline,
            priority,
            category
          });
          toast.success('New task created');
        }
        this.closeAll();
      } catch (err) {
        console.error('Task save error:', err);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    };

    // Close on clicking backdrop outside
    backdrop.onclick = (e) => {
      if (e.target === backdrop) this.closeAll();
    };
  }

  // ==========================================
  // 2. WEEKLY GOAL MODAL (ADD & EDIT)
  // ==========================================
  openWeeklyGoalModal(goalToEdit = null) {
    const isEdit = !!goalToEdit;
    const currentTitle = isEdit ? goalToEdit.title : '';
    const currentDesc = isEdit ? goalToEdit.description : '';
    const currentTarget = isEdit ? goalToEdit.target : 10;
    const currentProgress = isEdit ? goalToEdit.currentProgress : 0;
    const currentUnit = isEdit ? goalToEdit.unit : 'problems';

    const backdrop = this.getBackdrop();
    backdrop.innerHTML = `
      <div class="modal-content animate-scale-in" id="goal-modal" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div class="modal-title">
            <i data-lucide="target" style="color:var(--primary-500)"></i>
            <span>${isEdit ? 'Edit Weekly Goal' : 'New Weekly Goal'}</span>
          </div>
          <button class="modal-close-btn" id="modal-close-btn" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <form id="goal-form">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label" for="goal-title-input">Goal Title <span class="required">*</span></label>
              <input type="text" id="goal-title-input" class="form-input" placeholder="e.g., Complete 20 DSA problems" value="${escapeHtml(currentTitle)}" required autofocus />
            </div>

            <div class="form-group">
              <label class="form-label" for="goal-desc-input">Description / Notes <span style="font-weight:400;color:var(--text-muted)">(Optional)</span></label>
              <textarea id="goal-desc-input" class="form-textarea" placeholder="Key focus areas, resources or topics...">${escapeHtml(currentDesc)}</textarea>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="goal-target-input">Target Quantity <span class="required">*</span></label>
                <input type="number" id="goal-target-input" class="form-input" min="1" max="10000" value="${currentTarget}" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="goal-unit-input">Unit</label>
                <input type="text" id="goal-unit-input" class="form-input" placeholder="e.g. problems, chapters, %" value="${escapeHtml(currentUnit)}" />
              </div>
            </div>

            ${isEdit ? `
              <div class="form-group">
                <label class="form-label" for="goal-progress-input">Current Progress</label>
                <input type="number" id="goal-progress-input" class="form-input" min="0" max="${currentTarget}" value="${currentProgress}" />
              </div>
            ` : ''}
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
            <button type="submit" class="btn btn-primary">
              <i data-lucide="${isEdit ? 'save' : 'plus'}"></i>
              <span>${isEdit ? 'Save Goal' : 'Create Weekly Goal'}</span>
            </button>
          </div>
        </form>
      </div>
    `;

    backdrop.classList.add('active');
    if (window.lucide) window.lucide.createIcons({ root: backdrop });

    document.getElementById('modal-close-btn').onclick = () => this.closeAll();
    document.getElementById('modal-cancel-btn').onclick = () => this.closeAll();

    const form = document.getElementById('goal-form');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const title = document.getElementById('goal-title-input').value.trim();
      const description = document.getElementById('goal-desc-input').value.trim();
      const target = Number(document.getElementById('goal-target-input').value) || 1;
      const unit = document.getElementById('goal-unit-input').value.trim() || 'items';

      if (!title) {
        toast.error('Goal title is required');
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      try {
        if (isEdit) {
          const currentProgressInput = document.getElementById('goal-progress-input');
          const currentProgress = currentProgressInput ? Number(currentProgressInput.value) || 0 : goalToEdit.currentProgress;
          await store.updateWeeklyGoal(goalToEdit.id || goalToEdit._id, {
            title,
            description,
            target,
            currentProgress,
            unit
          });
          toast.success('Weekly goal updated');
        } else {
          await store.addWeeklyGoal({
            title,
            description,
            target,
            currentProgress: 0,
            unit
          });
          toast.success('New weekly goal created');
        }
        this.closeAll();
      } catch (err) {
        console.error('Weekly goal save error:', err);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    };

    backdrop.onclick = (e) => {
      if (e.target === backdrop) this.closeAll();
    };
  }

  // ==========================================
  // 3. 6-MONTH GOAL MODAL (ADD & EDIT)
  // ==========================================
  openSixMonthGoalModal(goalToEdit = null) {
    const isEdit = !!goalToEdit;
    const currentTitle = isEdit ? goalToEdit.title : '';
    const currentDesc = isEdit ? goalToEdit.description : '';
    const currentStart = isEdit ? goalToEdit.startDate : '2026-08';
    const currentTarget = isEdit ? goalToEdit.targetDate : '2027-02';
    const currentNotes = isEdit ? (goalToEdit.notes || '') : '';

    const backdrop = this.getBackdrop();
    backdrop.innerHTML = `
      <div class="modal-content animate-scale-in" id="six-month-modal" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div class="modal-title">
            <i data-lucide="rocket" style="color:var(--primary-500)"></i>
            <span>${isEdit ? 'Edit 6-Month Goal' : 'New 6-Month Strategic Goal'}</span>
          </div>
          <button class="modal-close-btn" id="modal-close-btn" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <form id="six-month-form">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label" for="sm-title-input">Goal Title <span class="required">*</span></label>
              <input type="text" id="sm-title-input" class="form-input" placeholder="e.g., Become Strong in Machine Learning" value="${escapeHtml(currentTitle)}" required autofocus />
            </div>

            <div class="form-group">
              <label class="form-label" for="sm-desc-input">Vision & Scope</label>
              <textarea id="sm-desc-input" class="form-textarea" placeholder="Describe the outcome you want to achieve...">${escapeHtml(currentDesc)}</textarea>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="sm-start-input">Start Month</label>
                <input type="month" id="sm-start-input" class="form-input" value="${currentStart}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="sm-target-input">Target Month</label>
                <input type="month" id="sm-target-input" class="form-input" value="${currentTarget}" />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="sm-notes-input">Notes & Key Resources</label>
              <textarea id="sm-notes-input" class="form-textarea" placeholder="Books, courses, roadmaps, milestones...">${escapeHtml(currentNotes)}</textarea>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
            <button type="submit" class="btn btn-primary">
              <i data-lucide="${isEdit ? 'save' : 'plus'}"></i>
              <span>${isEdit ? 'Save Goal' : 'Create 6-Month Goal'}</span>
            </button>
          </div>
        </form>
      </div>
    `;

    backdrop.classList.add('active');
    if (window.lucide) window.lucide.createIcons({ root: backdrop });

    document.getElementById('modal-close-btn').onclick = () => this.closeAll();
    document.getElementById('modal-cancel-btn').onclick = () => this.closeAll();

    const form = document.getElementById('six-month-form');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const title = document.getElementById('sm-title-input').value.trim();
      const description = document.getElementById('sm-desc-input').value.trim();
      const startDate = document.getElementById('sm-start-input').value;
      const targetDate = document.getElementById('sm-target-input').value;
      const notes = document.getElementById('sm-notes-input').value.trim();

      if (!title) {
        toast.error('Goal title is required');
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      try {
        if (isEdit) {
          await store.updateSixMonthGoal(goalToEdit.id || goalToEdit._id, {
            title,
            description,
            startDate,
            targetDate,
            notes
          });
          toast.success('6-Month goal updated');
        } else {
          await store.addSixMonthGoal({
            title,
            description,
            startDate,
            targetDate,
            notes,
            milestones: [
              { title: 'Core Fundamentals & Study Plan', completed: false },
              { title: 'Hands-on Practice & Problem Solving', completed: false },
              { title: 'Complete Capstone Project', completed: false }
            ]
          });
          toast.success('New 6-month goal created');
        }
        this.closeAll();
      } catch (err) {
        console.error('6-Month goal save error:', err);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    };

    backdrop.onclick = (e) => {
      if (e.target === backdrop) this.closeAll();
    };
  }

  // ==========================================
  // 4. CONFIRMATION MODAL (DELETE)
  // ==========================================
  openDeleteConfirmModal({ title = 'Delete Confirmation', message = 'Are you sure you want to delete this item? This action cannot be undone.', onConfirm }) {
    const backdrop = this.getBackdrop();
    backdrop.innerHTML = `
      <div class="modal-content animate-scale-in" style="max-width:440px" role="alertdialog" aria-modal="true">
        <div class="modal-header">
          <div class="modal-title" style="color:var(--danger-500)">
            <i data-lucide="alert-triangle"></i>
            <span>${escapeHtml(title)}</span>
          </div>
          <button class="modal-close-btn" id="modal-close-btn" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <div class="modal-body">
          <p style="font-size:0.95rem;color:var(--text-main);line-height:1.5;">${escapeHtml(message)}</p>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
          <button type="button" class="btn btn-danger" id="modal-confirm-delete-btn">
            <i data-lucide="trash-2"></i>
            <span>Delete</span>
          </button>
        </div>
      </div>
    `;

    backdrop.classList.add('active');
    if (window.lucide) window.lucide.createIcons({ root: backdrop });

    document.getElementById('modal-close-btn').onclick = () => this.closeAll();
    document.getElementById('modal-cancel-btn').onclick = () => this.closeAll();

    document.getElementById('modal-confirm-delete-btn').onclick = () => {
      if (typeof onConfirm === 'function') {
        onConfirm();
      }
      this.closeAll();
    };

    backdrop.onclick = (e) => {
      if (e.target === backdrop) this.closeAll();
    };
  }

  // ==========================================
  // 5. CUSTOM CATEGORY MODAL
  // ==========================================
  openCategoryModal() {
    const backdrop = this.getBackdrop();
    backdrop.innerHTML = `
      <div class="modal-content animate-scale-in" style="max-width:440px" role="dialog" aria-modal="true">
        <div class="modal-header">
          <div class="modal-title">
            <i data-lucide="tag" style="color:var(--primary-500)"></i>
            <span>Add Custom Category</span>
          </div>
          <button class="modal-close-btn" id="modal-close-btn" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <form id="category-form">
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label" for="category-name-input">Category Name <span class="required">*</span></label>
              <input type="text" id="category-name-input" class="form-input" placeholder="e.g., Finance, Reading, Coding" required autofocus />
            </div>

            <div class="form-group">
              <label class="form-label" for="category-color-input">Category Color</label>
              <input type="color" id="category-color-input" class="form-input" value="#6366F1" style="height:44px;padding:4px;cursor:pointer;" />
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
            <button type="submit" class="btn btn-primary">
              <i data-lucide="plus"></i>
              <span>Create Category</span>
            </button>
          </div>
        </form>
      </div>
    `;

    backdrop.classList.add('active');
    if (window.lucide) window.lucide.createIcons({ root: backdrop });

    document.getElementById('modal-close-btn').onclick = () => this.closeAll();
    document.getElementById('modal-cancel-btn').onclick = () => this.closeAll();

    const form = document.getElementById('category-form');
    form.onsubmit = (e) => {
      e.preventDefault();
      const name = document.getElementById('category-name-input').value.trim();
      const color = document.getElementById('category-color-input').value;

      if (!name) {
        toast.error('Category name is required');
        return;
      }

      const res = store.addCategory(name, color);
      if (res) {
        toast.success(`Category "${name}" created`);
      } else {
        toast.error(`Category "${name}" already exists`);
      }
      this.closeAll();
    };

    backdrop.onclick = (e) => {
      if (e.target === backdrop) this.closeAll();
    };
  }
}

export const modal = new ModalManager();
