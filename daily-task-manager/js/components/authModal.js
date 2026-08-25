/**
 * Authentication Modal Component for Daily Tasks Manager
 * Sleek Login & Register modal matching the dark theme and brand design system.
 */

import { api } from '../api.js';
import { toast } from './toast.js';
import { escapeHtml } from '../utils/helpers.js';

class AuthModal {
  constructor() {
    this.mode = 'login'; // 'login' | 'register'
    this.onSuccessCallback = null;
  }

  open(initialMode = 'login', onSuccess = null) {
    this.mode = initialMode;
    this.onSuccessCallback = onSuccess;
    const backdrop = document.getElementById('modal-backdrop');
    if (!backdrop) return;

    backdrop.innerHTML = this.renderHtml();
    backdrop.classList.add('active');

    if (window.lucide) {
      window.lucide.createIcons({ root: backdrop });
    }

    this.bindEvents(backdrop);
  }

  close() {
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop) {
      backdrop.classList.remove('active');
      backdrop.innerHTML = '';
    }
  }

  renderHtml() {
    const isLogin = this.mode === 'login';

    return `
      <div class="modal-content animate-scale-in" id="auth-modal-dialog" role="dialog" aria-modal="true" style="max-width:440px;">
        <div class="modal-header" style="border-bottom:1px solid var(--border-color);padding-bottom:1rem;">
          <div class="modal-title" style="display:flex;align-items:center;gap:0.6rem;">
            <div style="width:34px;height:34px;border-radius:var(--radius-sm);background:rgba(99,102,241,0.15);color:var(--primary-500);display:flex;align-items:center;justify-content:center;">
              <i data-lucide="${isLogin ? 'log-in' : 'user-plus'}" style="width:18px;height:18px;"></i>
            </div>
            <div>
              <div style="font-size:1.15rem;font-weight:800;color:var(--text-main);font-family:var(--font-heading);">
                ${isLogin ? 'Sign In to Account' : 'Create an Account'}
              </div>
              <div style="font-size:0.78rem;color:var(--text-muted);font-weight:400;">
                ${isLogin ? 'Access your cloud tasks & persistent MongoDB goals' : 'Sync your tasks across all devices securely'}
              </div>
            </div>
          </div>
          <button class="modal-close-btn" id="auth-modal-close-btn" aria-label="Close">
            <i data-lucide="x"></i>
          </button>
        </div>

        <!-- Mode Toggle Tabs -->
        <div style="display:flex;background:var(--bg-card-hover);border-radius:var(--radius-md);padding:0.25rem;margin:1.25rem 1.5rem 0.5rem 1.5rem;border:1px solid var(--border-color);">
          <button type="button" class="btn btn-sm ${isLogin ? 'btn-primary' : 'btn-ghost'}" id="auth-tab-login" style="flex:1;justify-content:center;border-radius:calc(var(--radius-md) - 2px);padding:0.45rem;">
            Sign In
          </button>
          <button type="button" class="btn btn-sm ${!isLogin ? 'btn-primary' : 'btn-ghost'}" id="auth-tab-register" style="flex:1;justify-content:center;border-radius:calc(var(--radius-md) - 2px);padding:0.45rem;">
            Sign Up
          </button>
        </div>

        <form id="auth-form" style="padding:0.5rem 1.5rem 1.5rem 1.5rem;">
          <div class="modal-body" style="padding:0.75rem 0 1.25rem 0;display:flex;flex-direction:column;gap:0.9rem;">
            ${!isLogin ? `
              <div class="form-group">
                <label class="form-label" for="auth-name-input">Full Name <span class="required">*</span></label>
                <input type="text" id="auth-name-input" class="form-input" placeholder="e.g. Alex Hunter" required autofocus />
              </div>
            ` : ''}

            <div class="form-group">
              <label class="form-label" for="auth-email-input">Email Address <span class="required">*</span></label>
              <input type="email" id="auth-email-input" class="form-input" placeholder="e.g. user@example.com" required ${isLogin ? 'autofocus' : ''} />
            </div>

            <div class="form-group">
              <label class="form-label" for="auth-password-input">Password <span class="required">*</span></label>
              <input type="password" id="auth-password-input" class="form-input" placeholder="••••••••" required minlength="6" />
            </div>

            ${!isLogin ? `
              <div class="form-group">
                <label class="form-label" for="auth-confirm-password-input">Confirm Password <span class="required">*</span></label>
                <input type="password" id="auth-confirm-password-input" class="form-input" placeholder="••••••••" required minlength="6" />
              </div>
            ` : ''}

            <div id="auth-error-box" style="display:none;padding:0.6rem 0.85rem;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);border-radius:var(--radius-sm);color:var(--danger-500);font-size:0.82rem;align-items:center;gap:0.5rem;">
              <i data-lucide="alert-circle" style="width:16px;height:16px;flex-shrink:0;"></i>
              <span id="auth-error-msg"></span>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:0.75rem;">
            <button type="submit" class="btn btn-primary" id="auth-submit-btn" style="width:100%;justify-content:center;padding:0.7rem;font-weight:700;">
              <span>${isLogin ? 'Sign In' : 'Create Account'}</span>
              <i data-lucide="arrow-right" style="width:16px;height:16px;"></i>
            </button>

            <button type="button" class="btn btn-secondary btn-sm" id="auth-demo-btn" style="width:100%;justify-content:center;padding:0.55rem;border-style:dashed;">
              <i data-lucide="sparkles" style="width:14px;height:14px;color:var(--accent-purple);"></i>
              <span>One-Click Demo Login</span>
            </button>
          </div>
        </form>
      </div>
    `;
  }

  bindEvents(backdrop) {
    // Close button
    const closeBtn = backdrop.querySelector('#auth-modal-close-btn');
    if (closeBtn) closeBtn.onclick = () => this.close();

    // Tab Switchers
    const tabLogin = backdrop.querySelector('#auth-tab-login');
    const tabRegister = backdrop.querySelector('#auth-tab-register');
    if (tabLogin) tabLogin.onclick = () => this.open('login', this.onSuccessCallback);
    if (tabRegister) tabRegister.onclick = () => this.open('register', this.onSuccessCallback);

    // Form Submission
    const form = backdrop.querySelector('#auth-form');
    const submitBtn = backdrop.querySelector('#auth-submit-btn');
    const errorBox = backdrop.querySelector('#auth-error-box');
    const errorMsg = backdrop.querySelector('#auth-error-msg');

    const showError = (msg) => {
      if (errorBox && errorMsg) {
        errorMsg.textContent = msg;
        errorBox.style.display = 'flex';
        if (window.lucide) window.lucide.createIcons({ root: errorBox });
      }
    };

    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const email = backdrop.querySelector('#auth-email-input')?.value.trim();
        const password = backdrop.querySelector('#auth-password-input')?.value;

        if (this.mode === 'register') {
          const name = backdrop.querySelector('#auth-name-input')?.value.trim();
          const confirmPassword = backdrop.querySelector('#auth-confirm-password-input')?.value;

          if (!name) return showError('Please enter your full name');
          if (password !== confirmPassword) return showError('Passwords do not match');

          try {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span>Creating Account...</span>';
            const res = await api.register(name, email, password);
            toast.success(`Welcome to Daily Tasks Manager, ${name}!`);
            this.close();
            if (this.onSuccessCallback) this.onSuccessCallback(res.user);
          } catch (err) {
            showError(err.message || 'Registration failed');
          } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Create Account</span>';
          }
        } else {
          try {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span>Signing In...</span>';
            const res = await api.login(email, password);
            toast.success(`Welcome back, ${res.user?.name || 'User'}!`);
            this.close();
            if (this.onSuccessCallback) this.onSuccessCallback(res.user);
          } catch (err) {
            showError(err.message || 'Login failed');
          } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Sign In</span>';
          }
        }
      };
    }

    // Demo / Guest Login
    const demoBtn = backdrop.querySelector('#auth-demo-btn');
    if (demoBtn) {
      demoBtn.onclick = async () => {
        try {
          demoBtn.disabled = true;
          demoBtn.innerHTML = '<span>Connecting Demo User...</span>';
          
          // Try logging into demo account or registering if first time
          const demoEmail = 'demo.user@dailytasks.app';
          const demoPass = 'DemoPassword2026!';
          try {
            const res = await api.login(demoEmail, demoPass);
            toast.success('Connected to Demo Account!');
            this.close();
            if (this.onSuccessCallback) this.onSuccessCallback(res.user);
          } catch {
            const res = await api.register('Demo User', demoEmail, demoPass);
            toast.success('Demo account created and connected!');
            this.close();
            if (this.onSuccessCallback) this.onSuccessCallback(res.user);
          }
        } catch (err) {
          showError(err.message || 'Demo login failed');
        } finally {
          demoBtn.disabled = false;
          demoBtn.innerHTML = '<span>One-Click Demo Login</span>';
        }
      };
    }
  }
}

export const authModal = new AuthModal();
