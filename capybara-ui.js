// ==================== 橘豚記帳 JuTun v2.5 · 原創頂橘水豚互動 × 公測體驗引擎 ====================
(function (global) {
  const STORE_DEMO_MODE = 'smartexpense_v25_demo_mode';
  const STORE_IAB_DISMISSED = 'smartexpense_v25_iab_dismissed';

  let _currentMood = 'fresh';
  let _lastCny = false;
  let _lastCtx = { expSum: 0, incSum: 0, budget: 15000, remain: 15000, safePerDay: 500, remDays: 30, pct: 0, txCount: 0, homeCashBank: 0 };
  let _pokeIdx = 0;

  const MOOD_META_NORMAL = {
    fresh:  { badge: '🍊 滿血開局', anim: 'mf-anim-bob' },
    chill:  { badge: '🍵 佛系泡茶', anim: 'mf-anim-chill' },
    steady: { badge: '🪙 穩穩存錢', anim: 'mf-anim-bob' },
    sweat:  { badge: '💧 橘子晃了', anim: 'mf-anim-shiver' },
    broke:  { badge: '💸 荷包扁了', anim: 'mf-anim-slump' }
  };

  const MOOD_META_CNY = {
    fresh:  { badge: '🧧 大吉大利', anim: 'mf-anim-bob' },
    chill:  { badge: '🏮 橘祥如意', anim: 'mf-anim-chill' },
    steady: { badge: '🪙 招財進寶', anim: 'mf-anim-bob' },
    sweat:  { badge: '💧 紅包告急', anim: 'mf-anim-shiver' },
    broke:  { badge: '💸 過年破費', anim: 'mf-anim-slump' }
  };

  function isCnyActive() {
    return typeof settings !== 'undefined' ? (settings.cnyMode === true) : false;
  }

  function buildCnyCollarSvg() {
    return `
      <g class="mf-cny-collar">
        <path d="M30 56 Q48 65 66 56" fill="none" stroke="#B82420" stroke-width="4.6" stroke-linecap="round" />
        <path d="M31.5 55.6 Q48 64 64.5 55.6" fill="none" stroke="#DF4134" stroke-width="2.2" stroke-linecap="round" />
        <path d="M33 56.6 Q48 64.5 63 56.6" fill="none" stroke="#F7C948" stroke-width="0.9" stroke-linecap="round" opacity="0.9" />
        <circle cx="48" cy="63.5" r="4.2" fill="#F6C344" stroke="#A66D12" stroke-width="0.9" />
        <rect x="46.7" y="62.2" width="2.6" height="2.6" rx="0.4" fill="#C42B24" />
      </g>`;
  }

  function buildMoodOverlaySvg(mood, cny) {
    const collar = cny ? buildCnyCollarSvg() : '';

    if (mood === 'fresh') {
      if (cny) {
        return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
          ${collar}
          <path class="mf-twinkle" d="M16 20 L18 15 L20 20 L25 22 L20 24 L18 29 L16 24 L11 22 Z" fill="#F2B830" />
          <path class="mf-twinkle mf-twinkle-2" d="M77 17 L78.5 13 L80 17 L84 18.5 L80 20 L78.5 24 L77 20 L73 18.5 Z" fill="#E65A48" />
          <g class="mf-prop-float">
            <rect x="70" y="50" width="16" height="21" rx="3.2" fill="#D6332B" stroke="#9B1D17" stroke-width="1.3" transform="rotate(7 78 60)" />
            <path d="M70 56 Q78 61.5 86 56" fill="none" stroke="#F7C948" stroke-width="1.3" transform="rotate(7 78 60)" />
            <circle cx="78" cy="59.5" r="3.2" fill="#F7C948" />
            <text x="78" y="61.8" text-anchor="middle" fill="#A61F18" font-size="5.2" font-weight="900">吉</text>
          </g>
        </svg>`;
      }
      return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
        <path class="mf-twinkle" d="M16 20 L18 15 L20 20 L25 22 L20 24 L18 29 L16 24 L11 22 Z" fill="#E89A34" />
        <path class="mf-twinkle mf-twinkle-2" d="M79 18 L80.5 14 L82 18 L86 19.5 L82 21 L80.5 25 L79 21 L75 19.5 Z" fill="#D97824" />
        <g class="mf-prop-float">
          <rect x="71" y="50" width="15.5" height="19.5" rx="3.5" fill="#FFFDF7" stroke="#A66B2B" stroke-width="1.5" transform="rotate(7 78 60)" />
          <line x1="74.5" y1="56" x2="82.5" y2="57" stroke="#D97824" stroke-width="1.5" stroke-linecap="round" />
          <line x1="74" y1="61" x2="82" y2="62" stroke="#D97824" stroke-width="1.5" stroke-linecap="round" />
        </g>
      </svg>`;
    }

    if (mood === 'chill') {
      if (cny) {
        return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
          ${collar}
          <g class="mf-prop-float">
            <line x1="16" y1="6" x2="16" y2="12" stroke="#B67B14" stroke-width="1.2" />
            <rect x="12" y="11" width="8" height="2.2" rx="1" fill="#F5C342" />
            <ellipse cx="16" cy="20" rx="7.2" ry="7.6" fill="#D9362E" stroke="#9B1D17" stroke-width="1.1" />
            <ellipse cx="16" cy="20" rx="3.4" ry="7.2" fill="none" stroke="#F5C342" stroke-width="0.7" opacity="0.75" />
            <rect x="12.5" y="27" width="7" height="2" rx="1" fill="#F5C342" />
            <line x1="16" y1="29" x2="16" y2="34.5" stroke="#E0463C" stroke-width="1.4" stroke-linecap="round" />
          </g>
          <g class="mf-prop-float">
            <rect x="66" y="56" width="17.5" height="13.5" rx="4.5" fill="#FFFDF7" stroke="#A64632" stroke-width="1.4" />
            <path d="M83.5 59.5 Q87.8 59.5 87.8 63 Q87.8 66.5 83.5 66.5" fill="none" stroke="#A64632" stroke-width="1.4" stroke-linecap="round" />
            <ellipse cx="74.7" cy="58" rx="6.2" ry="1.7" fill="#77A668" />
            <path class="mf-steam" d="M71.5 51.5 Q70 47.5 72.5 44" fill="none" stroke="#B87A56" stroke-width="1.4" stroke-linecap="round" opacity="0.8" />
            <path class="mf-steam mf-steam-2" d="M77.5 50.5 Q79 46.5 76.5 43" fill="none" stroke="#B87A56" stroke-width="1.4" stroke-linecap="round" opacity="0.75" />
          </g>
          <circle class="mf-twinkle" cx="80" cy="22" r="2.2" fill="#F2B830" />
        </svg>`;
      }
      return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
        <g class="mf-prop-float">
          <rect x="66" y="56" width="17.5" height="13.5" rx="4.5" fill="#FFFDF7" stroke="#8C6239" stroke-width="1.4" />
          <path d="M83.5 59.5 Q87.8 59.5 87.8 63 Q87.8 66.5 83.5 66.5" fill="none" stroke="#8C6239" stroke-width="1.4" stroke-linecap="round" />
          <ellipse cx="74.7" cy="58" rx="6.2" ry="1.7" fill="#7BA86C" />
          <path class="mf-steam" d="M71.5 51.5 Q70 47.5 72.5 44" fill="none" stroke="#9A7E62" stroke-width="1.4" stroke-linecap="round" opacity="0.8" />
          <path class="mf-steam mf-steam-2" d="M77.5 50.5 Q79 46.5 76.5 43" fill="none" stroke="#9A7E62" stroke-width="1.4" stroke-linecap="round" opacity="0.75" />
        </g>
        <circle class="mf-twinkle" cx="16" cy="24" r="2.5" fill="#E89A34" />
        <circle class="mf-twinkle mf-twinkle-2" cx="23" cy="15" r="1.8" fill="#7BA86C" />
      </svg>`;
    }

    if (mood === 'steady') {
      if (cny) {
        return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
          ${collar}
          <g class="mf-prop-float">
            <ellipse cx="77" cy="46" rx="6.5" ry="4.6" fill="#FFE07D" stroke="#B67B14" stroke-width="1.3" />
            <path d="M65 46 Q77 52 89 46 L86 54 Q77 58 68 54 Z" fill="#F5BE38" stroke="#B67B14" stroke-width="1.3" stroke-linejoin="round" />
          </g>
          <path class="mf-twinkle" d="M16 22 L18 17 L20 22 L25 24 L20 26 L18 31 L16 26 L11 24 Z" fill="#F2B830" />
        </svg>`;
      }
      return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
        <g class="mf-prop-float">
          <circle cx="78" cy="44" r="9.2" fill="#F5BC42" stroke="#AD6F18" stroke-width="1.7" />
          <circle cx="78" cy="44" r="6.6" fill="none" stroke="#FFE49C" stroke-width="1.1" />
          <text x="78" y="48" text-anchor="middle" fill="#7A4908" font-size="10.2" font-weight="900">$</text>
        </g>
        <path class="mf-twinkle" d="M16 22 L18 17 L20 22 L25 24 L20 26 L18 31 L16 26 L11 24 Z" fill="#E89A34" />
      </svg>`;
    }

    if (mood === 'sweat') {
      return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
        ${collar}
        <g class="mf-sweat-drop">
          <path d="M72 22 C72 22 77.5 30 77.5 34 A5.5 5.5 0 0 1 66.5 34 C66.5 30 72 22 72 22 Z" fill="#63B3ED" stroke="#2B6CB0" stroke-width="1.3" />
          <circle cx="70" cy="33" r="1.4" fill="#FFFFFF" opacity="0.9" />
        </g>
        <g class="mf-sweat-drop mf-sweat-2">
          <path d="M83 37 C83 37 86.5 42 86.5 44.5 A3.5 3.5 0 0 1 79.5 44.5 C79.5 42 83 37 83 37 Z" fill="#7CC4FA" stroke="#3182CE" stroke-width="1.1" />
        </g>
        <path d="M16 20 L21 24 M13 29 L20 30.5" stroke="#D95338" stroke-width="2" stroke-linecap="round" />
      </svg>`;
    }

    return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
      ${collar}
      <line x1="65" y1="16" x2="65" y2="24" stroke="#5A4A3A" stroke-width="1.5" stroke-linecap="round" opacity="0.7" />
      <line x1="69.5" y1="15" x2="69.5" y2="25" stroke="#5A4A3A" stroke-width="1.5" stroke-linecap="round" opacity="0.7" />
      <line x1="74" y1="17" x2="74" y2="24" stroke="#5A4A3A" stroke-width="1.5" stroke-linecap="round" opacity="0.7" />
      <g class="mf-fly-away">
        <rect x="68" y="28" width="16.5" height="10" rx="2.2" fill="${cny ? '#D6332B' : '#9ED19B'}" stroke="${cny ? '#9B1D17' : '#4D7D4A'}" stroke-width="1.2" transform="rotate(-14 76 33)" />
        <circle cx="76" cy="33" r="2.2" fill="${cny ? '#F7C948' : '#5A8F57'}" />
      </g>
      <g class="mf-fly-away mf-fly-2">
        <rect x="10" y="18" width="14.5" height="8.5" rx="2" fill="#A9D9A6" stroke="#4D7D4A" stroke-width="1.1" transform="rotate(16 17 22)" />
      </g>
    </svg>`;
  }

  function buildCapybaraCharacterHtml(mood, showBadge = true) {
    const cny = isCnyActive();
    const meta = (cny ? MOOD_META_CNY : MOOD_META_NORMAL)[mood] || MOOD_META_NORMAL.fresh;
    return `
      <div class="mf-char-wrap mf-mood-${mood}">
        <div class="mf-ground-shadow"></div>
        <div class="mf-char-body ${meta.anim}">
          <img src="./assets/capybara.png?v=2.6.3" alt="橘豚" class="mf-char-img" draggable="false" />
          ${buildMoodOverlaySvg(mood, cny)}
        </div>
        ${showBadge ? `<span class="mf-mood-pill">${meta.badge}</span>` : ''}
      </div>`;
  }

  function buildCapybaraLines(mood, ctx) {
    const cny = isCnyActive();
    const hr = new Date().getHours();
    const timeHi = hr < 11 ? '早安！' : (hr < 14 ? '午安！' : (hr < 18 ? '下午好！' : '晚安！'));
    const safeTxt = typeof fmtMoney === 'function' ? fmtMoney(ctx.safePerDay) : `$${ctx.safePerDay}`;
    const remTxt = typeof fmtMoney === 'function' ? fmtMoney(Math.max(0, ctx.remain)) : `$${Math.max(0, ctx.remain)}`;
    const overTxt = typeof fmtMoney === 'function' ? fmtMoney(Math.abs(ctx.remain)) : `$${Math.abs(ctx.remain)}`;
    const streakInfo = (window.AppInsights && AppInsights.calcLoggingStreak) ? AppInsights.calcLoggingStreak() : { current: 0 };
    const streakBonus = streakInfo.current >= 2 ? `🔥 已連續記帳 ${streakInfo.current} 天，橘豚頭頂的橘子都發光了！` : '';
    let spBonus = '';
    if (window.AppInsights && AppInsights.calcSamePeriodCompare && typeof getCycleDateRange === 'function') {
      const sp = AppInsights.calcSamePeriodCompare(getCycleDateRange(viewYear, viewMonth));
      if (sp && sp.prevSpend > 0) {
        spBonus = sp.diff <= 0
          ? `前 ${sp.elapsedDays} 天比上期同期省下 ${fmtMoney(Math.abs(sp.diff))}，節奏超穩 🌿`
          : `前 ${sp.elapsedDays} 天比上期同期多花 ${fmtMoney(Math.abs(sp.diff))}，稍微留意一下喔 ⚡`;
      }
    }

    if (cny) {
      if (mood === 'fresh') {
        return [
          `大吉大利！開春還沒破費，橘豚頂橘幫你守紅包 🧧`,
          `新年快樂！點下方「＋ 記一筆」，開春第一帳 3 秒搞定 🍊`,
          `紅包預算滿血 ${remTxt}，今年一定橘祥如意越存越多 🏮`
        ];
      }
      if (mood === 'chill') {
        return [
          `大吉大利！預算超充裕，接下來每天可花 ${safeTxt} 🧧`,
          `過年才花到預算的 ${ctx.pct}%，這麼會管錢橘豚先拜個年 🏮`,
          `戳我肚子會招財喔～頭上這顆橘子保佑你今年財運滾滾 🍊`,
          `${timeHi}本週期還剩 ${ctx.remDays} 天，佛系吃好喝好不緊張 🍵`,
          ...(spBonus ? [spBonus] : []),
          ...(streakBonus ? [streakBonus] : [])
        ];
      }
      if (mood === 'steady') {
        return [
          `花費節奏穩穩招財！接下來每天控制在 ${safeTxt} 內就過關 🪙`,
          `本週期還剩 ${remTxt}（${ctx.remDays} 天），過年採買剛剛好 🏮`,
          `已經記了 ${ctx.txCount} 筆，養成好習慣今年財運旺旺來 🍊`
        ];
      }
      if (mood === 'sweat') {
        return [
          `紅包告急、頭頂橘子快晃掉了…已用 ${ctx.pct}%，每天剩 ${safeTxt} 💧`,
          `過年聚餐手下留情呀！本週期只剩 ${remTxt} 撐 ${ctx.remDays} 天 🧧`,
          `橘豚抱緊圓肚警戒中…點下方預算條可調整上限 💧`
        ];
      }
      return [
        `嗚嗚紅包袋扁掉了！本週期已超支 ${overTxt} 💸`,
        `沒關係～過年開心最重要，記清楚開銷下期再賺回來 🧧`,
        `點下面進度條看看花去哪，橘豚陪你慢慢存回來 🍊`
      ];
    }

    if (mood === 'fresh') {
      return [
        `${timeHi}橘豚頂著小橘子等你記本期第一筆帳 🍊`,
        `點最下方中間的「＋ 記一筆」，3 秒就記好！`,
        `本期預算還有 ${remTxt}，開局滿血超安心 ✨`
      ];
    }
    if (mood === 'chill') {
      return [
        `預算超充裕，橘豚佛系喝茶中～每日可花 ${safeTxt} 🍵`,
        `才花到預算的 ${ctx.pct}%，這麼會存錢橘豚超佩服你 🍊`,
        `戳我肚子幹嘛～裡面裝的都是你慢慢累積的存款啦 ✨`,
        `${timeHi}本週期還剩 ${ctx.remDays} 天，穩穩花完全不緊張 ☀️`,
        ...(spBonus ? [spBonus] : []),
        ...(streakBonus ? [streakBonus] : [])
      ];
    }
    if (mood === 'steady') {
      return [
        `花費節奏很穩喔！接下來每天控制在 ${safeTxt} 內就能達標 🪙`,
        `預算還剩 ${remTxt}（剩 ${ctx.remDays} 天），繼續保持 🍊`,
        `本期已記 ${ctx.txCount} 筆，橘豚給你點個讚 👍`
      ];
    }
    if (mood === 'sweat') {
      return [
        `橘子快晃掉啦…預算已用 ${ctx.pct}%，每天剩 ${safeTxt} 💧`,
        `只剩 ${remTxt} 撐 ${ctx.remDays} 天，下單前先深呼吸一下！`,
        `抱緊圓肚皮警戒中…點下面進度條可調整預算 💧`
      ];
    }
    return [
      `嗚嗚荷包扁掉了！本期已超支 ${overTxt} 💸`,
      `沒關係～摸摸肚子重新出發，記清楚就贏一半了 🍊`,
      `點一下進度條可以檢視分類預算，下期一起雪恥！`
    ];
  }

  function updateCapybaraMood(expSum, incSum, budget, remain, safePerDay, txCount, homeCashBank, remDays = 30) {
    const pct = budget > 0 ? Math.round((expSum / budget) * 100) : 0;
    const cny = isCnyActive();
    let mood = 'chill';
    if (expSum <= 0 && txCount === 0) mood = 'fresh';
    else if (pct >= 100) mood = 'broke';
    else if (pct >= 80) mood = 'sweat';
    else if (pct >= 50) mood = 'steady';
    else mood = 'chill';

    const visualChanged = (mood !== _currentMood) || (cny !== _lastCny);
    _currentMood = mood;
    _lastCny = cny;
    _lastCtx = { expSum, incSum, budget, remain, safePerDay, remDays, pct, txCount, homeCashBank };

    const heroCard = document.getElementById('homeHeroCard');
    if (heroCard) heroCard.setAttribute('data-mood', mood);

    const svgWrap = document.getElementById('milkFrogStage');
    if (svgWrap && (visualChanged || !svgWrap.innerHTML.trim())) {
      svgWrap.innerHTML = buildCapybaraCharacterHtml(mood, true);
    }

    const tagEl = document.getElementById('milkFrogSpeechTag');
    if (tagEl) tagEl.textContent = cny ? '🧧 橘豚賀歲' : '🍊 橘豚說';

    const lines = buildCapybaraLines(mood, _lastCtx);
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
      if (subBtn) subBtn.textContent = `本期已花 ${fmtMoney(_lastCtx.expSum)} ⇄`;
    } else {
      if (lblEl) lblEl.textContent = '本期已花費';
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
    const lines = buildCapybaraLines(_currentMood, _lastCtx);
    const bubble = document.getElementById('milkFrogSpeech');
    if (bubble) bubble.textContent = lines[_pokeIdx % lines.length];
  }

  function getCapybaraEmptyHtml() {
    const cny = isCnyActive();
    return `
      <div class="card empty-state mf-empty-card">
        <div class="mf-empty-stage" onclick="openQuickAdd()">${buildCapybaraCharacterHtml('fresh', false)}</div>
        <div style="font-size:15px;font-weight:800;color:var(--text);margin-top:6px;">${cny ? '🧧 這段期間還沒開張記帳喔' : '這段期間還沒記帳喔'}</div>
        <div style="font-size:12.5px;color:var(--text-sec);margin-top:4px;line-height:1.5;">點下方中間「<strong>＋ 記一筆</strong>」，橘豚幫你 3 秒記好！</div>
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

  function getCurrentUiMode() {
    if (settings.uiMode === 'simple' || settings.uiMode === 'pro') return settings.uiMode;
    return settings.simpleMode ? 'simple' : 'pro';
  }

  function applySimpleModeUI() {
    const mode = getCurrentUiMode();
    const isSimple = mode === 'simple';
    settings.uiMode = mode;
    settings.simpleMode = isSimple;
    document.body.classList.toggle('ui-simple-mode', isSimple);

    const sw = document.getElementById('moreSimpleModeSwitch');
    if (sw) sw.classList.toggle('on', isSimple);
    const bdg = document.getElementById('moreModeBadge');
    if (bdg) {
      bdg.textContent = isSimple ? '🍊 簡單模式' : '🚀 專業模式';
      bdg.className = `badge ${isSimple ? 'green' : 'blue'}`;
    }
    const rowVal = document.getElementById('moreRowModeVal');
    if (rowVal) rowVal.textContent = isSimple ? '簡單' : '專業';

    ['modeBtnSimple', 'wizModeSimple'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('active', isSimple);
    });
    ['modeBtnPro', 'wizModePro'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('active', !isSimple);
    });

    if (isSimple) {
      const etfPane = document.getElementById('acc-sub-etf');
      if (etfPane && etfPane.style.display !== 'none' && typeof switchAccSub === 'function') {
        switchAccSub('bank');
      }
      const nwPane = document.getElementById('rep-networth');
      const budPane = document.getElementById('rep-budgets');
      if (((nwPane && nwPane.style.display !== 'none') || (budPane && budPane.style.display !== 'none')) && typeof switchReportSub === 'function') {
        switchReportSub('analytics');
      }
    }
  }

  function setUiMode(mode, silent = false) {
    const next = (mode === 'simple') ? 'simple' : 'pro';
    settings.uiMode = next;
    settings.simpleMode = (next === 'simple');
    applySimpleModeUI();
    saveAllData(true);
    renderAll();
    if (!silent) {
      showToast(next === 'simple'
        ? '🍊 已切換為「簡單模式」：只留記帳、預算與收支圖，資料 100% 保留！'
        : '🚀 已切換為「專業模式」：解鎖台灣卡庫推薦、台股 ETF、淨資產與對帳工具！');
    }
  }

  function pickWizardUiMode(mode) {
    const next = (mode === 'simple') ? 'simple' : 'pro';
    settings.uiMode = next;
    settings.simpleMode = (next === 'simple');
    applySimpleModeUI();
    saveLocalOnly();
  }

  function toggleSimpleMode() {
    setUiMode(getCurrentUiMode() === 'simple' ? 'pro' : 'simple');
  }

  function applyCnyModeUI() {
    const isCny = isCnyActive();
    document.documentElement.setAttribute('data-festive', isCny ? 'cny' : 'normal');
    const sw = document.getElementById('moreCnyModeSwitch');
    if (sw) sw.classList.toggle('on', isCny);

    const avSrc = isCny ? './assets/capybara-cny-avatar.png?v=2.6.3' : './assets/capybara-avatar.png?v=2.6.3';
    ['topbarMascotImg', 'moreProfileMascot', 'moreSimpleFrogIcon', 'wizHeroAvatar'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.getAttribute('src') !== avSrc) el.setAttribute('src', avSrc);
    });

    const meta = document.getElementById('metaThemeColor');
    if (meta) {
      const isDark = settings.theme === 'dark';
      meta.setAttribute('content', isDark ? (isCny ? '#1C1514' : '#1A1715') : (isCny ? '#FDF7EE' : '#FAF6F0'));
    }

    const sub = document.getElementById('headerSub');
    if (sub && document.getElementById('tab-ledger')?.classList.contains('active')) {
      sub.textContent = isCny ? '🧧 大吉大利 · 橘豚陪你存錢' : '穩穩記帳 · 慢慢變有錢';
    }
  }

  function toggleCnyMode() {
    settings.cnyMode = !isCnyActive();
    applyCnyModeUI();
    saveAllData(true);
    renderAll();
    showToast(settings.cnyMode ? '🧧 已換上「新春大吉紅金主題」！大吉大利' : '🍊 已切回「日常燕麥蜜橘主題」');
  }

  function detectInAppBrowser() {
    const ua = navigator.userAgent || '';
    const isStandalone = window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    if (isStandalone) return '';
    if (/Instagram/i.test(ua)) return 'Instagram';
    if (/FBAN|FBAV/i.test(ua)) return 'Facebook';
    if (/\bLine\//i.test(ua)) return 'LINE';
    if (/Threads/i.test(ua)) return 'Threads';
    if (/MicroMessenger/i.test(ua)) return 'WeChat';
    return '';
  }

  function initInAppBrowserGuide() {
    const banner = document.getElementById('inAppBrowserBanner');
    if (!banner) return;
    const appName = detectInAppBrowser();
    if (!appName || sessionStorage.getItem(STORE_IAB_DISMISSED) === '1') {
      banner.style.display = 'none';
      return;
    }
    const titleEl = document.getElementById('iabBannerTitle');
    if (titleEl) {
      titleEl.textContent = `⚠️ 偵測到 ${appName} 內建瀏覽器`;
    }
    banner.style.display = 'flex';
  }

  function dismissInAppBrowserBanner() {
    const banner = document.getElementById('inAppBrowserBanner');
    if (banner) banner.style.display = 'none';
    try { sessionStorage.setItem(STORE_IAB_DISMISSED, '1'); } catch {}
  }

  function openInstallGuideModal() {
    const m = document.getElementById('installGuideModal');
    if (m) m.classList.add('open');
  }

  function closeInstallGuideModal() {
    const m = document.getElementById('installGuideModal');
    if (m) m.classList.remove('open');
  }

  function copyCurrentAppUrl() {
    const url = location.origin + location.pathname;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url)
        .then(() => showToast('📋 已複製網址！請貼到 Safari / Chrome 開啟'))
        .catch(() => showToast('請點右上角 ⋯ 選擇「在瀏覽器開啟」'));
    } else {
      showToast('請點右上角 ⋯ 選擇「在瀏覽器開啟」');
    }
  }

  function syncDemoBannerUI() {
    const bar = document.getElementById('demoModeBanner');
    if (!bar) return;
    const isDemo = localStorage.getItem(STORE_DEMO_MODE) === '1';
    bar.style.display = isDemo ? 'flex' : 'none';
  }

  function startDemoPreviewMode() {
    if (transactions.length > 0 && localStorage.getItem(STORE_DEMO_MODE) !== '1') {
      if (!confirm('目前本機已有記帳資料，載入示範帳目會覆蓋本機未同步資料，確定繼續嗎？')) return;
    }

    const baseAccs = buildUniversalDefaultAccounts();
    baseAccs[0].initialBalance = 42800;
    baseAccs[2].initialBalance = 3200;
    baseAccs[3].initialBalance = 1280;
    accounts = baseAccs;
    settings.monthlyBudget = 16000;
    settings.cycleStartDay = 1;
    settings.lastAccountId = 'acc_bank1';

    const now = new Date();
    const dStr = (offsetDays) => todayStr(offsetDays);
    const prevMonthDt = new Date(now.getFullYear(), now.getMonth() - 1, 12);
    const prevDate = (day) => formatDateYMD(new Date(prevMonthDt.getFullYear(), prevMonthDt.getMonth(), Math.min(28, day)));

    const nowMs = Date.now();
    transactions = [
      { id: 'demo_1', type: 'expense', amount: 115, category: '飲食', subcat: '午餐', title: '雞腿便當加蛋', accountId: 'acc_cash', date: dStr(0), status: 'confirmed', tags: [], note: '示範消費', photo: '', updatedAt: nowMs },
      { id: 'demo_2', type: 'expense', amount: 65, category: '飲食', subcat: '手搖飲料', title: '珍珠鮮奶茶微糖', accountId: 'acc_ewallet', date: dStr(0), status: 'confirmed', tags: [], note: '示範消費', photo: '', updatedAt: nowMs - 100 },
      { id: 'demo_3', type: 'expense', amount: 145, category: '交通', subcat: '加油', title: '中油自助加油', accountId: 'acc_credit', date: dStr(-1), status: 'confirmed', tags: [], note: '3% 回饋', photo: '', updatedAt: nowMs - 200 },
      { id: 'demo_4', type: 'expense', amount: 390, category: '飲食', subcat: '聚餐', title: '小火鍋晚餐', accountId: 'acc_credit', date: dStr(-2), status: 'confirmed', tags: ['#聚餐'], note: '', photo: '', updatedAt: nowMs - 300 },
      { id: 'demo_5', type: 'expense', amount: 890, category: '購物', subcat: '生活百貨', title: '日用品補貨', accountId: 'acc_credit', date: dStr(-3), status: 'confirmed', tags: [], note: '', photo: '', updatedAt: nowMs - 400 },
      { id: 'demo_6', type: 'expense', amount: 199, category: '娛樂', subcat: '串流影音', title: '音樂串流月費', accountId: 'acc_credit', date: dStr(-4), status: 'confirmed', tags: ['#固定'], note: '', photo: '', updatedAt: nowMs - 500 },
      { id: 'demo_7', type: 'income',  amount: 36000, category: '薪資', subcat: '正職/打工', title: '本月薪資入帳', accountId: 'acc_bank1', date: dStr(-5), status: 'confirmed', tags: [], note: '示範收入', photo: '', updatedAt: nowMs - 600 },
      { id: 'demo_8', type: 'expense', amount: 1280, category: '購物', subcat: '服飾配件', title: '冬季保暖外套', accountId: 'acc_credit', date: dStr(-6), status: 'confirmed', tags: [], note: '', photo: '', updatedAt: nowMs - 700 },
      { id: 'demo_p1', type: 'income',  amount: 35000, category: '薪資', subcat: '正職/打工', title: '上月薪資入帳', accountId: 'acc_bank1', date: prevDate(5), status: 'confirmed', tags: [], note: '', photo: '', updatedAt: nowMs - 800 },
      { id: 'demo_p2', type: 'expense', amount: 1850, category: '飲食', subcat: '聚餐', title: '週末朋友聚餐', accountId: 'acc_credit', date: prevDate(8), status: 'confirmed', tags: ['#聚餐'], note: '', photo: '', updatedAt: nowMs - 900 },
      { id: 'demo_p3', type: 'expense', amount: 2400, category: '購物', subcat: '3C配件', title: '藍牙耳機保護組', accountId: 'acc_credit', date: prevDate(14), status: 'confirmed', tags: [], note: '', photo: '', updatedAt: nowMs - 1000 },
      { id: 'demo_p4', type: 'expense', amount: 680, category: '交通', subcat: '通勤', title: '交通月票儲值', accountId: 'acc_ewallet', date: prevDate(3), status: 'confirmed', tags: [], note: '', photo: '', updatedAt: nowMs - 1100 }
    ];

    recurringRules = [
      { id: 'demo_rec_1', title: '音樂串流訂閱', type: 'expense', amount: 199, category: '娛樂', subcat: '串流影音', accountId: 'acc_credit', freq: 'monthly', dayOfMonth: 10, billMode: 'fixed' },
      { id: 'demo_rec_2', title: '手機電信月租費', type: 'expense', amount: 499, category: '帳單', subcat: '電信網路', accountId: 'acc_bank1', freq: 'monthly', dayOfMonth: 15, billMode: 'fixed' }
    ];

    netWorthSnapshots = [];
    const baseNW = [48000, 56500, 64200, 71800];
    for (let i = 4; i >= 1; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const nw = baseNW[4 - i];
      netWorthSnapshots.push({ ym, cashBank: nw, etf: 0, debt: 0, netWorth: nw, source: 'manual', updatedAt: nowMs - i * 1000 });
    }

    localStorage.setItem(STORE_ONBOARD, '1');
    localStorage.setItem(STORE_DEMO_MODE, '1');
    saveLocalOnly();
    document.getElementById('onboardingWizardModal')?.classList.remove('open');
    syncDemoBannerUI();
    switchTab('ledger');
    renderAll();
    showToast('🍊 已載入示範帳目！歡迎到處逛逛，想正式記帳點上方提示條即可清空');
  }

  function exitDemoPreviewMode() {
    if (!confirm('清空所有示範帳目並開始記錄自己的真實帳本嗎？')) return;
    localStorage.removeItem(STORE_DEMO_MODE);
    accounts = buildUniversalDefaultAccounts();
    transactions = [];
    recurringRules = [];
    netWorthSnapshots = [];
    etfHoldings = [];
    debts = [];
    savingGoals = [];
    loans = [];
    saveLocalOnly();
    syncDemoBannerUI();
    renderAll();
    showToast('✨ 已清空示範資料，現在開始記下你的第一筆帳吧！');
    if (typeof openOnboardingWizard === 'function') openOnboardingWizard(true);
  }

  function openFeedbackChannel() {
    const customUrl = (window.JUTUN_FEEDBACK_URL || '').trim();
    if (customUrl) {
      window.open(customUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const ver = (document.getElementById('appVersionBadge')?.textContent || 'v2.5').trim();
    const isStandalone = window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    const tpl = [
      `🍊 橘豚記帳意見回饋 (${ver})`,
      `裝置環境：${isStandalone ? '主畫面 App 模式' : '網頁瀏覽器'}`,
      `想建議的功能或遇到的問題：`,
      ``
    ].join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(tpl)
        .then(() => showToast('📋 已複製回饋範本！可直接貼到 Discord 或 IG 私訊給開發者'))
        .catch(() => showToast('歡迎直接透過 Discord 或 IG 私訊回饋給開發者！'));
    } else {
      showToast('歡迎直接透過 Discord 或 IG 私訊回饋給開發者！');
    }
  }

  async function deleteCloudAccountPermanently() {
    if (!fbAuth || !fbAuth.currentUser || !fbDb) {
      showToast('目前為本機模式，若要清空資料請使用「備份還原 ➔ 清空本機明細」');
      return;
    }
    const user = fbAuth.currentUser;
    const emailLabel = user.email || user.uid;
    const ok1 = confirm(`⚠️ 確定要永久刪除雲端帳號（${emailLabel}）與所有雲端記帳資料嗎？\n\n此動作無法復原！建議先至「備份還原」匯出 JSON 備份。`);
    if (!ok1) return;
    const checkWord = prompt('為避免誤刪，請輸入「刪除帳號」四個字以確認永久刪除：');
    if ((checkWord || '').trim() !== '刪除帳號') {
      showToast('已取消刪除帳號');
      return;
    }

    try {
      showToast('⏳ 正在清理雲端帳本與刪除帳號...');
      const uid = user.uid;
      if (unsubMeta) { unsubMeta(); unsubMeta = null; }
      if (unsubTx) { unsubTx(); unsubTx = null; }
      if (unsubUserProfile) { unsubUserProfile(); unsubUserProfile = null; }

      const userRef = fbDb.collection('users').doc(uid);
      const ledgersSnap = await userRef.collection('ledgers').get();
      for (const lDoc of ledgersSnap.docs) {
        const txSnap = await lDoc.ref.collection('transactions').get();
        let batch = fbDb.batch(), cnt = 0;
        for (const tDoc of txSnap.docs) {
          batch.delete(tDoc.ref);
          cnt++;
          if (cnt >= 400) { await batch.commit(); batch = fbDb.batch(); cnt = 0; }
        }
        if (cnt > 0) await batch.commit();
        await lDoc.ref.delete();
      }
      await userRef.delete();

      await user.delete();

      cloudCfg = null;
      fbAuthUser = null;
      activeSharedDocData = null;
      localStorage.removeItem(STORE_CLOUD);
      if (window.OfflineSyncQueue && OfflineSyncQueue.clear) OfflineSyncQueue.clear();
      setCloudUI('local');
      renderAll();
      showToast('✅ 雲端帳號與所有雲端資料已永久刪除');
    } catch (err) {
      if (err && err.code === 'auth/requires-recent-login') {
        showToast('🔐 基於安全驗證，請先「登出後重新登入」，再執行永久刪除帳號');
      } else {
        showToast('⚠️ 刪除失敗：' + (err?.message || err));
      }
    }
  }

  global.CapybaraUI = {
    updateMood: updateCapybaraMood,
    getEmptyHtml: getCapybaraEmptyHtml,
    isCnyActive: isCnyActive,
    initInAppBrowserGuide,
    syncDemoBannerUI
  };
  global.MilkFrogUI = global.CapybaraUI;
  global.pokeMilkFrog = pokeMilkFrog;
  global.pokeCapybara = pokeMilkFrog;
  global.toggleHeroPrimaryMetric = toggleHeroPrimaryMetric;
  global.toggleLedgerSearchDrawer = toggleLedgerSearchDrawer;
  global.toggleHomeQuickExtras = toggleHomeQuickExtras;
  global.toggleLedgerCalQuickBtn = toggleLedgerCalQuickBtn;
  global.applySimpleModeUI = applySimpleModeUI;
  global.toggleSimpleMode = toggleSimpleMode;
  global.setUiMode = setUiMode;
  global.pickWizardUiMode = pickWizardUiMode;
  global.applyCnyModeUI = applyCnyModeUI;
  global.toggleCnyMode = toggleCnyMode;
  global.dismissInAppBrowserBanner = dismissInAppBrowserBanner;
  global.openInstallGuideModal = openInstallGuideModal;
  global.closeInstallGuideModal = closeInstallGuideModal;
  global.copyCurrentAppUrl = copyCurrentAppUrl;
  global.startDemoPreviewMode = startDemoPreviewMode;
  global.exitDemoPreviewMode = exitDemoPreviewMode;
  global.openFeedbackChannel = openFeedbackChannel;
  global.deleteCloudAccountPermanently = deleteCloudAccountPermanently;
})(window);
