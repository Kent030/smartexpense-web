// SmartExpense Pro v21.0 — Ledger, Calendar, Bills, Accounts, ETF & Reports
    // ==================== v19.6 UNIVERSAL BILLS, VARIABLE UTILITIES & UPCOMING ALERTS ====================
    const REC_FREQ_META = {
      monthly:   { label: '每月',   perYear: 12 },
      bimonthly: { label: '雙月',   perYear: 6  },
      quarterly: { label: '每季',   perYear: 4  },
      yearly:    { label: '每年',   perYear: 1  },
      weekly:    { label: '每週',   perYear: 52 }
    };
    const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

    function isRuleActiveInMonth(rule, year, month1to12) {
      const freq = rule.freq || 'monthly';
      if (freq === 'monthly' || freq === 'weekly') return true;
      const anchor = Math.min(12, Math.max(1, parseInt(rule.anchorMonth || 1, 10) || 1));
      if (freq === 'bimonthly') return ((month1to12 - anchor) % 2 + 2) % 2 === 0;
      if (freq === 'quarterly') return ((month1to12 - anchor) % 3 + 3) % 3 === 0;
      if (freq === 'yearly') return month1to12 === anchor;
      return true;
    }

    function getRulePeriodKeyAndDate(rule, refDate = new Date()) {
      const freq = rule.freq || 'monthly';
      const y = refDate.getFullYear(), m = refDate.getMonth() + 1;
      if (freq === 'weekly') {
        const wd = Math.min(6, Math.max(0, parseInt(rule.weekday ?? 1, 10) || 0));
        const curWd = refDate.getDay();
        const diffToTarget = wd - curWd;
        const dt = new Date(y, refDate.getMonth(), refDate.getDate() + diffToTarget);
        const ds = formatDateYMD(dt);
        return { periodKey: ds, dueDateStr: ds, dueDateObj: dt, activeThisMonth: true };
      }
      const dueDay = Math.min(28, Math.max(1, parseInt(rule.dayOfMonth || 1, 10) || 1));
      if (!isRuleActiveInMonth(rule, y, m)) {
        return { periodKey: '', dueDateStr: '', dueDateObj: null, activeThisMonth: false };
      }
      const ym = `${y}-${String(m).padStart(2, '0')}`;
      const ds = `${ym}-${String(dueDay).padStart(2, '0')}`;
      return { periodKey: ym, dueDateStr: ds, dueDateObj: new Date(y, m - 1, dueDay), activeThisMonth: true };
    }

    function isRecurringRuleSettledForPeriod(rule, periodKey) {
      if (!periodKey) return true;
      const docId = `rec_${rule.id}_${periodKey}`;
      if (transactions.some(t => t.id === docId)) return true;
      if (rule.lastPaidPeriod === periodKey) return true;
      if (dismissedBillKeys[`rec:${rule.id}:${periodKey}`]) return true;
      return false;
    }

    function runDueRecurring(manual = false) {
      if (!recurringRules.length) {
        if (manual) showToast('尚未設定任何帳單或訂閱規則');
        return;
      }
      const now = new Date();
      const todayS = todayStr();
      let posted = 0;

      recurringRules.forEach(rule => {
        if (rule.billMode === 'variable') return;
        const info = getRulePeriodKeyAndDate(rule, now);
        if (!info.activeThisMonth || !info.dueDateStr) return;
        if (rule.startAfterDate && info.dueDateStr <= rule.startAfterDate) return;
        if (todayS >= info.dueDateStr && !isRecurringRuleSettledForPeriod(rule, info.periodKey)) {
          const docId = `rec_${rule.id}_${info.periodKey}`;
          const tx = {
            id: docId,
            type: rule.type || 'expense',
            amount: Number(rule.amount || 0),
            category: rule.category || (rule.type === 'income' ? '薪資' : '居家'),
            subcat: '固定扣款',
            title: rule.title,
            accountId: rule.accountId || accounts[0].id,
            date: info.dueDateStr,
            status: 'confirmed',
            source: 'recurring',
            tags: ['固定扣款'],
            note: `全能帳單自動入帳（${(REC_FREQ_META[rule.freq || 'monthly'] || REC_FREQ_META.monthly).label}）`,
            photo: '',
            updatedAt: Date.now()
          };
          transactions.unshift(tx);
          rule.lastPaidPeriod = info.periodKey;
          syncTxUpsertToCloud(tx);
          posted++;
        }
      });

      if (posted > 0) {
        saveAllData(true);
        renderAll();
        showToast(`🔁 已自動入帳 ${posted} 筆到期固定項目！`);
      } else if (manual) {
        showToast('目前沒有待自動入帳的固定項目（浮動帳單請於首頁待繳卡填實繳）');
      }
    }

    function populateRecCategoryOptions(selectedCat = '') {
      const type = document.getElementById('recType')?.value || 'expense';
      const catSel = document.getElementById('recCategory');
      if (!catSel) return;
      const cats = getAllCats(type);
      catSel.innerHTML = cats.map(c => `<option value="${escapeHtml(c.id)}">${c.emoji} ${escapeHtml(c.id)}</option>`).join('');
      if (selectedCat && cats.some(c => c.id === selectedCat)) catSel.value = selectedCat;
    }

    function onRecFormModeChange() {
      const mode = document.getElementById('recBillMode')?.value || 'fixed';
      const freq = document.getElementById('recFreq')?.value || 'monthly';
      const amtLbl = document.getElementById('recAmountLabel');
      const dayLbl = document.getElementById('recDayLabel');
      const dayInp = document.getElementById('recDay');
      const anchorWrap = document.getElementById('recAnchorMonthWrap');
      const wdWrap = document.getElementById('recWeekdayWrap');

      if (amtLbl) amtLbl.textContent = mode === 'variable' ? '預估參考金額 (TWD，選填)' : '每期固定金額 (TWD) *';
      if (dayLbl && dayInp) {
        if (freq === 'weekly') {
          dayInp.parentElement.style.display = 'none';
          if (wdWrap) wdWrap.style.display = 'block';
          if (anchorWrap) anchorWrap.style.display = 'none';
        } else {
          dayInp.parentElement.style.display = 'block';
          dayLbl.textContent = freq === 'yearly' ? '該月繳費日 (1~28)' : '每月繳費 / 扣款日 (1~28)';
          if (wdWrap) wdWrap.style.display = 'none';
          if (anchorWrap) anchorWrap.style.display = (freq === 'bimonthly' || freq === 'quarterly' || freq === 'yearly') ? 'block' : 'none';
        }
      }
    }

    function openRecurringModal(editId = '') {
      const rule = editId ? recurringRules.find(r => r.id === editId) : null;
      document.getElementById('recEditId').value = rule ? rule.id : '';
      document.getElementById('recModalTitle').textContent = rule ? `✏️ 編輯「${rule.title}」` : '🔁 新增週期帳單 / 訂閱';
      document.getElementById('recSaveBtn').textContent = rule ? '儲存帳單變更' : '儲存帳單規則';
      document.getElementById('recStartNextWrap').style.display = rule ? 'none' : 'flex';

      const accSel = document.getElementById('recAccount');
      accSel.innerHTML = accounts.map(a => `<option value="${a.id}">${GROUP_META[a.group].emoji} ${escapeHtml(a.name)}</option>`).join('');

      document.getElementById('recTitle').value = rule ? rule.title : '';
      document.getElementById('recType').value = rule ? (rule.type || 'expense') : 'expense';
      document.getElementById('recBillMode').value = rule ? (rule.billMode || 'fixed') : 'fixed';
      document.getElementById('recFreq').value = rule ? (rule.freq || 'monthly') : 'monthly';
      document.getElementById('recAmount').value = rule ? (rule.amount || '') : '';
      document.getElementById('recDay').value = rule ? (rule.dayOfMonth || 15) : 15;
      document.getElementById('recAnchorMonth').value = String(rule ? (rule.anchorMonth || (new Date().getMonth() + 1)) : (new Date().getMonth() + 1));
      document.getElementById('recWeekday').value = String(rule ? (rule.weekday ?? 1) : 1);
      document.getElementById('recStartNextCycle').checked = false;

      populateRecCategoryOptions(rule ? rule.category : '');
      if (rule && rule.accountId && accounts.some(a => a.id === rule.accountId)) accSel.value = rule.accountId;
      onRecFormModeChange();
      document.getElementById('recurringModal').classList.add('open');
    }

    function openRecurringPreset(title, category, freq, billMode, estAmount) {
      openRecurringModal('');
      document.getElementById('recTitle').value = title;
      document.getElementById('recType').value = 'expense';
      document.getElementById('recFreq').value = freq;
      document.getElementById('recBillMode').value = billMode;
      document.getElementById('recAmount').value = estAmount || '';
      populateRecCategoryOptions(category);
      onRecFormModeChange();
    }

    function closeRecurringModal() { document.getElementById('recurringModal').classList.remove('open'); }

    function saveRecurringRule() {
      const editId = document.getElementById('recEditId').value;
      const title = document.getElementById('recTitle').value.trim();
      const type = document.getElementById('recType').value || 'expense';
      const billMode = document.getElementById('recBillMode').value || 'fixed';
      const freq = document.getElementById('recFreq').value || 'monthly';
      const amount = Math.max(0, parseFloat(document.getElementById('recAmount').value) || 0);
      const dayOfMonth = Math.min(28, Math.max(1, parseInt(document.getElementById('recDay').value, 10) || 15));
      const anchorMonth = Math.min(12, Math.max(1, parseInt(document.getElementById('recAnchorMonth').value, 10) || 1));
      const weekday = Math.min(6, Math.max(0, parseInt(document.getElementById('recWeekday').value, 10) || 0));
      const category = document.getElementById('recCategory').value;
      const accountId = document.getElementById('recAccount').value;
      const startNext = document.getElementById('recStartNextCycle').checked;

      if (!title) { showToast('請輸入帳單或訂閱名稱'); return; }
      if (billMode === 'fixed' && !(amount > 0)) { showToast('固定金額模式請輸入大於 0 的金額'); return; }

      const payload = { title, type, billMode, freq, amount, dayOfMonth, anchorMonth, weekday, category, accountId };
      if (!editId && startNext) payload.startAfterDate = todayStr();

      if (editId) {
        const idx = recurringRules.findIndex(r => r.id === editId);
        if (idx >= 0) recurringRules[idx] = { ...recurringRules[idx], ...payload };
      } else {
        recurringRules.push({ id: String(Date.now()), ...payload });
      }
      saveAllData(true); closeRecurringModal();
      runDueRecurring(false); renderAll();
      showToast(editId ? `✅ 已更新帳單「${title}」` : `✅ 已新增${billMode === 'variable' ? '浮動提醒' : '自動扣款'}帳單「${title}」`);
    }

    function payRecurringBillNow(ruleId, periodKey, isVariable = false) {
      const rule = recurringRules.find(r => r.id === ruleId);
      if (!rule) return;
      let finalAmt = Number(rule.amount || 0);
      if (isVariable || !(finalAmt > 0)) {
        const raw = prompt(`請輸入本期「${rule.title}」實際繳費金額 (TWD)：`, finalAmt > 0 ? String(finalAmt) : '');
        if (raw === null) return;
        finalAmt = parseFloat(raw);
        if (!(finalAmt > 0)) { showToast('請輸入大於 0 的實繳金額'); return; }
      }
      const pKey = periodKey || todayStr().slice(0, 7);
      const docId = `rec_${rule.id}_${pKey}`;
      const acc = getAccountById(rule.accountId);
      const tx = {
        id: docId,
        type: rule.type || 'expense',
        amount: Math.round(finalAmt * 100) / 100,
        category: rule.category || (rule.type === 'income' ? '薪資' : '居家'),
        subcat: rule.billMode === 'variable' ? '帳單實繳' : '固定扣款',
        title: rule.title,
        accountId: acc.id,
        date: todayStr(),
        status: 'confirmed',
        source: 'recurring',
        tags: ['固定扣款'],
        note: rule.billMode === 'variable' ? `浮動帳單本期實繳（原預估 $${rule.amount || 0}）` : '週期帳單手動確認入帳',
        photo: '',
        updatedAt: Date.now()
      };
      if (rule.billMode === 'variable') rule.amount = Math.round(finalAmt);
      rule.lastPaidPeriod = pKey;
      const existIdx = transactions.findIndex(t => t.id === docId);
      if (existIdx >= 0) transactions[existIdx] = tx;
      else transactions.unshift(tx);
      saveAllData(true);
      syncTxUpsertToCloud(tx);
      renderAll();
      showToast(`✅ 已記錄「${rule.title}」實繳 ${fmtMoneyRaw(finalAmt)}（${acc.name}）`);
    }

    function dismissUpcomingBill(key) {
      dismissedBillKeys[key] = true;
      renderLedger();
      showToast('已暫時略過本期提醒');
    }

    function deleteRecurringRule(id) {
      if (!confirm('刪除此週期規則？（已入帳明細保留）')) return;
      recurringRules = recurringRules.filter(r => r.id !== id);
      saveAllData(true); renderAll();
    }

    function collectUpcomingBills(horizonDays = 7) {
      const now = new Date();
      const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const curYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const items = [];

      recurringRules.forEach(rule => {
        if (rule.type === 'income') return;
        const probes = (rule.freq === 'weekly') ? [now] : [now, new Date(now.getFullYear(), now.getMonth() + 1, 1)];
        for (const pDate of probes) {
          const info = getRulePeriodKeyAndDate(rule, pDate);
          if (!info.activeThisMonth || !info.dueDateObj) continue;
          if (rule.startAfterDate && info.dueDateStr <= rule.startAfterDate) continue;
          if (isRecurringRuleSettledForPeriod(rule, info.periodKey)) continue;
          const diffDays = Math.round((info.dueDateObj - todayMidnight) / 86400000);
          const isOverdueThisMonth = diffDays < 0 && info.dueDateStr.startsWith(curYm);
          if (isOverdueThisMonth || (diffDays >= 0 && diffDays <= horizonDays)) {
            items.push({
              kind: 'recurring',
              key: `rec:${rule.id}:${info.periodKey}`,
              ruleId: rule.id,
              periodKey: info.periodKey,
              isVariable: rule.billMode === 'variable',
              title: rule.title,
              sub: `${rule.billMode === 'variable' ? '浮動帳單' : '固定帳單'} · ${getAccountById(rule.accountId).name}`,
              amount: Number(rule.amount || 0),
              dueDateStr: info.dueDateStr,
              diffDays
            });
            break;
          }
        }
      });

      loans.forEach(l => {
        if (l.paidMonths >= l.totalMonths || !l.dueDay) return;
        const paidThisMonth = transactions.some(t =>
          (t.id || '').startsWith('lpay_') && (t.date || '').startsWith(curYm) && (t.title || '').includes(l.name)
        );
        if (paidThisMonth) return;
        const m = calcLoanMetrics(l);
        const dueDay = Math.min(28, Math.max(1, parseInt(l.dueDay, 10)));
        const probes = [new Date(now.getFullYear(), now.getMonth(), dueDay), new Date(now.getFullYear(), now.getMonth() + 1, dueDay)];
        for (const dt of probes) {
          const diffDays = Math.round((dt - todayMidnight) / 86400000);
          const ds = formatDateYMD(dt);
          const k = `loan:${l.id}:${ds.slice(0, 7)}`;
          if (dismissedBillKeys[k]) continue;
          const isOverdueThisMonth = diffDays < 0 && ds.startsWith(curYm);
          if (isOverdueThisMonth || (diffDays >= 0 && diffDays <= horizonDays)) {
            const chMeta = LOAN_CHANNEL_META[l.channel] || LOAN_CHANNEL_META.bank_loan;
            items.push({
              kind: 'loan',
              key: k,
              loanId: l.id,
              title: `${l.name} (${l.paidMonths + 1}/${l.totalMonths}期)`,
              sub: `${chMeta.icon} ${l.provider || chMeta.label}${m.perTermFee > 0 ? ' · 含手續費 $' + m.perTermFee : ''}`,
              amount: m.monthlyOutflow,
              dueDateStr: ds,
              diffDays
            });
            break;
          }
        }
      });

      accounts.filter(a => a.group === 'credit' && Number(a.dueDay || 0) > 0).forEach(a => {
        const cc = calcCreditCardBreakdown(a.id);
        if (!(cc.currentDue > 0)) return;
        const dueDay = Math.min(28, Math.max(1, parseInt(a.dueDay, 10)));
        const probes = [new Date(now.getFullYear(), now.getMonth(), dueDay), new Date(now.getFullYear(), now.getMonth() + 1, dueDay)];
        for (const dt of probes) {
          const diffDays = Math.round((dt - todayMidnight) / 86400000);
          const ds = formatDateYMD(dt);
          const k = `cc:${a.id}:${ds.slice(0, 7)}`;
          if (dismissedBillKeys[k]) continue;
          if (diffDays >= -2 && diffDays <= horizonDays) {
            items.push({
              kind: 'credit',
              key: k,
              accId: a.id,
              title: `${a.name} 繳款截止`,
              sub: `每月 ${dueDay} 日截止 · 本期應繳`,
              amount: cc.currentDue,
              dueDateStr: ds,
              diffDays
            });
            break;
          }
        }
      });

      items.sort((a, b) => a.diffDays - b.diffDays);
      return items;
    }

    function calcUnpaidScheduledTotalThisCycle() {
      const all30 = collectUpcomingBills(30);
      return all30.reduce((s, it) => s + Number(it.amount || 0), 0);
    }

    function scrollToUpcomingBills() {
      const card = document.getElementById('upcomingBillsCard');
      if (card && card.style.display !== 'none') {
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        switchTab('tools');
        openMorePanel('recurring');
      }
    }

    function renderUpcomingBillsCard() {
      const card = document.getElementById('upcomingBillsCard');
      const listEl = document.getElementById('upcomingBillsList');
      const bdg = document.getElementById('upcomingBillsBadge');
      if (!card || !listEl) return;
      const items = collectUpcomingBills(7);
      if (!items.length) {
        card.style.display = 'none';
        return;
      }
      card.style.display = 'block';
      if (bdg) bdg.textContent = `${items.length} 筆`;
      listEl.innerHTML = items.map(it => {
        const dayTag = it.diffDays < 0
          ? `<span class="badge red">已過 ${Math.abs(it.diffDays)} 天</span>`
          : (it.diffDays === 0 ? `<span class="badge red">今天到期</span>` : `<span class="badge amber">${it.diffDays} 天後 (${it.dueDateStr.slice(5).replace('-', '/')})</span>`);
        let actionBtn = '';
        if (it.kind === 'recurring') {
          actionBtn = it.isVariable
            ? `<button type="button" class="mini-btn edit" onclick="payRecurringBillNow('${it.ruleId}','${it.periodKey}',true)">填實繳</button>`
            : `<button type="button" class="mini-btn ok" onclick="payRecurringBillNow('${it.ruleId}','${it.periodKey}',false)">✓ 入帳</button>`;
        } else if (it.kind === 'loan') {
          actionBtn = `<button type="button" class="mini-btn ok" onclick="payOneLoanTerm('${it.loanId}')">✓ 繳 1 期</button>`;
        } else {
          actionBtn = `<button type="button" class="mini-btn edit" onclick="openPayCardModal()">💳 去繳費</button>`;
        }
        return `
          <div class="upcoming-row">
            <div style="flex:1;min-width:0;">
              <div style="display:flex;align-items:center;gap:5px;min-width:0;">
                ${dayTag}
                <span style="font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(it.title)}</span>
              </div>
              <div style="font-size:11px;color:var(--text-sec);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(it.sub)}</div>
            </div>
            <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
              <strong style="font-size:13px;color:var(--expense);font-variant-numeric:tabular-nums;">${it.amount > 0 ? (it.isVariable ? '~' : '') + fmtMoney(it.amount) : '待填'}</strong>
              ${actionBtn}
              <button type="button" class="mini-btn" style="background:var(--bg-elev);color:var(--text-sec);padding:5px 7px;" onclick="dismissUpcomingBill('${escapeHtml(it.key)}')" title="略過本期">×</button>
            </div>
          </div>`;
      }).join('');
    }

    function renderRecurringList() {
      const el = document.getElementById('recurringList');
      let annualExp = 0;
      recurringRules.forEach(r => {
        if ((r.type || 'expense') === 'expense') {
          const perY = (REC_FREQ_META[r.freq || 'monthly'] || REC_FREQ_META.monthly).perYear;
          annualExp += Number(r.amount || 0) * perY;
        }
      });
      const monthlyAvg = Math.round(annualExp / 12);
      const unpaidCur = collectUpcomingBills(30).filter(x => x.kind === 'recurring').reduce((s, x) => s + Number(x.amount || 0), 0);
      const bdg = document.getElementById('recSummaryCountBadge'); if (bdg) bdg.textContent = `${recurringRules.length} 項規則`;
      const mEl = document.getElementById('recMonthlyAvgExpVal'); if (mEl) mEl.textContent = fmtMoney(monthlyAvg);
      const yEl = document.getElementById('recYearlyExpVal'); if (yEl) yEl.textContent = fmtMoney(Math.round(annualExp));
      const uEl = document.getElementById('recUnpaidMonthVal'); if (uEl) uEl.textContent = fmtMoney(unpaidCur);

      if (!el) return;
      if (!recurringRules.length) {
        el.innerHTML = '<div style="font-size:12px;color:var(--text-sec);text-align:center;padding:12px 0">尚無帳單規則，點上方快捷按鈕即可快速建立電話費／雙月電費！</div>';
        return;
      }
      const now = new Date();
      el.innerHTML = recurringRules.map(r => {
        const freq = r.freq || 'monthly';
        const fMeta = REC_FREQ_META[freq] || REC_FREQ_META.monthly;
        const isVar = r.billMode === 'variable';
        const whenTxt = freq === 'weekly'
          ? `每週${WEEKDAY_NAMES[r.weekday ?? 1]}`
          : (freq === 'yearly' ? `每年 ${r.anchorMonth || 1}/${r.dayOfMonth || 1}` : `${fMeta.label} ${r.dayOfMonth || 1} 日`);
        const info = getRulePeriodKeyAndDate(r, now);
        const settled = info.activeThisMonth ? isRecurringRuleSettledForPeriod(r, info.periodKey) : false;
        return `
          <div class="rec-row">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:5px;min-width:0;">
                <span class="badge ${isVar ? 'amber' : 'blue'}">${isVar ? '浮動' : '固定'}</span>
                <span style="font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(r.title)}</span>
              </div>
              <div style="font-size:11px;color:var(--text-sec);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${whenTxt} · ${escapeHtml(getAccountById(r.accountId).name)} · ${escapeHtml(r.category)}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
              <strong style="font-size:13.5px;color:${r.type === 'income' ? 'var(--income)' : 'var(--expense)'}">${r.type === 'income' ? '+' : '-'}${isVar && !(r.amount > 0) ? '待填' : (isVar ? '~' : '') + fmtMoney(r.amount)}</strong>
              ${(info.activeThisMonth && !settled && r.type !== 'income') ? `<button type="button" class="mini-btn ok" onclick="payRecurringBillNow('${r.id}','${info.periodKey}',${isVar})">${isVar ? '實繳' : '入帳'}</button>` : ''}
              <button type="button" class="mini-btn edit" onclick="openRecurringModal('${r.id}')">改</button>
              <button type="button" class="mini-btn del" onclick="deleteRecurringRule('${r.id}')">刪</button>
            </div>
          </div>`;
      }).join('');
    }

    // ==================== PENDING BANK INBOX ====================
    function renderPendingInbox() {
      const pending = transactions.filter(t => t.status === 'pending');
      const card = document.getElementById('pendingInboxCard');
      if (!pending.length) { card.style.display = 'none'; return; }
      card.style.display = 'block';
      document.getElementById('pendingCountNum').textContent = pending.length;
      document.getElementById('pendingInboxList').innerHTML = pending.map(tx => {
        const acc = getAccountById(tx.accountId);
        const sign = tx.type === 'income' ? '+' : '-';
        const col = tx.type === 'income' ? 'var(--income)' : 'var(--expense)';
        return `
          <div class="inbox-item">
            <div style="flex:1;min-width:0;">
              <div style="font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(tx.title || '網銀動帳')}</div>
              <div style="font-size:11px;color:var(--text-sec);margin-top:2px;">${tx.date} · <span class="acc-pill">${escapeHtml(acc.name)}</span> · ${escapeHtml(tx.category)}</div>
            </div>
            <div style="font-size:14px;font-weight:800;color:${col};font-variant-numeric:tabular-nums;">${sign}${fmtMoney(tx.amount)}</div>
            <div class="inbox-actions">
              <button class="mini-btn ok" onclick="confirmPendingTx('${tx.id}')">✓</button>
              <button class="mini-btn edit" onclick="openQuickAdd('${tx.id}')">改</button>
              <button class="mini-btn del" onclick="dismissPendingTx('${tx.id}')">✕</button>
            </div>
          </div>`;
      }).join('');
    }
    function autoRefineGenericTxCategory(tx) {
      if (!tx || tx.type === 'transfer') return;
      const isGeneric = !tx.category || tx.category === '其他' || tx.category === '其他收入';
      if (isGeneric && tx.title) {
        const hit = matchSmartCategory(tx.title, tx.type);
        if (hit) {
          tx.category = hit.category;
          tx.subcat = hit.subcat || '';
        }
      } else if (tx.title) {
        learnMerchantRule(tx.title, tx.type, tx.category, tx.subcat || '', tx.accountId || '');
      }
    }
    function confirmPendingTx(id) {
      const tx = transactions.find(t => t.id === id); if (!tx) return;
      autoRefineGenericTxCategory(tx);
      tx.status = 'confirmed'; tx.updatedAt = Date.now();
      saveAllData(true); syncTxUpsertToCloud(tx); renderAll(); showToast(`已歸檔至「${tx.category}」`);
    }
    function confirmAllPending() {
      const pending = transactions.filter(t => t.status === 'pending');
      pending.forEach(tx => { autoRefineGenericTxCategory(tx); tx.status = 'confirmed'; tx.updatedAt = Date.now(); syncTxUpsertToCloud(tx); });
      saveAllData(true); renderAll(); showToast(`已智慧歸類並確認 ${pending.length} 筆網銀動帳`);
    }
    function dismissPendingTx(id) {
      if (!confirm('確定刪除此筆自動抓到的明細？')) return;
      transactions = transactions.filter(t => t.id !== id);
      if (window.ReceiptDB && ReceiptDB.delete) ReceiptDB.delete(id);
      saveLocalOnly(); syncTxDeleteFromCloud(id); renderAll();
    }

    // ==================== TAB 1: LEDGER & CALENDAR ====================
    function setLedgerViewMode(mode) {
      ledgerViewMode = mode;
      selectedCalDate = '';
      document.getElementById('viewModeListBtn').classList.toggle('active', mode === 'list');
      document.getElementById('viewModeCalBtn').classList.toggle('active', mode === 'calendar');
      document.getElementById('calendarViewBox').style.display = mode === 'calendar' ? 'block' : 'none';
      renderLedger();
    }
    function shiftMonth(delta) {
      viewMonth += delta; selectedCalDate = '';
      if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      renderLedger(); renderReports(); renderCategoryBudgets();
    }

    function renderCalendarView(monthTx) {
      if (ledgerViewMode !== 'calendar') return;
      const firstDay = new Date(viewYear, viewMonth, 1).getDay();
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const todayKey = todayStr();

      const dayStats = {};
      monthTx.forEach(t => {
        const d = t.date;
        if (!dayStats[d]) dayStats[d] = { exp: 0, inc: 0 };
        if (t.type === 'expense') dayStats[d].exp += Number(t.amount || 0);
        if (t.type === 'income') dayStats[d].inc += Number(t.amount || 0);
      });

      const dueByDay = {};
      const addDue = (dNum, label, amt) => {
        const dClamp = Math.min(daysInMonth, Math.max(1, dNum));
        const dsKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(dClamp).padStart(2, '0')}`;
        (dueByDay[dsKey] = dueByDay[dsKey] || []).push({ label, amt });
      };
      recurringRules.forEach(r => {
        if (r.type === 'income') return;
        const freq = r.freq || 'monthly';
        if (freq === 'weekly') {
          const wd = Math.min(6, Math.max(0, parseInt(r.weekday ?? 1, 10) || 0));
          for (let d = 1; d <= daysInMonth; d++) {
            if (new Date(viewYear, viewMonth, d).getDay() === wd) addDue(d, r.title, Number(r.amount || 0));
          }
        } else if (isRuleActiveInMonth(r, viewYear, viewMonth + 1)) {
          addDue(parseInt(r.dayOfMonth || 1, 10), r.title, Number(r.amount || 0));
        }
      });
      loans.forEach(l => {
        if (l.paidMonths < l.totalMonths && l.dueDay) {
          addDue(parseInt(l.dueDay, 10), `${l.name} 分期`, calcLoanMetrics(l).monthlyOutflow);
        }
      });
      accounts.forEach(a => {
        if (a.group === 'credit' && a.dueDay) {
          addDue(parseInt(a.dueDay, 10), `${a.name} 繳款日`, calcCreditCardBreakdown(a.id).currentDue);
        }
      });

      let html = '';
      for (let i = 0; i < firstDay; i++) html += `<div></div>`;
      for (let day = 1; day <= daysInMonth; day++) {
        const ds = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const st = dayStats[ds];
        const hasDue = !!(dueByDay[ds] && dueByDay[ds].length);
        const cls = (ds === todayKey ? ' today' : '') + (ds === selectedCalDate ? ' selected' : '');
        const expText = st?.exp > 0 ? (settings.privacyMode ? '•' : '-' + Math.round(st.exp)) : '';
        const incText = st?.inc > 0 ? (settings.privacyMode ? '•' : '+' + Math.round(st.inc)) : '';
        html += `
          <div class="cal-cell${cls}" onclick="selectCalDay('${ds}')">
            ${hasDue ? '<span class="cal-due-dot" title="有預計出帳項目"></span>' : ''}
            <div class="cal-day-num">${day}</div>
            ${expText ? `<div class="cal-exp">${expText}</div>` : ''}
            ${incText ? `<div class="cal-inc">${incText}</div>` : ''}
          </div>`;
      }
      document.getElementById('calGrid').innerHTML = html;

      const bar = document.getElementById('calSelectedBar');
      if (selectedCalDate) {
        const dues = dueByDay[selectedCalDate] || [];
        const dueHtml = dues.length
          ? `<div class="cal-due-list">🔔 預計出帳：${dues.map(x => `${escapeHtml(x.label)}${x.amt > 0 ? ' (' + fmtMoney(x.amt) + ')' : ''}`).join('、')}</div>`
          : '';
        bar.style.flexWrap = 'wrap';
        bar.innerHTML = `
          <span>已篩選 <strong>${selectedCalDate}</strong> 明細</span>
          <div style="display:flex;gap:6px;">
            <button class="mini-btn edit" onclick="openQuickAddForDate('${selectedCalDate}')">＋ 這天記一筆</button>
            <button class="mini-btn del" onclick="selectedCalDate='';renderLedger()">顯示整月</button>
          </div>${dueHtml}`;
      } else {
        bar.style.flexWrap = 'nowrap';
        bar.innerHTML = `<span style="color:var(--text-sec)">點擊日期看明細 · 橘點為預計帳單／分期繳款日</span>`;
      }
    }
    function selectCalDay(ds) {
      selectedCalDate = (selectedCalDate === ds) ? '' : ds;
      renderLedger();
    }
    function openQuickAddForDate(ds) {
      openQuickAdd('', 'expense');
      document.getElementById('qaDate').value = ds;
      document.getElementById('qaDateTrf').value = ds;
      syncQaDateVisuals();
    }

    function toggleLedgerAccountFilter(fKey) {
      ledgerFilter = (ledgerFilter === fKey) ? '全部' : fKey;
      renderLedger();
    }

    function renderLedger() {
      renderPendingInbox();
      renderUpcomingBillsCard();
      renderHomeQuickStrip();
      const curCycle = getCycleDateRange(viewYear, viewMonth);
      document.getElementById('monthLabel').textContent = curCycle.label;

      const monthTx = transactions.filter(t => isTxInCycle(t, curCycle));
      const expSum = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
      const incSum = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);

      let homeCashBank = 0, homeDebt = 0;
      accounts.forEach(a => {
        const b = calcAccountBalance(a.id);
        if (b < 0) homeDebt += Math.abs(b);
        else homeCashBank += b;
      });
      const homeEtfNet = calcTotalEtfStats().totalNetVal;
      const homeNetWorth = homeCashBank + homeEtfNet - homeDebt;

      document.getElementById('heroCountBadge').textContent = `${monthTx.length} 筆`;
      document.getElementById('heroTotalBalance').textContent = fmtMoney(homeCashBank);
      const nwPill = document.getElementById('heroNetWorthPill');
      if (nwPill) nwPill.textContent = `含ETF淨值 ${fmtMoney(homeNetWorth)} ›`;
      const unpaidUpcomingTotal = calcUnpaidScheduledTotalThisCycle();
      const safeWrap = document.getElementById('heroSafeBalWrap');
      const safePill = document.getElementById('heroSafeBalPill');
      if (safeWrap && safePill) {
        if (unpaidUpcomingTotal > 0) {
          const safeAmt = homeCashBank - unpaidUpcomingTotal;
          safeWrap.style.display = 'block';
          safePill.className = 'hero-safe-pill' + (safeAmt < 0 ? ' warn' : '');
          safePill.textContent = `🛡️ 扣待繳(${fmtMoney(unpaidUpcomingTotal)})後安全餘額 ${fmtMoney(safeAmt)} ›`;
          const _hExpBtn = document.getElementById('heroExpandBtn'); if (_hExpBtn) _hExpBtn.classList.add('has-alert');
        } else {
          safeWrap.style.display = 'none';
          const _hExpBtn = document.getElementById('heroExpandBtn'); if (_hExpBtn) _hExpBtn.classList.remove('has-alert');
        }
      }
      const accStrip = document.getElementById('heroAccStrip');
      if (accStrip) {
        accStrip.innerHTML = accounts.map(a => {
          const b = calcAccountBalance(a.id);
          const isCC = a.group === 'credit';
          const shortName = a.name.replace(/（.*?）|\(.*?\)/g, '').trim();
          const fKey = 'acc:' + a.id;
          const isAct = ledgerFilter === fKey;
          const valTxt = isCC && Number(a.creditLimit || 0) > 0
            ? `剩餘額度 ${fmtMoney(Math.max(0, Number(a.creditLimit) + b))}`
            : `可用 ${fmtMoney(b)}`;
          return `<button type="button" class="hero-acc-chip ${isAct ? 'active' : ''}" onclick="toggleLedgerAccountFilter('${escapeHtml(fKey)}')">
            <span class="dot" style="background:${a.color || '#38BDF8'}"></span>
            <span>${escapeHtml(shortName)}</span>
            <span class="bal">${valTxt}</span>
          </button>`;
        }).join('');
      }
      document.getElementById('heroBalance').textContent = fmtMoney(incSum - expSum, true);
      document.getElementById('heroExpense').textContent = fmtMoney(expSum);
      document.getElementById('heroIncome').textContent = fmtMoney(incSum);

      // Budget + Safe daily spend (精準依自訂結算週期 curCycle.start ~ curCycle.end 計算剩餘天數)
      const budget = Number(settings.monthlyBudget || 15000);
      const pct = budget > 0 ? Math.min(100, Math.round((expSum / budget) * 100)) : 0;
      const remain = budget - expSum;
      const todayS = todayStr();
      const todayDt = parseLocalDate(todayS) || new Date();
      const totalCycleDays = Math.max(1, Math.round((curCycle.end - curCycle.start) / 86400000) + 1);
      let remDays = totalCycleDays;
      if (todayS >= curCycle.startStr && todayS <= curCycle.endStr) {
        remDays = Math.max(1, Math.round((curCycle.end - todayDt) / 86400000) + 1);
      } else if (todayS > curCycle.endStr) {
        remDays = 1;
      }
      const safePerDay = remain > 0 ? Math.floor(remain / remDays) : 0;

      document.getElementById('budgetLabel').textContent = `預算 ${fmtMoney(budget)} · 已用 ${pct}%`;
      document.getElementById('budgetRemain').textContent = remain >= 0
        ? `剩餘 ${fmtMoney(remain)} · 剩 ${remDays} 天`
        : `已超支 ${fmtMoney(-remain)}`;
      const bar = document.getElementById('budgetBarFill');
      bar.style.width = `${pct}%`;
      bar.style.background = pct >= 100 ? 'var(--expense)' : (pct >= 80 ? 'var(--amber)' : 'var(--accent)');

      // 📍 預算條「今天時間進度線」
      const timeMarker = document.getElementById('budgetTimeMarker');
      if (timeMarker) {
        if (todayS >= curCycle.startStr && todayS <= curCycle.endStr) {
          const elapsedDays = Math.max(1, Math.round((todayDt - curCycle.start) / 86400000) + 1);
          const timePct = Math.min(98, Math.max(2, Math.round((elapsedDays / totalCycleDays) * 100)));
          timeMarker.style.display = 'block';
          timeMarker.style.left = `${timePct}%`;
          timeMarker.title = `週期時間進度 ${timePct}%（第 ${elapsedDays}/${totalCycleDays} 天）`;
        } else {
          timeMarker.style.display = 'none';
        }
      }

      if (window.MilkFrogUI && MilkFrogUI.updateMood) {
        MilkFrogUI.updateMood(expSum, incSum, budget, remain, safePerDay, monthTx.length, homeCashBank, remDays);
      }
      if (window.AppInsights) {
        AppInsights.renderCardDueBanner();
        AppInsights.renderFixedExpenseRadar();
        AppInsights.renderStreakUI();
      }

      renderCalendarView(monthTx);

      // Collect used tags for filter chips
      const usedTags = new Set();
      monthTx.forEach(t => (t.tags || []).forEach(tg => usedTags.add(tg)));
      const filters = ['全部', '支出', '收入', '轉帳', '網銀自動', ...accounts.map(a => 'acc:' + a.id), ...Array.from(usedTags).map(tg => 'tag:' + tg)];
      document.getElementById('ledgerFilterChips').innerHTML = filters.map(f => {
        const label = f.startsWith('acc:') ? getAccountById(f.slice(4)).name : (f.startsWith('tag:') ? '#' + f.slice(4) : f);
        return `<button class="chip ${ledgerFilter === f ? 'active' : ''}" onclick="ledgerFilter='${escapeHtml(f)}';renderLedger()">${escapeHtml(label)}</button>`;
      }).join('');

      const kw = (document.getElementById('ledgerSearch').value || '').trim().toLowerCase();
      const sBtn = document.getElementById('ledgerSearchToggleBtn');
      if (sBtn) {
        const hasFilter = !!(kw || ledgerFilter !== '全部');
        sBtn.classList.toggle('active', hasFilter || (document.getElementById('ledgerSearchDrawer')?.style.display === 'block'));
        sBtn.textContent = hasFilter ? '🔍 篩選中' : '🔍 搜尋篩選';
      }
      let list = selectedCalDate ? monthTx.filter(t => t.date === selectedCalDate) : monthTx;
      if (ledgerFilter === '支出') list = list.filter(t => t.type === 'expense');
      else if (ledgerFilter === '收入') list = list.filter(t => t.type === 'income');
      else if (ledgerFilter === '轉帳') list = list.filter(t => t.type === 'transfer');
      else if (ledgerFilter === '網銀自動') list = list.filter(t => t.source === 'bank_email' || t.source === 'csv_diff');
      else if (ledgerFilter.startsWith('acc:')) {
        const aid = ledgerFilter.slice(4);
        list = list.filter(t => t.accountId === aid || t.fromAccountId === aid || t.toAccountId === aid);
      } else if (ledgerFilter.startsWith('tag:')) {
        const tg = ledgerFilter.slice(4);
        list = list.filter(t => (t.tags || []).includes(tg));
      }
      if (kw) {
        list = list.filter(t => {
          const accName = t.type === 'transfer'
            ? (getAccountById(t.fromAccountId).name + ' ' + getAccountById(t.toAccountId).name)
            : getAccountById(t.accountId).name;
          return [t.title, t.category, t.subcat, t.note, accName, (t.tags || []).join(' ')].join(' ').toLowerCase().includes(kw);
        });
      }

      const container = document.getElementById('ledgerContainer');
      if (!list.length) {
        container.innerHTML = (window.MilkFrogUI && MilkFrogUI.getEmptyHtml) ? MilkFrogUI.getEmptyHtml() : '<div class="card empty-state">目前沒有符合條件的明細<br>點下方中間「＋ 記一筆」按鈕 3 秒記一筆</div>';
        return;
      }

      // 依真實時間順序逐筆累算「該筆交易後的帳戶可用餘額」（與 calcAccountBalance 完全一致）
      const runningBal = {};
      accounts.forEach(a => { runningBal[a.id] = Number(a.initialBalance || 0); });
      const balAfterMap = {};
      const indexedTx = transactions.map((tx, idx) => ({ tx, idx }));
      indexedTx.sort((a, b) => {
        const dc = String(a.tx.date || '').localeCompare(String(b.tx.date || ''));
        if (dc !== 0) return dc;
        const ua = Number(a.tx.updatedAt || 0), ub = Number(b.tx.updatedAt || 0);
        if (ua !== ub) return ua - ub;
        return b.idx - a.idx;
      });
      indexedTx.forEach(({ tx }) => {
        const amt = Number(tx.amount || 0), fee = Number(tx.fee || 0);
        if (tx.type === 'expense' && tx.accountId) {
          runningBal[tx.accountId] = (runningBal[tx.accountId] || 0) - amt;
          balAfterMap[tx.id] = { accId: tx.accountId, bal: runningBal[tx.accountId] };
        } else if (tx.type === 'income' && tx.accountId) {
          runningBal[tx.accountId] = (runningBal[tx.accountId] || 0) + amt;
          balAfterMap[tx.id] = { accId: tx.accountId, bal: runningBal[tx.accountId] };
        } else if (tx.type === 'transfer') {
          if (tx.fromAccountId) runningBal[tx.fromAccountId] = (runningBal[tx.fromAccountId] || 0) - (amt + fee);
          if (tx.toAccountId) runningBal[tx.toAccountId] = (runningBal[tx.toAccountId] || 0) + amt;
          const focusAcc = (ledgerFilter.startsWith('acc:') && ledgerFilter.slice(4) === tx.toAccountId) ? tx.toAccountId : tx.fromAccountId;
          if (focusAcc) balAfterMap[tx.id] = { accId: focusAcc, bal: runningBal[focusAcc] };
        }
      });

      const byDate = {};
      list.forEach(t => { const k = t.date || todayStr(); (byDate[k] = byDate[k] || []).push(t); });
      const sortedDates = Object.keys(byDate).sort((a, b) => b.localeCompare(a));
      const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

      container.innerHTML = sortedDates.map(dStr => {
        const items = byDate[dStr];
        const dt = parseLocalDate(dStr);
        const dayTitle = dt ? `${dt.getMonth() + 1}月${dt.getDate()}日 星期${weekdays[dt.getDay()]}` : dStr;
        const dExp = items.filter(x => x.type === 'expense').reduce((s, x) => s + Number(x.amount || 0), 0);
        const dInc = items.filter(x => x.type === 'income').reduce((s, x) => s + Number(x.amount || 0), 0);

        const rowsHtml = items.map(tx => {
          const meta = getCatMeta(tx.type, tx.category);
          let badges = '';
          if (tx.source === 'bank_email') badges += `<span class="badge blue">🏦 網銀</span>`;
          if (tx.source === 'recurring') badges += `<span class="badge purple">🔁 固定</span>`;
          if (tx.status === 'pending') badges += `<span class="badge amber">待確認</span>`;
          (tx.tags || []).slice(0, 2).forEach(tg => { badges += `<span class="tag-pill">#${escapeHtml(tg)}</span>`; });

          const accLabel = tx.type === 'transfer'
            ? `${getAccountById(tx.fromAccountId).name} ➜ ${getAccountById(tx.toAccountId).name}`
            : getAccountById(tx.accountId).name;
          const signPrefix = tx.type === 'expense' ? '-' : (tx.type === 'income' ? '+' : '');
          const _txPhotoSrc = (window.ReceiptDB && ReceiptDB.getSync) ? ReceiptDB.getSync(tx) : (tx.photo || '');
          const iconInner = _txPhotoSrc ? `<img src="${_txPhotoSrc}" alt="收據">` : meta.emoji;
          return `
            <div class="tx-row" onclick="openQuickAdd('${tx.id}')">
              <div class="cat-circle" style="background:${meta.color}24;color:${meta.color}">${iconInner}</div>
              <div class="tx-body">
                <div class="tx-title">${escapeHtml(tx.title || tx.subcat || tx.category)}</div>
                <div class="tx-sub">
                  <span class="acc-pill">${escapeHtml(accLabel)}</span>
                  <span>${escapeHtml(tx.category)}${tx.subcat ? ' · ' + escapeHtml(tx.subcat) : ''}</span>
                  ${badges}
                </div>
              </div>
              <div class="tx-right">
                <div class="tx-amt ${tx.type}">${signPrefix}${fmtMoney(tx.amount)}</div>
                ${(() => {
                  const snap = balAfterMap[tx.id];
                  if (!snap) return '';
                  const aObj = accounts.find(a => a.id === snap.accId);
                  if (aObj && aObj.group === 'credit' && Number(aObj.creditLimit || 0) > 0) {
                    const remLim = Math.max(0, Number(aObj.creditLimit) + snap.bal);
                    return `<div class="tx-avail">剩餘額度 ${fmtMoney(remLim)}</div>`;
                  }
                  return `<div class="tx-avail">可用餘額 ${fmtMoney(snap.bal)}</div>`;
                })()}
                ${tx.fee > 0 ? `<div class="tx-dep">手續費 $${tx.fee}</div>` : ''}
              </div>
            </div>`;
        }).join('');

        return `
          <div class="day-group">
            <div class="day-header">
              <span>${dayTitle}</span>
              <div class="day-header-sum">
                ${dInc > 0 ? `<span style="color:var(--income)">收 ${fmtMoney(dInc)}</span>` : ''}
                ${dExp > 0 ? `<span style="color:var(--expense)">支 ${fmtMoney(dExp)}</span>` : ''}
              </div>
            </div>
            ${rowsHtml}
          </div>`;
      }).join('');
    }

    // ==================== TAB 2A: MONEYBOOK ASSETS & ACCOUNTS ====================
    function calcTotalEtfStats() {
      let totalCost = 0, totalMkt = 0, totalNetVal = 0, totalPnl = 0, totalDiv = 0, totalSellCost = 0;
      const includeFee = settings.etfIncludeFee !== false;
      const items = etfHoldings.map(h => {
        const pxObj = etfPrices[h.symbol] || {};
        const curPrice = Number(pxObj.price || h.manualPrice || h.avgCost || 0);
        const prevClose = Number(pxObj.prevClose || curPrice);
        const shares = Number(h.shares || 0);
        const avgCost = Number(h.avgCost || 0);
        const rawCost = Math.floor(shares * avgCost);
        const hasActualCost = Number(h.actualCost) > 0;
        // If user entered exact broker cost (含買進手續費), use it directly; otherwise estimate buy fee when fee mode is on
        const estBuyFee = (!hasActualCost && includeFee) ? Math.max(1, Math.floor(rawCost * 0.001425)) : 0;
        const investCost = hasActualCost ? Math.round(Number(h.actualCost)) : (rawCost + estBuyFee);

        // Taiwan Broker Convention (統一證券): floor(shares * price), sell fee = max(20, floor(mkt * 0.1425%)), ETF tax = floor(mkt * 0.1%)
        const mktVal = Math.floor(shares * curPrice);
        const estSellFee = includeFee ? Math.max(20, Math.floor(mktVal * 0.001425)) : 0;
        const estSellTax = includeFee ? Math.floor(mktVal * 0.001) : 0;
        const sellCost = estSellFee + estSellTax;
        const netVal = mktVal - sellCost;
        const pnl = netVal - investCost;
        const roi = investCost > 0 ? (pnl / investCost) * 100 : 0;
        const dayChange = curPrice - prevClose;
        const dayChangePct = prevClose > 0 ? (dayChange / prevClose) * 100 : 0;
        const dayPnl = Math.round(dayChange * shares);
        const divReceived = Number(h.dividends || 0);

        totalCost += investCost;
        totalMkt += mktVal;
        totalNetVal += netVal;
        totalSellCost += sellCost;
        totalPnl += pnl;
        totalDiv += divReceived;

        const TW_ETF_NAMES = {
          '0050': '元大台灣50', '0056': '元大高股息', '00878': '國泰永續高股息',
          '00919': '群益台灣精選高息', '00929': '復華台灣科技優息', '006208': '富邦台50',
          '00713': '元大台灣高息低波', '00940': '元大台灣價值高息', '0052': '富邦科技',
          '00692': '富邦公司治理', '00850': '元大臺灣ESG永續', '00900': '富邦特選高股息30',
          '00939': '統一台灣高息動能', '00915': '凱基優選高股息30', '00757': '統一FANG+',
          '00679B': '元大美債20年', '00687B': '國泰20年美債', '2330': '台積電'
        };
        const rawSym = String(h.symbol || '').trim().toUpperCase();
        const rawName = (pxObj.name && /[\u4e00-\u9fff]/.test(pxObj.name)) ? pxObj.name : (h.name || pxObj.name || '');
        const displayName = (rawName && rawName.trim().toUpperCase() !== rawSym) ? rawName.trim() : (TW_ETF_NAMES[rawSym] || '');
        const quoteSrc = pxObj.updatedAt || '';
        return {
          ...h, curPrice, prevClose, rawCost, investCost, hasActualCost,
          mktVal, netVal, sellCost, estSellFee, estSellTax,
          pnl, roi, dayChange, dayChangePct, dayPnl, divReceived, displayName, quoteSrc
        };
      });
      const totalRoi = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;
      return { items, totalCost, totalMkt, totalNetVal, totalSellCost, totalPnl, totalRoi, totalDiv };
    }

    function daysUntilBillingDay(bDay) {
      if (!bDay) return null;
      const now = new Date();
      let next = new Date(now.getFullYear(), now.getMonth(), bDay);
      if (next < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
        next = new Date(now.getFullYear(), now.getMonth() + 1, bDay);
      }
      return Math.round((next - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    }

    function calcCardMonthlyReward(acc, year = viewYear, month = viewMonth) {
      if (window.CardRewards && CardRewards.calcCardRewardStats) {
        return CardRewards.calcCardRewardStats(acc, year, month, false);
      }
      const rate = Number(acc.cashbackRate || 0);
      const cap = Number(acc.cashbackCap || 0);
      const monthSpent = transactions
        .filter(t => {
          if (t.type !== 'expense' || t.accountId !== acc.id) return false;
          const d = parseLocalDate(t.date);
          return d && d.getFullYear() === year && d.getMonth() === month;
        })
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const eligible = cap > 0 ? Math.min(monthSpent, cap) : monthSpent;
      const estReward = rate > 0 ? Math.round((eligible * rate) / 100) : 0;
      const capPct = cap > 0 ? Math.min(100, Math.round((monthSpent / cap) * 100)) : 0;
      const remaining = cap > 0 ? Math.max(0, cap - monthSpent) : null;
      return { rate, bonusRate: rate, baseRate: 0, cap, unit: '$', hasBonusCats: false, bonusCats: [], monthSpent, bonusSpent: monthSpent, generalSpent: 0, eligible, estReward, capPct, remaining };
    }

    function calcCreditCardBreakdown(accId) {
      const totalBal = calcAccountBalance(accId);
      const totalUsed = Math.max(0, -totalBal);
      const today = todayStr();
      const futureUnbilled = transactions
        .filter(t => t.type === 'expense' && t.accountId === accId && (t.date || '') > today)
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const currentDue = Math.max(0, -(totalBal + futureUnbilled));
      return { totalBal, totalUsed, currentDue, futureUnbilled };
    }

    function renderAccounts() {
      let bankTotal = 0, cashTotal = 0, debtTotal = 0;
      const computed = accounts.map(a => {
        const bal = calcAccountBalance(a.id);
        if (bal < 0) debtTotal += Math.abs(bal);
        else if (a.group === 'cash' || a.group === 'ewallet') cashTotal += bal;
        else bankTotal += bal;
        return { ...a, bal };
      });
      const loanRemainDebt = loans
        .filter(l => l.includeInNetWorth !== false)
        .reduce((s, l) => s + calcLoanMetrics(l).remainingPrincipal, 0);
      debtTotal += loanRemainDebt;
      const etfStats = calcTotalEtfStats();
      const totalCashBank = bankTotal + cashTotal;
      const netWorth = totalCashBank + etfStats.totalNetVal - debtTotal;

      document.getElementById('netWorthVal').textContent = fmtMoney(netWorth);
      document.getElementById('totalCashBankVal').textContent = fmtMoney(totalCashBank);
      document.getElementById('totalEtfValHero').textContent = fmtMoney(etfStats.totalNetVal);
      document.getElementById('totalDebtVal').textContent = fmtMoney(debtTotal);

      // Moneybook Asset Allocation Stacked Bar
      const grossAssets = Math.max(1, bankTotal + cashTotal + etfStats.totalNetVal);
      const pBank = Math.round((bankTotal / grossAssets) * 100);
      const pEtf = Math.round((etfStats.totalNetVal / grossAssets) * 100);
      const pCash = Math.max(0, 100 - pBank - pEtf);
      document.getElementById('assetAllocBar').innerHTML = `
        <div class="alloc-seg" style="width:${pBank}%;background:#6EE7B7"></div>
        <div class="alloc-seg" style="width:${pEtf}%;background:#FDE68A"></div>
        <div class="alloc-seg" style="width:${pCash}%;background:#FFFDF8"></div>`;
      document.getElementById('assetAllocLegend').innerHTML = `
        <span><span class="alloc-dot" style="background:#6EE7B7"></span>銀行活存 ${pBank}%</span>
        <span><span class="alloc-dot" style="background:#FDE68A"></span>台股 ETF ${pEtf}%</span>
        <span><span class="alloc-dot" style="background:#FFFDF8"></span>現金/票證 ${pCash}%</span>`;

      const groups = ['bank', 'credit', 'cash', 'ewallet'];
      document.getElementById('accountsContainer').innerHTML = groups.map(g => {
        const list = computed.filter(a => a.group === g);
        if (!list.length) return '';
        const gSum = list.reduce((s, a) => s + a.bal, 0);
        const cards = list.map(a => {
          let meta = GROUP_META[g].label;
          let extraHtml = '';
          let balMainText = fmtMoney(a.bal);
          let balSubHtml = '';
          if (g === 'credit') {
            const cc = calcCreditCardBreakdown(a.id);
            const limit = Number(a.creditLimit || 50000);
            const usedPct = Math.min(100, Math.round((cc.totalUsed / Math.max(1, limit)) * 100));
            const remBill = daysUntilBillingDay(Number(a.billingDay || 0));
            meta = cc.futureUnbilled > 0
              ? `本期應繳 ${fmtMoney(cc.currentDue)} · 額度使用 ${usedPct}%`
              : `已刷 ${fmtMoney(cc.totalUsed)} / 額度 ${fmtMoney(limit)} (${usedPct}%)`;
            balMainText = cc.currentDue > 0 ? fmtMoney(-cc.currentDue) : fmtMoney(0);
            if (cc.futureUnbilled > 0) {
              balSubHtml = `<div style="font-size:10px;color:var(--amber);font-weight:700;margin-top:2px;">未到期分期 ${fmtMoney(cc.futureUnbilled)}</div>`;
            }
            extraHtml += `
              <div class="credit-meter"><div class="credit-meter-fill" style="width:${usedPct}%"></div></div>
              <div class="acc-extra-bar" onclick="event.stopPropagation()">
                <span style="color:var(--text-sec)">
                  ${a.billingDay ? `📅 每月 ${a.billingDay} 日結帳（剩 ${remBill} 天）` : '點擊可設定結帳日與繳款日'}
                </span>
                <div style="display:flex;gap:5px;align-items:center;flex-shrink:0;">
                  <button type="button" class="mini-btn" style="background:var(--bg-sub);color:var(--text);" onclick="openCcStatementModal('${a.id}')">📄 對帳單</button>
                  ${cc.currentDue > 0 ? `<button class="mini-btn edit" onclick="openPayCardModal()">繳 ${fmtMoney(cc.currentDue)}</button>` : (cc.futureUnbilled > 0 ? `<span class="badge amber">尚有分期</span>` : `<span class="badge green">已繳清</span>`)}
                </div>
              </div>`;
            const rw = calcCardMonthlyReward(a);
            if (rw.rate > 0 || rw.cap > 0) {
              const barColor = rw.cap > 0 ? (rw.capPct >= 100 ? 'var(--expense)' : (rw.capPct >= 80 ? 'var(--amber)' : 'var(--income)')) : 'var(--accent)';
              const statusTxt = rw.cap > 0
                ? (rw.remaining === 0 ? '已達回饋上限' : `剩餘可刷 ${fmtMoney(rw.remaining)}`)
                : `本月刷 ${fmtMoney(rw.monthSpent)}`;
              extraHtml += `
                <div class="reward-box" onclick="event.stopPropagation()">
                  <div class="reward-head">
                    <span>🎁 回饋 ${rw.rate > 0 ? rw.rate + '%' : ''} <strong style="color:var(--income)">+${fmtMoney(rw.estReward)}</strong></span>
                    <span style="color:${rw.cap > 0 && rw.capPct >= 100 ? 'var(--expense)' : 'var(--text-sec)'}">${statusTxt}</span>
                  </div>
                  ${rw.cap > 0 ? `<div class="reward-track"><div class="reward-fill" style="width:${rw.capPct}%;background:${barColor}"></div></div>` : ''}
                </div>`;
            }
          }
          const rep = bankReportedBal[a.id];
          if (rep && typeof rep.balance === 'number') {
            const diff = Math.round(rep.balance - a.bal);
            extraHtml += `
              <div class="acc-extra-bar" onclick="event.stopPropagation()">
                <span style="color:var(--text-sec)">
                  🏦 網銀回報：<strong>${fmtMoney(rep.balance)}</strong>
                  ${diff === 0 ? '<span class="badge green" style="margin-left:4px">一毛不差</span>' : `<span class="badge red" style="margin-left:4px">差額 ${fmtMoney(diff, true)}</span>`}
                </span>
                ${diff !== 0 ? `<button class="mini-btn amber" onclick="quickReconcileTo('${a.id}', ${rep.balance})">一鍵校對</button>` : ''}
              </div>`;
          }
          return `
            <div class="acc-card" onclick="openAccountModal('${a.id}')">
              <div class="acc-card-top">
                <div class="acc-color-dot" style="background:${a.color || '#2563EB'}">${GROUP_META[g].emoji}</div>
                <div class="acc-info">
                  <div class="acc-name">${escapeHtml(a.name)}</div>
                  <div class="acc-meta">${meta}</div>
                </div>
                <div class="acc-bal" style="color:${a.bal < 0 ? 'var(--expense)' : 'var(--text)'}">${balMainText}${balSubHtml}</div>
              </div>
              ${extraHtml}
            </div>`;
        }).join('');
        return `<div class="acc-group-title"><span>${GROUP_META[g].emoji} ${GROUP_META[g].label}</span><span>${fmtMoney(gSum)}</span></div>${cards}`;
      }).join('');
    }

    function quickReconcileTo(accId, actualBal) {
      const current = calcAccountBalance(accId);
      const diff = Math.round((actualBal - current) * 100) / 100;
      if (diff === 0) { showToast('餘額已一致'); return; }
      const tx = {
        id: 'adj_' + Date.now(), type: diff > 0 ? 'income' : 'expense', amount: Math.abs(diff),
        category: diff > 0 ? '其他收入' : '其他', subcat: '餘額調整',
        title: `網銀餘額校對（${getAccountById(accId).name}）`,
        accountId: accId, date: todayStr(), status: 'confirmed',
        note: `由 ${fmtMoneyRaw(current)} 校對為 ${fmtMoneyRaw(actualBal)}`, photo: '', updatedAt: Date.now()
      };
      transactions.unshift(tx); saveLocalOnly(); syncTxUpsertToCloud(tx); renderAll();
      showToast(`已校對差額 ${fmtMoneyRaw(diff, true)}`);
    }

    // 1-Tap Pay Card Modal
    function updatePayCardHint() {
      const cardId = document.getElementById('pcCardAcc').value;
      const cc = calcCreditCardBreakdown(cardId);
      const hintEl = document.getElementById('pcDueHint');
      const suggested = cc.currentDue > 0 ? Math.round(cc.currentDue) : (cc.totalUsed > 0 ? Math.round(cc.totalUsed) : '');
      document.getElementById('pcAmount').value = suggested;
      if (cc.futureUnbilled > 0) {
        hintEl.innerHTML = `💡 試算結果：本期已入帳應繳 <strong style="color:var(--expense)">${fmtMoneyRaw(cc.currentDue)}</strong><br>另有未來未到期分期 <strong style="color:var(--amber)">${fmtMoneyRaw(cc.futureUnbilled)}</strong>（總占用額度 ${fmtMoneyRaw(cc.totalUsed)}），已自動帶入本期應繳金額，避免誤繳未到期分期。`;
      } else {
        hintEl.innerHTML = `💡 目前待繳金額：<strong style="color:var(--expense)">${fmtMoneyRaw(cc.currentDue)}</strong>（無未到期分期）`;
      }
    }
    function openPayCardModal(targetCardId = '') {
      const opts = accounts.map(a => `<option value="${a.id}">${GROUP_META[a.group].emoji} ${escapeHtml(a.name)}</option>`).join('');
      document.getElementById('pcSourceAcc').innerHTML = opts;
      document.getElementById('pcMidAcc').innerHTML = opts;
      document.getElementById('pcCardAcc').innerHTML = opts;
      const ctbc = accounts.find(a => /中信/.test(a.name)) || accounts.find(a => a.group === 'bank') || accounts[0];
      const taishin = accounts.find(a => /台新/.test(a.name) && a.group !== 'credit') || accounts[1] || accounts[0];
      const card = (targetCardId && accounts.find(a => a.id === targetCardId)) || accounts.find(a => a.group === 'credit') || accounts[accounts.length - 1];
      if (ctbc) document.getElementById('pcSourceAcc').value = ctbc.id;
      if (taishin) document.getElementById('pcMidAcc').value = taishin.id;
      if (card) document.getElementById('pcCardAcc').value = card.id;
      updatePayCardHint();
      document.getElementById('pcFee').value = '0';
      document.getElementById('pcDate').value = todayStr();
      document.getElementById('payCardModal').classList.add('open');
    }
    function closePayCardModal() { document.getElementById('payCardModal').classList.remove('open'); }
    function executePayCardFlow() {
      const amt = parseFloat(document.getElementById('pcAmount').value);
      const fee = parseFloat(document.getElementById('pcFee').value) || 0;
      const srcId = document.getElementById('pcSourceAcc').value;
      const midId = document.getElementById('pcMidAcc').value;
      const cardId = document.getElementById('pcCardAcc').value;
      const date = document.getElementById('pcDate').value || todayStr();
      if (!(amt > 0)) { showToast('請輸入繳卡費金額'); return; }
      if (srcId === cardId || midId === cardId) { showToast('扣款帳戶與目標信用卡不能相同'); return; }
      const now = Date.now();
      if (srcId === midId) {
        const tx = {
          id: 'pay_' + now, type: 'transfer', amount: amt, fee, category: '轉帳', subcat: '',
          title: `信用卡繳費（${getAccountById(cardId).name}）`,
          fromAccountId: srcId, toAccountId: cardId, date, status: 'confirmed',
          note: fee > 0 ? `手續費 $${fee}` : '銀行帳戶直繳卡費', photo: '', updatedAt: now
        };
        transactions.unshift(tx); saveLocalOnly(); syncTxUpsertToCloud(tx);
        closePayCardModal(); renderAll();
        showToast(`✅ 已完成繳卡費 ${fmtMoneyRaw(amt)}`);
      } else {
        const tx1 = {
          id: 'pay1_' + now, type: 'transfer', amount: amt, fee, category: '轉帳', subcat: '',
          title: `繳卡費轉帳（${getAccountById(srcId).name} ➔ ${getAccountById(midId).name}）`,
          fromAccountId: srcId, toAccountId: midId, date, status: 'confirmed',
          note: fee > 0 ? `跨行手續費 $${fee}` : '免手續費', photo: '', updatedAt: now
        };
        const tx2 = {
          id: 'pay2_' + (now + 1), type: 'transfer', amount: amt, fee: 0, category: '轉帳', subcat: '',
          title: `信用卡扣款繳費（${getAccountById(cardId).name}）`,
          fromAccountId: midId, toAccountId: cardId, date, status: 'confirmed',
          note: `${getAccountById(midId).name}自動扣繳`, photo: '', updatedAt: now + 1
        };
        transactions.unshift(tx2, tx1); saveLocalOnly();
        syncTxUpsertToCloud(tx1); syncTxUpsertToCloud(tx2);
        closePayCardModal(); renderAll();
        showToast(`✅ 已完成中轉繳卡費 ${fmtMoneyRaw(amt)}`);
      }
    }

    // ==================== TAB 2B: PRESIDENT SECURITIES ETF ====================
    function renderEtfPortfolio() {
      const stats = calcTotalEtfStats();
      const includeFee = settings.etfIncludeFee !== false;
      const heroLbl = document.getElementById('etfHeroTitleLabel');
      if (heroLbl) {
        heroLbl.textContent = includeFee ? '台股 / ETF · 預估總淨值' : '台股 / ETF · 庫存總市值';
      }
      document.getElementById('etfTotalMarketVal').textContent = fmtMoney(stats.totalNetVal);
      document.getElementById('etfTotalCostVal').textContent = fmtMoney(stats.totalCost);
      const pnlEl = document.getElementById('etfTotalPnlVal');
      const roiEl = document.getElementById('etfTotalRoiVal');
      pnlEl.textContent = fmtMoney(stats.totalPnl, true);
      roiEl.textContent = `${stats.totalRoi >= 0 ? '+' : ''}${stats.totalRoi.toFixed(2)}%${stats.totalDiv > 0 ? ' · 息' + fmtMoney(stats.totalDiv) : ''}`;
      const pnlColor = stats.totalPnl >= 0 ? '#FFE4B5' : '#86EFAC';
      pnlEl.style.color = pnlColor; roiEl.style.color = pnlColor;
      roiEl.classList.add('etf-hero-pill-val');
      document.getElementById('etfFeeToggleBtn').textContent = `含稅費：${includeFee ? '開' : '關'}`;

      const times = Object.values(etfPrices).map(p => p.updatedAt).filter(Boolean).sort().reverse();
      const timeStr = times.length ? `更新：${times[0]}` : '尚未刷新報價';
      document.getElementById('etfLastUpdateText').textContent = includeFee
        ? `市值 ${fmtMoney(stats.totalMkt)} · ${timeStr}`
        : timeStr;

      const container = document.getElementById('etfListContainer');
      if (!stats.items.length) {
        container.innerHTML = '<div class="card empty-state">尚未新增台股 / ETF 持股<br>點擊上方「＋ 新增台股 / ETF」即可追蹤即時損益與配息</div>';
        return;
      }
      container.innerHTML = stats.items.map(it => {
        const isGain = it.pnl >= 0, isDayUp = it.dayChange >= 0;
        const pnlColorCss = isGain ? 'var(--tw-up)' : 'var(--tw-down)';
        const dayBadge = `<span class="badge ${isDayUp ? 'tw-up' : 'tw-down'}">今日 ${isDayUp ? '▲' : '▼'} ${Math.abs(it.dayChange).toFixed(2)} (${isDayUp ? '+' : ''}${it.dayChangePct.toFixed(2)}%)</span>`;
        const costMeta = `成本 ${fmtMoney(it.investCost)}${includeFee ? ` · 市值 ${fmtMoney(it.mktVal)} · 賣稅費 -${fmtMoney(it.sellCost)}` : ''}`;
        return `
          <div class="etf-card">
            <div class="etf-top" onclick="openEtfModal('${it.id}')">
              <div>
                <div class="etf-sym">${escapeHtml(it.symbol)} <span style="font-size:12.5px;font-weight:700;color:var(--text-sec)">${escapeHtml(it.displayName)}</span></div>
                <div style="margin-top:5px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11px;color:var(--text-sec);">
                  ${dayBadge}
                  <span>今日 ${fmtMoney(it.dayPnl, true)}</span>
                  ${it.divReceived > 0 ? `<span class="badge green">已領息 ${fmtMoney(it.divReceived)}</span>` : ''}
                </div>
                <div style="margin-top:4px;font-size:10.5px;color:var(--text-muted);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${costMeta}</div>
              </div>
              <div class="etf-pnl" style="color:${pnlColorCss}">
                ${fmtMoney(it.pnl, true)}
                <div style="font-size:12px;font-weight:700">${isGain ? '+' : ''}${it.roi.toFixed(2)}%</div>
              </div>
            </div>
            <div class="etf-grid">
              <div><div class="etf-grid-lbl">現價</div><div class="etf-grid-val">$${it.curPrice.toFixed(2)}</div></div>
              <div><div class="etf-grid-lbl">均價</div><div class="etf-grid-val">$${Number(it.avgCost).toFixed(2)}</div></div>
              <div><div class="etf-grid-lbl">持有股數</div><div class="etf-grid-val">${settings.privacyMode ? '•••' : Number(it.shares).toLocaleString()}</div></div>
              <div><div class="etf-grid-lbl">${includeFee ? '預估淨值' : '目前市值'}</div><div class="etf-grid-val">${fmtMoney(it.netVal)}</div></div>
            </div>
            <div class="etf-actions">
              <button class="btn btn-soft" style="min-height:34px;font-size:12px;" onclick="openEtfBuyModal('${it.id}')">＋ 加碼 / 定投</button>
              <button class="btn btn-gray" style="min-height:34px;font-size:12px;" onclick="openEtfDivModal('${it.id}')">💰 記配息</button>
            </div>
          </div>`;
      }).join('');
    }

    function toggleEtfFeeMode() {
      settings.etfIncludeFee = !(settings.etfIncludeFee !== false);
      saveAllData(true); renderEtfPortfolio();
    }
    function openEtfModal(id = '') {
      const h = id ? etfHoldings.find(x => x.id === id) : null;
      document.getElementById('etfEditId').value = h ? h.id : '';
      document.getElementById('etfModalTitle').textContent = h ? `編輯 ${h.symbol}` : '新增台股 / ETF';
      document.getElementById('etfSymbol').value = h ? h.symbol : '';
      document.getElementById('etfName').value = h ? (h.name || '') : '';
      document.getElementById('etfShares').value = h ? h.shares : '';
      document.getElementById('etfAvgCost').value = h ? h.avgCost : '';
      document.getElementById('etfActualCost').value = (h && Number(h.actualCost) > 0) ? h.actualCost : '';
      // Keep manualPrice blank if cloud price is active so saving cost/shares never overwrites GAS cloud quote!
      const pxObj = h ? etfPrices[h.symbol] : null;
      const isCloudQuote = pxObj && /雲端排程/.test(pxObj.updatedAt || '');
      document.getElementById('etfManualPrice').value = (h && !isCloudQuote && Number(h.manualPrice) > 0) ? h.manualPrice : '';
      document.getElementById('etfManualPrice').placeholder = pxObj?.price ? `目前報價 $${pxObj.price}（留空維持）` : '留空維持雲端排程報價';
      document.getElementById('etfMarket').value = h ? (h.market || 'TW') : 'TW';
      document.getElementById('etfDeleteBtn').style.display = h ? 'inline-flex' : 'none';
      document.getElementById('etfModal').classList.add('open');
    }
    function closeEtfModal() { document.getElementById('etfModal').classList.remove('open'); }
    async function saveEtfHolding() {
      const id = document.getElementById('etfEditId').value;
      const symbol = document.getElementById('etfSymbol').value.trim().toUpperCase().replace(/\.TW[O]?$/i, '');
      const name = document.getElementById('etfName').value.trim();
      const shares = parseFloat(document.getElementById('etfShares').value);
      const avgCost = parseFloat(document.getElementById('etfAvgCost').value);
      const actualCost = parseFloat(document.getElementById('etfActualCost').value) || 0;
      const manualPrice = parseFloat(document.getElementById('etfManualPrice').value) || 0;
      const market = document.getElementById('etfMarket').value;
      if (!symbol || !(shares > 0) || !(avgCost > 0)) { showToast('請輸入代號、股數與成交均價'); return; }
      const existing = id ? etfHoldings.find(x => x.id === id) : null;
      const item = { ...(existing || {}), id: id || ('etf_' + Date.now()), symbol, name, shares, avgCost, actualCost, manualPrice, market };
      if (id) { const idx = etfHoldings.findIndex(x => x.id === id); if (idx >= 0) etfHoldings[idx] = item; }
      else etfHoldings.push(item);
      if (manualPrice > 0) {
        etfPrices[symbol] = { ...(etfPrices[symbol] || {}), price: manualPrice, prevClose: etfPrices[symbol]?.prevClose || manualPrice, name: name || etfPrices[symbol]?.name || symbol, updatedAt: todayStr() + ' 手動' };
      }
      saveAllData(true); closeEtfModal(); renderAll();
      showToast(`已儲存 ${symbol}`);
      // Only fetch TWSE fallback if this symbol has NO quote yet
      if (!etfPrices[symbol]?.price) refreshAllEtfPrices(false);
    }
    function deleteEtfHolding() {
      const id = document.getElementById('etfEditId').value;
      if (!id || !confirm('確定刪除此檔 ETF？')) return;
      etfHoldings = etfHoldings.filter(x => x.id !== id);
      saveAllData(true); closeEtfModal(); renderAll();
    }

    // ETF Buy More (DCA weighted average calculator)
    function openEtfBuyModal(id) {
      const h = etfHoldings.find(x => x.id === id); if (!h) return;
      document.getElementById('etfBuyId').value = h.id;
      document.getElementById('etfBuyTitle').textContent = `＋ ${h.symbol} 加碼 / 定期定額`;
      document.getElementById('etfBuyCurrentInfo').textContent = `目前持有 ${h.shares} 股，均價 $${Number(h.avgCost).toFixed(2)}。輸入本次買進後將自動重算加權平均成本。`;
      document.getElementById('etfBuyShares').value = '';
      document.getElementById('etfBuyPrice').value = etfPrices[h.symbol]?.price || h.avgCost || '';
      document.getElementById('etfBuyFee').value = '';
      document.getElementById('etfBuyDeductAcc').innerHTML = `<option value="">不扣款（僅更新 ETF 股數與均價）</option>` +
        accounts.map(a => `<option value="${a.id}">${GROUP_META[a.group].emoji} 從 ${escapeHtml(a.name)} 扣款</option>`).join('');
      document.getElementById('etfBuyModal').classList.add('open');
    }
    function closeEtfBuyModal() { document.getElementById('etfBuyModal').classList.remove('open'); }
    function executeEtfBuyMore() {
      const id = document.getElementById('etfBuyId').value;
      const addShares = parseFloat(document.getElementById('etfBuyShares').value);
      const buyPrice = parseFloat(document.getElementById('etfBuyPrice').value);
      const rawBuyFee = document.getElementById('etfBuyFee').value.trim();
      const accId = document.getElementById('etfBuyDeductAcc').value;
      const h = etfHoldings.find(x => x.id === id);
      if (!h || !(addShares > 0) || !(buyPrice > 0)) { showToast('請輸入買進股數與成交價'); return; }
      const oldCost = Number(h.shares) * Number(h.avgCost);
      const newBuyCost = addShares * buyPrice;
      const buyFee = rawBuyFee !== '' ? Math.max(0, Math.round(parseFloat(rawBuyFee) || 0)) : Math.max(1, Math.floor(newBuyCost * 0.001425));
      const newTotalShares = Number(h.shares) + addShares;
      h.shares = Math.round(newTotalShares * 1000) / 1000;
      h.avgCost = Math.round(((oldCost + newBuyCost) / newTotalShares) * 100) / 100;
      if (Number(h.actualCost) > 0) {
        h.actualCost = Math.round(Number(h.actualCost) + Math.floor(newBuyCost) + buyFee);
      }

      if (accId) {
        const tx = {
          id: 'etfbuy_' + Date.now(), type: 'expense', amount: Math.floor(newBuyCost) + buyFee,
          category: '其他', subcat: '雜項支出', title: `台股買進 ${h.symbol} (${addShares}股)`,
          accountId: accId, date: todayStr(), status: 'confirmed', tags: ['定期定額'],
          note: `成交價 $${buyPrice} · 手續費 $${buyFee} · 新均價 $${h.avgCost}`, photo: '', updatedAt: Date.now()
        };
        transactions.unshift(tx); syncTxUpsertToCloud(tx);
      }
      saveAllData(true); closeEtfBuyModal(); renderAll();
      showToast(`✅ ${h.symbol} 已更新為 ${h.shares} 股，新均價 $${h.avgCost}`);
    }

    // ETF Dividend Recorder
    function openEtfDivModal(id) {
      const h = etfHoldings.find(x => x.id === id); if (!h) return;
      document.getElementById('etfDivId').value = h.id;
      document.getElementById('etfDivTitle').textContent = `💰 紀錄 ${h.symbol} 配息入帳`;
      document.getElementById('etfDivAmount').value = '';
      document.getElementById('etfDivDate').value = todayStr();
      document.getElementById('etfDivAcc').innerHTML = accounts.map(a => `<option value="${a.id}">${GROUP_META[a.group].emoji} ${escapeHtml(a.name)}</option>`).join('');
      document.getElementById('etfDivModal').classList.add('open');
    }
    function closeEtfDivModal() { document.getElementById('etfDivModal').classList.remove('open'); }
    function executeEtfDividend() {
      const id = document.getElementById('etfDivId').value;
      const amt = parseFloat(document.getElementById('etfDivAmount').value);
      const date = document.getElementById('etfDivDate').value || todayStr();
      const accId = document.getElementById('etfDivAcc').value;
      const h = etfHoldings.find(x => x.id === id);
      if (!h || !(amt > 0)) { showToast('請輸入配息金額'); return; }
      h.dividends = (Number(h.dividends || 0)) + amt;
      const tx = {
        id: 'etfdiv_' + Date.now(), type: 'income', amount: amt,
        category: '回饋投資', subcat: 'ETF配息', title: `${h.symbol} 現金股利入帳`,
        accountId: accId, date, status: 'confirmed', tags: ['配息'],
        note: '台股 / ETF 配息', photo: '', updatedAt: Date.now()
      };
      transactions.unshift(tx); saveAllData(true); syncTxUpsertToCloud(tx);
      closeEtfDivModal(); renderAll();
      showToast(`💰 已紀錄 ${h.symbol} 配息 ${fmtMoneyRaw(amt)}！`);
    }

    async function refreshAllEtfPrices(manual = false) {
      if (!etfHoldings.length) return;
      const btn = document.getElementById('etfRefreshBtn');
      if (btn) btn.textContent = '同步中...';

      // Step 1: In Cloud Mode, ALWAYS prioritize pulling fresh hourly GAS quotes from Firebase (never overwrite with stale TWSE batch!)
      let pulledFromCloud = false;
      if (fbDb && cloudCfg) {
        try {
          const snap = await getLedgerDocRef().get();
          if (snap.exists) {
            const d = snap.data();
            if (d.etfPrices && typeof d.etfPrices === 'object') {
              etfPrices = { ...etfPrices, ...d.etfPrices };
              saveLocalOnly();
              renderAll();
              pulledFromCloud = true;
            }
          }
        } catch {}
      }

      // Step 2: Only query TWSE STOCK_DAY_ALL for symbols that have NO quote at all yet (or in local-only mode)
      const needFallback = cloudCfg
        ? etfHoldings.filter(h => !(etfPrices[h.symbol]?.price > 0))
        : etfHoldings;

      let fallbackUpdated = 0;
      if (needFallback.length > 0) {
        try {
          const res = await fetch('https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_ALL');
          if (res.ok) {
            const rows = await res.json();
            if (Array.isArray(rows)) {
              const byCode = {}; rows.forEach(r => { if (r.Code) byCode[r.Code.trim()] = r; });
              needFallback.forEach(h => {
                const row = byCode[h.symbol];
                if (row && parseFloat(row.ClosingPrice) > 0) {
                  const close = parseFloat(row.ClosingPrice), chg = parseFloat(row.Change) || 0;
                  etfPrices[h.symbol] = {
                    price: close,
                    prevClose: Math.round((close - chg) * 100) / 100,
                    change: chg,
                    name: row.Name || h.name,
                    updatedAt: todayStr() + ' (TWSE 參考)'
                  };
                  fallbackUpdated++;
                }
              });
            }
          }
        } catch {}
        if (fallbackUpdated > 0) {
          saveAllData(true);
          renderAll();
        }
      }

      if (manual) {
        if (pulledFromCloud) {
          const latestTime = Object.values(etfPrices).map(p => p.updatedAt).filter(Boolean).sort().reverse()[0] || '';
          const isStaleTwse = /\(TWSE\)/.test(latestTime);
          showToast(isStaleTwse
            ? '⚠️ 目前為舊 TWSE 暫存價，請至 GAS 手動執行一次 refreshTaiwanEtfPrices 覆蓋成即時價'
            : `✅ 已從雲端同步最新報價（${latestTime || '完成'}）`);
        } else if (fallbackUpdated > 0) {
          showToast(`✅ 已補齊 ${fallbackUpdated} 檔 ETF 參考收盤價`);
        } else {
          showToast('請啟動 Firebase＋GAS 排程，系統每小時會自動更新最新報價');
        }
      }
      if (btn) btn.textContent = '🔄 刷新報價';
    }

    // ==================== ACCOUNT MODAL ====================
    function toggleCreditFields() {
      const grp = document.getElementById('accGroup').value;
      const isCredit = grp === 'credit';
      const supportsRewards = (grp === 'credit' || grp === 'bank');
      document.getElementById('accLimitWrap').style.display = isCredit ? 'block' : 'none';
      document.getElementById('accBillingWrap').style.display = isCredit ? 'grid' : 'none';
      document.getElementById('accCashbackWrap').style.display = supportsRewards ? 'block' : 'none';
    }
    function openAccountModal(id = '') {
      const acc = id ? accounts.find(a => a.id === id) : null;
      document.getElementById('accEditId').value = acc ? acc.id : '';
      document.getElementById('accModalTitle').textContent = acc ? '編輯帳戶與餘額校對' : '新增帳戶';
      document.getElementById('accName').value = acc ? acc.name : '';
      document.getElementById('accGroup').value = acc ? acc.group : 'bank';
      document.getElementById('accColor').value = acc ? (acc.color || '#0D9488') : '#0D9488';
      document.getElementById('accInitBal').value = acc ? acc.initialBalance : 0;
      document.getElementById('accLimit').value = acc ? (acc.creditLimit || '') : '';
      document.getElementById('accBillingDay').value = acc ? (acc.billingDay || '') : '';
      document.getElementById('accDueDay').value = acc ? (acc.dueDay || '') : '';
      document.getElementById('accBaseRate').value = acc && acc.baseRate !== undefined && acc.baseRate !== '' ? acc.baseRate : '';
      document.getElementById('accCashbackRate').value = acc && acc.cashbackRate ? acc.cashbackRate : '';
      document.getElementById('accCashbackCap').value = acc && acc.cashbackCap ? acc.cashbackCap : '';
      document.getElementById('accRewardUnit').value = (acc && acc.rewardUnit === '點') ? '點' : '$';
      document.getElementById('accOfficialUrl').value = (acc && acc.officialUrl) || '';
      document.getElementById('accTaskTip').value = (acc && acc.taskTip) || '';
      if (window.CardRewards) CardRewards.setModalBonusCats((acc && acc.bonusCats) || []);
      const tipBox = document.getElementById('accCardTaskTipBox');
      if (tipBox) {
        if (acc && acc.taskTip) {
          tipBox.style.display = 'block';
          tipBox.innerHTML = `📌 <strong>權益備忘：</strong>${escapeHtml(acc.taskTip)}`;
        } else {
          tipBox.style.display = 'none';
        }
      }
      document.getElementById('accDeleteBtn').style.display = (acc && accounts.length > 1) ? 'inline-flex' : 'none';
      toggleCreditFields();
      const recBox = document.getElementById('accReconcileBox');
      if (acc) {
        recBox.style.display = 'block';
        document.getElementById('accCurrentBalHint').textContent = fmtMoney(calcAccountBalance(acc.id));
        document.getElementById('accActualBal').value = '';
      } else recBox.style.display = 'none';
      document.getElementById('accountModal').classList.add('open');
    }
    function closeAccountModal() { document.getElementById('accountModal').classList.remove('open'); }
    function saveAccount() {
      const id = document.getElementById('accEditId').value;
      const name = document.getElementById('accName').value.trim();
      const group = document.getElementById('accGroup').value;
      const color = document.getElementById('accColor').value;
      const initialBalance = parseFloat(document.getElementById('accInitBal').value) || 0;
      const creditLimit = parseFloat(document.getElementById('accLimit').value) || 0;
      const billingDay = parseInt(document.getElementById('accBillingDay').value, 10) || 0;
      const dueDay = parseInt(document.getElementById('accDueDay').value, 10) || 0;
      const baseRateRaw = document.getElementById('accBaseRate').value;
      const baseRate = baseRateRaw === '' ? 0 : (parseFloat(baseRateRaw) || 0);
      const cashbackRate = parseFloat(document.getElementById('accCashbackRate').value) || 0;
      const cashbackCap = parseFloat(document.getElementById('accCashbackCap').value) || 0;
      const rewardUnit = document.getElementById('accRewardUnit')?.value === '點' ? '點' : '$';
      const bonusCats = window.CardRewards ? CardRewards.getModalBonusCats() : [];
      const officialUrl = (document.getElementById('accOfficialUrl')?.value || '').trim();
      const taskTip = (document.getElementById('accTaskTip')?.value || '').trim();
      if (!name) { showToast('請輸入帳戶名稱'); return; }
      const rewardFields = { baseRate, cashbackRate, cashbackCap, rewardUnit, bonusCats, officialUrl, taskTip };
      if (id) {
        const idx = accounts.findIndex(a => a.id === id);
        if (idx >= 0) accounts[idx] = { ...accounts[idx], name, group, color, initialBalance, creditLimit, billingDay, dueDay, ...rewardFields };
      } else {
        accounts.push({ id: 'acc_' + Date.now(), name, group, color, initialBalance, creditLimit, billingDay, dueDay, ...rewardFields });
      }
      saveAllData(true); closeAccountModal(); renderAll(); showToast(id ? '已更新帳戶' : '已新增帳戶');
    }
    function alignAccountInitialBalance() {
      const id = document.getElementById('accEditId').value;
      const actual = parseFloat(document.getElementById('accActualBal').value);
      if (!id || isNaN(actual)) { showToast('請輸入目前網銀可用金額'); return; }
      const acc = accounts.find(a => a.id === id);
      if (!acc) return;
      const currentBal = calcAccountBalance(id);
      const txDelta = currentBal - Number(acc.initialBalance || 0);
      acc.initialBalance = Math.round((actual - txDelta) * 100) / 100;
      saveAllData(true); closeAccountModal(); renderAll();
      showToast(`🎯 已直接對齊「${acc.name}」為 ${fmtMoneyRaw(actual)}（不影響本月收支）`);
    }
    function reconcileAccount() {
      const id = document.getElementById('accEditId').value, actual = parseFloat(document.getElementById('accActualBal').value);
      if (!id || isNaN(actual)) { showToast('請輸入網銀實際餘額'); return; }
      quickReconcileTo(id, actual); closeAccountModal();
    }
    function deleteAccount() {
      const id = document.getElementById('accEditId').value;
      if (!id || accounts.length <= 1 || !confirm('確定刪除此帳戶？')) return;
      accounts = accounts.filter(a => a.id !== id); saveAllData(true); closeAccountModal(); renderAll();
    }

    // ==================== TAB 3: REPORTS, 6-MO TREND, CATEGORY BUDGETS & EXPIRY ====================
    function setReportScope(scope) {
      reportScope = scope;
      if (scope === 'custom') {
        const sEl = document.getElementById('repStartDate');
        const eEl = document.getElementById('repEndDate');
        if (sEl && !sEl.value) sEl.value = todayStr(-29);
        if (eEl && !eEl.value) eEl.value = todayStr(0);
      }
      if (scope === 'year') reportYear = viewYear;
      renderReports();
    }

    function shiftReportYear(delta) {
      reportYear += delta;
      renderReports();
    }

    function applyReportRangePreset(preset) {
      const sEl = document.getElementById('repStartDate');
      const eEl = document.getElementById('repEndDate');
      if (!sEl || !eEl) return;
      eEl.value = todayStr(0);
      if (preset === 'ytd') {
        sEl.value = `${new Date().getFullYear()}-01-01`;
      } else {
        sEl.value = todayStr(-(Number(preset) - 1));
      }
      renderReports();
    }

    function selectReportTag(tg) {
      reportSelectedTag = tg;
      renderReports();
    }

    function renderReports() {
      ['month', 'year', 'custom', 'tag'].forEach(k => {
        const btn = document.getElementById('repScope' + k[0].toUpperCase() + k.slice(1));
        if (btn) btn.classList.toggle('active', reportScope === k);
      });
      document.getElementById('repYearCtrl').style.display = reportScope === 'year' ? 'block' : 'none';
      document.getElementById('repCustomCtrl').style.display = reportScope === 'custom' ? 'block' : 'none';
      document.getElementById('repTagCtrl').style.display = reportScope === 'tag' ? 'block' : 'none';
      document.getElementById('repYearLabel').textContent = `${reportYear} 年`;

      document.getElementById('repTypeExp').classList.toggle('active', repChartType === 'expense');
      document.getElementById('repTypeInc').classList.toggle('active', repChartType === 'income');

      const now = new Date();
      let scopedAll = [];
      let titlePrefix = '';
      let daysSpan = 30;

      let prevExpForMom = null, prevIncForMom = null;
      if (reportScope === 'month') {
        const curCyc = getCycleDateRange(viewYear, viewMonth);
        const prevDt = new Date(viewYear, viewMonth - 1, 1);
        const prevCyc = getCycleDateRange(prevDt.getFullYear(), prevDt.getMonth());
        scopedAll = transactions.filter(t => isTxInCycle(t, curCyc));
        const prevAll = transactions.filter(t => isTxInCycle(t, prevCyc));
        prevExpForMom = prevAll.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
        prevIncForMom = prevAll.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
        titlePrefix = curCyc.label;
        const todayS = todayStr();
        const effEnd = todayS < curCyc.endStr && todayS >= curCyc.startStr ? parseLocalDate(todayS) : curCyc.end;
        daysSpan = Math.max(1, Math.round((effEnd - curCyc.start) / 86400000) + 1);
      } else if (reportScope === 'year') {
        scopedAll = transactions.filter(t => {
          const d = parseLocalDate(t.date);
          return d && d.getFullYear() === reportYear;
        });
        titlePrefix = `${reportYear} 全年度`;
        const isCurY = reportYear === now.getFullYear();
        const startY = new Date(reportYear, 0, 1);
        daysSpan = isCurY ? Math.max(1, Math.floor((now - startY) / 86400000) + 1) : 365;
      } else if (reportScope === 'custom') {
        const sStr = document.getElementById('repStartDate').value || todayStr(-29);
        const eStr = document.getElementById('repEndDate').value || todayStr(0);
        scopedAll = transactions.filter(t => t.date && t.date >= sStr && t.date <= eStr);
        titlePrefix = `${sStr.slice(5)} ~ ${eStr.slice(5)}`;
        const sd = parseLocalDate(sStr), ed = parseLocalDate(eStr);
        daysSpan = (sd && ed) ? Math.max(1, Math.round((ed - sd) / 86400000) + 1) : 30;
      } else {
        // #Tag Project Report
        const tagCounts = {};
        transactions.forEach(t => (t.tags || []).forEach(tg => { tagCounts[tg] = (tagCounts[tg] || 0) + Number(t.amount || 0); }));
        const allTags = Object.keys(tagCounts).sort((a, b) => tagCounts[b] - tagCounts[a]);
        if (!reportSelectedTag || (reportSelectedTag !== '__ALL__' && !allTags.includes(reportSelectedTag))) {
          reportSelectedTag = allTags[0] || '__ALL__';
        }
        const chipsEl = document.getElementById('repTagChips');
        if (chipsEl) {
          chipsEl.innerHTML = allTags.length
            ? `<button type="button" class="chip ${reportSelectedTag === '__ALL__' ? 'active' : ''}" onclick="selectReportTag('__ALL__')">全部有標籤</button>` +
              allTags.map(tg => `<button type="button" class="chip ${reportSelectedTag === tg ? 'active' : ''}" onclick="selectReportTag('${escapeHtml(tg)}')">#${escapeHtml(tg)} (${fmtMoney(tagCounts[tg])})</button>`).join('')
            : '<span style="font-size:12px;color:var(--text-sec)">尚未在任何明細加入 #標籤（記一筆 → 🏷️ 更多 可加標籤）</span>';
        }
        scopedAll = reportSelectedTag === '__ALL__'
          ? transactions.filter(t => Array.isArray(t.tags) && t.tags.length > 0)
          : transactions.filter(t => Array.isArray(t.tags) && t.tags.includes(reportSelectedTag));
        titlePrefix = reportSelectedTag === '__ALL__' ? '全部 #標籤專案' : `#${reportSelectedTag} 專案`;
        daysSpan = Math.max(1, new Set(scopedAll.map(t => t.date)).size);
      }

      document.getElementById('repMonthTitle').textContent = `${titlePrefix} ${repChartType === 'expense' ? '支出' : '收入'}分析`;

      const scopeExp = scopedAll.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
      const scopeInc = scopedAll.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
      const scopeNet = scopeInc - scopeExp;

      const buildMomBadge = (curV, prevV, higherIsGood) => {
        if (prevV === null || !(prevV > 0)) return '';
        const diffPct = Math.round(((curV - prevV) / prevV) * 100);
        if (diffPct === 0) return '<div class="mom-badge flat">持平上期</div>';
        const isUp = diffPct > 0;
        const cls = (isUp === higherIsGood) ? 'dn-good' : 'up-bad';
        return `<div class="mom-badge ${cls}">較上期 ${isUp ? '▲' : '▼'}${Math.abs(diffPct)}%</div>`;
      };
      const sumEl = document.getElementById('repScopeSummary');
      if (sumEl) {
        sumEl.innerHTML = `
          <div style="background:var(--bg-sub);padding:9px;border-radius:11px;">
            <div style="font-size:10.5px;color:var(--text-sec)">期間收入</div>
            <div style="font-size:14.5px;font-weight:800;color:var(--income);margin-top:2px;">${fmtMoney(scopeInc)}</div>
            ${buildMomBadge(scopeInc, prevIncForMom, true)}
          </div>
          <div style="background:var(--bg-sub);padding:9px;border-radius:11px;">
            <div style="font-size:10.5px;color:var(--text-sec)">期間支出</div>
            <div style="font-size:14.5px;font-weight:800;color:var(--expense);margin-top:2px;">${fmtMoney(scopeExp)}</div>
            ${buildMomBadge(scopeExp, prevExpForMom, false)}
          </div>
          <div style="background:var(--bg-sub);padding:9px;border-radius:11px;">
            <div style="font-size:10.5px;color:var(--text-sec)">期間結餘</div>
            <div style="font-size:14.5px;font-weight:800;color:${scopeNet >= 0 ? 'var(--income)' : 'var(--expense)'};margin-top:2px;">${fmtMoney(scopeNet, true)}</div>
          </div>`;
      }

      document.getElementById('repDailyAvg').textContent = fmtMoney(scopeExp / Math.max(1, daysSpan));
      const saveRate = scopeInc > 0 ? Math.round(((scopeInc - scopeExp) / scopeInc) * 100) : 0;
      const srEl = document.getElementById('repSaveRate');
      srEl.textContent = `${saveRate}%`;
      srEl.style.color = saveRate >= 20 ? 'var(--income)' : (saveRate >= 0 ? 'var(--amber)' : 'var(--expense)');
      renderLocalReportInsights({ scopeExp, scopeInc, saveRate, daysSpan, scopedAll, prevExpForMom });
      if (window.AppInsights) {
        AppInsights.renderSamePeriodCompareBox(getCycleDateRange(viewYear, viewMonth));
        AppInsights.renderFixedExpenseRadar();
      }

      const targetTx = scopedAll.filter(t => t.type === repChartType);
      const total = targetTx.reduce((s, t) => s + Number(t.amount || 0), 0);
      const map = {}; targetTx.forEach(t => { map[t.category] = (map[t.category] || 0) + Number(t.amount || 0); });
      const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);

      const donutArea = document.getElementById('donutArea'), barsArea = document.getElementById('repCatBars');
      if (!entries.length || total <= 0) {
        donutArea.innerHTML = '<div class="empty-state">此區間尚無此類型的交易資料</div>'; barsArea.innerHTML = '';
      } else {
        const r = 62, c = 2 * Math.PI * r; let offset = 0;
        const segments = entries.map(([cat, amt]) => {
          const meta = getCatMeta(repChartType, cat), dash = (amt / total) * c;
          const seg = `<circle cx="82" cy="82" r="${r}" fill="none" stroke="${meta.color}" stroke-width="22" stroke-dasharray="${dash.toFixed(2)} ${(c - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 82 82)" />`;
          offset += dash; return seg;
        }).join('');
        donutArea.innerHTML = `<div class="donut-svg-box"><svg width="164" height="164" viewBox="0 0 164 164">${segments}</svg><div class="donut-center"><div style="font-size:11px;color:var(--text-sec)">總${repChartType === 'expense' ? '支出' : '收入'}</div><div style="font-size:18px;font-weight:800">${fmtMoney(total)}</div></div></div>`;
        barsArea.innerHTML = entries.map(([cat, amt]) => {
          const meta = getCatMeta(repChartType, cat), pct = Math.round((amt / total) * 100);
          return `<div class="cat-bar-row"><div class="cat-bar-top"><span>${meta.emoji} ${escapeHtml(cat)}</span><strong>${fmtMoney(amt)} <span style="color:var(--text-sec);font-weight:500">(${pct}%)</span></strong></div><div class="bar-bg"><div class="bar-fill" style="width:${pct}%;background:${meta.color}"></div></div></div>`;
        }).join('');
      }

      // Show itemized list when in #Tag Project mode
      const tagDetailCard = document.getElementById('repTagDetailCard');
      if (reportScope === 'tag') {
        tagDetailCard.style.display = 'block';
        document.getElementById('repTagDetailTitle').textContent = `${titlePrefix}明細（共 ${scopedAll.length} 筆）`;
        const sortedTagTx = [...scopedAll].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        document.getElementById('repTagDetailList').innerHTML = sortedTagTx.length
          ? sortedTagTx.slice(0, 40).map(tx => {
              const meta = getCatMeta(tx.type, tx.category);
              return `
                <div class="tx-row" onclick="openQuickAdd('${tx.id}')">
                  <div class="cat-circle" style="background:${meta.color}24;color:${meta.color}">${meta.emoji}</div>
                  <div class="tx-body">
                    <div class="tx-title">${escapeHtml(tx.title || tx.category)}</div>
                    <div class="tx-sub"><span>${tx.date}</span> · <span>${escapeHtml(tx.category)}</span></div>
                  </div>
                  <div class="tx-right"><div class="tx-amt ${tx.type}">${tx.type === 'income' ? '+' : '-'}${fmtMoney(tx.amount)}</div></div>
                </div>`;
            }).join('')
          : '<div class="empty-state">尚無明細</div>';
      } else {
        tagDetailCard.style.display = 'none';
      }

      // Top 10 Single-Expense Ranking (MOZE 3.0 style)
      const top10ListEl = document.getElementById('repTop10List');
      const top10BadgeEl = document.getElementById('repTop10Badge');
      if (top10ListEl) {
        const expTop = scopedAll
          .filter(t => t.type === 'expense')
          .sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))
          .slice(0, 10);
        if (top10BadgeEl) top10BadgeEl.textContent = expTop.length ? `前 ${expTop.length} 大` : '尚無支出';
        if (!expTop.length) {
          top10ListEl.innerHTML = '<div class="empty-state" style="padding:14px 0;">此期間尚無支出紀錄</div>';
        } else {
          const medals = ['🥇', '🥈', '🥉'];
          top10ListEl.innerHTML = expTop.map((tx, idx) => {
            const meta = getCatMeta('expense', tx.category);
            const accName = getAccountById(tx.accountId).name;
            const rankCls = idx < 3 ? `r${idx + 1}` : '';
            const rankTxt = idx < 3 ? medals[idx] : String(idx + 1);
            return `
              <div class="top10-row" onclick="openQuickAdd('${tx.id}')">
                <div class="top10-rank ${rankCls}">${rankTxt}</div>
                <div class="cat-circle" style="width:32px;height:32px;font-size:15px;background:${meta.color}22;color:${meta.color}">${meta.emoji}</div>
                <div class="tx-body">
                  <div class="tx-title">${escapeHtml(tx.title || tx.subcat || tx.category)}</div>
                  <div class="tx-sub"><span>${tx.date}</span> · <span>${escapeHtml(accName)}</span></div>
                </div>
                <div class="tx-right"><div class="tx-amt expense">-${fmtMoney(tx.amount)}</div></div>
              </div>`;
          }).join('');
        }
      }

      // Trend Chart: 12-Month Full Year Bar Chart in 'year' mode, 6-Month Cashflow Trend otherwise
      const trendCard = document.getElementById('repTrendCard');
      const trendTitle = document.getElementById('repTrendTitle');
      if (reportScope === 'year') {
        trendCard.style.display = 'block';
        trendTitle.textContent = `${reportYear} 年 1~12 月收支總覽`;
        const yMonths = [];
        for (let m = 0; m < 12; m++) {
          const txM = transactions.filter(t => { const td = parseLocalDate(t.date); return td && td.getFullYear() === reportYear && td.getMonth() === m; });
          const inc = txM.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
          const exp = txM.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
          yMonths.push({ label: `${m + 1}`, inc, exp });
        }
        const maxVal = Math.max(1000, ...yMonths.flatMap(m => [m.inc, m.exp]));
        const svgBars = yMonths.map((m, i) => {
          const x = i * 28 + 6;
          const hInc = Math.round((m.inc / maxVal) * 88);
          const hExp = Math.round((m.exp / maxVal) * 88);
          return `
            <rect x="${x}" y="${100 - hInc}" width="9" height="${Math.max(2, hInc)}" rx="3" fill="#34D399" opacity="0.9"/>
            <rect x="${x + 10}" y="${100 - hExp}" width="9" height="${Math.max(2, hExp)}" rx="3" fill="#FB7185" opacity="0.9"/>
            <text x="${x + 9}" y="116" text-anchor="middle" fill="var(--text-sec)" font-size="9" font-weight="700">${m.label}月</text>`;
        }).join('');
        document.getElementById('trendChartArea').innerHTML = `<svg viewBox="0 0 348 122" width="100%" height="126">${svgBars}</svg>`;
      } else {
        trendCard.style.display = 'block';
        trendTitle.textContent = '近 6 個月收支趨勢';
        const months = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(viewYear, viewMonth - i, 1);
          const y = d.getFullYear(), m = d.getMonth();
          const txM = transactions.filter(t => { const td = parseLocalDate(t.date); return td && td.getFullYear() === y && td.getMonth() === m; });
          const inc = txM.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount || 0), 0);
          const exp = txM.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount || 0), 0);
          months.push({ label: `${m + 1}月`, inc, exp });
        }
        const maxVal = Math.max(1000, ...months.flatMap(m => [m.inc, m.exp]));
        const svgBars = months.map((m, i) => {
          const x = i * 54 + 14;
          const hInc = Math.round((m.inc / maxVal) * 90);
          const hExp = Math.round((m.exp / maxVal) * 90);
          return `
            <rect x="${x}" y="${102 - hInc}" width="13" height="${Math.max(2, hInc)}" rx="4" fill="#34D399" opacity="0.9"/>
            <rect x="${x + 16}" y="${102 - hExp}" width="13" height="${Math.max(2, hExp)}" rx="4" fill="#FB7185" opacity="0.9"/>
            <text x="${x + 14}" y="118" text-anchor="middle" fill="var(--text-sec)" font-size="10" font-weight="700">${m.label}</text>`;
        }).join('');
        document.getElementById('trendChartArea').innerHTML = `<svg viewBox="0 0 338 124" width="100%" height="126">${svgBars}</svg>`;
      }
    }

    function renderCategoryBudgets() {
      const curCycle = getCycleDateRange(viewYear, viewMonth);
      const monthExpTx = transactions.filter(t => t.type === 'expense' && isTxInCycle(t, curCycle));
      const totalExp = monthExpTx.reduce((s, t) => s + Number(t.amount || 0), 0);
      const totalB = Number(settings.monthlyBudget || 15000);
      const totalRemain = totalB - totalExp;
      const totalPct = totalB > 0 ? Math.min(100, Math.round((totalExp / totalB) * 100)) : 0;
      const totalColor = totalPct >= 100 ? 'var(--expense)' : (totalPct >= 80 ? 'var(--amber)' : 'var(--income)');
      document.getElementById('totalBudgetSummary').innerHTML = `
        <div class="mb-budget-top" style="margin-bottom:8px;">
          <div>
            <div style="font-size:12px;color:var(--text-sec)">本月總支出 / 總預算</div>
            <div style="font-size:18px;font-weight:800;margin-top:2px;">${fmtMoney(totalExp)} <span style="font-size:13px;font-weight:600;color:var(--text-sec)">/ ${fmtMoney(totalB)}</span></div>
          </div>
          <span class="badge ${totalPct >= 100 ? 'red' : (totalPct >= 80 ? 'amber' : 'green')}" style="font-size:12px;padding:4px 9px;">${totalPct}%</span>
        </div>
        <div class="mb-budget-track"><div class="mb-budget-fill" style="width:${totalPct}%;background:${totalColor}"></div></div>
        <div class="mb-budget-foot">
          <span>總預算 ${fmtMoney(totalB)}</span>
          <span style="color:${totalRemain >= 0 ? 'var(--income)' : 'var(--expense)'}">${totalRemain >= 0 ? '剩餘 ' + fmtMoney(totalRemain) : '已超支 ' + fmtMoney(-totalRemain)}</span>
        </div>`;

      const spentByCat = {};
      monthExpTx.forEach(t => { spentByCat[t.category] = (spentByCat[t.category] || 0) + Number(t.amount || 0); });

      const allExpCats = getAllCats('expense');
      const activeBudgets = allExpCats.filter(c => Number(categoryBudgets[c.id] || 0) > 0);
      const unbudgeted = allExpCats.filter(c => !(Number(categoryBudgets[c.id] || 0) > 0));

      let listHtml = '';
      if (activeBudgets.length) {
        listHtml += activeBudgets.map(c => {
          const spent = spentByCat[c.id] || 0;
          const limit = Number(categoryBudgets[c.id] || 0);
          const remain = limit - spent;
          const pct = Math.min(100, Math.round((spent / Math.max(1, limit)) * 100));
          const fillCol = pct >= 100 ? 'var(--expense)' : (pct >= 80 ? 'var(--amber)' : '#10B981');
          return `
            <div class="mb-budget-card" onclick="promptCategoryBudget('${escapeHtml(c.id)}')">
              <div class="mb-budget-top">
                <div class="mb-budget-left">
                  <div class="mb-budget-icon" style="background:${c.color}28;color:${c.color}">${c.emoji}</div>
                  <div>
                    <div class="mb-budget-name">${escapeHtml(c.id)}</div>
                    <div style="font-size:11px;color:var(--text-sec)">使用 ${pct}%</div>
                  </div>
                </div>
                <div class="mb-budget-spent" style="color:${spent > 0 ? 'var(--text)' : 'var(--text-sec)'}">-${fmtMoney(spent)}</div>
              </div>
              <div class="mb-budget-track"><div class="mb-budget-fill" style="width:${pct}%;background:${fillCol}"></div></div>
              <div class="mb-budget-foot">
                <span>預算 ${fmtMoney(limit)}</span>
                <span style="color:${remain >= 0 ? 'var(--text-sec)' : 'var(--expense)'}">${remain >= 0 ? '剩餘 ' + fmtMoney(remain) : '超支 ' + fmtMoney(-remain)}</span>
              </div>
            </div>`;
        }).join('');
      } else {
        listHtml += '<div class="sync-status-card" style="margin-bottom:10px;">尚未設定個別分類預算喔～點下方分類就能讓橘豚幫你盯緊每個分類的預算！</div>';
      }

      if (unbudgeted.length) {
        listHtml += `<div style="font-size:11.5px;font-weight:700;color:var(--text-sec);margin:10px 0 7px;">＋ 點選分類加入預算卡片</div><div class="chips budget-add-chips">` +
          unbudgeted.map(c => {
            const spent = spentByCat[c.id] || 0;
            return `<button type="button" class="chip" onclick="promptCategoryBudget('${escapeHtml(c.id)}')">${c.emoji} ${escapeHtml(c.id)}${spent > 0 ? ' (' + fmtMoney(spent) + ')' : ''}</button>`;
          }).join('') + `</div>`;
      }
      document.getElementById('categoryBudgetsList').innerHTML = listHtml;

      // Credit & Debit Card Category-Aware Cashback Board inside Budgets tab (v2.6)
      const rewardCards = accounts.filter(a => window.CardRewards ? CardRewards.isRewardAccount(a) : (a.group === 'credit' && (Number(a.cashbackRate || 0) > 0 || Number(a.cashbackCap || 0) > 0)));
      const rwCardWrap = document.getElementById('budgetCardRewardsCard');
      if (rwCardWrap) {
        if (!rewardCards.length) {
          rwCardWrap.style.display = 'none';
        } else {
          rwCardWrap.style.display = 'block';
          let totalEstCash = 0, totalEstPts = 0;
          const rwHtml = rewardCards.map(a => {
            const rw = calcCardMonthlyReward(a);
            if (rw.unit === '點') totalEstPts += rw.estReward;
            else totalEstCash += rw.estReward;
            const rwStr = window.CardRewards ? CardRewards.fmtRewardVal(rw.estReward, rw.unit) : fmtMoney(rw.estReward);
            const fillCol = rw.cap > 0 ? (rw.capPct >= 100 ? 'var(--expense)' : (rw.capPct >= 80 ? 'var(--amber)' : '#10B981')) : 'var(--accent)';
            const catDesc = rw.hasBonusCats ? `加碼 ${rw.bonusRate}%（${rw.bonusCats.slice(0, 3).join('·')}${rw.bonusCats.length > 3 ? '…' : ''}）` : `全通路 ${rw.rate}%`;
            const splitHint = rw.hasBonusCats && rw.generalSpent > 0 ? ` · 一般消費 ${fmtMoney(rw.generalSpent)}（不佔上限）` : '';
            return `
              <div class="mb-budget-card" onclick="openAccountModal('${a.id}')">
                <div class="mb-budget-top">
                  <div class="mb-budget-left">
                    <div class="mb-budget-icon" style="background:${a.color || '#E11D48'}28;color:${a.color || '#E11D48'}">${a.group === 'credit' ? '💳' : '🏦'}</div>
                    <div>
                      <div class="mb-budget-name">${escapeHtml(a.name)}</div>
                      <div style="font-size:11px;color:var(--income);font-weight:700;">${escapeHtml(catDesc)} · 預估 +${rwStr}</div>
                    </div>
                  </div>
                  <div class="mb-budget-spent">${fmtMoney(rw.monthSpent)}</div>
                </div>
                ${rw.cap > 0 ? `
                  <div class="mb-budget-track"><div class="mb-budget-fill" style="width:${rw.capPct}%;background:${fillCol}"></div></div>
                  <div class="mb-budget-foot">
                    <span>加碼已刷 ${fmtMoney(rw.bonusSpent)} / ${fmtMoney(rw.cap)}${splitHint}</span>
                    <span style="color:${rw.remaining === 0 ? 'var(--expense)' : 'var(--text-sec)'}">${rw.remaining === 0 ? '已刷滿上限' : '還可刷 ' + fmtMoney(rw.remaining)}</span>
                  </div>` : `<div class="mb-budget-foot"><span>無刷卡上限${splitHint}</span><span>點此調整回饋</span></div>`}
              </div>`;
          }).join('');
          const bdgParts = [];
          if (totalEstCash > 0 || totalEstPts === 0) bdgParts.push(`+${fmtMoney(totalEstCash)}`);
          if (totalEstPts > 0) bdgParts.push(`+${totalEstPts.toLocaleString('zh-TW')}點`);
          document.getElementById('budgetTotalRewardBadge').textContent = `本月預估 ${bdgParts.join(' / ')}`;
          document.getElementById('budgetCardRewardsList').innerHTML = rwHtml;
        }
      }
    }

    function promptCategoryBudget(catId) {
      const cur = categoryBudgets[catId] || '';
      const val = prompt(`設定「${catId}」的每月支出預算（填 0 清除上限）：`, cur);
      if (val === null) return;
      const num = parseFloat(val);
      if (isNaN(num) || num <= 0) delete categoryBudgets[catId];
      else categoryBudgets[catId] = Math.round(num);
      saveAllData(true); renderCategoryBudgets(); showToast(`已更新「${catId}」預算`);
    }


