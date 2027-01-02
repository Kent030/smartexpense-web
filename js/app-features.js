// SmartExpense Pro v21.0 — Multi-Ledger, Goals, Loans, PIN, Voice, FX, OTA & Init
    // ==================== v20.0 MULTI-LEDGER & WHITELIST SHARED LEDGERS ====================
    function makeRandomInviteCode() {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let out = '';
      for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
      return out;
    }

    function ensureLedgerProfilesInitialized() {
      if (!Array.isArray(ledgerProfiles)) ledgerProfiles = [];
      if (isAccountAuthActive()) {
        if (!ledgerProfiles.some(p => p.mode === 'account')) {
          ledgerProfiles = [{ id: 'led_main', ledgerId: 'main', name: '我的雲端主帳本', emoji: '📒', isShared: false, mode: 'account' }];
          localStorage.setItem(STORE_LEDGERS, JSON.stringify(ledgerProfiles));
        }
        return;
      }
      const curKey = cloudCfg?.syncKey || 'local_default';
      if (!ledgerProfiles.some(p => p.syncKey === curKey)) {
        ledgerProfiles.unshift({
          id: 'led_' + Date.now(),
          name: cloudCfg ? '我的舊版雲端帳本' : '我的個人帳本',
          emoji: '📒',
          syncKey: curKey,
          config: cloudCfg?.config || null
        });
        localStorage.setItem(STORE_LEDGERS, JSON.stringify(ledgerProfiles));
      }
    }

    function getCurrentLedgerProfile() {
      ensureLedgerProfilesInitialized();
      if (isAccountAuthActive()) {
        const lid = cloudCfg?.ledgerId || 'main';
        const isSh = !!cloudCfg?.isShared;
        return ledgerProfiles.find(p => p.mode === 'account' && p.ledgerId === lid && !!p.isShared === isSh) || ledgerProfiles[0];
      }
      const curKey = cloudCfg?.syncKey || 'local_default';
      return ledgerProfiles.find(p => p.syncKey === curKey) || ledgerProfiles[0];
    }

    function renderSharedMemberManager() {
      const card = document.getElementById('sharedLedgerMemberCard');
      if (!card) return;
      if (!isAccountAuthActive() || !cloudCfg?.isShared || !activeSharedDocData) {
        card.style.display = 'none';
        return;
      }
      card.style.display = 'block';
      const d = activeSharedDocData;
      const isOwner = d.ownerUid === fbAuthUser.uid;
      const members = Array.isArray(d.members) ? d.members : [];
      const infoMap = d.memberInfo || {};

      const cntBdg = document.getElementById('sharedMemberCountBadge');
      if (cntBdg) cntBdg.textContent = `${members.length} 位成員`;
      const codeEl = document.getElementById('sharedInviteCodeText');
      if (codeEl) codeEl.textContent = d.allowJoinByCode === false ? '已暫停加入' : (d.inviteCode || '--------');
      const ownerBtns = document.getElementById('sharedOwnerCodeActions');
      if (ownerBtns) ownerBtns.style.display = isOwner ? 'flex' : 'none';
      const togBtn = document.getElementById('sharedToggleJoinBtn');
      if (togBtn) togBtn.textContent = d.allowJoinByCode === false ? '🔓 開放加入' : '🔒 暫停加入';

      const listEl = document.getElementById('sharedMembersList');
      if (listEl) {
        listEl.innerHTML = members.map(uid => {
          const info = infoMap[uid] || {};
          const display = info.name || info.email || ('成員 ' + uid.slice(0, 6));
          const sub = info.email || uid.slice(0, 10);
          const isOwnRow = uid === d.ownerUid;
          const isMe = uid === fbAuthUser.uid;
          return `
            <div class="member-row">
              <div style="min-width:0;flex:1;">
                <div style="font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${escapeHtml(display)} ${isOwnRow ? '<span class="badge blue" style="margin-left:4px;">管理員</span>' : ''} ${isMe ? '<span class="badge green" style="margin-left:4px;">本人</span>' : ''}
                </div>
                <div style="font-size:11px;color:var(--text-sec);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(sub)}</div>
              </div>
              ${isOwner && !isOwnRow ? `<button type="button" class="mini-btn del" onclick="removeSharedMember('${escapeHtml(uid)}')">移除</button>` : ''}
            </div>`;
        }).join('');
      }
    }

    function renderLedgerProfiles() {
      ensureLedgerProfilesInitialized();
      renderAuthPanelUI();
      renderSharedMemberManager();

      const listEl = document.getElementById('ledgerProfilesList');
      const bdg = document.getElementById('ledgerCountBadge');
      const signedIn = isAccountAuthActive();
      const visibleList = signedIn ? ledgerProfiles.filter(p => p.mode === 'account') : ledgerProfiles;
      if (bdg) bdg.textContent = `${visibleList.length} 本`;
      if (!listEl) return;

      listEl.innerHTML = visibleList.map(p => {
        const isAct = signedIn
          ? (p.ledgerId === (cloudCfg?.ledgerId || 'main') && !!p.isShared === !!cloudCfg?.isShared)
          : (p.syncKey === (cloudCfg?.syncKey || 'local_default'));
        const subDesc = signedIn
          ? (p.isShared ? `👥 白名單共享帳本 · ID: ${escapeHtml(p.ledgerId)}` : `🔒 個人私密帳本（本人 UID 專屬）`)
          : ((p.config && p.syncKey && p.syncKey !== 'local_default') ? `☁️ 舊版同步碼：${escapeHtml(p.syncKey)}` : '📱 純本機帳本（未登入）');
        return `
          <div class="ledger-card ${isAct ? 'active' : ''}">
            <div class="ledger-head">
              <div style="min-width:0;flex:1;">
                <div style="font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.emoji || '📒')} ${escapeHtml(p.name)}</div>
                <div style="font-size:11px;color:var(--text-sec);margin-top:2px;">${subDesc}</div>
              </div>
              ${isAct ? '<span class="badge green">使用中</span>' : `<button type="button" class="mini-btn edit" onclick="switchToLedgerProfile('${p.id}')">切換</button>`}
            </div>
            <div style="display:flex;gap:6px;justify-content:flex-end;">
              <button type="button" class="mini-btn" style="background:var(--bg-elev);color:var(--text);" onclick="renameLedgerProfile('${p.id}')">改名</button>
              ${visibleList.length > 1 && !isAct ? `<button type="button" class="mini-btn del" onclick="deleteLedgerProfile('${p.id}')">移除</button>` : ''}
            </div>
          </div>`;
      }).join('');
    }

    async function createAndSwitchLedger() {
      ensureLedgerProfilesInitialized();
      const emoji = (document.getElementById('newLedgerEmoji').value || '').trim() || '📒';
      const name = (document.getElementById('newLedgerName').value || '').trim();
      if (!name) { showToast('請輸入帳本名稱'); return; }

      if (isAccountAuthActive() && fbDb) {
        const lType = document.getElementById('newLedgerTypeSelect')?.value || 'private';
        const isShared = lType === 'shared';
        const ledgerId = (isShared ? 'sh_' : 'pb_') + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
        const prof = { id: 'led_' + Date.now(), ledgerId, name, emoji, isShared, mode: 'account' };

        if (isShared) {
          const inviteCode = makeRandomInviteCode();
          const meInfo = { name: fbAuthUser.displayName || (fbAuthUser.email || '').split('@')[0] || '管理員', email: fbAuthUser.email || '' };
          await fbDb.collection('shared_ledgers').doc(ledgerId).set({
            ownerUid: fbAuthUser.uid,
            members: [fbAuthUser.uid],
            memberInfo: { [fbAuthUser.uid]: meInfo },
            inviteCode,
            allowJoinByCode: true,
            name,
            emoji,
            accounts: buildUniversalDefaultAccounts(),
            settings,
            etfHoldings: [], etfPrices: {}, bankReportedBal: {},
            recurringRules: [], categoryBudgets: {}, customCats: { expense: [], income: [] },
            debts: [], savingGoals: [], loans: [], merchantRules: {}, quickTemplates: buildDefaultQuickTemplates(), netWorthSnapshots: [],
            updatedAt: Date.now()
          });
        }

        ledgerProfiles.push(prof);
        localStorage.setItem(STORE_LEDGERS, JSON.stringify(ledgerProfiles));
        await syncUserLedgersIndexToCloud();
        document.getElementById('newLedgerName').value = '';
        await switchToLedgerProfile(prof.id, !isShared);
        return;
      }

      // Legacy fallback when not logged in
      let syncKey = (document.getElementById('newLedgerSyncKey')?.value || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
      if (!cloudCfg?.config) {
        showToast('請先至「👤 帳號登入與雲端同步」登入 Email 帳號即可無限建立帳本！');
        openMorePanel('cloud');
        return;
      }
      if (!syncKey) syncKey = 'se_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      if (ledgerProfiles.some(p => p.syncKey === syncKey)) { showToast('此同步碼已在清單中'); return; }
      const prof = { id: 'led_' + Date.now(), name, emoji, syncKey, config: cloudCfg.config };
      ledgerProfiles.push(prof);
      localStorage.setItem(STORE_LEDGERS, JSON.stringify(ledgerProfiles));
      if (document.getElementById('newLedgerName')) document.getElementById('newLedgerName').value = '';
      if (document.getElementById('newLedgerSyncKey')) document.getElementById('newLedgerSyncKey').value = '';
      await switchToLedgerProfile(prof.id, true);
    }

    async function switchToLedgerProfile(id, isBrandNew = false) {
      const prof = ledgerProfiles.find(p => p.id === id);
      if (!prof) return;
      if (fbDb && cloudCfg) await pushAllLocalToCloud(true);

      if (isBrandNew) {
        transactions = [];
        accounts = buildUniversalDefaultAccounts();
        etfHoldings = []; debts = []; savingGoals = []; loans = []; recurringRules = []; categoryBudgets = {};
        saveLocalOnly();
      }

      if (isAccountAuthActive() && prof.mode === 'account') {
        cloudCfg = {
          config: getEffectiveFirebaseConfig(),
          mode: 'account',
          uid: fbAuthUser.uid,
          ledgerId: prof.ledgerId,
          isShared: !!prof.isShared,
          syncKey: prof.ledgerId
        };
        localStorage.setItem(STORE_CLOUD, JSON.stringify(cloudCfg));
        await initCloudConnection(isBrandNew);
        renderAll();
        showToast(`📚 已切換至「${prof.emoji} ${prof.name}」`);
        return;
      }

      if (!prof.config || prof.syncKey === 'local_default') { showToast('此項為本機預設帳本'); return; }
      cloudCfg = { config: prof.config, mode: 'legacy', syncKey: prof.syncKey };
      localStorage.setItem(STORE_CLOUD, JSON.stringify(cloudCfg));
      populateCloudInputs();
      await initCloudConnection(false);
      renderAll();
      showToast(`📚 已切換至「${prof.emoji} ${prof.name}」`);
    }

    async function renameLedgerProfile(id) {
      const prof = ledgerProfiles.find(p => p.id === id);
      if (!prof) return;
      const nv = prompt('輸入新的帳本名稱：', prof.name);
      if (!nv || !nv.trim()) return;
      prof.name = nv.trim();
      localStorage.setItem(STORE_LEDGERS, JSON.stringify(ledgerProfiles));
      if (isAccountAuthActive()) await syncUserLedgersIndexToCloud();
      renderLedgerProfiles();
      renderMoreMenuStatuses();
      showToast('已更新帳本名稱');
    }

    async function deleteLedgerProfile(id) {
      if (!confirm('只會從你的切換清單移除（不會刪除雲端資料），確定移除嗎？')) return;
      ledgerProfiles = ledgerProfiles.filter(p => p.id !== id);
      localStorage.setItem(STORE_LEDGERS, JSON.stringify(ledgerProfiles));
      if (isAccountAuthActive()) await syncUserLedgersIndexToCloud();
      renderLedgerProfiles();
    }

    async function rotateSharedInviteCode() {
      if (!isAccountAuthActive() || !cloudCfg?.isShared || !activeSharedDocData) return;
      if (activeSharedDocData.ownerUid !== fbAuthUser.uid) { showToast('僅帳本管理員可重設邀請碼'); return; }
      const newCode = makeRandomInviteCode();
      await getLedgerDocRef().update({ inviteCode: newCode, allowJoinByCode: true, updatedAt: Date.now() });
      showToast(`🔄 邀請碼已更新為 ${newCode}（舊連結已立即失效）`);
    }

    async function toggleSharedJoinAllowed() {
      if (!isAccountAuthActive() || !cloudCfg?.isShared || !activeSharedDocData) return;
      if (activeSharedDocData.ownerUid !== fbAuthUser.uid) { showToast('僅帳本管理員可操作'); return; }
      const next = activeSharedDocData.allowJoinByCode === false;
      await getLedgerDocRef().update({ allowJoinByCode: next, updatedAt: Date.now() });
      showToast(next ? '🔓 已重新開放邀請碼加入' : '🔒 已暫停新成員加入');
    }

    async function removeSharedMember(targetUid) {
      if (!isAccountAuthActive() || !cloudCfg?.isShared || !activeSharedDocData) return;
      if (activeSharedDocData.ownerUid !== fbAuthUser.uid) { showToast('僅帳本管理員可移除成員'); return; }
      if (!confirm('確定移除此共享成員的讀寫權限嗎？')) return;
      const updates = {
        members: firebase.firestore.FieldValue.arrayRemove(targetUid),
        updatedAt: Date.now()
      };
      updates[`memberInfo.${targetUid}`] = firebase.firestore.FieldValue.delete();
      await getLedgerDocRef().update(updates);
      showToast('已移除該成員權限');
    }

    async function copyCleanAppUrl() {
      const url = location.origin + location.pathname;
      try { await navigator.clipboard.writeText(url); showToast('✅ 已複製純淨網址！傳給親友開啟就能免費建立獨立帳號'); }
      catch { prompt('請手動複製純淨網址：', url); }
    }

    async function copySharedLedgerInviteLink() {
      if (isAccountAuthActive()) {
        if (!cloudCfg?.isShared || !activeSharedDocData) {
          showToast('請先在下方建立並切換到「👥 白名單共享帳本」，再複製安全邀請連結！');
          return;
        }
        if (activeSharedDocData.allowJoinByCode === false) {
          showToast('目前此帳本已暫停加入，請先點「🔓 開放加入」');
          return;
        }
        const lid = cloudCfg.ledgerId;
        const code = activeSharedDocData.inviteCode;
        const inviteUrl = `${location.origin}${location.pathname}?join=${encodeURIComponent(lid)}&code=${encodeURIComponent(code)}`;
        try { await navigator.clipboard.writeText(inviteUrl); showToast(`🤝 已複製共享邀請連結（代碼：${lid}#${code}）！對方登入帳號點開即可加入`); }
        catch { prompt('請手動複製共享邀請連結：', inviteUrl); }
        return;
      }

      if (!cloudCfg?.config || !cloudCfg?.syncKey) {
        showToast('請先登入個人帳號，再建立白名單共享帳本');
        openMorePanel('cloud');
        return;
      }
      const curProf = getCurrentLedgerProfile();
      const payload = { config: cloudCfg.config, syncKey: cloudCfg.syncKey, ledgerName: curProf?.name || '共享帳本', ledgerEmoji: curProf?.emoji || '💑' };
      const code = 'SE3:' + btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
      const inviteUrl = `${location.origin}${location.pathname}?pair=${encodeURIComponent(code)}`;
      try { await navigator.clipboard.writeText(inviteUrl); showToast(`🤝 已複製舊版共享連結！`); }
      catch { prompt('請手動複製共享邀請連結：', inviteUrl); }
    }

    async function joinSharedLedgerFromInput() {
      const raw = (document.getElementById('joinSharedInput').value || '').trim();
      if (!raw) { showToast('請貼上共享邀請連結或「帳本ID#邀請碼」'); return; }
      let lid = '', code = '';
      try {
        if (raw.includes('join=') && raw.includes('code=')) {
          const u = new URL(raw);
          lid = u.searchParams.get('join') || '';
          code = u.searchParams.get('code') || '';
        } else if (raw.includes('#')) {
          [lid, code] = raw.split('#').map(s => s.trim());
        }
      } catch {}
      if (!lid || !code) { showToast('格式應為「帳本ID#邀請碼」或完整邀請網址'); return; }
      await executeJoinSharedLedger(lid, code);
      document.getElementById('joinSharedInput').value = '';
    }

    async function executeJoinSharedLedger(ledgerId, inviteCode) {
      if (!isAccountAuthActive() || !fbDb) {
        pendingSharedJoin = { ledgerId, inviteCode };
        switchTab('tools');
        openMorePanel('cloud');
        showToast('🤝 請先登入你的 Email 帳號，登入後將自動加入此共享帳本！');
        return;
      }
      try {
        const ref = fbDb.collection('shared_ledgers').doc(ledgerId);
        const meInfo = { name: fbAuthUser.displayName || (fbAuthUser.email || '').split('@')[0] || '成員', email: fbAuthUser.email || '' };
        const payload = {
          members: firebase.firestore.FieldValue.arrayUnion(fbAuthUser.uid),
          lastJoinCode: inviteCode.trim().toUpperCase(),
          updatedAt: Date.now()
        };
        payload[`memberInfo.${fbAuthUser.uid}`] = meInfo;
        await ref.update(payload);

        const snap = await ref.get();
        const d = snap.exists ? snap.data() : {};
        const prof = {
          id: 'led_' + Date.now(),
          ledgerId,
          name: d.name || '共享帳本',
          emoji: d.emoji || '🤝',
          isShared: true,
          mode: 'account'
        };
        if (!ledgerProfiles.some(p => p.mode === 'account' && p.ledgerId === ledgerId && p.isShared)) {
          ledgerProfiles.push(prof);
          localStorage.setItem(STORE_LEDGERS, JSON.stringify(ledgerProfiles));
          await syncUserLedgersIndexToCloud();
        }
        const target = ledgerProfiles.find(p => p.mode === 'account' && p.ledgerId === ledgerId && p.isShared) || prof;
        await switchToLedgerProfile(target.id, false);
        showToast(`🎉 已通過白名單驗證，成功加入「${target.emoji} ${target.name}」！`);
      } catch (err) {
        showToast('加入失敗：邀請碼錯誤、已暫停加入，或尚未套用 v20 安全規則');
      }
    }

    async function handleIncomingShareLink() {
      try {
        const params = new URLSearchParams(location.search);
        const joinId = params.get('join');
        const joinCode = params.get('code');
        if (joinId && joinCode) {
          history.replaceState({}, '', location.pathname);
          if (!confirm(`收到「白名單共享帳本」邀請！\n\n要加入並同步此共享帳本嗎？（需登入個人 Email 帳號）`)) return;
          await executeJoinSharedLedger(joinId, joinCode);
          return;
        }
        const rawPair = params.get('pair');
        if (!rawPair) return;
        history.replaceState({}, '', location.pathname);
        const parsed = JSON.parse(decodeURIComponent(escape(atob(rawPair.trim().replace(/^SE3:/, '')))));
        if (!parsed.config?.apiKey || !parsed.syncKey) return;
        const lName = parsed.ledgerName || '共享帳本';
        const lEmoji = parsed.ledgerEmoji || '🤝';
        if (!confirm(`收到舊版共享帳本邀請：「${lEmoji} ${lName}」\n\n要立刻連線加入並同步此帳本嗎？`)) return;
        ensureLedgerProfilesInitialized();
        if (!ledgerProfiles.some(p => p.syncKey === parsed.syncKey)) {
          ledgerProfiles.push({ id: 'led_' + Date.now(), name: lName, emoji: lEmoji, syncKey: parsed.syncKey, config: parsed.config });
          localStorage.setItem(STORE_LEDGERS, JSON.stringify(ledgerProfiles));
        }
        cloudCfg = { config: parsed.config, mode: 'legacy', syncKey: parsed.syncKey };
        localStorage.setItem(STORE_CLOUD, JSON.stringify(cloudCfg));
        localStorage.setItem(STORE_FB_CONFIG, JSON.stringify(parsed.config));
        populateCloudInputs();
        await initCloudConnection(false);
        renderAll();
        showToast(`🎉 已成功加入共享帳本「${lEmoji} ${lName}」！`);
      } catch {}
    }

    // ==================== v2.6.4 SAVING GOALS + DAILY CALENDAR TRACKER ====================
    let goalCalYear = new Date().getFullYear();
    let goalCalMonth = new Date().getMonth(); // 0..11
    let goalCalSelectedDate = todayStr();
    let goalCalFilterId = '__ALL__';

    function fmtGoalCalCompact(n) {
      const v = Math.round(Number(n || 0));
      if (v === 0) return '';
      const abs = Math.abs(v);
      const sign = v < 0 ? '-' : '';
      if (abs >= 10000) return `${sign}${(abs / 10000).toFixed(abs % 10000 === 0 ? 0 : 1)}萬`;
      return `${sign}$${abs.toLocaleString('zh-TW')}`;
    }

    function addSavingGoal() {
      const emoji = (document.getElementById('goalEmojiInput').value || '').trim() || '🐷';
      const name = (document.getElementById('goalNameInput').value || '').trim();
      const target = parseFloat(document.getElementById('goalTargetInput').value);
      const saved = Math.max(0, Math.round(parseFloat(document.getElementById('goalSavedInput').value) || 0));
      const deadline = document.getElementById('goalDeadlineInput').value || '';
      if (!name || !(target > 0)) { showToast('請輸入目標名稱與大於 0 的目標金額'); return; }
      const initLogs = saved > 0 ? [{ id: 'gl_' + Date.now(), date: todayStr(), amount: saved, note: '初始金額' }] : [];
      const newId = 'goal_' + Date.now();
      savingGoals.unshift({
        id: newId,
        emoji, name, target: Math.round(target), saved, deadline, logs: initLogs, createdAt: Date.now()
      });
      document.getElementById('goalNameInput').value = '';
      document.getElementById('goalTargetInput').value = '';
      document.getElementById('goalSavedInput').value = '';
      document.getElementById('goalDeadlineInput').value = '';
      saveAllData(true);
      renderAll();
      showToast(`🐷 已建立存錢目標「${name}」！`);
    }

    function depositToSavingGoal(id, dateOverride = '') {
      const g = savingGoals.find(x => x.id === id);
      if (!g) return;
      const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(dateOverride) ? dateOverride : todayStr();
      const dateLabel = targetDate === todayStr() ? '今天' : targetDate;
      const raw = prompt(`在【${dateLabel}】要存入多少金額到「${g.emoji} ${g.name}」？（輸入負數可取出）`, '350');
      if (raw === null) return;
      const amt = Math.round(parseFloat(raw) || 0);
      if (amt === 0) return;
      if (!Array.isArray(g.logs)) g.logs = [];
      g.logs.push({ id: 'gl_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), date: targetDate, amount: amt });
      g.saved = Math.max(0, Number(g.saved || 0) + amt);
      goalCalSelectedDate = targetDate;
      const dObj = parseLocalDate(targetDate);
      if (dObj) { goalCalYear = dObj.getFullYear(); goalCalMonth = dObj.getMonth(); }
      saveAllData(true);
      renderAll();
      showToast(amt > 0 ? `🎉 ${dateLabel} 已存入 ${fmtMoneyRaw(amt)} 到「${g.name}」！` : `已從「${g.name}」調整 ${fmtMoneyRaw(amt)}`);
    }

    function editGoalDepositLog(goalId, logId) {
      const g = savingGoals.find(x => x.id === goalId);
      if (!g || !Array.isArray(g.logs)) return;
      const log = g.logs.find(l => l.id === logId);
      if (!log) return;
      const raw = prompt(`修改 ${log.date}「${g.emoji} ${g.name}」的存錢金額：`, String(log.amount));
      if (raw === null) return;
      const newAmt = Math.round(parseFloat(raw) || 0);
      if (newAmt === 0) {
        deleteGoalDepositLog(goalId, logId);
        return;
      }
      const diff = newAmt - Number(log.amount || 0);
      log.amount = newAmt;
      g.saved = Math.max(0, Number(g.saved || 0) + diff);
      saveAllData(true);
      renderAll();
      showToast(`✏️ 已更新 ${log.date} 存錢金額為 ${fmtMoneyRaw(newAmt)}`);
    }

    function deleteGoalDepositLog(goalId, logId) {
      const g = savingGoals.find(x => x.id === goalId);
      if (!g || !Array.isArray(g.logs)) return;
      const idx = g.logs.findIndex(l => l.id === logId);
      if (idx < 0) return;
      if (!confirm('確定刪除這筆存錢紀錄？')) return;
      const removed = g.logs.splice(idx, 1)[0];
      g.saved = Math.max(0, Number(g.saved || 0) - Number(removed.amount || 0));
      saveAllData(true);
      renderAll();
      showToast('已刪除該筆存錢紀錄');
    }

    function deleteSavingGoal(id) {
      if (!confirm('確定刪除此存錢目標？')) return;
      savingGoals = savingGoals.filter(g => g.id !== id);
      if (goalCalFilterId === id) goalCalFilterId = '__ALL__';
      saveAllData(true);
      renderAll();
      showToast('已刪除存錢目標');
    }

    function shiftGoalCalMonth(delta) {
      goalCalMonth += delta;
      if (goalCalMonth < 0) { goalCalMonth = 11; goalCalYear--; }
      else if (goalCalMonth > 11) { goalCalMonth = 0; goalCalYear++; }
      renderGoalCalendar();
    }

    function setGoalCalFilter(val) {
      goalCalFilterId = val || '__ALL__';
      renderGoalCalendar();
    }

    function selectGoalCalDate(dateStr) {
      goalCalSelectedDate = dateStr;
      renderGoalCalendar();
    }

    function focusGoalCalendar(goalId) {
      goalCalFilterId = goalId;
      renderGoalCalendar();
      document.getElementById('goalCalendarCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function quickDepositGoalCalDate() {
      if (!savingGoals.length) {
        showToast('請先在下方建立一個存錢目標，就可以天天打卡存錢囉！');
        document.getElementById('goalNameInput')?.focus();
        return;
      }
      let targetGoal = (goalCalFilterId !== '__ALL__') ? savingGoals.find(g => g.id === goalCalFilterId) : null;
      if (!targetGoal) {
        if (savingGoals.length === 1) {
          targetGoal = savingGoals[0];
        } else {
          const choices = savingGoals.map((g, i) => `${i + 1}. ${g.emoji || '🐷'} ${g.name}`).join('\n');
          const pick = prompt(`請輸入要存入的目標編號（1~${savingGoals.length}）：\n${choices}`, '1');
          if (pick === null) return;
          const idx = Math.max(0, Math.min(savingGoals.length - 1, (parseInt(pick, 10) || 1) - 1));
          targetGoal = savingGoals[idx];
        }
      }
      if (targetGoal) depositToSavingGoal(targetGoal.id, goalCalSelectedDate);
    }

    function renderGoalCalendar() {
      const gridEl = document.getElementById('goalCalGrid');
      if (!gridEl) return;
      const selEl = document.getElementById('goalCalFilterSelect');
      if (selEl) {
        if (goalCalFilterId !== '__ALL__' && !savingGoals.some(g => g.id === goalCalFilterId)) {
          goalCalFilterId = '__ALL__';
        }
        selEl.innerHTML = `<option value="__ALL__">全部目標合計</option>` +
          savingGoals.map(g => `<option value="${escapeHtml(g.id)}" ${goalCalFilterId === g.id ? 'selected' : ''}>${escapeHtml(g.emoji || '🐷')} ${escapeHtml(g.name)}</option>`).join('');
        selEl.value = goalCalFilterId;
      }

      const activeGoals = goalCalFilterId === '__ALL__'
        ? savingGoals
        : savingGoals.filter(g => g.id === goalCalFilterId);

      // Gather logs by YYYY-MM-DD
      const dayTotals = {};
      const dayLogs = {};
      activeGoals.forEach(g => {
        const logs = Array.isArray(g.logs) ? g.logs : [];
        logs.forEach(l => {
          if (!l || !l.date) return;
          const amt = Number(l.amount || 0);
          dayTotals[l.date] = (dayTotals[l.date] || 0) + amt;
          if (!dayLogs[l.date]) dayLogs[l.date] = [];
          dayLogs[l.date].push({ goal: g, log: l });
        });
      });

      const ymPrefix = `${goalCalYear}-${String(goalCalMonth + 1).padStart(2, '0')}`;
      const lblEl = document.getElementById('goalCalMonthLabel');
      if (lblEl) lblEl.textContent = `${goalCalYear} / ${String(goalCalMonth + 1).padStart(2, '0')}`;

      let monthSum = 0;
      let monthActiveDays = 0;
      Object.entries(dayTotals).forEach(([ds, amt]) => {
        if (ds.startsWith(ymPrefix + '-')) {
          monthSum += amt;
          if (amt > 0) monthActiveDays++;
        }
      });
      const sumEl = document.getElementById('goalCalMonthTotal');
      if (sumEl) sumEl.textContent = fmtMoney(monthSum);
      const daysEl = document.getElementById('goalCalMonthDays');
      if (daysEl) daysEl.textContent = `已打卡 ${monthActiveDays} 天`;

      // Build 7-column calendar cells (including subtle prev/next month padding)
      const firstDay = new Date(goalCalYear, goalCalMonth, 1);
      const startDow = firstDay.getDay(); // 0=Sun
      const daysInMonth = new Date(goalCalYear, goalCalMonth + 1, 0).getDate();
      const prevMonthDays = new Date(goalCalYear, goalCalMonth, 0).getDate();
      const today = todayStr();

      const cells = [];
      for (let i = startDow - 1; i >= 0; i--) {
        cells.push(`<div class="goal-cal-cell muted"><span class="gc-day">${String(prevMonthDays - i).padStart(2, '0')}</span></div>`);
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const ds = `${ymPrefix}-${String(d).padStart(2, '0')}`;
        const amt = dayTotals[ds] || 0;
        const isSel = ds === goalCalSelectedDate;
        const isToday = ds === today;
        const hasVal = amt !== 0;
        const cls = ['goal-cal-cell', isSel ? 'selected' : '', isToday ? 'today' : '', hasVal ? 'has-save' : ''].filter(Boolean).join(' ');
        cells.push(`
          <button type="button" class="${cls}" onclick="selectGoalCalDate('${ds}')">
            <div class="gc-top">
              <span class="gc-day">${String(d).padStart(2, '0')}</span>
              ${amt > 0 ? '<span class="gc-check">✓</span>' : ''}
            </div>
            <div class="gc-amt">${hasVal ? fmtGoalCalCompact(amt) : ''}</div>
          </button>`);
      }
      const trailing = (7 - (cells.length % 7)) % 7;
      for (let i = 1; i <= trailing; i++) {
        cells.push(`<div class="goal-cal-cell muted"><span class="gc-day">${String(i).padStart(2, '0')}</span></div>`);
      }
      gridEl.innerHTML = cells.join('');

      // Selected day detail bar (matching screenshot bottom bar)
      const dayBar = document.getElementById('goalCalDayBar');
      if (dayBar) {
        const selEntries = dayLogs[goalCalSelectedDate] || [];
        const selTotal = dayTotals[goalCalSelectedDate] || 0;
        const mdLabel = goalCalSelectedDate.slice(5).replace('-', ' / ');
        const isSelToday = goalCalSelectedDate === today;
        const logRowsHtml = selEntries.length
          ? selEntries.map(item => `
              <div class="goal-cal-log-row">
                <span style="font-size:12px;color:var(--text);">${escapeHtml(item.goal.emoji || '🐷')} ${escapeHtml(item.goal.name)}${item.log.note ? ` · <span style="color:var(--text-sec)">${escapeHtml(item.log.note)}</span>` : ''}</span>
                <div style="display:flex;align-items:center;gap:5px;">
                  <strong style="font-size:12.5px;color:${item.log.amount >= 0 ? 'var(--income)' : 'var(--expense)'};">${fmtMoney(item.log.amount)}</strong>
                  <button type="button" class="mini-btn edit" style="padding:2px 6px;font-size:10.5px;" onclick="editGoalDepositLog('${escapeHtml(item.goal.id)}','${escapeHtml(item.log.id)}')">✏️</button>
                  <button type="button" class="mini-btn del" style="padding:2px 6px;font-size:10.5px;" onclick="deleteGoalDepositLog('${escapeHtml(item.goal.id)}','${escapeHtml(item.log.id)}')">刪</button>
                </div>
              </div>`).join('')
          : `<div style="font-size:11.5px;color:var(--text-sec);padding:4px 0 2px;">這天還沒有存錢紀錄，點右側「＋ 存入」立即打卡！</div>`;

        dayBar.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
            <div>
              <span style="font-size:14px;font-weight:900;color:var(--text);">${mdLabel}</span>
              <span style="font-size:11px;color:var(--text-sec);margin-left:5px;">${isSelToday ? '(今日存錢)' : '(補登 / 查看)'}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              ${selTotal !== 0 ? `<strong style="font-size:13.5px;color:var(--income);">${fmtMoney(selTotal)}</strong>` : ''}
              <button type="button" class="mini-btn ok" style="padding:5px 10px;font-size:12px;" onclick="quickDepositGoalCalDate()">＋ 存入這一天</button>
            </div>
          </div>
          ${logRowsHtml}`;
      }

      // Single-goal daily pace card (matching screenshot 1 right screen)
      const paceBox = document.getElementById('goalCalPaceBox');
      if (paceBox) {
        if (goalCalFilterId !== '__ALL__' && activeGoals.length === 1) {
          const g = activeGoals[0];
          const pct = Math.min(100, Math.round((Number(g.saved || 0) / Math.max(1, Number(g.target || 1))) * 100));
          const remain = Math.max(0, Number(g.target || 0) - Number(g.saved || 0));
          let daysLeftTxt = '未設期限';
          let dailyNeedTxt = '自由節奏';
          let cheerTxt = remain === 0 ? '🎉 太棒了！這個存錢目標已經 100% 達成！' : '每天順手存一點零錢，積少成多很有感！';
          if (g.deadline) {
            const dl = parseLocalDate(g.deadline);
            const now0 = parseLocalDate(today);
            if (dl && now0) {
              const dLeft = Math.ceil((dl - now0) / 86400000);
              if (remain === 0) {
                daysLeftTxt = dLeft >= 0 ? `提前 ${dLeft} 天達標` : '已達標';
                dailyNeedTxt = '$0';
              } else if (dLeft > 0) {
                const perDay = Math.ceil(remain / dLeft);
                daysLeftTxt = `${dLeft} 天`;
                dailyNeedTxt = `${fmtMoney(perDay)} / 天`;
                cheerTxt = perDay <= 200
                  ? `🍊 節奏很輕鬆！每天只要存 ${fmtMoney(perDay)} 就能準時達標`
                  : `🔥 距離 ${g.deadline} 還剩 ${dLeft} 天，建議每天存 ${fmtMoney(perDay)} 加速衝刺`;
              } else {
                daysLeftTxt = '已到期';
                dailyNeedTxt = fmtMoney(remain);
                cheerTxt = '📌 目標日期已到，可繼續補齊剩餘金額或調整新計畫';
              }
            }
          }
          paceBox.style.display = 'block';
          paceBox.innerHTML = `
            <div class="goal-pace-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                <strong style="font-size:12.5px;">${escapeHtml(g.emoji || '🐷')} ${escapeHtml(g.name)} 達成率分析</strong>
                <span class="badge ${pct >= 100 ? 'green' : 'blue'}">${pct}%</span>
              </div>
              <div class="mb-budget-track"><div class="mb-budget-fill" style="width:${pct}%;background:${pct >= 100 ? '#10B981' : '#3B82F6'}"></div></div>
              <div class="goal-pace-grid">
                <div><span>剩餘金額</span><strong>${fmtMoney(remain)}</strong></div>
                <div><span>剩餘天數</span><strong>${daysLeftTxt}</strong></div>
                <div><span>每日所需</span><strong style="color:var(--accent);">${dailyNeedTxt}</strong></div>
              </div>
              <div style="font-size:11px;color:var(--text-sec);margin-top:6px;">${cheerTxt}</div>
            </div>`;
        } else {
          paceBox.style.display = 'none';
        }
      }
    }

    function renderSavingGoals() {
      const listEl = document.getElementById('savingGoalsList');
      if (!listEl) return;
      const totalTarget = savingGoals.reduce((s, g) => s + Number(g.target || 0), 0);
      const totalSaved = savingGoals.reduce((s, g) => s + Number(g.saved || 0), 0);
      const totalRemain = Math.max(0, totalTarget - totalSaved);
      const totalPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

      const elSaved = document.getElementById('goalsTotalSavedVal'); if (elSaved) elSaved.textContent = fmtMoney(totalSaved);
      const elTgt = document.getElementById('goalsTotalTargetVal'); if (elTgt) elTgt.textContent = fmtMoney(totalTarget);
      const elRem = document.getElementById('goalsTotalRemainVal'); if (elRem) elRem.textContent = fmtMoney(totalRemain);
      const elPct = document.getElementById('goalsSummaryPctBadge'); if (elPct) elPct.textContent = `${totalPct}%`;

      renderGoalCalendar();

      if (!savingGoals.length) {
        listEl.innerHTML = '<div class="empty-state">尚未建立存錢目標，幫自己設一個旅遊基金或願望清單吧！</div>';
        return;
      }
      const now = new Date();
      listEl.innerHTML = savingGoals.map(g => {
        const pct = Math.min(100, Math.round((Number(g.saved || 0) / Math.max(1, Number(g.target || 1))) * 100));
        const remain = Math.max(0, Number(g.target || 0) - Number(g.saved || 0));
        let paceHint = remain === 0 ? '🎉 目標已達成！' : `還差 ${fmtMoney(remain)}`;
        if (remain > 0 && g.deadline) {
          const dl = parseLocalDate(g.deadline);
          if (dl && dl > now) {
            const daysLeft = Math.max(1, Math.ceil((dl - now) / 86400000));
            const monthsLeft = Math.max(1, Math.ceil(daysLeft / 30));
            paceHint = `剩 ${daysLeft} 天 · 每日需存 ${fmtMoney(Math.ceil(remain / daysLeft))}（月存 ${fmtMoney(Math.ceil(remain / monthsLeft))}）`;
          }
        }
        return `
          <div class="goal-card">
            <div class="goal-head">
              <div style="min-width:0;flex:1;">
                <div style="font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(g.emoji || '🐷')} ${escapeHtml(g.name)}</div>
                <div style="font-size:11px;color:var(--text-sec);margin-top:2px;">${paceHint}</div>
              </div>
              <span class="badge ${pct >= 100 ? 'green' : 'blue'}">${pct}%</span>
            </div>
            <div class="mb-budget-track"><div class="mb-budget-fill" style="width:${pct}%;background:${pct >= 100 ? '#10B981' : '#3B82F6'}"></div></div>
            <div class="mb-budget-foot" style="margin-bottom:8px;">
              <span>已存 ${fmtMoney(g.saved)}</span>
              <span>目標 ${fmtMoney(g.target)}</span>
            </div>
            <div style="display:flex;gap:6px;justify-content:flex-end;">
              <button type="button" class="mini-btn edit" onclick="focusGoalCalendar('${g.id}')">📅 日曆</button>
              <button type="button" class="mini-btn ok" onclick="depositToSavingGoal('${g.id}')">＋ 存入</button>
              <button type="button" class="mini-btn del" onclick="deleteSavingGoal('${g.id}')">刪</button>
            </div>
          </div>`;
      }).join('');
    }

    // ==================== v19.1 UNIVERSAL LOAN & BNPL / PAPER INSTALLMENT ENGINE ====================
    const LOAN_CHANNEL_META = {
      bnpl_app:    { icon: '📱', label: '分期 App',   badge: 'purple' },
      paper:       { icon: '📄', label: '紙本分期',   badge: 'amber'  },
      bank_loan:   { icon: '🏦', label: '銀行貸款',   badge: 'blue'   },
      credit_card: { icon: '💳', label: '信用卡分期', badge: 'red'    }
    };
    let loanCalcMode = 'fixed'; // 'fixed' (direct monthly payment) | 'rate' (principal + APR)

    function setLoanCalcMode(mode) {
      loanCalcMode = (mode === 'rate') ? 'rate' : 'fixed';
      const btnF = document.getElementById('loanModeFixedBtn');
      const btnR = document.getElementById('loanModeRateBtn');
      const rowF = document.getElementById('loanFixedModeRow');
      const rowR = document.getElementById('loanRateModeRow');
      if (btnF) btnF.classList.toggle('active', loanCalcMode === 'fixed');
      if (btnR) btnR.classList.toggle('active', loanCalcMode === 'rate');
      if (rowF) rowF.style.display = loanCalcMode === 'fixed' ? 'grid' : 'none';
      if (rowR) rowR.style.display = loanCalcMode === 'rate' ? 'grid' : 'none';
      previewLoanCalc();
    }

    function onLoanChannelChange() {
      const ch = document.getElementById('loanChannelSelect')?.value || 'bnpl_app';
      const prov = document.getElementById('loanProviderInput');
      if (prov && !prov.value.trim()) {
        if (ch === 'bnpl_app') prov.placeholder = '例：二十一世紀、銀角零卡、樂分期';
        else if (ch === 'paper') prov.placeholder = '例：7-11條碼繳費、機車行紙本';
        else if (ch === 'bank_loan') prov.placeholder = '例：中信信貸、台灣銀行學貸';
        else prov.placeholder = '例：主力信用卡、銀行信貸';
      }
      if (ch === 'bank_loan') setLoanCalcMode('rate');
    }

    function calcLoanMetrics(loan) {
      const n = Math.max(1, parseInt(loan.totalMonths || 1, 10));
      const k = Math.min(n, Math.max(0, parseInt(loan.paidMonths || 0, 10)));
      const upfrontFee = Math.max(0, Math.round(Number(loan.upfrontFee || 0)));
      const perTermFee = Math.max(0, Math.round(Number(loan.perTermFee || 0)));
      const remainingMonths = Math.max(0, n - k);

      let monthlyBase = 0, remainingPrincipal = 0, totalInterest = 0, baseTotalSum = 0;

      if (loan.calcMode === 'fixed' && Number(loan.fixedMonthly || 0) > 0) {
        monthlyBase = Math.round(Number(loan.fixedMonthly));
        baseTotalSum = monthlyBase * n;
        const origP = Number(loan.principal || 0);
        totalInterest = (origP > 0 && baseTotalSum > origP) ? Math.round(baseTotalSum - origP) : 0;
        remainingPrincipal = Math.round(monthlyBase * remainingMonths);
      } else {
        const P = Math.max(0, Number(loan.principal || 0));
        const annualRate = Math.max(0, Number(loan.annualRate || 0));
        const r = annualRate / 100 / 12;
        if (r === 0) {
          monthlyBase = P / n;
          remainingPrincipal = Math.max(0, P * (remainingMonths / n));
          totalInterest = 0;
        } else {
          const powN = Math.pow(1 + r, n);
          const powK = Math.pow(1 + r, k);
          monthlyBase = P * (r * powN) / (powN - 1);
          remainingPrincipal = k >= n ? 0 : Math.max(0, P * (powN - powK) / (powN - 1));
          totalInterest = Math.max(0, monthlyBase * n - P);
        }
        monthlyBase = Math.round(monthlyBase);
        baseTotalSum = Math.round(P) + Math.round(totalInterest);
      }

      const monthlyOutflow = monthlyBase + perTermFee;
      const totalInterestR = Math.round(totalInterest);
      const totalTermFees = perTermFee * n;
      const totalFees = upfrontFee + totalTermFees;
      const totalExtraCost = totalInterestR + totalFees;
      const totalOutflow = baseTotalSum + totalFees;
      const remainingTermFees = perTermFee * remainingMonths;

      return {
        monthlyBase,
        monthlyPayment: monthlyBase,
        perTermFee,
        upfrontFee,
        monthlyOutflow,
        remainingPrincipal: Math.round(remainingPrincipal),
        totalInterest: totalInterestR,
        totalTermFees,
        totalFees,
        totalExtraCost,
        totalOutflow,
        remainingMonths,
        remainingTermFees,
        progressPct: Math.min(100, Math.round((k / n) * 100))
      };
    }

    function previewLoanCalc() {
      const n = parseInt(document.getElementById('loanMonthsInput').value, 10) || 0;
      const paid = parseInt(document.getElementById('loanPaidInput').value, 10) || 0;
      const upfrontFee = parseFloat(document.getElementById('loanUpfrontFeeInput').value) || 0;
      const perTermFee = parseFloat(document.getElementById('loanPerTermFeeInput').value) || 0;
      const box = document.getElementById('loanPreviewBox');
      if (!box) return;

      let tempLoan;
      if (loanCalcMode === 'fixed') {
        const fixedM = parseFloat(document.getElementById('loanFixedMonthlyInput').value) || 0;
        const origP = parseFloat(document.getElementById('loanOrigPrincipalInput').value) || 0;
        if (!(fixedM > 0) || !(n > 0)) { box.style.display = 'none'; return; }
        tempLoan = { calcMode: 'fixed', fixedMonthly: fixedM, principal: origP, totalMonths: n, paidMonths: paid, upfrontFee, perTermFee };
      } else {
        const P = parseFloat(document.getElementById('loanPrincipalInput').value) || 0;
        const rate = parseFloat(document.getElementById('loanRateInput').value) || 0;
        if (!(P > 0) || !(n > 0)) { box.style.display = 'none'; return; }
        tempLoan = { calcMode: 'rate', principal: P, annualRate: rate, totalMonths: n, paidMonths: paid, upfrontFee, perTermFee };
      }

      const m = calcLoanMetrics(tempLoan);
      const perTermLine = m.perTermFee > 0
        ? `每期應繳 <strong>${fmtMoneyRaw(m.monthlyBase)}</strong> ＋ 手續費 <strong>${fmtMoneyRaw(m.perTermFee)}</strong> ＝ <strong style="color:var(--expense)">每期實付 ${fmtMoneyRaw(m.monthlyOutflow)}</strong>`
        : `每期實付 <strong>${fmtMoneyRaw(m.monthlyOutflow)}</strong>`;
      const feeLine = (m.totalFees > 0 || m.totalInterest > 0)
        ? `分期息 <strong>${fmtMoneyRaw(m.totalInterest)}</strong> ＋ 諮詢/手續費 <strong>${fmtMoneyRaw(m.totalFees)}</strong> ＝ 額外成本 <strong style="color:var(--amber)">${fmtMoneyRaw(m.totalExtraCost)}</strong>`
        : `無額外利息或手續費`;
      box.style.display = 'block';
      box.innerHTML = `💡 ${perTermLine}<br>📊 ${feeLine}<br>🧾 全期實付總計 <strong>${fmtMoneyRaw(m.totalOutflow)}</strong> · 剩餘未繳 <strong>${fmtMoneyRaw(m.remainingPrincipal)}</strong>`;
    }

    function resetLoanForm() {
      document.getElementById('loanEditId').value = '';
      document.getElementById('loanFormTitle').textContent = '＋ 新增貸款 / 分期追蹤';
      document.getElementById('loanCancelEditBtn').style.display = 'none';
      document.getElementById('loanSubmitBtn').textContent = '新增並追蹤此分期 / 貸款';
      document.getElementById('loanRecordUpfrontWrap').style.display = 'flex';
      document.getElementById('loanChannelSelect').value = 'bnpl_app';
      document.getElementById('loanProviderInput').value = '';
      document.getElementById('loanNameInput').value = '';
      document.getElementById('loanDueDayInput').value = '';
      document.getElementById('loanFixedMonthlyInput').value = '';
      document.getElementById('loanOrigPrincipalInput').value = '';
      document.getElementById('loanPrincipalInput').value = '';
      document.getElementById('loanRateInput').value = '0';
      document.getElementById('loanMonthsInput').value = '';
      document.getElementById('loanUpfrontFeeInput').value = '';
      document.getElementById('loanPerTermFeeInput').value = '';
      document.getElementById('loanPaidInput').value = '0';
      document.getElementById('loanIncludeNetWorth').checked = true;
      document.getElementById('loanSplitTermFeeTx').checked = true;
      document.getElementById('loanRecordUpfrontNow').checked = false;
      document.getElementById('loanPreviewBox').style.display = 'none';
      setLoanCalcMode('fixed');
    }

    function editLoanItem(id) {
      const l = loans.find(x => x.id === id);
      if (!l) return;
      document.getElementById('loanEditId').value = l.id;
      document.getElementById('loanFormTitle').textContent = `✏️ 編輯「${l.name}」`;
      document.getElementById('loanCancelEditBtn').style.display = 'inline-flex';
      document.getElementById('loanSubmitBtn').textContent = '儲存分期 / 貸款變更';
      document.getElementById('loanRecordUpfrontWrap').style.display = 'none';
      document.getElementById('loanChannelSelect').value = l.channel || 'bank_loan';
      document.getElementById('loanProviderInput').value = l.provider || '';
      document.getElementById('loanNameInput').value = l.name || '';
      document.getElementById('loanDueDayInput').value = l.dueDay || '';
      if (l.calcMode === 'fixed') {
        setLoanCalcMode('fixed');
        document.getElementById('loanFixedMonthlyInput').value = l.fixedMonthly || '';
        document.getElementById('loanOrigPrincipalInput').value = l.principal || '';
      } else {
        setLoanCalcMode('rate');
        document.getElementById('loanPrincipalInput').value = l.principal || '';
        document.getElementById('loanRateInput').value = l.annualRate ?? 0;
      }
      document.getElementById('loanMonthsInput').value = l.totalMonths || '';
      document.getElementById('loanUpfrontFeeInput').value = l.upfrontFee || '';
      document.getElementById('loanPerTermFeeInput').value = l.perTermFee || '';
      document.getElementById('loanPaidInput').value = l.paidMonths ?? 0;
      document.getElementById('loanAccountSelect').value = l.accountId || '';
      document.getElementById('loanIncludeNetWorth').checked = l.includeInNetWorth !== false;
      document.getElementById('loanSplitTermFeeTx').checked = l.splitTermFeeTx !== false;
      previewLoanCalc();
      const card = document.getElementById('loanFormCard');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function addLoanItem() {
      const editId = document.getElementById('loanEditId').value;
      const channel = document.getElementById('loanChannelSelect').value || 'bnpl_app';
      const provider = (document.getElementById('loanProviderInput').value || '').trim();
      const name = (document.getElementById('loanNameInput').value || '').trim();
      const dueDayRaw = parseInt(document.getElementById('loanDueDayInput').value, 10);
      const dueDay = (!isNaN(dueDayRaw) && dueDayRaw >= 1 && dueDayRaw <= 28) ? dueDayRaw : 0;
      const totalMonths = parseInt(document.getElementById('loanMonthsInput').value, 10);
      const upfrontFee = Math.max(0, Math.round(parseFloat(document.getElementById('loanUpfrontFeeInput').value) || 0));
      const perTermFee = Math.max(0, Math.round(parseFloat(document.getElementById('loanPerTermFeeInput').value) || 0));
      const paidMonths = Math.max(0, parseInt(document.getElementById('loanPaidInput').value, 10) || 0);
      const accountId = document.getElementById('loanAccountSelect').value || '';
      const includeInNetWorth = document.getElementById('loanIncludeNetWorth').checked;
      const splitTermFeeTx = document.getElementById('loanSplitTermFeeTx').checked;
      const recordUpfrontNow = document.getElementById('loanRecordUpfrontNow').checked;

      let principal = 0, annualRate = 0, fixedMonthly = 0;
      if (loanCalcMode === 'fixed') {
        fixedMonthly = Math.round(parseFloat(document.getElementById('loanFixedMonthlyInput').value) || 0);
        principal = Math.max(0, Math.round(parseFloat(document.getElementById('loanOrigPrincipalInput').value) || 0));
        if (!name || !(fixedMonthly > 0) || !(totalMonths > 0)) {
          showToast('請輸入名稱、每期應繳金額與總期數');
          return;
        }
      } else {
        principal = Math.round(parseFloat(document.getElementById('loanPrincipalInput').value) || 0);
        annualRate = parseFloat(document.getElementById('loanRateInput').value) || 0;
        if (!name || !(principal > 0) || !(totalMonths > 0)) {
          showToast('請輸入名稱、貸款本金與總期數');
          return;
        }
      }

      const payload = {
        channel, provider, name, dueDay, calcMode: loanCalcMode,
        fixedMonthly, principal, annualRate, totalMonths,
        upfrontFee, perTermFee,
        paidMonths: Math.min(totalMonths, paidMonths),
        accountId, includeInNetWorth, splitTermFeeTx
      };

      if (editId) {
        const idx = loans.findIndex(x => x.id === editId);
        if (idx >= 0) loans[idx] = { ...loans[idx], ...payload };
        resetLoanForm();
        saveAllData(true);
        renderAll();
        showToast(`✅ 已更新「${name}」`);
        return;
      }

      loans.unshift({ id: 'loan_' + Date.now(), ...payload, createdAt: Date.now() });

      if (recordUpfrontNow && upfrontFee > 0) {
        const targetAcc = accounts.find(a => a.id === accountId) || accounts[0];
        const chMeta = LOAN_CHANNEL_META[channel] || LOAN_CHANNEL_META.bnpl_app;
        const feeTx = {
          id: 'lufee_' + Date.now(),
          type: 'expense',
          amount: upfrontFee,
          category: '其他',
          subcat: '手續費',
          title: `${name} 諮詢／開辦費`,
          accountId: targetAcc.id,
          date: todayStr(),
          status: 'confirmed',
          tags: ['貸款', '分期'],
          note: `${chMeta.label}${provider ? '（' + provider + '）' : ''} 一次性諮詢／開辦費`,
          photo: '',
          updatedAt: Date.now()
        };
        transactions.unshift(feeTx);
        syncTxUpsertToCloud(feeTx);
      }

      resetLoanForm();
      saveAllData(true);
      renderAll();
      showToast(`✅ 已建立分期／貸款追蹤「${name}」`);
    }

    function payOneLoanTerm(id) {
      const l = loans.find(x => x.id === id);
      if (!l) return;
      if (l.paidMonths >= l.totalMonths) { showToast('此分期／貸款已全數繳清！'); return; }
      const m = calcLoanMetrics(l);
      const acc = accounts.find(a => a.id === l.accountId);
      const chMeta = LOAN_CHANNEL_META[l.channel] || LOAN_CHANNEL_META.bank_loan;
      const srcLabel = l.provider ? `${chMeta.label}·${l.provider}` : chMeta.label;
      const feeDesc = m.perTermFee > 0
        ? `每期應繳 ${fmtMoneyRaw(m.monthlyBase)} ＋ 手續費 ${fmtMoneyRaw(m.perTermFee)} ＝ 實付 ${fmtMoneyRaw(m.monthlyOutflow)}`
        : `${fmtMoneyRaw(m.monthlyOutflow)}`;
      const msg = acc
        ? `確認繳納「${l.name}」（${srcLabel}）第 ${l.paidMonths + 1}/${l.totalMonths} 期（${feeDesc}）並從【${acc.name}】扣款記帳？`
        : `確認標記「${l.name}」已繳第 ${l.paidMonths + 1}/${l.totalMonths} 期（僅更新期數不扣帳）？`;
      if (!confirm(msg)) return;

      l.paidMonths += 1;
      const afterM = calcLoanMetrics(l);
      if (acc) {
        const now = Date.now();
        const splitFee = (l.splitTermFeeTx !== false) && m.perTermFee > 0;
        if (splitFee) {
          const txMain = {
            id: 'lpay_' + now,
            type: 'expense',
            amount: m.monthlyBase,
            category: '居家',
            subcat: '固定扣款',
            title: `${l.name} (${l.paidMonths}/${l.totalMonths}期)`,
            accountId: acc.id,
            date: todayStr(),
            status: 'confirmed',
            tags: ['貸款', '分期'],
            note: `${srcLabel} · 另計手續費 $${m.perTermFee} · 剩餘未繳 ${fmtMoneyRaw(afterM.remainingPrincipal)}`,
            photo: '',
            updatedAt: now
          };
          const txFee = {
            id: 'lpfee_' + (now + 1),
            type: 'expense',
            amount: m.perTermFee,
            category: '其他',
            subcat: '手續費',
            title: `${l.name} 轉帳/代收手續費 (${l.paidMonths}/${l.totalMonths}期)`,
            accountId: acc.id,
            date: todayStr(),
            status: 'confirmed',
            tags: ['貸款', '分期'],
            note: `${srcLabel} 第 ${l.paidMonths} 期手續費`,
            photo: '',
            updatedAt: now + 1
          };
          transactions.unshift(txFee, txMain);
          syncTxUpsertToCloud(txMain);
          syncTxUpsertToCloud(txFee);
        } else {
          const tx = {
            id: 'lpay_' + now,
            type: 'expense',
            amount: m.monthlyOutflow,
            category: '居家',
            subcat: '固定扣款',
            title: `${l.name} (${l.paidMonths}/${l.totalMonths}期)`,
            accountId: acc.id,
            date: todayStr(),
            status: 'confirmed',
            tags: ['貸款', '分期'],
            note: m.perTermFee > 0
              ? `${srcLabel} · 期金 $${m.monthlyBase} ＋ 手續費 $${m.perTermFee} · 剩餘 ${fmtMoneyRaw(afterM.remainingPrincipal)}`
              : `${srcLabel} · 剩餘未繳 ${fmtMoneyRaw(afterM.remainingPrincipal)}`,
            photo: '',
            updatedAt: now
          };
          transactions.unshift(tx);
          syncTxUpsertToCloud(tx);
        }
      }
      saveAllData(true);
      renderAll();
      showToast(`✅ 已繳「${l.name}」第 ${l.paidMonths} 期（實付 ${fmtMoneyRaw(m.monthlyOutflow)}）！`);
    }

    function deleteLoanItem(id) {
      if (!confirm('確定刪除此筆分期／貸款追蹤？（已記過的明細會保留）')) return;
      if (document.getElementById('loanEditId')?.value === id) resetLoanForm();
      loans = loans.filter(x => x.id !== id);
      saveAllData(true);
      renderAll();
      showToast('已刪除追蹤項目');
    }

    function renderLoans() {
      const sel = document.getElementById('loanAccountSelect');
      if (sel) {
        const prev = sel.value;
        sel.innerHTML = `<option value="">僅追蹤進度（不自動扣款記帳）</option>` +
          accounts.map(a => `<option value="${a.id}">${GROUP_META[a.group].emoji} 從 ${escapeHtml(a.name)} 扣款</option>`).join('');
        if (prev) sel.value = prev;
      }
      const activeLoans = loans.filter(l => l.paidMonths < l.totalMonths);
      let sumRemain = 0, sumMonthly = 0, sumExtra = 0;
      loans.forEach(l => {
        const m = calcLoanMetrics(l);
        sumRemain += m.remainingPrincipal;
        if (l.paidMonths < l.totalMonths) sumMonthly += m.monthlyOutflow;
        sumExtra += m.totalExtraCost;
      });
      const bdg = document.getElementById('loansCountBadge'); if (bdg) bdg.textContent = `${activeLoans.length} 筆進行中`;
      const elR = document.getElementById('loansTotalRemainVal'); if (elR) elR.textContent = fmtMoney(sumRemain);
      const elM = document.getElementById('loansMonthlySumVal'); if (elM) elM.textContent = fmtMoney(sumMonthly);
      const elI = document.getElementById('loansTotalInterestVal'); if (elI) elI.textContent = fmtMoney(sumExtra);

      const box = document.getElementById('loansListContainer');
      if (!box) return;
      if (!loans.length) {
        box.innerHTML = '<div class="empty-state">尚未新增分期或貸款項目（支援二十一世紀、紙本分期、銀行貸款與信用卡）</div>';
        return;
      }
      box.innerHTML = loans.map(l => {
        const m = calcLoanMetrics(l);
        const done = l.paidMonths >= l.totalMonths;
        const chMeta = LOAN_CHANNEL_META[l.channel] || LOAN_CHANNEL_META.bank_loan;
        const metaParts = [];
        if (l.provider) metaParts.push(l.provider);
        if (l.dueDay) metaParts.push(`每月 ${l.dueDay} 日繳`);
        if (l.calcMode !== 'fixed') metaParts.push(`利率 ${l.annualRate}%`);
        if (m.upfrontFee > 0) metaParts.push(`諮詢費 ${fmtMoney(m.upfrontFee)}`);
        if (m.perTermFee > 0) metaParts.push(`每期手續費 ${fmtMoney(m.perTermFee)}`);
        return `
          <div class="loan-card">
            <div class="loan-head">
              <div style="min-width:0;flex:1;">
                <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                  <span class="badge ${chMeta.badge}">${chMeta.icon} ${chMeta.label}</span>
                  <span style="font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(l.name)}</span>
                </div>
                <div style="font-size:11px;color:var(--text-sec);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${metaParts.length ? escapeHtml(metaParts.join(' · ')) : `共 ${l.totalMonths} 期`}</div>
              </div>
              <span class="badge ${done ? 'green' : 'amber'}">${done ? '已結清' : `已繳 ${l.paidMonths}/${l.totalMonths} 期`}</span>
            </div>
            <div class="loan-grid">
              <div>
                <div class="lbl">每月實付</div>
                <div class="val">${fmtMoney(m.monthlyOutflow)}</div>
                ${m.perTermFee > 0 ? `<div style="font-size:9.5px;color:var(--text-sec);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">期金${fmtMoney(m.monthlyBase)}+費${fmtMoney(m.perTermFee)}</div>` : ''}
              </div>
              <div>
                <div class="lbl">剩餘未繳</div>
                <div class="val" style="color:var(--expense)">${fmtMoney(m.remainingPrincipal)}</div>
                ${m.remainingTermFees > 0 ? `<div style="font-size:9.5px;color:var(--text-sec);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">另待付費${fmtMoney(m.remainingTermFees)}</div>` : ''}
              </div>
              <div>
                <div class="lbl">息＋費用</div>
                <div class="val" style="color:var(--amber)">${fmtMoney(m.totalExtraCost)}</div>
                ${m.totalFees > 0 ? `<div style="font-size:9.5px;color:var(--text-sec);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">息${fmtMoney(m.totalInterest)}+費${fmtMoney(m.totalFees)}</div>` : ''}
              </div>
            </div>
            <div class="mb-budget-track"><div class="mb-budget-fill" style="width:${m.progressPct}%;background:${done ? '#10B981' : '#3B82F6'}"></div></div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;">
              <span style="font-size:11px;color:var(--text-sec);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${done ? '🎉 全數還清' : `剩 ${m.remainingMonths} 期 · 實付總計 ${fmtMoney(m.totalOutflow)}`}</span>
              <div style="display:flex;gap:5px;flex-shrink:0;">
                ${!done ? `<button type="button" class="mini-btn ok" onclick="payOneLoanTerm('${l.id}')">✓ 繳 1 期</button>` : ''}
                <button type="button" class="mini-btn edit" onclick="editLoanItem('${l.id}')">改</button>
                <button type="button" class="mini-btn del" onclick="deleteLoanItem('${l.id}')">刪</button>
              </div>
            </div>
          </div>`;
      }).join('');
    }

    // ==================== v18 4-DIGIT APP PIN LOCK (PER-DEVICE) ====================
    function hashPinCode(pin4) {
      return 'pin_' + stableStatementHash('SE_PIN_SALT_2026::' + String(pin4));
    }

    function openPinOverlay(mode) {
      pinMode = mode;
      pinInputBuf = '';
      if (mode !== 'set2') pinTempFirst = '';
      const ov = document.getElementById('pinLockOverlay');
      const t = document.getElementById('pinOverlayTitle');
      const s = document.getElementById('pinOverlaySub');
      const cBtn = document.getElementById('pinCancelBtn');
      if (mode === 'unlock') {
        t.textContent = '輸入 4 碼密碼解鎖';
        s.textContent = '橘豚記帳 隱私保護';
        cBtn.style.visibility = 'hidden';
      } else if (mode === 'set1') {
        t.textContent = '設定 4 碼啟動密碼';
        s.textContent = '開啟 App 時需輸入此 4 碼（僅鎖定本裝置）';
        cBtn.style.visibility = 'visible';
      } else if (mode === 'set2') {
        t.textContent = '請再輸入一次確認';
        s.textContent = '確認兩次輸入的 4 碼密碼一致';
        cBtn.style.visibility = 'visible';
      } else if (mode === 'disable') {
        t.textContent = '輸入原密碼以關閉鎖定';
        s.textContent = '驗證通過後將停用啟動密碼鎖';
        cBtn.style.visibility = 'visible';
      }
      renderPinDots();
      ov.classList.add('open');
    }

    function cancelPinOverlay() {
      if (pinMode === 'unlock') return;
      document.getElementById('pinLockOverlay').classList.remove('open');
      pinInputBuf = '';
      pinTempFirst = '';
    }

    function togglePinLockFromMenu() {
      if (localStorage.getItem(STORE_PIN)) openPinOverlay('disable');
      else openPinOverlay('set1');
    }

    function renderPinDots(isErr = false) {
      const dots = document.querySelectorAll('#pinDots .pin-dot');
      dots.forEach((d, i) => {
        d.classList.toggle('filled', !isErr && i < pinInputBuf.length);
        d.classList.toggle('err', isErr);
      });
    }

    function pinKeyPress(k) {
      if (k === '⌫') {
        pinInputBuf = pinInputBuf.slice(0, -1);
        renderPinDots();
        return;
      }
      if (pinInputBuf.length >= 4) return;
      pinInputBuf += k;
      renderPinDots();
      if (pinInputBuf.length === 4) {
        setTimeout(handlePinComplete, 120);
      }
    }

    function handlePinComplete() {
      const savedHash = localStorage.getItem(STORE_PIN);
      if (pinMode === 'unlock') {
        if (hashPinCode(pinInputBuf) === savedHash) {
          document.getElementById('pinLockOverlay').classList.remove('open');
          pinInputBuf = '';
        } else {
          renderPinDots(true);
          document.getElementById('pinOverlaySub').textContent = '密碼錯誤，請再試一次';
          setTimeout(() => { pinInputBuf = ''; renderPinDots(); }, 380);
        }
      } else if (pinMode === 'set1') {
        pinTempFirst = pinInputBuf;
        openPinOverlay('set2');
      } else if (pinMode === 'set2') {
        if (pinInputBuf === pinTempFirst) {
          localStorage.setItem(STORE_PIN, hashPinCode(pinInputBuf));
          document.getElementById('pinLockOverlay').classList.remove('open');
          pinInputBuf = ''; pinTempFirst = '';
          renderMoreMenuStatuses();
          showToast('🔒 已啟用 App 啟動 4 碼密碼鎖！');
        } else {
          renderPinDots(true);
          document.getElementById('pinOverlaySub').textContent = '兩次密碼不一致，請重新設定';
          setTimeout(() => openPinOverlay('set1'), 480);
        }
      } else if (pinMode === 'disable') {
        if (hashPinCode(pinInputBuf) === savedHash) {
          localStorage.removeItem(STORE_PIN);
          document.getElementById('pinLockOverlay').classList.remove('open');
          pinInputBuf = '';
          renderMoreMenuStatuses();
          showToast('🔓 已停用啟動密碼鎖');
        } else {
          renderPinDots(true);
          document.getElementById('pinOverlaySub').textContent = '原密碼錯誤，請再試一次';
          setTimeout(() => { pinInputBuf = ''; renderPinDots(); }, 380);
        }
      }
    }

    // ==================== v19.5 SMART MERCHANT MEMORY & AUTO-CATEGORIZATION ====================
    const TAIWAN_BUILTIN_CAT_RULES = [
      // 飲食
      { re: /早餐|晨間廚房|麥味登|拉亞|美而美|早安美芝城|弘爺|永和豆漿|蛋餅|吐司|三明治|飯糰/i, type: 'expense', category: '飲食', subcat: '早餐' },
      { re: /珍煮丹|50嵐|五十嵐|迷客夏|可不可|清心|麻古|得正|龜記|鶴茶樓|五桐號|一沐日|茶湯會|大苑子|星巴克|starbucks|路易莎|louisa|85度c|cama|咖啡|拿鐵|奶茶|手搖|飲料|紅茶|綠茶/i, type: 'expense', category: '飲食', subcat: '手搖飲料' },
      { re: /宵夜|鹹酥雞|鹽酥雞|滷味|珍香味|燈籠滷味|喜饕|東山鴨頭|串燒|雞排|豆花|甜點|蛋糕|冰品|霜淇淋/i, type: 'expense', category: '飲食', subcat: '宵夜點心' },
      { re: /火鍋|燒肉|居酒屋|熱炒|聚餐|吃到飽|海底撈|王品|屋馬|築間|饗食|壽喜燒|餐酒館/i, type: 'expense', category: '飲食', subcat: '聚餐' },
      { re: /麥當勞|肯德基|kfc|摩斯|漢堡王|必勝客|達美樂|拿坡里|八方雲集|四海遊龍|爭鮮|壽司郎|藏壽司|鼎泰豐|吉野家|すき家|sukiya|松屋|便當|牛肉麵|拉麵|義大利麵|咖哩|狀元香|水餃|自助餐|ubereats|uber eats|foodpanda|外送|7-11|7-eleven|統一超商|全家|familymart|萊爾富|ok超商|午餐|晚餐/i, type: 'expense', category: '飲食', subcat: '' },
      // 交通
      { re: /中油|台塑|全國加油|山隆|加油站|加油|92無鉛|95無鉛|98無鉛/i, type: 'expense', category: '交通', subcat: '加油' },
      { re: /機車|機油|輪胎|保養|換油|洗車|改裝|排氣管|煞車|車行/i, type: 'expense', category: '交通', subcat: '機車保養' },
      { re: /停車|車位|etag|遠通|國道|過路費/i, type: 'expense', category: '交通', subcat: '停車費' },
      { re: /捷運|悠遊卡|一卡通|tpass|高鐵|台鐵|火車|公車|客運/i, type: 'expense', category: '交通', subcat: '捷運公車' },
      { re: /計程車|55688|台灣大車隊|yoxi|line taxi|uber(?!\s*eats)|goshare|wemo|irent/i, type: 'expense', category: '交通', subcat: '計程車' },
      // 日用品 & 寵物
      { re: /貓砂|貓糧|貓罐|罐罐|肉泥|飼料|寵物|動物醫院|魚中魚|寵物公園|貓咪|主子/i, type: 'expense', category: '日用品', subcat: '寵物貓咪' },
      { re: /全聯|家樂福|好市多|costco|大潤發|愛買|美廉社|小北|光南|超市|量販|ikea|宜得利|特力屋|衛生紙/i, type: 'expense', category: '日用品', subcat: '超市採買' },
      { re: /寶雅|屈臣氏|康是美|沐浴|洗髮|牙膏|清潔|洗衣精/i, type: 'expense', category: '日用品', subcat: '個人清潔' },
      // 3C電子
      { re: /youtube|icloud|google one|chatgpt|openai|adobe|office|microsoft|軟體|會員|雲端/i, type: 'expense', category: '3C電子', subcat: '軟體訂閱' },
      { re: /原價屋|欣亞|順發|良興|三創|鍵盤|滑鼠|螢幕|記憶體|ssd|硬碟|顯卡|筆電|電腦/i, type: 'expense', category: '3C電子', subcat: '電腦周邊' },
      { re: /保護貼|手機殼|充電|行動電源|傳輸線|耳機|apple store|iphone|ipad/i, type: 'expense', category: '3C電子', subcat: '手機配件' },
      // 娛樂
      { re: /netflix|disney|spotify|apple music|kkbox|巴哈姆特|動畫瘋|愛奇藝|hami/i, type: 'expense', category: '娛樂', subcat: '串流訂閱' },
      { re: /steam|playstation|psn|nintendo|switch|mycard|gash|儲值|課金|遊戲|apex|星穹|神魔|第七史詩/i, type: 'expense', category: '娛樂', subcat: '遊戲課金' },
      { re: /威秀|秀泰|國賓|美麗華|影城|電影|ktv|錢櫃|好樂迪|星聚點/i, type: 'expense', category: '娛樂', subcat: '電影聚會' },
      { re: /agoda|booking|airbnb|klook|kkday|飯店|民宿|機票|旅遊|門票/i, type: 'expense', category: '娛樂', subcat: '旅遊出遊' },
      // 購物
      { re: /蝦皮|shopee|momo|pchome|酷澎|coupang|露天|淘寶|網購/i, type: 'expense', category: '購物', subcat: '網購蝦皮' },
      { re: /uniqlo|gu\b|net\b|zara|h&m|nike|adidas|new balance|衣服|外套|褲子|鞋子|球鞋|服飾/i, type: 'expense', category: '購物', subcat: '服飾配件' },
      { re: /美甲|剪髮|理髮|燙髮|染髮|保養品|化妝品|防曬/i, type: 'expense', category: '購物', subcat: '美妝保養' },
      // 居家
      { re: /中華電信|台灣大哥大|遠傳|凱擘|中嘉|寬頻|電信費|通話費|網路費/i, type: 'expense', category: '居家', subcat: '網路電信' },
      { re: /房租|租金|台電|電費|水費|瓦斯|管理費/i, type: 'expense', category: '居家', subcat: '房租水電' },
      // 醫療
      { re: /診所|醫院|掛號|牙醫|眼科|皮膚科|中醫|復健|看病|看診/i, type: 'expense', category: '醫療', subcat: '掛號看診' },
      { re: /藥局|成藥|保健|維他命|葉黃素|魚油|益生菌/i, type: 'expense', category: '醫療', subcat: '藥局保健' },
      { re: /保險|產險|壽險|強制險|第三責任|富邦產|國泰產|健保/i, type: 'expense', category: '醫療', subcat: '保險費' },
      // 學習
      { re: /誠品|金石堂|墊腳石|博客來|書店|文具|影印|印表|教科書|專題|材料|學費|課程/i, type: 'expense', category: '學習', subcat: '書籍文具' },
      // 其他
      { re: /手續費|跨行|代收費|轉帳費|諮詢費|開辦費/i, type: 'expense', category: '其他', subcat: '手續費' },
      // 收入
      { re: /薪資|薪水|月薪|工資|打工|兼職|接案/i, type: 'income', category: '薪資', subcat: '正職薪水' },
      { re: /股利|配息|etf|利息|活存息|回饋|現金回饋|發票中獎/i, type: 'income', category: '回饋投資', subcat: 'ETF配息' },
      { re: /零用|生活費|獎學金|獎金|年終|紅包/i, type: 'income', category: '零用獎金', subcat: '生活費' },
      { re: /還款|分帳|代墊|收款|退款|退刷/i, type: 'income', category: '代墊收回', subcat: '合購收款' }
    ];

    function normalizeMerchantKey(raw) {
      return String(raw || '')
        .trim()
        .toLowerCase()
        .replace(/\(\d+\/\d+期\)/g, '')
        .replace(/電子發票\s*[a-z]{2}\d+/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function learnMerchantRule(title, type, category, subcat = '', accountId = '') {
      if (!title || type === 'transfer' || !category) return;
      const key = normalizeMerchantKey(title);
      if (key.length < 2 || key.length > 36) return;
      // Do not pollute rules with generic names
      const skipGeneric = new Set(['一般', '其他', '雜項', '雜項支出', '網銀明細', '網銀 pdf 明細', '搬家匯入明細', '餘額調整', '早餐', '午餐', '晚餐', '手搖飲料', '加油', '手續費']);
      if (skipGeneric.has(key) || key === String(category).toLowerCase() || key === String(subcat || '').toLowerCase()) return;
      const prev = merchantRules[key];
      merchantRules[key] = {
        keyword: String(title).trim().replace(/\(\d+\/\d+期\)/g, '').trim().slice(0, 32),
        type,
        category,
        subcat: subcat || '',
        accountId: accountId || (prev ? prev.accountId : ''),
        hits: (prev ? Number(prev.hits || 1) : 0) + 1,
        updatedAt: Date.now()
      };
    }

    function matchSmartCategory(rawText, typeHint = 'expense') {
      const clean = normalizeMerchantKey(rawText);
      if (!clean) return null;
      const validCats = new Set(getAllCats(typeHint).map(c => c.id));

      // Tier 1: Learned user merchant rules (exact match first, then longest substring match)
      const exact = merchantRules[clean];
      if (exact && exact.type === typeHint && validCats.has(exact.category)) {
        return { category: exact.category, subcat: exact.subcat || '', accountId: exact.accountId || '', source: 'memory', keyword: exact.keyword };
      }
      let bestRule = null;
      let bestLen = 0;
      Object.entries(merchantRules).forEach(([k, r]) => {
        if (!r || r.type !== typeHint || !validCats.has(r.category)) return;
        if (k.length >= 2 && clean.includes(k) && k.length > bestLen) {
          bestRule = r;
          bestLen = k.length;
        }
      });
      if (bestRule) {
        return { category: bestRule.category, subcat: bestRule.subcat || '', accountId: bestRule.accountId || '', source: 'memory', keyword: bestRule.keyword };
      }

      // Tier 2: Direct match against user's own category & subcategory names
      const allCats = getAllCats(typeHint);
      for (const c of allCats) {
        for (const s of (c.subs || [])) {
          if (s && s.length >= 2 && clean.includes(s.toLowerCase())) {
            return { category: c.id, subcat: s, accountId: '', source: 'subcat', keyword: s };
          }
        }
      }

      // Tier 3: Built-in Taiwan common merchant keyword library
      for (const rule of TAIWAN_BUILTIN_CAT_RULES) {
        if (rule.type === typeHint && validCats.has(rule.category) && rule.re.test(rawText)) {
          let sub = rule.subcat;
          if (!sub && rule.category === '飲食') {
            const hr = new Date().getHours();
            sub = hr < 11 ? '早餐' : (hr < 15 ? '午餐' : (hr < 21 ? '晚餐' : '宵夜點心'));
          }
          return { category: rule.category, subcat: sub || '', accountId: '', source: 'builtin', keyword: '' };
        }
      }
      return null;
    }

    function learnMerchantsFromHistory(showFeedback = false) {
      let count = 0;
      transactions.forEach(tx => {
        if (tx.type === 'transfer' || !tx.title || !tx.category) return;
        if (tx.category === '其他' && tx.subcat === '餘額調整') return;
        const before = Object.keys(merchantRules).length;
        learnMerchantRule(tx.title, tx.type, tx.category, tx.subcat || '', tx.accountId || '');
        if (Object.keys(merchantRules).length > before) count++;
      });
      saveAllData(true);
      renderMerchantRulesPanel();
      renderMoreMenuStatuses();
      if (showFeedback) {
        showToast(`🧠 學習完成！目前共記憶 ${Object.keys(merchantRules).length} 條商家規則${count > 0 ? '（本次新增 ' + count + ' 條）' : ''}`);
      }
    }

    function onQaTitleInput() {
      if (qaType === 'transfer') return;
      const val = (document.getElementById('qaTitle')?.value || '').trim();
      const wrap = document.getElementById('qaAutoCatBadgeWrap');
      if (!val || val.length < 2) {
        if (wrap) { wrap.style.display = 'none'; wrap.innerHTML = ''; }
        return;
      }
      const hit = matchSmartCategory(val, qaType);
      if (hit && !qaUserPickedCat) {
        qaCategory = hit.category;
        if (hit.subcat) qaSubcat = hit.subcat;
        else {
          const m = getCatMeta(qaType, qaCategory);
          qaSubcat = (m.subs && m.subs[0]) || '';
        }
        renderQaCategories();
        updateCalcDisplay();
        if (wrap) {
          wrap.style.display = 'block';
          const tagTxt = hit.source === 'memory' ? '🧠 記憶自動分類' : '✨ 智慧歸類';
          wrap.innerHTML = `<span class="qa-auto-badge">${tagTxt}：${escapeHtml(qaCategory)}${qaSubcat ? ' · ' + escapeHtml(qaSubcat) : ''}</span>`;
        }
      }
    }

    function renderQaFrequentMerchants() {
      const box = document.getElementById('qaFreqMerchants');
      if (!box) return;
      if (qaType === 'transfer' || document.getElementById('qaEditId')?.value) {
        box.innerHTML = '';
        return;
      }
      const ranked = Object.values(merchantRules)
        .filter(r => r && r.type === qaType && r.keyword)
        .sort((a, b) => (Number(b.hits || 0) - Number(a.hits || 0)) || (Number(b.updatedAt || 0) - Number(a.updatedAt || 0)))
        .slice(0, 8);
      if (!ranked.length) {
        box.innerHTML = '';
        return;
      }
      box.innerHTML = ranked.map(r => {
        const meta = getCatMeta(r.type, r.category);
        return `<button type="button" class="qa-freq-chip" onclick="applyQaFrequentMerchant('${escapeHtml(r.keyword)}')">${meta.emoji} ${escapeHtml(r.keyword)}</button>`;
      }).join('');
    }

    function applyQaFrequentMerchant(keyword) {
      const key = normalizeMerchantKey(keyword);
      const r = merchantRules[key];
      document.getElementById('qaTitle').value = keyword;
      if (r) {
        qaUserPickedCat = false;
        qaCategory = r.category;
        qaSubcat = r.subcat || '';
        if (r.accountId && accounts.some(a => a.id === r.accountId)) {
          document.getElementById('qaAccount').value = r.accountId;
          renderQaAccountCards();
          updateInstallmentVisibility();
        }
        renderQaCategories();
        updateCalcDisplay();
        const wrap = document.getElementById('qaAutoCatBadgeWrap');
        if (wrap) {
          wrap.style.display = 'block';
          wrap.innerHTML = `<span class="qa-auto-badge">🧠 已套用記憶：${escapeHtml(qaCategory)}${qaSubcat ? ' · ' + escapeHtml(qaSubcat) : ''}</span>`;
        }
      }
    }

    // Merchant Rules Management Panel in More Menu
    function populateMerchantRuleCatOptions() {
      const type = document.getElementById('mruleTypeSelect')?.value || 'expense';
      const catSel = document.getElementById('mruleCatSelect');
      if (!catSel) return;
      const cats = getAllCats(type);
      catSel.innerHTML = cats.map(c => `<option value="${escapeHtml(c.id)}">${c.emoji} ${escapeHtml(c.id)}</option>`).join('');
      populateMerchantRuleSubOptions();
    }

    function populateMerchantRuleSubOptions() {
      const type = document.getElementById('mruleTypeSelect')?.value || 'expense';
      const catId = document.getElementById('mruleCatSelect')?.value || '';
      const subSel = document.getElementById('mruleSubSelect');
      if (!subSel) return;
      const cat = getAllCats(type).find(c => c.id === catId);
      const subs = (cat && cat.subs) ? cat.subs : [];
      subSel.innerHTML = `<option value="">（不指定子分類）</option>` + subs.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    }

    function addManualMerchantRule() {
      const kw = (document.getElementById('mruleKeywordInput').value || '').trim();
      const type = document.getElementById('mruleTypeSelect').value || 'expense';
      const cat = document.getElementById('mruleCatSelect').value;
      const sub = document.getElementById('mruleSubSelect').value || '';
      if (!kw || kw.length < 2) { showToast('請輸入至少 2 字的商家或關鍵字'); return; }
      const key = normalizeMerchantKey(kw);
      merchantRules[key] = { keyword: kw, type, category: cat, subcat: sub, accountId: '', hits: 1, updatedAt: Date.now() };
      document.getElementById('mruleKeywordInput').value = '';
      saveAllData(true);
      renderMerchantRulesPanel();
      renderMoreMenuStatuses();
      showToast(`🧠 已記憶「${kw} ➔ ${cat}${sub ? '·' + sub : ''}」`);
    }

    function deleteMerchantRule(key) {
      delete merchantRules[key];
      saveAllData(true);
      renderMerchantRulesPanel();
      renderMoreMenuStatuses();
    }

    function clearAllMerchantRules() {
      if (!Object.keys(merchantRules).length) return;
      if (!confirm('確定清空所有已記憶的商家分類規則嗎？（不影響既有明細與內建台灣商家關鍵字）')) return;
      merchantRules = {};
      saveAllData(true);
      renderMerchantRulesPanel();
      renderMoreMenuStatuses();
      showToast('已清空商家記憶規則');
    }

    function renderMerchantRulesPanel() {
      if (document.getElementById('mruleCatSelect') && !document.getElementById('mruleCatSelect').options.length) {
        populateMerchantRuleCatOptions();
      }
      const entries = Object.entries(merchantRules).sort((a, b) => (Number(b[1].hits || 0) - Number(a[1].hits || 0)) || (Number(b[1].updatedAt || 0) - Number(a[1].updatedAt || 0)));
      const bdg = document.getElementById('merchantRuleCountBadge');
      if (bdg) bdg.textContent = `${entries.length} 條記憶`;
      const box = document.getElementById('merchantRulesList');
      if (!box) return;
      if (!entries.length) {
        box.innerHTML = '<div class="empty-state" style="padding:14px 0;">尚無個人記憶規則（點上方「一鍵學習」或正常記帳後就會自動累積）</div>';
        return;
      }
      box.innerHTML = entries.map(([k, r]) => {
        const meta = getCatMeta(r.type, r.category);
        return `
          <div class="mrule-row">
            <div style="min-width:0;flex:1;">
              <div style="font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(r.keyword)}</div>
              <div style="font-size:11px;color:var(--text-sec);margin-top:2px;">
                ${meta.emoji} ${escapeHtml(r.category)}${r.subcat ? ' · ' + escapeHtml(r.subcat) : ''} · 命中 ${r.hits || 1} 次
              </div>
            </div>
            <button type="button" class="mini-btn del" onclick="deleteMerchantRule('${escapeHtml(k)}')">刪</button>
          </div>`;
      }).join('');
    }

    // ==================== v19.5 LOCAL ONE-LINE VOICE & TEXT QUICK PARSER ====================
    function toggleQaSmartBar(forceOpen = null) {
      const sBar = document.getElementById('qaSmartBar');
      const sTog = document.getElementById('qaToggleSmartBtn');
      if (!sBar) return;
      const shouldOpen = forceOpen !== null ? !!forceOpen : (sBar.style.display === 'none');
      sBar.style.display = shouldOpen ? 'block' : 'none';
      if (sTog) sTog.classList.toggle('active', shouldOpen);
      if (shouldOpen) {
        setTimeout(() => {
          const inp = document.getElementById('qaSmartInput');
          if (inp) { inp.focus(); collapseQaKeypadForTyping(); }
        }, 80);
      }
    }

    function openQuickAddVoice() {
      openQuickAdd('', 'expense');
      setTimeout(() => toggleQaSmartBar(true), 120);
    }

    function startQaVoiceInput() {
      const btn = document.getElementById('qaMicBtn');
      const inp = document.getElementById('qaSmartInput');
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        if (inp) { inp.focus(); collapseQaKeypadForTyping(); }
        showToast('請直接點 iPhone 鍵盤右下角 🎤 麥克風說出消費！');
        return;
      }
      if (qaVoiceRec) {
        try { qaVoiceRec.stop(); } catch {}
        qaVoiceRec = null;
        if (btn) btn.classList.remove('listening');
        return;
      }
      try {
        const rec = new SR();
        rec.lang = 'zh-TW';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        qaVoiceRec = rec;
        if (btn) btn.classList.add('listening');
        showToast('🎙️ 請說出消費（例：晚餐便當120信用卡）');
        rec.onresult = ev => {
          const spoken = ev.results?.[0]?.[0]?.transcript || '';
          if (spoken && inp) {
            inp.value = spoken.trim();
            parseQaSmartInput();
          }
        };
        rec.onerror = () => {
          if (inp) { inp.focus(); collapseQaKeypadForTyping(); }
          showToast('可直接用鍵盤右下角 🎤 語音輸入');
        };
        rec.onend = () => {
          qaVoiceRec = null;
          if (btn) btn.classList.remove('listening');
        };
        rec.start();
      } catch {
        qaVoiceRec = null;
        if (btn) btn.classList.remove('listening');
        if (inp) { inp.focus(); collapseQaKeypadForTyping(); }
        showToast('請直接點鍵盤右下角 🎤 麥克風輸入');
      }
    }

    function matchAccountInText(text) {
      const low = String(text || '').toLowerCase();
      // Build scored candidate tokens for each account
      let bestAcc = null, bestToken = '', bestScore = 0;
      accounts.forEach(a => {
        const fullName = String(a.name || '').trim();
        const baseName = fullName.replace(/（.*?）|\(.*?\)/g, '').trim();
        const tokens = [fullName, baseName];
        if (baseName.length >= 2) tokens.push(baseName.slice(0, 2));
        if (a.group === 'credit') tokens.push('信用卡', '刷卡', baseName.slice(0, 2) + '卡');
        if (a.group === 'cash') tokens.push('現金', '零錢', '錢包');
        if (a.group === 'ewallet') tokens.push('行動支付', '電子支付', 'line pay', 'linepay', '街口', '悠遊卡');
        tokens.forEach(tok => {
          const tl = tok.trim().toLowerCase();
          if (tl.length >= 2 && low.includes(tl) && tl.length > bestScore) {
            bestScore = tl.length;
            bestToken = tok;
            bestAcc = a;
          }
        });
      });
      return bestAcc ? { acc: bestAcc, token: bestToken } : null;
    }

    function parseSingleSmartSegment(segRaw) {
      let s = String(segRaw || '').trim();
      if (!s) return null;

      // 1. Parse Date
      let date = todayStr(0);
      if (/大前天/.test(s)) { date = todayStr(-3); s = s.replace(/大前天/g, ' '); }
      else if (/前天/.test(s)) { date = todayStr(-2); s = s.replace(/前天/g, ' '); }
      else if (/昨天|昨日/.test(s)) { date = todayStr(-1); s = s.replace(/昨天|昨日/g, ' '); }
      else if (/今天|今日/.test(s)) { date = todayStr(0); s = s.replace(/今天|今日/g, ' '); }
      else {
        const fullDm = s.match(/(\d{4})[\/\-年](\d{1,2})[\/\-月](\d{1,2})[日號]?/);
        const shortDm = s.match(/(\d{1,2})[\/月](\d{1,2})[日號]?/);
        if (fullDm) {
          date = `${fullDm[1]}-${fullDm[2].padStart(2, '0')}-${fullDm[3].padStart(2, '0')}`;
          s = s.replace(fullDm[0], ' ');
        } else if (shortDm && parseInt(shortDm[1], 10) >= 1 && parseInt(shortDm[1], 10) <= 12 && parseInt(shortDm[2], 10) >= 1 && parseInt(shortDm[2], 10) <= 31) {
          date = `${new Date().getFullYear()}-${shortDm[1].padStart(2, '0')}-${shortDm[2].padStart(2, '0')}`;
          s = s.replace(shortDm[0], ' ');
        }
      }

      // 2. Parse Amount (prefer explicit unit like 185元/塊/$185, otherwise last valid number)
      let amount = 0;
      const explicitAmt = s.match(/(?:NT\$|\$)\s*([\d,]+(?:\.\d{1,2})?)|([\d,]+(?:\.\d{1,2})?)\s*(?:元|塊錢|塊|台幣|ntd)/i);
      if (explicitAmt) {
        amount = parseFloat((explicitAmt[1] || explicitAmt[2]).replace(/,/g, '')) || 0;
        s = s.replace(explicitAmt[0], ' ');
      } else {
        const allNums = [...s.matchAll(/(\d{1,3}(?:,\d{3})+|\d+(?:\.\d{1,2})?)/g)];
        if (allNums.length) {
          const picked = allNums[allNums.length - 1];
          amount = parseFloat(picked[1].replace(/,/g, '')) || 0;
          s = s.slice(0, picked.index) + ' ' + s.slice(picked.index + picked[0].length);
        }
      }
      if (!(amount > 0)) return null;

      // 3. Detect Transfer (e.g. "中信轉現金 2000" or "從中信轉到台新 3000")
      const trfMatch = s.match(/從?([^\s轉]+?)(?:轉帳給|轉帳到|轉給|轉到|轉)([^\s]+)/);
      if (trfMatch) {
        const fromHit = matchAccountInText(trfMatch[1]);
        const toHit = matchAccountInText(trfMatch[2]);
        if (fromHit && toHit && fromHit.acc.id !== toHit.acc.id) {
          return {
            type: 'transfer',
            date,
            amount: Math.round(amount * 100) / 100,
            fromAccountId: fromHit.acc.id,
            toAccountId: toHit.acc.id,
            category: '轉帳',
            subcat: '',
            title: `${fromHit.acc.name} 轉 ${toHit.acc.name}`
          };
        }
      }

      // 4. Detect Expense vs Income
      const isIncome = /^(?:收入|進帳|入帳|領|收到)|(?:薪資|薪水|發薪|獎金|年終|零用錢|生活費|配息|股利|活存利息|現金回饋|發票中獎|退款|退刷|還我)/.test(s);
      const type = isIncome ? 'income' : 'expense';

      // 5. Match Account
      const accHit = matchAccountInText(s);
      let accountId = accHit ? accHit.acc.id : (document.getElementById('qaAccount')?.value || accounts[0].id);
      if (accHit && accHit.token) {
        const escTok = accHit.token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        s = s.replace(new RegExp(`(?:刷|用|從|付|入|進)?\\s*${escTok}`, 'i'), ' ');
      }

      // 6. Clean Title & Match Category / Subcat
      const rawBeforeClean = s.trim();
      let cleanTitle = s
        .replace(/(?:花了|花|買了|買|吃了|吃|喝了|喝|付了|付|刷了|刷|用了|用|收到|領了|共|總共)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      const smartCat = matchSmartCategory(rawBeforeClean, type) || matchSmartCategory(cleanTitle, type);
      const fallbackCat = getAllCats(type)[0];
      const category = smartCat ? smartCat.category : fallbackCat.id;
      const subcat = smartCat ? (smartCat.subcat || '') : ((fallbackCat.subs && fallbackCat.subs[0]) || '');
      if (!accHit && smartCat && smartCat.accountId && accounts.some(a => a.id === smartCat.accountId)) {
        accountId = smartCat.accountId;
      }

      // Remove explicit meal-word prefix from title if there is a real merchant name remaining (e.g. "晚餐 狀元香" -> "狀元香")
      if (subcat && cleanTitle.length > subcat.length + 1 && cleanTitle.startsWith(subcat)) {
        const stripped = cleanTitle.slice(subcat.length).trim();
        if (stripped.length >= 2) cleanTitle = stripped;
      }
      const title = cleanTitle || subcat || category;

      return {
        type,
        date,
        amount: Math.round(amount * 100) / 100,
        accountId,
        category,
        subcat,
        title: title.slice(0, 48)
      };
    }

    function parseQaSmartInput() {
      const raw = (document.getElementById('qaSmartInput')?.value || '').trim();
      if (!raw) { showToast('請輸入或說出消費內容（例：晚餐便當120信用卡）'); return; }

      // Split into segments if user entered multiple items separated by 、 / ， / , / ； / ; / newline / 還有
      const segments = raw.split(/[、，,;；\n]+|(?:\s+還有\s+|\s+另外\s+)/).map(x => x.trim()).filter(Boolean);
      const results = segments.map(parseSingleSmartSegment).filter(Boolean);

      if (!results.length) {
        showToast('未偵測到金額數字，請確認格式（例：午餐麥當勞165中信）');
        return;
      }

      // Single item -> populate Quick-Add visual sheet directly!
      if (results.length === 1) {
        const r = results[0];
        qaSmartMultiPending = [];
        const mBox = document.getElementById('qaSmartMultiBox');
        if (mBox) { mBox.style.display = 'none'; mBox.innerHTML = ''; }

        setQaType(r.type, true);
        kpExpr = String(r.amount);
        document.getElementById('qaDate').value = r.date;
        document.getElementById('qaDateTrf').value = r.date;
        document.getElementById('qaTitle').value = r.title;
        if (r.type === 'transfer') {
          document.getElementById('qaFromAccount').value = r.fromAccountId;
          document.getElementById('qaToAccount').value = r.toAccountId;
          updateTransferFlowVisuals();
        } else {
          qaCategory = r.category;
          qaSubcat = r.subcat || '';
          qaUserPickedCat = true;
          document.getElementById('qaAccount').value = r.accountId;
          renderQaCategories();
          renderQaAccountCards();
          updateInstallmentVisibility();
        }
        syncQaDateVisuals();
        setQaKeypadState(false);
        showToast(`✨ 已帶入：${r.title} ${fmtMoneyRaw(r.amount)}（按儲存即完成）`);
        return;
      }

      // Multiple items -> show batch preview card inside Quick-Add!
      qaSmartMultiPending = results.map((r, i) => ({ ...r, checked: true, idx: i }));
      renderQaSmartMultiPreview();
      collapseQaKeypadForTyping();
    }

    function renderQaSmartMultiPreview() {
      const box = document.getElementById('qaSmartMultiBox');
      if (!box) return;
      if (!qaSmartMultiPending.length) { box.style.display = 'none'; box.innerHTML = ''; return; }
      const rows = qaSmartMultiPending.map((r, i) => {
        const meta = getCatMeta(r.type, r.category);
        const accLabel = r.type === 'transfer'
          ? `${getAccountById(r.fromAccountId).name}➜${getAccountById(r.toAccountId).name}`
          : getAccountById(r.accountId).name;
        const sign = r.type === 'income' ? '+' : (r.type === 'expense' ? '-' : '');
        const col = r.type === 'income' ? 'var(--income)' : (r.type === 'transfer' ? 'var(--transfer)' : 'var(--expense)');
        return `
          <label class="diff-row" style="padding:6px 0;">
            <input type="checkbox" ${r.checked ? 'checked' : ''} onchange="qaSmartMultiPending[${i}].checked=this.checked" />
            <div style="flex:1;min-width:0;">
              <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${meta.emoji} ${escapeHtml(r.title)}</div>
              <div style="font-size:10.5px;color:var(--text-sec);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${r.date} · ${escapeHtml(r.category)}${r.subcat ? '/' + escapeHtml(r.subcat) : ''} · ${escapeHtml(accLabel)}</div>
            </div>
            <strong style="color:${col};white-space:nowrap;">${sign}${fmtMoneyRaw(r.amount)}</strong>
          </label>`;
      }).join('');
      box.style.display = 'block';
      box.innerHTML = `
        <div style="font-size:11.5px;font-weight:800;margin-bottom:4px;color:var(--accent);">✨ 已一次拆出 ${qaSmartMultiPending.length} 筆消費：</div>
        <div style="max-height:170px;overflow-y:auto;">${rows}</div>
        <div class="btn-row" style="margin-top:8px;">
          <button type="button" class="btn btn-green" style="min-height:36px;font-size:12.5px;" onclick="saveQaSmartMultiAll()">✅ 一次存入全部勾選</button>
          <button type="button" class="btn btn-gray" style="flex:0.45;min-height:36px;font-size:12px;" onclick="qaSmartMultiPending=[];renderQaSmartMultiPreview()">取消</button>
        </div>`;
    }

    async function saveQaSmartMultiAll() {
      const toSave = qaSmartMultiPending.filter(x => x.checked);
      if (!toSave.length) { showToast('請先勾選至少 1 筆'); return; }
      const now = Date.now();
      const newTxs = [];
      toSave.forEach((r, idx) => {
        const tx = {
          id: `qs_${now}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          type: r.type,
          amount: r.amount,
          date: r.date,
          category: r.category,
          subcat: r.subcat || '',
          title: r.title,
          status: 'confirmed',
          tags: [],
          note: '一句話多筆快速記帳',
          photo: '',
          updatedAt: now + idx
        };
        if (r.type === 'transfer') {
          tx.fromAccountId = r.fromAccountId;
          tx.toAccountId = r.toAccountId;
          tx.fee = 0;
        } else {
          tx.accountId = r.accountId;
          learnMerchantRule(r.title, r.type, r.category, r.subcat || '', r.accountId);
        }
        newTxs.push(tx);
      });

      transactions = [...newTxs, ...transactions];
      saveAllData(true);
      if (!suppressRemoteWrite && fbDb && cloudCfg) {
        const ref = getLedgerDocRef();
        const batch = fbDb.batch();
        newTxs.forEach(tx => batch.set(ref.collection('transactions').doc(tx.id), tx, { merge: true }));
        await batch.commit();
      }
      qaSmartMultiPending = [];
      closeQuickAdd();
      renderAll();
      showToast(`🎉 已一次存入 ${newTxs.length} 筆明細！`);
    }

    // ==================== v19.5 LOCAL AUTOMATIC FINANCIAL HEALTH INSIGHTS ====================
    function renderLocalReportInsights({ scopeExp, scopeInc, saveRate, daysSpan, scopedAll, prevExpForMom }) {
      const box = document.getElementById('repLocalInsights');
      if (!box) return;
      const tips = [];

      if (reportScope === 'month') {
        const budget = Number(settings.monthlyBudget || 15000);
        const curCyc = getCycleDateRange(viewYear, viewMonth);
        const totalCycDays = Math.max(1, Math.round((curCyc.end - curCyc.start) / 86400000) + 1);
        const timePct = Math.min(100, Math.round((daysSpan / totalCycDays) * 100));
        const budgPct = budget > 0 ? Math.round((scopeExp / budget) * 100) : 0;
        if (budget > 0) {
          if (budgPct > 100) tips.push({ ic: '🚨', txt: `本期預算已超支 <strong>${fmtMoney(scopeExp - budget)}</strong>（使用 ${budgPct}%），建議檢視上方 Top 10 大額花費。` });
          else if (budgPct > timePct + 15) tips.push({ ic: '⚠️', txt: `週期已過 ${timePct}%，但預算已用 ${budgPct}%，花費節奏偏快，剩餘日均建議控制在 <strong>${fmtMoney(Math.max(0, Math.floor((budget - scopeExp) / Math.max(1, totalCycDays - daysSpan + 1))))}/天</strong>。` });
          else tips.push({ ic: '✅', txt: `週期已過 ${timePct}%，預算僅用 ${budgPct}%，整體消費節奏非常穩健。` });
        }
      }

      const expOnly = scopedAll.filter(t => t.type === 'expense');
      if (expOnly.length && scopeExp > 0) {
        const catMap = {};
        expOnly.forEach(t => { catMap[t.category] = (catMap[t.category] || 0) + Number(t.amount || 0); });
        const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0];
        if (topCat) {
          const pct = Math.round((topCat[1] / scopeExp) * 100);
          const meta = getCatMeta('expense', topCat[0]);
          tips.push({ ic: meta.emoji, txt: `本期最大開銷為「<strong>${escapeHtml(topCat[0])}</strong>」，共 <strong>${fmtMoney(topCat[1])}</strong>（佔總支出 ${pct}%）。` });
        }
      }

      if (prevExpForMom !== null && prevExpForMom > 0 && scopeExp > 0) {
        const deltaPct = Math.round(((scopeExp - prevExpForMom) / prevExpForMom) * 100);
        if (deltaPct >= 20) tips.push({ ic: '📈', txt: `本期支出較上期增加 <strong>+${deltaPct}%</strong>（多花 ${fmtMoney(scopeExp - prevExpForMom)}），可留意是否有一次性大筆消費。` });
        else if (deltaPct <= -15) tips.push({ ic: '🎉', txt: `本期支出比上期省下 <strong>${Math.abs(deltaPct)}%</strong>（少花 ${fmtMoney(prevExpForMom - scopeExp)}），省錢成效很有感！` });
      }

      const monthlyLoanSum = loans.filter(l => l.paidMonths < l.totalMonths).reduce((s, l) => s + calcLoanMetrics(l).monthlyOutflow, 0);
      if (monthlyLoanSum > 0) {
        tips.push({ ic: '🏦', txt: `目前進行中的分期／貸款每月實付合計約 <strong>${fmtMoney(monthlyLoanSum)}</strong>（已含轉帳／代收手續費）。` });
      }

      if (!tips.length) {
        box.innerHTML = '';
        return;
      }
      box.innerHTML = tips.slice(0, 4).map(t => `<div class="insight-item"><span class="ic">${t.ic}</span><span>${t.txt}</span></div>`).join('');
    }

    // ==================== v19.6 CUSTOM QUICK-ENTRY TEMPLATES ====================
    function buildDefaultQuickTemplates() {
      return [
        { id: 'qt_1', emoji: '🍳', label: '記早餐', category: '飲食', subcat: '早餐', amount: 0, accountId: '', oneTap: false },
        { id: 'qt_2', emoji: '🍱', label: '記午餐', category: '飲食', subcat: '午餐', amount: 0, accountId: '', oneTap: false },
        { id: 'qt_3', emoji: '🧋', label: '記飲料', category: '飲食', subcat: '手搖飲料', amount: 0, accountId: '', oneTap: false },
        { id: 'qt_4', emoji: '⛽', label: '記加油', category: '交通', subcat: '加油', amount: 0, accountId: '', oneTap: false }
      ];
    }

    function renderHomeQuickStrip() {
      const strip = document.getElementById('homeQuickStrip');
      if (!strip) return;
      const tplBtns = (quickTemplates || []).map(t =>
        `<button type="button" class="quick-chip" onclick="runQuickTemplate('${t.id}')">${escapeHtml(t.emoji || '⭐')} ${escapeHtml(t.label)}${t.oneTap && t.amount > 0 ? ' $' + t.amount : ''}</button>`
      ).join('');
      strip.innerHTML = `
        ${tplBtns}
        <button type="button" class="quick-chip" style="border-style:dashed;color:var(--accent);" onclick="openQuickTemplateModal()">⚙️ 自訂常用</button>`;
    }

    function applyHeroExtraDrawerState(openState) {
      const dr = document.getElementById('heroExtraDrawer');
      const txt = document.getElementById('heroExpandBtnText');
      if (dr) dr.classList.toggle('open', !!openState);
      if (txt) txt.textContent = openState ? '收合 ▴' : '詳情 ▾';
    }

    function toggleHeroExtraDrawer() {
      const dr = document.getElementById('heroExtraDrawer');
      if (!dr) return;
      const next = !dr.classList.contains('open');
      applyHeroExtraDrawerState(next);
      try { localStorage.setItem('smartexpense_v202_hero_open', next ? '1' : '0'); } catch {}
    }

    function runQuickTemplate(id) {
      const t = quickTemplates.find(x => x.id === id);
      if (!t) return;
      if (t.oneTap && Number(t.amount || 0) > 0) {
        const acc = accounts.find(a => a.id === t.accountId) || accounts.find(a => a.id === settings.lastAccountId) || accounts[0];
        const tx = {
          id: 'qt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
          type: 'expense',
          amount: Number(t.amount),
          category: t.category || '飲食',
          subcat: t.subcat || '',
          title: t.label,
          accountId: acc.id,
          date: todayStr(),
          status: 'confirmed',
          tags: [],
          note: '首頁快捷一秒入帳',
          photo: '',
          updatedAt: Date.now()
        };
        transactions.unshift(tx);
        saveLocalOnly();
        syncTxUpsertToCloud(tx);
        renderAll();
        showToast(`⚡ 已一秒記帳：${t.emoji} ${t.label} -${fmtMoneyRaw(t.amount)}（${acc.name}）`);
        return;
      }
      openQuickAdd('', 'expense');
      qaCategory = t.category || '飲食';
      qaSubcat = t.subcat || '';
      qaUserPickedCat = true;
      if (Number(t.amount || 0) > 0) kpExpr = String(t.amount);
      if (t.accountId && accounts.some(a => a.id === t.accountId)) {
        document.getElementById('qaAccount').value = t.accountId;
        renderQaAccountCards();
        updateInstallmentVisibility();
      }
      if (t.label && !/^記/.test(t.label)) document.getElementById('qaTitle').value = t.label;
      renderQaCategories();
      updateCalcDisplay();
    }

    function openQuickTemplateModal() {
      const catSel = document.getElementById('qtCategory');
      catSel.innerHTML = getAllCats('expense').map(c => `<option value="${escapeHtml(c.id)}">${c.emoji} ${escapeHtml(c.id)}</option>`).join('');
      populateQtSubOptions();
      const accSel = document.getElementById('qtAccount');
      accSel.innerHTML = `<option value="">使用上次付款帳戶</option>` +
        accounts.map(a => `<option value="${a.id}">${GROUP_META[a.group].emoji} ${escapeHtml(a.name)}</option>`).join('');
      renderQuickTemplatesManagerList();
      document.getElementById('quickTemplateModal').classList.add('open');
    }

    function closeQuickTemplateModal() { document.getElementById('quickTemplateModal').classList.remove('open'); }

    function populateQtSubOptions() {
      const catId = document.getElementById('qtCategory')?.value || '';
      const subSel = document.getElementById('qtSubcat');
      if (!subSel) return;
      const cat = getAllCats('expense').find(c => c.id === catId);
      const subs = (cat && cat.subs) ? cat.subs : [];
      subSel.innerHTML = `<option value="">（不指定）</option>` + subs.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    }

    function addQuickTemplateItem() {
      const emoji = (document.getElementById('qtEmoji').value || '').trim() || '⭐';
      const label = (document.getElementById('qtLabel').value || '').trim();
      const category = document.getElementById('qtCategory').value || '飲食';
      const subcat = document.getElementById('qtSubcat').value || '';
      const amount = Math.max(0, parseFloat(document.getElementById('qtAmount').value) || 0);
      const accountId = document.getElementById('qtAccount').value || '';
      const oneTap = document.getElementById('qtOneTap').checked;
      if (!label) { showToast('請輸入快捷按鈕名稱'); return; }
      if (oneTap && !(amount > 0)) { showToast('開啟「一秒直接入帳」需填寫預設金額'); return; }
      quickTemplates.push({ id: 'qt_' + Date.now(), emoji, label, category, subcat, amount, accountId, oneTap });
      document.getElementById('qtLabel').value = '';
      document.getElementById('qtAmount').value = '';
      document.getElementById('qtOneTap').checked = false;
      saveAllData(true);
      renderQuickTemplatesManagerList();
      renderHomeQuickStrip();
      renderMoreMenuStatuses();
      showToast(`⚡ 已新增首頁快捷「${emoji} ${label}」`);
    }

    function deleteQuickTemplateItem(id) {
      quickTemplates = quickTemplates.filter(t => t.id !== id);
      saveAllData(true);
      renderQuickTemplatesManagerList();
      renderHomeQuickStrip();
      renderMoreMenuStatuses();
    }

    function renderQuickTemplatesManagerList() {
      const box = document.getElementById('quickTemplatesList');
      if (!box) return;
      if (!quickTemplates.length) {
        box.innerHTML = '<div class="empty-state" style="padding:12px 0;">尚無自訂快捷模板</div>';
        return;
      }
      box.innerHTML = quickTemplates.map(t => `
        <div class="tpl-row">
          <div style="min-width:0;flex:1;">
            <div style="font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${escapeHtml(t.emoji || '⭐')} ${escapeHtml(t.label)}
              ${t.oneTap ? '<span class="badge green" style="margin-left:4px;">⚡一秒入帳</span>' : ''}
            </div>
            <div style="font-size:11px;color:var(--text-sec);margin-top:2px;">
              ${escapeHtml(t.category)}${t.subcat ? ' · ' + escapeHtml(t.subcat) : ''}${t.amount > 0 ? ' · $' + t.amount : ''}${t.accountId ? ' · ' + escapeHtml(getAccountById(t.accountId).name) : ''}
            </div>
          </div>
          <button type="button" class="mini-btn del" onclick="deleteQuickTemplateItem('${t.id}')">刪</button>
        </div>`).join('');
    }

    // ==================== v19.6 QUICK-ADD FOREIGN CURRENCY CONVERTER ====================
    const QA_FX_LIST = ['TWD', 'JPY', 'USD', 'KRW', 'EUR', 'HKD'];

    function renderQaFxBar() {
      const box = document.getElementById('qaFxPills');
      if (!box) return;
      box.innerHTML = QA_FX_LIST.map(cur =>
        `<button type="button" class="qa-fx-pill ${qaCurrency === cur ? 'active' : ''}" onclick="setQaCurrency('${cur}')">${cur}</button>`
      ).join('');
      const rateInp = document.getElementById('qaFxRateInput');
      if (rateInp && qaCurrency !== 'TWD') {
        const r = Number(liveRatesToTWD[qaCurrency] || FALLBACK_RATES_TO_TWD[qaCurrency] || 1);
        rateInp.value = String(Number(r.toFixed(4)));
      }
    }

    function setQaCurrency(cur) {
      qaCurrency = cur || 'TWD';
      renderQaFxBar();
      updateCalcDisplay();
    }

    async function refreshQaFxRates() {
      await fetchExchangeRates(true);
      renderQaFxBar();
      updateCalcDisplay();
    }

    function getQaConvertedTwdAmount(rawAmt) {
      if (qaCurrency === 'TWD' || qaType === 'transfer') {
        return { twdAmount: rawAmt, rate: 1, overseasFee: false };
      }
      const rateInp = parseFloat(document.getElementById('qaFxRateInput')?.value);
      const rate = (rateInp > 0) ? rateInp : Number(liveRatesToTWD[qaCurrency] || FALLBACK_RATES_TO_TWD[qaCurrency] || 1);
      const overseasFee = !!document.getElementById('qaFxOverseasFee')?.checked;
      const mult = overseasFee ? 1.015 : 1;
      return { twdAmount: Math.round(rawAmt * rate * mult), rate, overseasFee };
    }

    // ==================== v19.6 NEW USER 30-SEC ONBOARDING WIZARD ====================
    function openOnboardingWizard(manual = false) {
      if (!manual) {
        if (localStorage.getItem(STORE_ONBOARD) === '1') return;
        if (transactions.length > 0 || cloudCfg || new URLSearchParams(location.search).has('pair') || new URLSearchParams(location.search).has('join')) {
          localStorage.setItem(STORE_ONBOARD, '1');
          return;
        }
      }
      const bankAcc = accounts.find(a => a.group === 'bank') || accounts[0];
      const cashAcc = accounts.find(a => a.group === 'cash');
      document.getElementById('wizBankBal').value = bankAcc && bankAcc.initialBalance ? bankAcc.initialBalance : '';
      document.getElementById('wizCashBal').value = cashAcc && cashAcc.initialBalance ? cashAcc.initialBalance : '';
      document.getElementById('wizBudget').value = settings.monthlyBudget || 15000;
      document.getElementById('wizCycleDay').value = settings.cycleStartDay || 1;
      goWizardStep(1);
      document.getElementById('onboardingWizardModal').classList.add('open');
    }

    function goWizardStep(step) {
      [1, 2, 3].forEach(n => {
        const el = document.getElementById('wizStep' + n);
        const dot = document.getElementById('wizDot' + n);
        if (el) el.style.display = n === step ? 'block' : 'none';
        if (dot) dot.classList.toggle('active', n === step);
      });
    }

    function finishOnboardingWizard(applyValues = true, openMigrateAfter = false, openAuthAfter = false) {
      if (applyValues) {
        const bVal = parseFloat(document.getElementById('wizBankBal').value);
        const cVal = parseFloat(document.getElementById('wizCashBal').value);
        const budgVal = parseFloat(document.getElementById('wizBudget').value);
        const cycVal = parseInt(document.getElementById('wizCycleDay').value, 10);
        const bankAcc = accounts.find(a => a.group === 'bank') || accounts[0];
        const cashAcc = accounts.find(a => a.group === 'cash');
        if (bankAcc && !isNaN(bVal)) bankAcc.initialBalance = bVal;
        if (cashAcc && !isNaN(cVal)) cashAcc.initialBalance = cVal;
        if (!isNaN(budgVal) && budgVal > 0) settings.monthlyBudget = Math.round(budgVal);
        if (!isNaN(cycVal) && cycVal >= 1 && cycVal <= 28) settings.cycleStartDay = cycVal;
        saveAllData(true);
        renderAll();
      }
      localStorage.setItem(STORE_ONBOARD, '1');
      document.getElementById('onboardingWizardModal').classList.remove('open');
      if (openAuthAfter) {
        switchTab('tools');
        openMorePanel('cloud');
      } else if (openMigrateAfter) {
        switchTab('tools');
        openMorePanel('migrate');
      } else if (applyValues) {
        showToast('🎉 初始設定完成，歡迎開始記帳！');
      }
    }

    function renderTools() {
      const sel = document.getElementById('csvTargetAccount');
      sel.innerHTML = accounts.map(a => `<option value="${a.id}">${GROUP_META[a.group].emoji} ${escapeHtml(a.name)}</option>`).join('');
      renderMoreMenuStatuses(); renderShortcutBuilderPanel(); renderMerchantRulesPanel(); renderLedgerProfiles(); renderSavingGoals(); renderLoans(); renderMigrateBrandGrid(); renderDebts(); renderRecurringList(); renderCompare(); renderSplit(); renderCustomCatList(); renderReceipts();
      setCloudUI(cloudStatus, cloudErrorMsg);
    }
    function renderAll() {
      renderLedger(); renderAccounts(); renderEtfPortfolio(); renderReports(); renderCategoryBudgets(); renderTools();
      if (window.AppInsights) {
        const nwPane = document.getElementById('rep-networth');
        const anPane = document.getElementById('rep-annual');
        if (nwPane && nwPane.style.display !== 'none') AppInsights.renderNetWorthTrend();
        if (anPane && anPane.style.display !== 'none') AppInsights.renderAnnualWrapped();
      }
    }


    // ==================== v21.1 APPLE PAY / IPHONE SHORTCUTS DEEP-LINK ENGINE ====================
    function matchAccountStrictly_(rawQuery) {
      if (!accounts.length) return '';
      const q = String(rawQuery || '').trim();
      if (!q || q === '{卡片}') return '';
      const ql = q.toLowerCase();

      // 1. Exact ID or exact name
      let hit = accounts.find(a => a.id.toLowerCase() === ql || a.name.toLowerCase() === ql);
      if (hit) return hit.id;

      // 2. Smart Taiwan bank/card keywords (e.g. "台新 信用卡", "CTBC", "中信", "Richart", "現金")
      if (/台新|taishin|gogo|flygo|太陽|玫瑰/i.test(q)) {
        if (/信用|card|visa|master|jcb|gogo|flygo|太陽|玫瑰/i.test(q)) {
          hit = accounts.find(a => a.group === 'credit' && /台新/i.test(a.name)) || accounts.find(a => a.id === 'acc_card');
          if (hit) return hit.id;
        }
        if (/簽帳|debit|richart|活存|存款|金融/i.test(q)) {
          hit = accounts.find(a => a.group === 'bank' && /台新/i.test(a.name)) || accounts.find(a => a.id === 'acc_taishin');
          if (hit) return hit.id;
        }
      }
      if (/中信|中國信託|ctbc|line\s*pay|英雄聯盟|簽帳/i.test(q)) {
        hit = accounts.find(a => /中信|ctbc/i.test(a.name)) || accounts.find(a => a.id === 'acc_ctbc');
        if (hit) return hit.id;
      }
      if (/現金|cash|錢包/i.test(q)) {
        hit = accounts.find(a => a.group === 'cash');
        if (hit) return hit.id;
      }
      if (/信用|visa|master|jcb|amex|credit/i.test(q)) {
        hit = accounts.find(a => a.group === 'credit');
        if (hit) return hit.id;
      }

      // 3. Partial substring match in either direction
      hit = accounts.find(a => a.name.toLowerCase().includes(ql) || ql.includes(a.name.toLowerCase()));
      return hit ? hit.id : '';
    }

    function resolveAccountByQuery(cardQuery, fallbackAccQuery = '') {
      if (!accounts.length) return '';
      return matchAccountStrictly_(cardQuery)
        || matchAccountStrictly_(fallbackAccQuery)
        || (accounts.some(a => a.id === settings.lastAccountId) ? settings.lastAccountId : accounts[0].id);
    }

    function parseShortcutAmount(rawAmt) {
      if (rawAmt === null || rawAmt === undefined) return 0;
      const cleaned = String(rawAmt).replace(/[^0-9.\-]/g, '');
      const val = parseFloat(cleaned);
      return (isFinite(val) && val > 0) ? Math.round(val * 100) / 100 : 0;
    }

    function applyQuickUrlPayload(paramsObj, isTest = false) {
      const amount = parseShortcutAmount(paramsObj.amt ?? paramsObj.amount);
      const rawType = String(paramsObj.type || 'expense').toLowerCase();
      const type = (rawType === 'income' || rawType === 'transfer') ? rawType : 'expense';
      const title = String(paramsObj.title || paramsObj.merchant || paramsObj.name || '').trim();
      const cardRaw = String(paramsObj.card || paramsObj.account || '').trim();
      const fallbackAccRaw = String(paramsObj.acc || '').trim();
      const accRaw = (cardRaw && cardRaw !== '{卡片}') ? cardRaw : fallbackAccRaw;
      const accId = resolveAccountByQuery(cardRaw, fallbackAccRaw);
      const dateVal = /^\d{4}-\d{2}-\d{2}$/.test(String(paramsObj.date || '')) ? String(paramsObj.date) : todayStr();
      const isApplePay = String(paramsObj.applepay || '') === '1';
      const isAuto = String(paramsObj.auto || '') === '1';
      const note = String(paramsObj.note || (isApplePay ? (accRaw ? `Apple Pay · ${accRaw}` : 'Apple Pay 捷徑帶入') : 'iPhone 捷徑帶入')).trim();

      // Category matching: explicit URL param -> smart merchant memory -> fallback first category
      const allCats = getAllCats(type === 'income' ? 'income' : 'expense');
      let cat = '';
      let sub = '';
      const reqCat = String(paramsObj.cat || paramsObj.category || '').trim();
      const reqSub = String(paramsObj.sub || paramsObj.subcat || '').trim();
      if (reqCat && allCats.some(c => c.id === reqCat)) {
        cat = reqCat;
        sub = reqSub || (allCats.find(c => c.id === reqCat)?.subs?.[0] || '');
      } else if (title && type !== 'transfer' && typeof matchSmartCategory === 'function') {
        const hit = matchSmartCategory(title, type);
        if (hit && allCats.some(c => c.id === hit.category)) {
          cat = hit.category;
          sub = hit.subcat || '';
        }
      }
      if (!cat && allCats.length) {
        cat = allCats[0].id;
        sub = (allCats[0].subs && allCats[0].subs[0]) || '';
      }

      // Mode A: Instant background auto-save (auto=1 and valid amount, with duplicate guard!)
      const apDup = (!isTest && amount > 0 && type !== 'transfer' && window.AppInsights && AppInsights.findPossibleDuplicateTx)
        ? AppInsights.findPossibleDuplicateTx(type, amount, dateVal, accId)
        : null;
      if (isAuto && amount > 0 && type !== 'transfer' && !apDup) {
        const finalTitle = title || sub || cat || 'Apple Pay 消費';
        const tx = {
          id: 'tx_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
          type,
          amount,
          date: dateVal,
          status: 'confirmed',
          tags: isApplePay ? ['#ApplePay'] : [],
          title: finalTitle,
          category: cat,
          subcat: sub,
          accountId: accId,
          note: isTest ? `${note}（模擬測試）` : note,
          photo: '',
          source: isApplePay ? 'apple_pay_shortcut' : 'url_shortcut',
          updatedAt: Date.now()
        };
        transactions.unshift(tx);
        settings.lastAccountId = accId;
        if (title && typeof learnMerchantRule === 'function') {
          learnMerchantRule(title, type, cat, sub, accId);
        }
        saveAllData(true);
        syncTxUpsertToCloud(tx);
        switchTab('ledger');
        renderAll();
        const accName = getAccountById(accId)?.name || '';
        const qSuffix = (!navigator.onLine || (window.OfflineSyncQueue && OfflineSyncQueue.hasPending())) ? '（已排入離線補推）' : '';
        showToast(`🍎 已秒記：${finalTitle} ${fmtMoneyRaw(amount)}（${accName}）${qSuffix}`);
        return true;
      }

      // Mode B: Open Quick-Add MOZE modal pre-filled for 1-tap confirm
      switchTab('ledger');
      openQuickAdd('', type);
      if (amount > 0) kpExpr = String(amount);
      if (type !== 'transfer') {
        qaCategory = cat;
        qaSubcat = sub;
        qaUserPickedCat = true;
        if (isApplePay && !qaSelectedTags.includes('#ApplePay')) qaSelectedTags.push('#ApplePay');
      }
      document.getElementById('qaTitle').value = title;
      document.getElementById('qaDate').value = dateVal;
      document.getElementById('qaDateTrf').value = dateVal;
      document.getElementById('qaAccount').value = accId;
      document.getElementById('qaNote').value = isTest ? `${note}（模擬測試）` : note;
      if (note) document.getElementById('qaExtrasBox').style.display = 'block';
      setQaType(type, true);
      updateCalcDisplay();
      syncQaDateVisuals();
      updateQaMoreBadge();
      showToast(apDup ? `🍊 疑似重複記帳（同日已有 ${fmtMoneyRaw(amount)}）：已改開確認視窗，確認後再儲存！` : (isApplePay ? '🍎 已帶入 Apple Pay 交易，確認無誤點「儲存」即可！' : '⚡ 已帶入捷徑記帳資料'));
      return true;
    }

    function handleQuickUrlParams() {
      try {
        const sp = new URLSearchParams(window.location.search);
        const hasTrigger = sp.get('quick') === '1' || sp.get('applepay') === '1' || sp.has('amt') || sp.has('amount');
        if (!hasTrigger) return;
        const payload = {
          quick: sp.get('quick'),
          applepay: sp.get('applepay'),
          amt: sp.get('amt'),
          amount: sp.get('amount'),
          title: sp.get('title'),
          merchant: sp.get('merchant'),
          name: sp.get('name'),
          acc: sp.get('acc'),
          card: sp.get('card'),
          account: sp.get('account'),
          type: sp.get('type'),
          cat: sp.get('cat'),
          category: sp.get('category'),
          sub: sp.get('sub'),
          subcat: sp.get('subcat'),
          note: sp.get('note'),
          date: sp.get('date'),
          auto: sp.get('auto')
        };
        // Clean URL immediately so refreshing won't re-trigger
        try { window.history.replaceState({}, document.title, window.location.pathname + window.location.hash); } catch {}
        setTimeout(() => applyQuickUrlPayload(payload, false), 120);
      } catch {}
    }

    function getShortcutBaseUrl() {
      if (location.protocol.startsWith('http')) {
        return location.origin + location.pathname;
      }
      return 'https://kent030.github.io/smartexpense-web/';
    }

    function renderShortcutBuilderPanel() {
      const sel = document.getElementById('scDefaultAccount');
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = accounts.map(a => `<option value="${a.id}">${GROUP_META[a.group].emoji} ${escapeHtml(a.name)}</option>`).join('');
      if (prev && accounts.some(a => a.id === prev)) sel.value = prev;
      else if (accounts.some(a => a.group === 'credit')) sel.value = accounts.find(a => a.group === 'credit').id;
      updateShortcutBuilderUrl();
    }

    function updateShortcutBuilderUrl() {
      const box = document.getElementById('scGeneratedUrlBox');
      if (!box) return;
      const base = getShortcutBaseUrl();
      const accId = document.getElementById('scDefaultAccount')?.value || '';
      const autoMode = document.getElementById('scAutoMode')?.value === '1';
      let url = `${base}?applepay=1&amt={金額}&title={商家}&card={卡片}`;
      if (accId) url += `&acc=${encodeURIComponent(accId)}`;
      if (autoMode) url += '&auto=1';
      box.textContent = url;
    }

    async function copyShortcutUrl() {
      const txt = document.getElementById('scGeneratedUrlBox')?.textContent || '';
      if (!txt) return;
      try {
        await navigator.clipboard.writeText(txt);
        showToast('✅ 已複製 iPhone 捷徑 URL 範本！');
      } catch {
        prompt('請複製以下捷徑 URL 範本：', txt);
      }
    }

    function testShortcutDemo(autoMode = false) {
      const accId = document.getElementById('scDefaultAccount')?.value || (accounts[0]?.id || '');
      const accName = getAccountById(accId)?.name || '信用卡';
      if (autoMode) {
        applyQuickUrlPayload({
          applepay: '1',
          amt: '85',
          title: '7-ELEVEN',
          acc: accId,
          card: accName,
          auto: '1'
        }, true);
      } else {
        applyQuickUrlPayload({
          applepay: '1',
          amt: '155',
          title: '星巴克',
          acc: accId,
          card: accName,
          auto: '0'
        }, true);
      }
    }

    // ==================== v2.6.6 SAFETY SHIELD UI, ORPHAN ACCOUNT REPAIR & TIME-MACHINE ====================
    function findOrphanAccountIds_() {
      const existing = new Set((accounts || []).map(a => a.id));
      const found = new Set();
      (transactions || []).forEach(t => {
        if (t?.accountId && !existing.has(t.accountId)) found.add(t.accountId);
        if (t?.fromAccountId && !existing.has(t.fromAccountId)) found.add(t.fromAccountId);
        if (t?.toAccountId && !existing.has(t.toAccountId)) found.add(t.toAccountId);
      });
      (debts || []).forEach(d => {
        if (d?.accountId && !existing.has(d.accountId)) found.add(d.accountId);
      });
      return [...found];
    }

    function repairOrphanAccountsFromTx(manual = true) {
      const missingIds = findOrphanAccountIds_();
      if (!missingIds.length) {
        if (manual) showToast('✅ 檢查完成：所有歷史消費明細皆已正確對應到帳戶！');
        return 0;
      }
      if (manual && !confirm(`偵測到 ${missingIds.length} 個歷史消費用到的帳戶遺失（${missingIds.join('、')}）。\n\n要立即一鍵自動補回這些帳戶，讓歷史明細與餘額重新接軌嗎？`)) {
        return 0;
      }
      createSafetySnapshot('自動補回遺失帳戶前備份', true, false);
      const knownTemplates = {
        acc_ctbc:    { id: 'acc_ctbc',    name: '中信簽帳卡（主力）', group: 'bank',    initialBalance: 0, creditLimit: 0, color: '#0D9488' },
        acc_taishin: { id: 'acc_taishin', name: '台新簽帳卡（繳卡費中轉）', group: 'bank', initialBalance: 0, creditLimit: 0, color: '#F59E0B' },
        acc_card:    { id: 'acc_card',    name: '台新信用卡', group: 'credit', initialBalance: 0, creditLimit: 50000, billingDay: 15, dueDay: 2, color: '#E11D48' },
        acc_cash:    { id: 'acc_cash',    name: '現金錢包', group: 'cash', initialBalance: 0, creditLimit: 0, color: '#10B981' },
        acc_bank1:   { id: 'acc_bank1',   name: '主力銀行帳戶', group: 'bank', initialBalance: 0, creditLimit: 0, color: '#0D9488' },
        acc_credit:  { id: 'acc_credit',  name: '主力信用卡', group: 'credit', initialBalance: 0, creditLimit: 50000, billingDay: 15, dueDay: 2, color: '#E11D48' },
        acc_ewallet: { id: 'acc_ewallet', name: '行動支付 / 票證', group: 'ewallet', initialBalance: 0, creditLimit: 0, color: '#2563EB' }
      };
      if (isUniversalDefaultAccountsOnly_(accounts) && missingIds.some(id => ['acc_ctbc', 'acc_taishin', 'acc_card'].includes(id))) {
        accounts = [];
      }
      missingIds.forEach((id, idx) => {
        if (knownTemplates[id]) {
          accounts.push({ ...knownTemplates[id] });
        } else {
          accounts.push({
            id,
            name: `已復原帳戶 #${idx + 1}`,
            group: /card|credit/i.test(id) ? 'credit' : (/cash/i.test(id) ? 'cash' : 'bank'),
            initialBalance: 0,
            creditLimit: /card|credit/i.test(id) ? 50000 : 0,
            color: '#6366F1'
          });
        }
      });
      markIntentionalMetaEdit_(8000);
      saveAllData(true);
      renderAll();
      refreshSafetyShieldPanel(false);
      showToast(`🔧 已自動補回 ${missingIds.length} 個遺失帳戶！請到「錢包」確認餘額即可`);
      return missingIds.length;
    }

    function createManualSafetySnapshot() {
      const snap = createSafetySnapshot('手動建立還原點', true, true);
      if (snap) refreshSafetyShieldPanel(false);
    }

    function fmtSnapTime_(ts) {
      if (!ts) return '未知時間';
      const d = new Date(ts);
      const pad = n => String(n).padStart(2, '0');
      return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    async function refreshSafetyShieldPanel(fetchCloud = false) {
      const listEl = document.getElementById('safetySnapshotsList');
      const alertEl = document.getElementById('orphanAccAlertBox');
      if (alertEl) {
        const orphans = findOrphanAccountIds_();
        if (orphans.length > 0) {
          alertEl.style.display = 'block';
          alertEl.innerHTML = `<div class="orphan-alert-box"><div><strong>⚠️ 偵測到 ${orphans.length} 個歷史消費帳戶遺失</strong><div style="font-size:11px;margin-top:2px;">明細中找不到對應帳戶（${escapeHtml(orphans.slice(0, 4).join('、'))}），點右側即可一鍵自動接回。</div></div><button type="button" class="mini-btn ok" style="flex-shrink:0;padding:6px 10px;" onclick="repairOrphanAccountsFromTx(true)">🔧 一鍵補回</button></div>`;
        } else {
          alertEl.style.display = 'none';
          alertEl.innerHTML = '';
        }
      }
      if (!listEl) return;

      if (fetchCloud || !__cachedCloudSafetySnap) {
        const bakRef = getCloudBackupDocRef_();
        if (bakRef && navigator.onLine) {
          try {
            const snap = await bakRef.get();
            __cachedCloudSafetySnap = snap.exists ? snap.data() : null;
          } catch {}
        }
      }

      const rows = [];
      if (__cachedCloudSafetySnap && Array.isArray(__cachedCloudSafetySnap.accounts)) {
        const cs = __cachedCloudSafetySnap;
        rows.push({
          id: '__CLOUD_MIRROR__',
          badge: '☁️ 雲端安全鏡像',
          badgeCls: 'green',
          ts: cs.backedUpAt || cs.ts || 0,
          reason: cs.reason || '雲端自動保留',
          accCnt: cs.accounts.length,
          etfCnt: Array.isArray(cs.etfHoldings) ? cs.etfHoldings.length : 0,
          goalCnt: Array.isArray(cs.savingGoals) ? cs.savingGoals.length : 0,
          txCnt: Number(cs.txCount || 0)
        });
      }
      const locals = readLocalSafetySnapshots_();
      locals.forEach(ls => {
        rows.push({
          id: ls.id,
          badge: '📱 本機時光機',
          badgeCls: 'blue',
          ts: ls.ts || 0,
          reason: ls.reason || '自動備份',
          accCnt: Array.isArray(ls.accounts) ? ls.accounts.length : 0,
          etfCnt: Array.isArray(ls.etfHoldings) ? ls.etfHoldings.length : 0,
          goalCnt: Array.isArray(ls.savingGoals) ? ls.savingGoals.length : 0,
          txCnt: Number(ls.txCount || 0)
        });
      });

      if (!rows.length) {
        listEl.innerHTML = '<div class="empty-state" style="padding:12px;">尚無時光機快照，點上方「📸 立即建立還原點」即可立刻存下第一份安全快照！</div>';
        return;
      }

      listEl.innerHTML = rows.map(r => `
        <div class="safety-snap-row">
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="badge ${r.badgeCls}" style="font-size:10px;padding:2px 7px;">${r.badge}</span>
              <strong style="font-size:12px;color:var(--text);">${fmtSnapTime_(r.ts)}</strong>
            </div>
            <div style="font-size:11px;color:var(--text-sec);margin-top:3px;">
              ${escapeHtml(r.reason)} · 帳戶 ${r.accCnt} / ETF ${r.etfCnt} / 目標 ${r.goalCnt}${r.txCnt ? ` / 當時明細 ${r.txCnt} 筆` : ''}
            </div>
          </div>
          <button type="button" class="mini-btn edit" style="flex-shrink:0;padding:5px 9px;" onclick="restoreSafetySnapshot('${escapeHtml(r.id)}')">⏪ 還原</button>
        </div>`).join('');
    }

    async function restoreSafetySnapshot(snapId) {
      let target = null;
      if (snapId === '__CLOUD_MIRROR__') {
        if (!__cachedCloudSafetySnap) {
          const bakRef = getCloudBackupDocRef_();
          if (bakRef) {
            try {
              const s = await bakRef.get();
              if (s.exists) __cachedCloudSafetySnap = s.data();
            } catch {}
          }
        }
        target = __cachedCloudSafetySnap;
      } else {
        target = readLocalSafetySnapshots_().find(x => x.id === snapId);
      }
      if (!target || !Array.isArray(target.accounts) || !target.accounts.length) {
        showToast('找不到可還原的快照內容');
        return;
      }
      const label = snapId === '__CLOUD_MIRROR__' ? '雲端安全鏡像' : `本機快照（${fmtSnapTime_(target.ts)}）`;
      const keepNewerTx = transactions.length > 0;
      const msg = `確定從【${label}】還原嗎？\n\n• 將恢復：帳戶 ${target.accounts.length} 個、ETF ${(target.etfHoldings || []).length} 檔、存錢目標 ${(target.savingGoals || []).length} 個與各項設定\n• ${keepNewerTx ? `目前的 ${transactions.length} 筆消費明細會完整保留不會被刪除` : '若快照內含明細將一併恢復'}`;
      if (!confirm(msg)) return;

      createSafetySnapshot('還原快照前自動備份', false, false);
      accounts = JSON.parse(JSON.stringify(target.accounts));
      if (Array.isArray(target.etfHoldings)) etfHoldings = JSON.parse(JSON.stringify(target.etfHoldings));
      if (target.etfPrices && typeof target.etfPrices === 'object') etfPrices = { ...etfPrices, ...target.etfPrices };
      if (target.bankReportedBal && typeof target.bankReportedBal === 'object') bankReportedBal = { ...target.bankReportedBal };
      if (Array.isArray(target.recurringRules)) recurringRules = JSON.parse(JSON.stringify(target.recurringRules));
      if (target.categoryBudgets && typeof target.categoryBudgets === 'object') categoryBudgets = { ...target.categoryBudgets };
      if (target.customCats && typeof target.customCats === 'object') customCats = { expense: target.customCats.expense || [], income: target.customCats.income || [] };
      if (Array.isArray(target.debts)) debts = JSON.parse(JSON.stringify(target.debts));
      if (Array.isArray(target.savingGoals)) savingGoals = JSON.parse(JSON.stringify(target.savingGoals));
      if (Array.isArray(target.loans)) loans = JSON.parse(JSON.stringify(target.loans));
      if (target.merchantRules && typeof target.merchantRules === 'object') merchantRules = { ...target.merchantRules, ...target.merchantRules };
      if (Array.isArray(target.quickTemplates) && target.quickTemplates.length) quickTemplates = JSON.parse(JSON.stringify(target.quickTemplates));
      if (Array.isArray(target.netWorthSnapshots)) netWorthSnapshots = JSON.parse(JSON.stringify(target.netWorthSnapshots));
      if (target.settings && typeof target.settings === 'object') {
        settings = { ...settings, ...target.settings };
        applyTheme(settings.theme); applyPrivacyUI();
        if (typeof applySimpleModeUI === 'function') applySimpleModeUI();
        if (typeof applyCnyModeUI === 'function') applyCnyModeUI();
      }
      if (!transactions.length && Array.isArray(target.transactions) && target.transactions.length) {
        transactions = JSON.parse(JSON.stringify(target.transactions));
      }

      markIntentionalMetaEdit_(10000);
      saveLocalOnly();
      if (fbDb && cloudCfg) await pushAllLocalToCloud(true, true);
      renderAll();
      refreshSafetyShieldPanel(false);
      showToast(`⏪ 已從「${label}」成功還原並同步至雲端！`);
    }

    // ==================== APP OTA ONE-CLICK UPDATE (ZERO DATA LOSS) ====================
    const APP_VERSION = 'v2.7.0';
    let remoteVersionInfo = null;
    let lastOtaCheckAt = 0;

    function updateOtaUI(statusHtml, hasNew = false) {
      const badge = document.getElementById('appVersionBadge');
      const box = document.getElementById('otaStatusBox');
      const topBtn = document.getElementById('otaTopBtn');
      const banner = document.getElementById('updateBanner');
      if (badge) badge.textContent = APP_VERSION;
      if (box && statusHtml) box.innerHTML = statusHtml;
      if (topBtn) topBtn.classList.toggle('has-update', hasNew);
      renderMoreMenuStatuses();
      if (banner) {
        if (hasNew && remoteVersionInfo) {
          document.getElementById('updateBannerTitle').textContent = `🚀 發現新版本 ${remoteVersionInfo.version}（目前 ${APP_VERSION}）`;
          document.getElementById('updateBannerSub').textContent = remoteVersionInfo.notes || '點擊一鍵更新，所有記帳與雲端設定 100% 保留';
          banner.classList.add('show');
        } else {
          banner.classList.remove('show');
        }
      }
    }

    async function checkForAppUpdate(manual = false) {
      lastOtaCheckAt = Date.now();
      if (!location.protocol.startsWith('http')) {
        if (manual) showToast('本機單檔預覽模式無法自動拉取 GitHub 更新');
        return null;
      }
      if (!navigator.onLine) {
        if (manual) showToast('目前為離線狀態，請連線後再檢查更新');
        return null;
      }
      try {
        const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) {
          if (manual) {
            updateOtaUI(`目前版本：<strong>${APP_VERSION}</strong> · 找不到遠端 version.json<br><span style="color:var(--text-sec)">可直接點右側「⚡ 強制刷新介面」套用 GitHub 上最新的 index.html（資料 100% 保留）。</span>`, false);
          }
          return null;
        }
        const info = await res.json();
        remoteVersionInfo = info;
        const isNewer = !!(info && info.version && info.version !== APP_VERSION);
        if (isNewer) {
          updateOtaUI(`目前版本：<strong>${APP_VERSION}</strong> ➔ <strong style="color:var(--income)">發現新版 ${escapeHtml(info.version)}</strong><br>${escapeHtml(info.notes || '已有新版功能上線')}<br><span style="color:var(--text-sec)">點下方按鈕立即套用，所有帳目與 Firebase 設定 100% 保留。</span>`, true);
        } else {
          updateOtaUI(`目前版本：<strong>${APP_VERSION}</strong> · <span style="color:var(--income)">✅ 已是最新版本</span>（檢查於 ${nowTimeStr()}）<br><span style="color:var(--text-sec)">若剛上傳新版到 GitHub Pages（通常需等 1 分鐘部署），可稍後再按或點右側強制刷新。</span>`, false);
        }
        return { isNewer, info };
      } catch (err) {
        if (manual) showToast('檢查更新失敗，請稍後再試');
        return null;
      }
    }

    async function checkAndApplyAppUpdate(manual = true) {
      const btn = document.getElementById('otaCheckBtn');
      if (btn) btn.textContent = '⏳ 檢查中...';
      const result = await checkForAppUpdate(manual);
      if (btn) btn.textContent = '🚀 檢查並一鍵更新';
      if (result && result.isNewer) {
        await applySafeAppUpdate();
      } else if (manual) {
        if (confirm(`目前版本 ${APP_VERSION} 與伺服器相同。
（若剛推上 GitHub，Pages 部署約需 1 分鐘）

仍要立即「強制刷新最新介面」嗎？（所有資料 100% 保留）`)) {
          await applySafeAppUpdate();
        }
      }
    }

    async function onTopUpdateClick() {
      if (remoteVersionInfo && remoteVersionInfo.version && remoteVersionInfo.version !== APP_VERSION) {
        if (confirm(`發現新版本 ${remoteVersionInfo.version}！
${remoteVersionInfo.notes || ''}

確定立即一鍵更新？（所有記帳、帳戶、ETF 與雲端設定 100% 保留）`)) {
          await applySafeAppUpdate();
        }
      } else {
        showToast('🔍 正在檢查 GitHub 最新版本...');
        const result = await checkForAppUpdate(true);
        if (result && result.isNewer) {
          if (confirm(`🚀 發現新版本 ${result.info.version}！
${result.info.notes || ''}

確定立即一鍵更新？（資料全部保留）`)) {
            await applySafeAppUpdate();
          }
        } else {
          if (confirm(`目前（${APP_VERSION}）已是最新版本。

要手動強制重新載入最新網頁程式嗎？（不會清除任何記帳資料）`)) {
            await applySafeAppUpdate();
          }
        }
      }
    }

    async function applySafeAppUpdate() {
      if (!navigator.onLine) {
        showToast('⚠️ 目前無網路連線，已取消更新以維持離線可用');
        return;
      }
      showToast('🔄 正在安全備份並更新至最新版（資料不會遺失）...');
      // 1. Save automatic safety snapshot + flush only when app booted cleanly & not demo mode
      if (window.__JUTUN_BOOT_OK && !isDemoModeActive_()) {
        createSafetySnapshot('版本更新前自動備份', false, false);
        saveLocalOnly();
        if (fbDb && cloudCfg) {
          try {
            await Promise.race([syncMetaToCloud(), new Promise(r => setTimeout(r, 1200))]);
          } catch {}
        }
      }
      // 2. Clear ONLY static file Cache Storage & Service Worker (NEVER touches localStorage!)
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map(r => r.unregister()));
        }
      } catch {}
      // 3. Reload fresh index.html with cache-busting query param
      try { sessionStorage.setItem('smartexpense_just_updated', '1'); } catch {}
      const cleanPath = location.origin + location.pathname;
      location.replace(`${cleanPath}?_ota=${Date.now()}`);
    }

    function handlePostOtaCleanup() {
      try {
        const params = new URLSearchParams(location.search);
        if (params.has('_ota')) {
          history.replaceState({}, '', location.pathname);
        }
        if (sessionStorage.getItem('smartexpense_just_updated') === '1') {
          sessionStorage.removeItem('smartexpense_just_updated');
          setTimeout(() => showToast(`✅ App 已更新完成（${APP_VERSION}），全部資料皆已保留！`), 450);
        }
      } catch {}
    }

    // ==================== INIT ====================
    loadAll();
    window.__JUTUN_BOOT_OK = true;
    if (!Object.keys(merchantRules).length && transactions.length) learnMerchantsFromHistory(false);
    if (localStorage.getItem(STORE_PIN)) openPinOverlay('unlock');
    try { applyHeroExtraDrawerState(localStorage.getItem('smartexpense_v202_hero_open') === '1'); } catch {}
    renderAll();
    setTimeout(() => maybeRunPeriodicSafetyBackup_('啟動自動安全備份'), 2500);
    fetchExchangeRates(false);
    handlePostOtaCleanup();
    handleIncomingShareLink();
    handleQuickUrlParams();
    if (window.CapybaraUI) { CapybaraUI.initInAppBrowserGuide(); CapybaraUI.syncDemoBannerUI(); }
      if (window.CardRewards && CardRewards.loadCloudCardDirectory) CardRewards.loadCloudCardDirectory();
      setTimeout(() => openOnboardingWizard(false), 450);
    window.addEventListener('load', () => {
      const effCfg = getEffectiveFirebaseConfig();
      if (effCfg) ensureFirebaseApp(effCfg);
      if (window.DevAnalytics) DevAnalytics.ping(false);
      if (cloudCfg && cloudCfg.mode !== 'account') initCloudConnection(false);
      else if (!cloudCfg) setCloudUI('local');
      else renderAuthPanelUI();
      runDueRecurring(false);
      // Do NOT auto-overwrite cloud GAS ETF quotes with stale TWSE batch on startup
      if (!cloudCfg && etfHoldings.length) refreshAllEtfPrices(false);
      checkForAppUpdate(false);
    });
    document.addEventListener('focusout', () => {
      const snap = () => {
        try { window.scrollTo(0, 0); } catch {}
        if (window.__syncAppViewportHeight) window.__syncAppViewportHeight();
      };
      setTimeout(snap, 60);
      setTimeout(snap, 260);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (typeof stopInvoiceScanner === 'function') stopInvoiceScanner();
      } else if (document.visibilityState === 'visible') {
        try { window.scrollTo(0, 0); } catch {}
        if (window.__syncAppViewportHeight) window.__syncAppViewportHeight();
        if (Date.now() - lastOtaCheckAt > 180000) checkForAppUpdate(false);
        if (navigator.onLine && window.OfflineSyncQueue && OfflineSyncQueue.hasPending()) {
          flushOfflineSyncQueue(false);
        }
      }
    });
    window.addEventListener('online', () => {
      if (cloudCfg && !fbDb) {
        const effCfg = getEffectiveFirebaseConfig();
        if (effCfg && typeof firebase !== 'undefined') ensureFirebaseApp(effCfg);
      }
      if (window.OfflineSyncQueue && OfflineSyncQueue.hasPending()) {
        setTimeout(() => flushOfflineSyncQueue(false), 500);
      } else if (cloudCfg && cloudStatus === 'error') {
        initCloudConnection(false);
      }
    });
    window.addEventListener('offline', () => {
      if (cloudCfg) {
        setCloudUI((window.OfflineSyncQueue && OfflineSyncQueue.hasPending()) ? 'queued' : 'error', '目前無網路連線');
      }
    });
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').then(reg => {
          reg.update();
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (nw) {
              nw.addEventListener('statechange', () => {
                if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                  checkForAppUpdate(false);
                }
              });
            }
          });
        }).catch(() => {});
      });
    }
  