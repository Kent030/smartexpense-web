// ==================== SmartExpense Pro v2.3 · 網購實付價比價機 × 奶蛙剁手評估 ====================
(function (global) {
  const STORE_SHOP_CMP = 'smartexpense_v23_shop_compare';

  const SHOP_PLATFORMS = [
    { key: 'biggo',   label: '🔎 BigGo 比價', buildUrl: q => `https://biggo.com.tw/s/${encodeURIComponent(q)}/` },
    { key: 'momo',    label: '🩷 momo',       buildUrl: q => `https://www.momoshop.com.tw/search/searchShop.jsp?keyword=${encodeURIComponent(q)}` },
    { key: 'pchome',  label: '🔵 PChome',     buildUrl: q => `https://24h.pchome.com.tw/search/?q=${encodeURIComponent(q)}` },
    { key: 'shopee',  label: '🧡 蝦皮',       buildUrl: q => `https://shopee.tw/search?keyword=${encodeURIComponent(q)}` },
    { key: 'coupang', label: '🟢 酷澎',       buildUrl: q => `https://www.tw.coupang.com/search?q=${encodeURIComponent(q)}` }
  ];

  const CHANNEL_PRESETS = [
    { name: '蝦皮購物', ship: 60, tag: '🧡 蝦皮' },
    { name: 'momo 購物網', ship: 0, tag: '🩷 momo' },
    { name: 'PChome 24h', ship: 0, tag: '🔵 PChome' },
    { name: '酷澎 Coupang', ship: 0, tag: '🟢 酷澎' },
    { name: '實體門市', ship: 0, tag: '🏪 實體' }
  ];

  let shopState = {
    productName: '',
    offers: []
  };

  function loadShopState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_SHOP_CMP) || 'null');
      if (raw && typeof raw === 'object') {
        shopState = {
          productName: String(raw.productName || ''),
          offers: Array.isArray(raw.offers) ? raw.offers : []
        };
      }
    } catch {}
  }

  function persistShopState() {
    try {
      localStorage.setItem(STORE_SHOP_CMP, JSON.stringify(shopState));
    } catch {}
  }

  // 解析台灣打折習慣：輸入 92 ➔ 0.92 (省 8%)；輸入 8.5 ➔ 0.85 (省 15%)；輸入 9 ➔ 0.90 (省 10%)
  function parseTwDiscountMultiplier(rawVal) {
    const v = parseFloat(rawVal);
    if (!isFinite(v) || v <= 0) return 1;
    if (v >= 10 && v < 100) return v / 100;
    if (v > 0 && v < 10) return v / 10;
    return 1;
  }

  function getCardCycleSpent(accId) {
    if (!accId || typeof transactions === 'undefined' || typeof getCycleDateRange !== 'function') return 0;
    const now = new Date();
    const cyc = getCycleDateRange(now.getFullYear(), now.getMonth());
    return transactions
      .filter(t => t.type === 'expense' && t.accountId === accId && isTxInCycle(t, cyc))
      .reduce((s, t) => s + Number(t.amount || 0), 0);
  }

  function computeOfferMetrics(o) {
    const listPrice = Math.max(0, Number(o.listPrice || 0));
    const shipping = Math.max(0, Number(o.shipping || 0));
    const discMode = o.discountMode === 'percent' ? 'percent' : 'amount';
    const discVal = Math.max(0, Number(o.discountVal || 0));

    let discountAmt = 0;
    if (discMode === 'percent' && discVal > 0) {
      const mult = parseTwDiscountMultiplier(discVal);
      discountAmt = Math.max(0, Math.round(listPrice * (1 - mult)));
    } else {
      discountAmt = Math.min(listPrice, Math.round(discVal));
    }

    const subtotal = Math.max(0, listPrice - discountAmt);
    const checkoutPay = Math.max(0, Math.round(subtotal + shipping));

    const acc = (typeof accounts !== 'undefined' && o.accountId) ? accounts.find(a => a.id === o.accountId) : null;
    const cbRate = Math.max(0, Number(o.cashbackRate || 0));
    const cap = acc ? Number(acc.cashbackCap || 0) : 0;
    let eligibleSpend = checkoutPay;
    let capLimited = false;
    if (acc && acc.group === 'credit' && cap > 0 && cbRate > 0) {
      const used = getCardCycleSpent(acc.id);
      const remCap = Math.max(0, cap - used);
      if (checkoutPay > remCap) {
        eligibleSpend = remCap;
        capLimited = true;
      }
    }
    const cardCashback = cbRate > 0 ? Math.round(eligibleSpend * (cbRate / 100)) : 0;
    const extraRebate = Math.max(0, Math.round(Number(o.extraRebate || 0)));
    const totalRebate = cardCashback + extraRebate;
    const effectiveCost = Math.max(0, checkoutPay - totalRebate);

    return {
      listPrice, shipping, discMode, discVal, discountAmt,
      checkoutPay, cbRate, cardCashback, extraRebate, totalRebate,
      effectiveCost, capLimited, accName: acc ? acc.name : '未指定帳戶'
    };
  }

  function getCurrentBudgetSnapshot() {
    const budget = Math.max(1, Number((typeof settings !== 'undefined' ? settings.monthlyBudget : 15000) || 15000));
    const now = new Date();
    const curCycle = (typeof getCycleDateRange === 'function')
      ? getCycleDateRange(now.getFullYear(), now.getMonth())
      : null;

    let expSum = 0;
    let remDays = 15;
    if (curCycle && typeof transactions !== 'undefined') {
      expSum = transactions
        .filter(t => t.type === 'expense' && isTxInCycle(t, curCycle))
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const todayS = todayStr();
      const todayDt = parseLocalDate(todayS) || now;
      const totalDays = Math.max(1, Math.round((curCycle.end - curCycle.start) / 86400000) + 1);
      if (todayS >= curCycle.startStr && todayS <= curCycle.endStr) {
        remDays = Math.max(1, Math.round((curCycle.end - todayDt) / 86400000) + 1);
      } else {
        remDays = totalDays;
      }
    }
    return { budget, expSum, remDays, label: curCycle ? curCycle.label : '本月' };
  }

  function switchCompareSub(sub) {
    const target = (sub === 'unit' || sub === 'split') ? sub : 'shop';
    ['shop', 'unit', 'split'].forEach(k => {
      const pane = document.getElementById('cmp-sub-' + k);
      const btn = document.getElementById('cmpSeg' + k[0].toUpperCase() + k.slice(1));
      if (pane) pane.style.display = (k === target) ? 'block' : 'none';
      if (btn) btn.classList.toggle('active', k === target);
    });
    if (target === 'shop') renderShopCompare();
    else if (target === 'unit' && typeof renderCompare === 'function') renderCompare();
    else if (target === 'split' && typeof renderSplit === 'function') renderSplit();
  }

  function populateShopAccountSelect() {
    const sel = document.getElementById('shopAccSelect');
    if (!sel || typeof accounts === 'undefined') return;
    const prev = sel.value;
    sel.innerHTML = accounts.map(a => {
      const rateTxt = (a.group === 'credit' && Number(a.cashbackRate || 0) > 0)
        ? `（回饋 ${a.cashbackRate}%）`
        : '';
      return `<option value="${a.id}">${GROUP_META[a.group].emoji} ${escapeHtml(a.name)}${rateTxt}</option>`;
    }).join('');
    if (prev && accounts.some(a => a.id === prev)) {
      sel.value = prev;
    } else {
      const bestCard = accounts
        .filter(a => a.group === 'credit')
        .sort((a, b) => Number(b.cashbackRate || 0) - Number(a.cashbackRate || 0))[0];
      sel.value = bestCard ? bestCard.id : (accounts[0]?.id || '');
      onShopAccountChange();
    }
  }

  function onShopAccountChange() {
    const sel = document.getElementById('shopAccSelect');
    const rateInp = document.getElementById('shopCashbackRate');
    const hintEl = document.getElementById('shopCardCapHint');
    if (!sel || !rateInp || typeof accounts === 'undefined') return;
    const acc = accounts.find(a => a.id === sel.value);
    if (!acc) return;
    const rate = Number(acc.cashbackRate || 0);
    rateInp.value = rate > 0 ? String(rate) : '0';
    if (hintEl) {
      if (acc.group === 'credit' && rate > 0) {
        const cap = Number(acc.cashbackCap || 0);
        if (cap > 0) {
          const used = getCardCycleSpent(acc.id);
          const rem = Math.max(0, cap - used);
          hintEl.textContent = `已自動帶入 ${rate}% 回饋 · 本期剩餘可回饋額度 ${fmtMoney(rem)}`;
        } else {
          hintEl.textContent = `已自動帶入 ${rate}% 回饋（無上限）`;
        }
      } else {
        hintEl.textContent = '此帳戶無預設回饋率，可手動填入回饋 %';
      }
    }
    updateShopLivePreview();
  }

  function onShopProductInput() {
    const inp = document.getElementById('shopProductName');
    if (!inp) return;
    shopState.productName = inp.value.trim();
    persistShopState();
  }

  function jumpToShopPlatform(key) {
    const q = (document.getElementById('shopProductName')?.value || shopState.productName || '').trim();
    if (!q) {
      showToast('請先輸入想查價的商品名稱喔！');
      document.getElementById('shopProductName')?.focus();
      return;
    }
    const plat = SHOP_PLATFORMS.find(p => p.key === key);
    if (!plat) return;
    window.open(plat.buildUrl(q), '_blank', 'noopener,noreferrer');
  }

  function applyShopChannelPreset(name, ship) {
    const chInp = document.getElementById('shopChannelName');
    const shInp = document.getElementById('shopShipping');
    if (chInp) chInp.value = name;
    if (shInp) shInp.value = String(ship);
    updateShopLivePreview();
  }

  function setShopShipQuick(val) {
    const shInp = document.getElementById('shopShipping');
    if (shInp) shInp.value = String(val);
    updateShopLivePreview();
  }

  function setShopDiscountMode(mode) {
    const hidden = document.getElementById('shopDiscountMode');
    const btnAmt = document.getElementById('shopDiscModeAmt');
    const btnPct = document.getElementById('shopDiscModePct');
    const inp = document.getElementById('shopDiscountVal');
    if (hidden) hidden.value = mode;
    if (btnAmt) btnAmt.classList.toggle('active', mode === 'amount');
    if (btnPct) btnPct.classList.toggle('active', mode === 'percent');
    if (inp) {
      inp.placeholder = mode === 'percent' ? '例：92（=92折）' : '例：100（折$100）';
    }
    updateShopLivePreview();
  }

  function readDraftOfferFromForm() {
    return {
      channel: (document.getElementById('shopChannelName')?.value || '').trim(),
      listPrice: parseFloat(document.getElementById('shopListPrice')?.value) || 0,
      shipping: parseFloat(document.getElementById('shopShipping')?.value) || 0,
      discountMode: document.getElementById('shopDiscountMode')?.value || 'amount',
      discountVal: parseFloat(document.getElementById('shopDiscountVal')?.value) || 0,
      accountId: document.getElementById('shopAccSelect')?.value || '',
      cashbackRate: parseFloat(document.getElementById('shopCashbackRate')?.value) || 0,
      extraRebate: parseFloat(document.getElementById('shopExtraRebate')?.value) || 0
    };
  }

  function updateShopLivePreview() {
    const box = document.getElementById('shopLivePreview');
    const draft = readDraftOfferFromForm();
    if (box) {
      if (draft.listPrice > 0) {
        const m = computeOfferMetrics(draft);
        box.style.display = 'flex';
        box.innerHTML = `
          <span>結帳實付 <strong>${fmtMoney(m.checkoutPay)}</strong>${m.discountAmt > 0 ? `（折 -${fmtMoney(m.discountAmt)}）` : ''}</span>
          <span style="color:var(--income);font-weight:900;">到手價 ${fmtMoney(m.effectiveCost)}</span>`;
      } else {
        box.style.display = 'none';
      }
    }
    if (!shopState.offers.length) {
      renderMilkFrogImpulseCard(draft.listPrice > 0 ? computeOfferMetrics(draft) : null, draft.channel || '試算方案');
    }
  }

  function addShopOffer() {
    const draft = readDraftOfferFromForm();
    if (!(draft.listPrice > 0)) {
      showToast('請輸入商品標價');
      document.getElementById('shopListPrice')?.focus();
      return;
    }
    const channel = draft.channel || `方案 ${shopState.offers.length + 1}`;
    shopState.offers.push({
      id: 'sh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      ...draft,
      channel
    });
    persistShopState();

    ['shopChannelName', 'shopListPrice', 'shopDiscountVal', 'shopExtraRebate'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const shEl = document.getElementById('shopShipping');
    if (shEl) shEl.value = '0';
    updateShopLivePreview();
    renderShopCompare();
    showToast(`已加入「${channel}」進行比價`);
  }

  function loadShopDemoOffers() {
    const defaultCredit = (typeof accounts !== 'undefined')
      ? (accounts.find(a => a.group === 'credit') || accounts[0])
      : null;
    const accId = defaultCredit ? defaultCredit.id : '';
    const cardRate = defaultCredit && Number(defaultCredit.cashbackRate || 0) > 0 ? Number(defaultCredit.cashbackRate) : 3;

    shopState.productName = shopState.productName || '防摔保護殼';
    shopState.offers = [
      {
        id: 'sh_demo_1',
        channel: 'momo 購物網',
        listPrice: 990,
        shipping: 0,
        discountMode: 'amount',
        discountVal: 0,
        accountId: accId,
        cashbackRate: cardRate,
        extraRebate: 0
      },
      {
        id: 'sh_demo_2',
        channel: '蝦皮購物（92折券）',
        listPrice: 899,
        shipping: 60,
        discountMode: 'percent',
        discountVal: 92,
        accountId: accId,
        cashbackRate: cardRate,
        extraRebate: 15
      }
    ];
    persistShopState();
    renderShopCompare();
    showToast('已載入 momo vs 蝦皮實付價比價範例！');
  }

  function removeShopOffer(id) {
    shopState.offers = shopState.offers.filter(o => o.id !== id);
    persistShopState();
    renderShopCompare();
  }

  function clearShopOffers() {
    if (!shopState.offers.length && !shopState.productName) return;
    shopState.offers = [];
    persistShopState();
    renderShopCompare();
    showToast('已清空比價方案');
  }

  function adoptShopOfferToExpense(id) {
    const target = shopState.offers.find(o => o.id === id);
    if (!target) return;
    const m = computeOfferMetrics(target);
    const enriched = shopState.offers.map(o => ({ o, m: computeOfferMetrics(o) }));
    const maxEff = Math.max(...enriched.map(x => x.m.effectiveCost));
    const saved = Math.max(0, maxEff - m.effectiveCost);

    openQuickAdd('', 'expense');
    kpExpr = String(m.checkoutPay);

    const expCats = getAllCats('expense');
    const shopCat = expCats.find(c => c.id === '購物') || expCats[0];
    if (shopCat) {
      qaCategory = shopCat.id;
      qaSubcat = (shopCat.subs && shopCat.subs[0]) || '';
      qaUserPickedCat = true;
    }

    const prod = (shopState.productName || '').trim();
    const titleStr = prod ? `${prod}（${target.channel}）` : target.channel;
    document.getElementById('qaTitle').value = titleStr;
    if (target.accountId && accounts.some(a => a.id === target.accountId)) {
      document.getElementById('qaAccount').value = target.accountId;
    }
    const noteParts = [`標價 $${m.listPrice}`];
    if (m.discountAmt > 0) noteParts.push(`折 -$${m.discountAmt}`);
    if (m.shipping > 0) noteParts.push(`運 +$${m.shipping}`);
    if (m.totalRebate > 0) noteParts.push(`預估回饋 $${m.totalRebate}（到手 $${m.effectiveCost}）`);
    if (saved > 0) noteParts.push(`比價省下 $${saved}`);
    document.getElementById('qaNote').value = noteParts.join(' · ');
    document.getElementById('qaExtrasBox').style.display = 'block';

    setQaType('expense', true);
    updateCalcDisplay();
    syncQaDateVisuals();
    updateQaMoreBadge();
    showToast(`🛒 已帶入「${target.channel}」結帳實付 ${fmtMoney(m.checkoutPay)}！`);
  }

  function renderMilkFrogImpulseCard(metrics, labelName) {
    const card = document.getElementById('shopMilkFrogVerdict');
    if (!card) return;
    if (!metrics || !(metrics.checkoutPay > 0)) {
      card.style.display = 'none';
      return;
    }

    const snap = getCurrentBudgetSnapshot();
    const cost = metrics.checkoutPay;
    const beforePct = Math.round((snap.expSum / snap.budget) * 100);
    const afterExp = snap.expSum + cost;
    const afterPct = Math.round((afterExp / snap.budget) * 100);
    const addPct = Math.max(1, Math.round((cost / snap.budget) * 100));

    const beforeRemain = snap.budget - snap.expSum;
    const afterRemain = snap.budget - afterExp;
    const beforeDaily = beforeRemain > 0 ? Math.floor(beforeRemain / snap.remDays) : 0;
    const afterDaily = afterRemain > 0 ? Math.floor(afterRemain / snap.remDays) : 0;

    let badgeText = '🍵 放心下單';
    let verdictTone = 'safe';
    let speech = '';

    if (afterPct >= 100) {
      badgeText = '💸 強烈勸退';
      verdictTone = 'danger';
      speech = `嗚嗚買下去會直接超支 ${fmtMoney(Math.abs(afterRemain))}！除非是急需品，不然先放購物車等下期結算再買吧 💸`;
    } else if (afterPct >= 80) {
      badgeText = '💧 會開始冒冷汗';
      verdictTone = 'warn';
      speech = `警告！買完預算直接衝到 ${afterPct}%，本蛙會立刻開始冒冷汗…剩餘每日額度縮水成 ${fmtMoney(afterDaily)}，建議冷靜 24 小時！`;
    } else if (afterPct >= 50) {
      badgeText = '🪙 理性評估';
      verdictTone = 'mid';
      speech = `這筆吃掉本期預算 ${addPct}%，買完進度到 ${afterPct}% 還算穩，不過接下來 ${snap.remDays} 天要控制好每天 ${fmtMoney(afterDaily)} 內喔！`;
    } else {
      badgeText = '🍵 放心下單';
      verdictTone = 'safe';
      speech = `太輕鬆啦～買完也才用掉預算 ${afterPct}%，本蛙繼續捧肚喝茶！這家到手價 ${fmtMoney(metrics.effectiveCost)} 很划算 ✨`;
    }

    const cnyOn = (window.MilkFrogUI && MilkFrogUI.isCnyActive) ? MilkFrogUI.isCnyActive() : false;
    const avSrc = cnyOn ? './assets/milkfrog-cny-avatar.png?v=2.3' : './assets/milkfrog-avatar.png?v=2.3';
    const barBeforeW = Math.min(100, beforePct);
    const barAddW = Math.min(100 - barBeforeW, Math.max(2, afterPct - beforePct));

    card.style.display = 'block';
    card.className = `card mf-impulse-card tone-${verdictTone}`;
    card.innerHTML = `
      <div class="mf-impulse-top">
        <img src="${avSrc}" alt="奶蛙評估" class="mf-impulse-avatar" />
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
            <strong style="font-size:14px;">奶蛙剁手評估</strong>
            <span class="mf-impulse-badge tone-${verdictTone}">${badgeText}</span>
          </div>
          <div style="font-size:11.5px;color:var(--text-sec);margin-top:2px;">
            評估對象：<strong>${escapeHtml(labelName)}</strong>（結帳 ${fmtMoney(cost)}）
          </div>
        </div>
      </div>

      <div class="mf-impulse-speech">${escapeHtml(speech)}</div>

      <div class="mf-impulse-metrics">
        <div class="mf-im-box">
          <div class="mf-im-lbl">吃掉本期預算</div>
          <div class="mf-im-val">${addPct}%</div>
        </div>
        <div class="mf-im-box">
          <div class="mf-im-lbl">買完預算進度</div>
          <div class="mf-im-val" style="color:${afterPct >= 100 ? 'var(--expense)' : (afterPct >= 80 ? 'var(--amber)' : 'var(--income)')}">${beforePct}% ➔ ${afterPct}%</div>
        </div>
        <div class="mf-im-box">
          <div class="mf-im-lbl">剩餘每日可花</div>
          <div class="mf-im-val">${fmtMoney(beforeDaily)} ➔ ${fmtMoney(afterDaily)}</div>
        </div>
      </div>

      <div style="margin-top:9px;">
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-sec);margin-bottom:4px;">
          <span>${escapeHtml(snap.label)} 預算 ${fmtMoney(snap.budget)}</span>
          <span>原本 ${beforePct}% ＋ 這筆 ${addPct}%</span>
        </div>
        <div class="mf-impulse-track">
          <div class="mf-impulse-fill-base" style="width:${barBeforeW}%"></div>
          <div class="mf-impulse-fill-add tone-${verdictTone}" style="width:${barAddW}%"></div>
        </div>
      </div>`;
  }

  function renderShopCompare() {
    const prodInp = document.getElementById('shopProductName');
    if (prodInp && document.activeElement !== prodInp) {
      prodInp.value = shopState.productName || '';
    }

    const jumpEl = document.getElementById('shopJumpChips');
    if (jumpEl && !jumpEl.children.length) {
      jumpEl.innerHTML = SHOP_PLATFORMS.map(p =>
        `<button type="button" class="shop-jump-btn" onclick="jumpToShopPlatform('${p.key}')">${p.label}</button>`
      ).join('');
    }

    const presetEl = document.getElementById('shopChannelPresets');
    if (presetEl && !presetEl.children.length) {
      presetEl.innerHTML = CHANNEL_PRESETS.map(p =>
        `<button type="button" class="chip" style="padding:5px 10px;font-size:11.5px;" onclick="applyShopChannelPreset('${escapeHtml(p.name)}', ${p.ship})">${p.tag}${p.ship > 0 ? ` 運$${p.ship}` : ' 免運'}</button>`
      ).join('');
    }

    populateShopAccountSelect();

    const listEl = document.getElementById('shopOfferList');
    if (!listEl) return;

    if (!shopState.offers.length) {
      listEl.innerHTML = `
        <div class="empty-state" style="padding:18px 12px;">
          <div style="font-size:13px;font-weight:700;color:var(--text);">加入 2 家網購方案，自動算出「含運費＋折價券＋信用卡回饋」真實到手價</div>
          <div style="margin-top:10px;">
            <button type="button" class="btn btn-soft" style="min-height:36px;font-size:12.5px;width:auto;padding:0 14px;" onclick="loadShopDemoOffers()">🧪 載入 momo vs 蝦皮範例試玩</button>
          </div>
        </div>`;
      const draft = readDraftOfferFromForm();
      renderMilkFrogImpulseCard(draft.listPrice > 0 ? computeOfferMetrics(draft) : null, draft.channel || '試算方案');
      return;
    }

    const ranked = shopState.offers
      .map(o => ({ o, m: computeOfferMetrics(o) }))
      .sort((a, b) => a.m.effectiveCost - b.m.effectiveCost || a.m.checkoutPay - b.m.checkoutPay);

    const best = ranked[0];
    const worstCost = ranked[ranked.length - 1].m.effectiveCost;

    listEl.innerHTML = ranked.map(({ o, m }, idx) => {
      const isWinner = idx === 0 && ranked.length > 1;
      const savedAmt = Math.max(0, worstCost - m.effectiveCost);
      const diffFromBest = Math.max(0, m.effectiveCost - best.m.effectiveCost);
      const discText = m.discountAmt > 0
        ? (m.discMode === 'percent' ? `打${m.discVal}折 (-$${m.discountAmt})` : `折 -$${m.discountAmt}`)
        : '';
      const formulaParts = [`標價 $${m.listPrice}`];
      if (discText) formulaParts.push(discText);
      formulaParts.push(m.shipping > 0 ? `運費 +$${m.shipping}` : '免運');

      return `
        <div class="compare-item shop-offer-card ${isWinner ? 'best' : ''}" onclick="previewShopOfferImpulse('${o.id}')">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
            <div style="display:flex;align-items:center;gap:6px;min-width:0;">
              ${isWinner
                ? `<span class="badge green">👑 最划算${savedAmt > 0 ? ` · 省 ${fmtMoney(savedAmt)}` : ''}</span>`
                : (ranked.length > 1 ? `<span class="badge amber">第 ${idx + 1} 名 · 貴 ${fmtMoney(diffFromBest)}</span>` : '<span class="badge blue">待比較方案</span>')}
            </div>
            <span style="font-size:11px;color:var(--text-sec);white-space:nowrap;">${escapeHtml(m.accName)}</span>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px;">
            <div style="min-width:0;flex:1;">
              <div style="font-size:15px;font-weight:800;color:var(--text);">${escapeHtml(o.channel)}</div>
              <div style="font-size:11.5px;color:var(--text-sec);margin-top:3px;line-height:1.45;">
                ${formulaParts.join(' · ')} ➔ <strong>結帳 ${fmtMoney(m.checkoutPay)}</strong>
              </div>
              ${m.totalRebate > 0 ? `
                <div style="font-size:11px;color:var(--income);font-weight:700;margin-top:2px;">
                  🎁 回饋 -${fmtMoney(m.totalRebate)}${m.cardCashback > 0 ? `（刷卡 ${m.cbRate}% = $${m.cardCashback}${m.capLimited ? ' 已觸上限' : ''}）` : ''}${m.extraRebate > 0 ? ` ＋ 平台幣 $${m.extraRebate}` : ''}
                </div>` : ''}
            </div>
            <div style="text-align:right;flex-shrink:0;">
              <div style="font-size:10px;color:var(--text-sec);font-weight:700;">實際到手價</div>
              <div style="font-size:21px;font-weight:900;color:${isWinner ? 'var(--income)' : 'var(--text)'};font-variant-numeric:tabular-nums;">${fmtMoney(m.effectiveCost)}</div>
            </div>
          </div>

          <div class="btn-row" style="margin-top:10px;" onclick="event.stopPropagation()">
            <button type="button" class="btn btn-primary" style="min-height:34px;font-size:12.5px;flex:1.6;" onclick="adoptShopOfferToExpense('${o.id}')">✅ 買這家 ➔ 帶入記帳</button>
            <button type="button" class="btn btn-gray" style="min-height:34px;font-size:12px;flex:0.4;" onclick="removeShopOffer('${o.id}')">刪</button>
          </div>
        </div>`;
    }).join('');

    renderMilkFrogImpulseCard(best.m, best.o.channel);
  }

  function previewShopOfferImpulse(id) {
    const found = shopState.offers.find(o => o.id === id);
    if (!found) return;
    renderMilkFrogImpulseCard(computeOfferMetrics(found), found.channel);
  }

  function openShopCompareQuick() {
    switchTab('tools');
    openMorePanel('compare');
    switchCompareSub('shop');
  }

  loadShopState();

  global.ShopCompare = {
    render: renderShopCompare,
    getState: () => shopState,
    setState: (s) => { if (s && typeof s === 'object') { shopState = { productName: String(s.productName || ''), offers: Array.isArray(s.offers) ? s.offers : [] }; persistShopState(); } }
  };
  global.switchCompareSub = switchCompareSub;
  global.onShopProductInput = onShopProductInput;
  global.jumpToShopPlatform = jumpToShopPlatform;
  global.applyShopChannelPreset = applyShopChannelPreset;
  global.setShopShipQuick = setShopShipQuick;
  global.setShopDiscountMode = setShopDiscountMode;
  global.onShopAccountChange = onShopAccountChange;
  global.updateShopLivePreview = updateShopLivePreview;
  global.addShopOffer = addShopOffer;
  global.loadShopDemoOffers = loadShopDemoOffers;
  global.removeShopOffer = removeShopOffer;
  global.clearShopOffers = clearShopOffers;
  global.adoptShopOfferToExpense = adoptShopOfferToExpense;
  global.previewShopOfferImpulse = previewShopOfferImpulse;
  global.openShopCompareQuick = openShopCompareQuick;
})(window);
