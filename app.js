'use strict';

/* ---------- Storage ---------- */

const Store = {
  goals() {
    return JSON.parse(localStorage.getItem('dg_goals') || '[]');
  },
  saveGoals(goals) {
    localStorage.setItem('dg_goals', JSON.stringify(goals));
  },
  data() {
    return JSON.parse(localStorage.getItem('dg_data') || '{}');
  },
  saveData(data) {
    localStorage.setItem('dg_data', JSON.stringify(data));
  },
  config() {
    return JSON.parse(localStorage.getItem('dg_config') || '{}');
  },
  saveConfig(cfg) {
    localStorage.setItem('dg_config', JSON.stringify(cfg));
  },
};

function uid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2);
}

function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function todayKey() {
  return dateKey(new Date());
}

function prettyDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const today = todayKey();
  const yest = dateKey(new Date(Date.now() - 86400000));
  if (key === today) return 'Today';
  if (key === yest) return 'Yesterday';
  return dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

/* ---------- Default goals (matches the user's existing tracker) ---------- */

const DEFAULT_GOALS = [
  { label: 'Workout?', type: 'bool' },
  { label: 'Movie/Show', type: 'bool' },
  { label: 'Write?', type: 'bool' },
  { label: 'Read?', type: 'bool' },
  { label: 'Cook?', type: 'bool' },
  { label: 'Social?', type: 'bool' },
  { label: 'Pictures?', type: 'bool' },
  { label: 'Drinks', type: 'number' },
  { label: 'Album(Music)', type: 'bool' },
  { label: '1SED', type: 'bool' },
  { label: 'Kids', type: 'bool' },
  { label: 'Hobby', type: 'bool' },
  { label: 'Make Bed', type: 'bool' },
];

function seedGoalsIfEmpty() {
  if (goals.length > 0) return;
  goals = DEFAULT_GOALS.map((g, i) => ({
    id: g.label,
    label: g.label,
    type: g.type,
    active: true,
    order: i,
    createdAt: Date.now(),
  }));
  Store.saveGoals(goals);
}

/* ---------- App State ---------- */

let goals = Store.goals();
let data = Store.data();
let config = Store.config();

seedGoalsIfEmpty();

function getDay(key) {
  if (!data[key]) data[key] = { weight: null, bpSys: null, bpDia: null, notes: '', values: {} };
  const d = data[key];
  if (!d.values) d.values = {};
  if (d.bpSys === undefined) d.bpSys = null;
  if (d.bpDia === undefined) d.bpDia = null;
  if (d.notes === undefined) d.notes = '';
  return d;
}

function persistAndSync() {
  Store.saveGoals(goals);
  Store.saveData(data);
  scheduleSync();
}

/* ---------- Streaks ---------- */

function streakFor(goalId) {
  let streak = 0;
  let cursor = new Date();
  const todayDay = data[todayKey()];
  if (!todayDay || todayDay.values[goalId] !== true) {
    cursor = new Date(Date.now() - 86400000);
  }
  for (;;) {
    const key = dateKey(cursor);
    const day = data[key];
    if (day && day.values[goalId] === true) {
      streak++;
      cursor = new Date(cursor.getTime() - 86400000);
    } else {
      break;
    }
  }
  return streak;
}

/* ---------- Rendering: Today ---------- */

const goalsListEl = document.getElementById('goalsList');
const emptyStateEl = document.getElementById('emptyState');
const weightInputEl = document.getElementById('weightInput');
const bpSysInputEl = document.getElementById('bpSysInput');
const bpDiaInputEl = document.getElementById('bpDiaInput');
const notesInputEl = document.getElementById('notesInput');
const dateHeadingEl = document.getElementById('dateHeading');

function renderToday() {
  dateHeadingEl.textContent = prettyDate(todayKey());
  const day = getDay(todayKey());
  weightInputEl.value = day.weight != null ? day.weight : '';
  bpSysInputEl.value = day.bpSys != null ? day.bpSys : '';
  bpDiaInputEl.value = day.bpDia != null ? day.bpDia : '';
  notesInputEl.value = day.notes || '';

  const active = goals.filter(g => g.active !== false);
  goalsListEl.innerHTML = '';
  emptyStateEl.classList.toggle('hidden', active.length > 0);

  active.forEach(goal => {
    const item = document.createElement('div');
    item.className = 'goal-item';

    const main = document.createElement('div');
    main.className = 'goal-main';
    const label = document.createElement('div');
    label.className = 'goal-label';
    label.textContent = goal.label;
    main.appendChild(label);

    if (goal.type === 'bool') {
      const streak = streakFor(goal.id);
      const done = day.values[goal.id] === true;
      item.classList.toggle('done', done);
      if (streak > 0) {
        const s = document.createElement('div');
        s.className = 'goal-streak';
        s.textContent = `🔥 ${streak} day streak`;
        main.appendChild(s);
      }
      item.appendChild(main);

      const toggle = document.createElement('button');
      toggle.className = 'check-toggle' + (done ? ' checked' : '');
      toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 20.6 7.4 19.2 6z"/></svg>';
      toggle.addEventListener('click', () => {
        const d = getDay(todayKey());
        d.values[goal.id] = !done;
        persistAndSync();
        renderToday();
      });
      item.appendChild(toggle);
    } else {
      const target = goal.target || 0;
      const value = Number(day.values[goal.id] || 0);
      const met = target > 0 && value >= target;
      const unit = goal.unit ? ` ${goal.unit}` : '';
      const meta = document.createElement('div');
      meta.className = 'goal-manage-meta';
      meta.textContent = target ? `Goal: ${target}${unit}` : '';
      if (target) main.appendChild(meta);
      item.appendChild(main);

      const wrap = document.createElement('div');
      wrap.style.flex = '1';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.alignItems = 'flex-end';
      wrap.style.gap = '4px';

      const control = document.createElement('div');
      control.className = 'number-control';

      const minus = document.createElement('button');
      minus.textContent = '−';
      minus.addEventListener('click', () => {
        const d = getDay(todayKey());
        d.values[goal.id] = Math.max(0, Number(d.values[goal.id] || 0) - 1);
        persistAndSync();
        renderToday();
      });

      const valEl = document.createElement('span');
      valEl.className = 'number-value' + (met ? ' met' : '');
      valEl.textContent = target ? `${value}/${target}` : `${value}`;

      const plus = document.createElement('button');
      plus.textContent = '+';
      plus.addEventListener('click', () => {
        const d = getDay(todayKey());
        d.values[goal.id] = Number(d.values[goal.id] || 0) + 1;
        persistAndSync();
        renderToday();
      });

      control.appendChild(minus);
      control.appendChild(valEl);
      control.appendChild(plus);
      wrap.appendChild(control);

      if (target > 0) {
        const barBg = document.createElement('div');
        barBg.className = 'progress-bar-bg';
        barBg.style.width = '100px';
        const barFill = document.createElement('div');
        barFill.className = 'progress-bar-fill';
        barFill.style.width = Math.min(100, (value / target) * 100) + '%';
        barBg.appendChild(barFill);
        wrap.appendChild(barBg);
      }

      item.appendChild(wrap);
    }

    goalsListEl.appendChild(item);
  });
}

weightInputEl.addEventListener('input', () => {
  const d = getDay(todayKey());
  const v = weightInputEl.value;
  d.weight = v === '' ? null : Number(v);
  persistAndSync();
});

bpSysInputEl.addEventListener('input', () => {
  const d = getDay(todayKey());
  const v = bpSysInputEl.value;
  d.bpSys = v === '' ? null : Number(v);
  persistAndSync();
});

bpDiaInputEl.addEventListener('input', () => {
  const d = getDay(todayKey());
  const v = bpDiaInputEl.value;
  d.bpDia = v === '' ? null : Number(v);
  persistAndSync();
});

notesInputEl.addEventListener('input', () => {
  const d = getDay(todayKey());
  d.notes = notesInputEl.value;
  persistAndSync();
});

document.getElementById('emptyAddGoalBtn').addEventListener('click', () => openGoalModal());

/* ---------- Rendering: History ---------- */

function renderHistory() {
  const list = document.getElementById('historyList');
  list.innerHTML = '';
  const keys = Object.keys(data).sort().reverse().slice(0, 21);
  const active = goals.filter(g => g.active !== false && g.type === 'bool');

  keys.forEach(key => {
    const day = data[key];
    const row = document.createElement('div');
    row.className = 'history-row';

    const left = document.createElement('div');
    const dateEl = document.createElement('div');
    dateEl.className = 'history-date';
    dateEl.textContent = prettyDate(key);
    left.appendChild(dateEl);

    if (active.length) {
      const doneCount = active.filter(g => day.values[g.id] === true).length;
      const meta = document.createElement('div');
      meta.className = 'history-meta';
      meta.textContent = `${doneCount}/${active.length} goals`;
      left.appendChild(meta);
    }

    row.appendChild(left);

    const right = document.createElement('div');
    right.style.textAlign = 'right';
    if (day.weight != null) {
      const w = document.createElement('div');
      w.className = 'history-meta';
      w.textContent = `${day.weight} lbs`;
      right.appendChild(w);
    }
    if (day.bpSys != null && day.bpDia != null) {
      const bp = document.createElement('div');
      bp.className = 'history-meta';
      bp.textContent = `${day.bpSys}/${day.bpDia} BP`;
      right.appendChild(bp);
    }
    row.appendChild(right);

    list.appendChild(row);
  });

  renderWeightChart();
  renderBPChart();
  renderYesChart();
}

function renderWeightChart() {
  const wrap = document.getElementById('weightChart');
  const keys = Object.keys(data).sort().filter(k => data[k].weight != null).slice(-30);

  if (keys.length < 2) {
    wrap.innerHTML = '<p style="color:var(--text-dim);font-size:13px;margin:0;">Log your weight on a few days to see a trend.</p>';
    return;
  }

  const values = keys.map(k => data[k].weight);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const w = 320, h = 120, pad = 10;

  const points = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (v - min) / range) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  wrap.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <polyline points="${points.join(' ')}" fill="none" stroke="#4f7cff" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </svg>
    <div style="display:flex;justify-content:space-between;color:var(--text-dim);font-size:12px;margin-top:6px;">
      <span>${prettyDate(keys[0])}</span>
      <span>${min}–${max} lbs</span>
      <span>${prettyDate(keys[keys.length - 1])}</span>
    </div>`;
}

function renderBPChart() {
  const wrap = document.getElementById('bpChart');
  const keys = Object.keys(data).sort().filter(k => data[k].bpSys != null && data[k].bpDia != null).slice(-30);

  if (keys.length < 2) {
    wrap.innerHTML = '<p style="color:var(--text-dim);font-size:13px;margin:0;">Log blood pressure on a few days to see a trend.</p>';
    return;
  }

  const sysValues = keys.map(k => data[k].bpSys);
  const diaValues = keys.map(k => data[k].bpDia);
  const min = Math.min(...sysValues, ...diaValues);
  const max = Math.max(...sysValues, ...diaValues);
  const range = max - min || 1;
  const w = 320, h = 120, pad = 10;

  function toPoints(values) {
    return values.map((v, i) => {
      const x = pad + (i / (values.length - 1)) * (w - pad * 2);
      const y = pad + (1 - (v - min) / range) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
  }

  wrap.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <polyline points="${toPoints(sysValues)}" fill="none" stroke="#f87171" stroke-width="2" vector-effect="non-scaling-stroke"/>
      <polyline points="${toPoints(diaValues)}" fill="none" stroke="#34d399" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </svg>
    <div style="display:flex;gap:14px;margin-top:6px;">
      <span style="display:flex;align-items:center;gap:4px;font-size:12px;color:var(--text-dim);"><span style="width:8px;height:8px;border-radius:50%;background:#f87171;display:inline-block;"></span>Systolic</span>
      <span style="display:flex;align-items:center;gap:4px;font-size:12px;color:var(--text-dim);"><span style="width:8px;height:8px;border-radius:50%;background:#34d399;display:inline-block;"></span>Diastolic</span>
    </div>
    <div style="display:flex;justify-content:space-between;color:var(--text-dim);font-size:12px;margin-top:4px;">
      <span>${prettyDate(keys[0])}</span>
      <span>${min}–${max}</span>
      <span>${prettyDate(keys[keys.length - 1])}</span>
    </div>`;
}

function dailyYesCount(day) {
  return goals.filter(g => g.type === 'bool').reduce((sum, g) => sum + (day.values[g.id] === true ? 1 : 0), 0);
}

function renderYesChart() {
  const wrap = document.getElementById('yesChart');
  const allKeys = Object.keys(data).sort().filter(k => Object.keys(data[k].values || {}).length > 0);
  const totalYeses = allKeys.reduce((sum, k) => sum + dailyYesCount(getDay(k)), 0);
  const totalLine = `<p style="font-size:13px;color:var(--text-dim);margin:8px 0 0;">Total yeses so far: <strong style="color:var(--text);">${totalYeses}</strong></p>`;

  const keys = allKeys.slice(-30);
  if (keys.length < 2) {
    wrap.innerHTML = '<p style="color:var(--text-dim);font-size:13px;margin:0;">Log a few days to see a trend.</p>' + totalLine;
    return;
  }

  const values = keys.map(k => dailyYesCount(getDay(k)));
  const max = Math.max(...values, 1);
  const w = 320, h = 120, pad = 10;

  const points = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (w - pad * 2);
    const y = pad + (1 - v / max) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  wrap.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <polyline points="${points.join(' ')}" fill="none" stroke="#4f7cff" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </svg>
    <div style="display:flex;justify-content:space-between;color:var(--text-dim);font-size:12px;margin-top:6px;">
      <span>${prettyDate(keys[0])}</span>
      <span>0–${max} yeses/day</span>
      <span>${prettyDate(keys[keys.length - 1])}</span>
    </div>` + totalLine;
}

/* ---------- Rendering: Goals management ---------- */

function renderGoalsManage() {
  const list = document.getElementById('goalsManageList');
  list.innerHTML = '';
  const active = goals.filter(g => g.active !== false);

  active.forEach(goal => {
    const row = document.createElement('div');
    row.className = 'goal-manage-row';
    row.addEventListener('click', () => openGoalModal(goal));

    const left = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'goal-label';
    name.textContent = goal.label;
    left.appendChild(name);

    const meta = document.createElement('div');
    meta.className = 'goal-manage-meta';
    meta.textContent = goal.type === 'bool' ? 'Yes / No' : `Numeric${goal.target ? ` · target ${goal.target}${goal.unit ? ' ' + goal.unit : ''}` : ''}`;
    left.appendChild(meta);

    row.appendChild(left);
    row.innerHTML += '<span style="color:var(--text-dim)">›</span>';
    list.appendChild(row);
  });
}

/* ---------- Goal Modal ---------- */

const goalModal = document.getElementById('goalModal');
const goalLabelInput = document.getElementById('goalLabelInput');
const goalTargetInput = document.getElementById('goalTargetInput');
const goalUnitInput = document.getElementById('goalUnitInput');
const numberFields = document.getElementById('numberFields');
const deleteGoalBtn = document.getElementById('deleteGoalBtn');
const goalModalTitle = document.getElementById('goalModalTitle');
let editingGoalId = null;
let selectedType = 'bool';

function openGoalModal(goal) {
  editingGoalId = goal ? goal.id : null;
  goalModalTitle.textContent = goal ? 'Edit Goal' : 'Add Goal';
  goalLabelInput.value = goal ? goal.label : '';
  selectedType = goal ? goal.type : 'bool';
  goalTargetInput.value = goal && goal.target ? goal.target : '';
  goalUnitInput.value = goal && goal.unit ? goal.unit : '';
  updateTypeUI();
  deleteGoalBtn.classList.toggle('hidden', !goal);
  goalModal.classList.remove('hidden');
  goalLabelInput.focus();
}

function closeGoalModal() {
  goalModal.classList.add('hidden');
}

function updateTypeUI() {
  document.querySelectorAll('#goalTypeSegmented .seg-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.type === selectedType);
  });
  numberFields.classList.toggle('hidden', selectedType !== 'number');
}

document.querySelectorAll('#goalTypeSegmented .seg-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    selectedType = btn.dataset.type;
    updateTypeUI();
  });
});

document.getElementById('cancelGoalBtn').addEventListener('click', closeGoalModal);
document.getElementById('addGoalBtn').addEventListener('click', () => openGoalModal());

document.getElementById('saveGoalBtn').addEventListener('click', () => {
  const label = goalLabelInput.value.trim();
  if (!label) { goalLabelInput.focus(); return; }

  if (editingGoalId) {
    const g = goals.find(x => x.id === editingGoalId);
    g.label = label;
    g.type = selectedType;
    g.target = selectedType === 'number' ? Number(goalTargetInput.value || 0) : undefined;
    g.unit = selectedType === 'number' ? goalUnitInput.value.trim() : undefined;
  } else {
    goals.push({
      id: uid(),
      label,
      type: selectedType,
      target: selectedType === 'number' ? Number(goalTargetInput.value || 0) : undefined,
      unit: selectedType === 'number' ? goalUnitInput.value.trim() : undefined,
      active: true,
      order: goals.length,
      createdAt: Date.now(),
    });
  }

  persistAndSync();
  closeGoalModal();
  renderAll();
});

deleteGoalBtn.addEventListener('click', () => {
  if (!editingGoalId) return;
  const g = goals.find(x => x.id === editingGoalId);
  if (g) g.active = false;
  persistAndSync();
  closeGoalModal();
  renderAll();
});

/* ---------- Tabs ---------- */

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('view-' + btn.dataset.tab).classList.add('active');
    if (btn.dataset.tab === 'history') renderHistory();
    if (btn.dataset.tab === 'goals') renderGoalsManage();
  });
});

document.getElementById('accountBtn').addEventListener('click', () => {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelector('.tab-btn[data-tab="goals"]').classList.add('active');
  document.getElementById('view-goals').classList.add('active');
  renderGoalsManage();
});

function renderAll() {
  renderToday();
}

/* ---------- Toast ---------- */

let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2500);
}

/* ---------- Google Sheets Sync ----------
   The target tab is treated as a grid the user also edits by hand:
   Column 1 = question/field label (row), each subsequent column = one date.
   Sync reads the whole grid, merges in local changes for dates that have
   data, and writes the whole grid back — so hand-entered history is never
   touched except for the exact cells being updated.
*/

const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';
let accessToken = null;
let tokenClient = null;
let syncTimer = null;
let googleReady = false;

const clientIdInput = document.getElementById('clientIdInput');
const sheetIdInput = document.getElementById('sheetIdInput');
const tabNameInput = document.getElementById('tabNameInput');
const syncStatusEl = document.getElementById('syncStatus');
const openSheetLink = document.getElementById('openSheetLink');
const connectBtn = document.getElementById('connectBtn');

clientIdInput.value = config.clientId || '';
sheetIdInput.value = config.sheetId || '';
tabNameInput.value = config.tabName || '';
updateSyncUI();

function updateSyncUI() {
  if (config.sheetId) {
    openSheetLink.href = `https://docs.google.com/spreadsheets/d/${config.sheetId}/edit`;
    openSheetLink.classList.remove('hidden');
  } else {
    openSheetLink.classList.add('hidden');
  }
  if (accessToken) {
    syncStatusEl.textContent = 'Connected — syncing to Google Sheets';
    syncStatusEl.classList.add('connected');
    connectBtn.textContent = 'Reconnect';
  } else {
    syncStatusEl.textContent = 'Not connected';
    syncStatusEl.classList.remove('connected');
    connectBtn.textContent = 'Connect Google Account';
  }
}

document.getElementById('saveConfigBtn').addEventListener('click', () => {
  config.clientId = clientIdInput.value.trim();
  config.sheetId = sheetIdInput.value.trim();
  config.tabName = tabNameInput.value.trim();
  Store.saveConfig(config);
  updateSyncUI();
  toast('Settings saved');
});

function initTokenClient() {
  if (!config.clientId || !window.google || !google.accounts) return null;
  return google.accounts.oauth2.initTokenClient({
    client_id: config.clientId,
    scope: SHEETS_SCOPE,
    callback: async (resp) => {
      if (resp.error) {
        toast('Google sign-in failed');
        return;
      }
      accessToken = resp.access_token;
      updateSyncUI();
      toast('Connected to Google');
      await bootstrapSync();
    },
  });
}

window.addEventListener('load', () => {
  const check = setInterval(() => {
    if (window.google && google.accounts) {
      googleReady = true;
      clearInterval(check);
    }
  }, 300);
});

connectBtn.addEventListener('click', () => {
  if (!config.clientId || !config.sheetId || !config.tabName) {
    toast('Enter Client ID, Spreadsheet ID, and Tab name first');
    return;
  }
  if (!googleReady) {
    toast('Still loading Google sign-in… try again in a moment');
    return;
  }
  tokenClient = initTokenClient();
  if (tokenClient) tokenClient.requestAccessToken({ prompt: '' });
});

function scheduleSync() {
  if (!accessToken || !config.sheetId || !config.tabName) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => pushGrid().catch((e) => { console.error(e); toast('Sync failed'); }), 1500);
}

async function sheetsFetch(path, options = {}) {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${config.sheetId}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Sheets API ${res.status}: ${body}`);
  }
  return res.status === 204 ? null : res.json();
}

function colLetter(index) {
  let n = index + 1;
  let s = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function sheetDateLabel(key) {
  const [y, m, d] = key.split('-').map(Number);
  return `${m}/${d}/${String(y).slice(2)}`;
}

function parseSheetDate(str) {
  const m = String(str || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) return null;
  let [, mo, da, yr] = m;
  yr = yr.length === 2 ? '20' + yr : yr;
  return `${yr}-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`;
}

async function ensureTabExists() {
  const meta = await sheetsFetch('?fields=sheets.properties.title');
  const titles = (meta.sheets || []).map(s => s.properties.title);
  if (!titles.includes(config.tabName)) {
    await sheetsFetch(':batchUpdate', {
      method: 'POST',
      body: JSON.stringify({ requests: [{ addSheet: { properties: { title: config.tabName } } }] }),
    });
  }
}

async function fetchGrid() {
  const range = `'${config.tabName}'!A1:ZZ2000`;
  const res = await sheetsFetch(`/values/${encodeURIComponent(range)}`);
  return res.values || [];
}

function hasAnyValue(day) {
  if (day.weight != null) return true;
  if (day.bpSys != null || day.bpDia != null) return true;
  if (day.notes) return true;
  return Object.values(day.values || {}).some(v => v !== undefined && v !== null && v !== '');
}

function fieldRowsForSync() {
  const rows = [];
  goals.filter(g => g.active !== false).forEach(g => {
    rows.push({
      label: g.label,
      get: day => {
        const v = day.values[g.id];
        if (v === undefined || v === null || v === '') return '';
        if (g.type === 'bool') return v === true ? 'Y' : 'N';
        return String(v);
      },
      set: (day, cell) => {
        if (g.type === 'bool') {
          const s = cell.trim().toUpperCase();
          if (s === 'Y') day.values[g.id] = true;
          else if (s === 'N') day.values[g.id] = false;
        } else {
          const n = Number(cell);
          if (!isNaN(n)) day.values[g.id] = n;
        }
      },
    });
  });
  rows.push({
    label: 'Weight',
    get: day => (day.weight != null ? String(day.weight) : ''),
    set: (day, cell) => { const n = Number(cell); if (!isNaN(n)) day.weight = n; },
  });
  rows.push({
    label: 'BP',
    get: day => (day.bpSys != null && day.bpDia != null ? `${day.bpSys}-${day.bpDia}` : ''),
    set: (day, cell) => {
      const m = cell.trim().match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) { day.bpSys = Number(m[1]); day.bpDia = Number(m[2]); }
    },
  });
  rows.push({
    label: 'Other',
    get: day => day.notes || '',
    set: (day, cell) => { day.notes = cell; },
  });
  return rows;
}

async function pushGrid() {
  await ensureTabExists();
  const grid = await fetchGrid();

  if (grid.length === 0) grid.push(['Column 1']);
  const header = grid[0];
  if (!header[0]) header[0] = 'Column 1';

  const dateCol = {};
  for (let c = 1; c < header.length; c++) {
    const key = parseSheetDate(header[c]);
    if (key) dateCol[key] = c;
  }

  const rowByLabel = {};
  for (let r = 1; r < grid.length; r++) {
    const label = (grid[r][0] || '').trim();
    if (label) rowByLabel[label] = r;
  }

  const fieldRows = fieldRowsForSync();
  fieldRows.forEach(f => {
    if (!(f.label in rowByLabel)) {
      grid.push([f.label]);
      rowByLabel[f.label] = grid.length - 1;
    }
  });

  const dateKeys = Object.keys(data).filter(k => hasAnyValue(getDay(k)));
  dateKeys.forEach(key => {
    if (!(key in dateCol)) {
      header.push(sheetDateLabel(key));
      dateCol[key] = header.length - 1;
    }
  });

  const width = header.length;
  for (let r = 0; r < grid.length; r++) {
    while (grid[r].length < width) grid[r].push('');
  }

  dateKeys.forEach(key => {
    const day = getDay(key);
    const c = dateCol[key];
    fieldRows.forEach(f => {
      const r = rowByLabel[f.label];
      const val = f.get(day);
      if (val !== '') grid[r][c] = val;
    });
  });

  const range = `'${config.tabName}'!A1:${colLetter(width - 1)}${grid.length}`;
  await sheetsFetch(`/values/${encodeURIComponent(range)}?valueInputOption=RAW`, {
    method: 'PUT',
    body: JSON.stringify({ values: grid }),
  });
}

async function pullGrid() {
  await ensureTabExists();
  const grid = await fetchGrid();
  if (grid.length < 2) return {};

  const header = grid[0];
  const rowByLabel = {};
  for (let r = 1; r < grid.length; r++) {
    const label = (grid[r][0] || '').trim();
    if (label) rowByLabel[label] = r;
  }

  const fieldRows = fieldRowsForSync();
  const imported = {};

  for (let c = 1; c < header.length; c++) {
    const key = parseSheetDate(header[c]);
    if (!key) continue;
    const day = { weight: null, bpSys: null, bpDia: null, notes: '', values: {} };
    fieldRows.forEach(f => {
      const r = rowByLabel[f.label];
      if (r === undefined) return;
      const cell = (grid[r][c] || '').trim();
      if (cell) f.set(day, cell);
    });
    imported[key] = day;
  }
  return imported;
}

async function bootstrapSync() {
  try {
    const localEmpty = Object.keys(data).length === 0;
    if (localEmpty) {
      const imported = await pullGrid();
      if (Object.keys(imported).length) {
        data = imported;
        Store.saveData(data);
        renderAll();
        toast(`Restored ${Object.keys(imported).length} days from Google Sheets`);
        return;
      }
    }
    await pushGrid();
    toast('Synced to Google Sheets');
  } catch (e) {
    console.error(e);
    toast('Sync failed — check Client ID / Spreadsheet ID / Tab name');
  }
}

/* ---------- Service Worker ---------- */

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  });
}

/* ---------- Init ---------- */

renderAll();
