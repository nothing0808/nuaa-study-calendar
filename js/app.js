import { ICONS } from './icons.js';
import {
  PLAN_END,
  PLAN_START,
  RUANKAO_MODES,
  SUBJECTS,
  SUBJECT_ORDER,
  WEEKDAY_CN,
  addDays,
  diffDays,
  formatDate,
  generatePresetTasks,
  getDailyBudget,
  getWeekday,
  isInExamWeek,
  isWinterBreak,
  parseDate,
  postponeTasksToSmartSlots
} from './schedule-engine.js';
import {
  createDefaultState,
  exportStateJson,
  loadState,
  parseImportedJson,
  saveState,
  switchRuankaoMode
} from './storage.js';

// ===== 应用全局状态 =====
let state = loadState();

function getInitialSelectedDate() {
  const todayStr = formatDate(new Date());
  if (todayStr >= PLAN_START && todayStr <= PLAN_END) return todayStr;
  return PLAN_START;
}

const ui = {
  tab: 'calendar',        // calendar | progress | flex | backup
  calView: 'day',         // day | week | month
  selectedDate: getInitialSelectedDate(),
  subjectFilter: 'all',
  editingTaskId: null,
  deferredInstallPrompt: null
};

const TABS = [
  { id: 'calendar', label: '日历', icon: ICONS.calendar },
  { id: 'progress', label: '倒计时', icon: ICONS.target },
  { id: 'flex', label: '灵活调度', icon: ICONS.sliders },
  { id: 'backup', label: '备份与PWA', icon: ICONS.settings }
];

// ===== DOM 引用 =====
const $main = document.getElementById('main-content');
const $desktopNav = document.getElementById('desktop-nav');
const $mobileNav = document.getElementById('mobile-nav');
const $topbarTitle = document.getElementById('topbar-title');
const $topbarBadge = document.getElementById('topbar-mode-badge');
const $btnTheme = document.getElementById('btn-theme');
const $btnAdd = document.getElementById('btn-add-task');
const $iconPlusTop = document.getElementById('icon-plus-top');
const $railGpa = document.getElementById('rail-gpa-badge');
const $dialog = document.getElementById('task-dialog');
const $taskForm = document.getElementById('task-form');
const $btnCloseDialog = document.getElementById('btn-close-dialog');
const $btnCancelDialog = document.getElementById('btn-cancel-dialog');
const $toast = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  $toast.textContent = msg;
  $toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $toast.classList.remove('show'), 2400);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.settings.theme);
  $btnTheme.innerHTML = state.settings.theme === 'dark' ? ICONS.sun : ICONS.moon;
}

function getSubjectStyle(subjectId) {
  const s = SUBJECTS[subjectId] || SUBJECTS.gpa;
  return `color:${s.color};background:${s.color}18;`;
}

function getFilteredTasks(list) {
  if (ui.subjectFilter === 'all') return list;
  return list.filter((t) => t.subject === ui.subjectFilter);
}

function getTasksForDate(dateStr, applyFilter = true) {
  const raw = state.tasks.filter((t) => t.date === dateStr);
  return applyFilter ? getFilteredTasks(raw) : raw;
}

function getWeekDates(anchorDateStr) {
  // 以周一为一周起始
  const wd = getWeekday(anchorDateStr);
  const offsetToMon = wd === 0 ? -6 : 1 - wd;
  const mon = addDays(anchorDateStr, offsetToMon);
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}

function getDateModeBadge(dateStr) {
  if (state.settings.restDays.includes(dateStr)) {
    return { text: '临时休息日', cls: 'is-rest' };
  }
  if (isInExamWeek(dateStr, state.settings.examWeek)) {
    return { text: '考试周减负', cls: 'is-warn' };
  }
  if (isWinterBreak(dateStr)) {
    return { text: '寒假专注', cls: '' };
  }
  return { text: '开学保GPA', cls: '' };
}

function renderNav() {
  const navHtml = TABS.map(
    (t) => `<button type="button" class="nav-item ${ui.tab === t.id ? 'active' : ''}" data-nav="${t.id}">
      ${t.icon}
      <span>${t.label}</span>
    </button>`
  ).join('');
  $desktopNav.innerHTML = navHtml;
  $mobileNav.innerHTML = navHtml;

  const badge = getDateModeBadge(ui.selectedDate);
  $topbarBadge.textContent = badge.text;
  $topbarBadge.className = `mode-badge ${badge.cls}`;
  const currentTab = TABS.find((t) => t.id === ui.tab);
  $topbarTitle.textContent = currentTab ? currentTab.label : '备考日历';
  $railGpa.innerHTML = `${ICONS.shield}<span>必修课首次 GPA ≥ 3.3 护航中</span>`;
}

// ===== 视图 1：日历页（日 / 周 / 月） =====
function renderCalendarTab() {
  const filterChips = [
    `<button type="button" class="filter-chip ${ui.subjectFilter === 'all' ? 'active' : ''}" data-filter="all">全部科目</button>`,
    ...SUBJECT_ORDER.map((id) => {
      const s = SUBJECTS[id];
      return `<button type="button" class="filter-chip ${ui.subjectFilter === id ? 'active' : ''}" data-filter="${id}">
        <span class="subject-dot" style="background:${s.color}"></span>
        <span>${s.short}</span>
      </button>`;
    })
  ].join('');

  const anchor = parseDate(ui.selectedDate);
  let periodLabel = `${anchor.getFullYear()}年${anchor.getMonth() + 1}月${anchor.getDate()}日 ${WEEKDAY_CN[anchor.getDay()]}`;
  if (ui.calView === 'week') {
    const wk = getWeekDates(ui.selectedDate);
    periodLabel = `${wk[0].slice(5)} 至 ${wk[6].slice(5)}`;
  } else if (ui.calView === 'month') {
    periodLabel = `${anchor.getFullYear()}年${anchor.getMonth() + 1}月`;
  }

  let bodyHtml = '';
  if (ui.calView === 'day') bodyHtml = renderDayView();
  else if (ui.calView === 'week') bodyHtml = renderWeekView();
  else bodyHtml = renderMonthView();

  // 检查是否处于“2027-01-14 开跑前”提示
  const todayStr = formatDate(new Date());
  let preBanner = '';
  if (todayStr < PLAN_START) {
    const daysToStart = diffDays(todayStr, PLAN_START);
    preBanner = `<div class="alert-banner">${ICONS.calendar}<span>距离 <strong>2027年1月14日</strong> 寒假备考正式开跑还有 <strong class="num">${daysToStart}</strong> 天，已为你定位到开跑首日，所有任务随时可预演修改。</span></div>`;
  }

  return `
    ${preBanner}
    <div class="cal-toolbar">
      <div class="seg-control" role="tablist" aria-label="日历视图切换">
        <button type="button" class="seg-btn ${ui.calView === 'day' ? 'active' : ''}" data-view="day">日</button>
        <button type="button" class="seg-btn ${ui.calView === 'week' ? 'active' : ''}" data-view="week">周</button>
        <button type="button" class="seg-btn ${ui.calView === 'month' ? 'active' : ''}" data-view="month">月</button>
      </div>
      <div class="date-nav-group">
        <button type="button" class="icon-btn" data-shift="-1" aria-label="上一周期">${ICONS.chevronLeft}</button>
        <span class="date-nav-label num">${periodLabel}</span>
        <button type="button" class="icon-btn" data-shift="1" aria-label="下一周期">${ICONS.chevronRight}</button>
        <button type="button" class="secondary-btn" data-action="go-today" style="min-height:34px;padding:0 10px;">起点</button>
      </div>
    </div>
    <div class="filter-strip" aria-label="按科目筛选">${filterChips}</div>
    ${bodyHtml}
  `;
}

function renderTaskCard(task) {
  const s = SUBJECTS[task.subject] || SUBJECTS.gpa;
  const isEditing = ui.editingTaskId === task.id;
  const editBlock = isEditing
    ? `<div class="inline-editor" data-edit-box="${escapeHtml(task.id)}">
        <label class="field">
          <span class="field-label">任务标题</span>
          <input type="text" data-edit-field="title" value="${escapeHtml(task.title)}" />
        </label>
        <div class="field-row">
          <label class="field">
            <span class="field-label">科目</span>
            <select data-edit-field="subject">
              ${SUBJECT_ORDER.map((id) => `<option value="${id}" ${task.subject === id ? 'selected' : ''}>${SUBJECTS[id].short}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span class="field-label">改期至</span>
            <input type="date" data-edit-field="date" value="${task.date}" />
          </label>
        </div>
        <div class="field-row">
          <label class="field">
            <span class="field-label">时长（分钟）</span>
            <input type="number" min="5" max="480" step="5" data-edit-field="minutes" value="${task.minutes}" />
          </label>
          <label class="field">
            <span class="field-label">优先级</span>
            <select data-edit-field="priority">
              <option value="high" ${task.priority === 'high' ? 'selected' : ''}>高</option>
              <option value="normal" ${task.priority === 'normal' ? 'selected' : ''}>中</option>
              <option value="low" ${task.priority === 'low' ? 'selected' : ''}>低</option>
            </select>
          </label>
        </div>
        <label class="field">
          <span class="field-label">备注</span>
          <textarea rows="2" data-edit-field="note">${escapeHtml(task.note || '')}</textarea>
        </label>
        <div class="inline-editor-actions">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="secondary-btn" data-postpone-one-tomorrow="${escapeHtml(task.id)}">${ICONS.forward} 顺延明天</button>
            <button type="button" class="danger-btn" data-delete-task="${escapeHtml(task.id)}">${ICONS.trash} 删除</button>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="ghost-btn" data-cancel-edit="1">收起</button>
            <button type="button" class="primary-btn" data-save-edit="${escapeHtml(task.id)}">保存修改</button>
          </div>
        </div>
      </div>`
    : '';

  return `
    <article class="task-item ${task.done ? 'is-done' : ''}" data-task-id="${escapeHtml(task.id)}">
      <div class="task-row">
        <button type="button" class="check-btn ${task.done ? 'checked' : ''}" data-toggle-done="${escapeHtml(task.id)}" aria-label="${task.done ? '取消完成' : '标记完成'}">
          ${ICONS.check}
        </button>
        <div class="task-main">
          <div class="task-top">
            <span class="subject-tag" style="${getSubjectStyle(task.subject)}">
              <span class="subject-dot" style="background:${s.color}"></span>${s.short}
            </span>
            <span class="task-phase">${escapeHtml(task.phase)}</span>
            <span class="task-mins num">${ICONS.clock} ${task.minutes}m</span>
          </div>
          <div class="task-title">${escapeHtml(task.title)}</div>
          ${task.note ? `<div class="task-note">${escapeHtml(task.note)}</div>` : ''}
        </div>
        <div class="task-row-actions">
          <button type="button" class="mini-icon-btn" data-edit-task="${escapeHtml(task.id)}" aria-label="编辑或改期" title="编辑 / 改期">
            ${ICONS.edit}
          </button>
        </div>
      </div>
      ${editBlock}
    </article>
  `;
}

function renderDayPanelForDate(dateStr) {
  const allDayTasks = getTasksForDate(dateStr, false);
  const shownTasks = getFilteredTasks(allDayTasks);
  const budget = getDailyBudget(dateStr, state.settings);
  const totalMins = allDayTasks.reduce((s, t) => s + t.minutes, 0);
  const doneMins = allDayTasks.filter((t) => t.done).reduce((s, t) => s + t.minutes, 0);
  const undoneCount = allDayTasks.filter((t) => !t.done).length;
  const isRest = state.settings.restDays.includes(dateStr);
  const pct = budget > 0 ? Math.min(100, Math.round((totalMins / budget) * 100)) : (totalMins > 0 ? 100 : 0);
  const overBudget = budget > 0 && totalMins > budget;

  const listHtml = shownTasks.length
    ? `<div class="task-list">${shownTasks.map(renderTaskCard).join('')}</div>`
    : `<div class="empty-state">
        <div class="empty-state-title">${isRest ? '今天已设为临时休息日' : '这一天暂无安排任务'}</div>
        <div class="empty-state-desc">${isRest ? '好好休息或专注专业课与乒协训练，恢复精力再推进。' : '留白正好给必修课复习、团支书工作或吸收顺延任务。'}</div>
        <button type="button" class="secondary-btn" data-action="open-add-for-date">${ICONS.plus} 在这天加一条任务</button>
      </div>`;

  const postponeBar = undoneCount > 0
    ? `<div class="quick-bar">
        <button type="button" class="secondary-btn" data-action="postpone-tomorrow">${ICONS.forward} 未完成(${undoneCount})顺延明天</button>
        <button type="button" class="secondary-btn" data-action="postpone-smart">${ICONS.shuffle} 智能塞入本周空档</button>
      </div>`
    : '';

  return `
    <section class="panel">
      <div class="budget-header">
        <div>
          <div class="budget-title num">${dateStr} ${WEEKDAY_CN[getWeekday(dateStr)]}</div>
          <div class="budget-meta num">完成 ${doneMins} / 已排 ${totalMins}m · 预算 ${budget}m</div>
        </div>
        <button type="button" class="secondary-btn" data-toggle-rest="${dateStr}" style="min-height:32px;padding:0 10px;font-size:0.78rem;">
          ${ICONS.coffee} ${isRest ? '取消休息日' : '设为休息日'}
        </button>
      </div>
      <div class="progress-track">
        <div class="progress-fill ${overBudget ? 'is-over' : (totalMins > 0 && doneMins === totalMins ? 'is-done' : '')}" style="width:${pct}%"></div>
      </div>
      <div class="budget-actions">
        <div class="inline-budget-editor">
          <span>单日预算</span>
          <input type="number" min="0" max="480" step="10" value="${budget}" data-custom-budget="${dateStr}" aria-label="修改当日可用分钟数" />
          <span>分钟</span>
        </div>
        ${overBudget ? `<span style="font-size:0.78rem;color:var(--warn);font-weight:600;">超出今日预算，建议点下方“塞入本周空档”防挤占GPA</span>` : ''}
      </div>
    </section>
    ${listHtml}
    ${postponeBar}
  `;
}

function renderDayView() {
  const wk = getWeekDates(ui.selectedDate);
  const stripHtml = wk.map((d) => {
    const dt = parseDate(d);
    const dayTasks = getTasksForDate(d, true);
    const uniqueSubjs = [...new Set(dayTasks.map((t) => t.subject))].slice(0, 3);
    const isRest = state.settings.restDays.includes(d);
    return `<button type="button" class="day-pill ${d === ui.selectedDate ? 'selected' : ''} ${isRest ? 'is-rest' : ''}" data-select-date="${d}">
      <span class="day-pill-wd">${WEEKDAY_CN[dt.getDay()].slice(1)}</span>
      <span class="day-pill-num num">${dt.getDate()}</span>
      <span class="day-pill-dots">
        ${uniqueSubjs.map((sid) => `<span style="background:${SUBJECTS[sid].color}"></span>`).join('')}
      </span>
    </button>`;
  }).join('');

  return `<div class="week-strip">${stripHtml}</div>${renderDayPanelForDate(ui.selectedDate)}`;
}

function renderWeekView() {
  const wk = getWeekDates(ui.selectedDate);
  const cards = wk.map((d) => {
    const tasks = getTasksForDate(d, true);
    const done = tasks.filter((t) => t.done).length;
    const mins = tasks.reduce((s, t) => s + t.minutes, 0);
    const isRest = state.settings.restDays.includes(d);
    const body = tasks.length
      ? tasks.map((t) => {
          const s = SUBJECTS[t.subject] || SUBJECTS.gpa;
          return `<div class="week-mini-task">
            <button type="button" class="check-btn ${t.done ? 'checked' : ''}" data-toggle-done="${escapeHtml(t.id)}" style="width:20px;height:20px;border-radius:5px;" aria-label="打卡">
              ${ICONS.check}
            </button>
            <span class="subject-dot" style="background:${s.color}"></span>
            <span style="flex:1;min-width:0;${t.done ? 'text-decoration:line-through;color:var(--text-muted);' : ''}">${escapeHtml(t.title)}</span>
            <span class="num" style="font-size:0.74rem;color:var(--text-faint);">${t.minutes}m</span>
          </div>`;
        }).join('')
      : `<div style="font-size:0.8rem;color:var(--text-faint);padding:6px 0;">${isRest ? '休息日' : '无安排'}</div>`;

    return `<section class="week-day-card">
      <div class="week-day-head" data-jump-day="${d}">
        <span class="week-day-title num">${d.slice(5)} ${WEEKDAY_CN[getWeekday(d)]}</span>
        <span class="week-day-sub num">${done}/${tasks.length} · ${mins}m</span>
      </div>
      <div class="week-day-body">${body}</div>
    </section>`;
  }).join('');
  return `<div class="week-grid">${cards}</div>`;
}

function renderMonthView() {
  const dt = parseDate(ui.selectedDate);
  const year = dt.getFullYear();
  const month = dt.getMonth();
  const firstDay = new Date(year, month, 1);
  const firstWd = firstDay.getDay();
  const offset = firstWd === 0 ? 6 : firstWd - 1; // 周一开头
  const gridStart = addDays(formatDate(firstDay), -offset);

  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(gridStart, i);
    const curDt = parseDate(d);
    const inMonth = curDt.getMonth() === month;
    const tasks = getTasksForDate(d, true);
    const dots = [...new Set(tasks.map((t) => t.subject))].slice(0, 4);
    const isRest = state.settings.restDays.includes(d);
    cells.push(`<button type="button" class="month-cell ${inMonth ? '' : 'is-out'} ${d === ui.selectedDate ? 'selected' : ''} ${isRest ? 'is-rest' : ''}" data-select-date="${d}">
      <span class="month-cell-num num">${curDt.getDate()}</span>
      <span class="month-cell-dots">
        ${dots.map((sid) => `<span style="background:${SUBJECTS[sid].color}"></span>`).join('')}
      </span>
    </button>`);
  }

  return `
    <div class="month-weekdays"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
    <div class="month-grid">${cells.join('')}</div>
    ${renderDayPanelForDate(ui.selectedDate)}
  `;
}

// ===== 视图 2：倒计时与进度 =====
function renderProgressTab() {
  const todayStr = formatDate(new Date());
  const totalTasks = state.tasks.length;
  const doneTasks = state.tasks.filter((t) => t.done).length;
  const doneHours = (state.tasks.filter((t) => t.done).reduce((s, t) => s + t.minutes, 0) / 60).toFixed(1);
  const totalPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const cards = SUBJECT_ORDER.map((id) => {
    const s = SUBJECTS[id];
    const subTasks = state.tasks.filter((t) => t.subject === id);
    const subDone = subTasks.filter((t) => t.done).length;
    const subPct = subTasks.length ? Math.round((subDone / subTasks.length) * 100) : 0;
    const subHours = (subTasks.reduce((acc, t) => acc + t.minutes, 0) / 60).toFixed(1);
    const examDate = state.settings.examDates[id] || s.defaultExamDate;
    const remain = diffDays(todayStr, examDate);
    const displayName = id === 'ruankao' ? RUANKAO_MODES[state.settings.ruankaoMode].examTitle : s.fullName;

    return `<article class="exam-card">
      <div class="exam-card-head">
        <div>
          <span class="subject-tag" style="${getSubjectStyle(id)}"><span class="subject-dot" style="background:${s.color}"></span>${s.short}</span>
          <div style="font-weight:700;font-size:0.96rem;margin-top:6px;">${escapeHtml(displayName)}</div>
          <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;">${escapeHtml(s.note)}</div>
        </div>
        <div class="exam-days num" style="color:${s.color}">
          ${remain >= 0 ? `${remain}天` : '已过'}
          <span class="exam-days-label">${remain >= 0 ? '距目标日' : examDate}</span>
        </div>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width:${subPct}%;background:${s.color}"></div>
      </div>
      <div class="exam-stats num">
        <span>已完成 ${subDone} / ${subTasks.length} 项（${subPct}%）</span>
        <span>计划总投入 ${subHours} 小时</span>
      </div>
      <div class="exam-date-edit">
        <span>目标考期（可随时按官网改准）</span>
        <input type="date" value="${examDate}" data-exam-date="${id}" aria-label="${s.short}目标考期" />
      </div>
    </article>`;
  }).join('');

  return `
    <section class="panel">
      <div class="budget-header">
        <div>
          <div class="section-title" style="margin-bottom:2px;">总备考进度</div>
          <div class="budget-meta num">累计打卡 ${doneTasks} / ${totalTasks} 项（${totalPct}%）· 已投入 ${doneHours} 小时</div>
        </div>
      </div>
      <div class="progress-track">
        <div class="progress-fill is-done" style="width:${totalPct}%"></div>
      </div>
    </section>
    <div class="countdown-grid">${cards}</div>
  `;
}

// ===== 视图 3：灵活调度中心 =====
function renderFlexTab() {
  const rkOptions = Object.values(RUANKAO_MODES).map((m) => `
    <label class="radio-option ${state.settings.ruankaoMode === m.id ? 'selected' : ''}">
      <input type="radio" name="ruankaoMode" value="${m.id}" ${state.settings.ruankaoMode === m.id ? 'checked' : ''} />
      <div>
        <div class="radio-label">${escapeHtml(m.label)}</div>
        <div class="radio-desc">${escapeHtml(m.desc)}</div>
      </div>
    </label>
  `).join('');

  const restChips = state.settings.restDays.length
    ? state.settings.restDays.sort().map((d) => `
        <span class="rest-chip num">
          <span>${d} (${WEEKDAY_CN[getWeekday(d)]})</span>
          <button type="button" data-remove-rest="${d}" aria-label="移除休息日">×</button>
        </span>
      `).join('')
    : `<span style="font-size:0.8rem;color:var(--text-faint);">暂未设置临时休息日</span>`;

  const todayStr = formatDate(new Date());
  const overdueCount = state.tasks.filter((t) => !t.done && t.date < todayStr).length;

  return `
    <section class="panel">
      <h2 class="section-title">软考 2027 排期灵活开关</h2>
      <p class="section-desc">2027年3月初上 ruankao.org.cn 核查排期后，可在此一键切换方案：保留已打卡记录，自动更新未完成的软考预置任务与倒计时。</p>
      <div class="radio-stack">${rkOptions}</div>
    </section>

    <section class="panel">
      <h2 class="section-title">考试周减负模式（护航 GPA ≥ 3.3）</h2>
      <p class="section-desc">开启后，指定区间内每日可用预算自动降载至 45%，并高亮提醒减少课外任务，全力保大一必修课首次修读绩点。</p>
      <div class="switch-row">
        <span style="font-weight:600;font-size:0.9rem;">启用考试周减负</span>
        <input type="checkbox" id="chk-exam-week" ${state.settings.examWeek.enabled ? 'checked' : ''} style="width:20px;height:20px;" />
      </div>
      <div class="field-row">
        <label class="field">
          <span class="field-label">减负开始日期</span>
          <input type="date" id="inp-ew-start" value="${state.settings.examWeek.start}" />
        </label>
        <label class="field">
          <span class="field-label">减负结束日期</span>
          <input type="date" id="inp-ew-end" value="${state.settings.examWeek.end}" />
        </label>
      </div>
    </section>

    <section class="panel">
      <h2 class="section-title">寒假 / 开学两套每日时长预算</h2>
      <p class="section-desc">决定超负荷提醒阈值与“智能塞入本周空档”的容量判断（3月1日起自动切入开学保GPA节奏）。</p>
      <div class="field-row" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr));">
        <label class="field">
          <span class="field-label">寒假每日（分）</span>
          <input type="number" id="inp-winter-min" min="30" max="480" step="10" value="${state.settings.winterDailyMinutes}" />
        </label>
        <label class="field">
          <span class="field-label">开学工作日（分）</span>
          <input type="number" id="inp-sem-wd-min" min="20" max="300" step="10" value="${state.settings.semesterWeekdayMinutes}" />
        </label>
        <label class="field">
          <span class="field-label">开学周末（分）</span>
          <input type="number" id="inp-sem-we-min" min="30" max="360" step="10" value="${state.settings.semesterWeekendMinutes}" />
        </label>
      </div>
      <div style="margin-top:10px;">
        <button type="button" class="primary-btn" data-action="save-budgets">保存预算设置</button>
      </div>
    </section>

    <section class="panel">
      <h2 class="section-title">临时休息日 & 逾期任务救援</h2>
      <p class="section-desc">遇到团日活动、乒协比赛或累了想休息，把当天设为休息日并自动把任务平滑移入本周空档。</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <input type="date" id="inp-rest-date" value="${ui.selectedDate}" style="height:38px;padding:0 10px;border:1px solid var(--border-strong);border-radius:8px;background:var(--surface);" />
        <button type="button" class="secondary-btn" data-action="add-rest-day">${ICONS.coffee} 设为休息日并顺延任务</button>
      </div>
      <div class="chip-list">${restChips}</div>
      <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <span style="font-size:0.84rem;color:var(--text-muted);">历史逾期未完成任务：<strong class="num">${overdueCount}</strong> 项</span>
        <button type="button" class="secondary-btn" data-action="rescue-overdue" ${overdueCount === 0 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>
          ${ICONS.shuffle} 一键均摊至未来7天
        </button>
      </div>
    </section>
  `;
}

// ===== 视图 4：备份、PWA 与重置 =====
function renderBackupTab() {
  const isOnline = navigator.onLine;
  const swReady = 'serviceWorker' in navigator;

  return `
    <section class="panel">
      <h2 class="section-title">数据备份与跨设备同步（JSON）</h2>
      <p class="section-desc">所有日程与打卡实时保存在本机浏览器 <code>localStorage</code>，零后端依赖。手机与电脑互传时，导出一份 JSON 发到微信文件传输助手再导入即可。</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="primary-btn" data-action="export-json">${ICONS.download} 导出 JSON 备份</button>
        <label class="secondary-btn" style="cursor:pointer;">
          ${ICONS.upload} 导入 JSON 恢复
          <input type="file" id="inp-import-json" accept="application/json,.json" hidden />
        </label>
      </div>
    </section>

    <section class="panel">
      <h2 class="section-title">手机安装为桌面 App（PWA 离线模式）</h2>
      <p class="section-desc">网络状态：<strong>${isOnline ? '在线' : '离线（本地缓存可用）'}</strong> · 离线缓存引擎：<strong>${swReady ? '已支持 Service Worker' : '浏览器不支持'}</strong></p>
      ${ui.deferredInstallPrompt ? `<button type="button" class="primary-btn" data-action="install-pwa" style="margin-bottom:10px;">一键安装到主屏幕</button>` : ''}
      <div style="font-size:0.84rem;color:var(--text-muted);display:flex;flex-direction:column;gap:6px;">
        <div><strong>iOS Safari：</strong>部署到 GitHub Pages / Vercel 后用 Safari 打开 → 点底部「分享」图标 → 选择「添加到主屏幕」，即可全屏离线使用。</div>
        <div><strong>Android Chrome / Edge：</strong>打开网页 → 点右上角菜单 → 选择「安装应用」或「添加到主屏幕」。</div>
      </div>
    </section>

    <section class="panel">
      <h2 class="section-title">重置预置日程</h2>
      <p class="section-desc">可只补回被误删的预置任务（保留你的打卡与自定义任务），或彻底恢复出厂默认日程。</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="secondary-btn" data-action="restore-missing-presets">${ICONS.refresh} 补回缺失的预置任务</button>
        <button type="button" class="danger-btn" data-action="factory-reset">${ICONS.trash} 彻底恢复出厂默认</button>
      </div>
    </section>
  `;
}

// ===== 主渲染 =====
function render() {
  applyTheme();
  renderNav();
  if (ui.tab === 'calendar') $main.innerHTML = renderCalendarTab();
  else if (ui.tab === 'progress') $main.innerHTML = renderProgressTab();
  else if (ui.tab === 'flex') $main.innerHTML = renderFlexTab();
  else $main.innerHTML = renderBackupTab();
}

// ===== 打开新增任务弹窗 =====
function openAddTaskDialog(dateStr) {
  const $subSel = document.getElementById('f-subject');
  $subSel.innerHTML = SUBJECT_ORDER.map(
    (id) => `<option value="${id}" ${ui.subjectFilter === id ? 'selected' : ''}>${SUBJECTS[id].fullName}</option>`
  ).join('');
  document.getElementById('f-title').value = '';
  document.getElementById('f-date').value = dateStr || ui.selectedDate;
  document.getElementById('f-minutes').value = isWinterBreak(dateStr || ui.selectedDate) ? 60 : 40;
  document.getElementById('f-priority').value = 'normal';
  document.getElementById('f-note').value = '';
  $dialog.showModal();
}

// ===== 全局事件委托 =====
document.addEventListener('click', (e) => {
  const target = e.target.closest('button, [data-jump-day]');
  if (!target) return;

  // 底部/左侧 Tab 切换
  if (target.dataset.nav) {
    ui.tab = target.dataset.nav;
    ui.editingTaskId = null;
    render();
    return;
  }

  // 日/周/月视图切换
  if (target.dataset.view) {
    ui.calView = target.dataset.view;
    ui.editingTaskId = null;
    render();
    return;
  }

  // 周期前后翻页
  if (target.dataset.shift) {
    const dir = Number(target.dataset.shift);
    if (ui.calView === 'day') ui.selectedDate = addDays(ui.selectedDate, dir);
    else if (ui.calView === 'week') ui.selectedDate = addDays(ui.selectedDate, dir * 7);
    else {
      const dt = parseDate(ui.selectedDate);
      dt.setMonth(dt.getMonth() + dir);
      ui.selectedDate = formatDate(dt);
    }
    ui.editingTaskId = null;
    render();
    return;
  }

  // 科目筛选
  if (target.dataset.filter) {
    ui.subjectFilter = target.dataset.filter;
    render();
    return;
  }

  // 点选某一天
  if (target.dataset.selectDate) {
    ui.selectedDate = target.dataset.selectDate;
    ui.editingTaskId = null;
    render();
    return;
  }

  // 周视图头部跳入日视图
  if (target.dataset.jumpDay) {
    ui.selectedDate = target.dataset.jumpDay;
    ui.calView = 'day';
    render();
    return;
  }

  // 任务打卡
  if (target.dataset.toggleDone) {
    const t = state.tasks.find((item) => item.id === target.dataset.toggleDone);
    if (t) {
      t.done = !t.done;
      saveState(state);
      render();
      showToast(t.done ? '已打卡完成' : '已取消完成');
    }
    return;
  }

  // 展开/收起行内编辑
  if (target.dataset.editTask) {
    const id = target.dataset.editTask;
    ui.editingTaskId = ui.editingTaskId === id ? null : id;
    render();
    return;
  }

  if (target.dataset.cancelEdit) {
    ui.editingTaskId = null;
    render();
    return;
  }

  // 保存行内编辑
  if (target.dataset.saveEdit) {
    const id = target.dataset.saveEdit;
    const box = document.querySelector(`[data-edit-box="${CSS.escape(id)}"]`);
    const task = state.tasks.find((item) => item.id === id);
    if (box && task) {
      const title = box.querySelector('[data-edit-field="title"]').value.trim();
      if (!title) {
        showToast('任务标题不能为空');
        return;
      }
      task.title = title;
      task.subject = box.querySelector('[data-edit-field="subject"]').value;
      task.date = box.querySelector('[data-edit-field="date"]').value || task.date;
      task.minutes = Math.max(5, Math.min(480, Number(box.querySelector('[data-edit-field="minutes"]').value) || 30));
      task.priority = box.querySelector('[data-edit-field="priority"]').value;
      task.note = box.querySelector('[data-edit-field="note"]').value.trim();
      state.tasks.sort((a, b) => a.date.localeCompare(b.date));
      saveState(state);
      ui.editingTaskId = null;
      render();
      showToast('任务修改已保存');
    }
    return;
  }

  // 单条任务顺延明天
  if (target.dataset.postponeOneTomorrow) {
    const task = state.tasks.find((item) => item.id === target.dataset.postponeOneTomorrow);
    if (task) {
      task.date = addDays(task.date, 1);
      state.tasks.sort((a, b) => a.date.localeCompare(b.date));
      saveState(state);
      ui.editingTaskId = null;
      render();
      showToast(`已顺延至 ${task.date}`);
    }
    return;
  }

  // 删除任务
  if (target.dataset.deleteTask) {
    const id = target.dataset.deleteTask;
    state.tasks = state.tasks.filter((t) => t.id !== id);
    saveState(state);
    ui.editingTaskId = null;
    render();
    showToast('任务已删除');
    return;
  }

  // 当日切换休息日
  if (target.dataset.toggleRest) {
    const d = target.dataset.toggleRest;
    const exists = state.settings.restDays.includes(d);
    if (exists) {
      state.settings.restDays = state.settings.restDays.filter((x) => x !== d);
      saveState(state);
      render();
      showToast(`已取消 ${d} 休息日`);
    } else {
      state.settings.restDays.push(d);
      const undoneIds = state.tasks.filter((t) => t.date === d && !t.done).map((t) => t.id);
      const res = postponeTasksToSmartSlots(state.tasks, undoneIds, d, state.settings);
      saveState(state);
      render();
      showToast(res.movedCount ? `已设休息日，并顺延 ${res.movedCount} 项至本周空档` : `已将 ${d} 设为临时休息日`);
    }
    return;
  }

  // 移除休息日标签
  if (target.dataset.removeRest) {
    const d = target.dataset.removeRest;
    state.settings.restDays = state.settings.restDays.filter((x) => x !== d);
    saveState(state);
    render();
    showToast(`已移除休息日 ${d}`);
    return;
  }

  // 通用动作分发
  const act = target.dataset.action;
  if (!act) return;

  if (act === 'go-today') {
    ui.selectedDate = getInitialSelectedDate();
    render();
  } else if (act === 'open-add-for-date') {
    openAddTaskDialog(ui.selectedDate);
  } else if (act === 'postpone-tomorrow') {
    const undone = state.tasks.filter((t) => t.date === ui.selectedDate && !t.done);
    const nextDay = addDays(ui.selectedDate, 1);
    undone.forEach((t) => (t.date = nextDay));
    state.tasks.sort((a, b) => a.date.localeCompare(b.date));
    saveState(state);
    render();
    showToast(`已将 ${undone.length} 项未完成任务顺延至明天（${nextDay}）`);
  } else if (act === 'postpone-smart') {
    const ids = state.tasks.filter((t) => t.date === ui.selectedDate && !t.done).map((t) => t.id);
    const res = postponeTasksToSmartSlots(state.tasks, ids, ui.selectedDate, state.settings);
    state.tasks.sort((a, b) => a.date.localeCompare(b.date));
    saveState(state);
    render();
    showToast(`已智能分配 ${res.movedCount} 项任务至本周最空闲日期`);
  } else if (act === 'save-budgets') {
    state.settings.winterDailyMinutes = Math.max(30, Number(document.getElementById('inp-winter-min').value) || 240);
    state.settings.semesterWeekdayMinutes = Math.max(20, Number(document.getElementById('inp-sem-wd-min').value) || 95);
    state.settings.semesterWeekendMinutes = Math.max(30, Number(document.getElementById('inp-sem-we-min').value) || 165);
    saveState(state);
    render();
    showToast('每日时长预算已更新');
  } else if (act === 'add-rest-day') {
    const d = document.getElementById('inp-rest-date').value;
    if (!d) return;
    if (!state.settings.restDays.includes(d)) state.settings.restDays.push(d);
    const ids = state.tasks.filter((t) => t.date === d && !t.done).map((t) => t.id);
    const res = postponeTasksToSmartSlots(state.tasks, ids, d, state.settings);
    saveState(state);
    render();
    showToast(res.movedCount ? `已设 ${d} 休息并顺延 ${res.movedCount} 项` : `已添加休息日 ${d}`);
  } else if (act === 'rescue-overdue') {
    const todayStr = formatDate(new Date());
    const ids = state.tasks.filter((t) => !t.done && t.date < todayStr).map((t) => t.id);
    const res = postponeTasksToSmartSlots(state.tasks, ids, todayStr, state.settings);
    state.tasks.sort((a, b) => a.date.localeCompare(b.date));
    saveState(state);
    render();
    showToast(`已将 ${res.movedCount} 项逾期任务均摊至未来7天空档`);
  } else if (act === 'export-json') {
    const json = exportStateJson(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nuaa-study-calendar-backup-${formatDate(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出 JSON 备份文件');
  } else if (act === 'install-pwa' && ui.deferredInstallPrompt) {
    ui.deferredInstallPrompt.prompt();
    ui.deferredInstallPrompt = null;
    render();
  } else if (act === 'restore-missing-presets') {
    const existingIds = new Set(state.tasks.map((t) => t.id));
    const fresh = generatePresetTasks(state.settings.ruankaoMode);
    let added = 0;
    for (const item of fresh) {
      if (!existingIds.has(item.id)) {
        state.tasks.push(item);
        added++;
      }
    }
    state.tasks.sort((a, b) => a.date.localeCompare(b.date));
    saveState(state);
    render();
    showToast(added ? `已补回 ${added} 条缺失的预置任务` : '预置任务均已完整，无需补回');
  } else if (act === 'factory-reset') {
    if (!window.confirm('确定彻底恢复出厂默认日程吗？此操作会清空所有自定义任务与打卡记录，建议先导出 JSON 备份。')) {
      return;
    }
    state = createDefaultState();
    saveState(state);
    ui.selectedDate = getInitialSelectedDate();
    ui.subjectFilter = 'all';
    ui.editingTaskId = null;
    render();
    showToast('已恢复出厂默认日程');
  }
});

// 监听表单值变更（单日预算、软考开关、考试周减负、目标考期、JSON 导入）
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.customBudget) {
    const d = el.dataset.customBudget;
    const mins = Math.max(0, Math.min(480, Number(el.value) || 0));
    state.settings.customBudgets[d] = mins;
    saveState(state);
    render();
    showToast(`${d} 预算已调为 ${mins} 分钟`);
    return;
  }
  if (el.name === 'ruankaoMode') {
    state = switchRuankaoMode(state, el.value);
    render();
    showToast(`软考方案已切换：${RUANKAO_MODES[el.value].label}`);
    return;
  }
  if (el.id === 'chk-exam-week' || el.id === 'inp-ew-start' || el.id === 'inp-ew-end') {
    const chk = document.getElementById('chk-exam-week');
    const st = document.getElementById('inp-ew-start');
    const en = document.getElementById('inp-ew-end');
    state.settings.examWeek = {
      enabled: chk ? chk.checked : state.settings.examWeek.enabled,
      start: st ? st.value : state.settings.examWeek.start,
      end: en ? en.value : state.settings.examWeek.end
    };
    saveState(state);
    render();
    showToast(state.settings.examWeek.enabled ? '已开启考试周减负模式（护航GPA）' : '已关闭考试周减负模式');
    return;
  }
  if (el.dataset.examDate) {
    const id = el.dataset.examDate;
    if (el.value) {
      state.settings.examDates[id] = el.value;
      saveState(state);
      render();
      showToast(`${SUBJECTS[id].short} 目标日期已更新为 ${el.value}`);
    }
    return;
  }
  if (el.id === 'inp-import-json' && el.files && el.files[0]) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        state = parseImportedJson(String(reader.result));
        saveState(state);
        render();
        showToast(`导入成功，共恢复 ${state.tasks.length} 条任务`);
      } catch (err) {
        showToast(`导入失败：${err.message}`);
      }
    };
    reader.readAsText(el.files[0], 'utf-8');
  }
});

// 顶部按钮与弹窗绑定
$btnTheme.addEventListener('click', () => {
  state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
  saveState(state);
  applyTheme();
});

$btnAdd.addEventListener('click', () => openAddTaskDialog(ui.selectedDate));
$btnCloseDialog.addEventListener('click', () => $dialog.close());
$btnCancelDialog.addEventListener('click', () => $dialog.close());

$taskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('f-title').value.trim();
  if (!title) return;
  const newTask = {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: document.getElementById('f-date').value || ui.selectedDate,
    subject: document.getElementById('f-subject').value,
    title,
    minutes: Math.max(5, Math.min(480, Number(document.getElementById('f-minutes').value) || 45)),
    phase: '自定义任务',
    note: document.getElementById('f-note').value.trim(),
    done: false,
    isPreset: false,
    priority: document.getElementById('f-priority').value
  };
  state.tasks.push(newTask);
  state.tasks.sort((a, b) => a.date.localeCompare(b.date));
  saveState(state);
  ui.selectedDate = newTask.date;
  $dialog.close();
  render();
  showToast('已添加新任务');
});

// 初始化静态图标 & 注册 PWA Service Worker
$iconPlusTop.innerHTML = ICONS.plus;
$btnCloseDialog.innerHTML = ICONS.close;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  ui.deferredInstallPrompt = e;
  if (ui.tab === 'backup') render();
});

window.addEventListener('online', () => { if (ui.tab === 'backup') render(); });
window.addEventListener('offline', () => { if (ui.tab === 'backup') render(); });

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW register failed:', err));
}

render();
