/**
 * Date and time formatting and computation utilities
 */

export function getTodayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatFullDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatMonthYear(year, monthIndex) {
  const date = new Date(year, monthIndex, 1);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });
}

export function formatTime(timeStr) {
  if (!timeStr) return '';
  const [hours, minutes] = timeStr.split(':').map(Number);
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`;
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning! 👋';
  if (hour < 17) return 'Good Afternoon! ☀️';
  return 'Good Evening! 🌙';
}

export function isToday(dateStr) {
  return dateStr === getTodayDateString();
}

export function isPastDate(dateStr) {
  return dateStr < getTodayDateString();
}

export function getWeekStartAndEnd(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  // Monday as first day of week
  const diffToMonday = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diffToMonday));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const formatDate = (dateObj) => {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  return {
    startStr: formatDate(monday),
    endStr: formatDate(sunday),
    displayRange: `${monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
  };
}

export function getMonthDaysMatrix(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);
  
  // Day of week for first day (0 = Sun, 1 = Mon, ..., 6 = Sat)
  let startingDay = firstDay.getDay(); // 0 is Sunday
  
  const daysInMonth = lastDay.getDate();
  const prevMonthLastDay = new Date(year, monthIndex, 0).getDate();
  
  const matrix = [];
  
  // Previous month trailing days
  for (let i = startingDay - 1; i >= 0; i--) {
    const dayNum = prevMonthLastDay - i;
    const prevMonth = monthIndex === 0 ? 11 : monthIndex - 1;
    const prevYear = monthIndex === 0 ? year - 1 : year;
    const dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    matrix.push({
      dateStr,
      dayNum,
      isCurrentMonth: false,
      year: prevYear,
      month: prevMonth
    });
  }
  
  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    matrix.push({
      dateStr,
      dayNum: i,
      isCurrentMonth: true,
      year,
      month: monthIndex
    });
  }
  
  // Next month leading days to complete 35 or 42 grid
  const remainingCells = (matrix.length > 35 ? 42 : 35) - matrix.length;
  for (let i = 1; i <= remainingCells; i++) {
    const nextMonth = monthIndex === 11 ? 0 : monthIndex + 1;
    const nextYear = monthIndex === 11 ? year + 1 : year;
    const dateStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    matrix.push({
      dateStr,
      dayNum: i,
      isCurrentMonth: false,
      year: nextYear,
      month: nextMonth
    });
  }
  
  return matrix;
}
