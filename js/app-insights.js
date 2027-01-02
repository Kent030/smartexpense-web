// ==================== SmartExpense Pro v2.4 · 淨資產趨勢・年度回顧・智慧防呆引擎 ====================
(function (global) {
  let nwRange = '6';          // '6' | '12' | 'all'
  let nwSelectedYm = '';
  let annualYear = new Date().getFullYear();
  let annualMerchantTab = 'freq'; // 'freq' | 'spend'
  let _lastAutoSnapSig = '';

  // ==================== 1. 連續記帳天數 (Milk Frog Streak) ====================
  function calcLoggingStreak() {
    if (typeof transactions === 'undefined' || !transactions.length) {
      return { current: 0, longest: 0, loggedToday: false };
    }
    const daySet = new Set();
    transactions.forEach(t => {
      if (t && t.date && /^\d{4}-\d{2}-\d{2}$/.test(t.date)) daySet.add(t.date);
    });
    if (!daySet.size) return { current: 0, longest: 0, loggedToday: false };

    const sorted = Array.from(daySet).sort();
    let longest = 1, run = 1;
    for (let i = 1; i < sorted.length; i++) {
      const d1 = parseLocalDate(sorted[i - 1]);
      const d2 = parseLocalDate(sorted[i]);
      if (d1 && d2 && Math.round((d2 - d1) / 86400000) === 1) {
        run++;
        if (run > longest) longest = run;
      } else {
        run = 1;
      }
    }

    const today = todayStr(0);
    const yesterday = todayStr(-1);
    const loggedToday = daySet.has(today);
    let current = 0;
    let cursor = loggedToday ? today : (daySet.has(yesterday) ? yesterday : '');
    if (cursor) {
      let dt = parseLocalDate(cursor);
      while (dt) {
        const ymd = formatDateYMD(dt);
        if (daySet.has(ymd)) {
          current++;
          dt = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - 1);
        } else break;
      }
    }
    return { current, longest, loggedToday };
  }

  function renderStreakUI() {
    const st = calcLoggingStreak();
    const badge = document.getElementById('moreStreakBadge');
    if (badge) {
      if (st.current > 0) {
        badge.style.display = 'inline-flex';
        badge.textContent = `🔥 連續 ${st.current} 天`;
      } else {
        badge.style.display = 'none';
      }
    }
    return st;
  }

  // ==================== 2. 與上期同期比一比 (Period-to-Date Compare) ====================
  function calcSamePeriodCompare(curCycle) {
    if (!curCycle || typeof transactions === 'undefined') return null;
    const todayS = todayStr();
    if (todayS < curCycle.startStr || todayS > curCycle.endStr) return null;
    const todayDt = parseLocalDate(todayS);
    if (!todayDt) return null;
    const elapsedDays = Math.max(1, Math.round((todayDt - curCycle.start) / 86400000) + 1);

    const prevRef = new Date(curCycle.start.getFullYear(), curCycle.start.getMonth() - 1, 1);
    const prevCycle = getCycleDateRange(prevRef.getFullYear(), prevRef.getMonth());
    const prevCutoffDt = new Date(prevCycle.start.getFullYear(), prevCycle.start.getMonth(), prevCycle.start.getDate() + elapsedDays - 1);
    const prevCutoffStr = formatDateYMD(prevCutoffDt > prevCycle.end ? prevCycle.end : prevCutoffDt);

    const curSpend = transactions
      .filter(t => t.type === 'expense' && t.date && t.date >= curCycle.startStr && t.date <= todayS)
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const prevSpend = transactions
      .filter(t => t.type === 'expense' && t.date && t.date >= prevCycle.startStr && t.date <= prevCutoffStr)
      .reduce((s, t) => s + Number(t.amount || 0), 0);

    if (prevSpend <= 0 && curSpend <= 0) return null;
    const diff = curSpend - prevSpend;
    const diffPct = prevSpend > 0 ? Math.round((diff / prevSpend) * 100) : null;
    return { elapsedDays, curSpend, prevSpend, diff, diffPct, prevLabel: prevCycle.label };
  }

  function renderSamePeriodCompareBox(curCycle) {
    const box = document.getElementById('repSamePeriodBox');
    if (!box) return;
    if (typeof reportScope !== 'undefined' && reportScope !== 'month') {
      box.style.display = 'none';
      return;
    }
    const cmp = calcSamePeriodCompare(curCycle);
    if (!cmp || (cmp.prevSpend === 0 && cmp.curSpend === 0)) {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'flex';
    const isSaved = cmp.diff <= 0;
    const absDiff = Math.abs(cmp.diff);
    const pctTxt = cmp.diffPct !== null ? ` (${isSaved ? '' : '+'}${cmp.diffPct}%)` : '';
    box.className = `same-period-bar ${isSaved ? 'good' : 'warn'}`;
    box.innerHTML = `
      <span class="sp-ico">${isSaved ? '🌿' : '⚡'}</span>
      <div style="flex:1;min-width:0;">
        <div style="font-size:12px;font-weight:800;">
          ${cmp.prevSpend > 0
            ? (isSaved ? `前 ${cmp.elapsedDays} 天比上期同期省 ${fmtMoney(absDiff)}${pctTxt}` : `前 ${cmp.elapsedDays} 天比上期同期多花 ${fmtMoney(absDiff)}${pctTxt}`)
            : `本期前 ${cmp.elapsedDays} 天累計花費 ${fmtMoney(cmp.curSpend)}（上期同期無紀錄）`}
        </div>
        <div style="font-size:10.5px;opacity:0.82;margin-top:1px;">
          本期至今日 ${fmtMoney(cmp.curSpend)} vs 上期前 ${cmp.elapsedDays} 天 ${fmtMoney(cmp.prevSpend)}
        </div>
      </div>`;
  }

  // ==================== 3. 本月固定支出透視 (Fixed Monthly Obligations) ====================
  function calcFixedMonthlyObligations() {
    const curCycle = getCycleDateRange(viewYear, viewMonth);
    const items = [];

    let recTotal = 0;
    (recurringRules || []).forEach(r => {
      if (r.type === 'income') return;
      const amt = Number(r.amount || 0);
      let monthlyAmt = amt;
      if (r.freq === 'weekly') monthlyAmt = Math.round(amt * 4.33);
      else if (r.freq === 'yearly') monthlyAmt = Math.round(amt / 12);
      if (monthlyAmt > 0) {
        recTotal += monthlyAmt;
        items.push({ kind: '🔁 訂閱/帳單', title: r.title, amount: monthlyAmt });
      }
    });

    let loanTotal = 0;
    (loans || []).forEach(l => {
      if (Number(l.paidMonths || 0) >= Number(l.totalMonths || 0)) return;
      const m = calcLoanMetrics(l);
      if (m.monthlyPay > 0) {
        loanTotal += m.monthlyPay;
        items.push({ kind: '🏦 貸款期金', title: l.name, amount: m.monthlyPay });
      }
    });

    let instTotal = 0;
    (transactions || []).forEach(t => {
      if (t.type !== 'expense' || !isTxInCycle(t, curCycle)) return;
      const isInst = String(t.id || '').startsWith('inst_') || (Array.isArray(t.tags) && t.tags.includes('分期'));
      if (isInst) {
        const amt = Number(t.amount || 0);
        instTotal += amt;
        items.push({ kind: '💳 本期分期', title: t.title || t.category, amount: amt });
      }
    });

    const total = recTotal + loanTotal + instTotal;
    const budget = Number(settings.monthlyBudget || 15000);
    const freeBudget = budget - total;
    const fixedPct = budget > 0 ? Math.min(100, Math.round((total / budget) * 100)) : 0;
    items.sort((a, b) => b.amount - a.amount);
    return { total, recTotal, loanTotal, instTotal, budget, freeBudget, fixedPct, items };
  }

  function renderFixedExpenseRadar() {
    const data = calcFixedMonthlyObligations();

    const heroPill = document.getElementById('heroFixedSummaryPill');
    if (heroPill) {
      if (data.total > 0) {
        heroPill.style.display = 'inline-flex';
        heroPill.textContent = `🛡️ 固定開銷 ${fmtMoney(data.total)} (${data.fixedPct}%) ›`;
      } else {
        heroPill.style.display = 'none';
      }
    }

    const card = document.getElementById('repFixedRadarCard');
    const body = document.getElementById('repFixedRadarBody');
    const bdg = document.getElementById('repFixedRadarBadge');
    if (!card || !body) return;

    if (data.total <= 0) {
      card.style.display = 'none';
      return;
    }
    card.style.display = 'block';
    if (bdg) bdg.textContent = `佔預算 ${data.fixedPct}%`;

    const freeColor = data.freeBudget >= 0 ? 'var(--income)' : 'var(--expense)';
    const topRows = data.items.slice(0, 6).map(it => `
      <div class="fixed-row">
        <span class="fixed-tag">${it.kind}</span>
        <span class="fixed-title">${escapeHtml(it.title)}</span>
        <strong class="fixed-amt">${fmtMoney(it.amount)}</strong>
      </div>`).join('');

    body.innerHTML = `
      <div class="fixed-summary-grid">
        <div class="fixed-kpi">
          <div class="fixed-kpi-lbl">已鎖定固定開銷</div>
          <div class="fixed-kpi-val" style="color:var(--expense)">${fmtMoney(data.total)}</div>
        </div>
        <div class="fixed-kpi">
          <div class="fixed-kpi-lbl">扣完剩餘自由預算</div>
          <div class="fixed-kpi-val" style="color:${freeColor}">${fmtMoney(data.freeBudget)}</div>
        </div>
      </div>
      <div class="fixed-breakdown-pills">
        ${data.recTotal > 0 ? `<span class="badge blue">🔁 訂閱 ${fmtMoney(data.recTotal)}</span>` : ''}
        ${data.loanTotal > 0 ? `<span class="badge amber">🏦 貸款 ${fmtMoney(data.loanTotal)}</span>` : ''}
        ${data.instTotal > 0 ? `<span class="badge red">💳 分期 ${fmtMoney(data.instTotal)}</span>` : ''}
      </div>
      <div class="fixed-list">${topRows}</div>`;
  }

  // ==================== 4. 信用卡繳款日前 3 天浮動提醒 ====================
  function renderCardDueBanner() {
    const box = document.getElementById('cardDueFloatCard');
    if (!box || typeof accounts === 'undefined') return;
    const now = new Date();
    const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const alerts = [];

    accounts.forEach(a => {
      if (a.group !== 'credit' || !Number(a.dueDay)) return;
      const cc = calcCreditCardBreakdown(a.id);
      if (!(cc.currentDue > 0)) return;
      const dueDay = Math.min(28, Math.max(1, parseInt(a.dueDay, 10)));
      const candidates = [
        new Date(now.getFullYear(), now.getMonth(), dueDay),
        new Date(now.getFullYear(), now.getMonth() + 1, dueDay)
      ];
      for (const dt of candidates) {
        const diff = Math.round((dt - todayMid) / 86400000);
        if (diff >= -2 && diff <= 3) {
          alerts.push({ acc: a, dueAmt: cc.currentDue, diff, dateStr: `${dt.getMonth() + 1}/${dueDay}` });
          break;
        }
      }
    });

    if (!alerts.length) {
      box.style.display = 'none';
      return;
    }
    alerts.sort((x, y) => x.diff - y.diff);
    box.style.display = 'block';
    box.innerHTML = alerts.map(al => {
      const urgTxt = al.diff < 0
        ? `已過繳款日 ${Math.abs(al.diff)} 天`
        : (al.diff === 0 ? '今天繳款截止！' : `${al.diff} 天後繳款截止 (${al.dateStr})`);
      return `
        <div class="card-due-row">
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span class="badge ${al.diff <= 0 ? 'red' : 'amber'}">💳 ${urgTxt}</span>
              <strong style="font-size:13px;">${escapeHtml(al.acc.name)}</strong>
            </div>
            <div style="font-size:11.5px;color:var(--text-sec);margin-top:2px;">本期應繳 <strong style="color:var(--expense)">${fmtMoney(al.dueAmt)}</strong>，別忘記繳費免收循環息</div>
          </div>
          <button type="button" class="mini-btn ok" style="padding:7px 11px;font-size:12px;flex-shrink:0;" onclick="openPayCardModal('${escapeHtml(al.acc.id)}')">⚡ 一鍵繳費</button>
        </div>`;
    }).join('');
  }

  // ==================== 5. 疑似重複記帳防呆偵測 ====================
  function findPossibleDuplicateTx(type, amount, date, accountId, ignoreId = '') {
    if (!amount || !date || type === 'transfer' || typeof transactions === 'undefined') return null;
    return transactions.find(t => {
      if (!t || (ignoreId && t.id === ignoreId)) return false;
      return t.type === type
        && Math.round(Number(t.amount || 0)) === Math.round(Number(amount))
        && t.date === date
        && t.accountId === accountId;
    }) || null;
  }

  // ==================== 6. 📈 淨資產歷史趨勢圖 ====================
  function calcLiveNetWorthBreakdown() {
    let bankTotal = 0, cashTotal = 0, debtTotal = 0;
    (accounts || []).forEach(a => {
      const bal = calcAccountBalance(a.id);
      if (bal < 0) debtTotal += Math.abs(bal);
      else if (a.group === 'cash' || a.group === 'ewallet') cashTotal += bal;
      else bankTotal += bal;
    });
    const loanRemainDebt = (loans || [])
      .filter(l => l.includeInNetWorth !== false)
      .reduce((s, l) => s + calcLoanMetrics(l).remainingPrincipal, 0);
    debtTotal += loanRemainDebt;
    const etfVal = calcTotalEtfStats().totalNetVal;
    const cashBank = Math.round(bankTotal + cashTotal);
    const etf = Math.round(etfVal);
    const debt = Math.round(debtTotal);
    const netWorth = cashBank + etf - debt;
    return { cashBank, etf, debt, netWorth };
  }

  function currentYmKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function ensureAutoMonthlySnapshot(silent = true) {
    if (typeof netWorthSnapshots === 'undefined' || !Array.isArray(netWorthSnapshots)) return;
    if (!accounts.length) return;
    const ym = currentYmKey();
    const cur = calcLiveNetWorthBreakdown();
    if (cur.netWorth === 0 && cur.cashBank === 0 && cur.etf === 0 && !transactions.length) return;
    const sig = `${ym}:${cur.netWorth}:${cur.cashBank}:${cur.etf}:${cur.debt}`;
    if (sig === _lastAutoSnapSig && silent) return;
    _lastAutoSnapSig = sig;

    const idx = netWorthSnapshots.findIndex(s => s.ym === ym);
    const entry = { ym, ...cur, source: 'auto', updatedAt: Date.now() };
    if (idx >= 0) {
      if (netWorthSnapshots[idx].source === 'manual' && silent) return;
      netWorthSnapshots[idx] = entry;
    } else {
      netWorthSnapshots.push(entry);
      netWorthSnapshots.sort((a, b) => a.ym.localeCompare(b.ym));
    }
    if (!silent) {
      saveAllData(true);
    } else {
      try { localStorage.setItem(STORE_NW_SNAPS, JSON.stringify(netWorthSnapshots)); } catch {}
    }
  }

  function buildNetWorthSeries() {
    const curYm = currentYmKey();
    const live = calcLiveNetWorthBreakdown();
    const snapMap = {};
    (netWorthSnapshots || []).forEach(s => {
      if (s && /^\d{4}-\d{2}$/.test(s.ym)) snapMap[s.ym] = { ...s };
    });

    const now = new Date();
    let earliest = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    Object.keys(snapMap).forEach(ym => {
      const [y, m] = ym.split('-').map(Number);
      const dt = new Date(y, m - 1, 1);
      if (dt < earliest) earliest = dt;
    });
    (transactions || []).forEach(t => {
      const dt = parseLocalDate(t.date);
      if (dt) {
        const m1 = new Date(dt.getFullYear(), dt.getMonth(), 1);
        if (m1 < earliest) earliest = m1;
      }
    });
    const minLimit = new Date(now.getFullYear(), now.getMonth() - 35, 1);
    if (earliest < minLimit) earliest = minLimit;

    const months = [];
    let cursor = new Date(earliest.getFullYear(), earliest.getMonth(), 1);
    const endDt = new Date(now.getFullYear(), now.getMonth(), 1);
    while (cursor <= endDt) {
      months.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`);
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    }

    const monthlyNetCashflow = {};
    (transactions || []).forEach(t => {
      if (!t || !t.date || t.date.length < 7) return;
      const ym = t.date.slice(0, 7);
      const amt = Number(t.amount || 0), fee = Number(t.fee || 0);
      if (t.type === 'income') monthlyNetCashflow[ym] = (monthlyNetCashflow[ym] || 0) + amt;
      else if (t.type === 'expense') monthlyNetCashflow[ym] = (monthlyNetCashflow[ym] || 0) - amt;
      else if (t.type === 'transfer' && fee > 0) monthlyNetCashflow[ym] = (monthlyNetCashflow[ym] || 0) - fee;
    });

    const backfilled = {};
    let runningNW = live.netWorth;
    let runningCash = live.cashBank;
    for (let i = months.length - 1; i >= 0; i--) {
      const ym = months[i];
      if (ym === curYm) {
        backfilled[ym] = { ym, ...live, isEstimated: !snapMap[ym] };
      } else {
        const nextYm = months[i + 1];
        const deltaNext = monthlyNetCashflow[nextYm] || 0;
        runningNW = Math.round(runningNW - deltaNext);
        runningCash = Math.round(runningCash - deltaNext);
        backfilled[ym] = {
          ym,
          cashBank: Math.max(0, runningCash),
          etf: live.etf,
          debt: live.debt,
          netWorth: runningNW,
          isEstimated: true
        };
      }
      if (snapMap[ym]) {
        runningNW = Number(snapMap[ym].netWorth || 0);
        runningCash = Number(snapMap[ym].cashBank || 0);
      }
    }

    const full = months.map(ym => snapMap[ym] ? { ...snapMap[ym], isEstimated: false } : backfilled[ym]);
    if (nwRange === '6') return full.slice(-6);
    if (nwRange === '12') return full.slice(-12);
    return full;
  }

  function setNwRange(range) {
    nwRange = range;
    ['6', '12', 'all'].forEach(k => {
      const el = document.getElementById('nwRange_' + k);
      if (el) el.classList.toggle('active', k === range);
    });
    renderNetWorthTrend();
  }

  function selectNwMonth(ym) {
    nwSelectedYm = ym;
    renderNetWorthTrend();
  }

  function renderNetWorthTrend() {
    ensureAutoMonthlySnapshot(true);
    const chartBox = document.getElementById('nwChartArea');
    const kpiBox = document.getElementById('nwKpiRow');
    const detailBox = document.getElementById('nwSelectedDetail');
    const listBox = document.getElementById('nwHistoryList');
    if (!chartBox) return;

    const series = buildNetWorthSeries();
    if (!series.length) {
      chartBox.innerHTML = '<div class="empty-state">尚無資產資料，請先新增帳戶或點右上角「📸 記錄本月」</div>';
      return;
    }

    if (!nwSelectedYm || !series.some(s => s.ym === nwSelectedYm)) {
      nwSelectedYm = series[series.length - 1].ym;
    }

    const first = series[0];
    const latest = series[series.length - 1];
    const totalGrowth = latest.netWorth - first.netWorth;
    const growthPct = first.netWorth > 0 ? ((totalGrowth / first.netWorth) * 100).toFixed(1) : null;
    const avgMonthly = series.length > 1 ? Math.round(totalGrowth / (series.length - 1)) : 0;

    if (kpiBox) {
      const gColor = totalGrowth >= 0 ? 'var(--income)' : 'var(--expense)';
      kpiBox.innerHTML = `
        <div class="nw-kpi">
          <div class="nw-kpi-lbl">最新淨資產</div>
          <div class="nw-kpi-val">${fmtMoney(latest.netWorth)}</div>
        </div>
        <div class="nw-kpi">
          <div class="nw-kpi-lbl">區間成長</div>
          <div class="nw-kpi-val" style="color:${gColor}">${fmtMoney(totalGrowth, true)}${growthPct !== null ? `<span style="font-size:10.5px;"> (${totalGrowth >= 0 ? '+' : ''}${growthPct}%)</span>` : ''}</div>
        </div>
        <div class="nw-kpi">
          <div class="nw-kpi-lbl">月均累積</div>
          <div class="nw-kpi-val" style="color:${avgMonthly >= 0 ? 'var(--income)' : 'var(--expense)'}">${fmtMoney(avgMonthly, true)}/月</div>
        </div>`;
    }

    const W = 340, H = 166, padL = 14, padR = 14, padT = 22, padB = 28;
    const vals = series.map(s => s.netWorth);
    let minV = Math.min(...vals), maxV = Math.max(...vals);
    if (minV === maxV) { minV -= 10000; maxV += 10000; }
    const padSpan = (maxV - minV) * 0.14;
    minV -= padSpan; maxV += padSpan;

    const pts = series.map((s, i) => {
      const x = series.length === 1 ? W / 2 : padL + (i / (series.length - 1)) * (W - padL - padR);
      const y = padT + (1 - (s.netWorth - minV) / (maxV - minV)) * (H - padT - padB);
      return { ...s, x, y, idx: i };
    });

    const areaD = `M ${pts[0].x.toFixed(1)},${(H - padB).toFixed(1)} `
      + pts.map(p => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
      + ` L ${pts[pts.length - 1].x.toFixed(1)},${(H - padB).toFixed(1)} Z`;

    let segsSvg = '';
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const dashed = (a.isEstimated || b.isEstimated) ? 'stroke-dasharray="4 3" opacity="0.72"' : '';
      segsSvg += `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round" ${dashed} />`;
    }

    const stepLbl = Math.max(1, Math.ceil(pts.length / 6));
    const nodesSvg = pts.map((p, i) => {
      const isSel = p.ym === nwSelectedYm;
      const showLbl = (i % stepLbl === 0) || (i === pts.length - 1);
      const shortM = `${parseInt(p.ym.slice(5), 10)}月`;
      const fill = p.isEstimated ? 'var(--bg-elev)' : 'var(--accent)';
      const r = isSel ? 6 : 4;
      return `
        <g style="cursor:pointer;" onclick="selectNwMonth('${p.ym}')">
          ${isSel ? `<line x1="${p.x.toFixed(1)}" y1="${padT - 6}" x2="${p.x.toFixed(1)}" y2="${H - padB}" stroke="var(--accent)" stroke-width="1" stroke-dasharray="2 2" opacity="0.45"/>` : ''}
          ${isSel ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="10" fill="var(--accent)" opacity="0.18"/>` : ''}
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="${fill}" stroke="var(--accent)" stroke-width="2.2" />
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="15" fill="transparent" />
          ${showLbl ? `<text x="${p.x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="${isSel ? 'var(--accent)' : 'var(--text-sec)'}" font-size="9.5" font-weight="${isSel ? '800' : '600'}">${shortM}</text>` : ''}
        </g>`;
    }).join('');

    chartBox.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="175" style="overflow:visible;">
        <defs>
          <linearGradient id="nwAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.26" />
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="var(--sep)" stroke-width="1" />
        <path d="${areaD}" fill="url(#nwAreaGrad)" />
        ${segsSvg}
        ${nodesSvg}
      </svg>
      <div class="nw-legend">
        <span><span class="nw-dot solid"></span>實測快照</span>
        <span><span class="nw-dot hollow"></span>流水推算（點擊下方可補登實測值）</span>
      </div>`;

    const selIdx = series.findIndex(s => s.ym === nwSelectedYm);
    const sel = series[selIdx];
    const prev = selIdx > 0 ? series[selIdx - 1] : null;
    const mom = prev ? (sel.netWorth - prev.netWorth) : null;
    if (detailBox && sel) {
      detailBox.innerHTML = `
        <div class="nw-detail-head">
          <div>
            <strong style="font-size:14.5px;">${sel.ym.replace('-', ' 年 ')} 月</strong>
            <span class="badge ${sel.isEstimated ? 'amber' : 'green'}" style="margin-left:5px;">${sel.isEstimated ? '流水推算' : '實測快照'}</span>
          </div>
          <button type="button" class="mini-btn edit" onclick="openNwSnapshotModal('${sel.ym}')">✏️ 修正此月</button>
        </div>
        <div class="nw-detail-grid">
          <div class="nw-d-box"><span>淨資產</span><strong>${fmtMoney(sel.netWorth)}</strong></div>
          <div class="nw-d-box"><span>較上月</span><strong style="color:${mom === null ? 'var(--text-sec)' : (mom >= 0 ? 'var(--income)' : 'var(--expense)')}">${mom === null ? '—' : fmtMoney(mom, true)}</strong></div>
          <div class="nw-d-box"><span>銀行現金</span><strong>${fmtMoney(sel.cashBank)}</strong></div>
          <div class="nw-d-box"><span>台股 ETF</span><strong>${fmtMoney(sel.etf)}</strong></div>
          <div class="nw-d-box"><span>負債待繳</span><strong style="color:var(--expense)">${fmtMoney(sel.debt)}</strong></div>
        </div>`;
    }

    if (listBox) {
      const rev = [...series].reverse();
      listBox.innerHTML = rev.map(s => `
        <div class="nw-hist-row ${s.ym === nwSelectedYm ? 'active' : ''}" onclick="selectNwMonth('${s.ym}')">
          <div style="display:flex;align-items:center;gap:6px;">
            <strong style="font-size:13px;">${s.ym}</strong>
            <span class="badge ${s.isEstimated ? 'amber' : 'green'}">${s.isEstimated ? '推算' : '實測'}</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <strong style="font-variant-numeric:tabular-nums;">${fmtMoney(s.netWorth)}</strong>
            <button type="button" class="mini-btn edit" onclick="event.stopPropagation();openNwSnapshotModal('${s.ym}')">改</button>
          </div>
        </div>`).join('');
    }
  }

  function recordCurrentNwSnapshot() {
    ensureAutoMonthlySnapshot(false);
    nwSelectedYm = currentYmKey();
    renderNetWorthTrend();
    showToast(`📸 已記錄 ${nwSelectedYm} 淨資產實測快照並同步雲端！`);
  }

  function openNwSnapshotModal(prefillYm = '') {
    const ym = prefillYm || currentYmKey();
    const existing = (netWorthSnapshots || []).find(s => s.ym === ym);
    const live = calcLiveNetWorthBreakdown();
    document.getElementById('nwSnapYm').value = ym;
    document.getElementById('nwSnapCash').value = existing ? existing.cashBank : (ym === currentYmKey() ? live.cashBank : '');
    document.getElementById('nwSnapEtf').value = existing ? existing.etf : (ym === currentYmKey() ? live.etf : '0');
    document.getElementById('nwSnapDebt').value = existing ? existing.debt : (ym === currentYmKey() ? live.debt : '0');
    document.getElementById('nwSnapDelBtn').style.display = existing ? 'block' : 'none';
    updateNwModalPreview();
    document.getElementById('nwSnapshotModal').classList.add('open');
  }

  function closeNwSnapshotModal() {
    document.getElementById('nwSnapshotModal').classList.remove('open');
  }

  function updateNwModalPreview() {
    const cash = parseFloat(document.getElementById('nwSnapCash')?.value) || 0;
    const etf = parseFloat(document.getElementById('nwSnapEtf')?.value) || 0;
    const debt = parseFloat(document.getElementById('nwSnapDebt')?.value) || 0;
    const el = document.getElementById('nwSnapPreviewVal');
    if (el) el.textContent = fmtMoney(Math.round(cash + etf - debt));
  }

  function saveNwSnapshotModal() {
    const ym = (document.getElementById('nwSnapYm').value || '').trim();
    if (!/^\d{4}-\d{2}$/.test(ym)) { showToast('請選擇正確的月份'); return; }
    const cashBank = Math.round(parseFloat(document.getElementById('nwSnapCash').value) || 0);
    const etf = Math.round(parseFloat(document.getElementById('nwSnapEtf').value) || 0);
    const debt = Math.round(parseFloat(document.getElementById('nwSnapDebt').value) || 0);
    const netWorth = cashBank + etf - debt;

    const idx = netWorthSnapshots.findIndex(s => s.ym === ym);
    const entry = { ym, cashBank, etf, debt, netWorth, source: 'manual', updatedAt: Date.now() };
    if (idx >= 0) netWorthSnapshots[idx] = entry;
    else netWorthSnapshots.push(entry);
    netWorthSnapshots.sort((a, b) => a.ym.localeCompare(b.ym));

    nwSelectedYm = ym;
    saveAllData(true);
    closeNwSnapshotModal();
    renderNetWorthTrend();
    showToast(`✅ 已儲存 ${ym} 淨資產快照（${fmtMoney(netWorth)}）`);
  }

  function deleteNwSnapshotModal() {
    const ym = (document.getElementById('nwSnapYm').value || '').trim();
    netWorthSnapshots = netWorthSnapshots.filter(s => s.ym !== ym);
    saveAllData(true);
    closeNwSnapshotModal();
    renderNetWorthTrend();
    showToast(`已刪除 ${ym} 手動快照（將恢復流水推算）`);
  }

  // ==================== 7. ✨ 年度財務總回顧 (Annual Financial Wrapped) ====================
  function computeAnnualData(year) {
    const yearTxs = (transactions || []).filter(t => {
      const d = parseLocalDate(t.date);
      return d && d.getFullYear() === year;
    });
    const expTxs = yearTxs.filter(t => t.type === 'expense');
    const incTxs = yearTxs.filter(t => t.type === 'income');

    const totalExp = expTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
    const totalInc = incTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
    const netSave = totalInc - totalExp;
    const saveRate = totalInc > 0 ? Math.round((netSave / totalInc) * 100) : 0;
    const activeDays = new Set(yearTxs.map(t => t.date).filter(Boolean)).size;

    const monthly = Array.from({ length: 12 }, (_, m) => ({ m: m + 1, inc: 0, exp: 0 }));
    yearTxs.forEach(t => {
      const d = parseLocalDate(t.date);
      if (!d) return;
      const idx = d.getMonth();
      if (t.type === 'income') monthly[idx].inc += Number(t.amount || 0);
      else if (t.type === 'expense') monthly[idx].exp += Number(t.amount || 0);
    });
    const activeExpMonths = monthly.filter(m => m.exp > 0);
    const peakMonth = activeExpMonths.length ? activeExpMonths.reduce((a, b) => b.exp > a.exp ? b : a) : null;
    const frugalMonth = activeExpMonths.length > 1 ? activeExpMonths.reduce((a, b) => b.exp < a.exp ? b : a) : null;
    const maxTx = expTxs.length ? expTxs.reduce((a, b) => Number(b.amount || 0) > Number(a.amount || 0) ? b : a) : null;

    const catMap = {};
    expTxs.forEach(t => {
      const k = t.category || '其他';
      catMap[k] = (catMap[k] || 0) + Number(t.amount || 0);
    });
    const topCats = Object.entries(catMap)
      .map(([id, amt]) => ({ id, amt, pct: totalExp > 0 ? Math.round((amt / totalExp) * 100) : 0, meta: getCatMeta('expense', id) }))
      .sort((a, b) => b.amt - a.amt)
      .slice(0, 5);

    const merMap = {};
    expTxs.forEach(t => {
      const raw = String(t.title || t.subcat || t.category || '').replace(/\s*\(\d+\/\d+期\)$/, '').trim();
      if (!raw) return;
      if (!merMap[raw]) merMap[raw] = { name: raw, count: 0, total: 0, cat: t.category || '其他' };
      merMap[raw].count++;
      merMap[raw].total += Number(t.amount || 0);
    });
    const topByFreq = Object.values(merMap).sort((a, b) => b.count - a.count || b.total - a.total).slice(0, 5);
    const topBySpend = Object.values(merMap).sort((a, b) => b.total - a.total).slice(0, 5);

    const etfStats = calcTotalEtfStats();
    const hasEtf = etfStats.items && etfStats.items.length > 0;
    const yearSnaps = (netWorthSnapshots || []).filter(s => s.ym.startsWith(`${year}-`)).sort((a, b) => a.ym.localeCompare(b.ym));
    const nwGrowth = yearSnaps.length >= 2 ? (yearSnaps[yearSnaps.length - 1].netWorth - yearSnaps[0].netWorth) : null;

    let persona = { badge: '🌱 記帳新芽', desc: '開始記錄每一筆花費，就是掌握財富的第一步！' };
    if (yearTxs.length >= 10) {
      if (saveRate >= 35) persona = { badge: '💎 穩健存錢王', desc: `全年存下 ${saveRate}% 收入，理財紀律連橘豚都佩服！` };
      else if (hasEtf && etfStats.totalNetVal >= 50000) persona = { badge: '📈 複利投資家', desc: '邊記帳邊累積資產，讓複利替你默默加班！' };
      else if (topCats[0] && topCats[0].id === '飲食' && topCats[0].pct >= 38) persona = { badge: '🍔 美食鑑賞家', desc: '吃好喝好是人生動力，每一口美味都有紀錄！' };
      else if (topCats[0] && topCats[0].id === '購物' && topCats[0].pct >= 35) persona = { badge: '🛍️ 質感生活家', desc: '懂得挑選喜歡的好物，新的一年一起把預算守更穩！' };
      else if (activeDays >= 60) persona = { badge: '🔥 記帳自律達人', desc: `全年共有 ${activeDays} 天留下足跡，超強財務掌控力！` };
      else persona = { badge: '🍊 橘豚理財夥伴', desc: '穩定記錄日常點滴，對每分錢的去向瞭若指掌！' };
    }

    const streak = calcLoggingStreak();
    return {
      year, txCount: yearTxs.length, totalExp, totalInc, netSave, saveRate, activeDays,
      monthly, peakMonth, frugalMonth, maxTx, topCats, topByFreq, topBySpend,
      etfStats, hasEtf, nwGrowth, persona, streak
    };
  }

  function shiftAnnualYear(delta) {
    annualYear += delta;
    renderAnnualWrapped();
  }

  function setAnnualMerchantTab(tab) {
    annualMerchantTab = (tab === 'spend') ? 'spend' : 'freq';
    renderAnnualWrapped();
  }

  function renderAnnualWrapped() {
    const lbl = document.getElementById('annualYearLabel');
    if (lbl) lbl.textContent = `${annualYear} 年`;
    const body = document.getElementById('annualWrappedContainer');
    if (!body) return;

    const d = computeAnnualData(annualYear);
    if (!d.txCount) {
      body.innerHTML = `
        <div class="card empty-state" style="padding:28px 16px;">
          <div style="font-size:32px;margin-bottom:6px;">✨</div>
          <div style="font-size:15px;font-weight:800;color:var(--text);">${annualYear} 年尚無記帳紀錄</div>
          <div style="font-size:12px;color:var(--text-sec);margin-top:4px;">可切換上方年份查看其他年度，或開始記下第一筆明細！</div>
        </div>`;
      return;
    }

    const cnyOn = (window.MilkFrogUI && MilkFrogUI.isCnyActive) ? MilkFrogUI.isCnyActive() : false;
    const avSrc = cnyOn ? './assets/capybara-cny-avatar.png?v=2.6.4' : './assets/capybara-avatar.png?v=2.6.4';

    const maxM = Math.max(1000, ...d.monthly.flatMap(m => [m.inc, m.exp]));
    const barsSvg = d.monthly.map((m, i) => {
      const x = i * 28 + 6;
      const hInc = Math.round((m.inc / maxM) * 76);
      const hExp = Math.round((m.exp / maxM) * 76);
      const isPeak = d.peakMonth && d.peakMonth.m === m.m;
      return `
        <rect x="${x}" y="${84 - hInc}" width="9" height="${Math.max(2, hInc)}" rx="3" fill="var(--income)" opacity="0.82" />
        <rect x="${x + 10}" y="${84 - hExp}" width="9" height="${Math.max(2, hExp)}" rx="3" fill="${isPeak ? 'var(--expense)' : 'var(--accent)'}" opacity="${isPeak ? '1' : '0.82'}" />
        <text x="${x + 9}" y="99" text-anchor="middle" fill="${isPeak ? 'var(--expense)' : 'var(--text-sec)'}" font-size="8.5" font-weight="${isPeak ? '800' : '600'}">${m.m}月</text>`;
    }).join('');

    const catsHtml = d.topCats.map((c, idx) => `
      <div class="an-cat-row">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:4px;">
          <span><strong>#${idx + 1}</strong> ${c.meta.emoji} ${escapeHtml(c.id)}</span>
          <strong style="font-variant-numeric:tabular-nums;">${fmtMoney(c.amt)} <span style="color:var(--text-sec);font-weight:600;">(${c.pct}%)</span></strong>
        </div>
        <div class="an-cat-track"><div class="an-cat-fill" style="width:${Math.max(4, c.pct)}%;background:${c.meta.color}"></div></div>
      </div>`).join('');

    const mList = annualMerchantTab === 'spend' ? d.topBySpend : d.topByFreq;
    const merHtml = mList.length ? mList.map((m, idx) => `
      <div class="an-mer-row">
        <span class="an-mer-rank">${idx + 1}</span>
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(m.name)}</div>
          <div style="font-size:11px;color:var(--text-sec);">${escapeHtml(m.cat)} · 光顧 ${m.count} 次</div>
        </div>
        <strong style="font-size:13.5px;color:var(--expense);font-variant-numeric:tabular-nums;">${fmtMoney(m.total)}</strong>
      </div>`).join('') : '<div class="empty-state" style="padding:10px;">尚無店家紀錄</div>';

    const etfCardHtml = d.hasEtf ? `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">📈 投資與資產成績單</h2>
          <span class="badge ${d.etfStats.totalPnl >= 0 ? 'green' : 'red'}">${d.etfStats.totalRoi >= 0 ? '+' : ''}${d.etfStats.totalRoi.toFixed(1)}%</span>
        </div>
        <div class="an-kpi-grid">
          <div class="an-kpi-box"><span>台股/ETF 淨值</span><strong>${fmtMoney(d.etfStats.totalNetVal)}</strong></div>
          <div class="an-kpi-box"><span>未實現損益</span><strong style="color:${d.etfStats.totalPnl >= 0 ? 'var(--tw-up)' : 'var(--tw-down)'}">${fmtMoney(d.etfStats.totalPnl, true)}</strong></div>
          <div class="an-kpi-box"><span>累計已領配息</span><strong style="color:var(--income)">${fmtMoney(d.etfStats.totalDiv)}</strong></div>
        </div>
      </div>` : '';

    body.innerHTML = `
      <div class="card an-hero-card">
        <div class="an-hero-top">
          <img src="${avSrc}" alt="橘豚" class="an-hero-avatar" />
          <div style="flex:1;min-width:0;">
            <span class="badge green" style="margin-bottom:4px;">${d.persona.badge}</span>
            <div style="font-size:17px;font-weight:900;color:var(--hero-text);">${d.year} 年度財務總回顧</div>
            <div style="font-size:11.5px;color:var(--text-sec);margin-top:2px;line-height:1.4;">${d.persona.desc}</div>
          </div>
        </div>

        <div class="an-kpi-grid" style="margin-top:10px;">
          <div class="an-kpi-box"><span>全年總收入</span><strong style="color:var(--income)">${fmtMoney(d.totalInc)}</strong></div>
          <div class="an-kpi-box"><span>全年總支出</span><strong style="color:var(--expense)">${fmtMoney(d.totalExp)}</strong></div>
          <div class="an-kpi-box"><span>年度淨儲蓄</span><strong style="color:${d.netSave >= 0 ? 'var(--income)' : 'var(--expense)'}">${fmtMoney(d.netSave, true)}</strong></div>
        </div>

        <div class="an-meta-pills">
          <span>💰 儲蓄率 <strong>${d.saveRate}%</strong></span>
          <span>📝 記帳 <strong>${d.txCount} 筆</strong></span>
          <span>📅 活躍 <strong>${d.activeDays} 天</strong></span>
          <span>🔥 最長連續 <strong>${d.streak.longest} 天</strong></span>
        </div>

        <div class="btn-row" style="margin-top:12px;">
          <button type="button" class="btn btn-soft" style="min-height:38px;font-size:12.5px;" onclick="copyAnnualWrappedText()">📋 複製年度回顧</button>
          <button type="button" class="btn btn-primary" style="min-height:38px;font-size:12.5px;" onclick="downloadAnnualWrappedPoster()">🖼️ 下載回顧圖卡</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">📊 12 個月收支節奏</h2>
          <span style="font-size:11px;color:var(--text-sec);">綠收 / 紅支</span>
        </div>
        <svg viewBox="0 0 344 106" width="100%" height="114">${barsSvg}</svg>
        <div class="an-extremes-grid">
          ${d.peakMonth ? `<div class="an-ext-box"><span>🔥 最會花月份</span><strong>${d.peakMonth.m} 月 · ${fmtMoney(d.peakMonth.exp)}</strong></div>` : ''}
          ${d.frugalMonth ? `<div class="an-ext-box"><span>🌿 最省錢月份</span><strong>${d.frugalMonth.m} 月 · ${fmtMoney(d.frugalMonth.exp)}</strong></div>` : ''}
          ${d.maxTx ? `<div class="an-ext-box" style="grid-column:span 2;"><span>🏆 年度單筆最大開銷</span><strong>${escapeHtml(d.maxTx.title || d.maxTx.category)} · ${fmtMoney(d.maxTx.amount)} (${d.maxTx.date})</strong></div>` : ''}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">🧬 消費 DNA · Top 5 分類</h2>
        </div>
        ${catsHtml || '<div class="empty-state">尚無支出分類</div>'}
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">🏪 年度店家排行榜</h2>
          <div style="display:flex;gap:5px;">
            <button type="button" class="chip ${annualMerchantTab === 'freq' ? 'active' : ''}" style="padding:4px 9px;font-size:11px;" onclick="setAnnualMerchantTab('freq')">🔥 最常去</button>
            <button type="button" class="chip ${annualMerchantTab === 'spend' ? 'active' : ''}" style="padding:4px 9px;font-size:11px;" onclick="setAnnualMerchantTab('spend')">💸 最燒錢</button>
          </div>
        </div>
        ${merHtml}
      </div>

      ${etfCardHtml}
    `;
  }

  function copyAnnualWrappedText() {
    const d = computeAnnualData(annualYear);
    if (!d.txCount) { showToast('該年度尚無紀錄可複製'); return; }
    const topCatLine = d.topCats[0] ? `${d.topCats[0].meta.emoji} ${d.topCats[0].id}（${fmtMoneyRaw(d.topCats[0].amt)} · ${d.topCats[0].pct}%）` : '無';
    const topMerLine = d.topByFreq[0] ? `${d.topByFreq[0].name}（光顧 ${d.topByFreq[0].count} 次）` : '無';
    const lines = [
      `🍊 橘豚記帳 · ${d.year} 年度財務回顧`,
      `🏆 年度稱號：${d.persona.badge}`,
      `━━━━━━━━━━━━━━`,
      `💰 全年收入：${fmtMoneyRaw(d.totalInc)}`,
      `💸 全年支出：${fmtMoneyRaw(d.totalExp)}`,
      `🏦 年度淨儲蓄：${fmtMoneyRaw(d.netSave, true)}（儲蓄率 ${d.saveRate}%）`,
      `📝 全年記帳：${d.txCount} 筆 · 活躍 ${d.activeDays} 天 · 最長連續 ${d.streak.longest} 天`,
      `🥇 最大支出分類：${topCatLine}`,
      `🔥 最常光顧店家：${topMerLine}`
    ];
    if (d.hasEtf) {
      lines.push(`📈 台股/ETF 淨值：${fmtMoneyRaw(d.etfStats.totalNetVal)}（報酬 ${d.etfStats.totalRoi >= 0 ? '+' : ''}${d.etfStats.totalRoi.toFixed(1)}%）`);
    }
    const text = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('📋 已複製年度回顧文案，可直接貼到 LINE！')).catch(() => showToast('複製失敗，請手動截圖'));
    } else {
      showToast('已產生摘要，請使用圖卡下載');
    }
  }

  function downloadAnnualWrappedPoster() {
    const d = computeAnnualData(annualYear);
    if (!d.txCount) { showToast('該年度尚無紀錄可輸出圖卡'); return; }
    const W = 900, H = 1400;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const cny = (window.MilkFrogUI && MilkFrogUI.isCnyActive) ? MilkFrogUI.isCnyActive() : false;

    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    if (cny) {
      bgGrad.addColorStop(0, '#FFFDF8');
      bgGrad.addColorStop(0.55, '#FFF2DC');
      bgGrad.addColorStop(1, '#FCE0C2');
    } else {
      bgGrad.addColorStop(0, '#FFFDF8');
      bgGrad.addColorStop(0.55, '#FFF6DE');
      bgGrad.addColorStop(1, '#FBE8BD');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const accent = cny ? '#C83E32' : '#D97824';
    const textDark = '#33261E';
    const textSec = '#7E6A5A';

    function roundRect(x, y, w, h, r, fill, stroke) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
    }

    ctx.fillStyle = accent;
    ctx.font = 'bold 28px -apple-system, "PingFang TC", sans-serif';
    ctx.fillText(cny ? '🧧 橘豚記帳 · 新春年度財務回顧' : '✨ 橘豚記帳 · 年度財務回顧', 60, 96);

    ctx.fillStyle = textDark;
    ctx.font = '900 66px -apple-system, "PingFang TC", sans-serif';
    ctx.fillText(`${d.year} WRAPPED`, 60, 178);

    roundRect(60, 206, 320, 52, 26, accent);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px -apple-system, "PingFang TC", sans-serif';
    ctx.fillText(d.persona.badge, 90, 241);

    roundRect(60, 310, 780, 250, 30, 'rgba(255,255,255,0.88)', 'rgba(180,120,60,0.22)');
    const kpis = [
      { lbl: '全年總收入', val: fmtMoneyRaw(d.totalInc), col: '#3E8654' },
      { lbl: '全年總支出', val: fmtMoneyRaw(d.totalExp), col: '#C84C42' },
      { lbl: '年度淨儲蓄', val: fmtMoneyRaw(d.netSave, true), col: d.netSave >= 0 ? '#3E8654' : '#C84C42' }
    ];
    kpis.forEach((k, idx) => {
      const kx = 96 + idx * 252;
      ctx.fillStyle = textSec;
      ctx.font = 'bold 22px -apple-system, "PingFang TC", sans-serif';
      ctx.fillText(k.lbl, kx, 372);
      ctx.fillStyle = k.col;
      ctx.font = '900 38px -apple-system, "PingFang TC", sans-serif';
      ctx.fillText(k.val, kx, 430);
    });
    ctx.fillStyle = textSec;
    ctx.font = 'bold 22px -apple-system, "PingFang TC", sans-serif';
    ctx.fillText(`儲蓄率 ${d.saveRate}%   ·   記帳 ${d.txCount} 筆   ·   活躍 ${d.activeDays} 天   ·   最長連續 ${d.streak.longest} 天`, 96, 515);

    roundRect(60, 596, 780, 370, 30, 'rgba(255,255,255,0.88)', 'rgba(180,120,60,0.22)');
    ctx.fillStyle = textDark;
    ctx.font = '900 28px -apple-system, "PingFang TC", sans-serif';
    ctx.fillText('🧬 消費 DNA · Top 5 支出分類', 96, 656);
    d.topCats.slice(0, 5).forEach((c, i) => {
      const y = 710 + i * 52;
      ctx.fillStyle = textDark;
      ctx.font = 'bold 23px -apple-system, "PingFang TC", sans-serif';
      ctx.fillText(`#${i + 1}  ${c.meta.emoji} ${c.id}`, 96, y);
      ctx.textAlign = 'right';
      ctx.fillText(`${fmtMoneyRaw(c.amt)} (${c.pct}%)`, 804, y);
      ctx.textAlign = 'left';
      roundRect(96, y + 12, 708, 12, 6, 'rgba(160,120,80,0.14)');
      roundRect(96, y + 12, Math.max(24, Math.round(708 * (c.pct / 100))), 12, 6, c.meta.color || accent);
    });

    roundRect(60, 1000, 780, 260, 30, 'rgba(255,255,255,0.88)', 'rgba(180,120,60,0.22)');
    ctx.fillStyle = textDark;
    ctx.font = '900 28px -apple-system, "PingFang TC", sans-serif';
    ctx.fillText('🏆 年度亮點紀錄', 96, 1058);
    ctx.font = 'bold 23px -apple-system, "PingFang TC", sans-serif';
    ctx.fillStyle = textSec;
    const hLines = [];
    if (d.peakMonth) hLines.push(`🔥 最會花月份：${d.peakMonth.m} 月（${fmtMoneyRaw(d.peakMonth.exp)}）`);
    if (d.topByFreq[0]) hLines.push(`🏪 最常光顧：${d.topByFreq[0].name}（${d.topByFreq[0].count} 次 · ${fmtMoneyRaw(d.topByFreq[0].total)}）`);
    if (d.maxTx) hLines.push(`💸 單筆最大開銷：${d.maxTx.title || d.maxTx.category}（${fmtMoneyRaw(d.maxTx.amount)}）`);
    if (d.hasEtf) hLines.push(`📈 台股/ETF 淨值：${fmtMoneyRaw(d.etfStats.totalNetVal)}（報酬 ${d.etfStats.totalRoi >= 0 ? '+' : ''}${d.etfStats.totalRoi.toFixed(1)}%）`);
    hLines.slice(0, 4).forEach((ln, i) => {
      ctx.fillText(ln, 96, 1112 + i * 40);
    });

    ctx.fillStyle = textSec;
    ctx.font = 'bold 20px -apple-system, "PingFang TC", sans-serif';
    ctx.fillText('JuTun · 橘豚記帳', 60, 1340);

    const finalizeDownload = () => {
      const url = canvas.toDataURL('image/png');
      _lastWrappedPosterUrl = url;
      _lastWrappedPosterName = `JuTun_Wrapped_${d.year}.png`;
      const imgEl = document.getElementById('wrappedPosterPreviewImg');
      const titleEl = document.getElementById('wrappedPosterModalTitle');
      const modal = document.getElementById('wrappedPosterModal');
      if (imgEl && modal) {
        imgEl.src = url;
        if (titleEl) titleEl.textContent = `🖼️ ${d.year} 年度回顧圖卡（PNG 圖片）`;
        modal.classList.add('open');
        showToast(`🖼️ ${d.year} 回顧圖卡已產生！點下方「儲存到相簿」或長按圖片即可保存`);
        return;
      }
      saveAnnualWrappedPosterFile();
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(650, 74, 190, 190, 38);
      ctx.clip();
      ctx.drawImage(img, 650, 74, 190, 190);
      ctx.restore();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(650, 74, 190, 190, 38);
      ctx.stroke();
      finalizeDownload();
    };
    img.onerror = finalizeDownload;
    img.src = cny ? './assets/capybara-cny-avatar.png?v=2.6.4' : './assets/capybara-avatar.png?v=2.6.4';
  }

  let _lastWrappedPosterUrl = '';
  let _lastWrappedPosterName = 'JuTun_Wrapped.png';

  function closeWrappedPosterModal() {
    document.getElementById('wrappedPosterModal')?.classList.remove('open');
  }

  function dataUrlToPngBlob_(dataUrl) {
    const parts = dataUrl.split(',');
    const bin = atob(parts[1] || '');
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: 'image/png' });
  }

  async function shareAnnualWrappedPoster() {
    if (!_lastWrappedPosterUrl) { showToast('請先產生年度回顧圖卡'); return; }
    try {
      const blob = dataUrlToPngBlob_(_lastWrappedPosterUrl);
      const file = new File([blob], _lastWrappedPosterName, { type: 'image/png' });
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({
          files: [file],
          title: '橘豚記帳 · 年度財務回顧圖卡'
        });
        showToast('✅ 已開啟系統分享面板（可選「儲存影像」存到相簿）！');
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    saveAnnualWrappedPosterFile();
  }

  function saveAnnualWrappedPosterFile() {
    if (!_lastWrappedPosterUrl) { showToast('請先產生年度回顧圖卡'); return; }
    try {
      const blob = dataUrlToPngBlob_(_lastWrappedPosterUrl);
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = _lastWrappedPosterName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objUrl), 4000);
      const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      showToast(isIOS
        ? '📁 已送出 PNG 下載（若要直接存進相簿，請點左側「📤 儲存到相簿」或長按圖片）'
        : `🖼️ 已下載 ${_lastWrappedPosterName}！`);
    } catch {
      showToast('請長按上方圖片並選擇「加入照片」即可保存！');
    }
  }

  function openNetWorthTrendShortcut() {
    switchTab('reports');
    switchReportSub('networth');
  }

  function openAnnualWrappedShortcut() {
    switchTab('reports');
    switchReportSub('annual');
  }

  global.AppInsights = {
    calcLoggingStreak,
    renderStreakUI,
    calcSamePeriodCompare,
    renderSamePeriodCompareBox,
    calcFixedMonthlyObligations,
    renderFixedExpenseRadar,
    renderCardDueBanner,
    findPossibleDuplicateTx,
    renderNetWorthTrend,
    renderAnnualWrapped,
    ensureAutoMonthlySnapshot
  };
  global.setNwRange = setNwRange;
  global.selectNwMonth = selectNwMonth;
  global.recordCurrentNwSnapshot = recordCurrentNwSnapshot;
  global.openNwSnapshotModal = openNwSnapshotModal;
  global.closeNwSnapshotModal = closeNwSnapshotModal;
  global.updateNwModalPreview = updateNwModalPreview;
  global.saveNwSnapshotModal = saveNwSnapshotModal;
  global.deleteNwSnapshotModal = deleteNwSnapshotModal;
  global.shiftAnnualYear = shiftAnnualYear;
  global.setAnnualMerchantTab = setAnnualMerchantTab;
  global.copyAnnualWrappedText = copyAnnualWrappedText;
  global.downloadAnnualWrappedPoster = downloadAnnualWrappedPoster;
  global.closeWrappedPosterModal = closeWrappedPosterModal;
  global.shareAnnualWrappedPoster = shareAnnualWrappedPoster;
  global.saveAnnualWrappedPosterFile = saveAnnualWrappedPosterFile;
  global.openNetWorthTrendShortcut = openNetWorthTrendShortcut;
  global.openAnnualWrappedShortcut = openAnnualWrappedShortcut;
})(window);
