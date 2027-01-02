// SmartExpense Pro v21.0 — Core State, Auth, Cloud Sync & Navigation
// ==================== STORAGE KEYS (100% COMPATIBLE WITH v2/v3/v4) ====================
    const STORE_TX        = 'smartexpense_moze_v2_tx';
    const STORE_ACCOUNTS  = 'smartexpense_moze_v2_accounts';
    const STORE_SETTINGS  = 'smartexpense_moze_v2_settings';
    const STORE_CLOUD     = 'smartexpense_moze_v3_cloud_cfg';
    const STORE_ETF       = 'smartexpense_moze_v4_etf';
    const STORE_ETF_PX    = 'smartexpense_moze_v4_etf_prices';
    const STORE_BANK_BAL  = 'smartexpense_moze_v4_bank_bal';
    const STORE_RECURRING = 'smartexpense_moze_v5_recurring';
    const STORE_CAT_BUDG  = 'smartexpense_moze_v5_cat_budgets';
    const STORE_CUST_CATS = 'smartexpense_moze_v5_custom_cats';
    const STORE_COMPARE   = 'smartexpense_ios_compare_v1';
    const STORE_SPLIT     = 'smartexpense_ios_split_v1';
    const STORE_DEBTS     = 'smartexpense_v16_debts';
    const STORE_GOALS     = 'smartexpense_v18_goals';
    const STORE_LOANS     = 'smartexpense_v18_loans';
    const STORE_LEDGERS   = 'smartexpense_v18_ledgers';
    const STORE_PIN       = 'smartexpense_v18_pin_hash';
    const STORE_MERCHANTS = 'smartexpense_v195_merchant_rules';
    const STORE_TEMPLATES = 'smartexpense_v196_quick_templates';
    const STORE_NW_SNAPS  = 'smartexpense_v24_nw_snapshots';
    const STORE_ONBOARD   = 'smartexpense_v196_onboarded';
    const STORE_LEGACY_KEY = 'smartexpense_v20_last_legacy_key';
    const STORE_FB_CONFIG  = 'smartexpense_v20_fb_config';
    const STORE_SAFETY_SNAPS = 'smartexpense_v266_safety_snaps';
    const STORE_LAST_AUTO_BAK = 'smartexpense_v266_last_auto_bak';
    let __cloudHydratedPath = '';
    let __lastKnownCloudMeta = null;
    let __allowIntentionalMetaUntil = 0;
    let __cachedCloudSafetySnap = null;

    // ==================== BUILT-IN CATEGORIES & TAGS ====================
    const BASE_EXPENSE_CATS = [
      { id: '飲食', emoji: '🍔', color: '#F43F5E', subs: ['早餐', '午餐', '晚餐', '手搖飲料', '宵夜點心', '聚餐'] },
      { id: '交通', emoji: '🛵', color: '#3B82F6', subs: ['加油', '機車保養', '停車費', '捷運公車', '計程車'] },
      { id: '日用品', emoji: '🧻', color: '#10B981', subs: ['超市採買', '生活耗材', '個人清潔', '寵物貓咪'] },
      { id: '娛樂', emoji: '🎮', color: '#8B5CF6', subs: ['遊戲課金', '串流訂閱', '電影聚會', '旅遊出遊'] },
      { id: '3C電子', emoji: '💻', color: '#0EA5E9', subs: ['電腦周邊', '手機配件', '軟體訂閱', '維修保固'] },
      { id: '購物', emoji: '🛍️', color: '#EC4899', subs: ['服飾配件', '網購蝦皮', '美妝保養', '禮物'] },
      { id: '居家', emoji: '🏠', color: '#F59E0B', subs: ['房租水電', '網路電信', '固定扣款'] },
      { id: '醫療', emoji: '💊', color: '#14B8A6', subs: ['掛號看診', '藥局保健', '保險費'] },
      { id: '學習', emoji: '📚', color: '#6366F1', subs: ['書籍文具', '課程報名', '專題材料'] },
      { id: '其他', emoji: '📦', color: '#64748B', subs: ['雜項支出', '手續費', '合購分攤', '餘額調整'] }
    ];

    const BASE_INCOME_CATS = [
      { id: '薪資', emoji: '💼', color: '#10B981', subs: ['正職薪水', '打工兼職', '接案收入'] },
      { id: '零用獎金', emoji: '🧧', color: '#F59E0B', subs: ['生活費', '獎學金', '年終獎金'] },
      { id: '回饋投資', emoji: '📈', color: '#3B82F6', subs: ['ETF配息', '刷卡回饋', '活存利息', '發票中獎'] },
      { id: '代墊收回', emoji: '🤝', color: '#8B5CF6', subs: ['合購收款', '聚餐分帳', '退款入帳'] },
      { id: '其他收入', emoji: '✨', color: '#06B6D4', subs: ['其他入帳', '餘額調整'] }
    ];

    const DEFAULT_TAGS = ['必要', '聚餐', '約會', '貓咪', '衝動消費', '可報帳', '定期定額'];

    const GROUP_META = {
      bank:    { label: '銀行 / 簽帳卡', emoji: '🏦' },
      credit:  { label: '信用卡', emoji: '💳' },
      cash:    { label: '現金帳戶', emoji: '💵' },
      ewallet: { label: '行動支付 / 票證', emoji: '📱' }
    };

    const FALLBACK_RATES_TO_TWD = { TWD: 1, USD: 32.5, JPY: 0.212, KRW: 0.023, EUR: 34.8, HKD: 4.18 };
    let liveRatesToTWD = { ...FALLBACK_RATES_TO_TWD };

    // ==================== STATE ====================
    let transactions = [];
    let accounts = [];
    let etfHoldings = [];
    let etfPrices = {};
    let bankReportedBal = {};
    let recurringRules = [];
    let categoryBudgets = {}; // { '飲食': 8000, ... }
    let customCats = { expense: [], income: [] };
    let settings = { theme: 'light', uiMode: 'pro', simpleMode: false, cnyMode: false, heroMetric: 'expense', v2CozyInit: true, monthlyBudget: 15000, lastAccountId: 'acc_bank1', etfIncludeFee: true, privacyMode: false, cycleStartDay: 1 };
    let compareItems = [];
    let splitState = { title: '合購分攤', members: ['我', '小明', '小華'], items: [] };
    let debts = [];
    let debtFormDir = 'lend';
    let debtListFilter = 'active';
    let debtPersonFilter = '全部';
    let activeMorePanel = '';
    let reportScope = 'month';
    let reportYear = new Date().getFullYear();
    let reportSelectedTag = '';
    let savingGoals = [];
    let loans = [];
    let ledgerProfiles = [];
    let ccStmtAccId = '';
    let ccStmtOffset = 0;
    let pinMode = 'unlock';
    let pinInputBuf = '';
    let pinTempFirst = '';
    let merchantRules = {};
    let qaUserPickedCat = false;
    let qaSmartMultiPending = [];
    let qaVoiceRec = null;
    let quickTemplates = [];
    let netWorthSnapshots = [];
    let qaCurrency = 'TWD';
    let dismissedBillKeys = {};

    // Cloud Sync State
    let cloudCfg = null;
    let fbDb = null;
    let fbAuth = null;
    let fbAuthUser = null;
    let fbAuthBound = false;
    let unsubUserProfile = null;
    let activeSharedDocData = null;
    let pendingSharedJoin = null;
    let cloudStatus = 'local';
    let cloudLastSync = '';
    let cloudErrorMsg = '';
    let unsubMeta = null;
    let unsubTx = null;
    let suppressRemoteWrite = false;

    // UI State
    let viewYear = new Date().getFullYear();
    let viewMonth = new Date().getMonth();
    let ledgerViewMode = 'list'; // list | calendar
    let selectedCalDate = '';
    let ledgerFilter = '全部';
    let repChartType = 'expense';

    // Quick-Add Modal State
    let qaType = 'expense';
    let qaCategory = '飲食';
    let qaSubcat = '午餐';
    let qaSelectedTags = [];
    let kpExpr = '';
    let modalPhotoDataUrl = '';
    let pendingCsvDiff = [];

    // ==================== HELPERS ====================
    const CATEGORY_EMOJI_LIBRARY = [
      { group: '飲食', items: ['🍔','🍱','🍜','🍣','🍕','🥐','🧋','☕','🍰','🍺','🍲','🥗','🍎','🥩','🍦','🥪','🍙','🥟','🍛','🍗'] },
      { group: '交通', items: ['🛵','🚗','⛽','🚇','🚌','🚄','🚕','✈️','🅿️','🚲','🚢','🛣️','🔧','🚨'] },
      { group: '購物', items: ['🛍️','👕','👟','💄','👜','📦','🎁','🕶️','💍','🧴','🛒','🧢','👗','⌚'] },
      { group: '居家', items: ['🏠','💡','💧','📱','🌐','🛋️','🧹','🛏️','🔑','📺','🪴','🧺','🔥','🧻'] },
      { group: '娛樂', items: ['🎮','🎬','🎵','🎤','🏋️','🏕️','🎟️','🎳','🍻','🎲','🎨','🎢','🏖️','🕹️'] },
      { group: '醫療', items: ['🏥','💊','🦷','🩺','🧘','💉','👓','🩹','🧪','🫀'] },
      { group: '寵物', items: ['🐱','🐶','🐾','🦴','🐠','🐹','🦜','🐇'] },
      { group: '學習工作', items: ['📚','🎓','💻','✏️','📖','🧠','🖨️','📎','💼','🗂️'] },
      { group: '人情社交', items: ['🧧','💐','🎂','🥂','🤝','💌','👶','💒','🎉','❤️'] },
      { group: '金融投資', items: ['💰','💳','🏦','📈','📉','💵','🪙','🧾','💸','📊','🏆','💎'] }
    ];
    const CATEGORY_COLOR_PALETTE = [
      '#F43F5E','#EF4444','#DC2626','#F97316','#F59E0B','#EAB308','#84CC16','#22C55E',
      '#10B981','#14B8A6','#06B6D4','#0EA5E9','#3B82F6','#2563EB','#6366F1','#8B5CF6',
      '#A855F7','#D946EF','#EC4899','#FB7185','#F472B6','#78716C','#64748B','#334155'
    ];
    let activeEmojiGroup = { qa: '飲食', mgr: '飲食' };
    let qaNewCatMode = 'prefill'; // 'prefill' | 'fresh'

    function renderEmojiAndColorPickers(scope) {
      const tabsEl = document.getElementById(scope + 'EmojiTabs');
      const gridEl = document.getElementById(scope + 'EmojiGrid');
      const palEl  = document.getElementById(scope + 'ColorPalette');
      const emojiInput = document.getElementById(scope === 'qa' ? 'qaNewCatEmoji' : 'newCatEmoji');
      const colorInput = document.getElementById(scope === 'qa' ? 'qaNewCatColor' : 'newCatColor');
      if (!tabsEl || !gridEl || !palEl) return;

      const curGroup = activeEmojiGroup[scope] || CATEGORY_EMOJI_LIBRARY[0].group;
      const curEmoji = emojiInput ? emojiInput.value.trim() : '';
      const curColor = (colorInput ? colorInput.value : '#F43F5E').toUpperCase();

      tabsEl.innerHTML = CATEGORY_EMOJI_LIBRARY.map(g =>
        `<button type="button" class="emoji-cat-tab ${g.group === curGroup ? 'active' : ''}" onclick="setEmojiPickerGroup('${scope}','${g.group}')">${g.group}</button>`
      ).join('');

      const grpObj = CATEGORY_EMOJI_LIBRARY.find(g => g.group === curGroup) || CATEGORY_EMOJI_LIBRARY[0];
      gridEl.innerHTML = grpObj.items.map(em =>
        `<button type="button" class="emoji-opt ${em === curEmoji ? 'active' : ''}" onclick="pickCategoryEmoji('${scope}','${em}')">${em}</button>`
      ).join('');

      palEl.innerHTML = CATEGORY_COLOR_PALETTE.map(hex =>
        `<button type="button" class="color-swatch ${hex.toUpperCase() === curColor ? 'active' : ''}" style="background:${hex};" title="${hex}" onclick="pickCategoryColor('${scope}','${hex}')"></button>`
      ).join('');
    }

    function setEmojiPickerGroup(scope, grp) {
      activeEmojiGroup[scope] = grp;
      renderEmojiAndColorPickers(scope);
    }

    function pickCategoryEmoji(scope, em) {
      const el = document.getElementById(scope === 'qa' ? 'qaNewCatEmoji' : 'newCatEmoji');
      if (el) el.value = em;
      renderEmojiAndColorPickers(scope);
    }

    function pickCategoryColor(scope, hex) {
      const el = document.getElementById(scope === 'qa' ? 'qaNewCatColor' : 'newCatColor');
      if (el) el.value = hex;
      syncColorSwatches(scope, hex);
    }

    function syncColorSwatches(scope, hex) {
      const palEl = document.getElementById(scope + 'ColorPalette');
      if (!palEl) return;
      const target = String(hex || '').toUpperCase();
      palEl.querySelectorAll('.color-swatch').forEach(btn => {
        btn.classList.toggle('active', (btn.getAttribute('title') || '').toUpperCase() === target);
      });
    }

    function getAllCats(type) {
      const base = type === 'income' ? BASE_INCOME_CATS : BASE_EXPENSE_CATS;
      const custom = (type === 'income' ? customCats.income : customCats.expense) || [];
      const map = new Map();
      base.forEach(c => map.set(c.id, { ...c, subs: [...(c.subs || [])] }));
      custom.forEach(c => {
        if (map.has(c.id)) {
          const prev = map.get(c.id);
          const mergedSubs = Array.from(new Set([...(prev.subs || []), ...(c.subs || [])]));
          map.set(c.id, { ...prev, emoji: c.emoji || prev.emoji, color: c.color || prev.color, subs: mergedSubs });
        } else {
          map.set(c.id, { ...c, subs: [...(c.subs || [])] });
        }
      });
      return Array.from(map.values());
    }

    function formatDateYMD(dt) {
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    }

    function getCycleDateRange(year, month) {
      const startDay = Math.min(28, Math.max(1, parseInt(settings.cycleStartDay || 1, 10) || 1));
      if (startDay === 1) {
        const s = new Date(year, month, 1);
        const e = new Date(year, month + 1, 0);
        return { start: s, end: e, startStr: formatDateYMD(s), endStr: formatDateYMD(e), label: `${year} 年 ${month + 1} 月`, isCustomCycle: false };
      }
      const s = new Date(year, month, startDay);
      const e = new Date(year, month + 1, startDay - 1);
      const sLbl = `${s.getMonth() + 1}/${String(s.getDate()).padStart(2, '0')}`;
      const eLbl = `${e.getMonth() + 1}/${String(e.getDate()).padStart(2, '0')}`;
      return { start: s, end: e, startStr: formatDateYMD(s), endStr: formatDateYMD(e), label: `${sLbl} ~ ${eLbl}`, isCustomCycle: true };
    }

    function isTxInCycle(tx, cycleRange) {
      return !!(tx && tx.date && tx.date >= cycleRange.startStr && tx.date <= cycleRange.endStr);
    }

    function promptCycleStartDay() {
      const cur = Math.min(28, Math.max(1, parseInt(settings.cycleStartDay || 1, 10) || 1));
      const val = prompt('設定每月帳務與預算結算起始日（輸入 1 ~ 28，例如 5 號領薪就填 5，預設為 1）：', String(cur));
      if (val === null) return;
      const n = parseInt(val, 10);
      if (isNaN(n) || n < 1 || n > 28) { showToast('請輸入 1 ~ 28 之間的日期'); return; }
      settings.cycleStartDay = n;
      saveAllData(true);
      renderAll();
      showToast(n === 1 ? '✅ 已重設為每月 1 日（標準自然月）' : `✅ 已設定每月 ${n} 日起算結算週期！`);
    }

    function todayStr(offset = 0) {
      const d = new Date(); d.setDate(d.getDate() + offset);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    function nowTimeStr() {
      const d = new Date();
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    }
    function parseLocalDate(str) {
      if (!str) return null;
      const p = str.split('-').map(Number);
      if (p.length !== 3 || p.some(isNaN)) return null;
      return new Date(p[0], p[1] - 1, p[2]);
    }
    function addMonthsToDateStr(dateStr, addM) {
      const d = parseLocalDate(dateStr) || new Date();
      const target = new Date(d.getFullYear(), d.getMonth() + addM, Math.min(d.getDate(), 28));
      return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`;
    }
    function escapeHtml(s) {
      return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    }
    function fmtMoney(n, signed = false) {
      if (settings.privacyMode) return '••••';
      const num = Math.round(Number(n) || 0);
      const abs = '$' + Math.abs(num).toLocaleString('zh-TW');
      if (signed) return num > 0 ? '+' + abs : (num < 0 ? '-' + abs : '$0');
      return num < 0 ? '-' + abs : abs;
    }
    function fmtMoneyRaw(n, signed = false) {
      const num = Math.round(Number(n) || 0);
      const abs = '$' + Math.abs(num).toLocaleString('zh-TW');
      if (signed) return num > 0 ? '+' + abs : (num < 0 ? '-' + abs : '$0');
      return num < 0 ? '-' + abs : abs;
    }
    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg; el.classList.add('show');
      clearTimeout(window._toastTimer);
      window._toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
    }
    function getCatMeta(type, catId) {
      if (type === 'transfer') return { id: '轉帳', emoji: '⇄', color: '#3B82F6', subs: [] };
      const list = getAllCats(type);
      return list.find(c => c.id === catId) || list[list.length - 1];
    }
    function getAccountById(id) {
      return accounts.find(a => a.id === id) || accounts[0] || { id: 'acc_ctbc', name: '中信簽帳卡', group: 'bank', color: '#0D9488' };
    }
    function calcAccountBalance(accId) {
      const acc = accounts.find(a => a.id === accId);
      if (!acc) return 0;
      let bal = Number(acc.initialBalance || 0);
      transactions.forEach(tx => {
        const amt = Number(tx.amount || 0), fee = Number(tx.fee || 0);
        if (tx.type === 'expense' && tx.accountId === accId) bal -= amt;
        else if (tx.type === 'income' && tx.accountId === accId) bal += amt;
        else if (tx.type === 'transfer') {
          if (tx.fromAccountId === accId) bal -= (amt + fee);
          if (tx.toAccountId === accId) bal += amt;
        }
      });
      return bal;
    }
    function evalMathExpr(expr) {
      const cleaned = String(expr || '').replace(/[^0-9.+\-*/]/g, '');
      if (!cleaned) return 0;
      const tokens = cleaned.match(/(\d+\.?\d*|\.\d+|[+\-*/])/g);
      if (!tokens) return 0;
      let norm = [];
      for (const t of tokens) {
        if (['+','-','*','/'].includes(t)) {
          if (!norm.length) { if (t === '-') norm.push('0', '-'); }
          else if (['+','-','*','/'].includes(norm[norm.length - 1])) norm[norm.length - 1] = t;
          else norm.push(t);
        } else norm.push(t);
      }
      if (norm.length && ['+','-','*','/'].includes(norm[norm.length - 1])) norm.pop();
      if (!norm.length) return 0;
      let stack = [parseFloat(norm[0]) || 0];
      for (let i = 1; i < norm.length; i += 2) {
        const op = norm[i], val = parseFloat(norm[i + 1]) || 0;
        if (op === '*') stack[stack.length - 1] *= val;
        else if (op === '/') stack[stack.length - 1] = val !== 0 ? stack[stack.length - 1] / val : stack[stack.length - 1];
        else stack.push(op, val);
      }
      let res = stack[0];
      for (let i = 1; i < stack.length; i += 2) {
        if (stack[i] === '+') res += stack[i + 1];
        else if (stack[i] === '-') res -= stack[i + 1];
      }
      return isFinite(res) ? Math.max(0, Math.round(res * 100) / 100) : 0;
    }

    // ==================== PERSONAL PRESETS ====================
    function buildPersonalDefaultAccounts() {
      return [
        { id: 'acc_ctbc',    name: '中信簽帳卡（主力）', group: 'bank',   initialBalance: 0, creditLimit: 0, color: '#0D9488' },
        { id: 'acc_taishin', name: '台新簽帳卡（繳卡費中轉）', group: 'bank', initialBalance: 0, creditLimit: 0, color: '#F59E0B' },
        { id: 'acc_card',    name: '台新信用卡', group: 'credit', initialBalance: 0, creditLimit: 50000, billingDay: 15, dueDay: 2, color: '#E11D48' },
        { id: 'acc_cash',    name: '現金錢包', group: 'cash',   initialBalance: 1000, creditLimit: 0, color: '#10B981' }
      ];
    }

    function buildUniversalDefaultAccounts() {
      return [
        { id: 'acc_bank1',   name: '主力銀行帳戶',    group: 'bank',    initialBalance: 0, creditLimit: 0, color: '#0D9488' },
        { id: 'acc_credit',  name: '主力信用卡',      group: 'credit',  initialBalance: 0, creditLimit: 50000, billingDay: 15, dueDay: 2, cashbackRate: 3, cashbackCap: 10000, color: '#E11D48' },
        { id: 'acc_cash',    name: '現金錢包',        group: 'cash',    initialBalance: 0, creditLimit: 0, color: '#10B981' },
        { id: 'acc_ewallet', name: '行動支付 / 票證', group: 'ewallet', initialBalance: 0, creditLimit: 0, color: '#2563EB' }
      ];
    }

    function applyUniversalBankPreset() {
      if (!confirm('套用「大眾通用帳戶組（主力銀行、主力信用卡、現金、行動支付）」嗎？（現有明細會保留，系統會先自動建立還原點）')) return;
      createSafetySnapshot('套用大眾帳戶範本前備份', true, false);
      markIntentionalMetaEdit_(8000);
      accounts = buildUniversalDefaultAccounts();
      settings.lastAccountId = 'acc_bank1';
      saveAllData(true); renderAll();
      showToast('✅ 已套用大眾通用帳戶組！（已自動建立還原點）');
    }

    function applyPersonalBankPreset() {
      if (!confirm('套用「中信簽帳卡、台新簽帳卡、台新信用卡、現金」帳戶組嗎？（現有明細會保留，系統會先自動建立還原點）')) return;
      createSafetySnapshot('套用個人帳戶範本前備份', true, false);
      markIntentionalMetaEdit_(8000);
      accounts = buildPersonalDefaultAccounts();
      settings.lastAccountId = 'acc_ctbc';
      saveAllData(true); renderAll();
      showToast('✅ 已套用雙銀行中轉帳戶組！（已自動建立還原點）');
    }

    // ==================== v2.6.6 ZERO-DATA-LOSS SAFETY SHIELD & TIME-MACHINE ====================
    function isDemoModeActive_() {
      try { return localStorage.getItem('smartexpense_v25_demo_mode') === '1'; } catch { return false; }
    }

    function markIntentionalMetaEdit_(ms = 6000) {
      __allowIntentionalMetaUntil = Math.max(__allowIntentionalMetaUntil, Date.now() + ms);
    }

    function getCurrentLedgerPathKey_() {
      if (!cloudCfg) return '';
      if (cloudCfg.mode === 'account' && fbAuthUser?.uid) {
        return cloudCfg.isShared
          ? `shared:${cloudCfg.ledgerId || 'shared'}`
          : `user:${fbAuthUser.uid}:${cloudCfg.ledgerId || 'main'}`;
      }
      if (cloudCfg.syncKey) return `legacy:${cloudCfg.syncKey}`;
      return '';
    }

    function getCloudBackupDocRef_() {
      if (!fbDb || !isAccountAuthActive() || !cloudCfg || cloudCfg.mode !== 'account' || cloudCfg.isShared) return null;
      const lid = (cloudCfg.ledgerId || 'main') + '__autobackup';
      return fbDb.collection('users').doc(fbAuthUser.uid).collection('ledgers').doc(lid);
    }

    function isUniversalDefaultAccountsOnly_(accs) {
      if (!Array.isArray(accs) || !accs.length) return true;
      const defIds = new Set(['acc_bank1', 'acc_credit', 'acc_cash', 'acc_ewallet']);
      if (accs.length > 4) return false;
      return accs.every(a => a && defIds.has(a.id) && Number(a.initialBalance || 0) === 0);
    }

    function summarizeMetaRichness_(d) {
      const accs = Array.isArray(d?.accounts) ? d.accounts : [];
      const etfs = Array.isArray(d?.etfHoldings) ? d.etfHoldings : [];
      const gls  = Array.isArray(d?.savingGoals) ? d.savingGoals : [];
      const dbs  = Array.isArray(d?.debts) ? d.debts : [];
      const lns  = Array.isArray(d?.loans) ? d.loans : [];
      const recs = Array.isArray(d?.recurringRules) ? d.recurringRules : [];
      const nws  = Array.isArray(d?.netWorthSnapshots) ? d.netWorthSnapshots : [];
      const hasNonDefaultAcc = accs.length > 0 && !isUniversalDefaultAccountsOnly_(accs);
      const score = (hasNonDefaultAcc ? 3 : 0) + etfs.length * 2 + gls.length * 2 + dbs.length + lns.length + recs.length + nws.length;
      return {
        accCount: accs.length,
        hasNonDefaultAcc,
        etfCount: etfs.length,
        goalCount: gls.length,
        debtCount: dbs.length,
        loanCount: lns.length,
        recCount: recs.length,
        nwCount: nws.length,
        score
      };
    }

    function detectCatastrophicMetaDrop_(prevRich, nextRich, nextAccounts) {
      if (!nextRich || nextRich.accCount === 0) return '帳戶清單為空';
      if (!prevRich) return '';
      if (prevRich.hasNonDefaultAcc && isUniversalDefaultAccountsOnly_(nextAccounts)) {
        return '原本的自訂帳戶與餘額即將被空白預設帳戶覆蓋';
      }
      const cols = [
        ['台股/ETF 持股', prevRich.etfCount, nextRich.etfCount],
        ['存錢目標', prevRich.goalCount, nextRich.goalCount],
        ['借還款紀錄', prevRich.debtCount, nextRich.debtCount],
        ['貸款資料', prevRich.loanCount, nextRich.loanCount],
        ['固定收支規則', prevRich.recCount, nextRich.recCount]
      ];
      const wipedNames = [];
      let multiItemWiped = '';
      cols.forEach(([label, p, n]) => {
        if (p >= 1 && n === 0) {
          wipedNames.push(`${label}(原 ${p} 筆)`);
          if (p >= 2) multiItemWiped = `${label}從 ${p} 筆突降為 0`;
        }
      });
      if (wipedNames.length >= 2) return `多項資料同時歸零：${wipedNames.join('、')}`;
      if (multiItemWiped) return multiItemWiped;
      return '';
    }

    function readLocalSafetySnapshots_() {
      try {
        const arr = JSON.parse(localStorage.getItem(STORE_SAFETY_SNAPS) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch { return []; }
    }

    function buildCurrentSafetySnapshotObj_(reason = '自動備份') {
      const strippedTxs = (window.ReceiptDB && ReceiptDB.stripForLocalStorage)
        ? ReceiptDB.stripForLocalStorage(transactions)
        : transactions.map(t => ({ ...t, photo: '' }));
      const base = {
        id: 'snap_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        ts: Date.now(),
        reason: String(reason || '自動備份').slice(0, 40),
        txCount: transactions.length,
        accounts: JSON.parse(JSON.stringify(accounts || [])),
        settings: JSON.parse(JSON.stringify(settings || {})),
        etfHoldings: JSON.parse(JSON.stringify(etfHoldings || [])),
        etfPrices: JSON.parse(JSON.stringify(etfPrices || {})),
        bankReportedBal: JSON.parse(JSON.stringify(bankReportedBal || {})),
        recurringRules: JSON.parse(JSON.stringify(recurringRules || [])),
        categoryBudgets: JSON.parse(JSON.stringify(categoryBudgets || {})),
        customCats: JSON.parse(JSON.stringify(customCats || { expense: [], income: [] })),
        debts: JSON.parse(JSON.stringify(debts || [])),
        savingGoals: JSON.parse(JSON.stringify(savingGoals || [])),
        loans: JSON.parse(JSON.stringify(loans || [])),
        merchantRules: JSON.parse(JSON.stringify(merchantRules || {})),
        quickTemplates: JSON.parse(JSON.stringify(quickTemplates || [])),
        netWorthSnapshots: JSON.parse(JSON.stringify(netWorthSnapshots || []))
      };
      try {
        const txJson = JSON.stringify(strippedTxs);
        if (txJson.length < 320000) base.transactions = strippedTxs;
      } catch {}
      return base;
    }

    async function mirrorSnapshotToCloudSafetyDoc_(snapObj) {
      const bakRef = getCloudBackupDocRef_();
      if (!bakRef || !navigator.onLine || !window.__JUTUN_BOOT_OK || isDemoModeActive_()) return false;
      const newRich = summarizeMetaRichness_(snapObj);
      if (newRich.accCount === 0 || (newRich.score === 0 && (snapObj.txCount || 0) === 0)) return false;
      try {
        const curSnap = await bakRef.get();
        if (curSnap.exists) {
          const prevRich = summarizeMetaRichness_(curSnap.data());
          const dropMsg = detectCatastrophicMetaDrop_(prevRich, newRich, snapObj.accounts);
          if (dropMsg) {
            console.warn('[JuTun Guard] Refused to overwrite cloud safety mirror with degraded state:', dropMsg);
            return false;
          }
        }
        const cloudCopy = { ...snapObj };
        delete cloudCopy.transactions;
        cloudCopy.backedUpAt = Date.now();
        await bakRef.set(cloudCopy, { merge: false });
        __cachedCloudSafetySnap = cloudCopy;
        return true;
      } catch (e) {
        console.warn('[JuTun Guard] Cloud mirror backup skipped:', e?.message || e);
        return false;
      }
    }

    function createSafetySnapshot(reason = '自動備份', alsoCloud = false, showNotice = false) {
      if (!window.__JUTUN_BOOT_OK || isDemoModeActive_()) return null;
      if (!Array.isArray(accounts) || !accounts.length) return null;
      const snap = buildCurrentSafetySnapshotObj_(reason);
      const list = readLocalSafetySnapshots_();
      const nextList = [snap, ...list].slice(0, 5).map((item, idx) => {
        if (idx >= 2 && item && item.transactions) {
          const copy = { ...item };
          delete copy.transactions;
          return copy;
        }
        return item;
      });
      try {
        localStorage.setItem(STORE_SAFETY_SNAPS, JSON.stringify(nextList));
      } catch {
        try {
          const slim = nextList.slice(0, 3).map(item => {
            const copy = { ...item };
            delete copy.transactions;
            return copy;
          });
          localStorage.setItem(STORE_SAFETY_SNAPS, JSON.stringify(slim));
        } catch {}
      }
      if (alsoCloud) {
        mirrorSnapshotToCloudSafetyDoc_(snap);
      }
      if (showNotice) showToast('📸 已建立安全還原點（本機＋雲端鏡像）！');
      return snap;
    }

    function maybeRunPeriodicSafetyBackup_(reason = '每日自動安全備份') {
      if (!window.__JUTUN_BOOT_OK || isDemoModeActive_()) return;
      const rich = summarizeMetaRichness_({ accounts, etfHoldings, savingGoals, debts, loans, recurringRules, netWorthSnapshots });
      if (rich.score === 0 && transactions.length === 0) return;
      const lastTs = parseInt(localStorage.getItem(STORE_LAST_AUTO_BAK) || '0', 10) || 0;
      if (Date.now() - lastTs < 6 * 3600 * 1000) return;
      localStorage.setItem(STORE_LAST_AUTO_BAK, String(Date.now()));
      createSafetySnapshot(reason, true, false);
    }

    // ==================== v20.0 FIREBASE AUTH + STRICT CLOUD SYNC ====================
    const RECOMMENDED_FIRESTORE_RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 1. 個人私有資料與個人帳本（嚴格鎖定本人 UID）
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      match /ledgers/{ledgerId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
        match /transactions/{txId} {
          allow read, write: if request.auth != null && request.auth.uid == userId;
        }
      }
    }

    // 2. 白名單共享帳本（僅成員可讀寫；持正確邀請碼可自我加入）
    match /shared_ledgers/{ledgerId} {
      allow create: if request.auth != null
        && request.resource.data.ownerUid == request.auth.uid
        && request.auth.uid in request.resource.data.members;

      allow read: if request.auth != null
        && request.auth.uid in resource.data.members;

      allow update: if request.auth != null && (
        // 既有成員正常寫入帳本資料（且不能篡改 ownerUid）
        (request.auth.uid in resource.data.members
          && request.resource.data.ownerUid == resource.data.ownerUid
          && (request.auth.uid == resource.data.ownerUid
              || (!request.resource.data.diff(resource.data).affectedKeys().hasAny(['members', 'inviteCode', 'allowJoinByCode']))))
        ||
        // 持有效邀請碼加入白名單（僅能新增自己 UID，不可移人或讀資料）
        (resource.data.allowJoinByCode == true
          && request.resource.data.lastJoinCode == resource.data.inviteCode
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['members', 'memberInfo', 'lastJoinCode', 'updatedAt'])
          && request.resource.data.members.hasAll(resource.data.members)
          && request.resource.data.members.size() == resource.data.members.size() + 1
          && request.auth.uid in request.resource.data.members)
      );

      allow delete: if request.auth != null && resource.data.ownerUid == request.auth.uid;

      match /transactions/{txId} {
        allow read, write: if request.auth != null
          && request.auth.uid in get(/databases/$(database)/documents/shared_ledgers/$(ledgerId)).data.members;
      }
    }
  }
}`;

    function getEffectiveFirebaseConfig() {
      if (window.SMARTEXPENSE_PUBLIC_FIREBASE && window.SMARTEXPENSE_PUBLIC_FIREBASE.apiKey && window.SMARTEXPENSE_PUBLIC_FIREBASE.projectId) {
        return window.SMARTEXPENSE_PUBLIC_FIREBASE;
      }
      if (cloudCfg?.config?.apiKey && cloudCfg?.config?.projectId) return cloudCfg.config;
      try {
        const saved = JSON.parse(localStorage.getItem(STORE_FB_CONFIG) || 'null');
        if (saved?.apiKey && saved?.projectId) return saved;
      } catch {}
      return null;
    }

    function isAccountAuthActive() {
      return !!(fbAuthUser && !fbAuthUser.isAnonymous);
    }

    function getLedgerDocRef() {
      if (!fbDb || !cloudCfg) return null;
      if (cloudCfg.mode === 'account' && isAccountAuthActive()) {
        const lid = cloudCfg.ledgerId || 'main';
        if (cloudCfg.isShared) return fbDb.collection('shared_ledgers').doc(lid);
        return fbDb.collection('users').doc(fbAuthUser.uid).collection('ledgers').doc(lid);
      }
      if (cloudCfg.syncKey) {
        return fbDb.collection('smartexpense_ledgers').doc(cloudCfg.syncKey);
      }
      return null;
    }

    function renderAuthPanelUI() {
      const signedIn = isAccountAuthActive();
      const inBox = document.getElementById('authSignedInBox');
      const outBox = document.getElementById('authSignedOutBox');
      const migCard = document.getElementById('authMigrateCard');
      const noCfg = document.getElementById('authNoConfigNotice');
      const rulesBox = document.getElementById('firestoreRulesPreview');
      if (rulesBox && !rulesBox.textContent) rulesBox.textContent = RECOMMENDED_FIRESTORE_RULES;

      if (inBox) inBox.style.display = signedIn ? 'block' : 'none';
      if (outBox) outBox.style.display = signedIn ? 'none' : 'block';
      if (migCard) migCard.style.display = signedIn ? 'block' : 'none';

      const effCfg = getEffectiveFirebaseConfig();
      if (noCfg) noCfg.style.display = (!signedIn && !effCfg) ? 'block' : 'none';

      if (signedIn && fbAuthUser) {
        const name = fbAuthUser.displayName || (fbAuthUser.email ? fbAuthUser.email.split('@')[0] : '已登入會員');
        const email = fbAuthUser.email || '已認證個人帳號';
        const avEl = document.getElementById('authAvatarBox');
        if (avEl) {
          avEl.innerHTML = fbAuthUser.photoURL
            ? `<img src="${escapeHtml(fbAuthUser.photoURL)}" alt="avatar" referrerpolicy="no-referrer" />`
            : escapeHtml(name.slice(0, 1).toUpperCase());
        }
        const nEl = document.getElementById('authUserName'); if (nEl) nEl.textContent = name;
        const eEl = document.getElementById('authUserEmail'); if (eEl) eEl.textContent = email;

        const curL = getCurrentLedgerProfile();
        const lb = document.getElementById('authActiveLedgerBadge');
        if (lb) lb.textContent = curL ? `${curL.emoji || '📒'} ${curL.name}` : '📒 我的主帳本';

        const pEl = document.getElementById('authUidPathText');
        if (pEl) {
          const pathStr = cloudCfg?.isShared
            ? `shared_ledgers/${cloudCfg.ledgerId || 'shared'}`
            : `users/${fbAuthUser.uid}/ledgers/${cloudCfg?.ledgerId || 'main'}`;
          pEl.textContent = `路徑：${pathStr}`;
        }

        const legInp = document.getElementById('migrateLegacyKeyInput');
        if (legInp && !legInp.value) {
          const lastKey = localStorage.getItem(STORE_LEGACY_KEY) || '';
          if (lastKey) legInp.value = lastKey;
        }
      }

      const rowTitle = document.getElementById('moreRowAccountTitle');
      if (rowTitle) {
        rowTitle.textContent = signedIn
          ? (fbAuthUser.displayName || fbAuthUser.email || '已登入帳號')
          : '帳號登入與雲端同步';
      }
      const modeBdg = document.getElementById('ledgerAuthModeBadge');
      if (modeBdg) {
        modeBdg.textContent = signedIn ? '🔒 帳號安全模式' : (cloudCfg?.syncKey ? '舊版同步碼' : '本機模式');
        modeBdg.className = 'badge ' + (signedIn ? 'green' : (cloudCfg?.syncKey ? 'amber' : 'blue'));
      }
      const typeWrap = document.getElementById('newLedgerTypeWrap');
      const legKeyWrap = document.getElementById('newLedgerLegacyKeyWrap');
      if (typeWrap) typeWrap.style.display = signedIn ? 'block' : 'none';
      if (legKeyWrap) legKeyWrap.style.display = signedIn ? 'none' : 'block';
      if (window.DevAnalytics && DevAnalytics.syncAdminEntryUI) DevAnalytics.syncAdminEntryUI();
    }

    function setCloudUI(state, errMsg = '') {
      cloudStatus = state; cloudErrorMsg = errMsg;
      const pill = document.getElementById('cloudPill'), txt = document.getElementById('cloudPillText');
      const badge = document.getElementById('cloudStateBadge'), detail = document.getElementById('cloudStatusDetail');
      const manualBtns = document.getElementById('cloudManualBtns'), discBtn = document.getElementById('fbDisconnectBtn');
      const signedIn = isAccountAuthActive();
      if (pill) pill.className = 'cloud-pill' + (state !== 'local' ? ' ' + state : '');

      if (state === 'local') {
        if (txt) txt.textContent = '本機 / 登入';
        if (badge) { badge.className = 'badge blue'; badge.textContent = '未登入'; }
        if (manualBtns) manualBtns.style.display = 'none';
        if (discBtn) discBtn.style.display = 'none';
        if (detail) detail.innerHTML = '目前為本機離線模式。登入 Email 帳號即可跨裝置安全同步，資料嚴格隔離於本人 UID。';
      } else if (state === 'syncing') {
        if (txt) txt.textContent = '同步中...';
        if (badge) { badge.className = 'badge amber'; badge.textContent = '連線中'; }
        if (manualBtns) manualBtns.style.display = signedIn ? 'none' : 'flex';
        if (discBtn) discBtn.style.display = signedIn ? 'none' : 'inline-flex';
        if (detail) detail.innerHTML = `正在安全連線至 <strong>${escapeHtml(cloudCfg?.config?.projectId || '')}</strong>...`;
      } else if (state === 'connected') {
        if (txt) txt.textContent = signedIn ? '帳號同步' : '雲端同步';
        if (badge) { badge.className = 'badge green'; badge.textContent = signedIn ? '已認證同步' : '舊版連線'; }
        if (manualBtns) manualBtns.style.display = signedIn ? 'none' : 'flex';
        if (discBtn) discBtn.style.display = signedIn ? 'none' : 'inline-flex';
        if (detail) {
          if (signedIn) {
            const curL = getCurrentLedgerProfile();
            detail.innerHTML = `✅ 已透過 <strong>${escapeHtml(fbAuthUser.email || '個人帳號')}</strong> 安全同步<br>帳本：<strong>${escapeHtml(curL?.name || '我的主帳本')}</strong> · 明細 ${transactions.length} 筆 · 更新：${cloudLastSync || nowTimeStr()}`;
          } else {
            detail.innerHTML = `✅ 已連線（舊版同步碼：<strong>${escapeHtml(cloudCfg?.syncKey || '')}</strong>）<br>明細 ${transactions.length} 筆 · ETF ${etfHoldings.length} 檔 · 建議登入上方個人帳號升級權限隔離。`;
          }
        }
      } else if (state === 'queued') {
        const qCnt = (window.OfflineSyncQueue && OfflineSyncQueue.getCount) ? OfflineSyncQueue.getCount() : 0;
        if (txt) txt.textContent = qCnt > 0 ? `待補推 (${qCnt})` : '離線待同步';
        if (badge) { badge.className = 'badge amber'; badge.textContent = `待補推 ${qCnt}`; }
        if (manualBtns) manualBtns.style.display = signedIn ? 'none' : 'flex';
        if (discBtn) discBtn.style.display = signedIn ? 'none' : 'inline-flex';
        if (detail) detail.innerHTML = `⏳ 目前有 <strong>${qCnt}</strong> 筆離線異動已安全暫存於本機佇列，恢復網路後將自動補推至雲端。`;
      } else if (state === 'error') {
        if (txt) txt.textContent = '同步異常';
        if (badge) { badge.className = 'badge red'; badge.textContent = '異常'; }
        if (manualBtns) manualBtns.style.display = signedIn ? 'none' : 'flex';
        if (discBtn) discBtn.style.display = signedIn ? 'none' : 'inline-flex';
        if (detail) detail.innerHTML = `⚠️ <strong>${escapeHtml(errMsg)}</strong>（本機仍可正常離線記帳）`;
      }

      const qCntNow = (window.OfflineSyncQueue && OfflineSyncQueue.getCount) ? OfflineSyncQueue.getCount() : 0;
      if (qCntNow > 0 && state !== 'local' && state !== 'syncing') {
        if (pill) pill.className = 'cloud-pill queued';
        if (txt) txt.textContent = `待補推 (${qCntNow})`;
      }
      const qBanner = document.getElementById('offlineQueueBanner');
      const qBannerTxt = document.getElementById('offlineQueueCountText');
      if (qBanner) qBanner.style.display = qCntNow > 0 ? 'flex' : 'none';
      if (qBannerTxt) qBannerTxt.textContent = `${qCntNow} 筆離線異動待補推`;

      renderAuthPanelUI();
      renderMoreMenuStatuses();
    }

    function onCloudPillClick() { switchTab('tools'); openMorePanel('cloud'); }

    function parseFirebaseConfigText(raw) {
      const text = String(raw || '').trim(); if (!text) return null;
      try { const o = JSON.parse(text); if (o?.apiKey && o?.projectId) return o; } catch {}
      const out = {};
      ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId', 'measurementId'].forEach(k => {
        const m = text.match(new RegExp(`["']?${k}["']?\\s*:\\s*["']([^"']+)["']`));
        if (m) out[k] = m[1].trim();
      });
      return (out.apiKey && out.projectId) ? out : null;
    }

    function generateSyncKey() { document.getElementById('fbSyncKeyInput').value = 'moze-' + Math.random().toString(36).slice(2, 8); }

    function formatFirebaseAuthError(err) {
      const code = err?.code || '';
      if (code === 'auth/email-already-in-use') return '此 Email 已註冊過，請直接點「登入帳號」';
      if (code === 'auth/invalid-email') return 'Email 格式不正確';
      if (code === 'auth/weak-password') return '密碼強度不足，請設定至少 6 碼';
      if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') return 'Email 或密碼不正確';
      if (code === 'auth/unauthorized-domain') return `請先至 Firebase Console → Authentication → Settings → Authorized domains 加入「${location.hostname}」`;
      if (code === 'auth/operation-not-allowed') return '請先在 Firebase Console → Authentication 開啟「電子郵件/密碼」登入方式';
      if (code === 'auth/too-many-requests') return '嘗試次數過多，請稍候幾分鐘再試或點擊「忘記密碼」';
      return err?.message || '登入失敗，請稍後再試';
    }

    function ensureFirebaseApp(cfgOverride = null) {
      const cfg = cfgOverride || getEffectiveFirebaseConfig();
      if (!cfg?.apiKey || !cfg?.projectId) return null;
      if (typeof firebase === 'undefined') return null;
      const appName = 'smartexpense_' + cfg.projectId;
      const app = firebase.apps.find(a => a.name === appName) || firebase.initializeApp(cfg, appName);
      fbDb = app.firestore();
      fbAuth = app.auth();
      if (!fbAuthBound) {
        fbAuthBound = true;
        fbAuth.onAuthStateChanged(async user => {
          if (user && !user.isAnonymous) {
            fbAuthUser = user;
            // Remember old legacy syncKey for 1-click migration if user was previously on legacy mode
            if (cloudCfg && cloudCfg.mode !== 'account' && cloudCfg.syncKey) {
              localStorage.setItem(STORE_LEGACY_KEY, cloudCfg.syncKey);
            }
            const activeLid = (cloudCfg?.mode === 'account' && cloudCfg?.ledgerId) ? cloudCfg.ledgerId : 'main';
            const activeShared = (cloudCfg?.mode === 'account') ? !!cloudCfg.isShared : false;
            cloudCfg = { config: cfg, mode: 'account', uid: user.uid, ledgerId: activeLid, isShared: activeShared, syncKey: activeLid };
            localStorage.setItem(STORE_CLOUD, JSON.stringify(cloudCfg));
            localStorage.setItem(STORE_FB_CONFIG, JSON.stringify(cfg));
            await bindUserProfileAndLedger(false);
            if (window.DevAnalytics) { DevAnalytics.maybePingOnStateChange(); if (DevAnalytics.syncAdminEntryUI) DevAnalytics.syncAdminEntryUI(); }
            if (pendingSharedJoin) {
              const p = pendingSharedJoin;
              pendingSharedJoin = null;
              await executeJoinSharedLedger(p.ledgerId, p.inviteCode);
            }
          } else {
            fbAuthUser = user || null;
            if (unsubUserProfile) { unsubUserProfile(); unsubUserProfile = null; }
            if (cloudCfg?.mode === 'account') {
              if (unsubMeta) { unsubMeta(); unsubMeta = null; }
              if (unsubTx) { unsubTx(); unsubTx = null; }
              cloudCfg = null;
              localStorage.removeItem(STORE_CLOUD);
              setCloudUI('local');
            } else {
              renderAuthPanelUI();
            }
          }
        });
      }
      return { app, db: fbDb, auth: fbAuth, config: cfg };
    }

    async function saveFirebaseConfigOnly() {
      const parsed = parseFirebaseConfigText(document.getElementById('fbConfigInput').value);
      if (!parsed) { showToast('Config 需包含 apiKey 與 projectId'); return; }
      localStorage.setItem(STORE_FB_CONFIG, JSON.stringify(parsed));
      ensureFirebaseApp(parsed);
      renderAuthPanelUI();
      showToast('✅ 已儲存 Firebase Config，現在可直接用上方 Email 登入或註冊！');
    }

    let authFormMode = 'login';

    function setAuthFormMode(mode) {
      authFormMode = (mode === 'register') ? 'register' : 'login';
      const isReg = authFormMode === 'register';
      const loginBtn = document.getElementById('authModeLoginBtn');
      const regBtn = document.getElementById('authModeRegBtn');
      const nameWrap = document.getElementById('authDisplayNameWrap');
      const confWrap = document.getElementById('authPassConfirmWrap');
      const passInp = document.getElementById('authPassInput');
      const confInp = document.getElementById('authPassConfirmInput');
      const passLbl = document.getElementById('authPassLabel');
      const subBtn = document.getElementById('authSubmitBtn');
      const resetBtn = document.getElementById('authResetPassBtn');
      const tipEl = document.getElementById('authAutofillTip');

      if (loginBtn) loginBtn.classList.toggle('active', !isReg);
      if (regBtn) regBtn.classList.toggle('active', isReg);
      if (nameWrap) nameWrap.style.display = isReg ? 'block' : 'none';
      if (confWrap) confWrap.style.display = isReg ? 'block' : 'none';
      if (passLbl) passLbl.textContent = isReg ? '設定密碼（至少 6 碼）' : '密碼';
      if (passInp) passInp.setAttribute('autocomplete', isReg ? 'new-password' : 'current-password');
      if (confInp) {
        confInp.required = isReg;
        if (!isReg) confInp.value = '';
      }
      if (subBtn) subBtn.textContent = isReg ? '✨ 建立帳號並登入' : '🔐 登入帳號';
      if (resetBtn) resetBtn.style.display = isReg ? 'none' : 'flex';
      if (tipEl) {
        tipEl.innerHTML = isReg
          ? '💡 註冊成功後建議點擊系統跳出的 <strong>「儲存密碼」</strong>，之後換手機可用 Face ID／指紋一鍵自動填寫。'
          : '💡 支援 <strong>iPhone Face ID 鑰匙圈</strong> 與 <strong>Android 密碼自動填寫</strong>，全平台免跳轉視窗、登入一次即長駐雲端同步。';
      }
    }

    function toggleAuthPassVisibility() {
      const passInp = document.getElementById('authPassInput');
      const confInp = document.getElementById('authPassConfirmInput');
      const eyeBtn = document.getElementById('authPassEyeBtn');
      if (!passInp) return;
      const show = passInp.type === 'password';
      passInp.type = show ? 'text' : 'password';
      if (confInp) confInp.type = show ? 'text' : 'password';
      if (eyeBtn) eyeBtn.textContent = show ? '🙈' : '👁️';
    }

    async function handleAuthFormSubmit(ev) {
      if (ev) ev.preventDefault();
      if (authFormMode === 'register') await registerWithEmailAccount();
      else await signInWithEmailAccount();
    }

    async function signInWithEmailAccount() {
      const ctx = ensureFirebaseApp();
      if (!ctx) {
        showToast('尚未設定 Firebase Config，請先於下方「進階設定」貼上 Config');
        const det = document.getElementById('authAdvancedDetails'); if (det) det.open = true;
        return;
      }
      const email = (document.getElementById('authEmailInput').value || '').trim();
      const pass = document.getElementById('authPassInput').value || '';
      if (!email || !pass) { showToast('請輸入 Email 與密碼'); return; }

      const subBtn = document.getElementById('authSubmitBtn');
      if (subBtn) { subBtn.disabled = true; subBtn.textContent = '⏳ 登入驗證中...'; }
      try {
        try { await ctx.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch {}
        await ctx.auth.signInWithEmailAndPassword(email, pass);
        document.getElementById('authPassInput').value = '';
        showToast('🎉 帳號登入成功！');
      } catch (err) {
        showToast(formatFirebaseAuthError(err));
      } finally {
        if (subBtn) { subBtn.disabled = false; setAuthFormMode(authFormMode); }
      }
    }

    async function registerWithEmailAccount() {
      const ctx = ensureFirebaseApp();
      if (!ctx) {
        showToast('尚未設定 Firebase Config，請先於下方「進階設定」貼上 Config');
        const det = document.getElementById('authAdvancedDetails'); if (det) det.open = true;
        return;
      }
      const email = (document.getElementById('authEmailInput').value || '').trim();
      const pass = document.getElementById('authPassInput').value || '';
      const pass2 = document.getElementById('authPassConfirmInput')?.value || '';
      const nick = (document.getElementById('authDisplayNameInput')?.value || '').trim();
      if (!email || pass.length < 6) { showToast('請輸入有效 Email 與至少 6 碼密碼'); return; }
      if (pass2 && pass !== pass2) { showToast('兩次輸入的密碼不一致，請重新確認'); return; }
      if (authFormMode === 'register' && pass !== pass2) { showToast('請再次輸入相同密碼以確認無誤'); return; }

      const subBtn = document.getElementById('authSubmitBtn');
      if (subBtn) { subBtn.disabled = true; subBtn.textContent = '⏳ 建立帳號中...'; }
      try {
        try { await ctx.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch {}
        const cred = await ctx.auth.createUserWithEmailAndPassword(email, pass);
        const finalName = nick || email.split('@')[0];
        if (cred.user && finalName) {
          try { await cred.user.updateProfile({ displayName: finalName }); } catch {}
        }
        document.getElementById('authPassInput').value = '';
        if (document.getElementById('authPassConfirmInput')) document.getElementById('authPassConfirmInput').value = '';
        if (document.getElementById('authDisplayNameInput')) document.getElementById('authDisplayNameInput').value = '';
        showToast('🎉 帳號註冊成功並已自動登入！');
      } catch (err) {
        showToast(formatFirebaseAuthError(err));
      } finally {
        if (subBtn) { subBtn.disabled = false; setAuthFormMode(authFormMode); }
      }
    }

    async function sendAuthPasswordReset() {
      const ctx = ensureFirebaseApp();
      if (!ctx) { showToast('請先設定 Firebase Config'); return; }
      const email = (document.getElementById('authEmailInput').value || '').trim();
      if (!email) { showToast('請先在上方輸入你的註冊 Email'); return; }
      try {
        await ctx.auth.sendPasswordResetEmail(email);
        showToast(`📧 已寄出密碼重設信至 ${email}`);
      } catch (err) {
        showToast(formatFirebaseAuthError(err));
      }
    }

    async function signOutFirebaseAccount() {
      if (!confirm('確定登出個人帳號？（本機資料仍會保留，隨時可重新登入同步）')) return;
      if (unsubMeta) { unsubMeta(); unsubMeta = null; }
      if (unsubTx) { unsubTx(); unsubTx = null; }
      if (unsubUserProfile) { unsubUserProfile(); unsubUserProfile = null; }
      activeSharedDocData = null;
      cloudCfg = null;
      localStorage.removeItem(STORE_CLOUD);
      if (fbAuth) { try { await fbAuth.signOut(); } catch {} }
      fbAuthUser = null;
      if (window.OfflineSyncQueue && OfflineSyncQueue.clear) OfflineSyncQueue.clear();
      setCloudUI('local');
      renderAll();
      showToast('已登出帳號並切回本機模式');
    }

    async function copyCurrentAuthPath() {
      if (!isAccountAuthActive()) return;
      const pathStr = cloudCfg?.isShared
        ? `shared_ledgers/${cloudCfg.ledgerId || 'shared'}`
        : `users/${fbAuthUser.uid}/ledgers/${cloudCfg?.ledgerId || 'main'}`;
      try { await navigator.clipboard.writeText(pathStr); showToast('✅ 已複製 Firestore 路徑（供 GAS 串接使用）'); }
      catch { prompt('Firestore 路徑：', pathStr); }
    }

    async function copyFirestoreRulesText() {
      try { await navigator.clipboard.writeText(RECOMMENDED_FIRESTORE_RULES); showToast('✅ 已複製 Firestore 安全規則！請貼至 Firebase Console → Firestore → Rules'); }
      catch { prompt('Firestore 安全規則：', RECOMMENDED_FIRESTORE_RULES); }
    }

    async function syncUserLedgersIndexToCloud() {
      if (!fbDb || !isAccountAuthActive()) return;
      try {
        const cleanList = (ledgerProfiles || [])
          .filter(p => p.mode === 'account')
          .map(p => ({ id: p.id, ledgerId: p.ledgerId, name: p.name, emoji: p.emoji || '📒', isShared: !!p.isShared }));
        await fbDb.collection('users').doc(fbAuthUser.uid).set({
          email: fbAuthUser.email || '',
          displayName: fbAuthUser.displayName || '',
          ledgers: cleanList,
          updatedAt: Date.now()
        }, { merge: true });
      } catch {}
    }

    async function bindUserProfileAndLedger(isNewSetup = false) {
      if (!fbDb || !isAccountAuthActive()) return;
      try {
        const userRef = fbDb.collection('users').doc(fbAuthUser.uid);
        const uSnap = await userRef.get();
        if (uSnap.exists && Array.isArray(uSnap.data().ledgers) && uSnap.data().ledgers.length) {
          ledgerProfiles = uSnap.data().ledgers.map(l => ({ ...l, mode: 'account' }));
          localStorage.setItem(STORE_LEDGERS, JSON.stringify(ledgerProfiles));
        } else {
          ledgerProfiles = [{ id: 'led_main', ledgerId: 'main', name: '我的雲端主帳本', emoji: '📒', isShared: false, mode: 'account' }];
          localStorage.setItem(STORE_LEDGERS, JSON.stringify(ledgerProfiles));
          await syncUserLedgersIndexToCloud();
        }

        if (unsubUserProfile) unsubUserProfile();
        unsubUserProfile = userRef.onSnapshot(doc => {
          if (!doc.exists) return;
          const d = doc.data();
          if (Array.isArray(d.ledgers) && d.ledgers.length) {
            ledgerProfiles = d.ledgers.map(l => ({ ...l, mode: 'account' }));
            localStorage.setItem(STORE_LEDGERS, JSON.stringify(ledgerProfiles));
            renderLedgerProfiles();
            renderMoreMenuStatuses();
          }
        }, () => {});

        await initCloudConnection(isNewSetup);
      } catch (err) {
        setCloudUI('error', err?.message || '讀取帳號資料失敗');
      }
    }

    async function initCloudConnection(isNewSetup = false) {
      const cfg = getEffectiveFirebaseConfig();
      if (!cloudCfg || !cfg) { setCloudUI('local'); return; }
      if (cloudCfg.mode !== 'account' && !cloudCfg.syncKey) { setCloudUI('local'); return; }
      if (typeof firebase === 'undefined') { setCloudUI('error', '離線無法載入 Firebase SDK'); return; }

      try {
        setCloudUI('syncing');
        if (unsubMeta) { unsubMeta(); unsubMeta = null; }
        if (unsubTx) { unsubTx(); unsubTx = null; }
        activeSharedDocData = null;

        ensureFirebaseApp(cfg);
        if (cloudCfg.mode !== 'account') {
          if (!fbAuth.currentUser) await fbAuth.signInAnonymously();
        } else if (!isAccountAuthActive()) {
          setCloudUI('local');
          return;
        }

        const ledgerRef = getLedgerDocRef();
        if (!ledgerRef) { setCloudUI('local'); return; }

        const activePathKey = getCurrentLedgerPathKey_();
        __cloudHydratedPath = '';
        __lastKnownCloudMeta = null;

        const metaSnap = await ledgerRef.get();
        if (metaSnap.exists) {
          __cloudHydratedPath = activePathKey;
          __lastKnownCloudMeta = summarizeMetaRichness_(metaSnap.data());
        } else {
          if (cloudCfg.mode === 'account' && !cloudCfg.isShared && transactions.length > 0 && !isNewSetup) {
            const doImport = confirm(`🎉 歡迎登入個人帳號！\n\n偵測到這台手機目前有 ${transactions.length} 筆本機記帳明細，要直接一鍵匯入到你的雲端主帳本嗎？\n（按取消則建立空白雲端帳本）`);
            __cloudHydratedPath = activePathKey;
            if (doImport) {
              await pushAllLocalToCloud(true, true);
            } else {
              createSafetySnapshot('建立空白雲端帳本前備份', false, false);
              transactions = [];
              accounts = buildUniversalDefaultAccounts();
              etfHoldings = []; debts = []; savingGoals = []; loans = []; recurringRules = []; categoryBudgets = {};
              saveLocalOnly();
              await pushAllLocalToCloud(true, true);
            }
          } else {
            __cloudHydratedPath = activePathKey;
            await pushAllLocalToCloud(true, true);
          }
        }

        unsubMeta = ledgerRef.onSnapshot(doc => {
          if (!doc.exists) return;
          const d = doc.data();
          if (cloudCfg?.isShared) activeSharedDocData = d;
          suppressRemoteWrite = true;
          if (Array.isArray(d.accounts) && d.accounts.length) accounts = d.accounts;
          if (d.settings) {
            const needV2Cozy = !d.settings.v2CozyInit && localStorage.getItem('smartexpense_v2_cozy_init') === '1';
            settings = { ...settings, ...d.settings };
            if (needV2Cozy) {
              settings.theme = 'light';
              settings.simpleMode = true;
              settings.heroMetric = settings.heroMetric || 'expense';
              settings.v2CozyInit = true;
              setTimeout(() => { if (!suppressRemoteWrite) syncMetaToCloud(); }, 400);
            }
            applyTheme(settings.theme); applyPrivacyUI();
            if (typeof applySimpleModeUI === 'function') applySimpleModeUI();
            if (typeof applyCnyModeUI === 'function') applyCnyModeUI();
          }
          if (Array.isArray(d.etfHoldings)) etfHoldings = d.etfHoldings;
          if (d.etfPrices && typeof d.etfPrices === 'object') etfPrices = { ...etfPrices, ...d.etfPrices };
          if (d.bankReportedBal && typeof d.bankReportedBal === 'object') bankReportedBal = { ...bankReportedBal, ...d.bankReportedBal };
          if (Array.isArray(d.recurringRules)) recurringRules = d.recurringRules;
          if (d.categoryBudgets && typeof d.categoryBudgets === 'object') categoryBudgets = d.categoryBudgets;
          if (d.customCats && typeof d.customCats === 'object') customCats = { expense: d.customCats.expense || [], income: d.customCats.income || [] };
          if (Array.isArray(d.compareItems)) { compareItems = d.compareItems; localStorage.setItem(STORE_COMPARE, JSON.stringify(compareItems)); }
          if (d.splitState?.members) { splitState = d.splitState; localStorage.setItem(STORE_SPLIT, JSON.stringify(splitState)); }
          if (Array.isArray(d.debts)) debts = d.debts;
          if (Array.isArray(d.savingGoals)) savingGoals = d.savingGoals;
          if (Array.isArray(d.loans)) loans = d.loans;
          if (d.merchantRules && typeof d.merchantRules === 'object') merchantRules = { ...merchantRules, ...d.merchantRules };
          if (Array.isArray(d.quickTemplates) && d.quickTemplates.length) quickTemplates = d.quickTemplates;
          if (Array.isArray(d.netWorthSnapshots)) netWorthSnapshots = d.netWorthSnapshots;
          __cloudHydratedPath = activePathKey;
          __lastKnownCloudMeta = summarizeMetaRichness_(d);
          saveLocalOnly();
          suppressRemoteWrite = false;
          cloudLastSync = nowTimeStr();
          setCloudUI('connected');
          renderAll();
          setTimeout(() => maybeRunPeriodicSafetyBackup_('雲端同步自動安全備份'), 1200);
        }, err => setCloudUI('error', err.message));

        unsubTx = ledgerRef.collection('transactions').onSnapshot(snap => {
          const remoteList = [];
          snap.forEach(doc => remoteList.push({ id: doc.id, ...doc.data() }));
          remoteList.sort((a, b) => {
            const cmp = (b.date || '').localeCompare(a.date || '');
            return cmp !== 0 ? cmp : (Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
          });
          const safeList = (window.OfflineSyncQueue && OfflineSyncQueue.mergeWithRemoteTransactions)
            ? OfflineSyncQueue.mergeWithRemoteTransactions(remoteList)
            : remoteList;
          if (safeList.length > 0 || !isNewSetup) {
            transactions = safeList;
            saveLocalOnly();
          }
          cloudLastSync = nowTimeStr();
          setCloudUI((window.OfflineSyncQueue && OfflineSyncQueue.hasPending()) ? 'queued' : 'connected');
          renderAll();
        }, err => setCloudUI('error', err.message));

        if (window.OfflineSyncQueue && OfflineSyncQueue.hasPending()) { setTimeout(() => flushOfflineSyncQueue(false), 300); }
        if (isNewSetup) showToast('☁️ 雲端安全同步已啟動！');
      } catch (err) {
        let msg = err.message || '連線失敗';
        if (msg.includes('operation-not-allowed')) msg = '請先在 Firebase Authentication 開啟對應登入方式';
        else if (msg.includes('permission')) msg = 'Firestore 權限被拒，請確認已套用 v20 安全規則並登入帳號';
        setCloudUI('error', msg);
      }
    }

    async function importLocalSnapshotToAccount() {
      if (!isAccountAuthActive() || !fbDb) { showToast('請先登入個人帳號'); return; }
      if (!confirm(`確定將目前手機上的 ${transactions.length} 筆明細、帳戶、ETF、分期與設定推入你目前的雲端帳本嗎？`)) return;
      await pushAllLocalToCloud(false);
    }

    async function migrateLegacySyncKeyToAccount() {
      if (!isAccountAuthActive() || !fbDb) { showToast('請先登入 Email 帳號'); return; }
      const oldKey = (document.getElementById('migrateLegacyKeyInput').value || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
      if (!oldKey || oldKey.length < 4) { showToast('請輸入舊版帳本同步碼 (SYNC_KEY)'); return; }
      if (!confirm(`確定從舊版同步碼「${oldKey}」完整搬家到你目前登入的雲端帳本嗎？（舊資料不會被刪除，搬完可隨時核對）`)) return;

      try {
        setCloudUI('syncing');
        const oldRef = fbDb.collection('smartexpense_ledgers').doc(oldKey);
        const oldMetaSnap = await oldRef.get();
        const oldTxSnap = await oldRef.collection('transactions').get();
        if (!oldMetaSnap.exists && oldTxSnap.empty) {
          setCloudUI('connected');
          showToast(`找不到舊版同步碼「${oldKey}」的資料，請確認拼字是否正確`);
          return;
        }
        const d = oldMetaSnap.exists ? oldMetaSnap.data() : {};
        if (Array.isArray(d.accounts) && d.accounts.length) accounts = d.accounts;
        if (d.settings) {
            const needV2Cozy = !d.settings.v2CozyInit && localStorage.getItem('smartexpense_v2_cozy_init') === '1';
            settings = { ...settings, ...d.settings };
            if (needV2Cozy) {
              settings.theme = 'light';
              settings.simpleMode = true;
              settings.heroMetric = settings.heroMetric || 'expense';
              settings.v2CozyInit = true;
              setTimeout(() => { if (!suppressRemoteWrite) syncMetaToCloud(); }, 400);
            }
            applyTheme(settings.theme); applyPrivacyUI();
            if (typeof applySimpleModeUI === 'function') applySimpleModeUI();
            if (typeof applyCnyModeUI === 'function') applyCnyModeUI();
          }
        if (Array.isArray(d.etfHoldings)) etfHoldings = d.etfHoldings;
        if (d.etfPrices && typeof d.etfPrices === 'object') etfPrices = { ...etfPrices, ...d.etfPrices };
        if (d.bankReportedBal && typeof d.bankReportedBal === 'object') bankReportedBal = { ...bankReportedBal, ...d.bankReportedBal };
        if (Array.isArray(d.recurringRules)) recurringRules = d.recurringRules;
        if (d.categoryBudgets && typeof d.categoryBudgets === 'object') categoryBudgets = d.categoryBudgets;
        if (d.customCats && typeof d.customCats === 'object') customCats = { expense: d.customCats.expense || [], income: d.customCats.income || [] };
        if (Array.isArray(d.debts)) debts = d.debts;
        if (Array.isArray(d.savingGoals)) savingGoals = d.savingGoals;
        if (Array.isArray(d.loans)) loans = d.loans;
        if (d.merchantRules && typeof d.merchantRules === 'object') merchantRules = { ...merchantRules, ...d.merchantRules };
        if (Array.isArray(d.quickTemplates) && d.quickTemplates.length) quickTemplates = d.quickTemplates;
          if (Array.isArray(d.netWorthSnapshots)) netWorthSnapshots = d.netWorthSnapshots;

        const existingMap = new Map(transactions.map(t => [t.id, t]));
        let copiedTx = 0;
        oldTxSnap.forEach(doc => {
          existingMap.set(doc.id, { id: doc.id, ...doc.data() });
          copiedTx++;
        });
        transactions = Array.from(existingMap.values()).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (Number(b.updatedAt || 0) - Number(a.updatedAt || 0)));
        saveLocalOnly();
        await pushAllLocalToCloud(true);
        localStorage.setItem(STORE_LEGACY_KEY, oldKey);
        renderAll();
        showToast(`🎉 無痛搬家成功！已搬移 ${copiedTx} 筆明細與全部帳戶／ETF／設定至你的帳號`);
      } catch (err) {
        setCloudUI('error', err?.message || '搬家讀取失敗');
        showToast('搬家失敗：' + (err?.message || err));
      }
    }

    async function saveAndConnectFirebase() {
      const parsed = parseFirebaseConfigText(document.getElementById('fbConfigInput').value) || getEffectiveFirebaseConfig();
      const syncKey = document.getElementById('fbSyncKeyInput').value.trim().replace(/[^a-zA-Z0-9_-]/g, '');
      if (!parsed) { showToast('Config 需包含 apiKey 與 projectId'); return; }
      if (!syncKey || syncKey.length < 4) { showToast('同步碼請填至少 4 碼英數'); return; }
      localStorage.setItem(STORE_FB_CONFIG, JSON.stringify(parsed));
      localStorage.setItem(STORE_LEGACY_KEY, syncKey);
      cloudCfg = { config: parsed, mode: 'legacy', syncKey };
      localStorage.setItem(STORE_CLOUD, JSON.stringify(cloudCfg));
      await initCloudConnection(true);
    }

    function disconnectFirebase() {
      if (!confirm('確定中斷雲端連線？')) return;
      if (unsubMeta) { unsubMeta(); unsubMeta = null; }
      if (unsubTx) { unsubTx(); unsubTx = null; }
      cloudCfg = null; localStorage.removeItem(STORE_CLOUD);
      setCloudUI('local'); showToast('已切回本機模式');
    }

    function isHardPermissionErr_(e) {
      const msg = String(e?.code || e?.message || '').toLowerCase();
      return msg.includes('permission') || msg.includes('unauthenticated');
    }

    async function syncMetaToCloud() {
      if (suppressRemoteWrite || !cloudCfg) return;
      if (!window.__JUTUN_BOOT_OK || isDemoModeActive_()) {
        console.warn('[JuTun Guard] Blocked syncMetaToCloud (boot incomplete or demo mode)');
        return;
      }
      if (!Array.isArray(accounts) || !accounts.length) {
        console.warn('[JuTun Guard] Blocked syncMetaToCloud (empty accounts)');
        return;
      }
      const ref = fbDb ? getLedgerDocRef() : null;
      if (!navigator.onLine || !fbDb || !ref) {
        if (window.OfflineSyncQueue) { OfflineSyncQueue.enqueueMeta(); setCloudUI('queued'); }
        return;
      }
      const pathKey = getCurrentLedgerPathKey_();
      if (cloudCfg.mode === 'account' && __cloudHydratedPath !== pathKey) {
        console.warn('[JuTun Guard] Blocked syncMetaToCloud before initial cloud read completed');
        return;
      }
      const nextRich = summarizeMetaRichness_({ accounts, etfHoldings, savingGoals, debts, loans, recurringRules, netWorthSnapshots });
      if (Date.now() > __allowIntentionalMetaUntil && __lastKnownCloudMeta) {
        const dropMsg = detectCatastrophicMetaDrop_(__lastKnownCloudMeta, nextRich, accounts);
        if (dropMsg) {
          console.warn('[JuTun Guard] Blocked catastrophic meta overwrite:', dropMsg);
          showToast(`🛡️ 防呆保護已攔截異常覆蓋（${dropMsg}），雲端資料完全保留！`);
          return;
        }
      }
      try {
        await ref.set({
          accounts, settings, etfHoldings, etfPrices, bankReportedBal,
          recurringRules, categoryBudgets, customCats, compareItems, splitState, debts, savingGoals, loans, merchantRules, quickTemplates, netWorthSnapshots, updatedAt: Date.now()
        }, { merge: true });
        __lastKnownCloudMeta = nextRich;
        if (window.OfflineSyncQueue) OfflineSyncQueue.markMetaDone();
        cloudLastSync = nowTimeStr();
        setCloudUI((window.OfflineSyncQueue && OfflineSyncQueue.hasPending()) ? 'queued' : 'connected');
      } catch (e) {
        if (!isHardPermissionErr_(e) && window.OfflineSyncQueue) {
          OfflineSyncQueue.enqueueMeta();
          setCloudUI('queued');
        } else {
          setCloudUI('error', e.message);
        }
      }
    }

    async function syncTxUpsertToCloud(tx) {
      if (suppressRemoteWrite || !cloudCfg || !tx?.id) return;
      if (!window.__JUTUN_BOOT_OK || isDemoModeActive_()) return;
      const ref = fbDb ? getLedgerDocRef() : null;
      if (!navigator.onLine || !fbDb || !ref) {
        if (window.OfflineSyncQueue) { OfflineSyncQueue.enqueueUpsertTx(tx); setCloudUI('queued'); }
        return;
      }
      try {
        const _txOut = (window.ReceiptDB && ReceiptDB.resolveTxForTransfer) ? await ReceiptDB.resolveTxForTransfer(tx) : tx;
        await ref.collection('transactions').doc(tx.id).set({ ..._txOut, updatedAt: Date.now() }, { merge: true });
        if (window.OfflineSyncQueue) OfflineSyncQueue.markUpsertDone(tx.id);
        cloudLastSync = nowTimeStr();
        setCloudUI((window.OfflineSyncQueue && OfflineSyncQueue.hasPending()) ? 'queued' : 'connected');
      } catch (e) {
        if (!isHardPermissionErr_(e) && window.OfflineSyncQueue) {
          OfflineSyncQueue.enqueueUpsertTx(tx);
          setCloudUI('queued');
        } else {
          setCloudUI('error', e.message);
        }
      }
    }

    async function syncTxDeleteFromCloud(txId) {
      if (suppressRemoteWrite || !cloudCfg || !txId) return;
      if (!window.__JUTUN_BOOT_OK || isDemoModeActive_()) return;
      const ref = fbDb ? getLedgerDocRef() : null;
      if (!navigator.onLine || !fbDb || !ref) {
        if (window.OfflineSyncQueue) { OfflineSyncQueue.enqueueDeleteTx(txId); setCloudUI('queued'); }
        return;
      }
      try {
        await ref.collection('transactions').doc(txId).delete();
        if (window.OfflineSyncQueue) OfflineSyncQueue.markDeleteDone(txId);
        cloudLastSync = nowTimeStr();
        setCloudUI((window.OfflineSyncQueue && OfflineSyncQueue.hasPending()) ? 'queued' : 'connected');
      } catch (e) {
        if (!isHardPermissionErr_(e) && window.OfflineSyncQueue) {
          OfflineSyncQueue.enqueueDeleteTx(txId);
          setCloudUI('queued');
        } else {
          setCloudUI('error', e.message);
        }
      }
    }

    let _flushingOfflineQueue = false;
    async function flushOfflineSyncQueue(manual = false) {
      if (!window.OfflineSyncQueue || !OfflineSyncQueue.hasPending()) {
        if (manual) showToast('目前沒有待補推的離線項目');
        return;
      }
      if (_flushingOfflineQueue) return;
      if (!navigator.onLine) {
        if (manual) showToast('目前仍處於離線狀態，恢復網路後將自動補推');
        setCloudUI('queued');
        return;
      }
      if (!cloudCfg) {
        if (manual) showToast('請先登入個人帳號後再補推');
        return;
      }
      const effCfg = getEffectiveFirebaseConfig();
      if (!fbDb && effCfg && typeof firebase !== 'undefined') ensureFirebaseApp(effCfg);
      const ref = fbDb ? getLedgerDocRef() : null;
      if (!ref) {
        if (manual) showToast('雲端連線尚未就緒，請確認已登入帳號');
        return;
      }

      _flushingOfflineQueue = true;
      setCloudUI('syncing');
      const snap = OfflineSyncQueue.getSnapshot();
      let syncedCount = 0;

      try {
        if (snap.meta) {
          await ref.set({
            accounts, settings, etfHoldings, etfPrices, bankReportedBal,
            recurringRules, categoryBudgets, customCats, compareItems, splitState, debts, savingGoals, loans, merchantRules, quickTemplates, netWorthSnapshots, updatedAt: Date.now()
          }, { merge: true });
          OfflineSyncQueue.markMetaDone();
          syncedCount++;
        }

        for (const qTx of snap.upserts) {
          const liveTx = transactions.find(t => t.id === qTx.id) || qTx;
          const outTx = (window.ReceiptDB && ReceiptDB.resolveTxForTransfer) ? await ReceiptDB.resolveTxForTransfer(liveTx) : liveTx;
          await ref.collection('transactions').doc(outTx.id).set({ ...outTx, updatedAt: outTx.updatedAt || Date.now() }, { merge: true });
          OfflineSyncQueue.markUpsertDone(outTx.id);
          syncedCount++;
        }

        for (const delId of snap.deletes) {
          await ref.collection('transactions').doc(delId).delete();
          OfflineSyncQueue.markDeleteDone(delId);
          syncedCount++;
        }

        cloudLastSync = nowTimeStr();
        setCloudUI(OfflineSyncQueue.hasPending() ? 'queued' : 'connected');
        if (syncedCount > 0) showToast(`☁️ 已補推 ${syncedCount} 筆離線異動至雲端！`);
      } catch (e) {
        if (isHardPermissionErr_(e)) {
          setCloudUI('error', e.message);
          if (manual) showToast('補推失敗：' + e.message);
        } else {
          setCloudUI('queued');
          if (manual) showToast('網路不穩定，剩餘項目仍保留在待補推佇列');
        }
      } finally {
        _flushingOfflineQueue = false;
      }
    }

    async function pushAllLocalToCloud(silent = false, forceAllow = false) {
      const ref = getLedgerDocRef();
      if (!fbDb || !cloudCfg || !ref) { if (!silent) showToast('請先登入帳號或連線 Firebase'); return; }
      if (!window.__JUTUN_BOOT_OK) {
        if (!silent) showToast('🛡️ 安全保護：程式尚未完成初始化，已禁止推送以免覆蓋雲端資料！');
        return;
      }
      if (isDemoModeActive_()) {
        if (!silent) showToast('🛡️ 示範模式無法推上雲端，請先退出示範模式再同步');
        return;
      }
      if (!Array.isArray(accounts) || !accounts.length) {
        if (!silent) showToast('🛡️ 安全保護：本機帳戶為空，已攔截覆蓋雲端！請改按「⬇️ 重新拉取」');
        return;
      }
      try {
        setCloudUI('syncing');
        const localRich = summarizeMetaRichness_({ accounts, etfHoldings, savingGoals, debts, loans, recurringRules, netWorthSnapshots });
        if (!forceAllow) {
          try {
            const remoteSnap = await ref.get();
            if (remoteSnap.exists) {
              const rData = remoteSnap.data() || {};
              const remoteRich = summarizeMetaRichness_(rData);
              const dropMsg = detectCatastrophicMetaDrop_(remoteRich, localRich, accounts);
              if (dropMsg) {
                if (silent) {
                  console.warn('[JuTun Guard] Silent pushAllLocalToCloud aborted:', dropMsg);
                  setCloudUI('connected');
                  return;
                }
                const ok = confirm(
                  `🛡️ 防呆保護攔截警告！\n\n偵測到這次「同步推上雲端」可能覆蓋較完整的雲端資料：\n• 異常原因：${dropMsg}\n• 雲端現有：帳戶 ${remoteRich.accCount} 個 / ETF ${remoteRich.etfCount} 檔 / 存錢目標 ${remoteRich.goalCount} 個\n• 本機目前：帳戶 ${localRich.accCount} 個 / ETF ${localRich.etfCount} 檔 / 存錢目標 ${localRich.goalCount} 個\n\n👉 強烈建議點「取消」，並改按「⬇️ 重新拉取」取回雲端資料！\n確定仍要用本機資料強制覆蓋雲端嗎？`
                );
                if (!ok) {
                  setCloudUI('connected');
                  showToast('🛡️ 已取消覆蓋，雲端資料完好無損！');
                  return;
                }
                const bakRef = getCloudBackupDocRef_();
                if (bakRef) {
                  try { await bakRef.set({ ...rData, reason: '強制覆蓋前雲端自動保留', backedUpAt: Date.now() }, { merge: false }); } catch {}
                }
              }
            }
          } catch {}
        }
        createSafetySnapshot('同步推上雲端前備份', false, false);
        await ref.set({
          accounts, settings, etfHoldings, etfPrices, bankReportedBal,
          recurringRules, categoryBudgets, customCats, compareItems, splitState, debts, savingGoals, loans, merchantRules, quickTemplates, netWorthSnapshots, updatedAt: Date.now()
        }, { merge: true });
        __cloudHydratedPath = getCurrentLedgerPathKey_();
        __lastKnownCloudMeta = localRich;
        for (let i = 0; i < transactions.length; i += 400) {
          const slice = transactions.slice(i, i + 400);
          const resolvedSlice = (window.ReceiptDB && ReceiptDB.resolveTxForTransfer)
            ? await Promise.all(slice.map(t => ReceiptDB.resolveTxForTransfer(t)))
            : slice;
          const batch = fbDb.batch();
          resolvedSlice.forEach(tx => {
            batch.set(ref.collection('transactions').doc(tx.id), { ...tx, updatedAt: tx.updatedAt || Date.now() }, { merge: true });
          });
          await batch.commit();
        }
        cloudLastSync = nowTimeStr(); setCloudUI('connected');
        if (!silent) showToast(`已安全同步 ${transactions.length} 筆明細上雲端！`);
      } catch (e) { setCloudUI('error', e.message); if (!silent) showToast('上傳失敗：' + e.message); }
    }

    async function pullCloudNow() {
      if (!cloudCfg) { showToast('尚未登入或設定雲端'); return; }
      await initCloudConnection(false); showToast('已拉取雲端最新資料');
    }

    async function copyPairingCode() {
      if (!cloudCfg || cloudCfg.mode === 'account') {
        showToast('已使用個人帳號登入：在新裝置直接登入同一組 Email 帳號即可自動同步！');
        return;
      }
      const code = 'SE3:' + btoa(unescape(encodeURIComponent(JSON.stringify(cloudCfg))));
      try { await navigator.clipboard.writeText(code); showToast('已複製舊版配對碼！'); }
      catch { prompt('請手動複製配對碼：', code); }
    }

    async function promptImportPairingCode() {
      const code = prompt('請貼上舊版配對碼（SE3:...）：');
      if (!code?.trim()) return;
      try {
        const parsed = JSON.parse(decodeURIComponent(escape(atob(code.trim().replace(/^SE3:/, '')))));
        if (!parsed.config?.apiKey || !parsed.syncKey) throw new Error();
        cloudCfg = { ...parsed, mode: 'legacy' };
        localStorage.setItem(STORE_CLOUD, JSON.stringify(cloudCfg));
        localStorage.setItem(STORE_FB_CONFIG, JSON.stringify(parsed.config));
        populateCloudInputs(); await initCloudConnection(true);
      } catch { showToast('配對碼格式錯誤'); }
    }

    function populateCloudInputs() {
      const cfg = getEffectiveFirebaseConfig();
      const cfgEl = document.getElementById('fbConfigInput');
      const keyEl = document.getElementById('fbSyncKeyInput');
      if (cfgEl && cfg) cfgEl.value = JSON.stringify(cfg, null, 2);
      if (keyEl && cloudCfg?.mode !== 'account' && cloudCfg?.syncKey) keyEl.value = cloudCfg.syncKey;
    }

    // ==================== LOAD / SAVE / THEME / PRIVACY ====================
    function saveLocalOnly() {
      if (!window.__JUTUN_BOOT_OK && !window.__JUTUN_LOCAL_LOADED) {
        console.warn('[JuTun Guard] Blocked saveLocalOnly before loadAll completed');
        return;
      }
      try {
        const _storableTxs = (window.ReceiptDB && ReceiptDB.stripForLocalStorage) ? ReceiptDB.stripForLocalStorage(transactions) : transactions;
        localStorage.setItem(STORE_TX, JSON.stringify(_storableTxs));
        localStorage.setItem(STORE_ACCOUNTS, JSON.stringify(accounts));
        localStorage.setItem(STORE_SETTINGS, JSON.stringify(settings));
        if (window.DevAnalytics) DevAnalytics.maybePingOnStateChange();
        localStorage.setItem(STORE_ETF, JSON.stringify(etfHoldings));
        localStorage.setItem(STORE_ETF_PX, JSON.stringify(etfPrices));
        localStorage.setItem(STORE_BANK_BAL, JSON.stringify(bankReportedBal));
        localStorage.setItem(STORE_RECURRING, JSON.stringify(recurringRules));
        localStorage.setItem(STORE_CAT_BUDG, JSON.stringify(categoryBudgets));
        localStorage.setItem(STORE_CUST_CATS, JSON.stringify(customCats));
        localStorage.setItem(STORE_DEBTS, JSON.stringify(debts));
        localStorage.setItem(STORE_GOALS, JSON.stringify(savingGoals));
        localStorage.setItem(STORE_LOANS, JSON.stringify(loans));
        localStorage.setItem(STORE_MERCHANTS, JSON.stringify(merchantRules));
        localStorage.setItem(STORE_TEMPLATES, JSON.stringify(quickTemplates));
        localStorage.setItem(STORE_NW_SNAPS, JSON.stringify(netWorthSnapshots));
      } catch { showToast('本機空間不足，請先匯出 JSON 備份'); }
    }
    function saveAllData(syncMeta = true) { saveLocalOnly(); if (syncMeta) syncMetaToCloud(); }

    function loadAll() {
      let _loadedRawSettings = null;
      try { _loadedRawSettings = JSON.parse(localStorage.getItem(STORE_SETTINGS) || 'null'); if (_loadedRawSettings) settings = { ...settings, ..._loadedRawSettings }; } catch {}
      try {
        if (!localStorage.getItem('smartexpense_v2_cozy_init')) {
          settings.theme = 'light';
          settings.heroMetric = 'expense';
          settings.v2CozyInit = true;
          localStorage.setItem('smartexpense_v2_cozy_init', '1');
        }
        if (!_loadedRawSettings || (_loadedRawSettings.uiMode !== 'simple' && _loadedRawSettings.uiMode !== 'pro')) {
          settings.uiMode = 'pro';
          settings.simpleMode = false;
        }
      } catch {}
      applyTheme(settings.theme); applyPrivacyUI();
      if (typeof applySimpleModeUI === 'function') applySimpleModeUI();
            if (typeof applyCnyModeUI === 'function') applyCnyModeUI();
      try { const a = JSON.parse(localStorage.getItem(STORE_ACCOUNTS) || 'null'); accounts = (Array.isArray(a) && a.length) ? a : buildUniversalDefaultAccounts(); } catch { accounts = buildUniversalDefaultAccounts(); }
      try { const t = localStorage.getItem(STORE_TX); transactions = t ? JSON.parse(t) : []; } catch { transactions = []; }
      if (window.ReceiptDB && ReceiptDB.hydrateAll) {
        ReceiptDB.migrateLegacyInlinePhotos(transactions);
        ReceiptDB.hydrateAll().then(cnt => {
          if (cnt > 0) {
            try { renderLedger(); renderReceipts(); renderMoreMenuStatuses(); } catch {}
          }
        });
      }
      try { const e = JSON.parse(localStorage.getItem(STORE_ETF) || 'null'); etfHoldings = Array.isArray(e) ? e : []; } catch { etfHoldings = []; }
      try { etfPrices = JSON.parse(localStorage.getItem(STORE_ETF_PX) || '{}') || {}; } catch { etfPrices = {}; }
      try { bankReportedBal = JSON.parse(localStorage.getItem(STORE_BANK_BAL) || '{}') || {}; } catch { bankReportedBal = {}; }
      try { recurringRules = JSON.parse(localStorage.getItem(STORE_RECURRING) || '[]') || []; } catch { recurringRules = []; }
      try { categoryBudgets = JSON.parse(localStorage.getItem(STORE_CAT_BUDG) || '{}') || {}; } catch { categoryBudgets = {}; }
      try { const cc = JSON.parse(localStorage.getItem(STORE_CUST_CATS) || 'null'); if (cc) customCats = { expense: cc.expense || [], income: cc.income || [] }; } catch {}
      try { compareItems = JSON.parse(localStorage.getItem(STORE_COMPARE) || '[]'); } catch { compareItems = []; }
      try { const sp = JSON.parse(localStorage.getItem(STORE_SPLIT) || 'null'); if (sp?.members) splitState = sp; } catch {}
      try { const db = JSON.parse(localStorage.getItem(STORE_DEBTS) || 'null'); debts = Array.isArray(db) ? db : []; } catch { debts = []; }
      try { const sg = JSON.parse(localStorage.getItem(STORE_GOALS) || 'null'); savingGoals = Array.isArray(sg) ? sg : []; } catch { savingGoals = []; }
      try { const ln = JSON.parse(localStorage.getItem(STORE_LOANS) || 'null'); loans = Array.isArray(ln) ? ln : []; } catch { loans = []; }
      try { const lp = JSON.parse(localStorage.getItem(STORE_LEDGERS) || 'null'); ledgerProfiles = Array.isArray(lp) ? lp : []; } catch { ledgerProfiles = []; }
      try { const mr = JSON.parse(localStorage.getItem(STORE_MERCHANTS) || '{}'); merchantRules = (mr && typeof mr === 'object') ? mr : {}; } catch { merchantRules = {}; }
      try { const qt = JSON.parse(localStorage.getItem(STORE_TEMPLATES) || 'null'); quickTemplates = (Array.isArray(qt) && qt.length) ? qt : buildDefaultQuickTemplates(); } catch { quickTemplates = buildDefaultQuickTemplates(); }
      try { const nws = JSON.parse(localStorage.getItem(STORE_NW_SNAPS) || 'null'); netWorthSnapshots = Array.isArray(nws) ? nws : []; } catch { netWorthSnapshots = []; }
      try { cloudCfg = JSON.parse(localStorage.getItem(STORE_CLOUD) || 'null'); populateCloudInputs(); } catch { cloudCfg = null; }
      window.__JUTUN_LOCAL_LOADED = true;
      saveLocalOnly();
    }

    function applyTheme(theme) {
      settings.theme = theme;
      document.documentElement.setAttribute('data-theme', theme);
      const _tBtn = document.getElementById('themeToggleBtn'); if (_tBtn) _tBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
      const _cnyOn = settings.cnyMode === true;
      document.getElementById('metaThemeColor').setAttribute('content', theme === 'dark' ? (_cnyOn ? '#1C1514' : '#1A1715') : (_cnyOn ? '#FDF7EE' : '#FAF6F0'));
      const swT = document.getElementById('moreThemeSwitch'); if (swT) swT.classList.toggle('on', theme === 'dark');
    }
    function toggleTheme() { applyTheme(settings.theme === 'dark' ? 'light' : 'dark'); saveAllData(true); }
    function applyPrivacyUI() {
      document.getElementById('privacyToggleBtn').textContent = settings.privacyMode ? '🙈' : '👁️';
      const swP = document.getElementById('morePrivacySwitch'); if (swP) swP.classList.toggle('on', !!settings.privacyMode);
    }
    function togglePrivacyMode() {
      settings.privacyMode = !settings.privacyMode;
      applyPrivacyUI(); saveLocalOnly(); renderAll();
      showToast(settings.privacyMode ? '隱私模式已開啟（金額已隱藏）' : '已顯示金額');
    }

    // ==================== NAVIGATION ====================
    const TAB_META = {
      ledger:   ['橘豚記帳', '穩穩記帳 · 慢慢變有錢'],
      accounts: ['資產與帳戶', '資產總覽 · 銀行卡片 · 台股 ETF'],
      reports:  ['統計報表', '多維報表 · Top 10 · 多重預算'],
      tools:    ['更多功能', '雲端同步 · 進階工具 · 備份設定']
    };
    function scrollAppToTop() {
      const m = document.getElementById('appMainScroll');
      if (m) m.scrollTop = 0;
      try { window.scrollTo(0, 0); } catch {}
    }

    function switchTab(tab) {
      if (typeof stopInvoiceScanner === 'function') stopInvoiceScanner();
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      document.getElementById('tab-' + tab).classList.add('active');
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
      document.getElementById('headerTitle').textContent = TAB_META[tab][0];
      document.getElementById('headerSub').textContent = (tab === 'ledger' && settings.cnyMode === true) ? '🧧 大吉大利 · 橘豚陪你存錢' : TAB_META[tab][1];
      if (tab === 'tools') closeMorePanel(true);
      scrollAppToTop();
      renderAll();
    }
    function switchAccSub(sub) {
      document.getElementById('acc-sub-bank').style.display = sub === 'bank' ? 'block' : 'none';
      document.getElementById('acc-sub-etf').style.display = sub === 'etf' ? 'block' : 'none';
      document.getElementById('accSegBank').classList.toggle('active', sub === 'bank');
      document.getElementById('accSegEtf').classList.toggle('active', sub === 'etf');
      renderAccounts(); renderEtfPortfolio();
    }
    function switchReportSub(sub) {
      const allowed = ['analytics', 'networth', 'annual', 'budgets'];
      const target = allowed.includes(sub) ? sub : 'analytics';
      allowed.forEach(k => {
        const pane = document.getElementById('rep-' + k);
        const btn = document.getElementById('repSeg' + k[0].toUpperCase() + k.slice(1));
        if (pane) pane.style.display = k === target ? 'block' : 'none';
        if (btn) btn.classList.toggle('active', k === target);
      });
      if (target === 'analytics') renderReports();
      else if (target === 'budgets') renderCategoryBudgets();
      else if (target === 'networth' && window.AppInsights) AppInsights.renderNetWorthTrend();
      else if (target === 'annual' && window.AppInsights) AppInsights.renderAnnualWrapped();
    }
    const MORE_PANEL_TITLES = {
      ledgers:    '📚 多帳本切換與共享',
      goals:      '🐷 存錢罐目標追蹤',
      loans:      '🏦 貸款分期本息追蹤',
      cloud:      '👤 帳號登入與雲端同步',
      ota:        '📲 App 版本與一鍵更新',
      debts:      '🤝 借還款 / 代墊追蹤',
      recurring:  '🔁 固定收支與訂閱',
      compare:    '⚖️ 單價比價與聚餐分攤',
      reconcile:  '🔍 網銀帳單抓漏對帳',
      dedup:      '🧹 重複明細清理',
      invoice:    '🧾 台灣電子發票 QR',
      categories: '🎨 自訂分類與圖示管理',
      merchants:  '🧠 商家自動分類記憶',
      receipts:   '📷 收據相簿',
      shortcuts:  '🍎 Apple Pay / iPhone 捷徑',
      migrate:    '🚚 無痛搬家（多品牌匯入）',
      backup:     '📦 備份還原與帳戶範本',
      privacy:    '🛡️ 隱私安全・意見回饋・帳號管理'
    };

    function openMorePanel(panelKey) {
      if (panelKey !== 'invoice' && typeof stopInvoiceScanner === 'function') stopInvoiceScanner();
      activeMorePanel = panelKey;
      const home = document.getElementById('moreMenuHome');
      const wrap = document.getElementById('moreSubViewWrap');
      if (home) home.style.display = 'none';
      if (wrap) wrap.style.display = 'block';
      document.querySelectorAll('.more-panel').forEach(p => {
        p.style.display = (p.id === 'more-panel-' + panelKey) ? 'block' : 'none';
      });
      const titleEl = document.getElementById('moreSubTitle');
      if (titleEl) titleEl.textContent = MORE_PANEL_TITLES[panelKey] || '功能詳情';
      scrollAppToTop();
      renderTools();
      if (panelKey === 'backup' && typeof refreshSafetyShieldPanel === 'function') refreshSafetyShieldPanel(false);
    }

    function closeMorePanel(silent = false) {
      if (typeof stopInvoiceScanner === 'function') stopInvoiceScanner();
      activeMorePanel = '';
      const home = document.getElementById('moreMenuHome');
      const wrap = document.getElementById('moreSubViewWrap');
      if (home) home.style.display = 'block';
      if (wrap) wrap.style.display = 'none';
      if (!silent) {
        scrollAppToTop();
        renderMoreMenuStatuses();
      }
    }

    function switchToolSub(sub) {
      const map = { cloud: 'cloud', reconcile: 'reconcile', compare: 'compare', manage: 'categories' };
      openMorePanel(map[sub] || sub || 'cloud');
    }

    function renderMoreMenuStatuses() {
      const verBadge = document.getElementById('moreMenuVerBadge');
      if (verBadge) verBadge.textContent = APP_VERSION;
      if (window.DevAnalytics && DevAnalytics.syncAdminEntryUI) DevAnalytics.syncAdminEntryUI();

      const cloudEl = document.getElementById('moreRowCloudStatus');
      if (cloudEl) {
        const signedIn = isAccountAuthActive();
        if (cloudStatus === 'connected') { cloudEl.textContent = signedIn ? '🔒 已登入同步' : '☁️ 舊版同步'; cloudEl.className = 'more-row-val green'; }
        else if (cloudStatus === 'syncing') { cloudEl.textContent = '同步中...'; cloudEl.className = 'more-row-val amber'; }
        else if (cloudStatus === 'queued' || (window.OfflineSyncQueue && OfflineSyncQueue.hasPending())) { cloudEl.textContent = `⏳ 待補推 (${OfflineSyncQueue.getCount()})`; cloudEl.className = 'more-row-val amber'; }
        else if (cloudStatus === 'error') { cloudEl.textContent = '連線異常'; cloudEl.className = 'more-row-val red'; }
        else { cloudEl.textContent = '未登入 · 本機'; cloudEl.className = 'more-row-val accent'; }
      }

      const otaEl = document.getElementById('moreRowOtaStatus');
      if (otaEl) {
        if (remoteVersionInfo && remoteVersionInfo.version && remoteVersionInfo.version !== APP_VERSION) {
          otaEl.textContent = `發現 ${remoteVersionInfo.version}`;
          otaEl.className = 'more-row-val red';
        } else {
          otaEl.textContent = `${APP_VERSION} 最新`;
          otaEl.className = 'more-row-val green';
        }
      }

      const debtEl = document.getElementById('moreRowDebtStatus');
      if (debtEl) {
        const activeDebts = debts.filter(d => !d.settled);
        const owedToMe = activeDebts.filter(d => d.direction === 'lend').reduce((s, d) => s + Number(d.amount || 0), 0);
        const iOwe = activeDebts.filter(d => d.direction === 'borrow').reduce((s, d) => s + Number(d.amount || 0), 0);
        if (owedToMe > 0) { debtEl.textContent = `待收 ${fmtMoney(owedToMe)}`; debtEl.className = 'more-row-val green'; }
        else if (iOwe > 0) { debtEl.textContent = `待還 ${fmtMoney(iOwe)}`; debtEl.className = 'more-row-val red'; }
        else { debtEl.textContent = '已結清'; debtEl.className = 'more-row-val'; }
      }

      const tplEl = document.getElementById('moreRowTplStatus');
      if (tplEl) tplEl.textContent = `${quickTemplates.length} 個快捷`;
      const recEl = document.getElementById('moreRowRecurringStatus');
      if (recEl) recEl.textContent = `${recurringRules.length} 項規則`;

      const rcpEl = document.getElementById('moreRowReceiptStatus');
      if (rcpEl) rcpEl.textContent = `${transactions.filter(t => t.photo).length} 張`;

      const carEl = document.getElementById('moreRowCarrierStatus');
      if (carEl) carEl.textContent = settings.carrierCode ? settings.carrierCode : '點擊設定';

      const mRuleEl = document.getElementById('moreRowMerchantStatus');
      if (mRuleEl) {
        const cnt = Object.keys(merchantRules || {}).length;
        mRuleEl.textContent = cnt > 0 ? `${cnt} 條記憶` : '內建規則';
      }
      const catEl = document.getElementById('moreRowCatStatus');
      if (catEl) {
        const custCnt = (customCats.expense?.length || 0) + (customCats.income?.length || 0);
        catEl.textContent = custCnt > 0 ? `${custCnt} 個自訂` : '126 圖示';
      }

      const txEl = document.getElementById('moreRowTxCountStatus');
      if (txEl) txEl.textContent = `${transactions.length} 筆明細`;

      const ledEl = document.getElementById('moreRowLedgerStatus');
      if (ledEl) {
        const curL = getCurrentLedgerProfile();
        ledEl.textContent = curL ? `${curL.emoji || '📒'} ${curL.name}` : '我的個人帳本';
      }
      const cycEl = document.getElementById('moreRowCycleDayStatus');
      if (cycEl) cycEl.textContent = `每月 ${Math.min(28, Math.max(1, parseInt(settings.cycleStartDay || 1, 10) || 1))} 日`;

      const goalEl = document.getElementById('moreRowGoalStatus');
      if (goalEl) {
        const sumSaved = savingGoals.reduce((s, g) => s + Number(g.saved || 0), 0);
        goalEl.textContent = savingGoals.length ? `${savingGoals.length} 目標 · ${fmtMoney(sumSaved)}` : '0 個目標';
      }
      const loanEl = document.getElementById('moreRowLoanStatus');
      if (loanEl) {
        const remSum = loans.reduce((s, l) => s + calcLoanMetrics(l).remainingPrincipal, 0);
        if (remSum > 0) { loanEl.textContent = `剩 ${fmtMoney(remSum)}`; loanEl.className = 'more-row-val red'; }
        else { loanEl.textContent = loans.length ? '已全數結清' : '尚無貸款'; loanEl.className = 'more-row-val'; }
      }

      const swPin = document.getElementById('morePinSwitch');
      if (swPin) swPin.classList.toggle('on', !!localStorage.getItem(STORE_PIN));
      const swP = document.getElementById('morePrivacySwitch');
      if (swP) swP.classList.toggle('on', !!settings.privacyMode);
      const swT = document.getElementById('moreThemeSwitch');
      if (swT) swT.classList.toggle('on', settings.theme === 'dark');
      if (typeof applySimpleModeUI === 'function') applySimpleModeUI();
      if (typeof applyCnyModeUI === 'function') applyCnyModeUI();
    }
    function quickPreset(catId, subcat) {
      openQuickAdd('', 'expense'); qaCategory = catId; qaSubcat = subcat;
      renderQaCategories(); updateCalcDisplay();
    }

