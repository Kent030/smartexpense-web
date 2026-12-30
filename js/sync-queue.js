// ==================== SmartExpense Pro v21.1 · Offline Write Sync Queue ====================
// Persists offline Firestore writes (tx upserts, tx deletes, ledger meta) in localStorage
// with smart coalescing, IndexedDB photo safety, and snapshot-merge protection.
(function (global) {
  const QUEUE_KEY = 'smartexpense_v21_sync_queue';

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(QUEUE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          meta: !!raw.meta,
          upserts: (raw.upserts && typeof raw.upserts === 'object') ? raw.upserts : {},
          deletes: (raw.deletes && typeof raw.deletes === 'object') ? raw.deletes : {}
        };
      }
    } catch {}
    return { meta: false, upserts: {}, deletes: {} };
  }

  let _state = loadState();

  function persist() {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(_state));
    } catch {}
  }

  function sanitizeTx(tx) {
    if (!tx || !tx.id) return null;
    // Ensure inline base64 photo is offloaded to ReceiptDB so queue stays tiny in localStorage
    if (global.ReceiptDB && global.ReceiptDB.stripForLocalStorage) {
      const stripped = global.ReceiptDB.stripForLocalStorage([tx]);
      return stripped[0];
    }
    return { ...tx };
  }

  function enqueueMeta() {
    _state.meta = true;
    persist();
  }

  function enqueueUpsertTx(tx) {
    const clean = sanitizeTx(tx);
    if (!clean || !clean.id) return;
    delete _state.deletes[clean.id];
    _state.upserts[clean.id] = { ...clean, updatedAt: clean.updatedAt || Date.now() };
    persist();
  }

  function enqueueDeleteTx(txId) {
    if (!txId) return;
    delete _state.upserts[txId];
    _state.deletes[txId] = Date.now();
    persist();
  }

  function markMetaDone() {
    _state.meta = false;
    persist();
  }

  function markUpsertDone(txId) {
    if (txId && _state.upserts[txId]) {
      delete _state.upserts[txId];
      persist();
    }
  }

  function markDeleteDone(txId) {
    if (txId && _state.deletes[txId]) {
      delete _state.deletes[txId];
      persist();
    }
  }

  function getCount() {
    return (_state.meta ? 1 : 0) + Object.keys(_state.upserts).length + Object.keys(_state.deletes).length;
  }

  function hasPending() {
    return getCount() > 0;
  }

  function getSnapshot() {
    return {
      meta: _state.meta,
      upserts: Object.values(_state.upserts),
      deletes: Object.keys(_state.deletes)
    };
  }

  // Protect local offline mutations from being clobbered by stale Firestore onSnapshot events
  function mergeWithRemoteTransactions(remoteList) {
    if (!hasPending()) return remoteList;
    const delSet = new Set(Object.keys(_state.deletes));
    const upsertMap = _state.upserts;
    const byId = new Map();

    (remoteList || []).forEach(tx => {
      if (tx && tx.id && !delSet.has(tx.id)) {
        byId.set(tx.id, tx);
      }
    });

    Object.entries(upsertMap).forEach(([id, localTx]) => {
      const rem = byId.get(id);
      if (!rem || Number(localTx.updatedAt || 0) >= Number(rem.updatedAt || 0)) {
        byId.set(id, localTx);
      }
    });

    const merged = Array.from(byId.values());
    merged.sort((a, b) => {
      const cmp = (b.date || '').localeCompare(a.date || '');
      return cmp !== 0 ? cmp : (Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
    });
    return merged;
  }

  function clear() {
    _state = { meta: false, upserts: {}, deletes: {} };
    persist();
  }

  global.OfflineSyncQueue = {
    enqueueMeta,
    enqueueUpsertTx,
    enqueueDeleteTx,
    markMetaDone,
    markUpsertDone,
    markDeleteDone,
    getCount,
    hasPending,
    getSnapshot,
    mergeWithRemoteTransactions,
    clear
  };
})(window);
