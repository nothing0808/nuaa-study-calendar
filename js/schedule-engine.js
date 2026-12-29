// 五科联动日程引擎：覆盖 2027-01-14 至 2027-06-30（168 天）
// 面向南航大一计算机科学与技术拔尖创新班（兼团支书、校乒协成员，须守必修课首次 GPA >= 3.3）

export const PLAN_START = '2027-01-14';
export const PLAN_END = '2027-06-30';
export const SEMESTER_START = '2027-03-01';

export const SUBJECTS = {
  lanqiao: {
    id: 'lanqiao',
    name: '蓝桥杯',
    short: '蓝桥杯',
    fullName: '蓝桥杯 C/C++（A组）',
    color: '#0F766E',
    defaultExamDate: '2027-04-17',
    note: '省赛约4月中旬、国赛约6月上旬；与CCPC算法完全递进复用'
  },
  ccpc: {
    id: 'ccpc',
    name: 'CCPC',
    short: 'CCPC',
    fullName: 'CCPC / ICPC 算法进阶（长期线）',
    color: '#3730A3',
    defaultExamDate: '2027-10-24',
    note: '南航Ⅱ级甲等，冲银奖及以上(前2)可通关拔尖班硬考核；持续全年进阶'
  },
  neccs: {
    id: 'neccs',
    name: '大英赛',
    short: '大英赛',
    fullName: '全国大学生英语竞赛（NECCS C类）',
    color: '#B45309',
    defaultExamDate: '2027-04-25',
    note: '南航文化素质类Ⅰ级乙等，走致元书院科创竞赛高系数通道；与CET-4同步背词'
  },
  ruankao: {
    id: 'ruankao',
    name: '软考',
    short: '软考',
    fullName: '软考初级·程序员',
    color: '#1D4ED8',
    defaultExamDate: '2027-05-22',
    note: '3月初核查 ruankao.org.cn 2027排期；若上半年未排可一键切软件设计师或延后至10月'
  },
  cet4: {
    id: 'cet4',
    name: 'CET-4',
    short: 'CET-4',
    fullName: '大学英语四级（CET-4）',
    color: '#9F1239',
    defaultExamDate: '2027-06-12',
    note: '与大英赛词汇/听力高度复用，6月高分稳过并为后续CET-6冲560打底'
  },
  gpa: {
    id: 'gpa',
    name: 'GPA护航',
    short: 'GPA',
    fullName: '主业护航 / 排期核查',
    color: '#475569',
    defaultExamDate: '2027-06-22',
    note: '拔尖班必修课首次修读平均学分绩点须>=3.3；兼顾团支书与校乒协常规时段'
  }
};

export const SUBJECT_ORDER = ['lanqiao', 'ccpc', 'neccs', 'ruankao', 'cet4', 'gpa'];

export const RUANKAO_MODES = {
  programmer_may: {
    id: 'programmer_may',
    label: '上半年 · 初级程序员（5月）',
    examTitle: '软考初级·程序员',
    examDate: '2027-05-22',
    desc: '默认方案：2027年3月报名、5月下旬机考，考过即拿满智育计算机等级1.8分。'
  },
  designer_may: {
    id: 'designer_may',
    label: '上半年 · 中级软件设计师（Plan B）',
    examTitle: '软考中级·软件设计师',
    examDate: '2027-05-22',
    desc: '若2027上半年未开考初级程序员，无缝切换上半年稳开考的软件设计师（报前向书院核对按程序员级1.8分认定）。'
  },
  programmer_oct: {
    id: 'programmer_oct',
    label: '延后至下半年 · 初级程序员（10月）',
    examTitle: '软考初级·程序员（下半年）',
    examDate: '2027-10-23',
    desc: '自动归档暂停大一下软考冲刺任务，立刻为必修课GPA≥3.3与蓝桥杯/大英赛腾出精力。'
  }
};

// ===== 日期工具（统一 YYYY-MM-DD 本地无时区偏移） =====
export function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(str, delta) {
  const dt = parseDate(str);
  dt.setDate(dt.getDate() + delta);
  return formatDate(dt);
}

export function diffDays(fromStr, toStr) {
  const a = parseDate(fromStr);
  const b = parseDate(toStr);
  return Math.round((b - a) / 86400000);
}

export function getWeekday(str) {
  return parseDate(str).getDay(); // 0=周日, 1=周一...6=周六
}

export const WEEKDAY_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function isWinterBreak(dateStr) {
  return dateStr >= PLAN_START && dateStr < SEMESTER_START;
}

export function isInExamWeek(dateStr, examWeekConfig) {
  if (!examWeekConfig || !examWeekConfig.enabled) return false;
  return dateStr >= examWeekConfig.start && dateStr <= examWeekConfig.end;
}

export function getDailyBudget(dateStr, settings) {
  if (settings.restDays && settings.restDays.includes(dateStr)) return 0;
  if (settings.customBudgets && typeof settings.customBudgets[dateStr] === 'number') {
    return settings.customBudgets[dateStr];
  }
  const wd = getWeekday(dateStr);
  const isWeekend = wd === 0 || wd === 6;
  let base;
  if (isWinterBreak(dateStr)) {
    base = isWeekend ? settings.winterDailyMinutes : settings.winterDailyMinutes;
  } else {
    base = isWeekend ? settings.semesterWeekendMinutes : settings.semesterWeekdayMinutes;
  }
  if (isInExamWeek(dateStr, settings.examWeek)) {
    return Math.round(base * 0.45);
  }
  return base;
}

// ===== 五科阶段课程大纲池 =====
const LANQIAO_WINTER_TOPICS = [
  ['C++ STL 速刷与快读快写', '练熟 vector / map / set / priority_queue / lower_bound，打通蓝桥与CCPC公共底座'],
  ['枚举、日期推算与大模拟', '洛谷/历年蓝桥杯填空题 4 道，练习写暴力跑结果'],
  ['一维与二维前缀和、差分', '蓝桥杯年年必考高频题型，完成模板与 3 道真题'],
  ['二分答案与浮点二分', '掌握单调性判定写法，精刷 4 道中档二分题'],
  ['双指针（尺取法）与排序贪心', '总结区间滑窗与邻项交换贪心模板'],
  ['数论基础：欧拉筛、GCD 与快速幂', '背熟取模防溢出与唯一分解模板，刷 4 道数论题'],
  ['DFS 暴搜与剪枝策略', '练习全排列、子集搜索与可行性剪枝，稳拿 OI 赛制部分分'],
  ['BFS 最短路与多源搜索', '迷宫/网格状态搜索 3 题，练习队列判重'],
  ['记忆化搜索与递归转 DP', '从暴搜自然过渡到动态规划状态定义'],
  ['并查集与带权并查集', '路径压缩+按秩合并模板与 3 道连通块真题'],
  ['单调栈、单调队列与 ST 表', '掌握区间最值 O(1) 查询与滑窗最值模板'],
  ['树状数组（BIT）与逆序对', '低代码量区间查询修改神器，刷 3 道典型题'],
  ['线段树基础与懒标记', '手写无 bug 线段树模板，蓝桥省一与CCPC必会'],
  ['线性 DP 与最长上升子序列', '总结状态转移方程套路，刷 4 道经典线性 DP'],
  ['背包专题：01 / 完全 / 多重背包', '掌握滚动数组降维与二进制拆分优化'],
  ['区间 DP 与环状合并问题', '石子合并类模板与 3 道区间 DP 真题'],
  ['树形 DP 与树上直径/重心', 'DFS 序与子树状态合并，对接 CCPC 基础树论'],
  ['状压 DP 入门', '位运算枚举子集技巧，刷 2 道蓝桥高频状压题'],
  ['最短路：堆优化 Dijkstra 与 Floyd', '邻接表存图与多源最短路模板精练'],
  ['最小生成树 Kruskal 与拓扑排序', '复盘图论建模与判环技巧'],
  ['倍增 LCA 与树上差分', '掌握树上路径统计套路，衔接后续 CCPC 进阶']
];

const LANQIAO_SPRINT_TOPICS = [
  '2021 蓝桥杯 C/C++ A组省赛真题前半套（限时 2h + 暴力骗分复盘）',
  '2022 蓝桥杯 C/C++ A组省赛真题复盘（补齐填空题与两道中档大题）',
  '2023 蓝桥杯 C/C++ A组省赛真题模拟（重点练时间分配与部分分）',
  '2024 蓝桥杯 C/C++ A组省赛真题限时演练与错题整理',
  '2025 蓝桥杯 C/C++ A组省赛真题全真模考与易错点清单',
  '2026 蓝桥杯最新省赛真题实战模拟 + 边界与 long long 溢出自查',
  '考前模板默写：二分 / 并查集 / 树状数组 / Dijkstra / 背包'
];

const LANQIAO_NATIONAL_TOPICS = [
  '国赛专题：数位 DP 模板与 2 道蓝桥国赛真题',
  '国赛专题：树形/状压 DP 进阶与剪枝拿高部分分',
  '国赛专题：近3年蓝桥杯国赛 A 组压轴前两题限时训练',
  '国赛全真模考（4h 完整复盘，稳保国三冲国二/国一）'
];

const CCPC_TOPICS = [
  ['Codeforces Div.3/Div.2 实战一场 + 补题1道', '练全英文题面速读与思维构造手感'],
  ['思维构造与贪心证明专题', '精做 3 道 CF 1400–1600 构造/结论题'],
  ['博弈论入门：Nim 与 SG 函数', '掌握必胜/必败态推演与打表找规律'],
  ['字符串基础：KMP 与双哈希', '手写防冲突双模哈希，刷 3 道模板题'],
  ['进阶图论：Tarjan 强连通分量缩点', '理解时间戳 dfn/low 与缩点 DAG DP'],
  ['进阶图论：割点、桥与双连通分量', '整理无向图 Tarjan 模板进队内代码本'],
  ['数论进阶：exgcd、逆元与 CRT', '推导线性同余方程与组合数取模'],
  ['组合计数与容斥原理', '卡特兰数、二项式反演与典型计数 3 题'],
  ['字符串进阶：Manacher 与 Z 函数', 'O(n) 回文与前缀匹配模板复盘'],
  ['二分图匹配与网络流 Dinic 入门', '手写 Dinic 最大流模板并练 2 道建模题'],
  ['网络流进阶：最小割模型与费用流', '掌握经典“二选一”最小割建图思路'],
  ['进阶数据结构：树链剖分与 0-1 Trie', '补齐团队数据结构代码模板并写对拍脚本'],
  ['概率与期望 DP 专题', '倒推期望状态转移，精做 3 道 CF 1700 题'],
  ['对拍脚本与队内模板本整理', '练熟随机数据生成器 + 暴力对拍降 WA 罚时'],
  ['Codeforces Gym 往年 CCPC 区域赛 VP 复盘', '模拟 3 人分工节奏，重点复盘铜→银分水岭题']
];

const NECCS_TOPICS = [
  'NECCS 专项：短文改错（10处）套路速刷 2 篇',
  'NECCS 专项：阅读简答与摘要补全（卡字数精简技巧）',
  'NECCS 专项：新闻听力 + 听写填空精听 2 组',
  'NECCS 专项：历年英语智力测试 IQ 真题 15 题速通',
  'NECCS 专项：词汇语法单选易混词辨析与非谓语/虚拟语气',
  'NECCS 专项：小作文（图表/书信）与大作文高分模板默写',
  'NECCS C类历年全真套卷限时 120 分钟模考 + 错题复盘'
];

const RUANKAO_PROGRAMMER_TOPICS = [
  ['【基础知识】数制转换、补码、逻辑运算与校验码', '计科自带送分块，速刷 30 道单选稳拿满分'],
  ['【基础知识】计组常识：Cache/主存编址与流水线', 'B站速通 30min + 刷 25 道历年原题'],
  ['【基础知识】操作系统：进程三态、PV操作与页式存储', '重点练逻辑地址转物理地址与页面置换'],
  ['【基础知识】数据库基础：E-R图、主外键与SQL查询', '掌握 SELECT/JOIN/GROUP BY 与 1NF–3NF'],
  ['【基础知识】计算机网络：OSI模型、端口与IPv4子网', '背熟 HTTP/DNS/FTP/SMTP 端口与子网划分'],
  ['【基础知识】软工、测试、多媒体与著作权法条', '整理2页高频记忆纸：白盒黑盒测试+著作权50年'],
  ['【应用技术】流程图与伪代码算法填空 2 套', '纯记事本手敲填空答案，防边界差1与拼写错'],
  ['【应用技术】C语言数组/字符串/指针程序填空 2 套', '结合蓝桥杯底子稳拿下午题核心分'],
  ['【应用技术】链表/树/递归与排序 C 代码填空 2 套', '注意机考无IDE提示，严查 -> 与 . 混用'],
  ['【应用技术】C++ 面向对象程序填空（类/继承/多态）', '熟记 virtual 虚函数、构造函数与引用语法'],
  ['【全真机考模拟】软考程序员历年真题两科连考复盘', '双科目标 55+/75，稳过 45 分线']
];

const RUANKAO_DESIGNER_TOPICS = [
  ['【软件设计师·基础】计组、OS与流水线/PV进阶计算', '中级比初级计算更深，刷近5年上午题'],
  ['【软件设计师·基础】数据库范式、事务ACID与关系代数', '掌握无损连接与模式分解高频考点'],
  ['【软件设计师·基础】计网子网聚合CIDR、路由与加密安全', '重点练 CIDR 与非对称/数字签名题'],
  ['【软件设计师·基础】UML类图/时序图与23种设计模式', '背熟工厂/单例/策略/观察者/装饰器等高频模式'],
  ['【软件设计师·应用】数据流图 DFD 与 E-R 图真题 2 套', '掌握实体联系与缺失数据流找错套路'],
  ['【软件设计师·应用】UML 建模 + 算法设计填空（DP/贪心/回溯）', '计科拔尖班算法题自带优势，稳拿高分'],
  ['【软件设计师·应用】C++ 设计模式代码填空 2 套', '结合常用设计模式类图补全 C++ 成员函数'],
  ['【全真机考模拟】软件设计师历年真题连考模拟', '两科冲 55+，报前确认书院按程序员级1.8分认定']
];

export function generateRuankaoTasks(mode, existingCompletedIds = new Set()) {
  if (mode === 'programmer_oct') return [];

  const pool = mode === 'designer_may' ? RUANKAO_DESIGNER_TOPICS : RUANKAO_PROGRAMMER_TOPICS;
  const tasks = [];
  let idx = 0;

  // 1) 2月中下旬轻预热（每周二、五各1次，40分钟）
  let cur = '2027-02-15';
  while (cur <= '2027-02-28') {
    const wd = getWeekday(cur);
    if (wd === 2 || wd === 5) {
      const [title, note] = pool[idx % pool.length];
      const id = `preset-rk-${mode}-${cur}`;
      tasks.push({
        id,
        date: cur,
        subject: 'ruankao',
        title,
        minutes: 40,
        phase: '寒假轻预热',
        note,
        done: existingCompletedIds.has(id),
        isPreset: true,
        priority: 'normal'
      });
      idx++;
    }
    cur = addDays(cur, 1);
  }

  // 2) 3月—4月18日：轻度保持（仅每周六1次 40分钟，绝不抢蓝桥杯与大英赛精力）
  cur = '2027-03-01';
  while (cur <= '2027-04-18') {
    if (getWeekday(cur) === 6) {
      const [title, note] = pool[idx % pool.length];
      const id = `preset-rk-${mode}-${cur}`;
      tasks.push({
        id,
        date: cur,
        subject: 'ruankao',
        title,
        minutes: 40,
        phase: '保持节奏',
        note,
        done: existingCompletedIds.has(id),
        isPreset: true,
        priority: 'normal'
      });
      idx++;
    }
    cur = addDays(cur, 1);
  }

  // 3) 4月19日—5月21日：蓝桥杯省赛 & 大英赛考完，进入软考 4 周黄金冲刺（周一、二、四、六、日）
  cur = '2027-04-19';
  while (cur <= '2027-05-21') {
    const wd = getWeekday(cur);
    if ([1, 2, 4, 6, 0].includes(wd)) {
      const isFinalWeek = cur >= '2027-05-14';
      const [title, note] = isFinalWeek
        ? pool[pool.length - 1]
        : pool[idx % (pool.length - 1)];
      const id = `preset-rk-${mode}-${cur}`;
      tasks.push({
        id,
        date: cur,
        subject: 'ruankao',
        title: isFinalWeek ? `${title}（考前冲刺）` : title,
        minutes: wd === 6 || wd === 0 ? 70 : 45,
        phase: isFinalWeek ? '考前冲刺' : '软考主攻期',
        note,
        done: existingCompletedIds.has(id),
        isPreset: true,
        priority: 'high'
      });
      idx++;
    }
    cur = addDays(cur, 1);
  }

  return tasks;
}

export function generatePresetTasks(ruankaoMode = 'programmer_may') {
  const tasks = [];
  let lqIdx = 0;
  let lqSprintIdx = 0;
  let lqNatIdx = 0;
  let ccpcIdx = 0;
  let neccsIdx = 0;

  let cur = PLAN_START;
  while (cur <= PLAN_END) {
    const wd = getWeekday(cur); // 0=日..6=六
    const isWeekend = wd === 0 || wd === 6;

    // ========== 关键里程碑提醒 ==========
    if (cur === '2027-01-14') {
      tasks.push({
        id: `preset-gpa-${cur}`,
        date: cur,
        subject: 'gpa',
        title: '寒假备考启动：核对每日时长预算与个人作息',
        minutes: 20,
        phase: '寒假启动',
        note: '寒假每日预算默认240分钟，可在「灵活调度」随时调轻或设休息日。',
        done: false,
        isPreset: true,
        priority: 'high'
      });
    }
    if (cur === '2027-03-01') {
      tasks.push({
        id: `preset-gpa-${cur}`,
        date: cur,
        subject: 'gpa',
        title: '开学切入保 GPA 模式 + 盯紧 2027 软考排期公告',
        minutes: 20,
        phase: '开学护航',
        note: '上 ruankao.org.cn 确认2027上半年是否开考初级程序员；若未排期，在「灵活调度」一键切换软件设计师或延后至10月。',
        done: false,
        isPreset: true,
        priority: 'high'
      });
    }
    if (cur === '2027-04-17') {
      tasks.push({
        id: `preset-lq-exam-${cur}`,
        date: cur,
        subject: 'lanqiao',
        title: '【参考考期】蓝桥杯 C/C++ 省赛（稳省二冲省一）',
        minutes: 240,
        phase: '实战考试',
        note: '可在倒计时页修改官方最终日期；考试策略：填空题写暴力、大题先拿部分分再写正解。',
        done: false,
        isPreset: true,
        priority: 'high'
      });
    }
    if (cur === '2027-04-25') {
      tasks.push({
        id: `preset-neccs-exam-${cur}`,
        date: cur,
        subject: 'neccs',
        title: '【参考考期】全国大学生英语竞赛（NECCS）初赛',
        minutes: 120,
        phase: '实战考试',
        note: '120分钟节奏快，严格按时间分配：听力30m、客主观50m、写作35m、检查5m。',
        done: false,
        isPreset: true,
        priority: 'high'
      });
    }
    if (cur === '2027-06-12') {
      tasks.push({
        id: `preset-cet4-exam-${cur}`,
        date: cur,
        subject: 'cet4',
        title: '【参考考期】全国大学英语四级（CET-4）考试',
        minutes: 130,
        phase: '实战考试',
        note: '高分稳过拿下综测分，同时为大二上直接冲刺 CET-6 ≥ 560 铺平道路。',
        done: false,
        isPreset: true,
        priority: 'high'
      });
    }
    if (cur === '2027-06-15') {
      tasks.push({
        id: `preset-gpa-finals-${cur}`,
        date: cur,
        subject: 'gpa',
        title: '期末保 GPA ≥ 3.3 护航：建议开启「考试周减负模式」',
        minutes: 25,
        phase: '期末护航',
        note: '拔尖班必修课首次修读 GPA ≥ 3.3 为头号底线，期末两周优先保高数/线代/数据结构高分。',
        done: false,
        isPreset: true,
        priority: 'high'
      });
    }

    // ========== 阶段 1：寒假专注期（1.14 - 2.28） ==========
    if (cur >= '2027-01-14' && cur <= '2027-02-28') {
      // 英语复用线（CET-4 与 大英赛 词汇/听力/语法同步）：除周日外每日 40 分钟
      if (wd !== 0) {
        if (wd === 1 || wd === 3 || wd === 5) {
          tasks.push({
            id: `preset-cet4-${cur}`,
            date: cur,
            subject: 'cet4',
            title: '四六级核心词 40 词 + 精听 1 篇（与大英赛复用）',
            minutes: 40,
            phase: '寒假双考筑基',
            note: '背词直接按四级高频+六级拓展推进，一套词汇同时覆盖 CET-4 与大英赛。',
            done: false,
            isPreset: true,
            priority: 'normal'
          });
        } else {
          tasks.push({
            id: `preset-neccs-${cur}`,
            date: cur,
            subject: 'neccs',
            title: NECCS_TOPICS[neccsIdx % 5],
            minutes: 40,
            phase: '寒假特色题预热',
            note: '重点攻克四级不考的大英赛特色题（语法单选、短文改错、阅读简答、IQ智力题）。',
            done: false,
            isPreset: true,
            priority: 'normal'
          });
          neccsIdx++;
        }
      }

      // 蓝桥杯主线（寒假核心：周一、二、四、五、六每日 90-100 分钟，周日轻松复盘）
      if (wd !== 3 && wd !== 0) {
        const [title, note] = LANQIAO_WINTER_TOPICS[lqIdx % LANQIAO_WINTER_TOPICS.length];
        tasks.push({
          id: `preset-lq-${cur}`,
          date: cur,
          subject: 'lanqiao',
          title: `专题：${title}`,
          minutes: 95,
          phase: '寒假算法打底',
          note,
          done: false,
          isPreset: true,
          priority: 'high'
        });
        lqIdx++;
      }

      // CCPC 长期进阶线（周三、周六晚 Codeforces / 进阶思维，周日错题补题）
      if (wd === 3 || wd === 6) {
        const [title, note] = CCPC_TOPICS[ccpcIdx % 6];
        tasks.push({
          id: `preset-ccpc-${cur}`,
          date: cur,
          subject: 'ccpc',
          title,
          minutes: wd === 3 ? 110 : 85,
          phase: 'CCPC 起步线',
          note,
          done: false,
          isPreset: true,
          priority: 'normal'
        });
        ccpcIdx++;
      } else if (wd === 0) {
        tasks.push({
          id: `preset-ccpc-${cur}`,
          date: cur,
          subject: 'ccpc',
          title: '本周算法错题复盘 + 补题 1–2 道（周日轻负荷）',
          minutes: 60,
          phase: '周复盘',
          note: '周日保留宽松余量，整理本周模板笔记与未完成任务顺延吸收。',
          done: false,
          isPreset: true,
          priority: 'low'
        });
      }
    }

    // ========== 阶段 2：开学保 GPA + 蓝桥杯/大英赛冲刺期（3.01 - 4.18） ==========
    else if (cur >= '2027-03-01' && cur <= '2027-04-18') {
      // 工作日降载（避开周三/周五晚乒协训练，周一/二/四安排紧凑任务；周末适度加量）
      if (wd === 1 || wd === 4) {
        tasks.push({
          id: `preset-lq-${cur}`,
          date: cur,
          subject: 'lanqiao',
          title: cur >= '2027-03-22'
            ? LANQIAO_SPRINT_TOPICS[lqSprintIdx++ % LANQIAO_SPRINT_TOPICS.length]
            : `蓝桥杯高频题单强化（${LANQIAO_WINTER_TOPICS[lqIdx++ % LANQIAO_WINTER_TOPICS.length][0]}）`,
          minutes: 60,
          phase: cur >= '2027-03-22' ? '省赛真题冲刺' : '开学稳态训练',
          note: '工作日控制在60分钟内，保证晚间专业课作业与复习充裕。',
          done: false,
          isPreset: true,
          priority: 'high'
        });
      }

      if (wd === 2 || wd === 5) {
        // 周五避开乒协仅安排 30 分钟英语轻量任务
        tasks.push({
          id: `preset-neccs-${cur}`,
          date: cur,
          subject: 'neccs',
          title: cur >= '2027-03-25'
            ? NECCS_TOPICS[neccsIdx++ % NECCS_TOPICS.length]
            : '大英赛词汇复习 + 短文改错/听力填空 1 组',
          minutes: wd === 5 ? 30 : 45,
          phase: '大英赛冲刺',
          note: wd === 5 ? '周五预留校乒协训练时间，仅做30分钟轻量英语保持手感。' : '同步巩固四级听力与阅读速度。',
          done: false,
          isPreset: true,
          priority: 'high'
        });
      }

      if (wd === 3) {
        // 周三预留团支书/乒协时段，轻量背词25分钟
        tasks.push({
          id: `preset-cet4-${cur}`,
          date: cur,
          subject: 'cet4',
          title: '四级高频词巩固 + 1 篇阅读精读（轻量保GPA日）',
          minutes: 30,
          phase: '同步保持',
          note: '周中避开社团与团务高峰，保持英语不断线即可。',
          done: false,
          isPreset: true,
          priority: 'low'
        });
      }

      if (wd === 6 && cur !== '2027-04-17') {
        tasks.push({
          id: `preset-lq-${cur}`,
          date: cur,
          subject: 'lanqiao',
          title: LANQIAO_SPRINT_TOPICS[lqSprintIdx++ % LANQIAO_SPRINT_TOPICS.length],
          minutes: 90,
          phase: '周末模考',
          note: '模拟考场手写模板与暴力骗分，赛后整理失分点。',
          done: false,
          isPreset: true,
          priority: 'high'
        });
      }

      if (wd === 0) {
        tasks.push({
          id: `preset-neccs-${cur}`,
          date: cur,
          subject: 'neccs',
          title: cur >= '2027-03-28'
            ? 'NECCS C类历年全真套卷限时模拟（120分钟）'
            : '大英赛阅读简答 + 大小作文模板精练',
          minutes: cur >= '2027-03-28' ? 100 : 55,
          phase: '周末模考',
          note: '周日集中练整套节奏，同时留空余吸收本周顺延任务。',
          done: false,
          isPreset: true,
          priority: 'high'
        });
        const [ccpcTitle, ccpcNote] = CCPC_TOPICS[ccpcIdx++ % CCPC_TOPICS.length];
        tasks.push({
          id: `preset-ccpc-${cur}`,
          date: cur,
          subject: 'ccpc',
          title: ccpcTitle,
          minutes: 55,
          phase: 'CCPC 持续线',
          note: ccpcNote,
          done: false,
          isPreset: true,
          priority: 'low'
        });
      }
    }

    // ========== 阶段 3：大英赛决战 + 软考主攻 + CCPC 进阶（4.19 - 5.24） ==========
    else if (cur >= '2027-04-19' && cur <= '2027-05-24') {
      // 4.19 - 4.24 最后一周大英赛冲刺
      if (cur <= '2027-04-24' && (wd === 1 || wd === 3 || wd === 5)) {
        tasks.push({
          id: `preset-neccs-${cur}`,
          date: cur,
          subject: 'neccs',
          title: '大英赛考前冲刺：错题回看 + IQ智力题 + 作文模板默写',
          minutes: 40,
          phase: '考前最后一周',
          note: '稳抓改错、智力题和大小作文三大性价比得分点。',
          done: false,
          isPreset: true,
          priority: 'high'
        });
      }

      // 4.26 起英语重心平滑切回 CET-4（每周三、五 35 分钟）
      if (cur >= '2027-04-26' && (wd === 3 || wd === 5)) {
        tasks.push({
          id: `preset-cet4-${cur}`,
          date: cur,
          subject: 'cet4',
          title: wd === 3 ? 'CET-4 历年真题听力 + 选词/长篇阅读' : 'CET-4 翻译高频词句 + 作文结构精练',
          minutes: 35,
          phase: '四级稳态提分',
          note: '大英赛后无缝承接四级，每周2次轻松稳冲高分。',
          done: false,
          isPreset: true,
          priority: 'normal'
        });
      }

      // CCPC 进阶线接棒（每周四晚 55 分钟 + 周日 80 分钟）
      if (wd === 4 || wd === 0) {
        const [title, note] = CCPC_TOPICS[ccpcIdx++ % CCPC_TOPICS.length];
        tasks.push({
          id: `preset-ccpc-${cur}`,
          date: cur,
          subject: 'ccpc',
          title,
          minutes: wd === 0 ? 80 : 55,
          phase: 'CCPC 进阶主线',
          note,
          done: false,
          isPreset: true,
          priority: 'normal'
        });
      }
    }

    // ========== 阶段 4：蓝桥杯国赛 + CET-4 决战 + 期末保 GPA（5.25 - 6.30） ==========
    else if (cur >= '2027-05-25' && cur <= PLAN_END) {
      // 5.25 - 6.11：CET-4 冲刺 + 蓝桥杯国赛（如晋级）
      if (cur <= '2027-06-11') {
        if (wd === 1 || wd === 3 || wd === 5) {
          tasks.push({
            id: `preset-cet4-${cur}`,
            date: cur,
            subject: 'cet4',
            title: wd === 5 ? 'CET-4 完整真题限时模考（听力+阅读+翻译写作）' : 'CET-4 真题精析：高频错题与作文翻译模板',
            minutes: wd === 5 ? 75 : 40,
            phase: '四级考前冲刺',
            note: '瞄准 550+ 高分通过，顺手为大二上 CET-6 冲 560 蓄力。',
            done: false,
            isPreset: true,
            priority: 'high'
          });
        }
        if (wd === 2 || wd === 6) {
          tasks.push({
            id: `preset-lq-${cur}`,
            date: cur,
            subject: 'lanqiao',
            title: LANQIAO_NATIONAL_TOPICS[lqNatIdx++ % LANQIAO_NATIONAL_TOPICS.length],
            minutes: wd === 6 ? 85 : 50,
            phase: '国赛备战（若未晋级可一键删除）',
            note: '若省赛一等奖晋级6月国赛则按此推进；未晋级可直接转为 CCPC 或期末专业课复习。',
            done: false,
            isPreset: true,
            priority: 'normal'
          });
        }
        if (wd === 0) {
          const [title, note] = CCPC_TOPICS[ccpcIdx++ % CCPC_TOPICS.length];
          tasks.push({
            id: `preset-ccpc-${cur}`,
            date: cur,
            subject: 'ccpc',
            title,
            minutes: 70,
            phase: 'CCPC 进阶',
            note,
            done: false,
            isPreset: true,
            priority: 'low'
          });
        }
      }
      // 6.13 - 6.24：期末考试周保 GPA ≥ 3.3（极轻量保算法手感）
      else if (cur >= '2027-06-13' && cur <= '2027-06-24') {
        if (wd === 2 || wd === 5) {
          tasks.push({
            id: `preset-ccpc-${cur}`,
            date: cur,
            subject: 'ccpc',
            title: '期末轻保手感：CF Div.2 A/B/C 速切 1–2 题',
            minutes: 30,
            phase: '期末降载保GPA',
            note: '核心时间全部让路给必修课期末考，死守首次修读 GPA ≥ 3.3。',
            done: false,
            isPreset: true,
            priority: 'low'
          });
        }
      }
      // 6.25 - 6.30：考完转入暑期 CCPC 集训预热
      else if (cur >= '2027-06-25') {
        if (wd !== 0) {
          const [title, note] = CCPC_TOPICS[ccpcIdx++ % CCPC_TOPICS.length];
          tasks.push({
            id: `preset-ccpc-${cur}`,
            date: cur,
            subject: 'ccpc',
            title: `暑期集训预热：${title}`,
            minutes: 90,
            phase: 'CCPC 长期进阶线',
            note,
            done: false,
            isPreset: true,
            priority: 'high'
          });
        }
      }
    }

    cur = addDays(cur, 1);
  }

  // 合并软考任务
  const rkTasks = generateRuankaoTasks(ruankaoMode);
  return [...tasks, ...rkTasks].sort((a, b) => a.date.localeCompare(b.date));
}

// ===== 智能顺延到本周空档算法 =====
export function postponeTasksToSmartSlots(tasks, taskIds, baseDateStr, settings) {
  const targetSet = new Set(taskIds);
  const toMove = tasks.filter((t) => targetSet.has(t.id) && !t.done);
  if (toMove.length === 0) return { movedCount: 0, destinations: {} };

  // 计算未来 7 天（baseDate+1 .. baseDate+7）已有未完成时长
  const candidates = [];
  for (let offset = 1; offset <= 7; offset++) {
    const d = addDays(baseDateStr, offset);
    if (d > PLAN_END) break;
    if (settings.restDays && settings.restDays.includes(d)) continue;
    const budget = getDailyBudget(d, settings);
    const used = tasks
      .filter((t) => t.date === d && !t.done && !targetSet.has(t.id))
      .reduce((s, t) => s + (Number(t.minutes) || 0), 0);
    candidates.push({ date: d, budget, used });
  }

  // 若未来 7 天全被设为休息日，则兜底顺延到下一个非休息日或次日
  if (candidates.length === 0) {
    const fallback = addDays(baseDateStr, 1);
    candidates.push({ date: fallback, budget: 120, used: 0 });
  }

  const destinations = {};
  for (const item of toMove) {
    // 选出“剩余可用空间最大”的一天，防全部堆在明天滚雪球
    candidates.sort((a, b) => (b.budget - b.used) - (a.budget - a.used));
    const best = candidates[0];
    item.date = best.date;
    best.used += Number(item.minutes) || 30;
    destinations[best.date] = (destinations[best.date] || 0) + 1;
  }

  return { movedCount: toMove.length, destinations };
}
