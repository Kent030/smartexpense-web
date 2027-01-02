// ==================== 橘豚記帳 JuTun v2.6.7 · 隱藏開發者活躍統計儀表板 ====================
(function (global) {
  const STORE_DEV_ID = 'jutun_v261_device_id';
  const STORE_FIRST_SEEN = 'jutun_v261_first_seen';
  const STORE_ACQ_SOURCE = 'jutun_v261_acq_source';
  const STORE_LAST_SIG = 'jutun_v261_last_ping_sig';
  const STORE_HIDE_SELF = 'jutun_v261_dev_hide_self';
  const STORE_ADMIN_UID = 'jutun_v267_verified_admin_uid';
  const BUILTIN_ADMIN_SHA256 = ['f3c7102d518c96c4718011e43fc7f95f2fed5340de6247db29e0a22a4b9c998f'];
  const BUILTIN_ADMIN_FNV = ['836c295a_edc603aa'];

  const SOURCE_LABELS = {
    ig: '📸 Instagram',
    dc: '💬 Discord',
    threads: '🧵 Threads',
    line: '💚 LINE 親友',
    dcard: '🎓 Dcard',
    fb: '📘 Facebook',
    direct: '🔗 直接開啟'
  };

  let _tapCount = 0;
  let _tapTimer = null;
  let _pingDebounce = null;
  let _cachedRows = [];
  let _isVerifiedAdmin = false;
  let _pendingUrlDevOpen = false;
  try {
    const _sp = new URLSearchParams(location.search || '');
    if (location.hash === '#dev' || _sp.get('dev') === '1') _pendingUrlDevOpen = true;
  } catch {}

  function todayYMD() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function daysAgoYMD(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getOrCreateDeviceId() {
    let id = '';
    try { id = localStorage.getItem(STORE_DEV_ID) || ''; } catch {}
    if (!/^dev_[a-zA-Z0-9_-]{8,32}$/.test(id)) {
      const rand = (typeof crypto !== 'undefined' && crypto.getRandomValues)
        ? Array.from(crypto.getRandomValues(new Uint8Array(9))).map(b => b.toString(36).padStart(2, '0')).join('').slice(0, 14)
        : (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 14);
      id = 'dev_' + rand;
      try { localStorage.setItem(STORE_DEV_ID, id); } catch {}
    }
    return id;
  }

  function sanitizeSource(raw) {
    const s = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24);
    if (!s) return '';
    if (s === 'instagram') return 'ig';
    if (s === 'discord') return 'dc';
    if (s === 'facebook') return 'fb';
    return s;
  }

  function getOrCaptureSource() {
    let saved = '';
    try { saved = localStorage.getItem(STORE_ACQ_SOURCE) || ''; } catch {}
    let fromUrl = '';
    try {
      const sp = new URLSearchParams(location.search || '');
      fromUrl = sanitizeSource(sp.get('from') || sp.get('utm_source') || sp.get('src') || '');
    } catch {}
    if (fromUrl && (!saved || saved === 'direct')) {
      saved = fromUrl;
      try { localStorage.setItem(STORE_ACQ_SOURCE, saved); } catch {}
      return saved;
    }
    if (saved) return saved;

    // Referrer / in-app browser fallback on very first visit
    const ua = navigator.userAgent || '';
    const ref = (document.referrer || '').toLowerCase();
    let inferred = 'direct';
    if (/instagram/i.test(ua) || ref.includes('instagram.com') || ref.includes('l.instagram.com')) inferred = 'ig';
    else if (/threads/i.test(ua) || ref.includes('threads.net')) inferred = 'threads';
    else if (/\bline\//i.test(ua) || ref.includes('line.me')) inferred = 'line';
    else if (/fban|fbav/i.test(ua) || ref.includes('facebook.com')) inferred = 'fb';
    else if (ref.includes('discord.com') || ref.includes('discordapp.com')) inferred = 'dc';
    else if (ref.includes('dcard.tw')) inferred = 'dcard';

    try { localStorage.setItem(STORE_ACQ_SOURCE, inferred); } catch {}
    return inferred;
  }

  function getFirstSeenDate() {
    let fs = '';
    try { fs = localStorage.getItem(STORE_FIRST_SEEN) || ''; } catch {}
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fs)) {
      fs = todayYMD();
      try { localStorage.setItem(STORE_FIRST_SEEN, fs); } catch {}
    }
    return fs;
  }

  function detectPlatform() {
    const ua = navigator.userAgent || '';
    const isIOS = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIOS) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  }

  function buildTelemetryPayload() {
    const today = todayYMD();
    const isDemo = (localStorage.getItem('smartexpense_v25_demo_mode') === '1');
    const hasTx = !isDemo && typeof transactions !== 'undefined' && Array.isArray(transactions)
      && transactions.some(t => t && !String(t.id || '').startsWith('demo_'));
    const isPwa = window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    const uiMode = (typeof settings !== 'undefined' && settings.uiMode === 'simple') ? 'simple' : 'pro';
    const signedIn = (typeof isAccountAuthActive === 'function') ? !!isAccountAuthActive() : false;
    const ver = (typeof APP_VERSION !== 'undefined' && APP_VERSION) ? String(APP_VERSION).slice(0, 16) : 'v2.6.7';

    return {
      firstSeen: getFirstSeenDate(),
      lastSeen: today,
      source: getOrCaptureSource(),
      uiMode,
      signedIn,
      isPwa: !!isPwa,
      hasTx: !!hasTx,
      isDemo: !!isDemo,
      platform: detectPlatform(),
      version: ver,
      updatedAt: Date.now()
    };
  }

  async function ping(force = false) {
    try {
      if (!navigator.onLine) return false;
      if (typeof fbDb === 'undefined' || !fbDb) {
        if (typeof getEffectiveFirebaseConfig === 'function' && typeof ensureFirebaseApp === 'function') {
          const cfg = getEffectiveFirebaseConfig();
          if (cfg) ensureFirebaseApp(cfg);
        }
      }
      if (typeof fbDb === 'undefined' || !fbDb) return false;

      const devId = getOrCreateDeviceId();
      const payload = buildTelemetryPayload();
      const sig = [
        payload.lastSeen, payload.source, payload.uiMode,
        payload.signedIn ? 1 : 0, payload.isPwa ? 1 : 0,
        payload.hasTx ? 1 : 0, payload.isDemo ? 1 : 0,
        payload.platform, payload.version
      ].join('|');

      const prevSig = localStorage.getItem(STORE_LAST_SIG) || '';
      if (!force && prevSig === sig) return false;

      await fbDb.collection('telemetry_devices').doc(devId).set(payload, { merge: true });
      localStorage.setItem(STORE_LAST_SIG, sig);
      return true;
    } catch {
      return false;
    }
  }

  function maybePingOnStateChange() {
    if (_pingDebounce) clearTimeout(_pingDebounce);
    _pingDebounce = setTimeout(() => { ping(false); }, 3000);
  }

  function getAdminEmailList() {
    const raw = Array.isArray(window.JUTUN_ADMIN_EMAILS) ? window.JUTUN_ADMIN_EMAILS : [];
    return raw.map(e => String(e || '').trim().toLowerCase()).filter(Boolean);
  }

  function fnv1a32Hex_(str, seed) {
    let h = seed >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  }

  function calcAdminFnvPair_(email) {
    const s = 'jutun-dev-admin:' + email;
    const rev = s.split('').reverse().join('');
    return fnv1a32Hex_(s, 0x811c9dc5) + '_' + fnv1a32Hex_(rev, 0x9e3779b1);
  }

  async function calcAdminSha256_(email) {
    try {
      if (!window.crypto || !crypto.subtle) return '';
      const data = new TextEncoder().encode('jutun-dev-admin:' + email);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    } catch {
      return '';
    }
  }

  function isCurrentUserAllowedToTrigger() {
    if (typeof isAccountAuthActive !== 'function' || !isAccountAuthActive()) return false;
    const email = String(fbAuthUser?.email || '').trim().toLowerCase();
    if (!email) return false;
    if (_isVerifiedAdmin) return true;
    const allowList = getAdminEmailList();
    if (!allowList.length) return true;
    return allowList.includes(email);
  }

  async function syncAdminEntryUI() {
    const btn = document.getElementById('moreDevDashboardBtn');
    const verBadge = document.getElementById('moreMenuVerBadge');
    const signedIn = (typeof isAccountAuthActive === 'function' && isAccountAuthActive() && typeof fbAuthUser !== 'undefined' && fbAuthUser);
    if (!signedIn) {
      _isVerifiedAdmin = false;
      if (btn) btn.style.display = 'none';
      if (verBadge) verBadge.title = '';
      return false;
    }

    const email = String(fbAuthUser.email || '').trim().toLowerCase();
    const uid = String(fbAuthUser.uid || '');
    const allowList = getAdminEmailList();
    let matched = false;

    if (email && allowList.includes(email)) {
      matched = true;
    } else if (uid && localStorage.getItem(STORE_ADMIN_UID) === uid) {
      matched = true;
    } else if (email) {
      if (BUILTIN_ADMIN_FNV.includes(calcAdminFnvPair_(email))) {
        const sha = await calcAdminSha256_(email);
        if (!sha || BUILTIN_ADMIN_SHA256.includes(sha)) matched = true;
      }
    }

    _isVerifiedAdmin = matched;
    if (btn) btn.style.display = matched ? 'flex' : 'none';
    if (verBadge) verBadge.title = matched ? '開發者專屬：點一下即可開啟儀表板' : '';

    if (matched && _pendingUrlDevOpen) {
      _pendingUrlDevOpen = false;
      try {
        const cleanUrl = location.origin + location.pathname;
        history.replaceState({}, '', cleanUrl);
      } catch {}
      setTimeout(() => { openDevAnalyticsModal(); }, 180);
    }
    return matched;
  }

  function onVersionBadgeTap(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    // 開發者已登入驗證時：單點 1 下直接開啟儀表板，免連點 5 下！
    if (_isVerifiedAdmin) {
      openDevAnalyticsModal();
      return;
    }
    // 一般用戶或尚未驗證之新管理員帳號：維持原本隱藏 5 連點備用入口
    _tapCount++;
    if (_tapTimer) clearTimeout(_tapTimer);
    _tapTimer = setTimeout(() => { _tapCount = 0; }, 2600);
    if (_tapCount >= 5) {
      _tapCount = 0;
      clearTimeout(_tapTimer);
      if (isCurrentUserAllowedToTrigger()) {
        openDevAnalyticsModal();
      }
    }
  }

  // 電腦版開發者專屬快捷鍵：Ctrl + Shift + D（Mac: Cmd + Shift + D）一鍵開關儀表板
  document.addEventListener('keydown', (e) => {
    if (!_isVerifiedAdmin) return;
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && String(e.key || '').toLowerCase() === 'd') {
      e.preventDefault();
      const modal = document.getElementById('devAnalyticsModal');
      if (modal && modal.classList.contains('open')) closeDevAnalyticsModal();
      else openDevAnalyticsModal();
    }
  });

  function buildRulesWithEmail(email) {
    const safeEmail = String(email || '你的開發者Email@gmail.com').trim().toLowerCase();
    return `rules_version = '2';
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

    // 2. 白名單共享帳本（僅白名單成員可讀寫；持正確邀請碼可安全加入自己 UID）
    match /shared_ledgers/{ledgerId} {
      allow create: if request.auth != null
        && request.resource.data.ownerUid == request.auth.uid
        && request.auth.uid in request.resource.data.members;

      allow read: if request.auth != null
        && request.auth.uid in resource.data.members;

      allow update: if request.auth != null && (
        (request.auth.uid in resource.data.members
          && request.resource.data.ownerUid == resource.data.ownerUid
          && (request.auth.uid == resource.data.ownerUid
              || !request.resource.data.diff(resource.data).affectedKeys().hasAny(['members', 'inviteCode', 'allowJoinByCode'])))
        ||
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

    // 3. 匿名活躍統計（所有人可寫入不含個資之每日簽到；僅開發者本人可讀取與清理）
    match /telemetry_devices/{deviceId} {
      allow read, delete: if request.auth != null
        && request.auth.token.email in ['${safeEmail}'];

      allow create, update: if deviceId.matches('^dev_[a-zA-Z0-9_-]{8,32}$')
        && request.resource.data.keys().hasOnly([
          'firstSeen', 'lastSeen', 'source', 'uiMode',
          'signedIn', 'isPwa', 'hasTx', 'isDemo',
          'platform', 'version', 'updatedAt'
        ])
        && request.resource.data.firstSeen is string
        && request.resource.data.lastSeen is string
        && request.resource.data.source is string
        && request.resource.data.source.size() <= 24
        && request.resource.data.uiMode in ['simple', 'pro']
        && request.resource.data.signedIn is bool
        && request.resource.data.isPwa is bool
        && request.resource.data.hasTx is bool
        && request.resource.data.isDemo is bool
        && request.resource.data.platform in ['ios', 'android', 'desktop']
        && request.resource.data.version is string
        && request.resource.data.version.size() <= 16
        && request.resource.data.updatedAt is number;
    }
  }
}`;
  }

  function copyDevFirestoreRules() {
    const email = String(fbAuthUser?.email || '').trim().toLowerCase() || '你的開發者Email@gmail.com';
    const txt = buildRulesWithEmail(email);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt)
        .then(() => showToast(`📋 已複製新版規則（已自動填入 ${email}）！請貼到 Firebase Rules 發布`))
        .catch(() => showToast('複製失敗，請從專案 firestore.rules 複製'));
    } else {
      showToast('請從專案 firestore.rules 複製並貼上你的 Email');
    }
  }

  function copyPromoTrackingLink(sourceKey) {
    const base = location.origin + location.pathname;
    const url = `${base}?from=${encodeURIComponent(sourceKey)}`;
    const label = SOURCE_LABELS[sourceKey] || sourceKey;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url)
        .then(() => showToast(`🔗 已複製 ${label} 專屬連結！`))
        .catch(() => showToast(url));
    } else {
      showToast(url);
    }
  }

  function toggleDevHideSelf() {
    const cur = localStorage.getItem(STORE_HIDE_SELF) === '1';
    localStorage.setItem(STORE_HIDE_SELF, cur ? '0' : '1');
    renderDevAnalyticsBody();
  }

  async function testDevSelfPing() {
    showToast('⏳ 正在發送本機匿名簽到...');
    const ok = await ping(true);
    if (ok) {
      showToast('✅ 本機簽到寫入成功！正在重新整理統計...');
      await refreshDevAnalytics();
    } else {
      showToast('⚠️ 寫入失敗：請先確認已把新版 firestore.rules 發布至 Firebase Console');
    }
  }

  async function openDevAnalyticsModal() {
    const modal = document.getElementById('devAnalyticsModal');
    if (!modal) return;
    modal.classList.add('open');
    await refreshDevAnalytics();
  }

  function closeDevAnalyticsModal() {
    document.getElementById('devAnalyticsModal')?.classList.remove('open');
  }

  async function refreshDevAnalytics() {
    const body = document.getElementById('devAnalyticsBody');
    if (!body) return;

    const curEmail = String(fbAuthUser?.email || '').trim().toLowerCase();
    const emailEl = document.getElementById('devAdminEmailTag');
    if (emailEl) emailEl.textContent = curEmail || '未登入';

    if (typeof fbDb === 'undefined' || !fbDb) {
      body.innerHTML = `<div class="dev-stat-alert">⚠️ 尚未連線至 Firebase，請確認網路連線後再點刷新。</div>`;
      return;
    }

    body.innerHTML = `<div style="text-align:center;padding:28px 12px;color:var(--text-sec);font-size:13px;">⏳ 正在從 Firebase 讀取匿名活躍統計...</div>`;

    try {
      const snap = await fbDb.collection('telemetry_devices').get();
      if (typeof fbAuthUser !== 'undefined' && fbAuthUser?.uid) {
        try { localStorage.setItem(STORE_ADMIN_UID, fbAuthUser.uid); } catch {}
        _isVerifiedAdmin = true;
        const btn = document.getElementById('moreDevDashboardBtn');
        if (btn) btn.style.display = 'flex';
      }
      _cachedRows = snap.docs.map(d => ({ id: d.id, ...(d.data() || {}) }));
      renderDevAnalyticsBody();
    } catch (err) {
      const code = err?.code || '';
      const isPerm = code.includes('permission-denied') || String(err?.message || '').toLowerCase().includes('permission');
      if (isPerm) {
        body.innerHTML = `
          <div class="dev-stat-alert">
            <div style="font-size:14px;font-weight:900;margin-bottom:6px;">🔐 還差最後一步：到 Firebase 發布開發者讀取權限</div>
            <div style="font-size:12px;color:var(--text-sec);line-height:1.55;margin-bottom:10px;">
              為了確保<strong>只有你本人</strong>看得到使用人數，目前 Firebase 拒絕讀取 <code>telemetry_devices</code>。<br>
              點下方按鈕即可自動把你目前登入的 <strong>${escapeHtml(curEmail)}</strong> 填入安全規則並複製，貼到 Firebase Console ➔ Firestore ➔ 規則 ➔ 發布即可立刻生效！
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" style="min-height:40px;font-size:12.5px;" onclick="copyDevFirestoreRules()">📋 一鍵複製專屬規則</button>
              <button type="button" class="btn btn-soft" style="flex:0.55;min-height:40px;font-size:12.5px;" onclick="refreshDevAnalytics()">🔄 已發布重試</button>
            </div>
          </div>`;
      } else {
        body.innerHTML = `<div class="dev-stat-alert">⚠️ 讀取失敗：${escapeHtml(err?.message || String(err))}</div>`;
      }
    }
  }

  function renderRatioRow(label, count, total, barColor) {
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return `
      <div class="dev-bar-row">
        <div class="dev-bar-head">
          <span>${label}</span>
          <strong>${count} 人 (${pct}%)</strong>
        </div>
        <div class="dev-bar-track"><div class="dev-bar-fill" style="width:${pct}%;background:${barColor};"></div></div>
      </div>`;
  }

  function renderDevAnalyticsBody() {
    const body = document.getElementById('devAnalyticsBody');
    if (!body) return;

    const myDevId = getOrCreateDeviceId();
    const hideSelf = localStorage.getItem(STORE_HIDE_SELF) === '1';
    const rows = hideSelf ? _cachedRows.filter(r => r.id !== myDevId) : _cachedRows;

    const total = rows.length;
    const today = todayYMD();
    const d7 = daysAgoYMD(6);
    const d30 = daysAgoYMD(29);

    const dau = rows.filter(r => r.lastSeen >= today).length;
    const wau = rows.filter(r => r.lastSeen >= d7).length;
    const mau = rows.filter(r => r.lastSeen >= d30).length;
    const newToday = rows.filter(r => r.firstSeen === today).length;
    const hasTxCnt = rows.filter(r => r.hasTx === true).length;
    const demoCnt = rows.filter(r => r.isDemo === true && !r.hasTx).length;
    const simpleCnt = rows.filter(r => r.uiMode === 'simple').length;
    const proCnt = total - simpleCnt;
    const pwaCnt = rows.filter(r => r.isPwa === true).length;
    const signedCnt = rows.filter(r => r.signedIn === true).length;
    const iosCnt = rows.filter(r => r.platform === 'ios').length;
    const andCnt = rows.filter(r => r.platform === 'android').length;
    const deskCnt = rows.filter(r => r.platform === 'desktop').length;
    const txConvPct = total > 0 ? Math.round((hasTxCnt / total) * 100) : 0;

    // Source breakdown
    const srcMap = {};
    rows.forEach(r => {
      const k = r.source || 'direct';
      srcMap[k] = (srcMap[k] || 0) + 1;
    });
    const srcList = Object.entries(srcMap).sort((a, b) => b[1] - a[1]);

    // Last 7 days trend (new vs active)
    const days7 = [];
    for (let i = 6; i >= 0; i--) {
      const dt = daysAgoYMD(i);
      const act = rows.filter(r => r.lastSeen === dt).length;
      const nw = rows.filter(r => r.firstSeen === dt).length;
      days7.push({ label: dt.slice(5), act, nw });
    }
    const maxDayVal = Math.max(1, ...days7.map(x => Math.max(x.act, x.nw)));

    const trendHtml = days7.map(d => {
      const hAct = Math.max(4, Math.round((d.act / maxDayVal) * 58));
      return `
        <div class="dev-trend-col">
          <div class="dev-trend-num">${d.act}</div>
          <div class="dev-trend-bar-wrap">
            <div class="dev-trend-bar" style="height:${hAct}px;" title="活躍 ${d.act} / 新增 ${d.nw}"></div>
          </div>
          <div class="dev-trend-lbl">${d.label}</div>
          <div class="dev-trend-new">+${d.nw}</div>
        </div>`;
    }).join('');

    const srcHtml = srcList.length
      ? srcList.map(([k, cnt]) => {
          const lbl = SOURCE_LABELS[k] || `🔖 ${escapeHtml(k)}`;
          const col = k === 'ig' ? '#E1306C' : (k === 'dc' ? '#5865F2' : (k === 'line' ? '#06C755' : (k === 'threads' ? '#333333' : 'var(--accent)')));
          return renderRatioRow(lbl, cnt, total, col);
        }).join('')
      : `<div style="font-size:12px;color:var(--text-sec);text-align:center;padding:8px 0;">尚無裝置資料，點下方「測試本機簽到」即可看到第一筆！</div>`;

    const verMap = {};
    rows.forEach(r => { const v = r.version || '未知'; verMap[v] = (verMap[v] || 0) + 1; });
    const verSummary = Object.entries(verMap).sort((a, b) => b[1] - a[1]).map(([v, c]) => `${escapeHtml(v)}: ${c}人`).join(' · ') || '—';

    body.innerHTML = `
      <div class="dev-self-bar">
        <span style="font-size:11.5px;color:var(--text-sec);">目前顯示 <strong>${total}</strong> 台裝置${hideSelf ? '（已排除本機）' : '（含本機）'}</span>
        <button type="button" class="mini-btn ${hideSelf ? 'ok' : ''}" style="${hideSelf ? '' : 'background:var(--bg-elev);color:var(--text-sec);'}" onclick="toggleDevHideSelf()">
          ${hideSelf ? '✓ 已排除這台測試機' : '排除我這台測試機'}
        </button>
      </div>

      <div class="dev-kpi-grid">
        <div class="dev-kpi-card">
          <div class="dev-kpi-lbl">歷史總人數</div>
          <div class="dev-kpi-val">${total}</div>
          <div class="dev-kpi-sub">今日新增 +${newToday}</div>
        </div>
        <div class="dev-kpi-card">
          <div class="dev-kpi-lbl">今日活躍 DAU</div>
          <div class="dev-kpi-val" style="color:var(--accent);">${dau}</div>
          <div class="dev-kpi-sub">近 7 天 ${wau} · 近 30 天 ${mau}</div>
        </div>
        <div class="dev-kpi-card">
          <div class="dev-kpi-lbl">實際開始記帳</div>
          <div class="dev-kpi-val" style="color:var(--income);">${hasTxCnt}</div>
          <div class="dev-kpi-sub">轉化率 ${txConvPct}%（逛示範 ${demoCnt}）</div>
        </div>
        <div class="dev-kpi-card">
          <div class="dev-kpi-lbl">已加到手機桌面</div>
          <div class="dev-kpi-val" style="color:#4D7EA6;">${pwaCnt}</div>
          <div class="dev-kpi-sub">雲端登入 ${signedCnt} 人</div>
        </div>
      </div>

      <div class="dev-sec-box">
        <div class="dev-sec-title">📣 推廣來源分布（IG / DC / LINE）</div>
        ${srcHtml}
        <div class="dev-promo-strip">
          <button type="button" class="mini-btn edit" onclick="copyPromoTrackingLink('ig')">📸 複製 IG 連結</button>
          <button type="button" class="mini-btn edit" onclick="copyPromoTrackingLink('dc')">💬 複製 DC 連結</button>
          <button type="button" class="mini-btn edit" onclick="copyPromoTrackingLink('line')">💚 複製 LINE 連結</button>
          <button type="button" class="mini-btn edit" onclick="copyPromoTrackingLink('threads')">🧵 Threads</button>
        </div>
      </div>

      <div class="dev-sec-box">
        <div class="dev-sec-title">📈 近 7 日最後活躍與每日新增（+新增）</div>
        <div class="dev-trend-grid">${trendHtml}</div>
      </div>

      <div class="dev-sec-box">
        <div class="dev-sec-title">🎛️ 模式與裝置偏好</div>
        ${renderRatioRow('🍊 簡單模式（輕鬆記帳）', simpleCnt, total, '#45855A')}
        ${renderRatioRow('🚀 專業模式（全功能）', proCnt, total, '#D97824')}
        ${renderRatioRow('☁️ 已登入雲端同步', signedCnt, total, '#4D7EA6')}
        <div style="font-size:11px;color:var(--text-sec);margin-top:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
          <span>裝置：🍎 iOS ${iosCnt} · 🤖 Android ${andCnt} · 💻 桌機 ${deskCnt}</span>
          <span>版本：${verSummary}</span>
        </div>
      </div>

      <div class="btn-row" style="margin-top:10px;">
        <button type="button" class="btn btn-soft" style="min-height:38px;font-size:12px;" onclick="testDevSelfPing()">📡 測試本機簽到</button>
        <button type="button" class="btn btn-gray" style="min-height:38px;font-size:12px;" onclick="copyDevFirestoreRules()">📋 複製安全規則</button>
      </div>`;
  }

  global.DevAnalytics = {
    ping,
    maybePingOnStateChange,
    onVersionBadgeTap,
    openDevAnalyticsModal,
    closeDevAnalyticsModal,
    refreshDevAnalytics,
    syncAdminEntryUI
  };
  global.onVersionBadgeTap = onVersionBadgeTap;
  global.openDevAnalyticsModal = openDevAnalyticsModal;
  global.closeDevAnalyticsModal = closeDevAnalyticsModal;
  global.refreshDevAnalytics = refreshDevAnalytics;
  global.copyDevFirestoreRules = copyDevFirestoreRules;
  global.copyPromoTrackingLink = copyPromoTrackingLink;
  global.toggleDevHideSelf = toggleDevHideSelf;
  global.testDevSelfPing = testDevSelfPing;
})(window);
