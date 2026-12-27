'use strict';

  // If startup fails, say why instead of leaving a blank page.
  window.addEventListener('error', (e) => {
    if (document.body.innerText.trim()) return;
    const note = document.createElement('p');
    note.style.padding = '24px';
    note.textContent = `CashBook could not start: ${e.message}`;
    document.body.appendChild(note);
  });
/* ==========================================================================
   CashBook — a local-first personal finance tracker
   Vanilla JS · no build step · data stays in this browser
   ========================================================================== */
(() => {
  const STORAGE_KEY = 'cashbook.state.v1';
  const APP_VERSION = '1.0.0';
  const ROUTES = ['overview', 'transactions', 'budgets', 'accounts', 'reports', 'settings', 'review'];
  const MONTH_ROUTES = new Set(['overview', 'transactions', 'budgets', 'reports']);
  const THEMES = ['light', 'dark', 'system'];

  /* ---------- Inline icon set (Lucide-style, 24px grid) ---------- */
  const ICON_PATHS = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/>',
    transfer: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
    pie: '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    arrowUpRight: '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
    arrowDownLeft: '<path d="M17 7 7 17"/><path d="M17 17H7V7"/>',
    arrowUp: '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
    arrowDown: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    refresh: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    smartphone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    briefcase: '<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    laptop: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
    landmark: '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="m12 2 8 5H4Z"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8C4.5 8 4 4 6.5 3.5 9 3 11 6 12 8c1-2 3-5 5.5-4.5C20 4 19.5 8 16.5 8"/>',
    coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
    cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
    plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    banknote: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01"/><path d="M18 12h.01"/>',
    creditCard: '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
    trendingUp: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>'
  };

  const LOGO_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><defs><linearGradient id="cbLogo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#155446"/><stop offset="1" stop-color="#0a2c25"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#cbLogo)"/><path d="M17 22.5A4.5 4.5 0 0 1 21.5 18H43a4 4 0 0 1 4 4v3" fill="none" stroke="#f5f0e4" stroke-width="4" stroke-linecap="round"/><rect x="15" y="23" width="35" height="24" rx="6.5" fill="#f5f0e4"/><path d="M35 35h15" stroke="#123e33" stroke-width="3.6" stroke-linecap="round"/><circle cx="43.5" cy="35" r="3.4" fill="#e3a53b"/></svg>`;

  function icon(name, extraClass = '') {
    const path = ICON_PATHS[name] || ICON_PATHS.tag || ICON_PATHS.more;
    return `<svg class="icon${extraClass ? ' ' + extraClass : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
  }

  /* ---------- Reference data ---------- */
  const ACCOUNT_TYPES = {
    checking: { label: 'Checking', icon: 'landmark', accent: '#1e6b57', gradA: '#23705c', gradB: '#0f4034', shadow: 'rgba(15, 64, 52, 0.62)' },
    savings: { label: 'Savings', icon: 'coins', accent: '#3b63a8', gradA: '#4273bc', gradB: '#254878', shadow: 'rgba(37, 72, 120, 0.58)' },
    cash: { label: 'Cash', icon: 'banknote', accent: '#b17922', gradA: '#c28a34', gradB: '#875a18', shadow: 'rgba(135, 90, 24, 0.55)' },
    credit: { label: 'Credit card', icon: 'creditCard', accent: '#b95742', gradA: '#c9644c', gradB: '#8c3e2e', shadow: 'rgba(140, 62, 46, 0.56)' },
    investment: { label: 'Investment', icon: 'trendingUp', accent: '#6a55a8', gradA: '#7b66bb', gradB: '#4c3d84', shadow: 'rgba(76, 61, 132, 0.56)' }
  };
  const ACCOUNT_TYPE_ORDER = ['checking', 'savings', 'cash', 'credit', 'investment'];

  const CURRENCIES = [
    ['USD', 'US Dollar'], ['EUR', 'Euro'], ['GBP', 'British Pound'], ['CAD', 'Canadian Dollar'],
    ['AUD', 'Australian Dollar'], ['NZD', 'New Zealand Dollar'], ['CHF', 'Swiss Franc'], ['JPY', 'Japanese Yen'],
    ['INR', 'Indian Rupee'], ['SGD', 'Singapore Dollar'], ['AED', 'UAE Dirham'], ['BDT', 'Bangladeshi Taka'],
    ['PKR', 'Pakistani Rupee'], ['LKR', 'Sri Lankan Rupee'], ['NGN', 'Nigerian Naira'], ['KES', 'Kenyan Shilling'],
    ['ZAR', 'South African Rand'], ['BRL', 'Brazilian Real'], ['MXN', 'Mexican Peso'], ['PHP', 'Philippine Peso'],
    ['IDR', 'Indonesian Rupiah'], ['MYR', 'Malaysian Ringgit'], ['THB', 'Thai Baht'], ['VND', 'Vietnamese Dong']
  ].map(([code, name]) => ({ code, name }));
  const CURRENCY_CODES = new Set(CURRENCIES.map((c) => c.code));

  const DEFAULT_CATEGORIES = [
    { id: 'groceries', name: 'Groceries', icon: 'cart', color: '#2E8B68', kind: 'expense' },
    { id: 'dining', name: 'Dining Out', icon: 'utensils', color: '#D4653F', kind: 'expense' },
    { id: 'rent', name: 'Housing', icon: 'home', color: '#5267B8', kind: 'expense' },
    { id: 'transport', name: 'Transport', icon: 'car', color: '#357E9E', kind: 'expense' },
    { id: 'shopping', name: 'Shopping', icon: 'bag', color: '#C25A86', kind: 'expense' },
    { id: 'bills', name: 'Bills & Utilities', icon: 'zap', color: '#BE8624', kind: 'expense' },
    { id: 'health', name: 'Health', icon: 'heart', color: '#D35757', kind: 'expense' },
    { id: 'entertainment', name: 'Entertainment', icon: 'film', color: '#7E5BC2', kind: 'expense' },
    { id: 'travel', name: 'Travel', icon: 'plane', color: '#2C9292', kind: 'expense' },
    { id: 'subscriptions', name: 'Subscriptions', icon: 'repeat', color: '#8B6BB1', kind: 'expense' },
    { id: 'education', name: 'Education', icon: 'book', color: '#4F718C', kind: 'expense' },
    { id: 'other', name: 'Other', icon: 'more', color: '#74827C', kind: 'expense' },
    { id: 'salary', name: 'Salary', icon: 'briefcase', color: '#2E8B68', kind: 'income' },
    { id: 'freelance', name: 'Freelance', icon: 'laptop', color: '#357E9E', kind: 'income' },
    { id: 'interest', name: 'Interest', icon: 'landmark', color: '#BE8624', kind: 'income' },
    { id: 'gifts', name: 'Gifts', icon: 'gift', color: '#C25A86', kind: 'income' },
    { id: 'other-income', name: 'Other income', icon: 'coins', color: '#74827C', kind: 'income' }
  ];
  const SEED_BUDGETS = [
    ['groceries', 480], ['dining', 240], ['transport', 200], ['shopping', 220],
    ['bills', 260], ['health', 130], ['entertainment', 100], ['subscriptions', 70]
  ];

  const BOOK_NAMES = { common: 'Common Book', u1: 'My Book', u2: 'Partner Book', demo: 'Unassigned demo' };
  const USER_NAMES = { u1: 'Person 1', u2: 'Person 2' };
  const BOOK_IDS = ['common', 'u1', 'u2'];
  const USER_IDS = ['u1', 'u2'];
  const TX_STATUSES = ['active', 'pending', 'rejected'];
  const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
  const SCOPES = ['personal', 'shared'];
  const FIELD_TYPES = ['text', 'number', 'boolean', 'select'];
  const LABEL_KINDS = { category: 'Categories', tag: 'Tags', mode: 'Payment modes', party: 'Parties', field: 'Custom fields' };

  /* ---------- Small helpers ---------- */
  const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
  const roundMoney = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const pad2 = (n) => String(n).padStart(2, '0');
  const sum = (list) => list.reduce((total, n) => total + (Number(n) || 0), 0);
  const uid = (prefix = 'id') => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

  function toDateKey(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
  function dateFromKey(key) {
    const [y, m, d] = String(key).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }
  function monthKeyOf(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`; }
  function currentMonthKey() { return monthKeyOf(new Date()); }
  function todayKey() { return toDateKey(new Date()); }
  function monthDate(mk, day = 1) {
    const [y, m] = String(mk).split('-').map(Number);
    return new Date(y, (m || 1) - 1, day);
  }
  function shiftMonth(mk, delta) {
    const [y, m] = String(mk).split('-').map(Number);
    return monthKeyOf(new Date(y, (m || 1) - 1 + delta, 1));
  }
  function daysInMonth(mk) {
    const [y, m] = String(mk).split('-').map(Number);
    return new Date(y, m, 0).getDate();
  }
  function isDateKey(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return false;
    const d = dateFromKey(value);
    return !Number.isNaN(d.getTime()) && toDateKey(d) === value;
  }
  function monthLabel(mk, opts = {}) {
    return new Intl.DateTimeFormat('en-US', { month: opts.short ? 'short' : 'long', year: 'numeric' }).format(monthDate(mk));
  }
  function monthName(mk, opts = {}) {
    return new Intl.DateTimeFormat('en-US', { month: opts.short ? 'short' : 'long' }).format(monthDate(mk));
  }
  function lastSixMonths(mk) {
    return Array.from({ length: 6 }, (_, i) => shiftMonth(mk, i - 5));
  }
  function dayLabel(dateKey) {
    const today = todayKey();
    if (dateKey === today) return 'Today';
    const y = dateFromKey(today);
    y.setDate(y.getDate() - 1);
    if (dateKey === toDateKey(y)) return 'Yesterday';
    const d = dateFromKey(dateKey);
    const sameYear = d.getFullYear() === new Date().getFullYear();
    return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) }).format(d);
  }
  function shortDateLabel(dateKey) {
    if (dateKey === todayKey()) return 'Today';
    const y = dateFromKey(todayKey());
    y.setDate(y.getDate() - 1);
    if (dateKey === toDateKey(y)) return 'Yesterday';
    const d = dateFromKey(dateKey);
    const sameYear = d.getFullYear() === new Date().getFullYear();
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) }).format(d);
  }
  function todayLongLabel() {
    return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  }
  function greetingWord() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }
  function firstName(name) {
    return String(name || '').trim().split(/\s+/)[0] || 'there';
  }
  function initialsOf(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'CB';
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }

  /* ---------- Money formatting ---------- */
  const digitsCache = new Map();
  const symbolCache = new Map();
  function currencyDigits(code = state.currency) {
    if (!digitsCache.has(code)) {
      let digits = 2;
      try { digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits; } catch (_) { /* keep default */ }
      digitsCache.set(code, digits);
    }
    return digitsCache.get(code);
  }
  function currencySymbol(code = state.currency) {
    if (!symbolCache.has(code)) {
      let symbol = code;
      try {
        const part = new Intl.NumberFormat('en-US', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency');
        if (part && part.value) symbol = part.value;
      } catch (_) { /* keep code */ }
      symbolCache.set(code, symbol);
    }
    return symbolCache.get(code);
  }
  function formatMoney(amount, opts = {}) {
    const value = Number(amount) || 0;
    const { sign = false, compact = false, whole = false } = opts;
    const digits = currencyDigits(state.currency);
    let text;
    try {
      if (compact) {
        text = new Intl.NumberFormat('en-US', {
          style: 'currency', currency: state.currency, currencyDisplay: 'narrowSymbol', notation: 'compact',
          maximumFractionDigits: Math.abs(value) >= 1000 ? 1 : (digits ? 1 : 0)
        }).format(Math.abs(value));
      } else {
        const d = opts.decimals != null ? opts.decimals : (whole ? 0 : digits);
        text = new Intl.NumberFormat('en-US', {
          style: 'currency', currency: state.currency, currencyDisplay: 'narrowSymbol',
          minimumFractionDigits: d, maximumFractionDigits: d
        }).format(Math.abs(value));
      }
    } catch (_) {
      text = `${state.currency} ${Math.abs(value).toFixed(compact ? 0 : digits)}`;
    }
    if (value < 0) return '-' + text;
    if (sign && value > 0) return '+' + text;
    return text;
  }
  function formatAxis(value) {
    const v = Number(value) || 0;
    if (v === 0) return formatMoney(0, { whole: true });
    if (Math.abs(v) >= 1000) return formatMoney(v, { compact: true });
    return formatMoney(v, { decimals: Math.abs(v) < 10 ? 1 : 0 });
  }
  function statChangeHtml(delta, opts = {}) {
    const { upIsGood = true, prevShort = 'last month', noData = 'No prior-month data to compare', formatValue = (v) => `${Math.round(v * 10) / 10}%` } = opts;
    if (delta === null || !Number.isFinite(delta)) return `<span class="stat-change">${icon('info')}<span>${esc(noData)}</span></span>`;
    if (Math.abs(delta) < 0.005) return `<span class="stat-change">${icon('info')}<span>No change vs ${esc(prevShort)}</span></span>`;
    const up = delta > 0;
    const good = up === upIsGood;
    return `<span class="stat-change ${good ? 'good' : 'bad'}">${icon(up ? 'arrowUp' : 'arrowDown')}<span><strong>${up ? '+' : '-'}${esc(formatValue(Math.abs(delta)))}</strong> vs ${esc(prevShort)}</span></span>`;
  }

  function ringSvg(pct, color = 'var(--primary)') {
    const p = clamp(Number(pct) || 0, 0, 100);
    return `<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false"><circle class="ring-track" cx="60" cy="60" r="50" pathLength="100"/><circle class="ring-value" cx="60" cy="60" r="50" pathLength="100" style="--pct:${p.toFixed(2)};--ring-color:${color}"/></svg>`;
  }
  function pctDisplay(pct) {
    const n = Math.max(0, Math.round(Number(pct) || 0));
    return n > 999 ? '999+' : String(n);
  }
  function sparklineSvg(values) {
    const w = 192, h = 66, padX = 5, padTop = 9, padBottom = 9;
    const nums = values.length ? values.map(Number) : [0, 0];
    const min = Math.min(...nums), max = Math.max(...nums), span = max - min;
    const n = nums.length;
    const pts = nums.map((v, i) => {
      const x = padX + (n === 1 ? 0 : (i / (n - 1)) * (w - padX * 2));
      const y = span === 0 ? h / 2 : padTop + (1 - (v - min) / span) * (h - padTop - padBottom);
      return [x, y];
    });
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const area = `${line} L ${pts[pts.length - 1][0].toFixed(1)} ${h} L ${pts[0][0].toFixed(1)} ${h} Z`;
    const last = pts[pts.length - 1];
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><linearGradient id="heroSparkFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe4c5" stop-opacity="0.34"/><stop offset="1" stop-color="#9fe4c5" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#heroSparkFill)"/><path d="${line}" fill="none" stroke="#a9e7cb" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.4" fill="#f2c76e" stroke="#0f3a30" stroke-width="2"/></svg>`;
  }

  /* ---------- Live state ---------- */
  let state = loadState();
  const ui = {
    route: getRouteFromHash(),
    month: currentMonthKey(),
    txFilter: 'all',
    txSearch: '',
    modalOpen: false,
    confirmCallback: null
  };
  let modalReturnFocus = null;
  let deferredInstallPrompt = null;
  let toastCounter = 0;

  const els = {
    app: document.getElementById('app'),
    sidebar: document.getElementById('sidebar'),
    topbar: document.getElementById('topbar'),
    main: document.getElementById('main-content'),
    bottomNav: document.getElementById('bottom-nav'),
    modalRoot: document.getElementById('modal-root'),
    toastRoot: document.getElementById('toast-root')
  };
  const themeMedia = window.matchMedia('(prefers-color-scheme: dark)');

  function getRouteFromHash() {
    const raw = location.hash.replace(/^#\/?/, '').split('?')[0];
    return ROUTES.includes(raw) ? raw : 'overview';
  }
  function resolvedTheme() {
    const pref = (state.settings && state.settings.theme) || 'light';
    return pref === 'system' ? (themeMedia.matches ? 'dark' : 'light') : pref;
  }
  function applyTheme() {
    const theme = resolvedTheme();
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0d1512' : '#f4f1e9');
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (_) { showToast('CashBook could not save to this browser. Export a backup to keep your data safe.', 'error'); }
  }
  function defaultTxDate() {
    if (MONTH_ROUTES.has(ui.route) && ui.month !== currentMonthKey()) return `${ui.month}-01`;
    return todayKey();
  }

  /* ---------- Demo data & persistence ---------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createDemoState() {
    const now = new Date();
    const nowMonth = monthKeyOf(now);
    const nowDay = now.getDate();
    const transactions = [];
    let seq = 0;
    let prevMonthCredit = 420;

    for (let offset = -5; offset <= 0; offset += 1) {
      const base = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const y = base.getFullYear();
      const m = base.getMonth();
      const mk = `${y}-${pad2(m + 1)}`;
      const dim = new Date(y, m + 1, 0).getDate();
      const maxDay = offset === 0 ? nowDay : dim;
      const rng = mulberry32((y * 12 + m + 11) * 7919);
      const rand = (min, max) => roundMoney(min + rng() * (max - min));
      const pick = (list) => list[Math.floor(rng() * list.length) % list.length];
      const maybe = (p) => rng() < p;
      const statement = prevMonthCredit;
      let monthCredit = 0;
      let localSeq = 0;

      const add = (day, type, amount, accountId, categoryId, note, toAccountId = null, skipToday = false) => {
        if (day > dim) return;
        if (day > maxDay || (skipToday && offset === 0)) return;
        const created = new Date(y, m, day, 8 + Math.floor(localSeq / 8), (localSeq * 7) % 60, localSeq % 60).toISOString();
        localSeq += 1;
        transactions.push({
          id: `demo-${mk}-${String(seq).padStart(3, '0')}`,
          type, amount: roundMoney(amount), accountId,
          toAccountId: type === 'transfer' ? toAccountId : null,
          categoryId: type === 'transfer' ? null : categoryId,
          date: `${y}-${pad2(m + 1)}-${pad2(day)}`,
          note: note || '', createdAt: created
        });
        seq += 1;
        if (type === 'expense' && accountId === 'acc-credit') monthCredit = roundMoney(monthCredit + amount);
      };

      // Income
      add(1, 'income', 4800, 'acc-checking', 'salary', 'Monthly salary');
      if (maybe(0.82)) add(10, 'income', rand(360, 640), 'acc-checking', 'freelance', pick(['Brand design project', 'Consulting retainer', 'Freelance development', 'UX audit']));
      add(27, 'income', rand(31, 43), 'acc-savings', 'interest', 'Savings interest');

      // Housing, bills & subscriptions
      add(2, 'expense', 1650, 'acc-checking', 'rent', 'Apartment rent');
      add(4, 'expense', 24.99, 'acc-checking', 'subscriptions', 'Streaming bundle');
      add(6, 'expense', 59.99, 'acc-checking', 'bills', 'Fiber internet');
      add(7, 'expense', 11.99, 'acc-credit', 'subscriptions', 'Music subscription');
      add(9, 'expense', rand(78, 128), 'acc-checking', 'bills', 'Electric bill');
      add(12, 'expense', 45, 'acc-checking', 'bills', 'Mobile plan');
      add(15, 'expense', 20, 'acc-checking', 'subscriptions', 'Cloud storage');

      // Groceries
      ['Whole Foods Market', "Trader Joe's", 'FreshMart', 'Corner Grocer', 'Local Market', 'Green Basket'].forEach((store, i) => {
        add([3, 8, 13, 18, 23, 27][i], 'expense', rand(38, 86), i === 3 ? 'acc-credit' : 'acc-checking', 'groceries', store);
      });

      // Dining out
      add(5, 'expense', rand(8, 13), 'acc-cash', 'dining', 'Coffee & pastry');
      add(10, 'expense', rand(17, 27), 'acc-checking', 'dining', 'Lunch out');
      add(15, 'expense', rand(44, 70), 'acc-credit', 'dining', pick(['Dinner with friends', 'Italian dinner', 'Sushi night', 'Thai dinner']));
      add(20, 'expense', rand(23, 36), 'acc-credit', 'dining', 'Takeout night');
      if (maybe(0.78)) add(25, 'expense', rand(28, 44), 'acc-checking', 'dining', 'Brunch with friends');

      // Transport
      add(4, 'expense', rand(44, 58), 'acc-checking', 'transport', 'Fuel up');
      add(11, 'expense', 32, 'acc-credit', 'transport', 'Metro pass');
      add(17, 'expense', rand(40, 54), 'acc-checking', 'transport', 'Fuel up');
      add(22, 'expense', rand(16, 28), 'acc-credit', 'transport', 'Rideshare');
      if (maybe(0.6)) add(26, 'expense', rand(8, 14), 'acc-checking', 'transport', 'Parking');

      // Shopping
      add(13, 'expense', rand(56, 106), 'acc-credit', 'shopping', pick(['New sneakers', 'Weekend outfit', 'Kitchen essentials', 'Running gear']));
      add(21, 'expense', rand(28, 62), 'acc-credit', 'shopping', pick(['Home decor', 'Bookstore haul', 'Gift for a friend', 'Desk organizer']));
      if (maybe(0.35)) add(24, 'expense', rand(20, 44), 'acc-checking', 'shopping', 'Household finds');

      // Health
      add(8, 'expense', rand(16, 30), 'acc-checking', 'health', 'Pharmacy');
      add(16, 'expense', 45, 'acc-credit', 'health', 'Gym membership');
      if (maybe(0.3)) add(19, 'expense', rand(64, 86), 'acc-checking', 'health', 'Dental checkup');

      // Entertainment
      add(14, 'expense', rand(25, 36), 'acc-credit', 'entertainment', 'Movie night');
      add(22, 'expense', rand(24, 44), 'acc-checking', 'entertainment', pick(['Bowling night', 'Museum tickets', 'Board game cafe', 'Mini golf']));
      if (maybe(0.25)) add(23, 'expense', rand(52, 74), 'acc-credit', 'entertainment', 'Concert tickets');

      // Occasional travel & learning
      if (offset === -4) add(12, 'expense', 318, 'acc-credit', 'travel', 'Flight to Denver');
      if (offset === -3) add(9, 'expense', 49, 'acc-checking', 'education', 'Online course');
      if (offset === -2) add(16, 'expense', 74, 'acc-credit', 'travel', 'Train tickets');
      if (offset === -1) {
        add(8, 'expense', 286, 'acc-credit', 'travel', 'Weekend cottage');
        add(19, 'expense', 32, 'acc-credit', 'education', 'Design book');
      }

      // Transfers
      add(5, 'transfer', 650, 'acc-checking', null, 'Monthly savings', 'acc-savings');
      if (statement > 0) add(20, 'transfer', statement, 'acc-checking', null, 'Credit card payment', 'acc-credit');
      prevMonthCredit = monthCredit;
    }

    return {
      version: 1,
      profile: { name: 'Alex Morgan' },
      currency: 'USD',
      settings: { theme: 'light' },
      accounts: [
        { id: 'acc-checking', name: 'Everyday Checking', type: 'checking', initialBalance: 2800, last4: '4821' },
        { id: 'acc-savings', name: 'High-Yield Savings', type: 'savings', initialBalance: 9200, last4: '9034' },
        { id: 'acc-cash', name: 'Cash Wallet', type: 'cash', initialBalance: 420, last4: '' },
        { id: 'acc-credit', name: 'Travel Rewards Card', type: 'credit', initialBalance: -520, last4: '1177' }
      ],
      categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
      budgets: SEED_BUDGETS.map(([categoryId, limit]) => ({ id: `budget-${categoryId}`, categoryId, limit })),
      transactions
    };
  }
  function createEmptyState(profile = { name: 'Alex Morgan' }, currency = 'USD', theme = 'light') {
    return {
      version: 1,
      profile: { name: (profile && profile.name) || 'Alex Morgan' },
      currency: CURRENCY_CODES.has(currency) ? currency : 'USD',
      settings: { theme: THEMES.includes(theme) ? theme : 'light' },
      accounts: [{ id: uid('acc'), name: 'Everyday Account', type: 'checking', initialBalance: 0, last4: '' }],
      categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
      budgets: [],
      transactions: []
    };
  }



  function cleanCustom(values, labels) {
    const out = {};
    labels.forEach((f) => {
      const v = values ? values[f.id] : undefined;
      if (f.kind !== 'field' || v === undefined || v === '') return;
      const ok = f.fieldType === 'number' ? Number.isFinite(v) : f.fieldType === 'boolean' ? v === true
        : f.fieldType === 'select' ? f.options.includes(v) : typeof v === 'string';
      if (ok) out[f.id] = v;
    });
    return out;
  }

  function cleanName(value, fallback) { return String(value || '').trim().replace(/\s+/g, ' ').slice(0, 30) || fallback; }

  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const isV2 = raw.schema === 2;
    const owner = (v) => (isV2 ? pick(v, USER_IDS, null) : null); // pre-v2 data is unowned demo data
    if (!raw || typeof raw !== 'object') return null;
    if (!Array.isArray(raw.accounts) || !Array.isArray(raw.transactions) || !Array.isArray(raw.categories)) return null;

    const categories = [];
    raw.categories.forEach((c) => {
      if (!c || typeof c !== 'object') return;
      const kind = c.kind === 'income' ? 'income' : 'expense';
      const id = String(c.id || '').trim();
      const name = String(c.name || '').trim();
      if (!id || !name || categories.some((x) => x.id === id)) return;
      const color = /^#[0-9a-fA-F]{6}$/.test(String(c.color || '')) ? c.color : '#74827C';
      categories.push({ id, name: name.slice(0, 40), kind, icon: ICON_PATHS[c.icon] ? c.icon : (kind === 'income' ? 'coins' : 'tag'), color,
        parentId: c.parentId ? String(c.parentId) : null,
        scope: pick(c.scope, SCOPES, 'shared'), ownerId: owner(c.ownerId) });
    });
    if (!isV2) DEFAULT_CATEGORIES.forEach((dc) => {
      if (!categories.some((c) => c.id === dc.id)) categories.push({ ...dc });
    });
    categories.forEach((c) => {
      const p = categories.find((x) => x.id === c.parentId);
      if (!p || p === c || p.parentId || p.kind !== c.kind) c.parentId = null;
    });

    const labels = [];
    (Array.isArray(raw.labels) ? raw.labels : []).forEach((l) => {
      if (!l || !LABEL_KINDS[l.kind] || l.kind === 'category') return;
      const id = String(l.id || '').trim();
      const name = String(l.name || '').trim().slice(0, 40);
      if (!id || !name || labels.some((x) => x.id === id)) return;
      const label = { id, kind: l.kind, name, scope: pick(l.scope, SCOPES, 'personal'), ownerId: owner(l.ownerId) };
      if (l.kind === 'field') {
        label.fieldType = pick(l.fieldType, FIELD_TYPES, 'text');
        label.options = Array.isArray(l.options) ? l.options.map(String) : [];
      }
      labels.push(label);
    });

    const accounts = [];
    raw.accounts.forEach((a) => {
      if (!a || typeof a !== 'object') return;
      const id = String(a.id || '').trim();
      const name = String(a.name || '').trim();
      if (!id || !name || accounts.some((x) => x.id === id)) return;
      const type = ACCOUNT_TYPES[a.type] ? a.type : 'checking';
      const initialBalance = roundMoney(Number.isFinite(Number(a.initialBalance)) ? Number(a.initialBalance) : 0);
      const last4 = /^\d{4}$/.test(String(a.last4 || '')) ? String(a.last4) : '';
      accounts.push({ id, name: name.slice(0, 40), type, initialBalance, last4 });
    });
    if (!accounts.length) accounts.push({ id: uid('acc'), name: 'Everyday Account', type: 'checking', initialBalance: 0, last4: '' });
    const accIds = new Set(accounts.map((a) => a.id));

    const labelIds = (kind) => new Set(labels.filter((l) => l.kind === kind).map((l) => l.id));
    const tags = labelIds('tag'), modes = labelIds('mode'), parties = labelIds('party');

    const userNames = {};
    USER_IDS.forEach((u) => { userNames[u] = cleanName(raw.userNames && raw.userNames[u], USER_NAMES[u]); });
    const savedBooks = (Array.isArray(raw.books) ? raw.books : []).filter(Boolean);
    const books = BOOK_IDS.map((id) => ({ id, name: cleanName((savedBooks.find((b) => b.id === id) || {}).name, BOOK_NAMES[id]), ownerId: id === 'common' ? null : id }));
    savedBooks.forEach((b) => {
      if (String(b.id).startsWith('book') && !books.some((x) => x.id === b.id)) books.push({ id: b.id, name: cleanName(b.name, 'Cashbook'), ownerId: pick(b.ownerId, USER_IDS, null) });
    });
    const bookIds = books.map((b) => b.id);

    const seenTx = new Set();
    const transactions = [];
    raw.transactions.forEach((t) => {
      if (!t || typeof t !== 'object') return;
      const type = ['expense', 'income', 'transfer'].includes(t.type) ? t.type : null;
      const amount = roundMoney(Number(t.amount));
      const date = String(t.date || '');
      const accountId = String(t.accountId || '');
      if (!type || !Number.isFinite(amount) || amount <= 0 || !isDateKey(date) || !accIds.has(accountId)) return;
      let id = String(t.id || '').trim() || uid('tx');
      if (seenTx.has(id)) id = uid('tx');
      let toAccountId = null, categoryId = null;
      if (type === 'transfer') {
        toAccountId = String(t.toAccountId || '');
        if (!accIds.has(toAccountId) || (toAccountId === accountId && !(bookIds.includes(t.toBookId) && t.toBookId !== t.bookId))) return;
      } else {
        categoryId = String(t.categoryId || '');
        if (!categories.some((c) => c.id === categoryId && c.kind === type)) categoryId = null;
      }
      seenTx.add(id);
      const created = t.createdAt && !Number.isNaN(Date.parse(t.createdAt)) ? new Date(t.createdAt).toISOString() : `${date}T12:00:00.000Z`;
      transactions.push({ id, type, amount, accountId, toAccountId, categoryId, date, note: String(t.note || '').trim().slice(0, 80), createdAt: created,
        bookId: isV2 ? pick(t.bookId, bookIds, null) : null, createdBy: owner(t.createdBy),
        status: pick(t.status, TX_STATUSES, 'active'),
        toBookId: type === 'transfer' ? pick(t.toBookId, bookIds, null) : null, review: t.review || null, request: t.request || null,
        tagIds: Array.isArray(t.tagIds) ? t.tagIds.filter((x) => tags.has(x)) : [],
        paymentModeId: modes.has(t.paymentModeId) ? t.paymentModeId : null,
        partyId: parties.has(t.partyId) ? t.partyId : null,
        custom: cleanCustom(t.custom, labels) });
    });

    const budgets = [];
    if (Array.isArray(raw.budgets)) {
      raw.budgets.forEach((b) => {
        if (!b || typeof b !== 'object') return;
        const category = categories.find((c) => c.id === b.categoryId && c.kind === 'expense');
        const limit = roundMoney(Number(b.limit));
        if (!category || !Number.isFinite(limit) || limit <= 0 || budgets.some((x) => x.categoryId === category.id)) return;
        let id = String(b.id || '').trim() || uid('budget');
        if (budgets.some((x) => x.id === id)) id = uid('budget');
        budgets.push({ id, categoryId: category.id, limit });
      });
    }

    const currency = CURRENCY_CODES.has(raw.currency) ? raw.currency : 'USD';
    const theme = raw.settings && THEMES.includes(raw.settings.theme) ? raw.settings.theme : 'light';
    const name = String((raw.profile && raw.profile.name) || '').trim().slice(0, 40) || 'Alex Morgan';
    const activeUser = pick(raw.activeUser, USER_IDS, 'u1');
    const activeBook = pick(raw.activeBook, [...books.filter((b) => !b.ownerId || b.ownerId === activeUser).map((b) => b.id), 'demo'], null);
    return { version: 1, schema: 2, userNames, books, activeUser, activeBook, profile: { name }, currency, settings: { theme }, accounts, categories, labels, budgets, transactions };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const normalized = normalizeState(JSON.parse(raw));
        if (normalized) return normalized;
      }
    } catch (_) { /* fall through to demo data */ }
    const demo = normalizeState(createDemoState());
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(demo)); } catch (_) { /* storage may be unavailable */ }
    return demo;
  }

  /* ---------- Derived data ---------- */
  const FALLBACK_EXPENSE_CAT = { id: 'uncategorized', name: 'Uncategorized', icon: 'more', color: '#74827C', kind: 'expense' };
  const FALLBACK_INCOME_CAT = { id: 'other-income', name: 'Uncategorized', icon: 'coins', color: '#74827C', kind: 'income' };

  function accountMap() { return Object.fromEntries(state.accounts.map((a) => [a.id, a])); }
  function categoryMap() { return Object.fromEntries(state.categories.map((c) => [c.id, c])); }
  function findAccount(id) { return state.accounts.find((a) => a.id === id) || null; }
  function findCategory(id) { return state.categories.find((c) => c.id === id) || null; }
  function categoryFor(tx) {
    const cat = findCategory(tx.categoryId);
    if (cat) return cat;
    return tx.type === 'income' ? FALLBACK_INCOME_CAT : FALLBACK_EXPENSE_CAT;
  }
  function accountTypeMeta(type) { return ACCOUNT_TYPES[type] || ACCOUNT_TYPES.checking; }

  function accountBalances() {
    const map = {};
    state.accounts.forEach((a) => { map[a.id] = openingOf(a); });
    const book = currentBook();
    visibleTx().forEach((tx) => {
      const amount = Number(tx.amount) || 0;
      if (tx.type === 'transfer') {
        if (fromBook(tx) === book && map[tx.accountId] !== undefined) map[tx.accountId] -= amount;
        if (intoBook(tx) === book && map[tx.toAccountId] !== undefined) map[tx.toAccountId] += amount;
      } else if (tx.type === 'income') {
        if (map[tx.accountId] !== undefined) map[tx.accountId] += amount;
      } else if (tx.type === 'expense') {
        if (map[tx.accountId] !== undefined) map[tx.accountId] -= amount;
      }
    });
    Object.keys(map).forEach((id) => { map[id] = roundMoney(map[id]); });
    return map;
  }
  function accountUseCount(accountId) {
    return state.transactions.reduce((n, tx) => n + ([tx, (tx.request && tx.request.values) || {}].some((v) => v.accountId === accountId || v.toAccountId === accountId) ? 1 : 0), 0);
  }

  function monthTotals(mk) {
    let income = 0, expense = 0, count = 0;
    state.transactions.forEach((tx) => {
      if (!tx.date.startsWith(mk)) return;
      if (tx.type === 'income') { income += tx.amount; count += 1; }
      else if (tx.type === 'expense') { expense += tx.amount; count += 1; }
    });
    return { income: roundMoney(income), expense: roundMoney(expense), net: roundMoney(income - expense), count };
  }
  function monthTransferCount(mk) {
    return visibleTx().reduce((n, tx) => n + (tx.type === 'transfer' && tx.date.startsWith(mk) ? 1 : 0), 0);
  }
  const PERIODS = [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['all', 'All time']];
  const SORTS = [['new', 'Newest first'], ['old', 'Oldest first'], ['high', 'Highest amount'], ['low', 'Lowest amount']];
  function shortDay(d) { return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }
  function periodRange() {
    const period = ui.period || 'month';
    if (period === 'month') return { period, from: `${ui.month}-01`, to: `${ui.month}-31`, label: monthLabel(ui.month) };
    if (period === 'all') return { period, from: '0000', to: '9999', label: 'All time' };
    const day = dateFromKey(ui.anchor || todayKey());
    const y = day.getFullYear();
    if (period === 'year') return { period, from: `${y}-01-01`, to: `${y}-12-31`, label: String(y) };
    if (period === 'day') return { period, from: toDateKey(day), to: toDateKey(day), label: `${shortDay(day)} ${y}` };
    const start = new Date(y, day.getMonth(), day.getDate() - ((day.getDay() + 6) % 7));
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    return { period, from: toDateKey(start), to: toDateKey(end), label: `${shortDay(start)} – ${shortDay(end)} ${end.getFullYear()}` };
  }
  function periodTx() {
    const { from, to } = periodRange();
    return sortTransactions(visibleTx().filter((tx) => tx.date >= from && tx.date <= to));
  }
  function stepPeriod(dir) {
    const d = dateFromKey(ui.anchor || todayKey());
    const period = periodRange().period;
    if (period === 'year') d.setFullYear(d.getFullYear() + dir, 0, 1);
    else d.setDate(d.getDate() + dir * (period === 'week' ? 7 : 1));
    ui.anchor = toDateKey(d);
    renderApp();
  }
  function periodNav() {
    const { period, label } = periodRange();
    if (period === 'month') return monthNav();
    if (period === 'all') return '';
    const btn = (dir, name, chevron) => `<button type="button" class="month-btn" data-action="step-period" data-dir="${dir}" aria-label="${name} ${period}">${icon(chevron)}</button>`;
    return `<div class="month-nav" role="group" aria-label="Choose ${period}">${btn(-1, 'Previous', 'chevronLeft')}<span class="month-label">${esc(label)}</span>${btn(1, 'Next', 'chevronRight')}</div>`;
  }
  // When it was entered: a clock time if entered on its own date, otherwise the day it was added.
  function entryTime(tx) {
    const made = new Date(tx.createdAt);
    if (Number.isNaN(made.getTime())) return '';
    return toDateKey(made) === tx.date ? made.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : `Added ${shortDay(made)}`;
  }
  function dayGroupsHtml(list, wrap) {
    const byDate = new Map();
    list.forEach((tx) => { if (!byDate.has(tx.date)) byDate.set(tx.date, []); byDate.get(tx.date).push(tx); });
    return Array.from(byDate.entries()).map(([date, items]) => {
      const net = roundMoney(sum(items.filter((t) => t.type === 'income').map((t) => t.amount)) - sum(items.filter((t) => t.type === 'expense').map((t) => t.amount)));
      const rows = items.map((tx) => txRow(tx, { showDate: false })).join('');
      return `<section class="tx-group" aria-label="${esc(dayLabel(date))}"><div class="tx-group-head"><span class="tx-date">${esc(dayLabel(date))}</span>
        ${net !== 0 ? `<span class="tx-day-total">Net ${esc(formatMoney(net, { sign: true }))}</span>` : ''}</div>${wrap ? `<div class="card">${rows}</div>` : `<div class="tx-list">${rows}</div>`}</section>`;
    }).join('');
  }

  function sortTransactions(list) {
    return list.slice().sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
  }
  function monthTransactions(mk) {
    return sortTransactions(visibleTx().filter((tx) => tx.date.startsWith(mk)));
  }
  function monthExpenses(mk) {
    return monthTransactions(mk).filter((tx) => tx.type === 'expense');
  }
  function expenseByCategory(mk) {
    const groups = new Map();
    let total = 0;
    visibleTx().forEach((tx) => {
      if (tx.type !== 'expense' || !tx.date.startsWith(mk)) return;
      const cat = categoryFor(tx);
      total += tx.amount;
      const g = groups.get(cat.id) || { category: cat, amount: 0, count: 0 };
      g.amount += tx.amount; g.count += 1;
      groups.set(cat.id, g);
    });
    return Array.from(groups.values())
      .map((g) => ({ ...g, amount: roundMoney(g.amount), pct: total > 0 ? (g.amount / total) * 100 : 0 }))
      .sort((a, b) => b.amount - a.amount);
  }
  function budgetStatuses(mk) {
    const spentByCat = {};
    visibleTx().forEach((tx) => {
      if (tx.type === 'expense' && tx.date.startsWith(mk)) spentByCat[tx.categoryId] = (spentByCat[tx.categoryId] || 0) + tx.amount;
    });
    return state.budgets.filter((b) => { const c = findCategory(b.categoryId); return !c || isVisible(c); }).map((b) => {
      const category = findCategory(b.categoryId) || FALLBACK_EXPENSE_CAT;
      const limit = Number(b.limit) || 0;
      const spent = roundMoney(spentByCat[b.categoryId] || 0);
      const pct = limit > 0 ? (spent / limit) * 100 : 0;
      const remaining = roundMoney(limit - spent);
      const status = pct > 100 ? 'over' : pct >= 85 ? 'warn' : 'ok';
      return { ...b, category, spent, limit, pct, remaining, status };
    });
  }
  function budgetTotals(mk) {
    const statuses = budgetStatuses(mk);
    const limit = roundMoney(sum(statuses.map((b) => b.limit)));
    const spent = roundMoney(sum(statuses.map((b) => b.spent)));
    const remaining = roundMoney(limit - spent);
    return {
      statuses, count: statuses.length, limit, spent, remaining,
      pct: limit > 0 ? (spent / limit) * 100 : 0,
      overCount: statuses.filter((b) => b.status === 'over').length,
      warnCount: statuses.filter((b) => b.status === 'warn').length
    };
  }
  function unbudgetedSpending(mk) {
    const budgeted = new Set(state.budgets.map((b) => b.categoryId));
    return expenseByCategory(mk).filter((g) => !budgeted.has(g.category.id));
  }
  function lastSixMonthsData(mk) {
    return lastSixMonths(mk).map((m) => ({ key: m, ...monthTotals(m) }));
  }
  function totalInitialBalance() {
    return sum(state.accounts.map((a) => openingOf(a)));
  }
  function balanceAtMonthEnd(mk) {
    const cutoff = `${mk}-${pad2(daysInMonth(mk))}`;
    let balance = totalInitialBalance();
    visibleTx().forEach((tx) => {
      if (tx.date > cutoff) return;
      if (tx.type === 'income') balance += tx.amount;
      else if (tx.type === 'expense') balance -= tx.amount;
      else if (tx.toBookId) balance += intoBook(tx) === currentBook() ? tx.amount : -tx.amount;
    });
    return roundMoney(balance);
  }
  function balanceHistory(mk) {
    return lastSixMonths(mk).map((m) => balanceAtMonthEnd(m));
  }
  function niceMax(value) {
    const v = Math.max(Number(value) || 0, 1);
    const exp = Math.floor(Math.log10(v));
    const base = Math.pow(10, exp);
    const f = v / base;
    const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return nf * base;
  }
  function previousMonth(mk) { return shiftMonth(mk, -1); }

  /* ---------- Shell rendering ---------- */
  const NAV_ITEMS = [
    { route: 'overview', label: 'Overview', icon: 'dashboard' },
    { route: 'transactions', label: 'Transactions', icon: 'receipt' },
    { route: 'budgets', label: 'Budgets', icon: 'pie' },
    { route: 'accounts', label: 'Accounts', icon: 'wallet' },
    { route: 'reports', label: 'Reports', icon: 'chart' }
  ];
  const PAGE_TITLES = { review: 'Review', overview: 'Overview', transactions: 'Transactions', budgets: 'Budgets', accounts: 'Accounts', reports: 'Reports', settings: 'Settings' };
  const BOTTOM_ITEMS = [
    { route: 'overview', label: 'Home', icon: 'dashboard' },
    { route: 'transactions', label: 'Activity', icon: 'receipt' }
  ];

  function renderApp() {
    ui.route = getRouteFromHash();
    applyTheme();
    renderShell();
    els.main.innerHTML = renderRoute();
    document.title = `${PAGE_TITLES[ui.route] || 'Overview'} · CashBook`;
  }

  function renderRoute() {
    return routeHtml().replace(/<div class="page[^"]*">/, (open) => open + viewChipHtml());
  }
  function routeHtml() {
    switch (ui.route) {
      case 'review': return renderReviewPage();
      case 'transactions': return renderTransactionsPage();
      case 'budgets': return renderBudgetsPage();
      case 'accounts': return renderAccountsPage();
      case 'reports': return renderReportsPage();
      case 'settings': return renderSettingsPage();
      default: return renderOverview();
    }
  }

  function renderShell() {
    const route = ui.route;
    const activeName = userName(state.activeUser);
    const themeIcon = resolvedTheme() === 'dark' ? 'sun' : 'moon';
    const themeLabel = resolvedTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

    const navLink = (item) => `<a class="nav-item${route === item.route ? ' active' : ''}" href="#/${item.route}"${route === item.route ? ' aria-current="page"' : ''}>${icon(item.icon)}<span>${item.label}</span></a>`;
    els.sidebar.classList.remove('open');
    const waiting = toReview().length;
    els.sidebar.innerHTML = `
      <div class="brand">
        <span class="brand-mark">${LOGO_SVG}</span>
        <div class="brand-text"><span class="brand-name">CashBook</span><span class="brand-tag">Personal ledger</span></div>
      </div>
      ${sideBooksHtml()}
      <p class="side-label">Workspace</p>
      <nav class="side-nav" aria-label="Workspace">${NAV_ITEMS.map(navLink).join('')}${navLink({ route: 'review', label: waiting ? `Review (${waiting})` : 'Review', icon: 'receipt' })}</nav>
      <p class="side-label">Preferences</p>
      <nav class="side-nav" aria-label="Preferences">${navLink({ route: 'settings', label: 'Settings', icon: 'settings' })}</nav>
      <div class="side-bottom">
        <div class="privacy-note">
          <span class="privacy-icon">${icon('shield')}</span>
          <strong>Private by design</strong>
          Your ledger lives in this browser. No account, no cloud, no tracking.
        </div>
        <div class="side-meta"><span>${icon('shield')} Works offline</span><span>v${APP_VERSION}</span></div>
      </div>`;

    els.topbar.innerHTML = `
      <div class="topbar-inner">
        <button type="button" class="icon-btn menu-btn" data-action="open-menu" aria-label="Books and menu${waiting ? `, ${waiting} to review` : ''}">☰${waiting ? `<b>${waiting}</b>` : ''}</button>
        <a class="topbar-brand" href="#/overview" aria-label="CashBook overview">
          <span class="brand-mark sm">${LOGO_SVG}</span>
          <div class="brand-text"><span class="brand-name">CashBook</span><span class="brand-tag">Personal ledger</span></div>
        </a>
        <div class="topbar-status"><span class="status-dot"></span><span>All changes saved on this device</span></div>
        <div class="topbar-actions">
          <a class="icon-btn topbar-report" href="#/reports" aria-label="Open reports" title="Reports">${icon('chart')}</a>
          <button type="button" class="icon-btn" data-action="toggle-theme" aria-label="${themeLabel}" title="${themeLabel}">${icon(themeIcon)}</button>
          <button type="button" class="btn btn-primary btn-add-desktop" data-action="add-tx" data-type="expense">${icon('plus')}<span>Add transaction</span></button>
          <a class="avatar" href="#/settings" aria-label="Open settings for ${esc(activeName)}" title="Settings">${esc(initialsOf(activeName))}</a>
        </div>
      </div>`;

    const bottomLink = (item) => `<a class="bottom-item${route === item.route ? ' active' : ''}" href="#/${item.route}"${route === item.route ? ' aria-current="page"' : ''}>${icon(item.icon)}<span>${item.label}</span></a>`;
    els.bottomNav.innerHTML = `
      ${BOTTOM_ITEMS.map(bottomLink).join('')}
      <button type="button" class="bottom-add" data-action="add-tx" data-type="expense" aria-label="Add transaction" title="Add transaction">${icon('plus')}</button>
      ${bottomLink({ route: 'budgets', label: 'Budgets', icon: 'pie' })}
      ${bottomLink({ route: 'accounts', label: 'Accounts', icon: 'wallet' })}`;
  }

  function pageHead({ eyebrow, eyebrowIcon, title, sub, actions = '' }) {
    return `
      <header class="page-head">
        <div class="page-head-copy">
          <span class="page-eyebrow">${eyebrowIcon ? icon(eyebrowIcon) : ''}<span>${esc(eyebrow)}</span></span>
          <h1 class="page-title">${esc(title)}</h1>
          ${sub ? `<p class="page-sub">${esc(sub)}</p>` : ''}
        </div>
        ${actions ? `<div class="page-head-actions">${actions}</div>` : ''}
      </header>`;
  }

  function monthNav() {
    const mk = ui.month;
    const isCurrent = mk === currentMonthKey();
    return `
      <div class="month-nav" role="group" aria-label="Choose month">
        <button type="button" class="month-btn" data-action="prev-month" aria-label="Previous month" title="Previous month">${icon('chevronLeft')}</button>
        <button type="button" class="month-label${isCurrent ? '' : ' is-offset'}" data-action="current-month" title="${isCurrent ? 'Showing the current month' : 'Back to the current month'}">${isCurrent ? '' : icon('calendar')}<span>${esc(monthLabel(mk))}</span></button>
        <button type="button" class="month-btn" data-action="next-month" aria-label="Next month" title="Next month">${icon('chevronRight')}</button>
      </div>`;
  }

  function emptyState(iconName, title, text, actionHtml = '', compact = false) {
    return `<div class="empty-state${compact ? ' compact' : ''}"><div class="empty-icon">${icon(iconName)}</div><p class="empty-title">${esc(title)}</p><p class="empty-text">${esc(text)}</p>${actionHtml}</div>`;
  }

  function txRow(tx, opts = {}) {
    const { showDate = true } = opts;
    const acc = findAccount(tx.accountId);
    let iconName, color, title, sub, amount, cls;
    if (tx.type === 'transfer') {
      const to = findAccount(tx.toAccountId);
      iconName = 'transfer'; color = 'var(--transfer)'; cls = 'transfer';
      title = (tx.note || '').trim() || 'Transfer';
      sub = `${(acc && acc.name) || 'Account'} → ${(to && to.name) || 'Account'}`;
      if (tx.toBookId) sub += ` · ${bookName(tx.bookId)} → ${bookName(tx.toBookId)}`;
      amount = formatMoney(tx.amount);
    } else {
      const cat = categoryFor(tx);
      iconName = cat.icon; color = cat.color; cls = tx.type;
      title = (tx.note || '').trim() || cat.name;
      sub = `${cat.name} · ${(acc && acc.name) || 'Account'}`;
      amount = `${tx.type === 'income' ? '+' : '-'}${formatMoney(tx.amount)}`;
    }
    if (tx.request && tx.request.state === 'pending') sub += ' · Change pending';
    return `
      <button type="button" class="tx-row" data-action="edit-tx" data-id="${esc(tx.id)}" aria-label="Edit transaction: ${esc(title)}, ${esc(amount)}">
        <span class="tx-icon" style="--cat:${color}">${icon(iconName)}</span>
        <span class="tx-copy"><span class="tx-title">${esc(title)}</span><span class="tx-sub">${esc(sub)}</span></span>
        <span class="tx-right"><span class="tx-amount ${cls}">${esc(amount)}</span><span class="tx-time">${esc([showDate ? shortDateLabel(tx.date) : '', entryTime(tx)].filter(Boolean).join(' · '))}</span></span>
      </button>`;
  }

  /* ---------- Chart cards (shared by Overview & Reports) ---------- */
  function renderCashFlowCard(mk, spanClass = 'span-7') {
    const data = lastSixMonthsData(mk);
    const hasData = data.some((d) => d.income > 0 || d.expense > 0);
    const totalsNow = monthTotals(mk);
    const netCls = totalsNow.net > 0 ? 'income' : totalsNow.net < 0 ? 'expense' : 'neutral';
    const head = `
      <div class="card-head">
        <div>
          <span class="eyebrow">Cash flow</span>
          <h2 class="card-title">Income vs. expenses</h2>
          <p class="card-sub">Six-month trend ending ${esc(monthLabel(mk))}</p>
        </div>
      </div>`;
    if (!hasData) {
      return `<article class="card card-pad chart-card ${spanClass}">${head}${emptyState('chart', 'No cash flow yet', 'Add some income or expenses and your six-month trend will appear here.', `<button type="button" class="btn btn-secondary btn-sm" data-action="add-tx" data-type="expense">${icon('plus')} Add transaction</button>`, true)}</article>`;
    }
    const max = niceMax(Math.max(...data.map((d) => Math.max(d.income, d.expense)), 0));
    const ticks = [1, 0.75, 0.5, 0.25, 0].map((p) => `<span style="--pos:${(p * 100).toFixed(0)}%">${esc(formatAxis(max * p))}</span>`).join('');
    const groups = data.map((d, idx) => {
      const full = monthLabel(d.key);
      const ih = clamp((d.income / max) * 100, 0, 100);
      const eh = clamp((d.expense / max) * 100, 0, 100);
      const label = `${full}: income ${formatMoney(d.income)}, expenses ${formatMoney(d.expense)}`;
      return `
        <div class="chart-group${d.key === mk ? ' is-current' : ''}">
          <div class="chart-bars">
            <div class="chart-bar income" tabindex="0" role="img" aria-label="${esc(full)} income ${esc(formatMoney(d.income))}" style="--h:${ih.toFixed(2)}%;--d:${(idx * 0.05).toFixed(2)}s" data-tip="${esc(full)} income: ${esc(formatMoney(d.income, { sign: true }))}"></div>
            <div class="chart-bar expense" tabindex="0" role="img" aria-label="${esc(full)} expenses ${esc(formatMoney(d.expense))}" style="--h:${eh.toFixed(2)}%;--d:${(idx * 0.05 + 0.03).toFixed(2)}s" data-tip="${esc(full)} expenses: ${esc(formatMoney(d.expense))}"></div>
          </div>
          <div class="chart-x">${esc(monthName(d.key, { short: true }))}</div>
        </div>`;
    }).join('');
    return `
      <article class="card card-pad chart-card ${spanClass}">
        ${head}
        <div class="chart-topline">
          <div class="legend"><span><i class="legend-dot income"></i>Income</span><span><i class="legend-dot expense"></i>Expenses</span></div>
          <span class="badge ${netCls}">${esc(monthName(mk, { short: true }))} net ${esc(formatMoney(totalsNow.net, { sign: true }))}</span>
        </div>
        <div class="bar-chart" role="img" aria-label="${esc(`Income and expenses over the last six months ending ${monthLabel(mk)}`)}">
          <div class="chart-y" aria-hidden="true">${ticks}</div>
          <div class="chart-main" aria-hidden="true">
            <div class="chart-grid"><span></span><span></span><span></span><span></span><span></span></div>
            <div class="chart-groups">${groups}</div>
          </div>
        </div>
      </article>`;
  }

  function renderDonutCard(mk, spanClass = 'span-5', opts = {}) {
    const showLink = opts.showLink !== false;
    const groups = expenseByCategory(mk);
    const total = roundMoney(sum(groups.map((g) => g.amount)));
    const head = `
      <div class="card-head">
        <div>
          <span class="eyebrow">Spending</span>
          <h2 class="card-title">By category</h2>
          <p class="card-sub">${groups.length ? `${plural(groups.length, 'category', 'categories')} in ${esc(monthName(mk))}` : `Expenses in ${esc(monthName(mk))}`}</p>
        </div>
        ${showLink ? `<a class="icon-btn sm plain" href="#/reports" aria-label="Open reports" title="Open reports">${icon('arrowUpRight')}</a>` : ''}
      </div>`;
    if (!groups.length || total <= 0) {
      return `<article class="card card-pad spend-card ${spanClass}">${head}${emptyState('pie', 'No spending yet', `Nothing recorded for ${monthName(mk)} yet. Your category breakdown will show up here.`, `<button type="button" class="btn btn-secondary btn-sm" data-action="add-tx" data-type="expense">${icon('plus')} Add expense</button>`, true)}</article>`;
    }
    const top = groups.slice(0, 5).map((g) => ({ name: g.category.name, amount: g.amount, color: g.category.color, pct: g.pct }));
    if (groups.length > 5) {
      const rest = groups.slice(5);
      const restAmount = roundMoney(sum(rest.map((g) => g.amount)));
      top.push({ name: 'Other', amount: restAmount, color: '#8A9791', pct: total > 0 ? (restAmount / total) * 100 : 0 });
    }
    const gap = top.length > 1 ? 0.9 : 0;
    let offset = 0;
    const arcs = top.map((g) => {
      const arc = Math.max(g.pct - gap, 0.15);
      const dashoffset = -(offset + gap / 2);
      offset += g.pct;
      return `<circle class="donut-seg" cx="80" cy="80" r="58" pathLength="100" stroke="${g.color}" stroke-dasharray="${arc.toFixed(2)} ${(100 - arc).toFixed(2)}" stroke-dashoffset="${dashoffset.toFixed(2)}"/>`;
    }).join('');
    const legend = top.map((g) => `<div class="legend-row"><span class="legend-name"><i style="background:${g.color}"></i>${esc(g.name)}</span><span class="legend-val"><strong>${esc(formatMoney(g.amount, { whole: true }))}</strong><span>${Math.round(g.pct)}%</span></span></div>`).join('');
    return `
      <article class="card card-pad spend-card ${spanClass}">
        ${head}
        <div class="donut-layout">
          <div class="donut-wrap">
            <svg class="donut-svg" viewBox="0 0 160 160" role="img" aria-label="Spending by category for ${esc(monthLabel(mk))}: ${esc(top.map((g) => `${g.name} ${Math.round(g.pct)} percent`).join(', '))}">
              <circle class="donut-track" cx="80" cy="80" r="58" pathLength="100"/>
              <g transform="rotate(-90 80 80)">${arcs}</g>
            </svg>
            <div class="donut-center"><strong>${esc(formatMoney(total, { compact: true }))}</strong><span>spent</span></div>
          </div>
          <div class="donut-legend">${legend}</div>
        </div>
      </article>`;
  }

  /* ---------- Overview page ---------- */
  function renderOverview() {
    const mk = ui.month;
    const totals = monthTotals(mk);
    const balances = accountBalances();
    const total = roundMoney(sum(Object.values(balances)));
    const txs = monthTransactions(mk);
    const isCurrent = mk === currentMonthKey();
    const full = userName(state.activeUser);
    const name = full === USER_NAMES[state.activeUser] ? full : firstName(full);
    const head = `
      <header class="page-head">
        <div class="page-head-copy">
          <span class="page-eyebrow">${icon('calendar')}<span>${esc(todayLongLabel())}</span></span>
          <h1 class="page-title">${esc(greetingWord())}, ${esc(name)}</h1>
          <p class="page-sub">${isCurrent ? 'Here’s how your money is shaping up this month.' : `Here’s your money story for ${esc(monthLabel(mk))}.`}</p>
        </div>
        <div class="page-head-actions">${monthNav()}</div>
      </header>`;
    return `<div class="page">
      ${head}
      <div class="overview-grid">
        ${renderHero(totals, total, mk)}
        ${renderBudgetSnapshot(mk)}
        ${renderCashFlowCard(mk, 'span-7')}
        ${renderDonutCard(mk, 'span-5')}
        ${renderRecentCard(txs, mk)}
        ${renderAccountsMiniCard(total, balances)}
      </div>
    </div>`;
  }

  function renderHero(totals, total, mk) {
    const change = totals.net;
    const up = change >= 0;
    const accountCount = state.accounts.length;
    const spark = sparklineSvg(balanceHistory(mk));
    return `
      <section class="card balance-hero span-7" aria-labelledby="hero-title">
        <span class="hero-ornament hero-ornament-a" aria-hidden="true"></span>
        <span class="hero-ornament hero-ornament-b" aria-hidden="true"></span>
        <div class="hero-top">
          <div>
            <p class="hero-label" id="hero-title">Total balance</p>
            <p class="hero-amount">${esc(formatMoney(total))}</p>
            <p class="hero-meta">
              <span class="hero-change${up ? '' : ' down'}">${icon(up ? 'arrowUpRight' : 'arrowDown')}${esc(formatMoney(change, { sign: true }))}</span>
              <span>this month</span><span class="hero-dot">•</span><span>Across ${plural(accountCount, 'account')}</span>
            </p>
          </div>
          <span class="hero-pill">${icon('shield')} All accounts</span>
        </div>
        <div class="hero-bottom">
          <div class="hero-stats">
            <div class="hero-stat">
              <span class="hero-stat-icon in">${icon('arrowDownLeft')}</span>
              <div><p class="hero-stat-label">Income</p><p class="hero-stat-value">${esc(formatMoney(totals.income))}</p></div>
            </div>
            <span class="hero-divider" aria-hidden="true"></span>
            <div class="hero-stat">
              <span class="hero-stat-icon out">${icon('arrowUpRight')}</span>
              <div><p class="hero-stat-label">Expenses</p><p class="hero-stat-value">${esc(formatMoney(totals.expense))}</p></div>
            </div>
          </div>
          <div class="hero-spark" aria-hidden="true">${spark}</div>
        </div>
      </section>`;
  }

  function renderBudgetSnapshot(mk) {
    const bt = budgetTotals(mk);
    const head = `
      <div class="card-head">
        <div><span class="eyebrow">Monthly budget</span><h2 class="card-title">Spending plan</h2></div>
        <a class="icon-btn sm plain" href="#/budgets" aria-label="Open budgets" title="Open budgets">${icon('arrowUpRight')}</a>
      </div>`;
    if (!bt.count) {
      return `<article class="card card-pad budget-snapshot is-empty span-5">
        ${head}
        ${emptyState('pie', 'No budget yet', 'Set monthly limits for your categories and we’ll track your progress automatically.', `<button type="button" class="btn btn-primary btn-sm" data-action="add-budget">${icon('plus')} Create a budget</button>`, true)}
      </article>`;
    }
    const over = bt.remaining < 0;
    const ringColor = over ? 'var(--expense)' : bt.pct >= 85 ? 'var(--warning)' : 'var(--primary)';
    const top = bt.statuses.slice().sort((a, b) => b.pct - a.pct).slice(0, 3);
    const rows = top.map((b) => {
      const barColor = b.status === 'over' ? 'var(--expense)' : b.status === 'warn' ? 'var(--warning)' : b.category.color;
      return `
        <a class="snap-row" href="#/budgets" aria-label="${esc(b.category.name)} budget: ${esc(formatMoney(b.spent))} of ${esc(formatMoney(b.limit))}">
          <span class="cat-badge sm" style="--cat:${b.category.color}">${icon(b.category.icon)}</span>
          <span class="snap-info">
            <span class="snap-name">${esc(b.category.name)}</span>
            <span class="progress"><i style="--w:${clamp(b.pct, 0, 100).toFixed(1)}%;--bar:${barColor}"></i></span>
          </span>
          <span class="snap-amt"><strong>${esc(formatMoney(b.spent, { whole: true }))}</strong><span>of ${esc(formatMoney(b.limit, { whole: true }))}</span></span>
        </a>`;
    }).join('');
    return `
      <article class="card card-pad budget-snapshot span-5">
        ${head}
        <div class="budget-snap-main">
          <div class="ring-wrap sm">
            ${ringSvg(bt.pct, ringColor)}
            <div class="ring-center"><strong>${pctDisplay(bt.pct)}%</strong><span>used</span></div>
          </div>
          <div class="budget-snap-copy">
            <p class="budget-snap-label">${over ? 'Over budget by' : 'Left to spend'}</p>
            <p class="budget-snap-amount${over ? ' text-expense' : ''}">${esc(formatMoney(Math.abs(bt.remaining)))}</p>
            <p class="budget-snap-sub">of <strong>${esc(formatMoney(bt.limit))}</strong> planned</p>
          </div>
        </div>
        <div class="snap-list">${rows}</div>
        <a class="text-link" href="#/budgets">View all budgets ${icon('arrowRight')}</a>
      </article>`;
  }

  function renderRecentCard(txs, mk) {
    const head = `
      <div class="card-head">
        <div><span class="eyebrow">Activity</span><h2 class="card-title">Recent transactions</h2><p class="card-sub">${txs.length ? `${plural(txs.length, 'transaction')} in ${esc(monthName(mk))}` : `Nothing logged in ${esc(monthName(mk))} yet`}</p></div>
        <a class="icon-btn sm plain" href="#/transactions" data-action="view-all-tx" aria-label="Open all transactions" title="Open all transactions">${icon('arrowUpRight')}</a>
      </div>`;
    if (!txs.length) {
      return `<article class="card card-pad recent-card span-7">${head}${emptyState('receipt', 'No transactions yet', `Add your first expense or income for ${monthName(mk)} and it will show up here.`, `<button type="button" class="btn btn-primary btn-sm" data-action="add-tx" data-type="expense">${icon('plus')} Add transaction</button>`, true)}</article>`;
    }
    const rows = dayGroupsHtml(txs.slice(0, 5), false);
    return `
      <article class="card card-pad recent-card span-7">
        ${head}
        ${rows}
        <a class="text-link" href="#/transactions" data-action="view-all-tx">View all transactions ${icon('arrowRight')}</a>
      </article>`;
  }

  function renderAccountsMiniCard(total, balances) {
    const accounts = state.accounts.slice(0, 4);
    const rows = accounts.map((a) => {
      const meta = accountTypeMeta(a.type);
      const bal = balances[a.id] || 0;
      return `
        <a class="acct-mini-row" href="#/accounts" aria-label="${esc(a.name)}: ${esc(formatMoney(bal))}">
          <span class="acct-mini-icon" style="--accent:${meta.accent}">${icon(meta.icon)}</span>
          <span class="acct-mini-copy"><strong>${esc(a.name)}</strong><span>${esc(meta.label)}${a.last4 ? ` •••• ${esc(a.last4)}` : ''}</span></span>
          <span class="acct-mini-bal"><strong>${esc(formatMoney(bal))}</strong><span>balance</span></span>
        </a>`;
    }).join('');
    const totalRow = state.accounts.length
      ? `<div class="acct-mini-total"><span>${state.accounts.length > 4 ? `Across all ${state.accounts.length} accounts` : `Total across ${plural(state.accounts.length, 'account')}`}</span><strong>${esc(formatMoney(total))}</strong></div>`
      : '';
    return `
      <article class="card card-pad span-5">
        <div class="card-head">
          <div><span class="eyebrow">Balances</span><h2 class="card-title">Your accounts</h2><p class="card-sub">Every wallet, card and savings pot</p></div>
          <a class="icon-btn sm plain" href="#/accounts" aria-label="Manage accounts" title="Manage accounts">${icon('arrowUpRight')}</a>
        </div>
        <div class="acct-mini-list">${rows}</div>
        ${totalRow}
      </article>`;
  }

  /* ---------- Transactions page ---------- */
  const TX_FILTERS = [
    { key: 'all', label: 'All' }, { key: 'expense', label: 'Expense' },
    { key: 'income', label: 'Income' }, { key: 'transfer', label: 'Transfer' }
  ];
  function getFilteredTransactions(all) {
    const query = ui.txSearch.trim().toLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);
    return all.filter((tx) => {
      if (ui.txFilter !== 'all' && tx.type !== ui.txFilter) return false;
      if (!terms.length) return true;
      const cat = tx.type === 'transfer' ? null : categoryFor(tx);
      const from = findAccount(tx.accountId);
      const to = tx.toAccountId ? findAccount(tx.toAccountId) : null;
      const haystack = [tx.note, tx.type, cat && cat.name, cat && cat.id, from && from.name, to && to.name, String(tx.amount), formatMoney(tx.amount), ...labelText(tx)].filter(Boolean).join(' ').toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }

  function renderTransactionsPage() {
    const range = periodRange();
    const all = periodTx();
    const total = (type) => roundMoney(sum(all.filter((t) => t.type === type).map((t) => t.amount)));
    const totals = { income: total('income'), expense: total('expense') };
    totals.net = roundMoney(totals.income - totals.expense);
    const counts = {
      all: all.length,
      expense: all.filter((t) => t.type === 'expense').length,
      income: all.filter((t) => t.type === 'income').length,
      transfer: all.filter((t) => t.type === 'transfer').length
    };
    const netCls = totals.net > 0 ? 'income' : totals.net < 0 ? 'expense' : 'neutral';
    const netIcon = totals.net > 0 ? 'trendingUp' : totals.net < 0 ? 'arrowDown' : 'wallet';
    const netTileCls = totals.net > 0 ? 'income' : totals.net < 0 ? 'expense' : 'neutral';
    const head = pageHead({
      eyebrow: 'Ledger', eyebrowIcon: 'receipt', title: 'Transactions',
      sub: 'Every expense, income and transfer, gathered into one clear timeline.',
      actions: periodNav()
    });
    const tiles = `
      <div class="tx-summary-grid">
        <div class="summary-tile">
          <span class="tile-icon income">${icon('arrowDownLeft')}</span>
          <div class="tile-copy"><span class="tile-label">Money in · ${esc(range.label)}</span><span class="tile-value income">${esc(formatMoney(totals.income))}</span></div>
        </div>
        <div class="summary-tile">
          <span class="tile-icon expense">${icon('arrowUpRight')}</span>
          <div class="tile-copy"><span class="tile-label">Money out · ${esc(range.label)}</span><span class="tile-value expense">${esc(formatMoney(totals.expense))}</span></div>
        </div>
        <div class="summary-tile">
          <span class="tile-icon ${netTileCls}">${icon(netIcon)}</span>
          <div class="tile-copy"><span class="tile-label">Net saved · ${esc(range.label)}</span><span class="tile-value ${netCls}">${esc(formatMoney(totals.net, { sign: true }))}</span></div>
        </div>
      </div>`;
    const chips = TX_FILTERS.map((f) => `<button type="button" class="chip${ui.txFilter === f.key ? ' active' : ''}" data-action="set-tx-filter" data-filter="${f.key}" aria-pressed="${ui.txFilter === f.key}">${f.label}${f.key !== 'all' || true ? `<span class="count">${counts[f.key]}</span>` : ''}</button>`).join('');
    const toolbar = `
      <div class="toolbar">
        <div class="filter-chips" role="group" aria-label="Filter by transaction type">${chips}</div>
        <div class="search-box">
          ${icon('search')}
          <input id="tx-search" type="search" placeholder="Search notes, categories, accounts…" value="${esc(ui.txSearch)}" autocomplete="off" aria-label="Search transactions">
          <button type="button" class="search-clear${ui.txSearch ? '' : ' hidden'}" data-action="clear-tx-search" aria-label="Clear search" title="Clear search">${icon('x')}</button>
        </div>
      </div>`;
    const pickHtml = (id, label, items, value) => `<label class="field"><span class="field-label">${label}</span><span class="select-wrap"><select class="select" id="${id}">${optionsHtml(items.map(([k, name]) => ({ id: k, name })), value)}</select>${icon('chevronDown')}</span></label>`;
    const controls = `<div class="period-bar">${pickHtml('tx-period', 'Period', PERIODS, range.period)}${pickHtml('tx-sort', 'Sort by', SORTS, ui.sort || 'new')}</div>`;
    return `<div class="page">${head}${controls}${tiles}${toolbar}<div id="tx-results">${renderTxResults()}</div></div>`;
  }

  function renderTxResults() {
    const { label } = periodRange();
    const all = periodTx();
    if (!all.length) {
      return `<div class="card">${emptyState('receipt', `No transactions in ${esc(label)}`, 'Your ledger is quiet for this period. Add an expense, log some income, or move money between accounts.', `<button type="button" class="btn btn-primary" data-action="add-tx" data-type="expense">${icon('plus')} Add transaction</button>`)}</div>`;
    }
    const list = getFilteredTransactions(all);
    if (!list.length) {
      return `<div class="card">${emptyState('search', 'No matching transactions', 'Try a different keyword or clear your filters to see everything again.', `<button type="button" class="btn btn-secondary btn-sm" data-action="clear-tx-filters">Clear filters</button>`)}</div>`;
    }
    const sort = ui.sort || 'new';
    let groups;
    if (sort === 'high' || sort === 'low') {
      const ordered = list.slice().sort((x, y) => (sort === 'high' ? y.amount - x.amount : x.amount - y.amount));
      groups = `<div class="card">${ordered.map((tx) => txRow(tx)).join('')}</div>`;
    } else groups = dayGroupsHtml(sort === 'old' ? list.slice().reverse() : list, true);
    const isFiltered = ui.txFilter !== 'all' || ui.txSearch.trim() !== '';
    const meta = `
      <div class="tx-meta">
        <span><strong>${list.length}</strong> ${list.length === 1 ? 'transaction' : 'transactions'}${isFiltered ? '' : ` · ${esc(label)}`}</span>
      </div>`;
    return meta + groups;
  }

  function updateTxResults() {
    const box = document.getElementById('tx-results');
    if (box) box.innerHTML = renderTxResults();
    const clear = document.querySelector('.search-clear');
    if (clear) clear.classList.toggle('hidden', !ui.txSearch);
  }

  /* ---------- Budgets page ---------- */
  function budgetBarColor(status, categoryColor) {
    return status === 'over' ? 'var(--expense)' : status === 'warn' ? 'var(--warning)' : categoryColor;
  }

  function renderBudgetsPage() {
    const mk = ui.month;
    const bt = budgetTotals(mk);
    const head = pageHead({
      eyebrow: 'Plan ahead', eyebrowIcon: 'pie', title: 'Budgets',
      sub: 'Give every category a monthly limit and watch your spending plan unfold.',
      actions: `${monthNav()}<button type="button" class="btn btn-primary" data-action="add-budget">${icon('plus')} New budget</button>`
    });
    if (!bt.count) {
      const empty = `<div class="card budget-empty">${emptyState('pie', `No budgets for ${esc(monthName(mk))} yet`, 'Pick a category, set a monthly limit, and CashBook will keep score for you automatically.', `<button type="button" class="btn btn-primary" data-action="add-budget">${icon('plus')} Create a budget</button>`)}</div>`;
      return `<div class="page">${head}${empty}${renderUnbudgetedSection(mk)}</div>`;
    }
    const over = bt.remaining < 0;
    const ringColor = over ? 'var(--expense)' : bt.pct >= 85 ? 'var(--warning)' : 'var(--primary)';
    const note = budgetOverviewNote(mk, bt);
    const items = bt.statuses.map((b) => {
      const barColor = budgetBarColor(b.status, b.category.color);
      const leftText = b.status === 'over' ? `Over by ${formatMoney(Math.abs(b.remaining))}` : `${formatMoney(b.remaining)} left`;
      return `
        <article class="card budget-item">
          <div class="budget-item-head">
            <span class="cat-badge" style="--cat:${b.category.color}">${icon(b.category.icon)}</span>
            <div class="budget-item-title">
              <h3>${esc(b.category.name)}</h3>
              <p>${esc(formatMoney(b.spent))} of ${esc(formatMoney(b.limit))}</p>
            </div>
            <button type="button" class="icon-btn sm plain" data-action="edit-budget" data-id="${esc(b.id)}" aria-label="Edit ${esc(b.category.name)} budget" title="Edit budget">${icon('pencil')}</button>
          </div>
          <span class="progress"><i style="--w:${clamp(b.pct, 0, 100).toFixed(1)}%;--bar:${barColor}"></i></span>
          <div class="budget-item-foot">
            <span class="budget-left ${b.status === 'over' ? 'over' : b.status === 'warn' ? 'warn' : ''}">${b.status === 'over' ? icon('alert') : ''}${esc(leftText)}</span>
            <span class="budget-pct">${pctDisplay(b.pct)}% used</span>
          </div>
        </article>`;
    }).join('');
    return `<div class="page">
      ${head}
      <article class="card budget-overview">
        <div class="budget-overview-copy">
          <span class="eyebrow">${esc(monthLabel(mk))} plan</span>
          <h2 class="budget-overview-title">${esc(formatMoney(Math.abs(bt.remaining)))}<small>${over ? 'over budget' : 'left to spend'}</small></h2>
          <p class="budget-overview-sub">You’ve spent <strong>${esc(formatMoney(bt.spent))}</strong> of your <strong>${esc(formatMoney(bt.limit))}</strong> monthly budget.</p>
          <span class="progress"><i style="--w:${clamp(bt.pct, 0, 100).toFixed(1)}%;--bar:${ringColor}"></i></span>
          <div class="budget-overview-stats">
            <span>Planned <strong>${esc(formatMoney(bt.limit))}</strong></span>
            <span>Spent <strong>${esc(formatMoney(bt.spent))}</strong></span>
            <span>${over ? 'Over by' : 'Remaining'} <strong>${esc(formatMoney(Math.abs(bt.remaining)))}</strong></span>
          </div>
          <p class="budget-overview-note">${icon('sparkles')}<span>${esc(note)}</span></p>
        </div>
        <div class="ring-wrap xl">
          ${ringSvg(bt.pct, ringColor)}
          <div class="ring-center"><strong>${pctDisplay(bt.pct)}%</strong><span>used</span></div>
        </div>
      </article>
      <div class="budget-grid">${items}</div>
      ${renderUnbudgetedSection(mk)}
    </div>`;
  }

  function budgetOverviewNote(mk, bt) {
    const nowMk = currentMonthKey();
    const name = monthName(mk);
    if (bt.remaining < 0) return `You’re ${formatMoney(Math.abs(bt.remaining))} over plan. Trim a category or adjust a limit to get back on track.`;
    if (bt.pct >= 85) return `Getting close — ${formatMoney(bt.remaining)} left. Keep an eye on the categories nearing their limits.`;
    if (mk === nowMk) {
      const daysLeft = Math.max(1, daysInMonth(mk) - new Date().getDate() + 1);
      const perDay = bt.remaining / daysLeft;
      const timeText = daysLeft === 1 ? 'for today' : `a day for the rest of ${name}`;
      if (bt.spent === 0) return `No spending yet — that leaves about ${formatMoney(perDay)} ${timeText}.`;
      return `That leaves about ${formatMoney(perDay)} ${timeText}.`;
    }
    if (mk > nowMk) return 'A look ahead — nothing has been spent against this plan yet.';
    if (bt.spent === 0) return `Nothing was spent against this plan in ${name}.`;
    return `You finished ${name} with ${formatMoney(bt.remaining)} unspent. Nice work.`;
  }

  function renderUnbudgetedSection(mk) {
    const list = unbudgetedSpending(mk);
    if (!list.length) return '';
    const items = list.map((g) => `
      <div class="unbudgeted-item">
        <span class="cat-badge sm" style="--cat:${g.category.color}">${icon(g.category.icon)}</span>
        <div class="unbudgeted-copy"><strong>${esc(g.category.name)}</strong><span>${esc(formatMoney(g.amount))} spent · ${plural(g.count, 'purchase')}</span></div>
        <button type="button" class="btn btn-secondary btn-sm${findCategory(g.category.id) ? '' : ' hidden'}" data-action="add-budget" data-category="${esc(g.category.id)}" aria-label="Set a budget for ${esc(g.category.name)}">${icon('plus')} Budget</button>
      </div>`).join('');
    return `
      <section class="unbudgeted" aria-labelledby="unbudgeted-title">
        <div class="section-head">
          <div><h2 class="section-title" id="unbudgeted-title">Not in your plan yet</h2><p class="section-sub">Spending in ${esc(monthName(mk))} that isn’t covered by a budget.</p></div>
        </div>
        <div class="unbudgeted-grid">${items}</div>
      </section>`;
  }

  /* ---------- Accounts page ---------- */
  function renderAccountsPage() {
    const balances = accountBalances();
    const values = Object.values(balances);
    const total = roundMoney(sum(values));
    const assets = roundMoney(sum(values.filter((v) => v > 0)));
    const liabilities = roundMoney(sum(values.filter((v) => v < 0).map((v) => Math.abs(v))));
    const head = pageHead({
      eyebrow: 'Balances', eyebrowIcon: 'wallet', title: 'Accounts',
      sub: 'Every wallet, card and savings pot in one place — with a clear view of your net worth.',
      actions: `<button type="button" class="btn btn-secondary" data-action="transfer">${icon('transfer')} Transfer money</button><button type="button" class="btn btn-primary" data-action="add-account">${icon('plus')} Add account</button>`
    });
    const cards = state.accounts.map((a) => {
      const meta = accountTypeMeta(a.type);
      const bal = balances[a.id] || 0;
      const count = accountUseCount(a.id);
      return `
        <article class="account-card${bal < 0 ? ' is-negative' : ''}" style="--grad-a:${meta.gradA};--grad-b:${meta.gradB};--grad-shadow:${meta.shadow}">
          <div class="acc-card-top">
            <span class="acc-type-pill">${icon(meta.icon)}${esc(meta.label)}</span>
            <button type="button" class="acc-edit" data-action="edit-account" data-id="${esc(a.id)}" aria-label="Edit ${esc(a.name)}" title="Edit account">${icon('pencil')}</button>
          </div>
          <h3 class="acc-name">${esc(a.name)}</h3>
          <p class="acc-balance">${esc(formatMoney(bal))}</p>
          <div class="acc-bottom">
            <span class="acc-number">${a.last4 ? `${icon('creditCard')} •••• ${esc(a.last4)}` : `${icon(meta.icon)} ${esc(meta.label)}`}</span>
            <span>${count ? plural(count, 'entry', 'entries') : 'No activity yet'}</span>
          </div>
        </article>`;
    }).join('');
    return `<div class="page">
      ${head}
      <section class="card accounts-summary" aria-label="Net worth summary">
        <div class="accounts-total">
          <span class="eyebrow">Net worth</span>
          <p class="accounts-total-value">${esc(formatMoney(total))}</p>
          <p class="accounts-total-sub">Across ${plural(state.accounts.length, 'account')} · always in step with your transactions</p>
        </div>
        <div class="accounts-balance-split">
          <div class="split-pill">
            <span class="split-icon income">${icon('arrowDownLeft')}</span>
            <div><span>Assets</span><strong>${esc(formatMoney(assets))}</strong></div>
          </div>
          <div class="split-pill">
            <span class="split-icon expense">${icon('arrowUpRight')}</span>
            <div><span>Liabilities</span><strong>${esc(formatMoney(liabilities))}</strong></div>
          </div>
        </div>
      </section>
      <div class="account-grid">${cards}</div>
      <p class="accounts-footnote">${icon('info')}<span>Transfers between your own accounts never change your total balance. Credit cards and loans count as liabilities when their balance is negative.</span></p>
    </div>`;
  }

  /* ---------- Reports page ---------- */
  function renderReportsPage() {
    const mk = ui.month;
    const totals = monthTotals(mk);
    const prevMk = previousMonth(mk);
    const prev = monthTotals(prevMk);
    const prevShort = monthName(prevMk, { short: true });
    const rate = totals.income > 0 ? (totals.net / totals.income) * 100 : null;
    const prevRate = prev.income > 0 ? (prev.net / prev.income) * 100 : null;
    const incomeDelta = prev.income > 0 ? ((totals.income - prev.income) / prev.income) * 100 : null;
    const expenseDelta = prev.expense > 0 ? ((totals.expense - prev.expense) / prev.expense) * 100 : null;
    const prevHasData = prev.income > 0 || prev.expense > 0;
    const netDelta = prevHasData ? totals.net - prev.net : null;
    const rateDelta = rate === null || prevRate === null ? null : rate - prevRate;
    const pctFormat = (v) => `${Math.round(v * 10) / 10}%`;
    const stats = `
      <div class="stat-grid">
        <article class="card stat-card">
          <div class="stat-top"><span class="stat-label">Income</span><span class="stat-icon income">${icon('arrowDownLeft')}</span></div>
          <p class="stat-value income">${esc(formatMoney(totals.income))}</p>
          ${statChangeHtml(incomeDelta, { upIsGood: true, prevShort, formatValue: pctFormat })}
        </article>
        <article class="card stat-card">
          <div class="stat-top"><span class="stat-label">Expenses</span><span class="stat-icon expense">${icon('arrowUpRight')}</span></div>
          <p class="stat-value expense">${esc(formatMoney(totals.expense))}</p>
          ${statChangeHtml(expenseDelta, { upIsGood: false, prevShort, formatValue: pctFormat })}
        </article>
        <article class="card stat-card">
          <div class="stat-top"><span class="stat-label">Net saved</span><span class="stat-icon neutral">${icon('wallet')}</span></div>
          <p class="stat-value${totals.net > 0 ? ' income' : totals.net < 0 ? ' expense' : ''}">${esc(formatMoney(totals.net, { sign: true }))}</p>
          ${statChangeHtml(netDelta, { upIsGood: true, prevShort, formatValue: (v) => formatMoney(v) })}
        </article>
        <article class="card stat-card">
          <div class="stat-top"><span class="stat-label">Savings rate</span><span class="stat-icon warning">${icon('sparkles')}</span></div>
          <p class="stat-value${rate !== null && rate < 0 ? ' expense' : ''}">${rate === null ? '—' : `${rate.toFixed(1)}%`}</p>
          ${statChangeHtml(rateDelta, { upIsGood: true, prevShort, formatValue: (v) => `${v.toFixed(1)} pts`, noData: rate === null ? 'No income recorded this month' : 'No income last month to compare' })}
        </article>
      </div>`;
    const spend = expenseByCategory(mk);
    const topAmount = spend.length ? spend[0].amount : 0;
    const ranks = spend.map((g) => `
      <div class="rank-row">
        <span class="cat-badge sm" style="--cat:${g.category.color}">${icon(g.category.icon)}</span>
        <div class="rank-main">
          <div class="rank-head"><span class="rank-name">${esc(g.category.name)}</span><span class="rank-count">${plural(g.count, 'purchase')}</span></div>
          <span class="progress rank-bar"><i style="--w:${topAmount > 0 ? clamp((g.amount / topAmount) * 100, 0, 100).toFixed(1) : 0}%;--bar:${g.category.color}"></i></span>
        </div>
        <div class="rank-right"><strong>${esc(formatMoney(g.amount))}</strong><span>${Math.round(g.pct)}% of spend</span></div>
      </div>`).join('');
    const rankCard = `
      <article class="card card-pad span-7">
        <div class="card-head">
          <div><span class="eyebrow">Breakdown</span><h2 class="card-title">Where your money went</h2><p class="card-sub">Expense categories in ${esc(monthName(mk))}, ranked by total spent.</p></div>
        </div>
        ${spend.length ? `<div class="rank-list">${ranks}</div>` : emptyState('pie', 'No expenses to rank yet', `Once you log spending in ${monthName(mk)}, this list will show which categories used the most.`, `<button type="button" class="btn btn-secondary btn-sm" data-action="add-tx" data-type="expense">${icon('plus')} Add expense</button>`, true)}
      </article>`;
    const insights = buildInsights(mk, totals, prev, prevMk);
    const insightRows = insights.map((it) => `<div class="insight-item"><span class="insight-icon${it.tone ? ' ' + it.tone : ''}">${icon(it.icon)}</span><p>${it.html}</p></div>`).join('');
    const insightCard = `
      <article class="card card-pad span-5">
        <div class="card-head">
          <div><span class="eyebrow">Smart read</span><h2 class="card-title">What stands out</h2><p class="card-sub">A few quick observations pulled from your numbers.</p></div>
        </div>
        ${insights.length ? `<div class="insight-list">${insightRows}</div>` : emptyState('sparkles', 'Not enough activity yet', `Add a few transactions in ${monthName(mk)} and we’ll surface the patterns worth noticing.`, '', true)}
      </article>`;
    return `<div class="page">
      ${pageHead({ eyebrow: 'Insights', eyebrowIcon: 'chart', title: 'Reports', sub: 'Step back and see the bigger picture — trends, habits and where your money really goes.', actions: monthNav() })}
      ${stats}
      <div class="report-grid">
        ${renderCashFlowCard(mk, 'span-7')}
        ${renderDonutCard(mk, 'span-5', { showLink: false })}
      </div>
      <div class="report-grid">
        ${rankCard}
        ${insightCard}
      </div>
    </div>`;
  }

  function buildInsights(mk, totals, prev, prevMk) {
    const items = [];
    const bt = budgetTotals(mk);
    const exp = monthExpenses(mk);
    if (bt.count) {
      if (bt.overCount > 0) {
        const over = bt.statuses.filter((b) => b.status === 'over').sort((a, b) => a.remaining - b.remaining);
        const first = over[0];
        const extra = over.length > 1 ? `, and ${over.length - 1} more ${over.length - 1 === 1 ? 'budget is' : 'budgets are'} over too` : '';
        items.push({ icon: 'alert', tone: 'bad', html: `<strong>${esc(first.category.name)}</strong> is over budget by <strong>${esc(formatMoney(Math.abs(first.remaining)))}</strong>${esc(extra)}.` });
      } else if (bt.warnCount > 0) {
        items.push({ icon: 'shield', tone: 'warn', html: `<strong>${bt.warnCount} of ${bt.count}</strong> ${bt.warnCount === 1 ? 'budget is' : 'budgets are'} nearing the limit, but all are still on track.` });
      } else {
        items.push({ icon: 'shield', tone: '', html: `All <strong>${bt.count}</strong> budgets are comfortably within their limits.` });
      }
    }
    if (exp.length) {
      const biggest = exp.slice().sort((a, b) => b.amount - a.amount)[0];
      const cat = categoryFor(biggest);
      items.push({ icon: cat.icon, tone: '', html: `Your largest expense was <strong>${esc(formatMoney(biggest.amount))}</strong> — ${esc((biggest.note || '').trim() || cat.name)}.` });
    }
    const cats = expenseByCategory(mk);
    if (cats.length && totals.expense > 0) {
      const top = cats[0];
      items.push({ icon: 'pie', tone: '', html: `<strong>${esc(top.category.name)}</strong> led your spending at <strong>${esc(formatMoney(top.amount))}</strong>, or ${Math.round(top.pct)}% of the month.` });
    }
    if (prev.income > 0 || prev.expense > 0) {
      const diff = roundMoney(totals.expense - prev.expense);
      const prevName = monthName(prevMk);
      if (Math.abs(diff) < 0.5) items.push({ icon: 'chart', tone: '', html: `Spending matched ${esc(prevName)} almost exactly.` });
      else if (diff < 0) items.push({ icon: 'arrowDown', tone: '', html: `You spent <strong>${esc(formatMoney(Math.abs(diff)))} less</strong> than in ${esc(prevName)}.` });
      else items.push({ icon: 'arrowUp', tone: 'warn', html: `You spent <strong>${esc(formatMoney(diff))} more</strong> than in ${esc(prevName)}.` });
    }
    const nowMk = currentMonthKey();
    if (mk <= nowMk) {
      const limitDay = mk === nowMk ? new Date().getDate() : daysInMonth(mk);
      const spendDays = new Set(exp.map((t) => Number(t.date.slice(8, 10))));
      let noSpend = 0;
      for (let d = 1; d <= limitDay; d += 1) if (!spendDays.has(d)) noSpend += 1;
      if (noSpend > 0) {
        items.push({ icon: 'sparkles', tone: '', html: mk === nowMk ? `You’ve had <strong>${plural(noSpend, 'no-spend day')}</strong> so far this month.` : `You had <strong>${plural(noSpend, 'no-spend day')}</strong> in ${esc(monthName(mk))}.` });
      }
    }
    return items.slice(0, 5);
  }

  /* ---------- Books and users (one device, so this separates views but is not security) ---------- */
  function hasUnassigned() { return state.transactions.some((t) => !t.bookId); }
  function findBook(id) { return state.books.find((b) => b.id === id); }
  function isShared(id) { const b = findBook(id); return Boolean(b) && !b.ownerId; }
  function userName(id) { return state.userNames[id] || 'unknown'; }
  function bookTitle(id) { const b = findBook(id); return b ? b.name : BOOK_NAMES.demo; }
  function myBookIds() { return state.books.filter((b) => !b.ownerId || b.ownerId === state.activeUser).map((b) => b.id); }
  function booksForUser() { return [...myBookIds(), ...(hasUnassigned() ? ['demo'] : [])]; }
  function currentBook() {
    const books = booksForUser();
    return books.includes(state.activeBook) ? state.activeBook : (hasUnassigned() ? 'demo' : state.activeUser);
  }
  function fromBook(t) { return t.bookId || 'demo'; }
  function intoBook(t) { return t.toBookId || fromBook(t); }
  function visibleTx() { const book = currentBook(); return state.transactions.filter((t) => t.status === 'active' && (fromBook(t) === book || intoBook(t) === book)); }
  function openingOf(account) { return currentBook() === (hasUnassigned() ? 'demo' : 'common') ? Number(account.initialBalance) || 0 : 0; }
  function isVisible(item) { return item.scope === 'shared' || !item.ownerId || item.ownerId === state.activeUser; }
  function viewChipHtml() {
    const n = toReview().length;
    return `<p class="view-chip">${esc(bookTitle(currentBook()))} · ${esc(userName(state.activeUser))}${n ? ` · <a href="#/review">${n} to review</a>` : ''}</p>`;
  }
  function sideBooksHtml() {
    const books = booksForUser().map((id) => `<button type="button" class="nav-item side-book${id === currentBook() ? ' active' : ''}" data-action="set-book" data-book="${id}" aria-pressed="${id === currentBook()}">${icon('wallet')}<span>${esc(bookTitle(id))}</span></button>`).join('');
    const users = optionsHtml(USER_IDS.map((id) => ({ id, name: userName(id) })), state.activeUser);
    return `<p class="side-label">Person</p><select class="input side-user" id="user-switch" aria-label="Person">${users}</select><p class="side-label">Books</p><nav class="side-nav" aria-label="Books">${books}<button type="button" class="nav-item side-book" data-action="new-book">${icon('plus')}<span>New cashbook</span></button></nav>`;
  }
  // The book an entry form starts on: the entry's own, else the one on screen.
  function formBook(tx) {
    if (tx) return tx.bookId || '';
    return currentBook() === 'demo' ? state.activeUser : currentBook();
  }
  function bookFieldHtml(tx, name = 'bookId', label = 'Book') {
    const ids = [...myBookIds(), ...(label === 'From book' ? [] : [otherUser()])];
    if (tx && !tx.bookId) ids.push('');
    const selected = formBook(tx);
    if (selected && !ids.includes(selected)) ids.push(selected);
    return fieldHtml(label, selectHtml(name, ids.map((id) => ({ id, name: bookName(id) })), selected));
  }
  function moreHtml(values, book, keep) {
    const open = values && (values.paymentModeId || values.partyId || (values.tagIds || []).length || Object.keys(values.custom || {}).length);
    return `<details class="more"${open ? ' open' : ''}><summary>More details: payment, party, tags</summary><div class="form-grid"><div data-labels style="display:contents">${labelInputsHtml(values, book, keep)}</div></div></details>`;
  }
  // Items offered in a form: the Common Book takes shared items only. An entry keeps what it already has.
  function usable(item, book, keep) {
    const kept = keep && (keep.bookId || '') === book && [keep.categoryId, keep.paymentModeId, keep.partyId, ...(keep.tagIds || []), ...Object.keys(keep.custom || {})].includes(item.id);
    return kept || (isVisible(item) && (!isShared(book) || item.scope === 'shared'));
  }

  function inlineHtml(kind, title) {
    const parent = kind === 'category' ? '<select class="input" data-inline-parent aria-label="Parent category"></select>' : '';
    return `<div><button type="button" class="btn btn-ghost btn-sm" data-action="inline-toggle">${icon('plus')} New ${title}</button>
      <div class="hidden" data-inline="${kind}" style="display:grid;gap:8px">
        <input class="input" data-inline-name maxlength="40" placeholder="Name" aria-label="New ${title} name" autocomplete="off">${parent}
        <select class="input" data-inline-scope aria-label="Visibility"><option value="personal">Personal</option><option value="shared">Shared</option></select>
        <button type="button" class="btn btn-secondary btn-sm" data-action="inline-add">Add ${title}</button>
      </div></div>`;
  }
  function toggleInline(button) {
    const box = button.nextElementSibling;
    const form = button.closest('form');
    const book = form.querySelector('[name="bookId"]').value;
    const opening = box.classList.toggle('hidden') === false;
    box.style.display = opening ? 'grid' : 'none';
    if (!opening) return;
    const scope = box.querySelector('[data-inline-scope]');
    scope.value = isShared(book) ? 'shared' : 'personal';
    scope.disabled = isShared(book);
    const parent = box.querySelector('[data-inline-parent]');
    if (parent) parent.innerHTML = optionsHtml([{ id: '', name: 'No parent' }, ...categoriesOfKind(formType(form), book).filter((c) => !c.parentId).map((c) => ({ id: c.id, name: `Under ${c.name}` }))], '');
    box.querySelector('[data-inline-name]').focus();
  }
  function formType(form) { const on = form.querySelector('.type-opt.active'); return on && on.dataset.type === 'income' ? 'income' : 'expense'; }
  function addInline(button) {
    const box = button.closest('[data-inline]');
    const form = box.closest('form');
    const kind = box.dataset.inline;
    const input = box.querySelector('[data-inline-name]');
    const name = input.value.trim().replace(/\s+/g, ' ');
    if (!name) { showToast('Enter a name.', 'error'); input.focus(); return; }
    const item = { id: uid(kind), name, kind, scope: box.querySelector('[data-inline-scope]').value, ownerId: state.activeUser };
    if (kind === 'category') {
      const type = formType(form);
      Object.assign(item, { kind: type, icon: type === 'income' ? 'coins' : 'tag', color: '#2E8B68', parentId: box.querySelector('[data-inline-parent]').value || null });
    }
    const clash = labelsOf(kind).some((l) => l.name.toLowerCase() === name.toLowerCase() && l.kind === item.kind && (l.parentId || null) === (item.parentId || null));
    if (clash) { showToast('That name already exists. Mark it Shared in Settings to use it in the Common Book.', 'error'); return; }
    (kind === 'category' ? state.categories : state.labels).push(item);
    saveState();
    if (kind === 'tag') form.querySelector('[data-tags]').insertAdjacentHTML('beforeend', checkHtml('tagIds', item.id, true, name));
    else {
      const select = form.querySelector(`[name="${{ category: 'categoryId', mode: 'paymentModeId', party: 'partyId' }[kind]}"]`);
      select.add(new Option(kind === 'category' ? categoryPath(item) : name, item.id, true, true));
    }
    input.value = '';
    toggleInline(box.previousElementSibling);
    showToast('Added.');
  }
  // Switching the book in a form changes which categories and labels are on offer.
  function refreshBookFields(form) {
    const id = form.querySelector('[name="id"]');
    const existing = id && state.transactions.find((t) => t.id === id.value);
    const fd = new FormData(form);
    const book = isShared(fd.get('toBookId')) ? fd.get('toBookId') : String(fd.get('bookId') || '');
    const category = form.querySelector('[name="categoryId"]');
    if (category) category.innerHTML = categoryOptionsHtml(formType(form), category.value, book, existing);
    form.querySelector('[data-labels]').innerHTML = labelInputsHtml(readLabelInputs(fd), book, existing);
  }

  /* ---------- Review queue: one record changes status, never copied ---------- */
  const CORE_KEYS = ['type', 'amount', 'accountId', 'toAccountId', 'categoryId', 'date', 'bookId', 'toBookId'];
  function otherUser() { return state.activeUser === 'u1' ? 'u2' : 'u1'; }
  function bookName(id) { const b = findBook(id); return b && b.ownerId && b.ownerId !== state.activeUser ? `${b.name} (${userName(b.ownerId)})` : bookTitle(id); }
  function needsReview(...ids) { return ids.some((id) => id && (findBook(id) || {}).ownerId !== state.activeUser); }
  function toReview() { return state.transactions.filter((t) => (t.status === 'pending' && t.createdBy !== state.activeUser) || (t.request && t.request.state === 'pending' && t.request.by !== state.activeUser)); }
  function sentByMe() { return state.transactions.filter((t) => (t.status !== 'active' && t.createdBy === state.activeUser) || (t.request && t.request.by === state.activeUser)); }

  function reviewCard(t, mine) {
    const req = t.request;
    const acc = (id) => (findAccount(id) || {}).name || 'Account';
    const shown = req && req.values ? req.values : t;
    const rejected = req ? req.state === 'rejected' : t.status === 'rejected';
    const badge = rejected ? ['bad', 'Rejected'] : !req ? ['new', 'New entry'] : req.action === 'delete' ? ['bad', 'Delete request'] : ['edit', 'Edit request'];
    const name = (v) => v.note || (v.type === 'transfer' ? 'Transfer' : categoryFor(v).name);
    const to = shown.type === 'transfer' ? shown.toBookId || shown.bookId : null;
    const route = `<span class="route">${esc(bookName(shown.bookId))}${to ? ` → ${esc(bookName(to))}` : ''}</span>`;
    const meta = [shown.type === 'transfer' ? `${acc(shown.accountId)} → ${acc(shown.toAccountId)}` : `${categoryFor(shown).name}, ${acc(shown.accountId)}`,
      shortDateLabel(shown.date), mine ? '' : `from ${userName(req ? req.by : t.createdBy)}`].filter(Boolean).join(' · ');
    let diff = '';
    if (req && req.values) {
      const rows = [['Amount', (v) => formatMoney(v.amount)], ['Type', (v) => v.type], ['Category', (v) => (v.type === 'transfer' ? '' : categoryFor(v).name)],
        ['Account', (v) => acc(v.accountId)], ['To account', (v) => (v.toAccountId ? acc(v.toAccountId) : '')], ['Date', (v) => v.date], ['Book', (v) => bookName(v.bookId)], ['To book', (v) => (v.toBookId ? bookName(v.toBookId) : '')]];
      diff = `<ul class="diff">${rows.filter(([, get]) => get(t) !== get(req.values)).map(([label, get]) => `<li>${label}: <s>${esc(get(t) || 'none')}</s> → <b>${esc(get(req.values) || 'none')}</b></li>`).join('')}</ul>`;
    }
    const btn = (action, label, cls) => `<button type="button" class="btn btn-sm ${cls}" data-action="${action}" data-id="${esc(t.id)}">${label}</button>`;
    const buttons = mine ? btn('drop-tx', rejected ? 'Remove' : 'Withdraw', 'btn-secondary')
      : btn('accept-tx', req && req.action === 'delete' ? 'Approve delete' : 'Accept', 'btn-primary') + (req ? '' : btn('review-edit', 'Edit', 'btn-secondary')) + btn('reject-tx', 'Reject', 'btn-ghost');
    return `<article class="card review-card"><div class="review-top"><span class="status ${badge[0]}">${badge[1]}</span><strong class="review-amount">${shown.type === 'income' ? '+' : shown.type === 'expense' ? '-' : ''}${esc(formatMoney(shown.amount))}</strong></div>
      <h3>${esc(name(shown))}</h3>${route}<p class="card-sub">${esc(meta)}</p>${diff}<div class="review-actions">${buttons}</div></article>`;
  }
  function renderReviewPage() {
    const mine = ui.reviewTab === 'out';
    const lists = { in: toReview(), out: sentByMe() };
    const tab = (key, label) => `<button type="button" class="chip${(key === 'out') === mine ? ' active' : ''}" data-action="review-tab" data-tab="${key}" aria-pressed="${(key === 'out') === mine}">${label} (${lists[key].length})</button>`;
    const list = lists[mine ? 'out' : 'in'];
    const head = pageHead({ eyebrow: 'Shared entries', eyebrowIcon: 'receipt', title: 'Review', sub: 'Approve what your partner sent, and follow what you sent.', actions: '' });
    return `<div class="page"><div class="review-page">${head}<div class="review-tabs">${tab('in', 'Needs your approval')}${tab('out', 'Sent by you')}</div>
      <div class="review-list">${list.map((t) => reviewCard(t, mine)).join('') || `<p class="card review-card card-sub">${mine ? 'Nothing you sent is waiting.' : 'You’re all caught up.'}</p>`}</div></div></div>`;
  }
  function decide(id, action) {
    const t = toReview().find((x) => x.id === id);
    if (!t) return;
    const req = t.request;
    const stamp = { by: state.activeUser, action, at: new Date().toISOString() };
    if (!req) Object.assign(t, { status: action === 'accept' ? 'active' : 'rejected', review: stamp });
    else if (action === 'reject') t.request = { ...req, state: 'rejected' };
    else if (req.action === 'delete') state.transactions = state.transactions.filter((x) => x !== t);
    else {
      const before = {};
      CORE_KEYS.forEach((k) => { before[k] = t[k]; });
      Object.assign(t, req.values, { status: 'active', request: null, review: { ...stamp, before } });
    }
    saveState();
    closeModal(false);
    renderApp();
    showToast(action === 'accept' ? 'Approved.' : 'Rejected.');
  }

  /* ---------- People and cashbooks ---------- */
  function renderBooksCard() {
    const input = (name, label, value) => fieldHtml(label, `<input class="input" name="${esc(name)}" maxlength="30" value="${esc(value)}">`);
    return `<section class="card settings-card"><div class="card-head"><div><h2 class="card-title">People and cashbooks</h2><p class="card-sub">Rename without affecting existing entries.</p></div>
      <button type="button" class="btn btn-secondary btn-sm" data-action="new-book">${icon('plus')} New cashbook</button></div>
      <form id="names-form" class="form-grid" novalidate>${USER_IDS.map((u, i) => input(`user:${u}`, `User ${i + 1} name`, userName(u))).join('')}
      ${myBookIds().map((id) => input(`book:${id}`, isShared(id) ? 'Shared cashbook' : 'Private cashbook', bookTitle(id))).join('')}
      <div><button type="submit" class="btn btn-primary btn-sm">Save names</button></div></form></section>`;
  }
  function openBookModal() {
    openModal(`<div class="modal-backdrop" data-action="close-modal"></div>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">${modalHead('New cashbook')}
        <form id="book-form" class="modal-body" novalidate><div class="form-grid">
          ${fieldHtml('Name', '<input class="input" name="name" maxlength="30" data-autofocus autocomplete="off">')}
          ${fieldHtml('Who can see it', selectHtml('sharing', [{ id: 'private', name: 'Only me' }, { id: 'shared', name: 'Shared with partner' }], 'private'))}
        </div><div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Create</button></div></form></div>`);
  }
  function handleBookSubmit(form) {
    const fd = new FormData(form);
    const name = cleanName(fd.get('name'), '');
    if (!name) { showToast('Enter a name.', 'error'); focusField(form, 'name'); return; }
    if (myBookIds().some((id) => bookTitle(id).toLowerCase() === name.toLowerCase())) { showToast('That name already exists.', 'error'); return; }
    const book = { id: uid('book'), name, ownerId: fd.get('sharing') === 'shared' ? null : state.activeUser };
    state.books.push(book);
    state.activeBook = book.id;
    saveState();
    closeModal(false);
    renderApp();
    showToast('Cashbook created.');
  }
  function handleNamesSubmit(form) {
    const fd = new FormData(form);
    USER_IDS.forEach((u) => { state.userNames[u] = cleanName(fd.get(`user:${u}`), state.userNames[u]); });
    myBookIds().forEach((id) => { const b = findBook(id); b.name = cleanName(fd.get(`book:${id}`), b.name); });
    saveState();
    renderApp();
    showToast('Names saved.');
  }

  /* ---------- Labels: categories, tags, payment modes, parties, custom fields ---------- */
  function labelsOf(kind) { return (kind === 'category' ? state.categories : state.labels.filter((l) => l.kind === kind)).filter(isVisible); }
  function categoryPath(c) {
    const parent = c.parentId && findCategory(c.parentId);
    return parent ? `${parent.name} › ${c.name}` : c.name;
  }
  function optionsHtml(items, selected) {
    return items.map((o) => `<option value="${esc(o.id)}"${o.id === selected ? ' selected' : ''}>${esc(o.name)}</option>`).join('');
  }
  function fieldHtml(label, control) { return `<label class="field"><span class="field-label">${esc(label)}</span>${control}</label>`; }
  function selectHtml(name, items, selected) {
    return `<span class="select-wrap"><select class="select" name="${esc(name)}">${optionsHtml(items, selected)}</select>${icon('chevronDown')}</span>`;
  }
  function checkHtml(name, value, checked, text) {
    return `<label style="display:inline-flex;gap:6px;align-items:center;margin-right:14px"><input type="checkbox" name="${esc(name)}" value="${esc(value)}"${checked ? ' checked' : ''}>${esc(text)}</label>`;
  }

  function labelText(tx) {
    const ids = [...(tx.tagIds || []), tx.paymentModeId, tx.partyId];
    return [...state.labels.filter((l) => ids.includes(l.id)).map((l) => l.name), ...Object.values(tx.custom || {}).filter((v) => typeof v === 'string')];
  }

  function labelInputsHtml(values, book, keep) {
    const none = { id: '', name: 'None' };
    const offered = (kind) => state.labels.filter((l) => l.kind === kind && usable(l, book, keep));
    const v = values || {};
    let html = '';
    [['mode', 'paymentModeId', 'Payment mode', 'payment mode'], ['party', 'partyId', 'Party', 'party']].forEach(([kind, key, title, noun]) => {
      html += `<div class="field">${fieldHtml(title, selectHtml(key, [none, ...offered(kind)], v[key] || ''))}${inlineHtml(kind, noun)}</div>`;
    });
    html += `<div class="field"><span class="field-label">Tags</span><div data-tags>${offered('tag').map((t) => checkHtml('tagIds', t.id, (v.tagIds || []).includes(t.id), t.name)).join('')}</div>${inlineHtml('tag', 'tag')}</div>`;
    offered('field').forEach((f) => {
      const name = `custom:${f.id}`;
      const value = v.custom ? v.custom[f.id] : undefined;
      if (f.fieldType === 'boolean') html += `<div class="field">${checkHtml(name, 'yes', value === true, f.name)}</div>`;
      else if (f.fieldType === 'select') html += fieldHtml(f.name, selectHtml(name, [none, ...f.options.map((o) => ({ id: o, name: o }))], value || ''));
      else html += fieldHtml(f.name, `<input class="input" name="${esc(name)}" type="${f.fieldType === 'number' ? 'number' : 'text'}" step="any" value="${esc(String(value === undefined ? '' : value))}">`);
    });
    return html;
  }

  function readLabelInputs(fd) {
    const custom = {};
    state.labels.filter((l) => l.kind === 'field').forEach((f) => {
      const raw = String(fd.get(`custom:${f.id}`) || '').trim();
      if (raw) custom[f.id] = f.fieldType === 'number' ? Number(raw) : f.fieldType === 'boolean' ? true : raw;
    });
    return { tagIds: fd.getAll('tagIds').map(String), paymentModeId: String(fd.get('paymentModeId') || '') || null,
      partyId: String(fd.get('partyId') || '') || null, custom: cleanCustom(custom, state.labels) };
  }

  function renderLabelsCard() {
    const tab = ui.labelTab || 'category';
    const chips = Object.entries(LABEL_KINDS).map(([k, title]) => `<button type="button" class="chip${k === tab ? ' active' : ''}" data-action="label-tab" data-kind="${k}" aria-pressed="${k === tab}">${title}</button>`).join('');
    const rows = labelsOf(tab).map((l) => {
      const meta = [l.scope === 'shared' ? 'Shared' : 'Personal', l.kind === 'income' ? 'Income' : l.kind === 'expense' ? 'Expense' : '', l.fieldType || ''].filter(Boolean).join(', ');
      return `<div class="data-row"><div class="data-copy" style="flex:1"><strong>${esc(tab === 'category' ? categoryPath(l) : l.name)}</strong><p>${esc(meta)}</p></div>
        <button type="button" class="icon-btn sm plain" data-action="edit-label" data-id="${esc(l.id)}" aria-label="Edit ${esc(l.name)}">${icon('pencil')}</button>
        <button type="button" class="icon-btn sm plain danger" data-action="delete-label" data-id="${esc(l.id)}" aria-label="Delete ${esc(l.name)}">${icon('trash')}</button></div>`;
    }).join('');
    return `<section class="card settings-card" aria-labelledby="labels-title">
      <div class="card-head"><div><h2 class="card-title" id="labels-title">Categories and labels</h2><p class="card-sub">Used to organise your entries.</p></div>
        <button type="button" class="btn btn-secondary btn-sm" data-action="add-label">${icon('plus')} Add</button></div>
      <div class="filter-chips-labels" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">${chips}</div>
      <div class="data-list">${rows || '<p class="card-sub">Nothing here yet. Use Add to create one.</p>'}</div>
    </section>`;
  }

  function openLabelModal(id) {
    const tab = ui.labelTab || 'category';
    const item = id ? labelsOf(tab).find((l) => l.id === id) : null;
    let extra = '';
    if (tab === 'category') {
      const hasChildren = item && state.categories.some((c) => c.parentId === item.id);
      const parents = labelsOf('category').filter((c) => !c.parentId && (!item || (c.id !== item.id && c.kind === item.kind)));
      if (!item) extra += fieldHtml('Type', selectHtml('kind', [{ id: 'expense', name: 'Expense' }, { id: 'income', name: 'Income' }], 'expense'));
      if (!hasChildren) extra += fieldHtml('Parent category', selectHtml('parentId', [{ id: '', name: 'None' }, ...parents.map((c) => ({ id: c.id, name: item ? c.name : `${c.name} (${c.kind})` }))], (item && item.parentId) || ''));
      extra += fieldHtml('Color', `<input class="input" type="color" name="color" value="${esc(item ? item.color : '#2E8B68')}">`);
    } else if (tab === 'field') {
      if (!item) extra += fieldHtml('Field type', selectHtml('fieldType', FIELD_TYPES.map((t) => ({ id: t, name: t })), 'text'));
      if (!item || item.fieldType === 'select') extra += fieldHtml('Choices for select, comma separated', `<input class="input" name="options" value="${esc(item ? item.options.join(', ') : '')}">`);
    }
    openModal(`<div class="modal-backdrop" data-action="close-modal"></div>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        ${modalHead(`${item ? 'Edit' : 'Add'}: ${LABEL_KINDS[tab].toLowerCase()}`)}
        <form id="label-form" class="modal-body" novalidate>
          <input type="hidden" name="id" value="${esc(item ? item.id : '')}">
          <div class="form-grid">
            ${fieldHtml('Name', `<input class="input" name="name" maxlength="40" value="${esc(item ? item.name : '')}" data-autofocus autocomplete="off">`)}
            ${fieldHtml('Visibility', selectHtml('scope', [{ id: 'personal', name: 'Personal' }, { id: 'shared', name: 'Shared' }], item ? item.scope : 'personal'))}
            ${extra}
          </div>
          <div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">${item ? 'Save changes' : 'Add'}</button></div>
        </form>
      </div>`);
  }

  function handleLabelSubmit(form) {
    const fd = new FormData(form);
    const tab = ui.labelTab || 'category';
    const item = labelsOf(tab).find((l) => l.id === String(fd.get('id') || ''));
    const name = String(fd.get('name') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!name) { showToast('Enter a name.', 'error'); focusField(form, 'name'); return; }
    const next = item ? { ...item } : { id: uid(tab), ownerId: state.activeUser };
    Object.assign(next, { name, scope: String(fd.get('scope')) });
    if (tab === 'category') {
      if (!item) Object.assign(next, { kind: String(fd.get('kind')), icon: fd.get('kind') === 'income' ? 'coins' : 'tag' });
      next.color = String(fd.get('color'));
      next.parentId = String(fd.get('parentId') || '') || null;
      const parent = next.parentId && findCategory(next.parentId);
      if (parent && parent.kind !== next.kind) { showToast('The parent must be the same type.', 'error'); return; }
    } else {
      next.kind = tab;
      if (tab === 'field') {
        if (!item) next.fieldType = String(fd.get('fieldType'));
        next.options = [...new Set(String(fd.get('options') || '').split(',').map((o) => o.trim()).filter(Boolean))];
        if (next.fieldType === 'select' && !next.options.length) { showToast('Add at least one choice.', 'error'); focusField(form, 'options'); return; }
      }
    }
    const clash = labelsOf(tab).some((l) => l.id !== next.id && l.name.toLowerCase() === name.toLowerCase() && l.kind === next.kind && (l.parentId || null) === (next.parentId || null));
    if (clash) { showToast('That name already exists.', 'error'); focusField(form, 'name'); return; }
    const list = tab === 'category' ? state.categories : state.labels;
    if (item) Object.assign(item, next); else list.push(next);
    state.transactions.forEach((t) => { if (t.custom) t.custom = cleanCustom(t.custom, state.labels); });
    saveState();
    closeModal(false);
    renderApp();
    showToast(item ? 'Changes saved.' : 'Added.');
  }

  function removeLabel(kind, id) {
    if (kind === 'category') {
      state.categories = state.categories.filter((c) => c.id !== id);
      state.categories.forEach((c) => { if (c.parentId === id) c.parentId = null; });
      state.budgets = state.budgets.filter((b) => b.categoryId !== id);
      state.transactions.forEach((t) => { if (t.categoryId === id) t.categoryId = null; });
      return;
    }
    state.labels = state.labels.filter((l) => l.id !== id);
    state.transactions.forEach((t) => {
      if (t.tagIds) t.tagIds = t.tagIds.filter((x) => x !== id);
      if (t.paymentModeId === id) t.paymentModeId = null;
      if (t.partyId === id) t.partyId = null;
      if (t.custom) delete t.custom[id];
    });
  }

  function deleteLabel(id) {
    const tab = ui.labelTab || 'category';
    const item = labelsOf(tab).find((l) => l.id === id);
    if (!item) return;
    const used = state.transactions.filter((t) => t.categoryId === id || t.paymentModeId === id || t.partyId === id || (t.tagIds || []).includes(id) || (t.custom && id in t.custom)).length;
    openConfirm({
      title: `Delete “${item.name}”?`,
      message: `${plural(used, 'entry', 'entries')} will be kept, with this removed from them.${tab === 'category' ? ' Its budget is deleted and subcategories become top-level.' : ''}`,
      confirmLabel: 'Delete',
      onConfirm: () => { removeLabel(tab, id); saveState(); closeModal(false); renderApp(); showToast('Deleted.'); }
    });
  }

  /* ---------- Settings page ---------- */
  function renderSettingsPage() {
    const name = userName(state.activeUser);
    const currency = state.currency || 'USD';
    const theme = (state.settings && state.settings.theme) || 'light';
    const themeOption = (value, label, icn) => `<label class="theme-option"><input type="radio" name="theme" value="${value}"${theme === value ? ' checked' : ''}><span class="theme-card">${icon(icn)}<span>${label}</span></span></label>`;
    const currencyOptions = CURRENCIES.map((c) => `<option value="${c.code}"${c.code === currency ? ' selected' : ''}>${c.code} — ${esc(c.name)}</option>`).join('');
    const sorted = sortTransactions(visibleTx());
    const newest = sorted[0];
    const oldest = sorted[sorted.length - 1];
    const range = newest ? `${shortDateLabel(oldest.date)} – ${shortDateLabel(newest.date)}` : 'No transactions yet';
    const head = pageHead({
      eyebrow: 'Preferences', eyebrowIcon: 'settings', title: 'Settings',
      sub: 'Make CashBook feel like yours. Everything is stored locally on this device.'
    });
    const profileForm = `
      <form class="card settings-card" id="settings-form" autocomplete="off">
        <div class="card-head">
          <div><span class="eyebrow">Personal</span><h2 class="card-title">Profile & preferences</h2><p class="card-sub">Used for greetings, currency formatting and appearance.</p></div>
        </div>
        <div class="profile-row">
          <span class="avatar lg" id="settings-avatar" aria-hidden="true">${esc(initialsOf(name))}</span>
          <label class="field">
            <span class="field-label">Your name</span>
            <input class="input" id="settings-name" name="name" type="text" maxlength="40" value="${esc(name)}" placeholder="e.g. Alex Morgan" autocomplete="name">
            <span class="field-hint">We’ll use your first name in the daily greeting.</span>
          </label>
        </div>
        <div class="form-grid-2">
          <label class="field">
            <span class="field-label">Display currency</span>
            <span class="select-wrap"><select class="select" name="currency">${currencyOptions}</select>${icon('chevronDown')}</span>
            <span class="field-hint">Applies to every amount across CashBook.</span>
          </label>
          <div class="field">
            <span class="field-label">Appearance</span>
            <div class="theme-picker" role="radiogroup" aria-label="Appearance">
              ${themeOption('light', 'Light', 'sun')}
              ${themeOption('dark', 'Dark', 'moon')}
              ${themeOption('system', 'System', 'monitor')}
            </div>
            <span class="field-hint">Follow your device automatically with System.</span>
          </div>
        </div>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check')} Save changes</button></div>
      </form>`;
    const dataCard = `
      <section class="card settings-card" aria-labelledby="data-title">
        <div class="card-head">
          <div><span class="eyebrow">Backup & reset</span><h2 class="card-title" id="data-title">Your data</h2><p class="card-sub">Keep a backup, move between browsers, or begin again.</p></div>
        </div>
        <div class="data-list">
          <div class="data-row">
            <span class="data-icon">${icon('download')}</span>
            <div class="data-copy"><strong>Export backup</strong><p>Download a JSON file with every account, transaction and budget.</p></div>
            <button type="button" class="btn btn-secondary btn-sm" data-action="export-data">${icon('download')} Export</button>
          </div>
          <div class="data-row">
            <span class="data-icon">${icon('upload')}</span>
            <div class="data-copy"><strong>Import backup</strong><p>Restore a CashBook backup. This replaces your current ledger.</p></div>
            <button type="button" class="btn btn-secondary btn-sm" data-action="import-data">${icon('upload')} Import</button>
            <input type="file" id="import-file" class="hidden" accept="application/json,.json">
          </div>
          <div class="data-row">
            <span class="data-icon">${icon('refresh')}</span>
            <div class="data-copy"><strong>Reset demo data</strong><p>Reload the sample ledger to explore CashBook again.</p></div>
            <button type="button" class="btn btn-secondary btn-sm" data-action="reset-demo">${icon('refresh')} Load demo</button>
          </div>
          <div class="data-row">
            <span class="data-icon danger">${icon('trash')}</span>
            <div class="data-copy"><strong>Start fresh</strong><p>Clear all accounts, transactions and budgets for a clean slate.</p></div>
            <button type="button" class="btn btn-danger-soft btn-sm" data-action="start-fresh">${icon('trash')} Start fresh</button>
          </div>
        </div>
      </section>`;
    const aboutCard = `
      <section class="card settings-card about-card" aria-labelledby="about-title">
        <div class="about-brand">
          <span class="brand-mark sm">${LOGO_SVG}</span>
          <div class="brand-text"><span class="brand-name" id="about-title">CashBook</span><span class="brand-tag">Personal ledger</span></div>
        </div>
        <p class="about-text">A calm, local-first home for your money. Track what comes in, plan what goes out, and see the habits behind your numbers — without handing your data to anyone.</p>
        <div class="feature-pills">
          <span class="feature-pill">${icon('shield')} Private by design</span>
          <span class="feature-pill">${icon('smartphone')} Installable app</span>
          <span class="feature-pill">${icon('database')} Works offline</span>
        </div>
        <div class="about-meta"><span>Version ${APP_VERSION}</span><span>No accounts · no tracking</span></div>
        ${deferredInstallPrompt ? `<button type="button" class="btn btn-primary btn-block" data-action="install-app">${icon('download')} Install CashBook</button>` : ''}
      </section>`;
    const ledgerCard = `
      <section class="card settings-card" aria-labelledby="ledger-title">
        <div class="card-head">
          <div><span class="eyebrow">On this device</span><h2 class="card-title" id="ledger-title">Your ledger</h2><p class="card-sub">A quick look at what’s stored in this browser.</p></div>
        </div>
        <div class="data-list">
          <div class="data-row">
            <span class="data-icon">${icon('receipt')}</span>
            <div class="data-copy"><strong>${plural(visibleTx().length, 'transaction')}</strong><p>${esc(range)}</p></div>
          </div>
          <div class="data-row">
            <span class="data-icon">${icon('wallet')}</span>
            <div class="data-copy"><strong>${plural(state.accounts.length, 'account')} · ${plural(state.budgets.length, 'budget')}</strong><p>All figures update instantly as you edit.</p></div>
          </div>
          <div class="data-row">
            <span class="data-icon">${icon('shield')}</span>
            <div class="data-copy"><strong>Stored locally</strong><p>Clearing this browser’s site data removes your ledger, so export a backup from time to time.</p></div>
          </div>
        </div>
      </section>`;
    return `<div class="page">
      ${head}
      <div class="settings-grid">
        <div class="settings-column">${profileForm}${renderBooksCard()}${renderLabelsCard()}${dataCard}</div>
        <div class="settings-column">${aboutCard}${ledgerCard}</div>
      </div>
    </div>`;
  }

  /* ---------- Toasts & modal plumbing ---------- */
  function showToast(message, type = 'success') {
    if (!els.toastRoot) return;
    const el = document.createElement('div');
    el.className = `toast${type === 'error' ? ' error' : ''}`;
    const iconName = type === 'error' ? 'alert' : type === 'info' ? 'info' : 'check';
    el.innerHTML = `<span class="toast-icon">${icon(iconName)}</span><span>${esc(message)}</span>`;
    els.toastRoot.appendChild(el);
    while (els.toastRoot.children.length > 3) els.toastRoot.firstElementChild.remove();
    window.setTimeout(() => {
      el.classList.add('leaving');
      window.setTimeout(() => el.remove(), 280);
    }, 3300);
  }

  function openModal(html, opts = {}) {
    const { returnFocus = null, useReturnFocus = false, focusSelector = '[data-autofocus]' } = opts;
    if (!ui.modalOpen) {
      modalReturnFocus = document.activeElement;
      ui.modalOpen = true;
      document.body.classList.add('modal-open');
      els.app.setAttribute('inert', '');
    }
    if (useReturnFocus) modalReturnFocus = returnFocus;
    ui.confirmCallback = null;
    els.modalRoot.className = 'modal-layer';
    els.modalRoot.innerHTML = html;
    const target = els.modalRoot.querySelector(focusSelector) || els.modalRoot.querySelector('button, input, select, a[href]');
    if (target) {
      // Focus synchronously: a delayed timer could steal focus back from a user who already started typing.
      try {
        target.focus({ preventScroll: true });
        if (target.tagName === 'INPUT' && ['text', 'number', 'search'].includes(target.type)) target.select();
      } catch (_) { /* focus best effort */ }
    }
  }

  function closeModal(restoreFocus = true) {
    if (!ui.modalOpen) { els.modalRoot.className = ''; els.modalRoot.innerHTML = ''; return; }
    els.modalRoot.className = '';
    els.modalRoot.innerHTML = '';
    ui.modalOpen = false;
    ui.confirmCallback = null;
    document.body.classList.remove('modal-open');
    els.app.removeAttribute('inert');
    const target = modalReturnFocus;
    modalReturnFocus = null;
    if (restoreFocus && target && document.contains(target) && typeof target.focus === 'function') {
      window.setTimeout(() => { try { target.focus({ preventScroll: true }); } catch (_) { /* ignore */ } }, 0);
    }
  }

  function openConfirm(opts) {
    const { title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'danger', iconName = 'trash', onConfirm = null, returnFocus = null, useReturnFocus = false } = opts;
    const toneClass = tone === 'danger' ? 'danger' : tone === 'warn' ? 'warn' : 'neutral';
    const btnClass = tone === 'danger' ? 'btn-danger' : 'btn-primary';
    const html = `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="modal modal-sm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-desc">
        <div class="confirm-icon ${toneClass}">${icon(iconName)}</div>
        <h2 id="confirm-title">${esc(title)}</h2>
        <p id="confirm-desc">${esc(message)}</p>
        <form id="confirm-form" class="modal-actions" novalidate>
          <button type="button" class="btn btn-ghost" data-action="close-modal" data-autofocus>${esc(cancelLabel)}</button>
          <button type="submit" class="btn ${btnClass}">${esc(confirmLabel)}</button>
        </form>
      </div>`;
    openModal(html, { returnFocus, useReturnFocus, focusSelector: '[data-autofocus]' });
    ui.confirmCallback = onConfirm || null;
  }

  function modalHead(title, sub) {
    return `
      <div class="modal-head">
        <div><h2 id="modal-title">${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
        <button type="button" class="icon-btn sm plain modal-close" data-action="close-modal" aria-label="Close dialog" title="Close">${icon('x')}</button>
      </div>`;
  }

  function categoriesOfKind(kind, book, keep) { return state.categories.filter((c) => c.kind === kind && (book === undefined ? isVisible(c) : usable(c, book, keep))); }
  function categoryOptionsHtml(kind, selectedId, book, keep) {
    return optionsHtml([{ id: '', name: 'Uncategorized' }, ...categoriesOfKind(kind, book, keep).map((c) => ({ id: c.id, name: categoryPath(c) }))], selectedId);
  }
  function accountOptionsHtml(selectedId) {
    return state.accounts.map((a) => `<option value="${esc(a.id)}"${a.id === selectedId ? ' selected' : ''}>${esc(a.name)}</option>`).join('');
  }

  /* ---------- Transaction modal ---------- */
  function openTransactionModal(opts = {}) {
    const existing = opts.id ? state.transactions.find((t) => t.id === opts.id) : null;
    if (opts.id && !existing) { showToast('That transaction could not be found.', 'error'); return; }
    if (existing && !opts.review && existing.request && existing.request.state === 'pending') { showToast('A change to this entry is waiting for approval.', 'info'); return; }
    if (!state.accounts.length) { showToast('Add an account before logging a transaction.', 'error'); return; }
    const type = existing ? existing.type : (['expense', 'income', 'transfer'].includes(opts.type) ? opts.type : 'expense');
    if (type === 'transfer' && state.accounts.length < 2) { showToast('Add a second account before making a transfer.', 'info'); return; }
    const kind = type === 'income' ? 'income' : 'expense';
    const book = formBook(existing);
    const review = Boolean(opts.review);
    const locked = review || Boolean(existing && existing.toBookId);
    const cats = categoriesOfKind(kind, book, existing);
    const categoryId = existing && existing.type !== 'transfer' ? existing.categoryId || '' : (cats[0] && cats[0].id) || '';
    const accountId = existing ? existing.accountId : state.accounts[0].id;
    const toId = existing && existing.toAccountId ? existing.toAccountId : ((state.accounts.find((a) => a.id !== accountId) || state.accounts[0]).id);
    const date = existing ? existing.date : defaultTxDate();
    const note = existing ? existing.note : '';
    const typeBtn = (value, label, icn) => `<button type="button" class="type-opt${type === value ? ' active' : ''}" data-action="set-tx-type" data-type="${value}" role="tab" aria-selected="${type === value}">${icon(icn)}<span>${label}</span></button>`;
    const html = `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        ${modalHead(review ? 'Edit and accept' : existing ? 'Edit transaction' : 'Add transaction', existing ? 'Update the details or remove this entry.' : 'Log a purchase, income or a move between your accounts.')}
        <form id="tx-form" class="modal-body" novalidate>
          <input type="hidden" name="id" value="${esc(existing ? existing.id : '')}">
          <div class="type-toggle${locked ? ' hidden' : ''}" role="tablist" aria-label="Transaction type">
            ${typeBtn('expense', 'Expense', 'arrowUpRight')}
            ${typeBtn('income', 'Income', 'arrowDownLeft')}
            ${typeBtn('transfer', 'Transfer', 'transfer')}
          </div>
          <label class="amount-field" aria-label="Amount">
            <span class="amount-symbol">${esc(currencySymbol())}</span>
            <input id="tx-amount" name="amount" type="number" inputmode="decimal" step="0.01" min="0.01" placeholder="0.00" value="${existing ? esc(String(existing.amount)) : ''}" required data-autofocus autocomplete="off">
          </label>
          <div class="form-grid">
            <div class="field${type === 'transfer' ? ' hidden' : ''}" data-tx-field="category">
              <label class="field"><span class="field-label">Category</span>
              <span class="select-wrap"><select class="select" name="categoryId" id="tx-category"${type === 'transfer' ? ' disabled' : ''}>${categoryOptionsHtml(kind, categoryId, book, existing)}</select>${icon('chevronDown')}</span></label>
              ${inlineHtml('category', 'category')}
            </div>
            ${locked ? `<input type="hidden" name="bookId" value="${esc(existing.bookId || '')}"><input type="hidden" name="review" value="${review ? '1' : ''}">` : bookFieldHtml(existing)}
            <label class="field">
              <span class="field-label" id="tx-account-label">${type === 'transfer' ? 'From account' : 'Account'}</span>
              <span class="select-wrap"><select class="select" name="accountId">${accountOptionsHtml(accountId)}</select>${icon('chevronDown')}</span>
            </label>
            <label class="field${type === 'transfer' ? '' : ' hidden'}" data-tx-field="toAccount">
              <span class="field-label">To account</span>
              <span class="select-wrap"><select class="select" name="toAccountId"${type === 'transfer' ? '' : ' disabled'}>${accountOptionsHtml(toId)}</select>${icon('chevronDown')}</span>
            </label>
            <label class="field">
              <span class="field-label">Date</span>
              <input class="input" type="date" name="date" value="${esc(date)}" required>
            </label>
            <label class="field wide">
              <span class="field-label">Note <small>Optional</small></span>
              <input class="input" name="note" type="text" maxlength="80" placeholder="${type === 'transfer' ? 'e.g. Monthly savings' : 'e.g. Whole Foods Market'}" value="${esc(note)}" autocomplete="off">
            </label>
            ${moreHtml(existing, book, existing)}
          </div>
          <div class="modal-actions">
            ${existing && !review ? `<button type="button" class="icon-btn danger" data-action="delete-tx" data-id="${esc(existing.id)}" aria-label="Delete transaction" title="Delete transaction">${icon('trash')}</button>` : ''}
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${review ? 'Save and accept' : existing ? 'Save changes' : 'Add transaction'}</button>
          </div>
        </form>
      </div>`;
    openModal(html);
  }

  function updateTxModalType(type) {
    const form = document.getElementById('tx-form');
    if (!form) return false;
    if (type === 'transfer' && state.accounts.length < 2) {
      showToast('Add a second account before making a transfer.', 'info');
      return false;
    }
    form.querySelectorAll('.type-opt').forEach((btn) => {
      const on = btn.dataset.type === type;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    const catField = form.querySelector('[data-tx-field="category"]');
    const catSelect = form.querySelector('[name="categoryId"]');
    if (type === 'transfer') {
      catField.classList.add('hidden');
      catSelect.disabled = true;
    } else {
      catField.classList.remove('hidden');
      catSelect.disabled = false;
      const previous = catSelect.value;
      catSelect.innerHTML = categoryOptionsHtml(type, '', form.querySelector('[name="bookId"]').value);
      const list = categoriesOfKind(type, form.querySelector('[name="bookId"]').value);
      catSelect.value = list.some((c) => c.id === previous) ? previous : (list[0] ? list[0].id : '');
    }
    const toField = form.querySelector('[data-tx-field="toAccount"]');
    const toSelect = form.querySelector('[name="toAccountId"]');
    const fromSelect = form.querySelector('[name="accountId"]');
    toField.classList.toggle('hidden', type !== 'transfer');
    toSelect.disabled = type !== 'transfer';
    if (type === 'transfer' && toSelect.value === fromSelect.value) {
      const alt = state.accounts.find((a) => a.id !== fromSelect.value);
      if (alt) toSelect.value = alt.id;
    }
    form.querySelector('#tx-account-label').textContent = type === 'transfer' ? 'From account' : 'Account';
    const noteInput = form.querySelector('[name="note"]');
    noteInput.placeholder = type === 'transfer' ? 'e.g. Monthly savings' : 'e.g. Whole Foods Market';
    return true;
  }

  /* ---------- Budget modal ---------- */
  function openBudgetModal(opts = {}) {
    const editing = opts.id ? state.budgets.find((b) => b.id === opts.id) : null;
    if (opts.id && !editing) { showToast('That budget could not be found.', 'error'); return; }
    const budgeted = new Set(state.budgets.map((b) => b.categoryId));
    const available = state.categories.filter((c) => c.kind === 'expense' && isVisible(c) && (!budgeted.has(c.id) || (editing && c.id === editing.categoryId)));
    if (!editing && !available.length) {
      showToast('Every expense category already has a budget. Edit an existing one to adjust its limit.', 'info');
      return;
    }
    const selectedCat = editing ? editing.categoryId : (available.some((c) => c.id === opts.category) ? opts.category : available[0].id);
    const options = available.map((c) => `<option value="${esc(c.id)}"${c.id === selectedCat ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
    const spent = editing ? roundMoney(sum(monthExpenses(ui.month).filter((t) => t.categoryId === editing.categoryId).map((t) => t.amount))) : 0;
    const html = `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        ${modalHead(editing ? 'Edit budget' : 'New budget', editing ? 'Adjust the monthly limit for this category.' : 'Pick a category and set a monthly spending limit.')}
        <form id="budget-form" class="modal-body" novalidate>
          <input type="hidden" name="id" value="${esc(editing ? editing.id : '')}">
          <div class="form-grid">
            <label class="field full">
              <span class="field-label">Category</span>
              <span class="select-wrap"><select class="select" name="categoryId" id="budget-category"${editing ? ' disabled' : ''}>${options}</select>${icon('chevronDown')}</span>
              <span class="field-hint" id="budget-category-hint">${editing ? `${esc(formatMoney(spent))} spent in ${esc(monthName(ui.month))} so far.` : 'Budgets repeat every month and track expenses in this category.'}</span>
            </label>
            <label class="field full">
              <span class="field-label">Monthly limit</span>
              <div class="amount-field budget-amount-field">
                <span class="amount-symbol">${esc(currencySymbol())}</span>
                <input id="budget-limit" name="limit" type="number" inputmode="decimal" step="0.01" min="0.01" placeholder="0.00" value="${editing ? esc(String(editing.limit)) : ''}" required data-autofocus autocomplete="off">
              </div>
              <span class="field-hint">You can change this limit at any time — past months use the current plan.</span>
            </label>
          </div>
          <div class="modal-actions">
            ${editing ? `<button type="button" class="icon-btn danger" data-action="delete-budget" data-id="${esc(editing.id)}" aria-label="Delete budget" title="Delete budget">${icon('trash')}</button>` : ''}
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${editing ? 'Save budget' : 'Create budget'}</button>
          </div>
        </form>
      </div>`;
    openModal(html);
  }

  /* ---------- Account modal ---------- */
  function openAccountModal(opts = {}) {
    const editing = opts.id ? state.accounts.find((a) => a.id === opts.id) : null;
    if (opts.id && !editing) { showToast('That account could not be found.', 'error'); return; }
    const type = editing ? editing.type : 'checking';
    const balance = editing ? editing.initialBalance : 0;
    const typeOptions = ACCOUNT_TYPE_ORDER.map((key) => `<option value="${key}"${key === type ? ' selected' : ''}>${esc(ACCOUNT_TYPES[key].label)}</option>`).join('');
    const html = `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        ${modalHead(editing ? 'Edit account' : 'Add account', editing ? 'Update the account details or remove it from your ledger.' : 'Add a bank account, card, wallet or savings pot.')}
        <form id="account-form" class="modal-body" novalidate>
          <input type="hidden" name="id" value="${esc(editing ? editing.id : '')}">
          <div class="form-grid">
            <label class="field full">
              <span class="field-label">Account name</span>
              <input class="input" name="name" type="text" maxlength="40" placeholder="e.g. Everyday Checking" value="${esc(editing ? editing.name : '')}" required data-autofocus autocomplete="off">
            </label>
            <label class="field">
              <span class="field-label">Account type</span>
              <span class="select-wrap"><select class="select" name="type">${typeOptions}</select>${icon('chevronDown')}</span>
              <span class="field-hint">Credit and loan balances usually start negative.</span>
            </label>
            <label class="field">
              <span class="field-label">Last 4 digits <small>Optional</small></span>
              <input class="input" name="last4" type="text" inputmode="numeric" maxlength="4" pattern="[0-9]*" placeholder="1234" value="${esc(editing ? editing.last4 : '')}" autocomplete="off">
            </label>
            <label class="field full">
              <span class="field-label">${editing ? 'Starting balance' : 'Current balance'}</span>
              <div class="amount-field budget-amount-field">
                <span class="amount-symbol">${esc(currencySymbol())}</span>
                <input name="initialBalance" type="number" inputmode="decimal" step="0.01" placeholder="0.00" value="${editing ? esc(String(editing.initialBalance)) : ''}" autocomplete="off">
              </div>
              <span class="field-hint">${editing ? `<strong>${esc(formatMoney(accountBalances()[editing.id] || 0))}</strong> current balance = starting balance plus all recorded transactions.` : 'What the account holds today. New transactions will add to or subtract from this amount.'}</span>
            </label>
          </div>
          <div class="modal-actions">
            ${editing ? `<button type="button" class="icon-btn danger" data-action="delete-account" data-id="${esc(editing.id)}" aria-label="Delete account" title="Delete account">${icon('trash')}</button>` : ''}
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${editing ? 'Save account' : 'Add account'}</button>
          </div>
        </form>
      </div>`;
    openModal(html);
  }

  /* ---------- Transfer modal ---------- */
  function openTransferModal() {
    if (state.accounts.length < 2) { showToast('Add a second account before making a transfer.', 'info'); return; }
    const defaultFrom = state.accounts.find((a) => a.type === 'checking') || state.accounts[0];
    const defaultTo = state.accounts.find((a) => a.id !== defaultFrom.id && a.type === 'savings') || state.accounts.find((a) => a.id !== defaultFrom.id);
    const html = `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        ${modalHead('Transfer money', 'Move funds between two of your own accounts. Transfers never count as income or spending.')}
        <form id="transfer-form" class="modal-body" novalidate>
          <label class="amount-field" aria-label="Amount">
            <span class="amount-symbol">${esc(currencySymbol())}</span>
            <input id="transfer-amount" name="amount" type="number" inputmode="decimal" step="0.01" min="0.01" placeholder="0.00" required data-autofocus autocomplete="off">
          </label>
          <div class="form-grid">
            <label class="field">
              <span class="field-label">From account</span>
              <span class="select-wrap"><select class="select" name="accountId" id="transfer-from">${accountOptionsHtml(defaultFrom.id)}</select>${icon('chevronDown')}</span>
            </label>
            <label class="field">
              <span class="field-label">To account</span>
              <span class="select-wrap"><select class="select" name="toAccountId" id="transfer-to">${accountOptionsHtml(defaultTo.id)}</select>${icon('chevronDown')}</span>
            </label>
            <label class="field">
              <span class="field-label">Date</span>
              <input class="input" type="date" name="date" value="${esc(defaultTxDate())}" required>
            </label>
            <label class="field">
              <span class="field-label">Note <small>Optional</small></span>
              <input class="input" name="note" type="text" maxlength="80" placeholder="e.g. Monthly savings" autocomplete="off">
            </label>
            ${bookFieldHtml(null, 'bookId', 'From book')}
            ${bookFieldHtml(null, 'toBookId', 'To book')}
            ${moreHtml(null, formBook(null))}
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${icon('transfer')} Move money</button>
          </div>
        </form>
      </div>`;
    openModal(html);
  }

  /* ---------- Form handlers ---------- */
  function focusField(form, name) {
    const el = form && form.querySelector(`[name="${name}"]`);
    if (!el) return;
    el.focus();
    if (typeof el.select === 'function') { try { el.select(); } catch (_) { /* ignore */ } }
  }

  function handleTxSubmit(form) {
    const fd = new FormData(form);
    const id = String(fd.get('id') || '');
    const existing = id ? state.transactions.find((t) => t.id === id) : null;
    if (id && !existing) { showToast('That transaction no longer exists.', 'error'); closeModal(false); renderApp(); return; }
    const active = form.querySelector('.type-opt.active');
    const type = active ? active.dataset.type : 'expense';
    const amount = roundMoney(Number(fd.get('amount')));
    const accountId = String(fd.get('accountId') || '');
    const toAccountId = type === 'transfer' ? String(fd.get('toAccountId') || '') : null;
    const categoryId = type === 'transfer' ? null : String(fd.get('categoryId') || '');
    const date = String(fd.get('date') || '');
    const note = String(fd.get('note') || '').trim().replace(/\s+/g, ' ').slice(0, 80);

    if (!Number.isFinite(amount) || amount <= 0) { showToast('Enter an amount greater than zero.', 'error'); focusField(form, 'amount'); return; }
    if (amount > 1e12) { showToast('That amount is too large to record.', 'error'); focusField(form, 'amount'); return; }
    if (!findAccount(accountId)) { showToast('Choose a valid account.', 'error'); focusField(form, 'accountId'); return; }
    if (type === 'transfer') {
      if (!findAccount(toAccountId) || (toAccountId === accountId && !(existing && existing.toBookId))) { showToast('Choose two different accounts for a transfer.', 'error'); focusField(form, 'toAccountId'); return; }
    } else if (categoryId) {
      const cat = findCategory(categoryId);
      if (!cat || cat.kind !== type) { showToast('Choose a category for this transaction.', 'error'); focusField(form, 'categoryId'); return; }
    }
    if (!isDateKey(date)) { showToast('Choose a valid date.', 'error'); focusField(form, 'date'); return; }

    const bookId = String(fd.get('bookId') || '') || null;
    const toBookId = type === 'transfer' && existing && existing.toBookId !== bookId ? existing.toBookId : null;
    const values = { type, amount, accountId, toAccountId, categoryId: categoryId || null, date, note, bookId, toBookId, ...readLabelInputs(fd) };
    let status = existing ? existing.status : null;
    if (fd.get('review')) {
      if (!toReview().includes(existing)) { showToast('That item is no longer waiting.', 'error'); closeModal(false); renderApp(); return; }
      const before = {};
      CORE_KEYS.forEach((k) => { before[k] = existing[k]; });
      Object.assign(existing, values, { status: 'active', review: { by: state.activeUser, action: 'edit', at: new Date().toISOString(), before } });
      status = 'active';
    } else {
      // A change to money, account, date or book in a shared entry is proposed; the original stays until approved.
      const changed = !existing || CORE_KEYS.some((k) => (existing[k] || null) !== (values[k] || null));
      const shared = changed && needsReview(bookId, toBookId, existing && existing.bookId, existing && existing.toBookId);
      if (!existing) {
        status = shared ? 'pending' : 'active';
        state.transactions.push({ id: uid('tx'), createdAt: new Date().toISOString(), createdBy: state.activeUser, ...values, status });
      } else if (shared) {
        existing.request = { action: 'edit', by: state.activeUser, at: new Date().toISOString(), values, state: 'pending' };
        status = 'pending';
      } else {
        Object.assign(existing, values, changed ? { request: null } : {});
      }
      if (booksForUser().includes(bookId || 'demo')) state.activeBook = bookId || 'demo';
    }
    saveState();
    closeModal(false);
    renderApp();
    showToast(status === 'pending' ? `Sent to ${userName(otherUser())} for review.` : existing ? 'Transaction updated.' : 'Transaction added.');
  }

  function deleteTransaction(id) {
    const tx = state.transactions.find((t) => t.id === id);
    if (!tx) return;
    if (tx.request && tx.request.state === 'pending') { showToast('A change to this entry is waiting for approval.', 'info'); return; }
    if (needsReview(tx.bookId, tx.toBookId)) {
      openConfirm({ title: 'Ask to delete this entry?', message: `It stays in the balance until ${userName(otherUser())} approves.`, confirmLabel: 'Send request', iconName: 'trash',
        onConfirm: () => { tx.request = { action: 'delete', by: state.activeUser, at: new Date().toISOString(), state: 'pending' }; saveState(); closeModal(false); renderApp(); showToast('Delete request sent.'); } });
      return;
    }
    const isTransfer = tx.type === 'transfer';
    openConfirm({
      title: isTransfer ? 'Delete this transfer?' : 'Delete this transaction?',
      message: isTransfer ? 'Both accounts will be adjusted back to their balances before this transfer.' : (tx.note ? `“${tx.note}” will be removed from your ledger. This can’t be undone.` : 'This entry will be removed from your ledger. This can’t be undone.'),
      confirmLabel: 'Delete',
      iconName: 'trash',
      onConfirm: () => {
        state.transactions = state.transactions.filter((t) => t.id !== id);
        saveState();
        closeModal(false);
        renderApp();
        showToast(isTransfer ? 'Transfer deleted.' : 'Transaction deleted.');
      }
    });
  }

  function handleBudgetSubmit(form) {
    const fd = new FormData(form);
    const id = String(fd.get('id') || '');
    const existing = id ? state.budgets.find((b) => b.id === id) : null;
    if (id && !existing) { showToast('That budget no longer exists.', 'error'); closeModal(false); renderApp(); return; }
    const categoryId = existing ? existing.categoryId : String(fd.get('categoryId') || '');
    const limit = roundMoney(Number(fd.get('limit')));
    const category = state.categories.find((c) => c.id === categoryId && c.kind === 'expense');
    if (!category) { showToast('Choose a category for this budget.', 'error'); focusField(form, 'categoryId'); return; }
    if (!Number.isFinite(limit) || limit <= 0) { showToast('Enter a monthly limit greater than zero.', 'error'); focusField(form, 'limit'); return; }
    if (limit > 1e12) { showToast('That budget limit is too large.', 'error'); focusField(form, 'limit'); return; }
    if (!existing && state.budgets.some((b) => b.categoryId === categoryId)) {
      showToast(`${category.name} already has a budget.`, 'error');
      return;
    }
    if (existing) existing.limit = limit;
    else state.budgets.push({ id: uid('budget'), categoryId, limit });
    saveState();
    closeModal(false);
    renderApp();
    showToast(existing ? 'Budget updated.' : `Budget created for ${category.name}.`);
  }

  function deleteBudget(id) {
    const b = state.budgets.find((x) => x.id === id);
    if (!b) return;
    const cat = findCategory(b.categoryId);
    openConfirm({
      title: 'Delete this budget?',
      message: `The ${cat ? cat.name : 'category'} budget will be removed from your plan. Your transactions stay exactly as they are.`,
      confirmLabel: 'Delete budget',
      iconName: 'trash',
      onConfirm: () => {
        state.budgets = state.budgets.filter((x) => x.id !== id);
        saveState();
        closeModal(false);
        renderApp();
        showToast('Budget deleted.');
      }
    });
  }

  /* ---------- Account & transfer handlers ---------- */
  function handleAccountSubmit(form) {
    const fd = new FormData(form);
    const id = String(fd.get('id') || '');
    const existing = id ? state.accounts.find((a) => a.id === id) : null;
    if (id && !existing) { showToast('That account no longer exists.', 'error'); closeModal(false); renderApp(); return; }
    const name = String(fd.get('name') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const type = ACCOUNT_TYPES[String(fd.get('type'))] ? String(fd.get('type')) : 'checking';
    const rawBalance = String(fd.get('initialBalance') || '').trim();
    const initialBalance = rawBalance === '' ? 0 : roundMoney(Number(rawBalance));
    const last4 = String(fd.get('last4') || '').trim();
    if (!name) { showToast('Give this account a name.', 'error'); focusField(form, 'name'); return; }
    if (!Number.isFinite(initialBalance)) { showToast('Enter a valid balance amount.', 'error'); focusField(form, 'initialBalance'); return; }
    if (Math.abs(initialBalance) > 1e12) { showToast('That balance is too large to record.', 'error'); focusField(form, 'initialBalance'); return; }
    if (last4 && !/^\d{4}$/.test(last4)) { showToast('Last 4 digits should be exactly four numbers, or leave it blank.', 'error'); focusField(form, 'last4'); return; }
    if (existing) {
      Object.assign(existing, { name, type, initialBalance, last4 });
    } else {
      state.accounts.push({ id: uid('acc'), name, type, initialBalance, last4 });
    }
    saveState();
    closeModal(false);
    renderApp();
    showToast(existing ? 'Account updated.' : 'Account added.');
  }

  function deleteAccount(id) {
    const account = findAccount(id);
    if (!account) return;
    if (state.accounts.length <= 1) {
      showToast('You need at least one account in your ledger.', 'info');
      return;
    }
    const uses = accountUseCount(id);
    if (uses > 0) {
      showToast(`“${account.name}” is used by ${plural(uses, 'transaction')}. Delete or edit those entries first.`, 'error');
      return;
    }
    const balance = accountBalances()[id] || 0;
    openConfirm({
      title: 'Delete this account?',
      message: `“${account.name}” (${formatMoney(balance)}) has no transactions and will be removed from your ledger.`,
      confirmLabel: 'Delete account',
      iconName: 'trash',
      onConfirm: () => {
        state.accounts = state.accounts.filter((a) => a.id !== id);
        saveState();
        closeModal(false);
        renderApp();
        showToast('Account deleted.');
      }
    });
  }

  function handleTransferSubmit(form) {
    const fd = new FormData(form);
    const amount = roundMoney(Number(fd.get('amount')));
    const accountId = String(fd.get('accountId') || '');
    const toAccountId = String(fd.get('toAccountId') || '');
    const date = String(fd.get('date') || '');
    const note = String(fd.get('note') || '').trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!Number.isFinite(amount) || amount <= 0) { showToast('Enter an amount greater than zero.', 'error'); focusField(form, 'amount'); return; }
    if (amount > 1e12) { showToast('That amount is too large to record.', 'error'); focusField(form, 'amount'); return; }
    if (!findAccount(accountId) || !findAccount(toAccountId) || (accountId === toAccountId && fd.get('bookId') === fd.get('toBookId'))) { showToast('Choose two different accounts for a transfer.', 'error'); focusField(form, 'toAccountId'); return; }
    if (!isDateKey(date)) { showToast('Choose a valid date.', 'error'); focusField(form, 'date'); return; }
    const bookId = String(fd.get('bookId') || '') || state.activeUser;
    const to = String(fd.get('toBookId') || bookId);
    const toBookId = to === bookId ? null : to;
    const status = needsReview(bookId, toBookId) ? 'pending' : 'active';
    state.activeBook = bookId;
    state.transactions.push({ id: uid('tx'), type: 'transfer', amount, accountId, toAccountId, categoryId: null, date, note, createdAt: new Date().toISOString(),
      bookId, createdBy: state.activeUser, status, toBookId, ...readLabelInputs(fd) });
    saveState();
    closeModal(false);
    renderApp();
    showToast(status === 'pending' ? `Sent to ${userName(otherUser())} for review.` : 'Transfer recorded.');
  }

  /* ---------- Settings & data handlers ---------- */
  function handleSettingsSubmit(form) {
    const fd = new FormData(form);
    const name = String(fd.get('name') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const currency = String(fd.get('currency') || 'USD');
    const theme = String(fd.get('theme') || 'light');
    state.userNames[state.activeUser] = cleanName(name, state.userNames[state.activeUser]);
    state.currency = CURRENCY_CODES.has(currency) ? currency : 'USD';
    state.settings.theme = THEMES.includes(theme) ? theme : 'light';
    saveState();
    applyTheme();
    renderApp();
    showToast('Settings saved.');
  }

  function exportData() {
    const payload = { app: 'CashBook', version: 1, exportedAt: new Date().toISOString(), data: state };
    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cashbook-backup-${todayKey()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      showToast('Backup downloaded.');
    } catch (_) {
      showToast('Could not create the backup file in this browser.', 'error');
    }
  }

  function handleImportFile(file) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { showToast('That file is too large to be a CashBook backup.', 'error'); return; }
    const reader = new FileReader();
    reader.onerror = () => showToast('Could not read that file. Please try again.', 'error');
    reader.onload = () => {
      let parsed;
      try { parsed = JSON.parse(String(reader.result || '')); }
      catch (_) { showToast('That file isn’t valid JSON, so it can’t be imported.', 'error'); return; }
      const raw = parsed && typeof parsed === 'object' && parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
      const incoming = normalizeState(raw);
      if (!incoming) { showToast('That file doesn’t look like a CashBook backup.', 'error'); return; }
      openConfirm({
        title: 'Replace your ledger?',
        message: `This backup holds ${plural(incoming.accounts.length, 'account')}, ${plural(incoming.transactions.length, 'transaction')} and ${plural(incoming.budgets.length, 'budget')}. Importing it replaces everything currently in CashBook.`,
        confirmLabel: 'Import backup',
        tone: 'warn',
        iconName: 'upload',
        onConfirm: () => {
          state = incoming;
          saveState();
          ui.month = currentMonthKey();
          ui.txFilter = 'all';
          ui.txSearch = '';
          applyTheme();
          closeModal(false);
          renderApp();
          showToast(`Backup imported — ${plural(state.transactions.length, 'transaction')} restored.`);
        }
      });
    };
    reader.readAsText(file);
  }

  function loadDemoData() {
    openConfirm({
      title: 'Load demo data?',
      message: 'This replaces your current ledger with the sample accounts, budgets and six months of realistic transactions.',
      confirmLabel: 'Load demo',
      tone: 'warn',
      iconName: 'refresh',
      onConfirm: () => {
        state = normalizeState(createDemoState());
        saveState();
        ui.month = currentMonthKey();
        ui.txFilter = 'all';
        ui.txSearch = '';
        applyTheme();
        closeModal(false);
        renderApp();
        showToast('Demo data loaded. Explore away!');
      }
    });
  }

  function startFresh() {
    openConfirm({
      title: 'Start with a clean slate?',
      message: 'This permanently deletes every transaction, budget and account on this device, then begins again with one empty account.',
      confirmLabel: 'Start fresh',
      tone: 'danger',
      iconName: 'trash',
      onConfirm: () => {
        state = normalizeState(createEmptyState(state.profile, state.currency, state.settings.theme));
        saveState();
        ui.month = currentMonthKey();
        ui.txFilter = 'all';
        ui.txSearch = '';
        closeModal(false);
        renderApp();
        showToast('Fresh ledger ready. Your first entry is a click away.');
      }
    });
  }

  async function installApp() {
    if (!deferredInstallPrompt) return;
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === 'accepted') showToast('CashBook is being installed. Look for it on your home screen or app list.');
      else showToast('No problem — you can install CashBook any time from your browser menu.', 'info');
    } catch (_) {
      showToast('Installation isn’t available right now in this browser.', 'info');
    }
    if (ui.route === 'settings') renderApp();
  }

  /* ---------- Interaction handlers ---------- */
  function setMonth(mk) {
    if (!/^\d{4}-\d{2}$/.test(mk)) return;
    ui.month = mk;
    renderApp();
  }
  function setTxFilter(filter) {
    if (!TX_FILTERS.some((f) => f.key === filter)) return;
    ui.txFilter = filter;
    document.querySelectorAll('.filter-chips .chip').forEach((chip) => {
      const on = chip.dataset.filter === filter;
      chip.classList.toggle('active', on);
      chip.setAttribute('aria-pressed', String(on));
    });
    updateTxResults();
  }
  function clearTxSearch() {
    ui.txSearch = '';
    const input = document.getElementById('tx-search');
    if (input) { input.value = ''; input.focus(); }
    updateTxResults();
  }
  function updateBudgetCategoryHint() {
    const select = document.getElementById('budget-category');
    const hint = document.getElementById('budget-category-hint');
    if (!select || !hint) return;
    const id = select.value;
    const spent = roundMoney(sum(monthExpenses(ui.month).filter((t) => t.categoryId === id).map((t) => t.amount)));
    hint.textContent = `${formatMoney(spent)} spent in ${monthName(ui.month)} so far.`;
  }
  function previewTheme(value) {
    if (!THEMES.includes(value)) return;
    state.settings.theme = value;
    saveState();
    applyTheme();
    renderShell();
  }
  function ensureDistinctTransferAccounts() {
    const from = document.getElementById('transfer-from');
    const to = document.getElementById('transfer-to');
    if (!from || !to || from.value !== to.value) return;
    const alt = Array.from(to.options).find((o) => o.value !== from.value);
    if (alt) to.value = alt.value;
  }
  function toggleTheme() {
    state.settings.theme = resolvedTheme() === 'dark' ? 'light' : 'dark';
    saveState();
    applyTheme();
    renderApp();
  }

  const ACTIONS = {
    'close-modal': () => closeModal(),
    'add-tx': (t) => openTransactionModal({ type: t.dataset.type || 'expense' }),
    'edit-tx': (t) => { const tx = state.transactions.find((x) => x.id === t.dataset.id); if (tx) openTransactionModal({ id: tx.id }); },
    'set-tx-type': (t) => updateTxModalType(t.dataset.type),
    'delete-tx': (t) => deleteTransaction(t.dataset.id),
    'add-budget': (t) => openBudgetModal({ category: t.dataset.category }),
    'edit-budget': (t) => openBudgetModal({ id: t.dataset.id }),
    'delete-budget': (t) => deleteBudget(t.dataset.id),
    'add-account': () => openAccountModal(),
    'edit-account': (t) => openAccountModal({ id: t.dataset.id }),
    'delete-account': (t) => deleteAccount(t.dataset.id),
    'transfer': () => openTransferModal(),
    'prev-month': () => setMonth(shiftMonth(ui.month, -1)),
    'next-month': () => setMonth(shiftMonth(ui.month, 1)),
    'current-month': () => { if (ui.month !== currentMonthKey()) setMonth(currentMonthKey()); },
    'set-tx-filter': (t) => setTxFilter(t.dataset.filter),
    'clear-tx-search': () => clearTxSearch(),
    'clear-tx-filters': () => { ui.txFilter = 'all'; ui.txSearch = ''; renderApp(); },
    'toggle-theme': () => toggleTheme(),
    'export-data': () => exportData(),
    'import-data': () => { const input = document.getElementById('import-file'); if (input) { input.value = ''; input.click(); } },
    'reset-demo': () => loadDemoData(),
    'start-fresh': () => startFresh(),
    'open-menu': () => els.sidebar.classList.add('open'),
    'set-book': (t) => { state.activeBook = t.dataset.book; saveState(); renderApp(); },
    'accept-tx': (t) => decide(t.dataset.id, 'accept'),
    'reject-tx': (t) => openConfirm({ title: 'Reject this entry?', message: 'It will not count in any balance. The sender can see it was rejected.', confirmLabel: 'Reject', onConfirm: () => decide(t.dataset.id, 'reject') }),
    'review-edit': (t) => openTransactionModal({ id: t.dataset.id, review: true }),
    'drop-tx': (t) => { const item = sentByMe().find((x) => x.id === t.dataset.id); if (!item) return; if (item.status === 'active') item.request = null; else state.transactions = state.transactions.filter((x) => x !== item); saveState(); renderApp(); showToast('Removed.'); },
    'view-all-tx': () => { ui.period = 'month'; location.hash = '#/transactions'; },
    'step-period': (t) => stepPeriod(Number(t.dataset.dir)),
    'review-tab': (t) => { ui.reviewTab = t.dataset.tab; renderApp(); },
    'new-book': () => { els.sidebar.classList.remove('open'); openBookModal(); },
    'inline-toggle': (t) => toggleInline(t),
    'inline-add': (t) => addInline(t),
    'label-tab': (t) => { ui.labelTab = t.dataset.kind; renderApp(); },
    'add-label': () => openLabelModal(),
    'edit-label': (t) => openLabelModal(t.dataset.id),
    'delete-label': (t) => deleteLabel(t.dataset.id),
    'install-app': () => { installApp(); }
  };

  const FORM_HANDLERS = {
    'tx-form': handleTxSubmit,
    'budget-form': handleBudgetSubmit,
    'account-form': handleAccountSubmit,
    'transfer-form': handleTransferSubmit,
    'settings-form': handleSettingsSubmit,
    'label-form': handleLabelSubmit,
    'book-form': handleBookSubmit,
    'names-form': handleNamesSubmit
  };

  function trapFocus(e) {
    const modal = els.modalRoot.querySelector('.modal');
    if (!modal) return;
    const focusables = Array.from(modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!focusables.length) { e.preventDefault(); return; }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !modal.contains(active)) { e.preventDefault(); last.focus(); }
    } else if (active === last || !modal.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  }

  function bindEvents() {
    document.addEventListener('click', (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;
      const skip = target.closest('.skip-link');
      if (skip) {
        e.preventDefault();
        els.main.focus({ preventScroll: true });
        els.main.scrollIntoView({ block: 'start' });
        return;
      }
      if (els.sidebar.classList.contains('open')) {
        if (!els.sidebar.contains(target)) { els.sidebar.classList.remove('open'); e.preventDefault(); return; }
        if (target.closest('a')) els.sidebar.classList.remove('open');
      }
      const trigger = target.closest('[data-action]');
      if (!trigger) return;
      const action = trigger.dataset.action;
      const handler = ACTIONS[action];
      if (!handler) return;
      e.preventDefault();
      handler(trigger);
    });

    document.addEventListener('submit', (e) => {
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      const formId = form.getAttribute('id') || ''; // named controls can shadow form.id
      if (formId === 'confirm-form') {
        e.preventDefault();
        const cb = ui.confirmCallback;
        ui.confirmCallback = null;
        if (typeof cb === 'function') cb();
        else closeModal();
        return;
      }
      const handler = FORM_HANDLERS[formId];
      if (!handler) return;
      e.preventDefault();
      handler(form);
    });

    document.addEventListener('change', (e) => {
      const t = e.target;
      if (!(t instanceof HTMLElement)) return;
      if (t.id === 'tx-period') {
        ui.period = t.value;
        ui.anchor = ui.month === currentMonthKey() ? todayKey() : `${ui.month}-01`;
        renderApp();
      } else if (t.id === 'tx-sort') {
        ui.sort = t.value;
        updateTxResults();
      } else if (t.id === 'user-switch' || t.id === 'book-switch') {
        const book = currentBook();
        if (t.id === 'user-switch') { state.activeUser = t.value; ui.reviewTab = 'in'; state.activeBook = booksForUser().includes(book) ? book : t.value; }
        else state.activeBook = t.value;
        saveState();
        renderApp();
      } else if (t.name === 'bookId' || t.name === 'toBookId') {
        refreshBookFields(t.closest('form'));
      } else if (t.id === 'import-file') {
        const file = t.files && t.files[0];
        t.value = '';
        if (file) handleImportFile(file);
      } else if (t.id === 'budget-category') {
        updateBudgetCategoryHint();
      } else if (t.name === 'theme' && t.closest('#settings-form')) {
        previewTheme(t.value);
      } else if (t.id === 'transfer-from' || t.id === 'transfer-to') {
        ensureDistinctTransferAccounts();
      }
    });

    document.addEventListener('input', (e) => {
      const t = e.target;
      if (!(t instanceof HTMLElement)) return;
      if (t.id === 'tx-search') {
        ui.txSearch = t.value;
        updateTxResults();
      } else if (t.id === 'settings-name') {
        const avatar = document.getElementById('settings-avatar');
        if (avatar) avatar.textContent = initialsOf(t.value);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') els.sidebar.classList.remove('open');
      if (!ui.modalOpen) return;
      if (e.key === 'Enter' && e.target.matches('[data-inline-name]')) {
        e.preventDefault();
        addInline(e.target.parentElement.querySelector('[data-action="inline-add"]'));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      } else if (e.key === 'Tab') {
        trapFocus(e);
      }
    });

    window.addEventListener('hashchange', () => {
      if (!/^#\//.test(location.hash)) return;
      closeModal(false);
      ui.route = getRouteFromHash();
      renderApp();
      window.scrollTo(0, 0);
    });

    const onSchemeChange = () => {
      if (state.settings.theme !== 'system') return;
      applyTheme();
      renderShell();
    };
    if (typeof themeMedia.addEventListener === 'function') themeMedia.addEventListener('change', onSchemeChange);
    else if (typeof themeMedia.addListener === 'function') themeMedia.addListener(onSchemeChange);
  }

  /* ---------- PWA & boot ---------- */
  function setupPWA() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (ui.route === 'settings') renderApp();
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      showToast('CashBook was installed on this device.');
      if (ui.route === 'settings') renderApp();
    });
    const httpLike = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if ('serviceWorker' in navigator && httpLike) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is a progressive enhancement */ });
      });
    }
  }

  function init() {
    applyTheme();
    const rawHash = location.hash.replace(/^#\/?/, '').split('?')[0];
    if (!ROUTES.includes(rawHash)) {
      try { history.replaceState(null, '', '#/overview'); } catch (_) { location.hash = '#/overview'; }
    }
    ui.route = getRouteFromHash();
    bindEvents();
    renderApp();
    setupPWA();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
