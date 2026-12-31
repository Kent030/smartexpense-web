// ==================== SmartExpense Pro v2.2 · 正宗黃色奶蛙 × 新春賀歲互動引擎 ====================
(function (global) {
  let _currentMood = 'fresh';
  let _lastCny = true;
  let _lastCtx = { expSum: 0, incSum: 0, budget: 15000, remain: 15000, safePerDay: 500, remDays: 30, pct: 0, txCount: 0, homeCashBank: 0 };
  let _pokeIdx = 0;

  const MOOD_META_NORMAL = {
    fresh:  { badge: '✨ 滿血開局', anim: 'mf-anim-bob' },
    chill:  { badge: '🍵 悠哉喝茶', anim: 'mf-anim-chill' },
    steady: { badge: '🪙 節奏超穩', anim: 'mf-anim-bob' },
    sweat:  { badge: '💧 冒冷汗了', anim: 'mf-anim-shiver' },
    broke:  { badge: '💸 錢包扁了', anim: 'mf-anim-slump' }
  };

  const MOOD_META_CNY = {
    fresh:  { badge: '🧧 開春大吉', anim: 'mf-anim-bob' },
    chill:  { badge: '🏮 財源滾滾', anim: 'mf-anim-chill' },
    steady: { badge: '🪙 招財進寶', anim: 'mf-anim-bob' },
    sweat:  { badge: '💧 紅包告急', anim: 'mf-anim-shiver' },
    broke:  { badge: '💸 過年破費', anim: 'mf-anim-slump' }
  };

  function isCnyActive() {
    return typeof settings !== 'undefined' ? (settings.cnyMode !== false) : true;
  }

  // 1:1 對應 .mf-char-body (96x112)，帽緣精準貼齊奶蛙頭頂 (x=45.6, y=5.5)，所有道具皆收在安全範圍內不貼邊
  function buildCnyHatSvg() {
    return `
      <g class="mf-cny-hat">
        <!-- 喜氣紅金瓜皮小帽 -->
        <path d="M35.5 6.8 C36.5 -1.8 54.5 -1.8 55.5 6.8 Z" fill="#CE2D27" stroke="#961915" stroke-width="1.2" />
        <path d="M39 5.8 C40 0.8 48 0.5 50 4.5" fill="none" stroke="#ED6255" stroke-width="1.4" stroke-linecap="round" opacity="0.7" />
        <!-- 金色帽沿 -->
        <rect x="34" y="4.8" width="23" height="3.6" rx="1.8" fill="#F5C342" stroke="#AD7310" stroke-width="0.9" />
        <!-- 帽沿小菱形福徽 -->
        <polygon points="45.5,4.2 47.6,6.6 45.5,9.0 43.4,6.6" fill="#D42F28" stroke="#FFE494" stroke-width="0.7" />
        <!-- 帽頂金圓珠 -->
        <circle cx="45.5" cy="-1.2" r="2.6" fill="#FAD258" stroke="#AD7310" stroke-width="0.9" />
        <circle cx="44.8" cy="-1.9" r="0.8" fill="#FFFBE8" />
      </g>`;
  }

  function buildMoodOverlaySvg(mood, cny) {
    const hat = cny ? buildCnyHatSvg() : '';

    if (mood === 'fresh') {
      if (cny) {
        return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
          ${hat}
          <path class="mf-twinkle" d="M16 18 L18 13 L20 18 L25 20 L20 22 L18 27 L16 22 L11 20 Z" fill="#F2B830" />
          <path class="mf-twinkle mf-twinkle-2" d="M77 15 L78.5 11 L80 15 L84 16.5 L80 18 L78.5 22 L77 18 L73 16.5 Z" fill="#E65A48" />
          <!-- 漂浮新春紅包袋 -->
          <g class="mf-prop-float">
            <rect x="69" y="48" width="17" height="22" rx="3.2" fill="#D6332B" stroke="#9B1D17" stroke-width="1.4" transform="rotate(7 77 59)" />
            <path d="M69 54 Q77 60 86 54" fill="none" stroke="#F7C948" stroke-width="1.4" transform="rotate(7 77 59)" />
            <circle cx="77" cy="58" r="3.4" fill="#F7C948" />
            <text x="77" y="60.4" text-anchor="middle" fill="#A61F18" font-size="5.5" font-weight="900">福</text>
          </g>
        </svg>`;
      }
      return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
        <path class="mf-twinkle" d="M16 18 L18 13 L20 18 L25 20 L20 22 L18 27 L16 22 L11 20 Z" fill="#F2B830" />
        <path class="mf-twinkle mf-twinkle-2" d="M78 16 L79.5 12 L81 16 L85 17.5 L81 19 L79.5 23 L78 19 L74 17.5 Z" fill="#E69E18" />
        <g class="mf-prop-float">
          <rect x="70" y="48" width="16" height="20" rx="3.5" fill="#FFFDF7" stroke="#A67622" stroke-width="1.6" transform="rotate(7 78 58)" />
          <line x1="74" y1="54" x2="82" y2="55" stroke="#D49520" stroke-width="1.6" stroke-linecap="round" />
          <line x1="73.5" y1="59" x2="81.5" y2="60" stroke="#D49520" stroke-width="1.6" stroke-linecap="round" />
        </g>
      </svg>`;
    }

    if (mood === 'chill') {
      if (cny) {
        return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
          ${hat}
          <!-- 左上懸掛迷你紅燈籠 -->
          <g class="mf-prop-float">
            <line x1="17" y1="6" x2="17" y2="12" stroke="#B67B14" stroke-width="1.2" />
            <rect x="13" y="11" width="8" height="2.2" rx="1" fill="#F5C342" />
            <ellipse cx="17" cy="20" rx="7.5" ry="7.8" fill="#D9362E" stroke="#9B1D17" stroke-width="1.1" />
            <ellipse cx="17" cy="20" rx="3.5" ry="7.5" fill="none" stroke="#F5C342" stroke-width="0.7" opacity="0.75" />
            <rect x="13.5" y="27" width="7" height="2" rx="1" fill="#F5C342" />
            <line x1="17" y1="29" x2="17" y2="34.5" stroke="#E0463C" stroke-width="1.4" stroke-linecap="round" />
          </g>
          <!-- 右側熱茶杯（往內縮，不貼邊） -->
          <g class="mf-prop-float">
            <rect x="65" y="54" width="18" height="14" rx="4.5" fill="#FFFDF7" stroke="#A64632" stroke-width="1.5" />
            <path d="M83 57.5 Q87.5 57.5 87.5 61 Q87.5 64.5 83 64.5" fill="none" stroke="#A64632" stroke-width="1.5" stroke-linecap="round" />
            <ellipse cx="74" cy="56" rx="6.5" ry="1.8" fill="#82AF70" />
            <path class="mf-steam" d="M70.5 49.5 Q69 45.5 71.5 42" fill="none" stroke="#B87A56" stroke-width="1.5" stroke-linecap="round" opacity="0.8" />
            <path class="mf-steam mf-steam-2" d="M77 48.5 Q78.5 44.5 76 41" fill="none" stroke="#B87A56" stroke-width="1.5" stroke-linecap="round" opacity="0.75" />
          </g>
          <circle class="mf-twinkle" cx="80" cy="22" r="2.2" fill="#F2B830" />
        </svg>`;
      }
      return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
        <path d="M51 7 Q53 0 61 1 Q59 7 51 7 Z" fill="#77A668" stroke="#4D7342" stroke-width="1" />
        <g class="mf-prop-float">
          <rect x="65" y="54" width="18" height="14" rx="4.5" fill="#FFFDF7" stroke="#8C6B32" stroke-width="1.5" />
          <path d="M83 57.5 Q87.5 57.5 87.5 61 Q87.5 64.5 83 64.5" fill="none" stroke="#8C6B32" stroke-width="1.5" stroke-linecap="round" />
          <ellipse cx="74" cy="56" rx="6.5" ry="1.8" fill="#82AF70" />
          <path class="mf-steam" d="M70.5 49.5 Q69 45.5 71.5 42" fill="none" stroke="#9A855C" stroke-width="1.5" stroke-linecap="round" opacity="0.8" />
          <path class="mf-steam mf-steam-2" d="M77 48.5 Q78.5 44.5 76 41" fill="none" stroke="#9A855C" stroke-width="1.5" stroke-linecap="round" opacity="0.75" />
        </g>
        <circle class="mf-twinkle" cx="16" cy="22" r="2.6" fill="#F2B830" />
        <circle class="mf-twinkle mf-twinkle-2" cx="23" cy="13" r="1.8" fill="#88B577" />
      </svg>`;
    }

    if (mood === 'steady') {
      if (cny) {
        return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
          ${hat}
          <!-- 閃亮招財金元寶 -->
          <g class="mf-prop-float">
            <ellipse cx="76" cy="44" rx="6.5" ry="4.8" fill="#FFE07D" stroke="#B67B14" stroke-width="1.4" />
            <path d="M64 44 Q76 50 88 44 L85 52 Q76 56 67 52 Z" fill="#F5BE38" stroke="#B67B14" stroke-width="1.4" stroke-linejoin="round" />
          </g>
          <path class="mf-twinkle" d="M16 20 L18 15 L20 20 L25 22 L20 24 L18 29 L16 24 L11 22 Z" fill="#F2B830" />
        </svg>`;
      }
      return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
        <g class="mf-prop-float">
          <circle cx="77" cy="42" r="9.5" fill="#F7C948" stroke="#B67B14" stroke-width="1.8" />
          <circle cx="77" cy="42" r="6.8" fill="none" stroke="#FFE694" stroke-width="1.1" />
          <text x="77" y="46" text-anchor="middle" fill="#8A5708" font-size="10.5" font-weight="900">$</text>
        </g>
        <path class="mf-twinkle" d="M16 20 L18 15 L20 20 L25 22 L20 24 L18 29 L16 24 L11 22 Z" fill="#F2B830" />
      </svg>`;
    }

    if (mood === 'sweat') {
      return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
        ${hat}
        <g class="mf-sweat-drop">
          <path d="M67 14 C67 14 73 22.5 73 27 A6 6 0 0 1 61 27 C61 22.5 67 14 67 14 Z" fill="#63B3ED" stroke="#2B6CB0" stroke-width="1.4" />
          <circle cx="65" cy="26" r="1.5" fill="#FFFFFF" opacity="0.9" />
        </g>
        <g class="mf-sweat-drop mf-sweat-2">
          <path d="M79 29 C79 29 83 34.5 83 37 A4 4 0 0 1 75 37 C75 34.5 79 29 79 29 Z" fill="#7CC4FA" stroke="#3182CE" stroke-width="1.2" />
        </g>
        <path d="M16 17 L21 21 M13 26 L20 27.5" stroke="#D95338" stroke-width="2" stroke-linecap="round" />
      </svg>`;
    }

    // broke (>= 100%)
    return `<svg viewBox="0 0 96 112" class="mf-fx-svg" aria-hidden="true">
      ${hat}
      <line x1="57" y1="11" x2="57" y2="19" stroke="#5A4A3A" stroke-width="1.6" stroke-linecap="round" opacity="0.7" />
      <line x1="61.5" y1="10" x2="61.5" y2="20" stroke="#5A4A3A" stroke-width="1.6" stroke-linecap="round" opacity="0.7" />
      <line x1="66" y1="12" x2="66" y2="19" stroke="#5A4A3A" stroke-width="1.6" stroke-linecap="round" opacity="0.7" />
      <ellipse class="mf-sweat-drop" cx="46" cy="22" rx="2.1" ry="3.5" fill="#63B3ED" />
      <g class="mf-fly-away">
        <rect x="66" y="24" width="17" height="10.5" rx="2.2" fill="${cny ? '#D6332B' : '#9ED19B'}" stroke="${cny ? '#9B1D17' : '#4D7D4A'}" stroke-width="1.3" transform="rotate(-14 74 29)" />
        <circle cx="74" cy="29" r="2.3" fill="${cny ? '#F7C948' : '#5A8F57'}" />
      </g>
      <g class="mf-fly-away mf-fly-2">
        <rect x="10" y="16" width="15" height="9" rx="2" fill="#A9D9A6" stroke="#4D7D4A" stroke-width="1.2" transform="rotate(16 17 20)" />
      </g>
    </svg>`;
  }

  function buildMilkFrogCharacterHtml(mood, showBadge = true) {
    const cny = isCnyActive();
    const meta = (cny ? MOOD_META_CNY : MOOD_META_NORMAL)[mood] || MOOD_META_CNY.fresh;
    return `
      <div class="mf-char-wrap mf-mood-${mood}">
        <div class="mf-ground-shadow"></div>
        <div class="mf-char-body ${meta.anim}">
          <img src="./assets/milkfrog.png?v=2.4" alt="奶蛙" class="mf-char-img" draggable="false" />
          ${buildMoodOverlaySvg(mood, cny)}
        </div>
        ${showBadge ? `<span class="mf-mood-pill">${meta.badge}</span>` : ''}
      </div>`;
  }

  function buildMilkFrogLines(mood, ctx) {
    const cny = isCnyActive();
    const hr = new Date().getHours();
    const timeHi = hr < 11 ? '早安！' : (hr < 14 ? '午安！' : (hr < 18 ? '下午好！' : '晚安！'));
    const safeTxt = typeof fmtMoney === 'function' ? fmtMoney(ctx.safePerDay) : `$${ctx.safePerDay}`;
    const remTxt = typeof fmtMoney === 'function' ? fmtMoney(Math.max(0, ctx.remain)) : `$${Math.max(0, ctx.remain)}`;
    const overTxt = typeof fmtMoney === 'function' ? fmtMoney(Math.abs(ctx.remain)) : `$${Math.abs(ctx.remain)}`;
    const streakInfo = (window.AppInsights && AppInsights.calcLoggingStreak) ? AppInsights.calcLoggingStreak() : { current: 0 };
    const streakBonus = streakInfo.current >= 2 ? `🔥 已連續記帳 ${streakInfo.current} 天，奶蛙超佩服你的自律！` : '';
    let spBonus = '';
    if (window.AppInsights && AppInsights.calcSamePeriodCompare && typeof getCycleDateRange === 'function') {
      const sp = AppInsights.calcSamePeriodCompare(getCycleDateRange(viewYear, viewMonth));
      if (sp && sp.prevSpend > 0) {
        spBonus = sp.diff <= 0
          ? `前 ${sp.elapsedDays} 天比上期同期省下 ${fmtMoney(Math.abs(sp.diff))}，節奏超讚 🌿`
          : `前 ${sp.elapsedDays} 天比上期同期多花 ${fmtMoney(Math.abs(sp.diff))}，稍微留意一下喔 ⚡`;
      }
    }

    if (cny) {
      if (mood === 'fresh') {
        return [
          `恭喜發財！開春還沒破費，奶蛙捧肚幫你守紅包 🧧`,
          `新年快樂！點下面「＋ 記一筆」，開春第一帳 3 秒搞定 ✨`,
          `紅包預算滿血 ${remTxt}，今年一定越存越富貴 🏮`
        ];
      }
      if (mood === 'chill') {
        return [
          `恭喜發財！預算超充裕，接下來每天可花 ${safeTxt} 🧧`,
          `過年才花到預算的 ${ctx.pct}%，這麼會管錢本蛙先拜個早年 🏮`,
          `戳我肚子會招財喔～裡面裝滿今年要存的壓歲錢 🪙`,
          `${timeHi}本週期還剩 ${ctx.remDays} 天，慢慢吃好喝好不緊張 🍵`,
          ...(spBonus ? [spBonus] : []),
          ...(streakBonus ? [streakBonus] : [])
        ];
      }
      if (mood === 'steady') {
        return [
          `花費節奏穩穩招財！接下來每天控制在 ${safeTxt} 內就過關 🪙`,
          `本週期還剩 ${remTxt}（${ctx.remDays} 天），過年買年貨剛剛好 🏮`,
          `已經記了 ${ctx.txCount} 筆，養成好習慣今年財運旺旺來 ✨`
        ];
      }
      if (mood === 'sweat') {
        return [
          `紅包告急冒冷汗啦…預算已用 ${ctx.pct}%，每天剩 ${safeTxt} 💧`,
          `過年聚餐手下留情呀！本週期只剩 ${remTxt} 撐 ${ctx.remDays} 天 🧧`,
          `奶蛙抱緊圓肚警戒中…點下方預算條可調整上限 💧`
        ];
      }
      return [
        `嗚嗚紅包袋扁掉了！本週期已超支 ${overTxt} 💸`,
        `沒關係～過年開心最重要，記清楚開銷下期再賺回來 🧧`,
        `點下面進度條看看花去哪，奶蛙陪你一起存回來 🏮`
      ];
    }

    if (mood === 'fresh') {
      return [
        `${timeHi}本蛙捧著肚子等你記本期第一筆帳 ✨`,
        `點最下方中間的「＋ 記一筆」，3 秒就記好！`,
        `本期預算還有 ${remTxt}，開局滿血超安心 🐸`
      ];
    }
    if (mood === 'chill') {
      return [
        `預算超充裕，本蛙捧肚悠哉喝茶中～每日可花 ${safeTxt} 🍵`,
        `才花到預算的 ${ctx.pct}%，這麼會存錢奶蛙好佩服！`,
        `戳我肚子幹嘛～裡面裝的都是這個月的存款啦 🐸`,
        `${timeHi}本週期還剩 ${ctx.remDays} 天，慢慢花完全不緊張 ☀️`,
        ...(spBonus ? [spBonus] : []),
        ...(streakBonus ? [streakBonus] : [])
      ];
    }
    if (mood === 'steady') {
      return [
        `花費節奏很穩喔！接下來每天控制在 ${safeTxt} 內就能達標 🪙`,
        `預算還剩 ${remTxt}（剩 ${ctx.remDays} 天），繼續保持 ✨`,
        `本期已記 ${ctx.txCount} 筆，本蛙給你點個讚 👍`
      ];
    }
    if (mood === 'sweat') {
      return [
        `本蛙冒冷汗了…預算已用 ${ctx.pct}%，每天剩 ${safeTxt} 💧`,
        `只剩 ${remTxt} 撐 ${ctx.remDays} 天，忍住別亂下單！`,
        `緊抱圓肚皮警戒中…點下面進度條可調整預算 💧`
      ];
    }
    return [
      `嗚嗚本蛙錢包扁掉了！本期已超支 ${overTxt} 💸`,
      `沒關係～摸摸肚子重新出發，記清楚就贏一半了 🐸`,
      `點一下進度條可以檢視分類預算，下期一起雪恥！`
    ];
  }

  function updateMilkFrogMood(expSum, incSum, budget, remain, safePerDay, txCount, homeCashBank, remDays = 30) {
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
      svgWrap.innerHTML = buildMilkFrogCharacterHtml(mood, true);
    }

    const tagEl = document.getElementById('milkFrogSpeechTag');
    if (tagEl) tagEl.textContent = cny ? '🧧 奶蛙賀歲' : '奶蛙說';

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
    const lines = buildMilkFrogLines(_currentMood, _lastCtx);
    const bubble = document.getElementById('milkFrogSpeech');
    if (bubble) bubble.textContent = lines[_pokeIdx % lines.length];
  }

  function getMilkFrogEmptyHtml() {
    const cny = isCnyActive();
    return `
      <div class="card empty-state mf-empty-card">
        <div class="mf-empty-stage" onclick="openQuickAdd()">${buildMilkFrogCharacterHtml('fresh', false)}</div>
        <div style="font-size:15px;font-weight:800;color:var(--text);margin-top:6px;">${cny ? '🧧 這段期間還沒開張記帳喔' : '這段期間還沒記帳喔'}</div>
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
    showToast(settings.simpleMode ? '已開啟「奶蛙極簡模式」（介面瘦身）' : '已切換為「完整進階模式」');
  }

  function applyCnyModeUI() {
    const isCny = isCnyActive();
    document.documentElement.setAttribute('data-festive', isCny ? 'cny' : 'normal');
    const sw = document.getElementById('moreCnyModeSwitch');
    if (sw) sw.classList.toggle('on', isCny);

    const avSrc = isCny ? './assets/milkfrog-cny-avatar.png?v=2.4' : './assets/milkfrog-avatar.png?v=2.4';
    ['topbarMascotImg', 'moreProfileMascot', 'moreSimpleFrogIcon'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.getAttribute('src') !== avSrc) el.setAttribute('src', avSrc);
    });

    const meta = document.getElementById('metaThemeColor');
    if (meta) {
      const isDark = settings.theme === 'dark';
      meta.setAttribute('content', isDark ? (isCny ? '#1C1514' : '#1B1814') : (isCny ? '#FDF7EE' : '#FDF9F0'));
    }

    const sub = document.getElementById('headerSub');
    if (sub && document.getElementById('tab-ledger')?.classList.contains('active')) {
      sub.textContent = isCny ? '🧧 新春納福 · 奶蛙陪你存錢' : '溫柔記帳 · 陪你存錢';
    }
  }

  function toggleCnyMode() {
    settings.cnyMode = !isCnyActive();
    applyCnyModeUI();
    saveAllData(true);
    renderAll();
    showToast(settings.cnyMode ? '🧧 已換上「新春過年限定主題」！恭喜發財' : '☀️ 已切回「日常奶油暖系主題」');
  }

  global.MilkFrogUI = {
    updateMood: updateMilkFrogMood,
    getEmptyHtml: getMilkFrogEmptyHtml,
    isCnyActive: isCnyActive
  };
  global.pokeMilkFrog = pokeMilkFrog;
  global.toggleHeroPrimaryMetric = toggleHeroPrimaryMetric;
  global.toggleLedgerSearchDrawer = toggleLedgerSearchDrawer;
  global.toggleHomeQuickExtras = toggleHomeQuickExtras;
  global.toggleLedgerCalQuickBtn = toggleLedgerCalQuickBtn;
  global.applySimpleModeUI = applySimpleModeUI;
  global.toggleSimpleMode = toggleSimpleMode;
  global.applyCnyModeUI = applyCnyModeUI;
  global.toggleCnyMode = toggleCnyMode;
})(window);
