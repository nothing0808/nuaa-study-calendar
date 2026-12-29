// localStorage 持久化、默认配置与 JSON 跨设备导入/导出校验
import {
  PLAN_START,
  RUANKAO_MODES,
  SUBJECTS,
  generatePresetTasks,
  generateRuankaoTasks
} from './schedule-engine.js';

const STORAGE_KEY = 'nuaa_study_calendar_state_v1';

export function createDefaultState() {
  const ruankaoMode = 'programmer_may';
  const examDates = {};
  for (const [k, v] of Object.entries(SUBJECTS)) {
    examDates[k] = v.defaultExamDate;
  }
  examDates.ruankao = RUANKAO_MODES[ruankaoMode].examDate;

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    settings: {
      theme: 'light',
      ruankaoMode,
      winterDailyMinutes: 240,
      semesterWeekdayMinutes: 95,
      semesterWeekendMinutes: 165,
      restDays: [],
      customBudgets: {},
      examWeek: {
        enabled: false,
        start: '2027-06-13',
        end: '2027-06-24'
      },
      examDates
    },
    tasks: generatePresetTasks(ruankaoMode)
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultState();
      saveState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    return normalizeState(parsed);
  } catch (err) {
    console.warn('Failed to load state, falling back to default:', err);
    const fresh = createDefaultState();
    saveState(fresh);
    return fresh;
  }
}

export function saveState(state) {
  state.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('localStorage save failed:', err);
  }
}

export function normalizeState(raw) {
  const def = createDefaultState();
  if (!raw || typeof raw !== 'object') return def;

  const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const ruankaoMode = RUANKAO_MODES[s.ruankaoMode] ? s.ruankaoMode : def.settings.ruankaoMode;
  const mergedSettings = {
    ...def.settings,
    ...s,
    ruankaoMode,
    restDays: Array.isArray(s.restDays) ? [...new Set(s.restDays)] : [],
    customBudgets: s.customBudgets && typeof s.customBudgets === 'object' ? s.customBudgets : {},
    examWeek: {
      ...def.settings.examWeek,
      ...(s.examWeek && typeof s.examWeek === 'object' ? s.examWeek : {})
    },
    examDates: {
      ...def.settings.examDates,
      ...(s.examDates && typeof s.examDates === 'object' ? s.examDates : {})
    }
  };

  const tasks = Array.isArray(raw.tasks)
    ? raw.tasks
        .filter((t) => t && typeof t === 'object' && t.id && t.date && t.title)
        .map((t) => ({
          id: String(t.id),
          date: String(t.date),
          subject: SUBJECTS[t.subject] ? t.subject : 'gpa',
          title: String(t.title),
          minutes: Math.max(5, Math.min(480, Number(t.minutes) || 30)),
          phase: t.phase ? String(t.phase) : '自定义',
          note: t.note ? String(t.note) : '',
          done: Boolean(t.done),
          isPreset: Boolean(t.isPreset),
          priority: ['high', 'normal', 'low'].includes(t.priority) ? t.priority : 'normal'
        }))
    : def.tasks;

  return {
    version: 1,
    updatedAt: raw.updatedAt || new Date().toISOString(),
    settings: mergedSettings,
    tasks
  };
}

export function switchRuankaoMode(state, newMode) {
  if (!RUANKAO_MODES[newMode]) return state;
  const completedIds = new Set(
    state.tasks.filter((t) => t.subject === 'ruankao' && t.done).map((t) => t.id)
  );
  // 保留所有非预置软考任务和已完成的软考任务，替换未完成的预置软考任务
  const kept = state.tasks.filter(
    (t) => !(t.subject === 'ruankao' && t.isPreset && !t.done)
  );
  const newRk = generateRuankaoTasks(newMode, completedIds);
  state.settings.ruankaoMode = newMode;
  state.settings.examDates.ruankao = RUANKAO_MODES[newMode].examDate;
  state.tasks = [...kept, ...newRk].sort((a, b) => a.date.localeCompare(b.date));
  saveState(state);
  return state;
}

export function exportStateJson(state) {
  const payload = {
    app: 'nuaa-study-calendar-2027',
    exportedAt: new Date().toISOString(),
    planStart: PLAN_START,
    data: state
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  const candidate = parsed && parsed.data && parsed.data.tasks ? parsed.data : parsed;
  if (!candidate || !Array.isArray(candidate.tasks)) {
    throw new Error('JSON 文件中未找到有效的 tasks 日程数组');
  }
  return normalizeState(candidate);
}
