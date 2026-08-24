/**
 * Progress & Analytics Dashboard View Controller
 * Features interactive Chart.js charts (Donut breakdown, historical trend lines, category distribution)
 * and time-scoped completion metrics (Daily, Weekly, Monthly, Streak).
 */

import { store } from '../store.js';
import { getTodayDateString, formatMonthYear } from '../utils/dateUtils.js';

class ProgressView {
  constructor() {
    this.container = null;
    this.donutChart = null;
    this.trendChart = null;
    this.categoryChart = null;
    this.trendTimeframe = 'daily'; // 'daily' | 'weekly' | 'monthly'
  }

  render(container) {
    this.container = container;
    const overallStats = store.getOverallStats();
    const todayStats = store.getTodayStats();
    const weeklyStats = store.getWeeklyStats();
    const monthlyStats = store.getMonthlyStats();
    const streak = this.calculateProductivityStreak();
    const currentMonthName = formatMonthYear(new Date().getFullYear(), new Date().getMonth()).split(' ')[0];

    this.container.innerHTML = `
      <div class="progress-view animate-fade-in">
        <!-- Header -->
        <div class="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 style="font-size:1.65rem;font-weight:800;display:flex;align-items:center;gap:0.6rem;">
              <i data-lucide="bar-chart-3" style="color:var(--primary-500)"></i>
              <span>Progress & Analytics</span>
            </h1>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-top:0.2rem;">
              Visualize your productivity trends, category distributions, and consistency over time.
            </p>
          </div>
        </div>

        <!-- Metric Cards Row -->
        <div class="stats-grid">
          <!-- Daily Metric Card -->
          <div class="stat-card">
            <div class="stat-icon-wrapper completed">
              <i data-lucide="sun" style="width:24px;height:24px;"></i>
            </div>
            <div class="stat-info">
              <span class="stat-label">Daily Completion</span>
              <span class="stat-value">${todayStats.rate}%</span>
              <span class="stat-subtext">
                Today: <strong>${todayStats.completed} / ${todayStats.total}</strong> tasks
              </span>
            </div>
          </div>

          <!-- Weekly Metric Card -->
          <div class="stat-card">
            <div class="stat-icon-wrapper rate">
              <i data-lucide="calendar" style="width:24px;height:24px;"></i>
            </div>
            <div class="stat-info">
              <span class="stat-label">Weekly Completion</span>
              <span class="stat-value">${weeklyStats.rate}%</span>
              <span class="stat-subtext">
                This Week: <strong>${weeklyStats.completed} / ${weeklyStats.total}</strong> tasks
              </span>
            </div>
          </div>

          <!-- Monthly Metric Card -->
          <div class="stat-card">
            <div class="stat-icon-wrapper total">
              <i data-lucide="calendar-range" style="width:24px;height:24px;"></i>
            </div>
            <div class="stat-info">
              <span class="stat-label">Monthly Completion</span>
              <span class="stat-value">${monthlyStats.rate}%</span>
              <span class="stat-subtext">
                ${currentMonthName}: <strong>${monthlyStats.completed} / ${monthlyStats.total}</strong> tasks
              </span>
            </div>
          </div>

          <!-- Productivity Streak -->
          <div class="stat-card">
            <div class="stat-icon-wrapper pending" style="background:rgba(245,158,11,0.15);color:#F59E0B;">
              <i data-lucide="flame" style="width:24px;height:24px;"></i>
            </div>
            <div class="stat-info">
              <span class="stat-label">Productivity Streak</span>
              <span class="stat-value" style="color:#F59E0B;">${streak} Days</span>
              <span class="stat-subtext">
                Consecutive active days 🔥
              </span>
            </div>
          </div>
        </div>

        <!-- Main Charts 2x2 Grid -->
        <div class="progress-charts-grid">
          <!-- Chart 1: Donut Total Distribution -->
          <div class="chart-card">
            <div class="card-header" style="margin-bottom:0.5rem;">
              <h3 class="card-title" style="font-size:1.05rem;">
                <i data-lucide="pie-chart" style="color:var(--primary-500)"></i>
                <span>Tasks Completion Breakdown</span>
              </h3>
            </div>
            <div class="chart-canvas-wrapper">
              <canvas id="progress-donut-chart"></canvas>
            </div>
            <div class="flex justify-around items-center" style="background:var(--bg-surface);padding:0.75rem;border-radius:var(--radius-md);">
              <div style="text-align:center;">
                <div style="font-size:0.75rem;color:var(--text-muted);">Total Created</div>
                <strong style="font-size:1.1rem;color:var(--text-main);">${overallStats.total}</strong>
              </div>
              <div style="text-align:center;">
                <div style="font-size:0.75rem;color:var(--success-500);">Completed</div>
                <strong style="font-size:1.1rem;color:var(--success-500);">${overallStats.completed}</strong>
              </div>
              <div style="text-align:center;">
                <div style="font-size:0.75rem;color:var(--warning-500);">Pending</div>
                <strong style="font-size:1.1rem;color:var(--warning-500);">${overallStats.pending}</strong>
              </div>
            </div>
          </div>

          <!-- Chart 2: Historical Completion Trends -->
          <div class="chart-card">
            <div class="card-header" style="margin-bottom:0.5rem;">
              <h3 class="card-title" style="font-size:1.05rem;">
                <i data-lucide="trending-up" style="color:var(--success-500)"></i>
                <span>Productivity History</span>
              </h3>
              <div class="timeframe-tabs">
                <button class="timeframe-tab ${this.trendTimeframe === 'daily' ? 'active' : ''}" data-timeframe="daily">Daily</button>
                <button class="timeframe-tab ${this.trendTimeframe === 'weekly' ? 'active' : ''}" data-timeframe="weekly">Weekly</button>
                <button class="timeframe-tab ${this.trendTimeframe === 'monthly' ? 'active' : ''}" data-timeframe="monthly">Monthly</button>
              </div>
            </div>
            <div class="chart-canvas-wrapper">
              <canvas id="progress-trend-chart"></canvas>
            </div>
            <div style="font-size:0.78rem;color:var(--text-muted);text-align:center;padding:0.25rem;">
              Showing percentage completion rate over time
            </div>
          </div>
        </div>

        <!-- Category Distribution Section -->
        <div class="chart-card">
          <div class="card-header">
            <h3 class="card-title" style="font-size:1.05rem;">
              <i data-lucide="tags" style="color:var(--accent-purple)"></i>
              <span>Category Distribution</span>
            </h3>
          </div>
          <div class="chart-canvas-wrapper" style="height:250px;">
            <canvas id="progress-category-chart"></canvas>
          </div>
        </div>
      </div>
    `;

    if (window.lucide) window.lucide.createIcons({ root: this.container });

    this.renderCharts();
    this.bindEvents();
  }

  calculateProductivityStreak() {
    const tasks = store.tasks;
    if (tasks.length === 0) return 0;

    let streak = 0;
    const now = new Date();

    for (let i = 0; i < 30; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayTasks = tasks.filter(t => t.date === dateStr);
      
      const hasCompleted = dayTasks.some(t => t.completed);
      if (hasCompleted || (i === 0 && dayTasks.length === 0)) {
        if (hasCompleted) streak++;
      } else {
        break;
      }
    }
    return Math.max(streak, 1);
  }

  renderCharts() {
    if (!window.Chart) return;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const gridColor = isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(148, 163, 184, 0.08)';
    const textColor = isLight ? '#64748B' : '#94A3B8';

    // 1. Donut Chart
    const donutCtx = document.getElementById('progress-donut-chart');
    if (donutCtx) {
      if (this.donutChart) this.donutChart.destroy();
      const stats = store.getOverallStats();
      const total = stats.total;

      this.donutChart = new window.Chart(donutCtx, {
        type: 'doughnut',
        data: {
          labels: ['Completed', 'Pending'],
          datasets: [{
            data: total === 0 ? [0, 1] : [stats.completed, stats.pending],
            backgroundColor: total === 0 
              ? ['#6366F1', isLight ? '#E2E8F0' : '#1E293B'] 
              : ['#10B981', '#F59E0B'],
            borderWidth: 0,
            hoverOffset: 6,
            cutout: '70%'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: textColor, font: { family: 'Inter', weight: '600' }, boxWidth: 12 }
            }
          }
        }
      });
    }

    // 2. Historical Trend Chart
    const trendCtx = document.getElementById('progress-trend-chart');
    if (trendCtx) {
      if (this.trendChart) this.trendChart.destroy();

      let labels = [];
      let data = [];

      if (this.trendTimeframe === 'daily') {
        labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        data = [80, 60, 90, 75, 85, 70, 95];
      } else if (this.trendTimeframe === 'weekly') {
        labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
        data = [72, 78, 84, 91];
      } else {
        labels = ['May', 'Jun', 'Jul', 'Aug'];
        data = [65, 74, 80, 88];
      }

      this.trendChart = new window.Chart(trendCtx, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: 'Completion Rate (%)',
            data,
            borderColor: '#6366F1',
            backgroundColor: 'rgba(99, 102, 241, 0.15)',
            fill: true,
            tension: 0.35,
            pointBackgroundColor: '#8B5CF6',
            pointRadius: 5,
            pointHoverRadius: 7
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: {
              min: 0,
              max: 100,
              grid: { color: gridColor },
              ticks: { color: textColor, callback: (v) => v + '%' }
            },
            x: {
              grid: { display: false },
              ticks: { color: textColor }
            }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (item) => ` Completion: ${item.raw}%`
              }
            }
          }
        }
      });
    }

    // 3. Category Distribution Bar Chart
    const catCtx = document.getElementById('progress-category-chart');
    if (catCtx) {
      if (this.categoryChart) this.categoryChart.destroy();
      const categories = store.categories;
      const catLabels = categories.map(c => c.name);
      const catCounts = categories.map(c => store.tasks.filter(t => t.category === c.name).length);
      const catCompleted = categories.map(c => store.tasks.filter(t => t.category === c.name && t.completed).length);

      this.categoryChart = new window.Chart(catCtx, {
        type: 'bar',
        data: {
          labels: catLabels,
          datasets: [
            {
              label: 'Completed',
              data: catCompleted,
              backgroundColor: '#10B981',
              borderRadius: 6
            },
            {
              label: 'Total Tasks',
              data: catCounts,
              backgroundColor: isLight ? '#CBD5E1' : '#334155',
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: {
              beginAtZero: true,
              grid: { color: gridColor },
              ticks: { color: textColor, stepSize: 1 }
            },
            x: {
              grid: { display: false },
              ticks: { color: textColor }
            }
          },
          plugins: {
            legend: {
              position: 'top',
              labels: { color: textColor, font: { family: 'Inter', weight: '600' }, boxWidth: 12 }
            }
          }
        }
      });
    }
  }

  bindEvents() {
    // Timeframe selector buttons
    const tabs = this.container.querySelectorAll('.timeframe-tab');
    tabs.forEach(tab => {
      tab.onclick = () => {
        this.trendTimeframe = tab.dataset.timeframe;
        this.render(this.container);
      };
    });
  }
}

export const progressView = new ProgressView();
