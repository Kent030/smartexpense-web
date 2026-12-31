// ==================== SmartExpense Pro v2.1 · 正宗黃色奶蛙互動暖系引擎 ====================
(function (global) {
  let _currentMood = 'fresh';
  let _lastCtx = { expSum: 0, incSum: 0, budget: 15000, remain: 15000, safePerDay: 500, pct: 0, txCount: 0, homeCashBank: 0 };
  let _pokeIdx = 0;

  const MOOD_META = {
    fresh:  { badge: '✨ 滿血開局', anim: 'mf-anim-bob' },
    chill:  { badge: '🍵 悠哉喝茶', anim: 'mf-anim-chill' },
    steady: { badge: '🪙 節奏超穩', anim: 'mf-anim-bob' },
    sweat:  { badge: '💧 冒冷汗了', anim: 'mf-anim-shiver' },
    broke:  { badge: '💸 錢包扁了', anim: 'mf-anim-slump' }
  };

  // 以正宗 3D 黃色奶蛙去背立繪為主角，精準對齊臉部／頭頂／身旁疊加 5 種動態互動表情特效
  function buildMoodOverlaySvg(mood) {
    if (mood === 'fresh') {
      return `<svg viewBox="0 0 110 132" class="mf-fx-svg" aria-hidden="true">
        <!-- 頭頂閃亮小星星 -->
        <path class="mf-twinkle" d="M22 20 L24.2 14 L26.4 20 L32 22 L26.4 24 L24.2 30 L22 24 L16 22 Z" fill="#F2B830" />
        <path class="mf-twinkle mf-twinkle-2" d="M88 18 L89.5 14 L91 18 L95 19.5 L91 21 L89.5 25 L88 21 L84 19.5 Z" fill="#E69E18" />
        <!-- 飄在身旁的迷你記帳本 -->
        <g class="mf-prop-float">
          <rect x="82" y="54" width="18" height="22" rx="4" fill="#FFFDF7" stroke="#A67622" stroke-width="2" transform="rotate(8 91 65)" />
          <line x1="86" y1="61" x2="95" y2="62.2" stroke="#D49520" stroke-width="2" stroke-linecap="round" />
          <line x1="85.5" y1="67" x2="94.5" y2="68.2" stroke="#D49520" stroke-width="2" stroke-linecap="round" />
        </g>
      </svg>`;
    }

    if (mood === 'chill') {
      return `<svg viewBox="0 0 110 132" class="mf-fx-svg" aria-hidden="true">
        <!-- 頭頂小茶葉 -->
        <path d="M58 10 Q60 2 69 3 Q67 10 58 10 Z" fill="#77A668" stroke="#4D7342" stroke-width="1.1" />
        <!-- 身旁飄著熱呼呼抹茶杯 -->
        <g class="mf-prop-float">
          <rect x="78" y="60" width="21" height="16" rx="5.5" fill="#FFFDF7" stroke="#8C6B32" stroke-width="1.8" />
          <path d="M99 64 Q105 64 105 68.5 Q105 73 99 73" fill="none" stroke="#8C6B32" stroke-width="1.8" stroke-linecap="round" />
          <ellipse cx="88.5" cy="62" rx="7.5" ry="2" fill="#82AF70" />
          <path class="mf-steam" d="M84 55 Q82 50 85 46" fill="none" stroke="#9A855C" stroke-width="1.7" stroke-linecap="round" opacity="0.8" />
          <path class="mf-steam mf-steam-2" d="M92 54 Q94 49 91 45" fill="none" stroke="#9A855C" stroke-width="1.7" stroke-linecap="round" opacity="0.75" />
        </g>
        <!-- 小音符／悠哉微光 -->
        <circle class="mf-twinkle" cx="19" cy="24" r="3" fill="#F2B830" />
        <circle class="mf-twinkle mf-twinkle-2" cx="27" cy="14" r="2" fill="#88B577" />
      </svg>`;
    }

    if (mood === 'steady') {
      return `<svg viewBox="0 0 110 132" class="mf-fx-svg" aria-hidden="true">
        <!-- 閃亮亮金幣 -->
        <g class="mf-prop-float">
          <circle cx="90" cy="44" r="11" fill="#F7C948" stroke="#B67B14" stroke-width="2" />
          <circle cx="90" cy="44" r="8" fill="none" stroke="#FFE694" stroke-width="1.2" />
          <text x="90" y="48.5" text-anchor="middle" fill="#8A5708" font-size="12" font-weight="900">$</text>
        </g>
        <path class="mf-twinkle" d="M20 22 L22 17 L24 22 L29 24 L24 26 L22 31 L20 26 L15 24 Z" fill="#F2B830" />
      </svg>`;
    }

    if (mood === 'sweat') {
      return `<svg viewBox="0 0 110 132" class="mf-fx-svg" aria-hidden="true">
        <!-- 額頭旁動畫大滴冷汗 -->
        <g class="mf-sweat-drop">
          <path d="M77 16 C77 16 84 26 84 31 A7 7 0 0 1 70 31 C70 26 77 16 77 16 Z" fill="#63B3ED" stroke="#2B6CB0" stroke-width="1.6" />
          <circle cx="74.8" cy="30" r="1.8" fill="#FFFFFF" opacity="0.9" />
        </g>
        <g class="mf-sweat-drop mf-sweat-2">
          <path d="M90 32 C90 32 94.5 38.5 94.5 41.5 A4.5 4.5 0 0 1 85.5 41.5 C85.5 38.5 90 32 90 32 Z" fill="#7CC4FA" stroke="#3182CE" stroke-width="1.3" />
        </g>
        <!-- 漫畫緊張顫抖線 -->
        <path d="M18 18 L24 23 M15 28 L22 30" stroke="#D97724" stroke-width="2.2" stroke-linecap="round" />
      </svg>`;
    }

    // broke (>= 100%)
    return `<svg viewBox="0 0 110 132" class="mf-fx-svg" aria-hidden="true">
      <!-- 漫畫無奈額頭黑線 -->
      <line x1="65" y1="11" x2="65" y2="21" stroke="#5A4A3A" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
      <line x1="70" y1="10" x2="70" y2="22" stroke="#5A4A3A" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
      <line x1="75" y1="12" x2="75" y2="21" stroke="#5A4A3A" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
      <!-- 眼角委屈小淚珠 -->
      <ellipse class="mf-sweat-drop" cx="55" cy="27" rx="2.4" ry="4" fill="#63B3ED" />
      <!-- 飛走的小紙鈔 -->
      <g class="mf-fly-away">
        <rect x="76" y="24" width="20" height="12" rx="2.5" fill="#9ED19B" stroke="#4D7D4A" stroke-width="1.4" transform="rotate(-14 86 30)" />
        <circle cx="86" cy="30" r="2.8" fill="#5A8F57" />
      </g>
      <g class="mf-fly-away mf-fly-2">
        <rect x="10" y="16" width="17" height="10" rx="2.2" fill="#A9D9A6" stroke="#4D7D4A" stroke-width="1.3" transform="rotate(18 18 21)" />
      </g>
    </svg>`;
  }

  function buildMilkFrogCharacterHtml(mood, showBadge = true) {
    const meta = MOOD_META[mood] || MOOD_META.fresh;
    return `
      <div class="mf-char-wrap mf-mood-${mood}">
        <div class="mf-ground-shadow"></div>
        <div class="mf-char-body ${meta.anim}">
          <img src="./assets/milkfrog.png?v=2.1" alt="奶蛙" class="mf-char-img" draggable="false" />
          ${buildMoodOverlaySvg(mood)}
        </div>
        ${showBadge ? `<span class="mf-mood-pill">${meta.badge}</span>` : ''}
      </div>`;
  }

  function buildMilkFrogLines(mood, ctx) {
    const hr = new Date().getHours();
    const timeHi = hr < 11 ? '早安！' : (hr < 14 ? '午安！' : (hr < 18 ? '下午好！' : '晚安！'));
    const safeTxt = typeof fmtMoney === 'function' ? fmtMoney(ctx.safePerDay) : `$${ctx.safePerDay}`;
    const remTxt = typeof fmtMoney === 'function' ? fmtMoney(Math.max(0, ctx.remain)) : `$${Math.max(0, ctx.remain)}`;
    const overTxt = typeof fmtMoney === 'function' ? fmtMoney(Math.abs(ctx.remain)) : `$${Math.abs(ctx.remain)}`;

    if (mood === 'fresh') {
      return [
        `${timeHi}本蛙捧著肚子等你記這個月第一筆帳 ✨`,
        `點最下方中間的「＋ 記一筆」，3 秒就記好！`,
        `本月預算還有 ${remTxt}，開局滿血超安心 🐸`
      ];
    }
    if (mood === 'chill') {
      return [
        `預算超充裕，本蛙捧肚悠哉喝茶中～每日可花 ${safeTxt} 🍵`,
        `才花到預算的 ${ctx.pct}%，這麼會存錢奶蛙好佩服！`,
        `戳我肚子幹嘛～裡面裝的都是這個月的存款啦 🐸`,
        `${timeHi}預算還剩 ${remTxt}，慢慢花完全不緊張 ☀️`
      ];
    }
    if (mood === 'steady') {
      return [
        `花費節奏很穩喔！預算還剩 ${remTxt}，繼續保持 🪙`,
        `接下來每天控制在 ${safeTxt} 內就能安全達標 ✨`,
        `這個月已記 ${ctx.txCount} 筆，本蛙給你點個讚 👍`
      ];
    }
    if (mood === 'sweat') {
      return [
        `本蛙冒冷汗了…預算已用 ${ctx.pct}%，手下留情呀 💧`,
        `只剩 ${remTxt}（每日 ${safeTxt}），忍住別亂下單！`,
        `緊抱圓肚皮警戒中…點下面進度條可調整預算 💧`
      ];
    }
    return [
      `嗚嗚本蛙錢包扁掉了！本月已超支 ${overTxt} 💸`,
      `沒關係～摸摸肚子重新出發，記清楚就贏一半了 🐸`,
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
      svgWrap.innerHTML = buildMilkFrogCharacterHtml(mood, true);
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
        <div class="mf-empty-stage" onclick="openQuickAdd()">${buildMilkFrogCharacterHtml('fresh', false)}</div>
        <div style="font-size:15px;font-weight:800;color:var(--text);margin-top:6px;">這段期間還沒記帳喔</div>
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
    getEmptyHtml: getMilkFrogEmptyHtml
  };
  global.pokeMilkFrog = pokeMilkFrog;
  global.toggleHeroPrimaryMetric = toggleHeroPrimaryMetric;
  global.toggleLedgerSearchDrawer = toggleLedgerSearchDrawer;
  global.toggleHomeQuickExtras = toggleHomeQuickExtras;
  global.toggleLedgerCalQuickBtn = toggleLedgerCalQuickBtn;
  global.applySimpleModeUI = applySimpleModeUI;
  global.toggleSimpleMode = toggleSimpleMode;
})(window);
