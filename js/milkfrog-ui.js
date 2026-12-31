// ==================== SmartExpense Pro v2.0 · 奶蛙互動暖系極簡引擎 ====================
(function (global) {
  let _currentMood = 'fresh';
  let _lastCtx = { expSum: 0, incSum: 0, budget: 15000, remain: 15000, safePerDay: 500, pct: 0, txCount: 0, homeCashBank: 0 };
  let _pokeIdx = 0;

  // 5 階段客製化動態 SVG 奶蛙插畫（奶油白＋抹茶綠暖系 IP 風格）
  function buildMilkFrogSvg(mood) {
    const baseBody = `
      <ellipse cx="48" cy="83" rx="28" ry="6" fill="rgba(90, 120, 78, 0.14)" />
      <ellipse cx="30" cy="77" rx="9" ry="5" fill="#89B47E" />
      <ellipse cx="66" cy="77" rx="9" ry="5" fill="#89B47E" />
      <ellipse cx="48" cy="57" rx="29" ry="24" fill="#9BC48F" />
      <ellipse cx="48" cy="63" rx="20" ry="15" fill="#FFFDF6" />
      <circle cx="33" cy="34" r="11.5" fill="#9BC48F" />
      <circle cx="63" cy="34" r="11.5" fill="#9BC48F" />
      <circle cx="24" cy="52" r="2.6" fill="#7EA972" opacity="0.55" />
      <circle cx="72" cy="50" r="2.4" fill="#7EA972" opacity="0.55" />
      <ellipse cx="26" cy="50" rx="5.2" ry="3.1" fill="#F6A5A0" opacity="0.72" />
      <ellipse cx="70" cy="50" rx="5.2" ry="3.1" fill="#F6A5A0" opacity="0.72" />
    `;

    if (mood === 'fresh') {
      return `<svg viewBox="0 0 96 92" class="mf-svg mf-anim-bob" aria-hidden="true">
        ${baseBody}
        <circle cx="33" cy="34" r="7.2" fill="#FFFDF8" />
        <circle cx="63" cy="34" r="7.2" fill="#FFFDF8" />
        <circle cx="34" cy="34" r="4.3" fill="#2E2923" />
        <circle cx="62" cy="34" r="4.3" fill="#2E2923" />
        <circle cx="35.6" cy="32.2" r="1.6" fill="#FFFFFF" />
        <circle cx="63.6" cy="32.2" r="1.6" fill="#FFFFFF" />
        <path d="M40 49 Q48 56 56 49" fill="none" stroke="#3D342B" stroke-width="2.6" stroke-linecap="round" />
        <rect x="57" y="55" width="16" height="19" rx="3.5" fill="#F4C97A" stroke="#7A5A2B" stroke-width="1.6" transform="rotate(8 65 64)" />
        <line x1="61" y1="61" x2="69" y2="62" stroke="#7A5A2B" stroke-width="1.5" stroke-linecap="round" />
        <line x1="60" y1="66" x2="68" y2="67" stroke="#7A5A2B" stroke-width="1.5" stroke-linecap="round" />
        <path d="M16 20 L18 15 L20 20 L25 22 L20 24 L18 29 L16 24 L11 22 Z" fill="#E8B84B" />
        <circle cx="80" cy="24" r="2.6" fill="#E8B84B" />
      </svg>`;
    }

    if (mood === 'chill') {
      return `<svg viewBox="0 0 96 92" class="mf-svg mf-anim-bob" aria-hidden="true">
        ${baseBody}
        <circle cx="33" cy="34" r="7" fill="#FFFDF8" />
        <circle cx="63" cy="34" r="7" fill="#FFFDF8" />
        <path d="M28.5 34.5 Q33 29.5 37.5 34.5" fill="none" stroke="#2E2923" stroke-width="2.6" stroke-linecap="round" />
        <path d="M58.5 34.5 Q63 29.5 67.5 34.5" fill="none" stroke="#2E2923" stroke-width="2.6" stroke-linecap="round" />
        <path d="M41 49 Q48 54.5 55 49" fill="none" stroke="#3D342B" stroke-width="2.5" stroke-linecap="round" />
        <path d="M48 33 Q49 23 56 21 Q55 29 48 33 Z" fill="#5A8B64" />
        <rect x="36" y="57" width="24" height="17" rx="6" fill="#F8E7C9" stroke="#8C6D46" stroke-width="1.8" />
        <path d="M60 61 Q66 61 66 65.5 Q66 70 60 70" fill="none" stroke="#8C6D46" stroke-width="1.8" stroke-linecap="round" />
        <ellipse cx="48" cy="59" rx="9" ry="2.2" fill="#6F9F68" />
        <ellipse cx="36" cy="65" rx="4.5" ry="3.5" fill="#9BC48F" />
        <ellipse cx="60" cy="65" rx="4.5" ry="3.5" fill="#9BC48F" />
        <path class="mf-steam" d="M43 52 Q41 47 44 43" fill="none" stroke="#8AB484" stroke-width="1.8" stroke-linecap="round" opacity="0.8" />
        <path class="mf-steam mf-steam-2" d="M52 51 Q54 46 51 42" fill="none" stroke="#8AB484" stroke-width="1.8" stroke-linecap="round" opacity="0.75" />
      </svg>`;
    }

    if (mood === 'steady') {
      return `<svg viewBox="0 0 96 92" class="mf-svg mf-anim-bob" aria-hidden="true">
        ${baseBody}
        <circle cx="33" cy="34" r="7" fill="#FFFDF8" />
        <circle cx="63" cy="34" r="7" fill="#FFFDF8" />
        <circle cx="34" cy="34" r="4.1" fill="#2E2923" />
        <circle cx="35.5" cy="32.3" r="1.5" fill="#FFFFFF" />
        <path d="M58.5 34.5 Q63 30 67.5 34.5" fill="none" stroke="#2E2923" stroke-width="2.6" stroke-linecap="round" />
        <path d="M41 49.5 Q48 55 55 49.5" fill="none" stroke="#3D342B" stroke-width="2.5" stroke-linecap="round" />
        <circle cx="67" cy="61" r="10" fill="#F4C753" stroke="#B6831E" stroke-width="1.8" />
        <text x="67" y="65.5" text-anchor="middle" fill="#8C5F11" font-size="12" font-weight="900">$</text>
        <ellipse cx="58" cy="62" rx="4.5" ry="3.5" fill="#9BC48F" />
      </svg>`;
    }

    if (mood === 'sweat') {
      return `<svg viewBox="0 0 96 92" class="mf-svg mf-anim-wiggle" aria-hidden="true">
        ${baseBody}
        <circle cx="33" cy="34" r="7.5" fill="#FFFDF8" />
        <circle cx="63" cy="34" r="7.5" fill="#FFFDF8" />
        <circle cx="33" cy="35" r="3.4" fill="#2E2923" />
        <circle cx="63" cy="35" r="3.4" fill="#2E2923" />
        <circle cx="34.2" cy="33.5" r="1.2" fill="#FFFFFF" />
        <circle cx="64.2" cy="33.5" r="1.2" fill="#FFFFFF" />
        <path d="M26 24 L35 21" stroke="#4D6846" stroke-width="2.2" stroke-linecap="round" />
        <path d="M70 24 L61 21" stroke="#4D6846" stroke-width="2.2" stroke-linecap="round" />
        <path d="M39 51 Q43.5 47.5 48 51 Q52.5 54.5 57 51" fill="none" stroke="#3D342B" stroke-width="2.4" stroke-linecap="round" />
        <ellipse cx="32" cy="59" rx="5" ry="4" fill="#8BB680" />
        <ellipse cx="64" cy="59" rx="5" ry="4" fill="#8BB680" />
        <path class="mf-sweat-drop" d="M79 23 C79 23 85 31 85 35 A6 6 0 0 1 73 35 C73 31 79 23 79 23 Z" fill="#63B3ED" stroke="#3182CE" stroke-width="1.4" />
        <circle class="mf-sweat-drop" cx="77" cy="34" r="1.6" fill="#FFFFFF" opacity="0.85" />
      </svg>`;
    }

    return `<svg viewBox="0 0 96 92" class="mf-svg mf-anim-wiggle" aria-hidden="true">
      ${baseBody}
      <circle cx="33" cy="34" r="7.5" fill="#FFFDF8" />
      <circle cx="63" cy="34" r="7.5" fill="#FFFDF8" />
      <path d="M29.5 31 L36.5 37 M36.5 31 L29.5 37" stroke="#2E2923" stroke-width="2.3" stroke-linecap="round" />
      <path d="M59.5 31 L66.5 37 M66.5 31 L59.5 37" stroke="#2E2923" stroke-width="2.3" stroke-linecap="round" />
      <ellipse cx="29" cy="42" rx="2.3" ry="3.8" fill="#7CC4FA" />
      <ellipse cx="67" cy="42" rx="2.3" ry="3.8" fill="#7CC4FA" />
      <ellipse cx="48" cy="51.5" rx="5.5" ry="4" fill="#D97A73" stroke="#3D342B" stroke-width="2" />
      <path d="M64 60 L79 54 L83 65 L68 71 Z" fill="#C98A63" stroke="#7A4E32" stroke-width="1.6" />
      <circle cx="71" cy="60" r="2.2" fill="#E6B980" />
      <text x="76" y="29" font-size="14">💸</text>
    </svg>`;
  }

  function buildMilkFrogLines(mood, ctx) {
    const hr = new Date().getHours();
    const timeHi = hr < 11 ? '早安！' : (hr < 14 ? '午安！' : (hr < 18 ? '下午好！' : '晚安！'));
    const safeTxt = typeof fmtMoney === 'function' ? fmtMoney(ctx.safePerDay) : `$${ctx.safePerDay}`;
    const remTxt = typeof fmtMoney === 'function' ? fmtMoney(Math.max(0, ctx.remain)) : `$${Math.max(0, ctx.remain)}`;
    const overTxt = typeof fmtMoney === 'function' ? fmtMoney(Math.abs(ctx.remain)) : `$${Math.abs(ctx.remain)}`;

    if (mood === 'fresh') {
      return [
        `${timeHi}本月還沒破費喔，奶蛙準備好陪你記帳 ✨`,
        `點最下方中間的「＋ 記一筆」，3 秒就搞定！`,
        `預算有 ${remTxt}，開局滿血超清爽 🐸`
      ];
    }
    if (mood === 'chill') {
      return [
        `預算超充裕，奶蛙悠哉喝茶中～每天可花 ${safeTxt} 🍵`,
        `這個月才花到預算的 ${ctx.pct}%，好會管錢喔！`,
        `${timeHi}目前還剩 ${remTxt}，慢慢花不用緊張 🌿`,
        `戳我幹嘛～我只是隻在喝抹茶的富貴奶蛙 🍵`
      ];
    }
    if (mood === 'steady') {
      return [
        `花費節奏很穩喔！預算還剩 ${remTxt}，繼續保持 👍`,
        `接下來每天控制在 ${safeTxt} 內就能完美過關 ✨`,
        `這個月已記 ${ctx.txCount} 筆，養成好習慣超棒！`
      ];
    }
    if (mood === 'sweat') {
      return [
        `冒冷汗了…預算已用 ${ctx.pct}%，這幾天手下留情呀 💧`,
        `只剩 ${remTxt}（每日 ${safeTxt}），忍住別亂剁手！`,
        `奶蛙緊抱錢包警戒中…點下面進度條可調整預算 💧`
      ];
    }
    return [
      `嗚嗚奶蛙錢包扁掉了！本月已超支 ${overTxt} 💸`,
      `沒關係～記清楚花去哪裡就是存錢的第一步 🐸`,
      `點一下進度條可以檢視分類預算，下個月一起雪恥！`
    ];
  }

  function updateMilkFrogMood(expSum, incSum, budget, remain, safePerDay, txCount, homeCashBank) {
    const pct = budget > 0 ? Math.round((expSum / budget) * 100) : 0;
    let mood = 'chill';
    if (expSum <= 0 && txCount === 0) mood = 'fresh';
    else if (pct >= 100) mood = 'broke';
    else if (pct >= 80) mood = 'sweat';
    else if (pct >= 50) mood = 'steady';
    else mood = 'chill';

    const moodChanged = mood !== _currentMood;
    _currentMood = mood;
    _lastCtx = { expSum, incSum, budget, remain, safePerDay, pct, txCount, homeCashBank };

    const heroCard = document.getElementById('homeHeroCard');
    if (heroCard) heroCard.setAttribute('data-mood', mood);

    const svgWrap = document.getElementById('milkFrogStage');
    if (svgWrap && (moodChanged || !svgWrap.innerHTML.trim())) {
      svgWrap.innerHTML = buildMilkFrogSvg(mood);
    }

    const lines = buildMilkFrogLines(mood, _lastCtx);
    const bubble = document.getElementById('milkFrogSpeech');
    if (bubble) bubble.textContent = lines[_pokeIdx % lines.length];

    syncHeroPrimaryMetricDisplay();
  }

  function syncHeroPrimaryMetricDisplay() {
    const mode = settings.heroMetric || 'expense';
    const lblEl = document.getElementById('heroPrimaryLabel');
    const valEl = document.getElementById('heroPrimaryValue');
    const subBtn = document.getElementById('heroSubMetricPill');

    if (mode === 'balance') {
      if (lblEl) lblEl.textContent = '目前可用餘額';
      if (valEl) valEl.textContent = fmtMoney(_lastCtx.homeCashBank);
      if (subBtn) subBtn.textContent = `本月已花 ${fmtMoney(_lastCtx.expSum)} ⇄`;
    } else {
      if (lblEl) lblEl.textContent = '本月已花費';
      if (valEl) valEl.textContent = fmtMoney(_lastCtx.expSum);
      if (subBtn) subBtn.textContent = `可用餘額 ${fmtMoney(_lastCtx.homeCashBank)} ⇄`;
    }
  }

  function toggleHeroPrimaryMetric() {
    settings.heroMetric = (settings.heroMetric === 'balance') ? 'expense' : 'balance';
    syncHeroPrimaryMetricDisplay();
    saveLocalOnly();
  }

  function pokeMilkFrog() {
    const stage = document.getElementById('milkFrogStage');
    if (stage) {
      stage.classList.remove('mf-boing');
      void stage.offsetWidth;
      stage.classList.add('mf-boing');
    }
    _pokeIdx++;
    const lines = buildMilkFrogLines(_currentMood, _lastCtx);
    const bubble = document.getElementById('milkFrogSpeech');
    if (bubble) bubble.textContent = lines[_pokeIdx % lines.length];
  }

  function getMilkFrogEmptyHtml() {
    return `
      <div class="card empty-state mf-empty-card">
        <div class="mf-empty-svg" onclick="openQuickAdd()">${buildMilkFrogSvg('fresh')}</div>
        <div style="font-size:15px;font-weight:800;color:var(--text);margin-top:4px;">這段期間還沒記帳喔</div>
        <div style="font-size:12.5px;color:var(--text-sec);margin-top:4px;line-height:1.5;">點下方中間「<strong>＋ 記一筆</strong>」，奶蛙幫你 3 秒記好！</div>
      </div>`;
  }

  function toggleLedgerSearchDrawer(forceState) {
    const box = document.getElementById('ledgerSearchDrawer');
    const btn = document.getElementById('ledgerSearchToggleBtn');
    if (!box) return;
    const isOpen = typeof forceState === 'boolean' ? forceState : (box.style.display === 'none');
    box.style.display = isOpen ? 'block' : 'none';
    if (btn) btn.classList.toggle('active', isOpen);
    if (isOpen) {
      const inp = document.getElementById('ledgerSearch');
      if (inp) setTimeout(() => inp.focus(), 60);
    }
  }

  function toggleHomeQuickExtras(forceState) {
    const box = document.getElementById('homeQuickExtrasDrawer');
    const btn = document.getElementById('homeQuickExtrasBtn');
    if (!box) return;
    const isOpen = typeof forceState === 'boolean' ? forceState : (box.style.display === 'none');
    box.style.display = isOpen ? 'block' : 'none';
    if (btn) btn.classList.toggle('active', isOpen);
  }

  function toggleLedgerCalQuickBtn() {
    const next = (typeof ledgerViewMode !== 'undefined' && ledgerViewMode === 'calendar') ? 'list' : 'calendar';
    setLedgerViewMode(next);
    const calBtn = document.getElementById('ledgerCalQuickBtn');
    if (calBtn) calBtn.classList.toggle('active', next === 'calendar');
  }

  function applySimpleModeUI() {
    const isSimple = settings.simpleMode !== false;
    document.body.classList.toggle('ui-simple-mode', isSimple);
    const sw = document.getElementById('moreSimpleModeSwitch');
    if (sw) sw.classList.toggle('on', isSimple);
  }

  function toggleSimpleMode() {
    settings.simpleMode = !(settings.simpleMode !== false);
    applySimpleModeUI();
    saveAllData(true);
    renderAll();
    showToast(settings.simpleMode ? '🐸 已切換為「奶蛙極簡模式」（介面瘦身）' : '🛠️ 已切換為「完整進階模式」（展開所有工具）');
  }

  global.MilkFrogUI = {
    updateMood: updateMilkFrogMood,
    getEmptyHtml: getMilkFrogEmptyHtml,
    buildSvg: buildMilkFrogSvg
  };
  global.pokeMilkFrog = pokeMilkFrog;
  global.toggleHeroPrimaryMetric = toggleHeroPrimaryMetric;
  global.toggleLedgerSearchDrawer = toggleLedgerSearchDrawer;
  global.toggleHomeQuickExtras = toggleHomeQuickExtras;
  global.toggleLedgerCalQuickBtn = toggleLedgerCalQuickBtn;
  global.applySimpleModeUI = applySimpleModeUI;
  global.toggleSimpleMode = toggleSimpleMode;
})(window);
