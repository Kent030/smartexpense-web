// ==================== SmartExpense Pro v21.0 · IndexedDB Receipt Photo Engine ====================
// Offloads compressed receipt photos out of 5MB localStorage into IndexedDB (unlimited quota),
// keeping synchronous memory cache for zero-flicker rendering and seamless Firestore / JSON sync.
(function (global) {
  const DB_NAME = 'SmartExpenseReceiptDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'receipts';
  const IDB_PREFIX = 'idb:';

  const _cache = new Map();
  let _dbPromise = null;

  function openDb() {
    if (_dbPromise) return _dbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    _dbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = ev => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = ev => resolve(ev.target.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return _dbPromise;
  }

  function isIdbRef(val) {
    return typeof val === 'string' && val.startsWith(IDB_PREFIX);
  }

  function isDataUrl(val) {
    return typeof val === 'string' && val.startsWith('data:image');
  }

  async function put(txId, dataUrl) {
    if (!txId || !isDataUrl(dataUrl)) return false;
    _cache.set(txId, dataUrl);
    const db = await openDb();
    if (!db) return false;
    return new Promise(resolve => {
      try {
        const txn = db.transaction(STORE_NAME, 'readwrite');
        txn.objectStore(STORE_NAME).put({ id: txId, dataUrl, updatedAt: Date.now() });
        txn.oncomplete = () => resolve(true);
        txn.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async function get(txId) {
    if (!txId) return '';
    if (_cache.has(txId)) return _cache.get(txId);
    const db = await openDb();
    if (!db) return '';
    return new Promise(resolve => {
      try {
        const txn = db.transaction(STORE_NAME, 'readonly');
        const req = txn.objectStore(STORE_NAME).get(txId);
        req.onsuccess = () => {
          const rec = req.result;
          if (rec && rec.dataUrl) {
            _cache.set(txId, rec.dataUrl);
            resolve(rec.dataUrl);
          } else {
            resolve('');
          }
        };
        req.onerror = () => resolve('');
      } catch {
        resolve('');
      }
    });
  }

  function getSync(tx) {
    if (!tx || !tx.photo) return '';
    if (isDataUrl(tx.photo)) {
      if (tx.id && !_cache.has(tx.id)) _cache.set(tx.id, tx.photo);
      return tx.photo;
    }
    if (isIdbRef(tx.photo)) {
      const key = tx.photo.slice(IDB_PREFIX.length);
      return _cache.get(key) || '';
    }
    return tx.photo;
  }

  async function remove(txId) {
    if (!txId) return false;
    _cache.delete(txId);
    const db = await openDb();
    if (!db) return false;
    return new Promise(resolve => {
      try {
        const txn = db.transaction(STORE_NAME, 'readwrite');
        txn.objectStore(STORE_NAME).delete(txId);
        txn.oncomplete = () => resolve(true);
        txn.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async function clear() {
    _cache.clear();
    const db = await openDb();
    if (!db) return false;
    return new Promise(resolve => {
      try {
        const txn = db.transaction(STORE_NAME, 'readwrite');
        txn.objectStore(STORE_NAME).clear();
        txn.oncomplete = () => resolve(true);
        txn.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async function hydrateAll() {
    const db = await openDb();
    if (!db) return 0;
    return new Promise(resolve => {
      try {
        const txn = db.transaction(STORE_NAME, 'readonly');
        const req = txn.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          const rows = req.result || [];
          rows.forEach(r => {
            if (r && r.id && r.dataUrl) _cache.set(r.id, r.dataUrl);
          });
          resolve(rows.length);
        };
        req.onerror = () => resolve(0);
      } catch {
        resolve(0);
      }
    });
  }

  function stripForLocalStorage(txList) {
    if (!Array.isArray(txList)) return [];
    return txList.map(tx => {
      if (tx && tx.id && isDataUrl(tx.photo)) {
        put(tx.id, tx.photo);
        return { ...tx, photo: IDB_PREFIX + tx.id };
      }
      return tx;
    });
  }

  function migrateLegacyInlinePhotos(txList) {
    if (!Array.isArray(txList)) return 0;
    let moved = 0;
    txList.forEach(tx => {
      if (tx && tx.id && isDataUrl(tx.photo)) {
        put(tx.id, tx.photo);
        tx.photo = IDB_PREFIX + tx.id;
        moved++;
      }
    });
    return moved;
  }

  async function resolveTxForTransfer(tx) {
    if (!tx || !tx.photo) return tx;
    if (isIdbRef(tx.photo)) {
      const key = tx.photo.slice(IDB_PREFIX.length);
      const dataUrl = await get(key);
      return { ...tx, photo: dataUrl || '' };
    }
    return tx;
  }

  function getStats() {
    let bytes = 0;
    _cache.forEach(val => { bytes += (val ? val.length : 0); });
    return {
      count: _cache.size,
      approxKB: Math.round(bytes / 1024)
    };
  }

  global.ReceiptDB = {
    put,
    get,
    getSync,
    delete: remove,
    clear,
    hydrateAll,
    stripForLocalStorage,
    migrateLegacyInlinePhotos,
    resolveTxForTransfer,
    getStats,
    isIdbRef
  };
})(window);
