// SmartExpense Pro v21.0 — Quick-Add MOZE Controller & Categories
    // ==================== QUICK-ADD v13 VISUAL MOZE CONTROLLER ====================
    let qaKeypadCollapsed = false;

    function setQaKeypadState(collapsed) {
      qaKeypadCollapsed = !!collapsed;
      const grid = document.getElementById('qaKeypadGrid');
      const btn = document.getElementById('qaKpToggleBtn');
      if (grid) grid.classList.toggle('collapsed', qaKeypadCollapsed);
      if (btn) btn.textContent = qaKeypadCollapsed ? '展開計算機 ▴' : '收合鍵盤 ▾';
    }
    function toggleQaKeypad() { setQaKeypadState(!qaKeypadCollapsed); }
    function expandQaKeypad() { if (qaKeypadCollapsed) setQaKeypadState(false); }
    function collapseQaKeypadForTyping() {
      // On small screens, gently collapse keypad while typing note so mobile keyboard has room
      if (window.innerHeight < 760) setQaKeypadState(true);
    }

    function selectQaInstallment(val) {
      document.getElementById('qaInstallments').value = String(val);
      onInstallmentSelectChange();
    }

    function renderQaInstallmentPills() {
      const cur = document.getElementById('qaInstallments').value || '1';
      const opts = [
        { v: '1', l: '一次付清' },
        { v: '3', l: '3期' },
        { v: '6', l: '6期' },
        { v: '12', l: '12期' },
        { v: '24', l: '24期' },
        { v: 'custom', l: '自訂期數' }
      ];
      const box = document.getElementById('qaInstPills');
      if (box) {
        box.innerHTML = opts.map(o =>
          `<button type="button" class="subcat-pill ${cur === o.v ? 'active' : ''}" onclick="selectQaInstallment('${o.v}')">${o.l}</button>`
        ).join('');
      }
      const hint = document.getElementById('qaInstPreviewHint');
      if (hint) {
        const amt = evalMathExpr(kpExpr);
        let n = cur === 'custom' ? (parseInt(document.getElementById('qaCustomInstCount').value, 10) || 0) : (parseInt(cur, 10) || 1);
        const feeVal = Math.max(0, Math.round(parseFloat(document.getElementById('qaInstFeeAmount')?.value) || 0));
        const feeMode = document.getElementById('qaInstFeeMode')?.value || 'first';
        if (n > 1 && amt > 0) {
          const basePer = Math.round(amt / n);
          if (feeVal > 0) {
            if (feeMode === 'per_term') hint.textContent = `每期約 ${fmtMoneyRaw(basePer + feeVal)}（含費$${feeVal}）`;
            else if (feeMode === 'split_all') hint.textContent = `每期約 ${fmtMoneyRaw(Math.round((amt + feeVal) / n))}（含總費）`;
            else hint.textContent = `首期 ${fmtMoneyRaw(basePer + feeVal)} · 後續 ${fmtMoneyRaw(basePer)}`;
          } else {
            hint.textContent = `每期約 ${fmtMoneyRaw(basePer)} × ${n} 期`;
          }
        } else if (n > 1) {
          hint.textContent = `將自動拆成 ${n} 個月`;
        } else {
          hint.textContent = '一次付清';
        }
      }
    }

    function onInstallmentSelectChange() {
      const val = document.getElementById('qaInstallments').value;
      const isCustom = val === 'custom';
      const isInst = val !== '1';
      document.getElementById('qaCustomInstRow').style.display = isCustom ? 'grid' : 'none';
      const feeRow = document.getElementById('qaInstFeeRow');
      if (feeRow) feeRow.style.display = isInst ? 'grid' : 'none';
      if (!isInst) {
        const fInp = document.getElementById('qaInstFeeAmount');
        if (fInp) fInp.value = '';
      }
      renderQaInstallmentPills();
      updateCalcDisplay();
    }

    let qaManualInstEnabled = false;

    function toggleManualQaInstallment() {
      qaManualInstEnabled = !qaManualInstEnabled;
      if (qaManualInstEnabled && document.getElementById('qaInstallments').value === '1') {
        document.getElementById('qaInstallments').value = '3';
      }
      updateInstallmentVisibility();
    }

    function updateInstallmentVisibility() {
      const editId = document.getElementById('qaEditId').value;
      const acc = getAccountById(document.getElementById('qaAccount').value);
      const isExpNew = (!editId && qaType === 'expense' && !!acc);
      const isCredit = !!(acc && acc.group === 'credit');

      const toggleWrap = document.getElementById('qaNonCreditInstToggleWrap');
      const toggleBtn = document.getElementById('qaNonCreditInstToggleBtn');
      if (toggleWrap) toggleWrap.style.display = (isExpNew && !isCredit) ? 'flex' : 'none';
      if (toggleBtn) {
        toggleBtn.classList.toggle('active', qaManualInstEnabled);
        toggleBtn.textContent = qaManualInstEnabled ? '✓ 已開啟分期（點擊收合）' : '📆 拆成分期（紙本 / 二十一世紀等）';
      }

      const show = isExpNew && (isCredit || qaManualInstEnabled);
      document.getElementById('qaInstallmentBar').style.display = show ? 'block' : 'none';
      const titleEl = document.getElementById('qaInstBarTitle');
      const chRow = document.getElementById('qaInstChannelRow');
      const chSel = document.getElementById('qaInstChannel');
      if (titleEl) titleEl.textContent = isCredit ? '💳 信用卡分期設定' : '📆 分期付款（紙本 / 分期 App）';
      if (chRow) chRow.style.display = (show && !isCredit) ? 'block' : 'none';
      if (chSel && isCredit) chSel.value = '信用卡分期';

      if (!show) {
        document.getElementById('qaInstallments').value = '1';
        document.getElementById('qaCustomInstRow').style.display = 'none';
        const feeRow = document.getElementById('qaInstFeeRow');
        if (feeRow) feeRow.style.display = 'none';
        const fInp = document.getElementById('qaInstFeeAmount');
        if (fInp) fInp.value = '';
      } else {
        onInstallmentSelectChange();
      }
    }

    function renderQaAccountCards() {
      const activeId = document.getElementById('qaAccount').value || (accounts[0] && accounts[0].id);
      const strip = document.getElementById('qaAccountCards');
      if (!strip) return;
      strip.innerHTML = accounts.map(a => {
        const bal = calcAccountBalance(a.id);
        const isActive = a.id === activeId;
        const color = a.color || '#2563EB';
        const balLabel = a.group === 'credit'
          ? (bal < 0 ? `已刷 ${fmtMoney(Math.abs(bal))}` : '已繳清')
          : fmtMoney(bal);
        let cardHintHtml = '';
        if (a.group === 'credit') {
          const hints = [];
          const rate = Number(a.cashbackRate || 0);
          const cap = Number(a.cashbackCap || 0);
          if (rate > 0) {
            if (cap > 0) {
              const cyc = getCycleDateRange(viewYear, viewMonth);
              const used = transactions.filter(t => t.type === 'expense' && t.accountId === a.id && isTxInCycle(t, cyc)).reduce((s, t) => s + Number(t.amount || 0), 0);
              const remCap = Math.max(0, cap - used);
              hints.push(remCap > 0 ? `🎁剩${fmtMoney(remCap)}` : '🎁已滿額');
            } else {
              hints.push(`🎁${rate}%`);
            }
          }
          const bDay = parseInt(a.billingDay || 0, 10);
          if (bDay >= 1 && bDay <= 28) {
            const todayD = new Date().getDate();
            const daysSinceBill = (todayD - bDay + 31) % 31;
            const daysToBill = daysUntilBillingDay(bDay);
            if (daysSinceBill >= 0 && daysSinceBill <= 3) hints.push('✨剛結帳');
            else if (daysToBill <= 3) hints.push(`⏳${daysToBill}天結帳`);
          }
          if (hints.length) cardHintHtml = `<div class="qa-acc-hint">${hints.join(' · ')}</div>`;
        }
        const styleStr = isActive ? `border-color:${color};background:${color}1F;` : '';
        return `
          <button type="button" class="qa-acc-card ${isActive ? 'active' : ''}" style="${styleStr}" onclick="selectQaAccount('${escapeHtml(a.id)}')">
            <div class="qa-acc-dot" style="background:${color}">${GROUP_META[a.group].emoji}</div>
            <div class="qa-acc-text">
              <div class="qa-acc-name">${escapeHtml(a.name)}</div>
              <div class="qa-acc-bal">${balLabel}</div>
              ${cardHintHtml}
            </div>
          </button>`;
      }).join('');
      const acc = getAccountById(activeId);
      const balHint = document.getElementById('qaAccBalHint');
      if (balHint && acc) {
        const b = calcAccountBalance(acc.id);
        balHint.textContent = acc.group === 'credit'
          ? `目前總已刷 ${fmtMoney(Math.max(0, -b))}`
          : `可用 ${fmtMoney(b)}`;
      }
    }

    function selectQaAccount(accId) {
      document.getElementById('qaAccount').value = accId;
      onQaAccountSelectChange();
    }

    function onQaAccountSelectChange() {
      renderQaAccountCards();
      updateInstallmentVisibility();
      updateCalcDisplay();
    }

    function swapTransferAccounts() {
      const fEl = document.getElementById('qaFromAccount');
      const tEl = document.getElementById('qaToAccount');
      const tmp = fEl.value;
      fEl.value = tEl.value;
      tEl.value = tmp;
      updateTransferFlowVisuals();
    }

    function setQaTransferFee(val) {
      document.getElementById('qaTransferFee').value = val === 0 ? '' : String(val);
      updateTransferFlowVisuals();
    }

    function updateTransferFlowVisuals() {
      const fId = document.getElementById('qaFromAccount').value;
      const tId = document.getElementById('qaToAccount').value;
      const fee = parseFloat(document.getElementById('qaTransferFee').value) || 0;
      const fBalEl = document.getElementById('qaFromBalText');
      const tBalEl = document.getElementById('qaToBalText');
      if (fBalEl) fBalEl.textContent = `目前 ${fmtMoney(calcAccountBalance(fId))}`;
      if (tBalEl) tBalEl.textContent = `目前 ${fmtMoney(calcAccountBalance(tId))}`;
      const b0 = document.getElementById('qaFeeBtn0');
      const b15 = document.getElementById('qaFeeBtn15');
      if (b0) b0.classList.toggle('active', fee === 0);
      if (b15) b15.classList.toggle('active', fee === 15);
      updateCalcDisplay();
    }

    function setQaQuickDate(offsetDays) {
      const ds = todayStr(offsetDays);
      document.getElementById('qaDate').value = ds;
      document.getElementById('qaDateTrf').value = ds;
      syncQaDateVisuals();
    }

    function onQaDateChange() {
      const ds = document.getElementById('qaDate').value || todayStr();
      document.getElementById('qaDateTrf').value = ds;
      syncQaDateVisuals();
    }

    function syncQaDateVisuals() {
      const ds = document.getElementById('qaDate').value || todayStr();
      document.getElementById('qaDateTrf').value = ds;
      const t0 = todayStr(0), t1 = todayStr(-1), t2 = todayStr(-2);
      const c0 = document.getElementById('qaDateChip0');
      const c1 = document.getElementById('qaDateChip1');
      const c2 = document.getElementById('qaDateChip2');
      if (c0) c0.classList.toggle('active', ds === t0);
      if (c1) c1.classList.toggle('active', ds === t1);
      if (c2) c2.classList.toggle('active', ds === t2);

      const hint = document.getElementById('qaDateWeekdayHint');
      if (hint) {
        const dt = parseLocalDate(ds);
        const wk = ['日', '一', '二', '三', '四', '五', '六'];
        if (ds === t0) hint.textContent = `今天 · 週${dt ? wk[dt.getDay()] : ''}`;
        else if (ds === t1) hint.textContent = `昨天 · 週${dt ? wk[dt.getDay()] : ''}`;
        else if (ds === t2) hint.textContent = `前天 · 週${dt ? wk[dt.getDay()] : ''}`;
        else hint.textContent = dt ? `${dt.getMonth() + 1}/${dt.getDate()} 週${wk[dt.getDay()]}` : ds;
      }
      updateCalcDisplay();
    }

    function updateQaMoreBadge() {
      const btn = document.getElementById('qaMoreBtn');
      if (!btn) return;
      const cnt = qaSelectedTags.length
        + (document.getElementById('qaNote').value.trim() ? 1 : 0)
        + (modalPhotoDataUrl ? 1 : 0);
      const open = document.getElementById('qaExtrasBox').style.display !== 'none';
      btn.classList.toggle('has-data', cnt > 0);
      btn.textContent = cnt > 0 ? `🏷️ 已設 ${cnt} ${open ? '▴' : '▾'}` : `🏷️ 更多 ${open ? '▴' : '▾'}`;
    }

    function openQuickAdd(editId = '', forceType = '') {
      const tx = editId ? transactions.find(t => t.id === editId) : null;
      document.getElementById('qaEditId').value = tx ? tx.id : '';
      document.getElementById('qaModalTitle').textContent = tx ? '編輯明細' : '記一筆';
      document.getElementById('qaDeleteBtn').style.display = tx ? 'inline-block' : 'none';

      const opts = accounts.map(a => `<option value="${a.id}">${GROUP_META[a.group].emoji} ${escapeHtml(a.name)}</option>`).join('');
      document.getElementById('qaAccount').innerHTML = opts;
      document.getElementById('qaFromAccount').innerHTML = opts;
      document.getElementById('qaToAccount').innerHTML = opts;

      qaType = tx ? tx.type : (forceType || 'expense');
      kpExpr = tx ? String(tx.amount) : '';
      qaSelectedTags = tx && Array.isArray(tx.tags) ? [...tx.tags] : [];

      if (tx) {
        qaCategory = tx.category; qaSubcat = tx.subcat || '';
        document.getElementById('qaTitle').value = tx.title || '';
        document.getElementById('qaDate').value = tx.date || todayStr();
        document.getElementById('qaDateTrf').value = tx.date || todayStr();
        document.getElementById('qaAccount').value = tx.accountId || accounts[0].id;
        document.getElementById('qaFromAccount').value = tx.fromAccountId || accounts[0].id;
        document.getElementById('qaToAccount').value = tx.toAccountId || (accounts[1] || accounts[0]).id;
        document.getElementById('qaTransferFee').value = tx.fee || '';
        document.getElementById('qaNote').value = tx.note || '';
        modalPhotoDataUrl = (window.ReceiptDB && ReceiptDB.getSync) ? ReceiptDB.getSync(tx) : (tx.photo || '');
        if (tx.photo && !modalPhotoDataUrl && window.ReceiptDB && ReceiptDB.get) {
          ReceiptDB.get(tx.id).then(u => {
            if (u && document.getElementById('qaEditId').value === tx.id) {
              modalPhotoDataUrl = u;
              syncModalPhotoPreview();
              updateQaMoreBadge();
            }
          });
        }
      } else {
        const list = getAllCats(qaType === 'income' ? 'income' : 'expense');
        qaCategory = list[0].id; qaSubcat = (list[0].subs && list[0].subs[0]) || '';
        document.getElementById('qaTitle').value = '';
        document.getElementById('qaDate').value = todayStr();
        document.getElementById('qaDateTrf').value = todayStr();
        document.getElementById('qaAccount').value = accounts.some(a => a.id === settings.lastAccountId) ? settings.lastAccountId : accounts[0].id;
        document.getElementById('qaFromAccount').value = accounts[0].id;
        document.getElementById('qaToAccount').value = (accounts[1] || accounts[0]).id;
        document.getElementById('qaTransferFee').value = '';
        document.getElementById('qaNote').value = '';
        modalPhotoDataUrl = '';
      }
      document.getElementById('qaPhotoInput').value = '';
      qaManualInstEnabled = false;
      qaUserPickedCat = !!tx;
      qaSmartMultiPending = [];
      const sInp = document.getElementById('qaSmartInput'); if (sInp) sInp.value = '';
      const sMul = document.getElementById('qaSmartMultiBox'); if (sMul) { sMul.style.display = 'none'; sMul.innerHTML = ''; }
      const sBar = document.getElementById('qaSmartBar'); if (sBar) sBar.style.display = 'none';
      const sTog = document.getElementById('qaToggleSmartBtn'); if (sTog) { sTog.style.display = tx ? 'none' : 'inline-flex'; sTog.classList.remove('active'); }
      const aBdg = document.getElementById('qaAutoCatBadgeWrap'); if (aBdg) { aBdg.style.display = 'none'; aBdg.innerHTML = ''; }
      qaCurrency = 'TWD';
      const fxFeeChk = document.getElementById('qaFxOverseasFee'); if (fxFeeChk) fxFeeChk.checked = false;
      renderQaFxBar();
      renderQaFrequentMerchants();
      const qf = document.getElementById('qaInstFeeAmount'); if (qf) qf.value = '';
      const hasExtras = !!(tx && (tx.note || tx.photo));
      document.getElementById('qaExtrasBox').style.display = hasExtras ? 'block' : 'none';
      setQaKeypadState(false);
      toggleQaNewCatBox(false);
      syncModalPhotoPreview();
      setQaType(qaType, true);
      syncQaDateVisuals();
      updateQaMoreBadge();
      document.getElementById('quickAddModal').classList.add('open');
    }

    function closeQuickAdd() { document.getElementById('quickAddModal').classList.remove('open'); }
    function toggleQaExtras() {
      const b = document.getElementById('qaExtrasBox');
      b.style.display = b.style.display === 'none' ? 'block' : 'none';
      updateQaMoreBadge();
    }

    function setQaType(type, preserveCat = false) {
      qaType = type;
      document.getElementById('qaTypeExp').classList.toggle('active', type === 'expense');
      document.getElementById('qaTypeInc').classList.toggle('active', type === 'income');
      document.getElementById('qaTypeTrf').classList.toggle('active', type === 'transfer');
      document.getElementById('qaCatSection').style.display = type === 'transfer' ? 'none' : 'block';
      document.getElementById('qaAccNormal').style.display = type === 'transfer' ? 'none' : 'block';
      document.getElementById('qaAccTransfer').style.display = type === 'transfer' ? 'block' : 'none';
      if (!preserveCat && type !== 'transfer') {
        const list = getAllCats(type);
        qaCategory = list[0].id; qaSubcat = (list[0].subs && list[0].subs[0]) || '';
      }
      renderQaCategories();
      renderQaAccountCards();
      renderQaTags();
      renderQaFrequentMerchants();
      updateInstallmentVisibility();
      if (type === 'transfer') updateTransferFlowVisuals();
      else updateCalcDisplay();
    }

    function resetQaNewCatToFresh() {
      qaNewCatMode = 'fresh';
      const t = document.getElementById('qaNewCatTitle');
      const hint = document.getElementById('qaNewCatHint');
      const resetBtn = document.getElementById('qaNewCatResetBtn');
      const saveBtn = document.getElementById('qaNewCatSaveBtn');
      if (t) t.textContent = qaType === 'income' ? '＋ 建立全新收入分類' : '＋ 建立全新支出分類';
      if (hint) hint.style.display = 'none';
      if (resetBtn) resetBtn.style.display = 'none';
      if (saveBtn) saveBtn.textContent = '建立新分類並立即選用';
      document.getElementById('qaNewCatEmoji').value = '⭐';
      document.getElementById('qaNewCatName').value = '';
      document.getElementById('qaNewCatSubs').value = '';
      document.getElementById('qaNewCatColor').value = '#3B82F6';
      renderEmojiAndColorPickers('qa');
      setTimeout(() => document.getElementById('qaNewCatName').focus(), 60);
    }

    function prefillQaNewCatFromActive() {
      const list = getAllCats(qaType);
      const active = list.find(c => c.id === qaCategory);
      if (!active) { resetQaNewCatToFresh(); return; }
      qaNewCatMode = 'prefill';
      document.getElementById('qaNewCatEmoji').value = active.emoji || '⭐';
      document.getElementById('qaNewCatName').value = active.id || '';
      document.getElementById('qaNewCatColor').value = active.color || '#3B82F6';
      const t = document.getElementById('qaNewCatTitle');
      const hint = document.getElementById('qaNewCatHint');
      const resetBtn = document.getElementById('qaNewCatResetBtn');
      const saveBtn = document.getElementById('qaNewCatSaveBtn');
      if (t) t.textContent = `＋ 為「${active.emoji} ${active.id}」新增子分類`;
      if (hint) {
        hint.style.display = 'block';
        hint.textContent = `已順勢帶入「${active.emoji} ${active.id}」圖示與代表色，輸入新子分類即可合併加入（想建全新大分類請點右上角）。`;
      }
      if (resetBtn) resetBtn.style.display = 'inline-flex';
      if (saveBtn) saveBtn.textContent = `加入「${active.id}」子分類並選用`;
      // Auto-select matching emoji group tab if possible
      const matchedGrp = CATEGORY_EMOJI_LIBRARY.find(g => g.items.includes(active.emoji));
      if (matchedGrp) activeEmojiGroup.qa = matchedGrp.group;
      renderEmojiAndColorPickers('qa');
    }

    function toggleQaNewCatBox(forceState, prefillActive = true) {
      const box = document.getElementById('qaNewCatBox');
      if (!box) return;
      const open = typeof forceState === 'boolean' ? forceState : (box.style.display === 'none');
      box.style.display = open ? 'block' : 'none';
      if (open) {
        document.getElementById('qaNewCatSubs').value = '';
        if (prefillActive) {
          prefillQaNewCatFromActive();
          collapseQaKeypadForTyping();
          setTimeout(() => document.getElementById('qaNewCatSubs').focus(), 80);
        } else {
          resetQaNewCatToFresh();
          collapseQaKeypadForTyping();
        }
      }
    }

    function upsertCustomCategory_(type, emoji, name, color, subs) {
      customCats[type] = customCats[type] || [];
      const existingAll = getAllCats(type).find(c => c.id === name);
      const customIdx = customCats[type].findIndex(c => c.id === name);
      if (existingAll) {
        const mergedSubs = Array.from(new Set([...(existingAll.subs || []), ...subs]));
        const updatedObj = { id: name, emoji: emoji || existingAll.emoji, color: color || existingAll.color, subs: mergedSubs };
        if (customIdx >= 0) customCats[type][customIdx] = updatedObj;
        else customCats[type].push(updatedObj);
        return { merged: true, cat: updatedObj };
      } else {
        const finalSubs = subs.length ? subs : ['一般'];
        const createdObj = { id: name, emoji, color, subs: finalSubs };
        customCats[type].push(createdObj);
        return { merged: false, cat: createdObj };
      }
    }

    function saveInlineQaCategory() {
      const type = qaType === 'income' ? 'income' : 'expense';
      const emoji = (document.getElementById('qaNewCatEmoji').value || '').trim() || '⭐';
      const name = (document.getElementById('qaNewCatName').value || '').trim();
      const color = document.getElementById('qaNewCatColor').value || '#3B82F6';
      const subsRaw = (document.getElementById('qaNewCatSubs').value || '').trim();
      const subs = subsRaw ? subsRaw.split(/[,，、\s]+/).filter(Boolean) : [];
      if (!name) { showToast('請輸入分類名稱'); return; }
      const existing = getAllCats(type).find(c => c.id === name);
      if (existing && !subs.length && existing.emoji === emoji && existing.color.toUpperCase() === color.toUpperCase()) {
        showToast('請輸入要新增的子分類名稱（例如：咖啡、宵夜）');
        document.getElementById('qaNewCatSubs').focus();
        return;
      }
      const res = upsertCustomCategory_(type, emoji, name, color, subs);
      saveAllData(true);
      qaCategory = name;
      qaSubcat = subs[0] || res.cat.subs[0] || '';
      toggleQaNewCatBox(false);
      setQaKeypadState(false);
      renderQaCategories();
      updateCalcDisplay();
      renderCustomCatList();
      showToast(res.merged
        ? `✅ 已為「${emoji} ${name}」新增子分類${subs.length ? '：' + subs.join('、') : ''}`
        : `✅ 已新增並選用「${emoji} ${name}」`);
    }

    function renderQaCategories() {
      if (qaType === 'transfer') return;
      const list = getAllCats(qaType);
      const tilesHtml = list.map(c => {
        const isActive = qaCategory === c.id;
        const tileStyle = isActive ? `border-color:${c.color};background:${c.color}22;` : '';
        return `
          <button type="button" class="cat-tile ${isActive ? 'active' : ''}" style="${tileStyle}" onclick="selectQaCat('${escapeHtml(c.id)}')">
            <span class="em-ring" style="background:${c.color}${isActive ? '33' : '1E'}">${c.emoji}</span>
            <span>${escapeHtml(c.id)}</span>
          </button>`;
      }).join('');
      const addTileHtml = `
        <button type="button" class="cat-tile add-cat-tile" onclick="toggleQaNewCatBox()">
          <span class="em-ring" style="background:var(--accent-soft);color:var(--accent);font-weight:800;">＋</span>
          <span>新增分類</span>
        </button>`;
      document.getElementById('qaCatGrid').innerHTML = tilesHtml + addTileHtml;
      const active = list.find(c => c.id === qaCategory) || list[0];
      const catHint = document.getElementById('qaCatHint');
      if (catHint) catHint.textContent = `${active.emoji} ${active.id}${qaSubcat ? ' · ' + qaSubcat : ''}`;
      document.getElementById('qaSubcatStrip').innerHTML = (active.subs || []).map(s => {
        const isSubActive = qaSubcat === s;
        const pillStyle = isSubActive ? `background:${active.color};color:#fff;border-color:${active.color};` : '';
        return `<button type="button" class="subcat-pill ${isSubActive ? 'active' : ''}" style="${pillStyle}" onclick="selectQaSubcat('${escapeHtml(s)}')">${escapeHtml(s)}</button>`;
      }).join('') + `<button type="button" class="subcat-pill add-sub-pill" onclick="toggleQaNewCatBox(true, true)">＋ 新增「${escapeHtml(active.id)}」子分類</button>`;
    }

    function renderQaTags() {
      const allTags = Array.from(new Set([...DEFAULT_TAGS, ...qaSelectedTags]));
      document.getElementById('qaTagsStrip').innerHTML = allTags.map(tg => `
        <button type="button" class="subcat-pill ${qaSelectedTags.includes(tg) ? 'tag-active' : ''}" onclick="toggleQaTag('${escapeHtml(tg)}')">#${escapeHtml(tg)}</button>
      `).join('') + `<button type="button" class="subcat-pill" onclick="promptNewQaTag()">＋自訂標籤</button>`;
      updateQaMoreBadge();
    }

    function toggleQaTag(tg) {
      if (qaSelectedTags.includes(tg)) qaSelectedTags = qaSelectedTags.filter(x => x !== tg);
      else qaSelectedTags.push(tg);
      renderQaTags();
    }

    function promptNewQaTag() {
      const t = prompt('輸入新標籤名稱（免打 #）：');
      if (!t || !t.trim()) return;
      const clean = t.trim().replace(/^#/, '');
      if (!qaSelectedTags.includes(clean)) qaSelectedTags.push(clean);
      renderQaTags();
    }

    function selectQaCat(id) {
      qaUserPickedCat = true;
      qaCategory = id;
      const m = getCatMeta(qaType, id);
      qaSubcat = (m.subs && m.subs[0]) || '';
      renderQaCategories();
      updateCalcDisplay();
      const box = document.getElementById('qaNewCatBox');
      if (box && box.style.display !== 'none' && qaNewCatMode === 'prefill') {
        prefillQaNewCatFromActive();
      }
    }
    function selectQaSubcat(sub) { qaUserPickedCat = true; qaSubcat = sub; renderQaCategories(); updateCalcDisplay(); }

    function kpPress(key) {
      if (key === 'C') kpExpr = '';
      else if (key === '⌫') kpExpr = kpExpr.slice(0, -1);
      else if (key === '=') { const v = evalMathExpr(kpExpr); kpExpr = v > 0 ? String(v) : ''; }
      else if (kpExpr.length < 22) kpExpr += key;
      updateCalcDisplay();
    }

    function updateCalcDisplay() {
      const meta = getCatMeta(qaType, qaCategory);
      const editId = document.getElementById('qaEditId').value;
      const rawVal = evalMathExpr(kpExpr), hasOp = /[+\-*/]/.test(kpExpr);
      const fxConv = getQaConvertedTwdAmount(rawVal);
      const val = fxConv.twdAmount;
      const ds = document.getElementById('qaDate').value || todayStr();
      const dateShort = ds === todayStr(0) ? '今天' : (ds === todayStr(-1) ? '昨天' : ds.slice(5).replace('-', '/'));

      // Dynamic Hero Card Color & Icon Glow
      const heroCard = document.getElementById('qaHeroCard');
      const heroIcon = document.getElementById('qaHeroIcon');
      if (heroCard) {
        heroCard.style.borderColor = meta.color + '66';
        heroCard.style.background = `linear-gradient(135deg, ${meta.color}1C 0%, var(--bg-sub) 68%)`;
      }
      if (heroIcon) heroIcon.style.background = meta.color + '2E';

      document.getElementById('qaCatEmoji').textContent = meta.emoji;
      document.getElementById('qaCatLabel').textContent = qaType === 'transfer' ? '帳戶轉帳' : qaCategory;
      document.getElementById('qaSubcatLabel').textContent = qaType === 'transfer' ? '雙邊連動' : (qaSubcat || '一般');

      // Hero account & live balance impact preview
      const accLineEl = document.getElementById('qaHeroAccLine');
      const balPrevEl = document.getElementById('qaBalPreview');
      if (qaType === 'transfer') {
        const fAcc = getAccountById(document.getElementById('qaFromAccount').value);
        const tAcc = getAccountById(document.getElementById('qaToAccount').value);
        const fee = parseFloat(document.getElementById('qaTransferFee').value) || 0;
        if (accLineEl) accLineEl.textContent = `${fAcc.name} ➜ ${tAcc.name} · ${dateShort}`;
        if (balPrevEl) {
          const fBal = calcAccountBalance(fAcc.id);
          balPrevEl.textContent = val > 0
            ? `轉出後 ${fmtMoney(fBal - val - fee)}${fee > 0 ? ' (含費$' + fee + ')' : ''}`
            : `轉出帳戶 ${fmtMoney(fBal)}`;
        }
      } else {
        const acc = getAccountById(document.getElementById('qaAccount').value);
        const curBal = calcAccountBalance(acc.id);
        if (accLineEl) accLineEl.textContent = `${GROUP_META[acc.group].emoji} ${acc.name} · ${dateShort}`;
        if (balPrevEl) {
          if (val > 0 && !editId) {
            const afterBal = qaType === 'income' ? (curBal + val) : (curBal - val);
            balPrevEl.textContent = acc.group === 'credit'
              ? `已刷 ${fmtMoney(Math.max(0, -curBal))} ➜ ${fmtMoney(Math.max(0, -afterBal))}`
              : `餘額 ${fmtMoney(curBal)} ➜ ${fmtMoney(afterBal)}`;
          } else {
            balPrevEl.textContent = acc.group === 'credit'
              ? `目前總已刷 ${fmtMoney(Math.max(0, -curBal))}`
              : `目前餘額 ${fmtMoney(curBal)}`;
          }
        }
      }

      const fxBarEl = document.getElementById('qaFxBar');
      const fxDetEl = document.getElementById('qaFxDetail');
      if (fxBarEl) fxBarEl.style.display = qaType === 'transfer' ? 'none' : 'flex';
      if (fxDetEl) fxDetEl.style.display = (qaType !== 'transfer' && qaCurrency !== 'TWD') ? 'block' : 'none';
      const fxSumEl = document.getElementById('qaFxSummaryTxt');
      if (fxSumEl && qaCurrency !== 'TWD') {
        fxSumEl.textContent = rawVal > 0
          ? `${qaCurrency} ${rawVal.toLocaleString('zh-TW')} ≈ NT$${val.toLocaleString('zh-TW')}${fxConv.overseasFee ? ' (含1.5%費)' : ''}`
          : `目前 1 ${qaCurrency} ≈ NT$${fxConv.rate}`;
      }

      document.getElementById('qaExprText').textContent = qaCurrency !== 'TWD' && qaType !== 'transfer'
        ? `${qaCurrency} ${kpExpr || '0'}${fxConv.overseasFee ? ' (+1.5%)' : ''}`
        : (hasOp ? kpExpr.replace(/\*/g, '×').replace(/\//g, '÷') : '');
      const el = document.getElementById('qaAmountText');
      el.className = 'calc-val ' + qaType;
      el.textContent = '$' + (qaCurrency === 'TWD' && kpExpr && !hasOp ? kpExpr : val.toLocaleString('zh-TW'));

      // Dynamic Save Button Color & Label
      const saveBtn = document.getElementById('qaSaveBtn');
      if (saveBtn) {
        saveBtn.className = 'k-btn save ' + qaType;
        if (editId) saveBtn.textContent = '儲存變更';
        else saveBtn.textContent = qaType === 'income' ? '儲存收入' : (qaType === 'transfer' ? '確認轉帳' : '儲存支出');
      }

      // Live installment per-month preview if visible
      if (document.getElementById('qaInstallmentBar').style.display !== 'none') {
        renderQaInstallmentPills();
      }
    }

    function saveQuickAdd() {
      const id = document.getElementById('qaEditId').value;
      const rawInputAmt = evalMathExpr(kpExpr);
      if (!(rawInputAmt > 0)) { showToast('請輸入大於 0 的金額'); return; }
      const fxSave = (qaType !== 'transfer' && qaCurrency !== 'TWD') ? getQaConvertedTwdAmount(rawInputAmt) : null;
      const amount = fxSave ? fxSave.twdAmount : rawInputAmt;
      const fxNoteTag = fxSave ? `原幣 ${qaCurrency} ${rawInputAmt} × ${fxSave.rate}${fxSave.overseasFee ? '（含1.5%海外費）' : ''}` : '';
      const titleInput = document.getElementById('qaTitle').value.trim();
      const date = document.getElementById('qaDate').value || document.getElementById('qaDateTrf').value || todayStr();
      let installments = 1, startTerm = 1;
      if (!id && qaType === 'expense') {
        const rawSel = document.getElementById('qaInstallments').value;
        if (rawSel === 'custom') {
          installments = Math.min(48, Math.max(2, parseInt(document.getElementById('qaCustomInstCount').value, 10) || 0));
          startTerm = Math.max(1, parseInt(document.getElementById('qaCustomInstStart').value, 10) || 1);
          if (!(installments >= 2)) { showToast('自訂分期請輸入 2 ~ 48 期'); return; }
        } else {
          installments = parseInt(rawSel, 10) || 1;
        }
      }

      if (installments > 1) {
        const accId = document.getElementById('qaAccount').value;
        const instFeeVal = Math.max(0, Math.round(parseFloat(document.getElementById('qaInstFeeAmount')?.value) || 0));
        const instFeeMode = document.getElementById('qaInstFeeMode')?.value || 'first';
        const totalFeeAll = instFeeVal > 0 ? (instFeeMode === 'per_term' ? instFeeVal * installments : instFeeVal) : 0;
        const splitBaseTotal = (instFeeMode === 'split_all') ? (amount + instFeeVal) : amount;
        const perTerm = Math.round(splitBaseTotal / installments);
        const baseTitle = titleInput || qaSubcat || qaCategory;
        const totalLabelTerms = startTerm + installments - 1;
        const baseId = Date.now();
        for (let k = 0; k < installments; k++) {
          let termAmt = (k === installments - 1) ? (splitBaseTotal - perTerm * (installments - 1)) : perTerm;
          let extraFeeThisTerm = 0;
          if (instFeeVal > 0) {
            if (instFeeMode === 'first' && k === 0) extraFeeThisTerm = instFeeVal;
            else if (instFeeMode === 'per_term') extraFeeThisTerm = instFeeVal;
          }
          termAmt += extraFeeThisTerm;
          const curTermNo = startTerm + k;
          const feeNotePart = totalFeeAll > 0
            ? (extraFeeThisTerm > 0 ? ` · 本期含手續/諮詢費 $${extraFeeThisTerm}` : ` · 總含手續/諮詢費 $${totalFeeAll}`)
            : '';
          const tx = {
            id: `inst_${baseId}_${k + 1}`, type: 'expense', amount: Math.max(1, termAmt),
            category: qaCategory, subcat: qaSubcat,
            title: `${baseTitle} (${curTermNo}/${totalLabelTerms}期)`,
            accountId: accId, date: addMonthsToDateStr(date, k), status: 'confirmed',
            tags: Array.from(new Set([...qaSelectedTags, '分期'])),
            note: `${(getAccountById(accId).group === 'credit' ? '信用卡分期' : (document.getElementById('qaInstChannel')?.value || '一般分期'))} · 本金 $${amount}${feeNotePart}（共 ${installments} 期）`,
            photo: k === 0 ? modalPhotoDataUrl : '', updatedAt: baseId + k
          };
          transactions.unshift(tx); syncTxUpsertToCloud(tx);
        }
        if (titleInput) learnMerchantRule(titleInput, 'expense', qaCategory, qaSubcat, accId);
        settings.lastAccountId = accId;
        saveAllData(true); closeQuickAdd(); renderAll();
        showToast(`💳 已拆成 ${installments} 期${totalFeeAll > 0 ? `（含手續/諮詢費 $${totalFeeAll}）` : ''}！`);
        return;
      }

      const prevTx = id ? transactions.find(t => t.id === id) : null;
      const _resolvedTxId = id || ('tx_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5));
      if (id && !modalPhotoDataUrl && window.ReceiptDB && ReceiptDB.delete) ReceiptDB.delete(id);
      if (modalPhotoDataUrl && window.ReceiptDB && ReceiptDB.put) ReceiptDB.put(_resolvedTxId, modalPhotoDataUrl);
      let payload = {
        ...(prevTx || {}),
        id: _resolvedTxId,
        type: qaType, amount, date, status: 'confirmed', tags: [...qaSelectedTags],
        note: [document.getElementById('qaNote').value.trim(), fxNoteTag].filter(Boolean).join(' · '),
        photo: modalPhotoDataUrl, updatedAt: Date.now()
      };
      if (qaType === 'transfer') {
        const fromId = document.getElementById('qaFromAccount').value, toId = document.getElementById('qaToAccount').value;
        if (fromId === toId) { showToast('轉出與轉入帳戶不能相同'); return; }
        payload.category = '轉帳'; payload.subcat = '';
        payload.fromAccountId = fromId; payload.toAccountId = toId;
        payload.fee = parseFloat(document.getElementById('qaTransferFee').value) || 0;
        payload.title = titleInput || `${getAccountById(fromId).name} 轉 ${getAccountById(toId).name}`;
      } else {
        const accId = document.getElementById('qaAccount').value;
        settings.lastAccountId = accId;
        payload.category = qaCategory; payload.subcat = qaSubcat;
        payload.accountId = accId;
        payload.title = titleInput || qaSubcat || qaCategory;
      }
      if (!id && qaType !== 'transfer' && window.AppInsights && AppInsights.findPossibleDuplicateTx) {
        const dup = AppInsights.findPossibleDuplicateTx(qaType, amount, date, payload.accountId);
        if (dup) {
          const okDup = confirm(`🐸 奶蛙防呆提醒：${date} 同帳戶已有一筆相同金額 ${fmtMoneyRaw(amount)}（${dup.title || dup.category}）的紀錄。\n\n確定這不是重複記帳、仍要儲存嗎？`);
          if (!okDup) return;
        }
      }
      if (qaType !== 'transfer' && titleInput) learnMerchantRule(titleInput, qaType, qaCategory, qaSubcat, payload.accountId);
      if (id) { const idx = transactions.findIndex(t => t.id === id); if (idx >= 0) transactions[idx] = payload; }
      else transactions.unshift(payload);

      const d = parseLocalDate(date);
      if (d) { viewYear = d.getFullYear(); viewMonth = d.getMonth(); }
      saveAllData(true); syncTxUpsertToCloud(payload);
      closeQuickAdd(); renderAll();
      showToast(id ? '已更新明細' : `已記帳：${payload.title} ${fmtMoneyRaw(amount)}`);
    }

    function deleteEditingTx() {
      const id = document.getElementById('qaEditId').value;
      if (!id || !confirm('確定刪除此筆明細？')) return;
      transactions = transactions.filter(t => t.id !== id);
      if (window.ReceiptDB && ReceiptDB.delete) ReceiptDB.delete(id);
      saveLocalOnly(); syncTxDeleteFromCloud(id);
      closeQuickAdd(); renderAll(); showToast('已刪除明細');
    }

    // ==================== CUSTOM CATEGORIES ====================
    function addCustomCategory() {
      const type = document.getElementById('newCatType').value;
      const emoji = document.getElementById('newCatEmoji').value.trim() || '⭐';
      const name = document.getElementById('newCatName').value.trim();
      const color = document.getElementById('newCatColor').value || '#3B82F6';
      const subsRaw = document.getElementById('newCatSubs').value.trim();
      const subs = subsRaw ? subsRaw.split(/[,，、\s]+/).filter(Boolean) : [];
      if (!name) { showToast('請輸入分類名稱'); return; }
      const res = upsertCustomCategory_(type, emoji, name, color, subs);
      document.getElementById('newCatName').value = ''; document.getElementById('newCatSubs').value = '';
      saveAllData(true); renderCustomCatList();
      showToast(res.merged ? `✅ 已合併更新「${emoji} ${name}」` : `✅ 已新增自訂分類：${emoji} ${name}`);
    }
    function deleteCustomCategory(type, name) {
      customCats[type] = (customCats[type] || []).filter(c => c.id !== name);
      saveAllData(true); renderCustomCatList();
    }
    function renderCustomCatList() {
      renderEmojiAndColorPickers('mgr');
      const all = [
        ...(customCats.expense || []).map(c => ({ ...c, _t: 'expense' })),
        ...(customCats.income || []).map(c => ({ ...c, _t: 'income' }))
      ];
      document.getElementById('customCatList').innerHTML = !all.length
        ? '<div style="font-size:12px;color:var(--text-sec)">尚未建立自訂分類</div>'
        : all.map(c => `
          <div class="rec-row">
            <span>${c.emoji} <strong>${escapeHtml(c.id)}</strong> <span class="badge ${c._t === 'income' ? 'green' : 'blue'}">${c._t === 'income' ? '收入' : '支出'}</span></span>
            <button class="mini-btn del" onclick="deleteCustomCategory('${c._t}','${escapeHtml(c.id)}')">刪除</button>
          </div>`).join('');
    }

    // ==================== BUDGET MODAL ====================
    function openBudgetModal() { document.getElementById('budgetInput').value = settings.monthlyBudget || 15000; document.getElementById('budgetModal').classList.add('open'); }
    function closeBudgetModal() { document.getElementById('budgetModal').classList.remove('open'); }
    function saveBudget() {
      const v = parseFloat(document.getElementById('budgetInput').value);
      if (!(v > 0)) { showToast('請輸入有效預算'); return; }
      settings.monthlyBudget = Math.round(v); saveAllData(true); closeBudgetModal();
      renderLedger(); renderCategoryBudgets(); showToast(`本月預算已設為 ${fmtMoneyRaw(settings.monthlyBudget)}`);
    }

