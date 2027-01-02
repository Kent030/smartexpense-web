// SmartExpense Pro v21.0 — Statement Parser, E-Invoice QR, Debts, Migration & Backup
    // ==================== CSV DIFF, INVOICE, COMPARE, SPLIT, RECEIPTS, BACKUP ====================
    function parseCsvLine(line) {
      const out = []; let cur = '', inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') inQ = !inQ;
        else if (ch === ',' && !inQ) { out.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
      out.push(cur.trim()); return out;
    }
    function normalizeDateString(raw) {
      const s = String(raw || '').trim().replace(/\//g, '-');
      const m = s.match(/(\d{3,4})-(\d{1,2})-(\d{1,2})/);
      if (m) {
        let y = parseInt(m[1], 10); if (y < 200) y += 1911;
        return `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
      }
      const d8 = s.match(/^(\d{4})(\d{2})(\d{2})$/);
      if (d8) return `${d8[1]}-${d8[2]}-${d8[3]}`;
      const d7 = s.match(/^(\d{3})(\d{2})(\d{2})$/);
      if (d7) return `${parseInt(d7[1], 10) + 1911}-${d7[2]}-${d7[3]}`;
      return todayStr();
    }
    function isDateWithinDays(d1, d2, maxD = 1) {
      const a = parseLocalDate(d1), b = parseLocalDate(d2);
      return a && b && Math.abs(Math.round((a - b) / 86400000)) <= maxD;
    }
    function togglePdfPwdVis() {
      const inp = document.getElementById('pdfPwdInput');
      const btn = document.getElementById('pdfPwdVisBtn');
      if (inp.type === 'password') { inp.type = 'text'; btn.textContent = '隱藏'; }
      else { inp.type = 'password'; btn.textContent = '顯示'; }
    }

    let lastParsedStatementBalance = null;

    async function handleBankStatementFile() {
      const fileInput = document.getElementById('csvFileInput');
      const file = fileInput.files && fileInput.files[0];
      if (!file) { showToast('請先選擇 .pdf、.csv 或 .xls 帳單檔案'); return; }
      const accId = document.getElementById('csvTargetAccount').value || accounts[0].id;
      const box = document.getElementById('csvPreviewArea');
      box.innerHTML = '<div class="sync-status-card">⏳ 正在本機載入中文字型表並解密解析帳單...</div>';
      lastParsedStatementBalance = null;

      try {
        const buf = await file.arrayBuffer();
        const fname = file.name.toLowerCase();
        const isPdf = fname.endsWith('.pdf') || file.type === 'application/pdf';
        if (isPdf) {
          const pwd = document.getElementById('pdfPwdInput').value.trim();
          const result = await parseBankPdfBuffer(buf, pwd);
          lastParsedStatementBalance = result.latestBalance ?? null;
          renderStatementDiffResults(result.rows, accId, 'PDF 加密帳單', result.rawPreview, result.diagnostic);
        } else {
          const result = parseBankCsvOrHtmlBuffer(buf);
          lastParsedStatementBalance = result.latestBalance ?? null;
          renderStatementDiffResults(result.rows, accId, '網銀明細檔', result.rawPreview, '');
        }
      } catch (err) {
        if (err && (err.name === 'PasswordException' || /password/i.test(String(err.message)))) {
          box.innerHTML = `<div class="sync-status-card" style="color:var(--amber)">🔐 此 PDF 已加密（或密碼錯誤）。請在上方「PDF 密碼」輸入正確密碼（通常為身分證字號首字大寫），再點擊「🔍 開始解析並抓漏比對」。</div>`;
          document.getElementById('pdfPwdInput').focus();
          showToast('請輸入 PDF 密碼後重試');
        } else {
          box.innerHTML = `<div class="sync-status-card" style="color:var(--expense)">⚠️ 解析失敗：${escapeHtml(err.message || err)}</div>`;
        }
      }
    }

    function handlePastedStatementText() {
      const raw = (document.getElementById('pasteStatementInput').value || '').trim();
      if (!raw) { showToast('請先貼上明細文字'); return; }
      const accId = document.getElementById('csvTargetAccount').value || accounts[0].id;
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const parsed = parseLooseStatementLines(lines);
      lastParsedStatementBalance = parsed.latestBalance ?? null;
      renderStatementDiffResults(parsed.rows, accId, '貼上文字', lines.slice(0, 15).join('\n'), '');
    }

    function decodeBankCsvText(buf) {
      let txt = new TextDecoder('utf-8', { fatal: false }).decode(buf);
      const hasReplacement = txt.includes('\uFFFD');
      const hasZh = /[\u4e00-\u9fff]/.test(txt);
      if (hasReplacement || !hasZh) {
        try {
          const big5Txt = new TextDecoder('big5').decode(buf);
          if (/[\u4e00-\u9fff]/.test(big5Txt)) return big5Txt;
        } catch {}
      }
      return txt.replace(/^\uFEFF/, '');
    }

    // ==================== v12 BALANCE-SAFE STATEMENT PARSER ENGINE ====================
    function normalizeHeaderCell(h) {
      return String(h || '').replace(/\s+/g, '').trim();
    }

    function parseMoneyValue(raw) {
      const s = String(raw || '').replace(/[,$元\sNTWD＋]/gi, '').replace(/[－−]/g, '-');
      if (!s || !/\d/.test(s)) return 0;
      const v = parseFloat(s);
      return isFinite(v) ? v : 0;
    }

    /**
     * Mathematical Running-Balance Verifier:
     * Given rows with candidate (amount, balance, type) and optional alternative numbers,
     * verify across adjacent rows whether B_new - B_old == +/- amount.
     * Guarantees 結餘/餘額 is NEVER mistaken for a deduction amount, and auto-corrects expense/income direction!
     */
    function verifyRowsWithRunningBalance(rows) {
      if (!rows || rows.length < 2) return rows;
      const withBal = rows.filter(r => typeof r.balance === 'number' && !isNaN(r.balance));
      if (withBal.length < 2) return rows;

      // Determine chronological direction (ascending vs descending)
      let ascScore = 0, descScore = 0;
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1], b = rows[i];
        if (typeof a.balance !== 'number' || typeof b.balance !== 'number') continue;
        if (b.date > a.date) ascScore++;
        else if (b.date < a.date) descScore++;
        // Check delta match: if ascending, b.balance - a.balance == +/- b.amount; if descending, a.balance - b.balance == +/- a.amount
        if (Math.abs(Math.abs(b.balance - a.balance) - b.amount) <= 1.5) ascScore += 2;
        if (Math.abs(Math.abs(a.balance - b.balance) - a.amount) <= 1.5) descScore += 2;
      }
      const isDescending = descScore > ascScore;

      for (let i = 0; i < rows.length; i++) {
        const cur = rows[i];
        const prev = isDescending ? rows[i + 1] : rows[i - 1];
        if (!cur || !prev || typeof cur.balance !== 'number' || typeof prev.balance !== 'number') continue;
        const delta = Math.round((cur.balance - prev.balance) * 100) / 100;
        const absDelta = Math.abs(delta);
        if (absDelta <= 0) continue;

        // Case 1: Current parsed amount already matches the running-balance delta -> lock direction with 100% certainty!
        if (Math.abs(absDelta - cur.amount) <= 1.5) {
          cur.type = delta < 0 ? 'expense' : 'income';
          cur.balanceVerified = true;
        }
        // Case 2: Current parsed amount accidentally equals cur.balance (or wrong column) while candidate list or delta has the true amount!
        else if (Math.abs(cur.amount - cur.balance) <= 1.5 || (cur.candNums && cur.candNums.some(n => Math.abs(Math.abs(n) - absDelta) <= 1.5))) {
          cur.amount = absDelta;
          cur.type = delta < 0 ? 'expense' : 'income';
          cur.balanceVerified = true;
        }
      }
      return rows;
    }

    function parseBankCsvOrHtmlBuffer(buf) {
      const text = decodeBankCsvText(buf);
      let tableLines = [];

      // Support Taiwan bank HTML-table .xls exports (skip outer wrapper <tr> containing nested <table> to prevent 2x rows!)
      if (/<table[\s>]|<tr[\s>]/i.test(text)) {
        const doc = new DOMParser().parseFromString(text, 'text/html');
        doc.querySelectorAll('tr').forEach(tr => {
          if (tr.querySelector('table')) return;
          const cells = Array.from(tr.children)
            .filter(el => el.tagName === 'TD' || el.tagName === 'TH')
            .map(td => td.textContent.replace(/\s+/g, ' ').trim());
          if (cells.some(Boolean)) tableLines.push(cells);
        });
      } else {
        const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        tableLines = lines.map(l => l.includes('\t') ? l.split('\t').map(s => s.trim()) : parseCsvLine(l));
      }

      if (tableLines.length < 2) throw new Error('檔案內容過少');

      // Auto-locate true header row within first 35 rows (handles spaced Chinese headers like "結 餘" / "支 出")
      let headerIdx = -1;
      for (let i = 0; i < Math.min(35, tableLines.length); i++) {
        const joined = tableLines[i].map(normalizeHeaderCell).join(' ');
        if (/日|date/i.test(joined) && /金額|支出|提款|扣款|存入|消費|轉出|轉入|異動|amount|debit|credit/i.test(joined)) {
          headerIdx = i;
          break;
        }
      }

      if (headerIdx < 0) {
        // Fallback: no clear header row -> treat as loose text lines
        const flatLines = tableLines.map(c => c.join(' '));
        const loose = parseLooseStatementLines(flatLines);
        return { rows: loose.rows, rawPreview: flatLines.slice(0, 18).join('\n'), latestBalance: loose.latestBalance };
      }

      const headers = tableLines[headerIdx].map(normalizeHeaderCell);
      const isBalHeader = h => /結餘|餘額|剩餘|可用|balance/i.test(h);

      const idxDate  = headers.findIndex(h => /交易日|帳務日|入帳日|消費日|日期|date/i.test(h));
      const idxTitle = headers.findIndex(h => /摘要|說明|交易內容|品項|特約商店|商家|desc|title/i.test(h));
      const idxMemo  = headers.findIndex(h => /備註|註記|memo|note/i.test(h));
      const idxDir   = headers.findIndex(h => /借貸|收支|存提|交易別|方向|type|dr\/cr/i.test(h));
      const idxBal   = headers.findIndex(h => isBalHeader(h));
      const idxExp   = headers.findIndex((h, idx) => idx !== idxBal && !isBalHeader(h) && /支出|提款|扣款|轉出|借方|消費金額|異動金額|交易金額|金額|amount|debit/i.test(h));
      const idxInc   = headers.findIndex((h, idx) => idx !== idxBal && idx !== idxExp && !isBalHeader(h) && /收入|存入|轉入|貸方|credit/i.test(h));

      const rows = [];
      let latestBalance = null;
      let latestBalanceDate = '';

      for (let i = headerIdx + 1; i < tableLines.length; i++) {
        const cols = tableLines[i];
        if (cols.length < 2) continue;
        const rawDate = cols[idxDate >= 0 ? idxDate : 0] || '';
        if (!/\d{2,4}[\/\-]\d{1,2}[\/\-]\d{1,2}|\d{7,8}/.test(rawDate)) continue;
        const date = normalizeDateString(rawDate);
        const mainTitle = (cols[idxTitle >= 0 ? idxTitle : 1] || '網銀明細').replace(/^"|"$/g, '').trim();
        const extraMemo = (idxMemo >= 0 && idxMemo !== idxTitle && cols[idxMemo]) ? cols[idxMemo].replace(/^"|"$/g, '').trim() : '';
        const title = extraMemo ? `${mainTitle} · ${extraMemo}` : mainTitle;
        if (/合計|總計|上期結餘|本期結餘|前期餘額/.test(title)) continue;

        let bal = null;
        if (idxBal >= 0 && cols[idxBal] && /\d/.test(cols[idxBal])) {
          const b = parseMoneyValue(cols[idxBal]);
          if (b >= 0) {
            bal = b;
            if (!latestBalanceDate || date >= latestBalanceDate) {
              latestBalanceDate = date;
              latestBalance = b;
            }
          }
        }

        // CRITICAL: Never fall back to idxBal column!
        const rawExp = idxExp >= 0 ? parseMoneyValue(cols[idxExp]) : 0;
        const rawInc = idxInc >= 0 ? parseMoneyValue(cols[idxInc]) : 0;
        const dirText = idxDir >= 0 ? String(cols[idxDir] || '') : '';

        let type = 'expense', amount = 0;
        if (rawInc > 0 && rawExp === 0) {
          type = 'income'; amount = rawInc;
        } else if (rawExp !== 0) {
          amount = Math.abs(rawExp);
          if (idxInc >= 0) {
            // Dedicated expense column
            type = 'expense';
          } else if (dirText) {
            type = /存|入|貸|收|credit|cr/i.test(dirText) ? 'income' : 'expense';
          } else if (rawExp < 0) {
            type = 'expense';
          } else {
            type = /存入|轉入|利息|回饋|退款|薪資|股利|配息/.test(title) ? 'income' : 'expense';
          }
        }

        if (amount > 0) {
          rows.push({ date, title: title.slice(0, 48), type, amount, balance: bal });
        }
      }

      verifyRowsWithRunningBalance(rows);
      const rawPreview = tableLines.slice(0, 18).map(c => c.join(' | ')).join('\n');
      return { rows, rawPreview, latestBalance };
    }

    function parseLooseStatementLines(lines) {
      const rows = [];
      let latestBalance = null;
      let latestBalanceDate = '';
      const curYear = new Date().getFullYear();
      const skipRe = /本期應繳|最低應繳|信用額度|可用餘額|上期結餘|本期結餘|前期餘額|總計|小計|合計|頁次|結帳日|繳款截止|循環信用|帳單年月|存款交易明細|下載日期|查詢區間/;

      lines.forEach(line => {
        if (skipRe.test(line)) return;
        const dm = line.match(/(?:^|\s)(\d{3,4}[\/\-]\d{1,2}[\/\-]\d{1,2}|\d{7,8}|\d{2}\/\d{2})(?:\s|$)/);
        if (!dm) return;
        let rawDate = dm[1];
        if (/^\d{2}\/\d{2}$/.test(rawDate)) rawDate = `${curYear}/${rawDate}`;
        const date = normalizeDateString(rawDate);

        // Strip explicit "結餘/餘額：xxx" tags first so standalone labeled balance is captured as balance, NOT amount!
        let rest = line.slice(line.indexOf(dm[1]) + dm[1].length).trim();
        let explicitBal = null;
        rest = rest.replace(/(?:結餘|帳戶餘額|可用餘額|目前餘額|剩餘金額|異動後餘額|餘額)\s*[:：]?\s*(?:NT\$|TWD|\$)?\s*([\d,]+(?:\.\d{1,2})?)/gi, (_, mVal) => {
          const bv = parseFloat(mVal.replace(/,/g, ''));
          if (!isNaN(bv)) explicitBal = bv;
          return ' ';
        });

        const withoutSecondDate = rest.replace(/^\d{3,4}[\/\-]\d{1,2}[\/\-]\d{1,2}\s+|^\d{2}\/\d{2}\s+/, '');
        // Remove times (HH:MM:SS) and long account numbers (8+ digits or bank-account patterns like 822-123456789)
        const cleaned = withoutSecondDate
          .replace(/\b\d{2}:\d{2}(?::\d{2})?\b/g, ' ')
          .replace(/\b\d{3}-\d{6,}\b/g, ' ')
          .replace(/\*{2,}\d+/g, ' ');

        const numMatches = [...cleaned.matchAll(/(?:^|\s|\t)([+-]?(?:NT\$|\$)?\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|[+-]?(?:NT\$|\$)?\d{1,7}(?:\.\d{1,2})?)(?=\s|\t|$)/g)];
        const parsedNums = numMatches
          .map(m => ({ raw: m[1], val: parseMoneyValue(m[1]), idx: m.index }))
          .filter(x => !isNaN(x.val) && Math.abs(x.val) < 10000000 && !/^0\d{2,}$/.test(x.raw.replace(/[^\d]/g, '')) && !/^\d{8,}$/.test(x.raw.replace(/[^\d]/g, '')));

        const nonZeroNums = parsedNums.filter(x => Math.abs(x.val) > 0);
        if (!nonZeroNums.length) return;

        // CRITICAL FIX:
        // In Taiwan deposit statements (日期 | 摘要 | 支出 | 存入 | 結餘 | 備註 | 對方帳號),
        // the FIRST money number after 摘要 is the transaction amount, and the SECOND money number is 結餘 (running balance)!
        // Previous bug used parsedNums[length - 2] which picked 結餘 whenever a bank code / store code / memo number appeared after 結餘!
        let chosen = nonZeroNums[0];
        let bal = explicitBal;
        if (nonZeroNums.length >= 2 && bal === null) {
          bal = Math.abs(nonZeroNums[1].val);
        }
        // If line only has 1 number and it was explicitly labeled as balance -> skip (not a transaction)
        if (bal !== null && nonZeroNums.length === 1 && Math.abs(Math.abs(chosen.val) - bal) < 0.01) return;

        if (bal !== null && (!latestBalanceDate || date >= latestBalanceDate)) {
          latestBalanceDate = date;
          latestBalance = bal;
        }

        let title = cleaned.slice(0, parsedNums[0].idx).replace(/\s+/g, ' ').trim();
        if (!title || title.length < 2) title = '網銀明細';
        title = title.replace(/^TWD\s*/i, '').slice(0, 46);

        const isIncomeHint = /存入|轉入|薪資|利息|現金回饋|退款|入帳|股利|配息|退刷/.test(title) || (/^\+/.test(chosen.raw));
        rows.push({
          date,
          title,
          type: isIncomeHint ? 'income' : 'expense',
          amount: Math.abs(chosen.val),
          balance: bal,
          candNums: nonZeroNums.map(x => x.val)
        });
      });

      verifyRowsWithRunningBalance(rows);
      return { rows, latestBalance };
    }

    async function parseBankPdfBuffer(buf, password) {
      if (typeof pdfjsLib === 'undefined') {
        throw new Error('離線中無法載入 PDF 解密模組，請連線後再試');
      }
      const PDFJS_CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174';
      pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_CDN}/build/pdf.worker.min.js`;

      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buf),
        password: password || undefined,
        cMapUrl: `${PDFJS_CDN}/cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `${PDFJS_CDN}/standard_fonts/`,
        useSystemFonts: true
      });
      const pdf = await loadingTask.promise;

      const allLineObjs = [];
      for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const content = await page.getTextContent({ includeMarkedContent: false });
        const lineBuckets = [];

        const pushSpan = (x, y, str, width = 0) => {
          const clean = String(str || '').trim();
          if (!clean) return;
          let bucket = lineBuckets.find(b => Math.abs(b.y - y) <= 4.0);
          if (!bucket) { bucket = { y, items: [] }; lineBuckets.push(bucket); }
          bucket.items.push({ x, right: x + width, cx: x + width / 2, str: clean });
        };

        content.items.forEach(item => {
          if (item && typeof item.str === 'string') {
            pushSpan(item.transform[4], item.transform[5], item.str, item.width || 0);
          }
        });

        try {
          const anns = await page.getAnnotations();
          anns.forEach(ann => {
            if (ann && ann.fieldValue && ann.rect) {
              pushSpan(ann.rect[0], ann.rect[1], ann.fieldValue, (ann.rect[2] - ann.rect[0]) || 0);
            }
          });
        } catch {}

        lineBuckets.sort((a, b) => b.y - a.y);
        lineBuckets.forEach(b => {
          b.items.sort((a, c) => a.x - c.x);
          allLineObjs.push({
            text: b.items.map(it => it.str).join(' '),
            items: b.items
          });
        });
      }

      const rawLines = allLineObjs.map(o => o.text);
      const rows = [];
      let latestBalance = null;
      let latestBalanceDate = '';

      // Detect column-header X coordinates (merging adjacent spaced header chars like "結" + "餘" -> "結餘")
      let colX = null;
      allLineObjs.forEach(lo => {
        if (colX) return;
        const compactLine = lo.text.replace(/\s+/g, '');
        if (/日期/.test(compactLine) && /支出|提款/.test(compactLine) && /存入|轉入/.test(compactLine)) {
          // Merge spans that are very close (< 14px gap) so "支" "出" or "結" "餘" become one header token
          const merged = [];
          lo.items.forEach(it => {
            const prev = merged[merged.length - 1];
            if (prev && (it.x - prev.right) < 14 && prev.str.length <= 3 && it.str.length <= 3) {
              prev.str += it.str;
              prev.right = Math.max(prev.right, it.right);
              prev.cx = (prev.x + prev.right) / 2;
            } else {
              merged.push({ ...it });
            }
          });
          const findCol = re => merged.find(it => re.test(it.str.replace(/\s+/g, '')));
          const expCol  = findCol(/支出|提款|扣款|轉出/);
          const incCol  = findCol(/存入|轉入|收入/);
          const balCol  = findCol(/結餘|餘額/);
          const memoCol = findCol(/備註|註記/);
          const acctCol = findCol(/對方帳號/);

          // Only activate X-coordinate column parser when headers truly occupy distinct X positions!
          if (expCol && incCol && balCol &&
              Math.abs(incCol.cx - expCol.cx) > 15 &&
              Math.abs(balCol.cx - incCol.cx) > 15) {
            colX = {
              expX: expCol.cx,
              incX: incCol.cx,
              balX: balCol.cx,
              expRight: expCol.right,
              incRight: incCol.right,
              balRight: balCol.right,
              memoX: memoCol ? memoCol.x : null,
              acctX: acctCol ? acctCol.x : null
            };
          }
        }
      });

      const skipRe = /本期應繳|最低應繳|信用額度|可用餘額|上期結餘|本期結餘|前期餘額|總計|小計|合計|頁次|結帳日|繳款截止|循環信用|帳單年月|存款交易明細|下載日期|查詢區間/;

      if (colX) {
        // Compute strict midpoint boundaries between Expense | Income | Balance | Memo
        const bExpInc  = (colX.expX + colX.incX) / 2;
        const bIncBal  = (colX.incX + colX.balX) / 2;
        const bBalEnd  = colX.memoX ? (colX.balRight + colX.memoX) / 2 : (colX.balX + (colX.balX - colX.incX) * 0.7);
        const bExpStart = colX.expX - Math.abs(colX.incX - colX.expX) * 0.65;

        allLineObjs.forEach(lo => {
          if (skipRe.test(lo.text)) return;
          const dateItem = lo.items.find(it => /^\d{3,4}[\/\-]\d{1,2}[\/\-]\d{1,2}$|^\d{7,8}$/.test(it.str));
          if (!dateItem) return;
          const date = normalizeDateString(dateItem.str);

          let expAmt = 0, incAmt = 0, balAmt = null;
          const titleParts = [];
          const memoParts = [];
          const candNums = [];

          lo.items.forEach(it => {
            if (it === dateItem) return;
            if (colX.acctX && it.x >= colX.acctX - 16) return;

            const isMoney = /^[+-]?(?:NT\$|\$)?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?$/.test(it.str) && !/^\d{9,}$/.test(it.str.replace(/[^\d]/g, ''));
            if (isMoney && it.cx >= bExpStart && it.cx <= bBalEnd) {
              const val = Math.abs(parseMoneyValue(it.str));
              if (val > 0) candNums.push(val);
              // Assign strictly by column zone (NEVER overwrites balance into expense/income!)
              if (it.cx >= bIncBal) {
                balAmt = val;
              } else if (it.cx >= bExpInc) {
                if (val > 0) incAmt = val;
              } else {
                if (val > 0) expAmt = val;
              }
            } else {
              if (colX.memoX && it.x >= colX.memoX - 14) memoParts.push(it.str);
              else if (it.x < bExpStart) titleParts.push(it.str);
            }
          });

          if (balAmt !== null && (!latestBalanceDate || date >= latestBalanceDate)) {
            latestBalanceDate = date;
            latestBalance = balAmt;
          }
          const title = [titleParts.join(' '), memoParts.join(' ')].filter(Boolean).join(' · ').slice(0, 48) || '網銀 PDF 明細';
          if (expAmt > 0) rows.push({ date, title, type: 'expense', amount: expAmt, balance: balAmt, candNums });
          else if (incAmt > 0) rows.push({ date, title, type: 'income', amount: incAmt, balance: balAmt, candNums });
        });

        verifyRowsWithRunningBalance(rows);
      }

      // Fallback to balance-safe loose line parser if X-column didn't match (e.g. credit card statements)
      if (!rows.length) {
        const loose = parseLooseStatementLines(rawLines);
        rows.push(...loose.rows);
        if (latestBalance === null && loose.latestBalance !== null) latestBalance = loose.latestBalance;
      }

      let diagnostic = '';
      if (!rows.length) {
        const hasAnyDigit = rawLines.some(l => /\d{2,}/.test(l));
        if (!hasAnyDigit && rawLines.length > 0) diagnostic = 'vector_only';
      }

      return { rows, rawPreview: rawLines.slice(0, 30).join('\n'), latestBalance, diagnostic };
    }

    let isImportingStatement = false;
    let detectedDupItems = [];

    function stableStatementHash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (h >>> 0).toString(36);
    }

    function renderStatementDiffResults(rows, accId, sourceLabel, rawPreview, diagnostic = '') {
      const box = document.getElementById('csvPreviewArea');
      if (!rows.length) {
        const diagMsg = diagnostic === 'vector_only'
          ? `⚠️ <strong>已成功解密 PDF，但這份銀行 PDF 把動態數字轉成了「防複製向量圖形」（只保留表頭文字，沒有任何數字文字層）</strong>。<br><br>
             👉 <strong>最快解法（30 秒）</strong>：改用<strong>電腦版中信網銀</strong>進入「臺幣存摺明細查詢」→ 點匯出 <strong>CSV 或 Excel (.xls)</strong> 丟進來（完全不受防複製影響），或直接複製網頁表格貼進下方「📋 貼上明細文字抓漏」。`
          : `⚠️ 未從「${escapeHtml(sourceLabel)}」中辨識出標準交易列。請展開下方原始文字確認格式：`;

        box.innerHTML = `
          <div class="sync-status-card" style="color:var(--amber);line-height:1.6;">${diagMsg}</div>
          <details style="font-size:11px;color:var(--text-sec);">
            <summary style="cursor:pointer;margin-bottom:6px;">檢視本機解析出的前幾行原始文字</summary>
            <div class="code-box">${escapeHtml((rawPreview || '（空白）').slice(0, 1200))}</div>
          </details>`;
        return;
      }

      const stmtOccCount = {};
      const usedExistingIds = new Set();
      pendingCsvDiff = [];
      let matchedCount = 0;

      rows.forEach(r => {
        const normTitle = String(r.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
        const sigBase = `${accId}|${r.date}|${r.type}|${Math.round(r.amount)}|${normTitle}`;
        stmtOccCount[sigBase] = (stmtOccCount[sigBase] || 0) + 1;
        const detId = 'diff_' + stableStatementHash(`${sigBase}#${stmtOccCount[sigBase]}`);

        // Smart Delayed-Settlement Matcher (supports CTBC debit card 2~7 day posting delay!)
        // Priority: exact detId -> ±1 day -> ±7 days (closest date wins)
        let matchedTx = transactions.find(t => !usedExistingIds.has(t.id) && t.id === detId);
        if (!matchedTx) {
          const sameAmtCands = transactions.filter(t =>
            !usedExistingIds.has(t.id) &&
            Math.round(Number(t.amount)) === Math.round(r.amount) &&
            isDateWithinDays(t.date, r.date, 7) &&
            (t.accountId === accId || t.fromAccountId === accId || t.toAccountId === accId || t.type === r.type)
          );
          if (sameAmtCands.length) {
            const rDt = parseLocalDate(r.date);
            sameAmtCands.sort((a, b) => {
              const da = rDt && parseLocalDate(a.date) ? Math.abs(rDt - parseLocalDate(a.date)) : 9e9;
              const db = rDt && parseLocalDate(b.date) ? Math.abs(rDt - parseLocalDate(b.date)) : 9e9;
              return da - db;
            });
            matchedTx = sameAmtCands[0];
          }
        }
        if (matchedTx) {
          usedExistingIds.add(matchedTx.id);
          matchedCount++;
        } else {
          pendingCsvDiff.push({ idx: pendingCsvDiff.length, detId, ...r, checked: true });
        }
      });

      const balBanner = (lastParsedStatementBalance !== null)
        ? `<div class="sync-status-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
             <span>🏦 帳單最新結餘（不計入扣款）：<strong>${fmtMoneyRaw(lastParsedStatementBalance)}</strong></span>
             <button type="button" class="mini-btn edit" onclick="alignSpecificAccountBalance('${accId}', ${lastParsedStatementBalance})">一鍵對齊餘額</button>
           </div>`
        : '';

      if (!pendingCsvDiff.length) {
        box.innerHTML = balBanner + `<div class="sync-status-card" style="color:var(--income)">🎉 太棒了！從 ${escapeHtml(sourceLabel)} 比對了 ${matchedCount} 筆明細，你的帳本<strong>完全沒有漏記</strong>！</div>`;
        return;
      }
      renderDiffRowsBox(matchedCount, sourceLabel, balBanner);
    }

    function alignSpecificAccountBalance(accId, actual) {
      const acc = accounts.find(a => a.id === accId);
      if (!acc) return;
      const currentBal = calcAccountBalance(accId);
      const txDelta = currentBal - Number(acc.initialBalance || 0);
      acc.initialBalance = Math.round((actual - txDelta) * 100) / 100;
      saveAllData(true); renderAll();
      showToast(`🎯 已對齊「${acc.name}」為 ${fmtMoneyRaw(actual)}（不影響收支報表）`);
    }

    function renderDiffRowsBox(matchedCount, sourceLabel, balBanner = '') {
      const box = document.getElementById('csvPreviewArea');
      const rowsHtml = pendingCsvDiff.map((r, i) => `
        <div class="diff-row">
          <input type="checkbox" ${r.checked ? 'checked' : ''} onchange="pendingCsvDiff[${i}].checked=this.checked" style="width:auto;margin:0;accent-color:var(--accent);" />
          <div style="flex:1;min-width:0;">
            <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(r.title)}</div>
            <div style="font-size:11px;color:var(--text-sec)">
              ${r.date}
              ${r.balanceVerified ? '<span class="badge green">✓ 結餘驗算無誤</span>' : '<span class="badge red">漏記</span>'}
              ${typeof r.balance === 'number' ? `<span style="margin-left:3px;opacity:0.8">異動後結餘 ${fmtMoneyRaw(r.balance)}</span>` : ''}
            </div>
          </div>
          <button type="button" class="mini-btn ${r.type === 'income' ? 'ok' : 'del'}" onclick="toggleCsvDiffType(${i}, ${matchedCount}, '${escapeHtml(sourceLabel)}')">${r.type === 'income' ? '收' : '支'}</button>
          <strong style="min-width:64px;text-align:right;color:${r.type === 'income' ? 'var(--income)' : 'var(--expense)'}">${r.type === 'income' ? '+' : '-'}${fmtMoneyRaw(r.amount)}</strong>
        </div>`).join('');

      box.innerHTML = balBanner + `
        <div style="background:var(--bg-sub);padding:11px;border-radius:14px;margin-bottom:10px;">
          <div style="font-size:12px;font-weight:800;margin-bottom:6px;">
            ⚠️ 從 ${escapeHtml(sourceLabel)} 抓出 <span style="color:var(--expense)">${pendingCsvDiff.length} 筆漏記</span>（另有 ${matchedCount} 筆已記過略過；已自動排除結餘欄）
          </div>
          <div style="max-height:280px;overflow-y:auto;">${rowsHtml}</div>
        </div>
        <button type="button" id="confirmImportBtn" class="btn btn-green" onclick="confirmCsvDiffImport()">一鍵補齊勾選的漏記明細</button>`;
    }

    function toggleCsvDiffType(idx, matchedCount, sourceLabel) {
      if (!pendingCsvDiff[idx]) return;
      pendingCsvDiff[idx].type = pendingCsvDiff[idx].type === 'income' ? 'expense' : 'income';
      renderDiffRowsBox(matchedCount, sourceLabel);
    }

    async function confirmCsvDiffImport() {
      if (isImportingStatement) return;
      const accId = document.getElementById('csvTargetAccount').value || accounts[0].id;
      const toAdd = pendingCsvDiff.filter(x => x.checked);
      if (!toAdd.length) { showToast('未勾選任何項目'); return; }

      isImportingStatement = true;
      pendingCsvDiff = [];
      const btn = document.getElementById('confirmImportBtn');
      if (btn) { btn.disabled = true; btn.textContent = `⏳ 正在批次寫入 ${toAdd.length} 筆...`; }

      try {
        const now = Date.now();
        const existingIdSet = new Set(transactions.map(t => t.id));
        const newTxs = [];

        toAdd.forEach((r, idx) => {
          const isFee = /手續費|跨行/.test(r.title), isInt = /利息|回饋|股利|配息/.test(r.title);
          const docId = r.detId || ('diff_' + stableStatementHash(`${accId}|${r.date}|${r.type}|${Math.round(r.amount)}|${r.title}#${idx}`));
          if (existingIdSet.has(docId)) return;
          existingIdSet.add(docId);
          const smartHit = matchSmartCategory(r.title, r.type);
          const finalCat = smartHit ? smartHit.category : (r.type === 'income' ? (isInt ? '回饋投資' : '其他收入') : '其他');
          const finalSub = smartHit ? (smartHit.subcat || '') : (isFee ? '手續費' : (isInt ? '活存利息' : ''));
          const tx = {
            id: docId,
            type: r.type, amount: r.amount,
            category: finalCat,
            subcat: finalSub,
            title: r.title, accountId: accId, date: r.date, status: 'confirmed', source: 'csv_diff',
            note: typeof r.balance === 'number' ? `帳單抓漏補齊（異動後結餘 ${fmtMoneyRaw(r.balance)}）` : '帳單抓漏補齊',
            photo: '', updatedAt: now + idx
          };
          newTxs.push(tx);
        });

        if (newTxs.length) {
          transactions = [...newTxs, ...transactions];
          saveLocalOnly();
        }

        if (!suppressRemoteWrite && fbDb && cloudCfg && newTxs.length) {
          const ref = getLedgerDocRef();
          for (let i = 0; i < newTxs.length; i += 400) {
            const batch = fbDb.batch();
            newTxs.slice(i, i + 400).forEach(tx => {
              batch.set(ref.collection('transactions').doc(tx.id), tx, { merge: true });
            });
            await batch.commit();
          }
          cloudLastSync = nowTimeStr();
          setCloudUI('connected');
        }

        document.getElementById('csvPreviewArea').innerHTML = '';
        document.getElementById('csvFileInput').value = '';
        renderAll();
        showToast(`✅ 已安全補齊 ${newTxs.length} 筆漏記明細！`);
      } catch (err) {
        showToast('補齊寫入異常：' + (err.message || err));
      } finally {
        isImportingStatement = false;
      }
    }

    // ==================== ONE-CLICK DUPLICATE & MIS-IMPORTED STATEMENT CLEANER ====================
    function renderCleanerChecklist(titleHtml, buttonLabel) {
      const area = document.getElementById('dupScanResultArea');
      const rowsHtml = detectedDupItems.map((d, i) => {
        const tx = d.tx;
        const accName = tx.type === 'transfer'
          ? `${getAccountById(tx.fromAccountId).name}➜${getAccountById(tx.toAccountId).name}`
          : getAccountById(tx.accountId).name;
        return `
          <label class="diff-row">
            <input type="checkbox" class="chk-danger" ${d.checked ? 'checked' : ''} onchange="detectedDupItems[${i}].checked=this.checked;updateDupDeleteBtnLabel()" />
            <div style="flex:1;min-width:0;">
              <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(tx.title || tx.category)}</div>
              <div style="font-size:11px;color:var(--text-sec)">
                ${tx.date} · ${escapeHtml(accName)} · <span class="badge ${d.badgeClass || 'red'}">${escapeHtml(d.reason)}</span>
              </div>
            </div>
            <strong style="color:${tx.type === 'income' ? 'var(--income)' : 'var(--expense)'}">${tx.type === 'income' ? '+' : '-'}${fmtMoneyRaw(tx.amount)}</strong>
          </label>`;
      }).join('');

      area.innerHTML = `
        <div style="background:var(--bg-sub);padding:11px;border-radius:14px;margin-bottom:10px;">
          <div style="font-size:12px;font-weight:800;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span>${titleHtml}</span>
            <button type="button" class="mini-btn edit" onclick="toggleAllDupSelection()">全選/取消</button>
          </div>
          <div style="max-height:260px;overflow-y:auto;">${rowsHtml}</div>
        </div>
        <button type="button" id="dupDeleteBtn" class="btn btn-danger" onclick="executeDuplicateCleanup()">${buttonLabel}</button>`;
    }

    function toggleAllDupSelection() {
      const allChecked = detectedDupItems.every(d => d.checked);
      detectedDupItems.forEach(d => d.checked = !allChecked);
      document.querySelectorAll('#dupScanResultArea input[type="checkbox"]').forEach((cb, i) => {
        if (detectedDupItems[i]) cb.checked = detectedDupItems[i].checked;
      });
      updateDupDeleteBtnLabel();
    }

    function scanImportedStatementTxs() {
      const area = document.getElementById('dupScanResultArea');
      const badge = document.getElementById('dupCountBadge');
      const imported = transactions.filter(t => t.source === 'csv_diff' || t.source === 'app_migrate' || /^diff_|^mig_/.test(t.id || ''));
      detectedDupItems = imported.map(tx => ({
        id: tx.id,
        tx,
        reason: (tx.source === 'app_migrate' || /^mig_/.test(tx.id || '')) ? '無痛搬家匯入' : '帳單抓漏匯入',
        badgeClass: (tx.source === 'app_migrate' || /^mig_/.test(tx.id || '')) ? 'blue' : 'amber',
        checked: true
      }));

      if (!detectedDupItems.length) {
        if (badge) { badge.className = 'badge green'; badge.textContent = '無匯入項'; }
        area.innerHTML = '<div class="sync-status-card" style="color:var(--text-sec);margin-bottom:0">目前帳本裡沒有「帳單抓漏匯入」的明細。</div>';
        return;
      }

      if (badge) { badge.className = 'badge red'; badge.textContent = `共 ${detectedDupItems.length} 筆`; }
      renderCleanerChecklist(
        `找到 <strong style="color:var(--expense)">${detectedDupItems.length} 筆</strong>先前匯入的帳單明細（不影響手動記帳）`,
        `🗑️ 一鍵撤銷刪除勾選的 ${detectedDupItems.length} 筆匯入明細`
      );
    }

    function scanDuplicateTransactions() {
      const area = document.getElementById('dupScanResultArea');
      const badge = document.getElementById('dupCountBadge');
      detectedDupItems = [];

      const exactGroups = {};
      transactions.forEach(tx => {
        const accKey = tx.type === 'transfer'
          ? `${tx.fromAccountId || ''}>${tx.toAccountId || ''}`
          : (tx.accountId || '');
        const normTitle = String(tx.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
        const key = `${tx.date || ''}|${tx.type || ''}|${Math.round(Number(tx.amount || 0))}|${accKey}|${normTitle}`;
        (exactGroups[key] = exactGroups[key] || []).push(tx);
      });

      const exactDupIds = new Set();
      Object.values(exactGroups).forEach(group => {
        if (group.length < 2) return;
        group.sort((a, b) => {
          const scoreA = (a.photo ? 4 : 0) + (a.source !== 'csv_diff' ? 2 : 0) + (a.status === 'confirmed' ? 1 : 0);
          const scoreB = (b.photo ? 4 : 0) + (b.source !== 'csv_diff' ? 2 : 0) + (b.status === 'confirmed' ? 1 : 0);
          if (scoreB !== scoreA) return scoreB - scoreA;
          return Number(a.updatedAt || 0) - Number(b.updatedAt || 0);
        });
        group.slice(1).forEach(dup => {
          exactDupIds.add(dup.id);
          detectedDupItems.push({ id: dup.id, tx: dup, reason: '完全相同重複', badgeClass: 'red', checked: true });
        });
      });

      const nearGroups = {};
      transactions.forEach(tx => {
        if (exactDupIds.has(tx.id)) return;
        const accKey = tx.type === 'transfer'
          ? `${tx.fromAccountId || ''}>${tx.toAccountId || ''}`
          : (tx.accountId || '');
        const key = `${tx.date || ''}|${tx.type || ''}|${Math.round(Number(tx.amount || 0))}|${accKey}`;
        (nearGroups[key] = nearGroups[key] || []).push(tx);
      });

      Object.values(nearGroups).forEach(group => {
        if (group.length < 2) return;
        if (!group.some(x => x.source === 'csv_diff' || x.source === 'bank_email')) return;
        group.sort((a, b) => (a.source === 'csv_diff' ? 1 : 0) - (b.source === 'csv_diff' ? 1 : 0));
        group.slice(1).forEach(dup => {
          detectedDupItems.push({ id: dup.id, tx: dup, reason: '同日同額疑似重複', badgeClass: 'amber', checked: false });
        });
      });

      if (!detectedDupItems.length) {
        if (badge) { badge.className = 'badge green'; badge.textContent = '無重複'; }
        area.innerHTML = '<div class="sync-status-card" style="color:var(--income);margin-bottom:0">✅ 掃描完成！目前帳本沒有發現重複的消費明細。</div>';
        return;
      }

      const autoCheckedCnt = detectedDupItems.filter(d => d.checked).length;
      if (badge) { badge.className = 'badge red'; badge.textContent = `發現 ${detectedDupItems.length} 筆`; }
      renderCleanerChecklist(
        `找到 <strong style="color:var(--expense)">${detectedDupItems.length} 筆</strong>多餘副本（已自動保留原本那 1 筆）`,
        `🗑️ 一鍵刪除勾選的 ${autoCheckedCnt} 筆明細`
      );
    }

    function updateDupDeleteBtnLabel() {
      const btn = document.getElementById('dupDeleteBtn');
      if (!btn) return;
      const cnt = detectedDupItems.filter(d => d.checked).length;
      btn.textContent = `🗑️ 一鍵刪除勾選的 ${cnt} 筆明細`;
    }

    async function executeDuplicateCleanup() {
      const toDel = detectedDupItems.filter(d => d.checked).map(d => d.id);
      if (!toDel.length) { showToast('請先勾選要刪除的項目'); return; }
      if (!confirm(`確定刪除這 ${toDel.length} 筆明細嗎？（會同步清理 Firebase 雲端）`)) return;

      const btn = document.getElementById('dupDeleteBtn');
      if (btn) { btn.disabled = true; btn.textContent = `⏳ 正在清理 ${toDel.length} 筆...`; }

      try {
        const delSet = new Set(toDel);
        transactions = transactions.filter(t => !delSet.has(t.id));
        saveLocalOnly();

        if (!suppressRemoteWrite && fbDb && cloudCfg) {
          const ref = getLedgerDocRef();
          for (let i = 0; i < toDel.length; i += 400) {
            const batch = fbDb.batch();
            toDel.slice(i, i + 400).forEach(id => {
              batch.delete(ref.collection('transactions').doc(id));
            });
            await batch.commit();
          }
          cloudLastSync = nowTimeStr();
          setCloudUI('connected');
        }

        detectedDupItems = [];
        document.getElementById('dupScanResultArea').innerHTML = `<div class="sync-status-card" style="color:var(--income);margin-bottom:0">✅ 已成功清理 ${toDel.length} 筆明細！現在可重新匯入帳單或對齊餘額。</div>`;
        const badge = document.getElementById('dupCountBadge');
        if (badge) { badge.className = 'badge green'; badge.textContent = '已清理'; }
        renderAll();
        showToast(`🧹 已清理 ${toDel.length} 筆明細！`);
      } catch (err) {
        showToast('雲端清理異常：' + (err.message || err));
        if (btn) { btn.disabled = false; updateDupDeleteBtnLabel(); }
      }
    }

    // ==================== v19.8 TAIWAN E-INVOICE LIVE CAMERA & PHOTO QR SCANNER ====================
    let invStream = null;
    let invScanRaf = 0;
    let invScanRunning = false;
    let invTorchOn = false;
    let invBarcodeDetector = null;
    let invLastScanTs = 0;
    let invCachedRightItems = [];
    let invCachedRightTs = 0;

    function setInvStatus(msg, cls = '') {
      const box = document.getElementById('invScannerStatus');
      if (!box) return;
      if (!msg) { box.style.display = 'none'; box.innerHTML = ''; return; }
      box.style.display = 'block';
      box.className = 'inv-status-bar' + (cls ? ' ' + cls : '');
      box.innerHTML = msg;
    }

    function openInvoiceScannerQuick() {
      switchTab('tools');
      openMorePanel('invoice');
      setTimeout(() => {
        if (!invScanRunning) startInvoiceScanner();
      }, 220);
    }

    function ensureJsQrLoaded() {
      return new Promise(resolve => {
        if (typeof window.jsQR === 'function') { resolve(true); return; }
        const loadFrom = (url, fallbackUrl) => {
          const s = document.createElement('script');
          s.src = url;
          s.dataset.jsqrLoader = '1';
          s.onload = () => resolve(typeof window.jsQR === 'function');
          s.onerror = () => {
            if (fallbackUrl) loadFrom(fallbackUrl, null);
            else resolve(false);
          };
          document.head.appendChild(s);
        };
        loadFrom('./lib/jsQR.min.js', 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js');
      });
    }

    function extractTaiwanInvoiceItems(tailStr, isRightQr = false) {
      if (!tailStr) return [];
      const cleaned = isRightQr ? tailStr.replace(/^\*+/, '') : tailStr;
      const tokens = cleaned.split(':');
      let startIdx = 0;
      if (!isRightQr) {
        // Left QR tail: :**********:itemCnt:totalCnt:encoding:name1:qty1:price1:...
        const starIdx = tokens.findIndex(t => /^\*{3,}$/.test(t.trim()));
        if (starIdx >= 0) {
          const encFlag = (tokens[starIdx + 3] || '').trim();
          startIdx = starIdx + 4;
          const items = [];
          for (let i = startIdx; i < tokens.length; i += 3) {
            let name = (tokens[i] || '').trim();
            if (!name) continue;
            if (encFlag === '2') {
              try { name = decodeURIComponent(escape(atob(name))); } catch {}
            }
            if (name.length >= 1 && !/^\d+(\.\d+)?$/.test(name)) items.push(name);
          }
          if (items.length) return items;
        }
      } else {
        const items = [];
        for (let i = 0; i < tokens.length; i += 3) {
          const name = (tokens[i] || '').trim();
          if (name.length >= 1 && !/^\d+(\.\d+)?$/.test(name) && !/^\*+$/.test(name)) items.push(name);
        }
        if (items.length) return items;
      }
      // Fallback: collect readable text segments
      return tokens
        .map(t => t.trim())
        .filter(p => /[\u4e00-\u9fffA-Za-z]/.test(p) && !/^\*+$/.test(p) && p.length >= 2)
        .slice(0, 5);
    }

    function parseTaiwanInvoicePayload(rawStr) {
      const raw = String(rawStr || '').trim();
      if (!raw) return { kind: 'empty' };

      // Right QR code on Taiwan e-invoice starts with "**"
      if (raw.startsWith('**')) {
        const rightItems = extractTaiwanInvoiceItems(raw, true);
        return { kind: 'right', items: rightItems, raw };
      }

      // Left QR code starts with 2 uppercase letters + 8 digits (Invoice Number), length >= 37
      const isLeftFormat = /^[A-Z]{2}\d{8}\d{7}/.test(raw) && raw.length >= 37;
      if (!isLeftFormat) return { kind: 'other', raw };

      const invNo = raw.slice(0, 10);
      const rocY = parseInt(raw.slice(10, 13), 10);
      const mm = raw.slice(13, 15);
      const dd = raw.slice(15, 17);
      const totalAmt = parseInt(raw.slice(29, 37), 16);
      const salesAmt = parseInt(raw.slice(21, 29), 16);
      const amount = (!isNaN(totalAmt) && totalAmt > 0) ? totalAmt : ((!isNaN(salesAmt) && salesAmt > 0) ? salesAmt : 0);
      const sellerBan = raw.length >= 53 ? raw.slice(45, 53) : '';
      const dateStr = (!isNaN(rocY) && rocY >= 100 && rocY <= 250 && parseInt(mm, 10) >= 1 && parseInt(mm, 10) <= 12 && parseInt(dd, 10) >= 1 && parseInt(dd, 10) <= 31)
        ? `${rocY + 1911}-${mm}-${dd}`
        : todayStr();

      const leftItems = raw.length > 77 ? extractTaiwanInvoiceItems(raw.slice(77), false) : [];
      return { kind: 'left', invNo, dateStr, amount, sellerBan, items: leftItems, raw };
    }

    function applyParsedTaiwanInvoice(parsed, fromCamera = false) {
      if (!parsed || parsed.kind !== 'left') return false;
      // Merge recently scanned right-QR items (within 30 seconds)
      let allItems = [...(parsed.items || [])];
      if (invCachedRightItems.length && (Date.now() - invCachedRightTs < 30000)) {
        invCachedRightItems.forEach(it => { if (!allItems.includes(it)) allItems.push(it); });
      }
      invCachedRightItems = [];
      invCachedRightTs = 0;

      const isDup = transactions.some(t => (t.note || '').includes(`發票字軌：${parsed.invNo}`));
      const itemTitle = allItems.length ? allItems.slice(0, 2).join('、').slice(0, 36) : '';
      const noteParts = [`發票字軌：${parsed.invNo}`];
      if (parsed.sellerBan && /^\d{8}$/.test(parsed.sellerBan) && parsed.sellerBan !== '00000000') {
        noteParts.push(`統編 ${parsed.sellerBan}`);
      }
      if (allItems.length > 2) noteParts.push(`品項：${allItems.join('、').slice(0, 80)}`);

      if (fromCamera) {
        stopInvoiceScanner();
        try { if (navigator.vibrate) navigator.vibrate(60); } catch {}
      }

      document.getElementById('invoiceQrInput').value = parsed.raw;
      openQuickAdd('', 'expense');
      kpExpr = parsed.amount > 0 ? String(parsed.amount) : '';
      document.getElementById('qaTitle').value = itemTitle || `電子發票 ${parsed.invNo}`;
      document.getElementById('qaDate').value = parsed.dateStr;
      document.getElementById('qaNote').value = noteParts.join(' · ');
      if (itemTitle) onQaTitleInput();
      syncQaDateVisuals();
      updateQaMoreBadge();
      updateCalcDisplay();

      if (isDup) {
        showToast(`⚠️ 發票 ${parsed.invNo} 似乎已記過，請確認是否重複`);
      } else {
        showToast(`🧾 已掃描發票 ${parsed.invNo}（$${parsed.amount}），核對後即可儲存！`);
      }
      return true;
    }

    function parseTaiwanInvoice() {
      const raw = document.getElementById('invoiceQrInput').value.trim();
      if (!raw) { showToast('請先貼上或掃描電子發票 QR'); return; }
      const parsed = parseTaiwanInvoicePayload(raw);
      if (parsed.kind === 'right') {
        invCachedRightItems = parsed.items || [];
        invCachedRightTs = Date.now();
        showToast('這是右方明細 QR，請改掃描／貼上「左方」主 QR Code！');
        return;
      }
      if (parsed.kind !== 'left') {
        showToast('格式非台灣電子發票左方 QR（應為 2 碼英文 + 8 碼數字開頭）');
        return;
      }
      applyParsedTaiwanInvoice(parsed, false);
    }

    function toggleInvoiceScanner() {
      if (invScanRunning) stopInvoiceScanner();
      else startInvoiceScanner();
    }

    async function startInvoiceScanner() {
      if (invScanRunning) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setInvStatus('⚠️ 此瀏覽器不支援即時相機預覽，請改點右側「🖼️ 拍照 / 選圖」一樣可直接辨識發票 QR！', 'warn');
        showToast('請改用「拍照 / 選圖」辨識發票');
        return;
      }
      const btn = document.getElementById('invStartCamBtn');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ 啟動相機中...'; }
      setInvStatus('正在啟動後鏡頭與 QR 掃描引擎...', '');

      try {
        // Prepare native BarcodeDetector (Android Chrome) OR jsQR (iOS Safari / PWA)
        if ('BarcodeDetector' in window) {
          try { invBarcodeDetector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch { invBarcodeDetector = null; }
        }
        const jsQrReady = await ensureJsQrLoaded();
        if (!invBarcodeDetector && !jsQrReady) {
          throw new Error('離線狀態無法載入 QR 解碼模組，請連線後再試');
        }

        const constraints = {
          audio: false,
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        };
        invStream = await navigator.mediaDevices.getUserMedia(constraints);
        const video = document.getElementById('invScannerVideo');
        video.srcObject = invStream;
        video.setAttribute('playsinline', 'true');
        await video.play();

        invScanRunning = true;
        invTorchOn = false;
        invLastScanTs = 0;
        document.getElementById('invScannerWrap').style.display = 'block';
        if (btn) {
          btn.disabled = false;
          btn.className = 'btn btn-danger';
          btn.textContent = '⏹️ 關閉相機';
        }

        // Check flashlight / torch capability on track
        const track = invStream.getVideoTracks()[0];
        const torchBtn = document.getElementById('invTorchBtn');
        if (torchBtn) {
          let hasTorch = false;
          try { hasTorch = !!(track && track.getCapabilities && track.getCapabilities().torch); } catch {}
          torchBtn.style.display = hasTorch ? 'inline-flex' : 'none';
          torchBtn.classList.remove('on');
        }

        // Try enabling continuous autofocus if supported
        try {
          if (track && track.applyConstraints && track.getCapabilities && track.getCapabilities().focusMode?.includes('continuous')) {
            await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
          }
        } catch {}

        const tipEl = document.getElementById('invReticleTip');
        if (tipEl) tipEl.textContent = '請對準發票「左方」QR Code';
        setInvStatus('🔍 相機已開啟，請保持約 10~15 公分對準紙本發票<strong>左方 QR Code</strong>（若太模糊可點「🖼️ 拍照 / 選圖」）。', '');
        invScanRaf = requestAnimationFrame(invoiceScanTick);
      } catch (err) {
        stopInvoiceScanner();
        const msg = err?.name === 'NotAllowedError'
          ? '尚未允許相機權限，請到手機設定開啟 Safari / Chrome 相機權限，或改用「🖼️ 拍照 / 選圖」。'
          : (err?.message || '無法開啟相機，請改用「🖼️ 拍照 / 選圖」辨識。');
        setInvStatus('⚠️ ' + escapeHtml(msg), 'warn');
        showToast('無法開啟相機，可改用拍照辨識');
      } finally {
        if (btn && !invScanRunning) {
          btn.disabled = false;
          btn.className = 'btn btn-primary';
          btn.textContent = '📷 開啟相機掃描';
        }
      }
    }

    function stopInvoiceScanner() {
      invScanRunning = false;
      if (invScanRaf) { cancelAnimationFrame(invScanRaf); invScanRaf = 0; }
      if (invStream) {
        try { invStream.getTracks().forEach(t => t.stop()); } catch {}
        invStream = null;
      }
      const video = document.getElementById('invScannerVideo');
      if (video) {
        try { video.pause(); } catch {}
        video.srcObject = null;
      }
      const wrap = document.getElementById('invScannerWrap');
      if (wrap) wrap.style.display = 'none';
      const btn = document.getElementById('invStartCamBtn');
      if (btn) {
        btn.disabled = false;
        btn.className = 'btn btn-primary';
        btn.textContent = '📷 開啟相機掃描';
      }
      const torchBtn = document.getElementById('invTorchBtn');
      if (torchBtn) { torchBtn.style.display = 'none'; torchBtn.classList.remove('on'); }
      invTorchOn = false;
    }

    async function toggleInvoiceTorch() {
      if (!invStream) return;
      const track = invStream.getVideoTracks()[0];
      if (!track || !track.applyConstraints) return;
      try {
        invTorchOn = !invTorchOn;
        await track.applyConstraints({ advanced: [{ torch: invTorchOn }] });
        const torchBtn = document.getElementById('invTorchBtn');
        if (torchBtn) torchBtn.classList.toggle('on', invTorchOn);
      } catch {
        invTorchOn = false;
        showToast('此鏡頭不支援手電筒補光');
      }
    }

    function handleDecodedInvoiceStrings(rawStrings, fromCamera = true) {
      let sawRight = null;
      let sawOther = false;
      for (const s of rawStrings) {
        const parsed = parseTaiwanInvoicePayload(s);
        if (parsed.kind === 'left') {
          return applyParsedTaiwanInvoice(parsed, fromCamera);
        }
        if (parsed.kind === 'right') sawRight = parsed;
        else if (parsed.kind === 'other') sawOther = true;
      }
      if (sawRight) {
        invCachedRightItems = sawRight.items || [];
        invCachedRightTs = Date.now();
        const tipEl = document.getElementById('invReticleTip');
        if (tipEl) tipEl.textContent = '✅ 已抓到右方明細！請往左移掃左方 QR';
        setInvStatus(`✅ 已先記住右方品項（${escapeHtml((sawRight.items || []).slice(0, 2).join('、') || '明細')}），請把鏡頭<strong>稍微往左移</strong>對準左方主 QR Code！`, 'ok');
        return false;
      }
      if (sawOther && !fromCamera) {
        setInvStatus('⚠️ 照片裡掃到的 QR 不是台灣電子發票左方主碼，請拉近重拍左方 QR Code。', 'warn');
      }
      return false;
    }

    async function invoiceScanTick(ts) {
      if (!invScanRunning) return;
      // Throttle decoding to ~6 frames/sec to keep iPhone cool and battery-friendly
      if (ts - invLastScanTs >= 165) {
        invLastScanTs = ts;
        const video = document.getElementById('invScannerVideo');
        const canvas = document.getElementById('invScannerCanvas');
        if (video && canvas && video.readyState >= 2 && video.videoWidth > 0) {
          const vw = video.videoWidth, vh = video.videoHeight;
          const foundStrings = [];

          // Pass 1: Fast native BarcodeDetector if available (can detect BOTH left & right QR at once!)
          if (invBarcodeDetector) {
            try {
              const codes = await invBarcodeDetector.detect(video);
              codes.forEach(c => { if (c.rawValue) foundStrings.push(c.rawValue); });
            } catch {}
          }

          // Pass 2: jsQR on center crop (high sharpness on tiny paper invoice QR) + full frame fallback
          if (!foundStrings.length && typeof window.jsQR === 'function') {
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            const cropSize = Math.round(Math.min(vw, vh) * 0.72);
            const sx = Math.round((vw - cropSize) / 2);
            const sy = Math.round((vh - cropSize) / 2);
            const targetSize = Math.min(640, cropSize);
            canvas.width = targetSize;
            canvas.height = targetSize;
            ctx.drawImage(video, sx, sy, cropSize, cropSize, 0, 0, targetSize, targetSize);
            const imgData = ctx.getImageData(0, 0, targetSize, targetSize);
            const res = window.jsQR(imgData.data, targetSize, targetSize, { inversionAttempts: 'dontInvert' });
            if (res && res.data) foundStrings.push(res.data);
          }

          if (foundStrings.length) {
            const done = handleDecodedInvoiceStrings(foundStrings, true);
            if (done) return;
          }
        }
      }
      if (invScanRunning) invScanRaf = requestAnimationFrame(invoiceScanTick);
    }

    async function handleInvoicePhotoScan(ev) {
      const file = ev.target.files && ev.target.files[0];
      ev.target.value = '';
      if (!file) return;
      stopInvoiceScanner();
      setInvStatus('⏳ 正在分析照片中的電子發票 QR Code（支援雙 QR 自動定位）...', '');

      try {
        const jsQrReady = await ensureJsQrLoaded();
        const imgUrl = URL.createObjectURL(file);
        const img = await new Promise((resolve, reject) => {
          const im = new Image();
          im.onload = () => resolve(im);
          im.onerror = () => reject(new Error('無法讀取照片'));
          im.src = imgUrl;
        });

        const canvas = document.getElementById('invScannerCanvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const found = [];

        // Native BarcodeDetector on full image first
        if ('BarcodeDetector' in window) {
          try {
            const bd = invBarcodeDetector || new window.BarcodeDetector({ formats: ['qr_code'] });
            const codes = await bd.detect(img);
            codes.forEach(c => { if (c.rawValue) found.push(c.rawValue); });
          } catch {}
        }

        // Multi-region jsQR scan (full image, left half, bottom-left, center, right half) for dual-QR Taiwan paper receipts
        if (jsQrReady && typeof window.jsQR === 'function') {
          const iw = img.naturalWidth || img.width;
          const ih = img.naturalHeight || img.height;
          const regions = [
            [0, 0, iw, ih],
            [0, Math.round(ih * 0.2), Math.round(iw * 0.62), Math.round(ih * 0.8)],
            [Math.round(iw * 0.38), Math.round(ih * 0.2), Math.round(iw * 0.62), Math.round(ih * 0.8)],
            [Math.round(iw * 0.12), Math.round(ih * 0.12), Math.round(iw * 0.76), Math.round(ih * 0.76)],
            [0, Math.round(ih * 0.45), Math.round(iw * 0.58), Math.round(ih * 0.55)]
          ];
          for (const [rx, ry, rw, rh] of regions) {
            if (rw < 40 || rh < 40) continue;
            const scale = Math.min(1, 960 / Math.max(rw, rh));
            const dw = Math.max(1, Math.round(rw * scale));
            const dh = Math.max(1, Math.round(rh * scale));
            canvas.width = dw;
            canvas.height = dh;
            ctx.drawImage(img, rx, ry, rw, rh, 0, 0, dw, dh);
            const data = ctx.getImageData(0, 0, dw, dh);
            const res = window.jsQR(data.data, dw, dh, { inversionAttempts: 'attemptBoth' });
            if (res && res.data && !found.includes(res.data)) found.push(res.data);
            // Stop early once we have a valid Left QR!
            if (found.some(s => parseTaiwanInvoicePayload(s).kind === 'left')) break;
          }
        }
        URL.revokeObjectURL(imgUrl);

        if (!found.length) {
          setInvStatus('⚠️ 照片中未偵測到清晰的 QR Code，建議拉近只拍「左方 QR」或在光線充足處重拍。', 'warn');
          showToast('未偵測到清晰 QR，請拉近重拍');
          return;
        }
        const ok = handleDecodedInvoiceStrings(found, false);
        if (ok) setInvStatus('', '');
      } catch (err) {
        setInvStatus('⚠️ 辨識失敗：' + escapeHtml(err.message || err), 'warn');
        showToast('照片辨識失敗');
      }
    }

    async function fetchExchangeRates(manual = false) {
      const banner = document.getElementById('fxStatusBanner'), txt = document.getElementById('fxStatusText');
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/TWD');
        if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        ['USD', 'JPY', 'KRW', 'EUR', 'HKD'].forEach(c => { if (data?.rates?.[c]) liveRatesToTWD[c] = 1 / data.rates[c]; });
        banner.className = 'api-status ok';
        txt.textContent = `即時匯率 (HTTP 200) · USD ${liveRatesToTWD.USD.toFixed(2)} · JPY ${liveRatesToTWD.JPY.toFixed(3)}`;
        if (manual) showToast('已更新匯率');
      } catch (e) {
        liveRatesToTWD = { ...FALLBACK_RATES_TO_TWD };
        banner.className = 'api-status warn'; txt.textContent = `離線備援匯率 (${e.message})`;
      }
      renderCompare();
    }
    async function lookupBarcode() {
      const code = document.getElementById('barcodeInput').value.trim(), out = document.getElementById('barcodeResult');
      if (!code) { showToast('請輸入條碼'); return; }
      out.textContent = '查詢中...';
      try {
        const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`);
        const data = await res.json();
        if (data.status !== 1 || !data.product) { out.textContent = '查無條碼資料'; return; }
        const name = data.product.product_name_zh || data.product.product_name || '未知商品';
        document.getElementById('cmpName').value = name;
        if (data.product.product_quantity) document.getElementById('cmpQty').value = data.product.product_quantity;
        out.textContent = `✅ 找到：${name}`;
      } catch { out.textContent = '離線或 API 無法連線'; }
    }
    function addCompareItem() {
      const name = document.getElementById('cmpName').value.trim() || `品項 ${compareItems.length + 1}`;
      const price = parseFloat(document.getElementById('cmpPrice').value), currency = document.getElementById('cmpCurrency').value;
      const qty = parseFloat(document.getElementById('cmpQty').value), unit = document.getElementById('cmpUnit').value;
      if (!(price > 0) || !(qty > 0)) { showToast('請輸入售價與容量'); return; }
      compareItems.push({ id: String(Date.now()), name, price, currency, qty, unit });
      localStorage.setItem(STORE_COMPARE, JSON.stringify(compareItems)); syncMetaToCloud();
      document.getElementById('cmpName').value = ''; document.getElementById('cmpPrice').value = ''; document.getElementById('cmpQty').value = '';
      renderCompare();
    }
    function removeCompareItem(id) { compareItems = compareItems.filter(i => i.id !== id); localStorage.setItem(STORE_COMPARE, JSON.stringify(compareItems)); syncMetaToCloud(); renderCompare(); }
    function clearCompareItems() { compareItems = []; localStorage.setItem(STORE_COMPARE, '[]'); syncMetaToCloud(); renderCompare(); }
    function adoptCompareToExpense(id) {
      const it = compareItems.find(i => i.id === id); if (!it) return;
      openQuickAdd('', 'expense'); kpExpr = String(Math.round(it.price * (liveRatesToTWD[it.currency] || 1)));
      document.getElementById('qaTitle').value = it.name; updateCalcDisplay();
    }
    function renderCompare() {
      const el = document.getElementById('compareResultList');
      if (!compareItems.length) { el.innerHTML = '<div class="empty-state">加入 2 項以上即可比價</div>'; return; }
      const enr = compareItems.map(it => {
        const twd = it.price * (liveRatesToTWD[it.currency] || 1), base = (it.unit === 'g' || it.unit === 'ml') ? 100 : 1;
        return { ...it, twd, base, up: (twd / it.qty) * base };
      }).sort((a, b) => a.up - b.up);
      const worst = enr[enr.length - 1].up;
      el.innerHTML = enr.map((it, idx) => `
        <div class="compare-item ${idx === 0 && enr.length > 1 ? 'best' : ''}">
          ${idx === 0 && enr.length > 1 ? `<span class="badge green" style="margin-bottom:4px">👑 最划算（省 ${Math.round(((worst - it.up)/worst)*100)}%）</span>` : ''}
          <div style="display:flex;justify-content:space-between;">
            <div><strong>${escapeHtml(it.name)}</strong><div style="font-size:11px;color:var(--text-sec)">${it.price} ${it.currency} · ${it.qty}${it.unit}</div></div>
            <div style="text-align:right"><strong>$${it.up.toFixed(2)}</strong><div style="font-size:10px;color:var(--text-sec)">每${it.base}${it.unit}</div></div>
          </div>
          <div class="btn-row" style="margin-top:8px;">
            <button class="btn btn-soft" style="min-height:32px;font-size:12px" onclick="adoptCompareToExpense('${it.id}')">帶入記帳</button>
            <button class="btn btn-gray" style="min-height:32px;font-size:12px;flex:0.4" onclick="removeCompareItem('${it.id}')">刪</button>
          </div>
        </div>`).join('');
    }

    function saveSplitState() { splitState.title = document.getElementById('splitTitle').value.trim() || '合購分攤'; localStorage.setItem(STORE_SPLIT, JSON.stringify(splitState)); syncMetaToCloud(); renderSplit(); }
    function addSplitMember() { const i = document.getElementById('newMemberInput'), n = i.value.trim(); if (!n || splitState.members.includes(n)) return; splitState.members.push(n); i.value = ''; saveSplitState(); }
    function removeSplitMember(n) { if (splitState.members.length <= 2) return; splitState.members = splitState.members.filter(m => m !== n); splitState.items = splitState.items.filter(it => it.payer !== n); splitState.items.forEach(it => it.sharedBy = it.sharedBy.filter(m => m !== n)); saveSplitState(); }
    function addSplitExpense() {
      const title = document.getElementById('splitItemName').value.trim() || '合購品項';
      const amount = parseFloat(document.getElementById('splitItemAmount').value), payer = document.getElementById('splitPayer').value;
      const checked = Array.from(document.querySelectorAll('input[name="splitPart"]:checked')).map(c => c.value);
      if (!(amount > 0) || !checked.length) { showToast('請輸入金額並勾選成員'); return; }
      splitState.items.push({ id: String(Date.now()), title, amount, payer, sharedBy: checked });
      document.getElementById('splitItemName').value = ''; document.getElementById('splitItemAmount').value = ''; saveSplitState();
    }
    function removeSplitItem(id) { splitState.items = splitState.items.filter(i => i.id !== id); saveSplitState(); }
    function computeSplitSettlement() {
      const bal = {}; let myShare = 0, total = 0; splitState.members.forEach(m => bal[m] = 0);
      splitState.items.forEach(it => {
        total += it.amount; if (bal[it.payer] !== undefined) bal[it.payer] += it.amount;
        const sh = it.amount / (it.sharedBy.length || 1);
        it.sharedBy.forEach(m => { if (bal[m] !== undefined) bal[m] -= sh; if (m === '我') myShare += sh; });
      });
      const d = [], c = [];
      Object.entries(bal).forEach(([n, b]) => { if (b < -0.5) d.push({ n, a: -b }); else if (b > 0.5) c.push({ n, a: b }); });
      const trf = []; let i = 0, j = 0;
      while (i < d.length && j < c.length) {
        const pay = Math.min(d[i].a, c[j].a); trf.push({ from: d[i].n, to: c[j].n, amt: Math.round(pay) });
        d[i].a -= pay; c[j].a -= pay; if (d[i].a < 0.5) i++; if (c[j].a < 0.5) j++;
      }
      return { total, trf, myShare: Math.round(myShare) };
    }
    function renderSplit() {
      document.getElementById('splitTitle').value = splitState.title;
      document.getElementById('memberChips').innerHTML = splitState.members.map(m => `<span class="member-tag">${escapeHtml(m)} <button onclick="removeSplitMember('${escapeHtml(m)}')">×</button></span>`).join('');
      const ps = document.getElementById('splitPayer'), prev = ps.value;
      ps.innerHTML = splitState.members.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
      if (splitState.members.includes(prev)) ps.value = prev;
      document.getElementById('splitParticipants').innerHTML = splitState.members.map(m => `<label style="display:inline-flex;align-items:center;gap:4px;background:var(--bg-sub);padding:5px 9px;border-radius:9px;font-size:12px;"><input type="checkbox" name="splitPart" value="${escapeHtml(m)}" checked style="width:auto;margin:0;accent-color:var(--accent);" /> ${escapeHtml(m)}</label>`).join('');
      document.getElementById('splitExpenseList').innerHTML = splitState.items.map(it => `<div class="tx-row" style="padding:8px 0;cursor:default"><div class="tx-body"><div class="tx-title">${escapeHtml(it.title)} · ${fmtMoney(it.amount)}</div><div class="tx-sub">${escapeHtml(it.payer)} 先付</div></div><button class="mini-btn del" onclick="removeSplitItem('${it.id}')">刪</button></div>`).join('');
      const { total, trf } = computeSplitSettlement(), bn = document.getElementById('splitBankNote').value.trim();
      const lines = [`🧾 【${splitState.title}】分帳結算`, `總金額：${fmtMoneyRaw(total)}`, ''];
      trf.forEach(t => lines.push(`• ${t.from} ➜ ${t.to}：${fmtMoneyRaw(t.amt)}`));
      if (!trf.length) lines.push('• 目前已結清');
      if (bn) lines.push('', `🏦 收款：${bn}`);
      document.getElementById('lineSummaryText').textContent = lines.join('\n');
    }
    async function copyLineSummary() { try { await navigator.clipboard.writeText(document.getElementById('lineSummaryText').textContent); } catch {} showToast('已複製 LINE 文案'); }
    function recordMySplitShare() {
      const { myShare } = computeSplitSettlement(); if (myShare <= 0) { showToast('無個人分攤金額'); return; }
      openQuickAdd('', 'expense'); kpExpr = String(myShare); qaCategory = '其他'; qaSubcat = '合購分攤';
      document.getElementById('qaTitle').value = `${splitState.title}（我的分攤）`; renderQaCategories(); updateCalcDisplay();
    }

    function compressImageFile(file, cb) {
      const r = new FileReader();
      r.onload = e => {
        const img = new Image();
        img.onload = () => {
          const s = Math.min(1, 600 / img.width), cv = document.createElement('canvas');
          cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          cb(cv.toDataURL('image/jpeg', 0.55));
        };
        img.src = e.target.result;
      };
      r.readAsDataURL(file);
    }
    function syncModalPhotoPreview() {
      const p = document.getElementById('qaPhotoPreview'), b = document.getElementById('qaRemovePhotoBtn');
      if (modalPhotoDataUrl) { p.src = modalPhotoDataUrl; p.style.display = 'block'; b.style.display = 'block'; }
      else { p.style.display = 'none'; b.style.display = 'none'; }
    }
    function handlePhotoUpload(ev) { const f = ev.target.files[0]; if (f) compressImageFile(f, u => { modalPhotoDataUrl = u; syncModalPhotoPreview(); updateQaMoreBadge(); }); }
    function removeModalPhoto() { modalPhotoDataUrl = ''; document.getElementById('qaPhotoInput').value = ''; syncModalPhotoPreview(); updateQaMoreBadge(); }
    function handleQuickCamera(ev) {
      const f = ev.target.files[0]; if (!f) return;
      compressImageFile(f, u => { openQuickAdd('', 'expense'); modalPhotoDataUrl = u; document.getElementById('qaExtrasBox').style.display = 'block'; syncModalPhotoPreview(); updateQaMoreBadge(); showToast('收據已載入'); });
      ev.target.value = '';
    }
    function renderReceipts() {
      const list = transactions.filter(t => t.photo);
      document.getElementById('receiptCount').textContent = `${list.length} 張`;
      const statEl = document.getElementById('receiptDbStatBar');
      if (statEl && window.ReceiptDB && ReceiptDB.getStats) {
        const st = ReceiptDB.getStats();
        statEl.innerHTML = `🗄️ <strong>IndexedDB 獨立收據庫</strong>：已快取 <strong>${st.count}</strong> 張（約 ${st.approxKB} KB · 不佔用 localStorage 5MB 上限）`;
      }
      document.getElementById('receiptGallery').innerHTML = !list.length ? '<div class="empty-state">尚無收據照片</div>' :
        `<div class="receipt-grid">` + list.map(t => {
          const src = (window.ReceiptDB && ReceiptDB.getSync) ? ReceiptDB.getSync(t) : (t.photo || '');
          const imgHtml = src ? `<img src="${src}" loading="lazy" alt="收據" />` : `<div style="height:110px;display:flex;align-items:center;justify-content:center;background:var(--bg-sub);color:var(--text-muted);font-size:12px;">📷 載入中...</div>`;
          return `<div class="receipt-card" onclick="openQuickAdd('${t.id}')">${imgHtml}<div class="receipt-card-info"><div style="font-weight:700">${escapeHtml(t.title)}</div><div style="color:var(--text-sec)">${t.date} · ${fmtMoney(t.amount)}</div></div></div>`;
        }).join('') + `</div>`;
    }
    // ==================== DEBTS / REIMBURSEMENT TRACKER (v16) ====================
    function setDebtFormDir(dir) {
      debtFormDir = dir;
      document.getElementById('debtDirLend').classList.toggle('active', dir === 'lend');
      document.getElementById('debtDirBorrow').classList.toggle('active', dir === 'borrow');
    }

    function setDebtListFilter(mode) {
      debtListFilter = mode;
      document.getElementById('debtTabActive').classList.toggle('active', mode === 'active');
      document.getElementById('debtTabSettled').classList.toggle('active', mode === 'settled');
      renderDebts();
    }

    function setDebtPersonFilter(name) {
      debtPersonFilter = name;
      renderDebts();
    }

    function addDebtRecord() {
      const person = (document.getElementById('debtPersonInput').value || '').trim();
      const amount = parseFloat(document.getElementById('debtAmountInput').value);
      const title = (document.getElementById('debtTitleInput').value || '').trim() || (debtFormDir === 'lend' ? '代墊款項' : '借款');
      const date = document.getElementById('debtDateInput').value || todayStr();
      const accId = document.getElementById('debtAccountSelect').value || '';
      if (!person) { showToast('請輸入對象姓名'); return; }
      if (!(amount > 0)) { showToast('請輸入大於 0 的金額'); return; }

      const rec = {
        id: 'debt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        direction: debtFormDir,
        person,
        title,
        amount: Math.round(amount),
        date,
        accountId: accId,
        settled: false,
        settledAt: '',
        createdAt: Date.now()
      };
      debts.unshift(rec);

      // Optionally create paired ledger transaction if user chose a linked bank/cash account
      if (accId) {
        const isLend = debtFormDir === 'lend';
        const tx = {
          id: 'dtx_' + Date.now(),
          type: isLend ? 'expense' : 'income',
          amount: Math.round(amount),
          category: isLend ? '其他' : '其他收入',
          subcat: isLend ? '合購分攤' : '其他入帳',
          title: `${isLend ? '代墊/借給' : '向'}${person}：${title}`,
          accountId: accId,
          date,
          status: 'confirmed',
          tags: ['借還款'],
          note: `人頭帳本連動（對象：${person}）`,
          photo: '',
          updatedAt: Date.now()
        };
        transactions.unshift(tx);
        syncTxUpsertToCloud(tx);
      }

      document.getElementById('debtPersonInput').value = '';
      document.getElementById('debtAmountInput').value = '';
      document.getElementById('debtTitleInput').value = '';
      saveAllData(true);
      renderAll();
      showToast(`✅ 已記錄「${person}」${debtFormDir === 'lend' ? '欠我' : '我欠'} ${fmtMoneyRaw(amount)}`);
    }

    function settleDebtRecord(id) {
      const rec = debts.find(d => d.id === id);
      if (!rec) return;
      const isLend = rec.direction === 'lend';
      const defaultAcc = accounts.find(a => a.id === rec.accountId) || accounts.find(a => a.group === 'bank') || accounts[0];
      const msg = isLend
        ? `確認「${rec.person}」已歸還 ${fmtMoneyRaw(rec.amount)}（${rec.title}）？\n\n按「確定」結清並自動入帳到【${defaultAcc.name}】；若不想自動記帳請先按取消再點右側刪除。`
        : `確認已還給「${rec.person}」${fmtMoneyRaw(rec.amount)}（${rec.title}）？\n\n按「確定」結清並從【${defaultAcc.name}】記一筆還款支出。`;
      if (!confirm(msg)) return;

      rec.settled = true;
      rec.settledAt = todayStr();

      const tx = {
        id: 'dsettle_' + Date.now(),
        type: isLend ? 'income' : 'expense',
        amount: Number(rec.amount),
        category: isLend ? '代墊收回' : '其他',
        subcat: isLend ? '合購收款' : '合購分攤',
        title: isLend ? `${rec.person} 還款（${rec.title}）` : `還款給 ${rec.person}（${rec.title}）`,
        accountId: defaultAcc.id,
        date: todayStr(),
        status: 'confirmed',
        tags: ['借還款'],
        note: '人頭帳本一鍵結清',
        photo: '',
        updatedAt: Date.now()
      };
      transactions.unshift(tx);
      syncTxUpsertToCloud(tx);
      saveAllData(true);
      renderAll();
      showToast(`🎉 已結清「${rec.person}」${fmtMoneyRaw(rec.amount)} 並同步入帳！`);
    }

    function deleteDebtRecord(id) {
      if (!confirm('確定刪除此筆借還款紀錄？')) return;
      debts = debts.filter(d => d.id !== id);
      saveAllData(true);
      renderAll();
      showToast('已刪除借還款紀錄');
    }

    function renderDebts() {
      const sel = document.getElementById('debtAccountSelect');
      if (sel) {
        const prev = sel.value;
        sel.innerHTML = `<option value="">僅記錄追蹤（不動用帳戶餘額）</option>` +
          accounts.map(a => `<option value="${a.id}">${GROUP_META[a.group].emoji} 同步記帳到 ${escapeHtml(a.name)}</option>`).join('');
        if (prev) sel.value = prev;
      }
      const dInp = document.getElementById('debtDateInput');
      if (dInp && !dInp.value) dInp.value = todayStr();

      const active = debts.filter(d => !d.settled);
      const owedToMe = active.filter(d => d.direction === 'lend').reduce((s, d) => s + Number(d.amount || 0), 0);
      const iOwe = active.filter(d => d.direction === 'borrow').reduce((s, d) => s + Number(d.amount || 0), 0);
      const net = owedToMe - iOwe;

      const bdg = document.getElementById('debtActiveCountBadge');
      if (bdg) bdg.textContent = `${active.length} 筆進行中`;
      const elO = document.getElementById('debtOwedToMeVal'); if (elO) elO.textContent = fmtMoney(owedToMe);
      const elI = document.getElementById('debtIOweVal'); if (elI) elI.textContent = fmtMoney(iOwe);
      const elN = document.getElementById('debtNetVal');
      if (elN) { elN.textContent = fmtMoney(net, true); elN.style.color = net >= 0 ? '#6EE7B7' : '#FDA4AF'; }

      const pool = debtListFilter === 'active' ? active : debts.filter(d => d.settled);
      const personTotals = {};
      pool.forEach(d => {
        const sign = d.direction === 'lend' ? 1 : -1;
        personTotals[d.person] = (personTotals[d.person] || 0) + sign * Number(d.amount || 0);
      });
      const people = Object.keys(personTotals);
      if (debtPersonFilter !== '全部' && !people.includes(debtPersonFilter)) debtPersonFilter = '全部';

      const chipsEl = document.getElementById('debtPersonChips');
      if (chipsEl) {
        chipsEl.innerHTML = people.length
          ? `<button type="button" class="chip ${debtPersonFilter === '全部' ? 'active' : ''}" onclick="setDebtPersonFilter('全部')">全部對象 (${pool.length})</button>` +
            people.map(p => `<button type="button" class="chip ${debtPersonFilter === p ? 'active' : ''}" onclick="setDebtPersonFilter('${escapeHtml(p)}')">${escapeHtml(p)} (${fmtMoney(personTotals[p], true)})</button>`).join('')
          : '';
      }

      const filtered = debtPersonFilter === '全部' ? pool : pool.filter(d => d.person === debtPersonFilter);
      const box = document.getElementById('debtListContainer');
      if (!box) return;
      if (!filtered.length) {
        box.innerHTML = `<div class="empty-state">${debtListFilter === 'active' ? '目前沒有未結清的借還款項目 🎉' : '尚無已結清紀錄'}</div>`;
        return;
      }
      box.innerHTML = filtered.map(d => {
        const isLend = d.direction === 'lend';
        const avBg = isLend ? 'var(--income-soft)' : 'var(--expense-soft)';
        const avCol = isLend ? 'var(--income)' : 'var(--expense)';
        const initial = (d.person || '?').slice(0, 1);
        return `
          <div class="debt-row">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
              <div class="debt-avatar" style="background:${avBg};color:${avCol}">${escapeHtml(initial)}</div>
              <div style="min-width:0;flex:1;">
                <div style="font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${escapeHtml(d.person)} <span style="font-weight:500;color:var(--text-sec);font-size:12px;">· ${escapeHtml(d.title)}</span>
                </div>
                <div style="font-size:11px;color:var(--text-sec);margin-top:2px;">
                  ${d.date} · <span class="badge ${isLend ? 'green' : 'red'}">${isLend ? '對方欠我' : '我欠對方'}</span>
                  ${d.settled ? `<span class="badge blue" style="margin-left:4px;">已於 ${d.settledAt} 結清</span>` : ''}
                </div>
              </div>
            </div>
            <div style="text-align:right;flex-shrink:0;">
              <div style="font-size:15px;font-weight:800;color:${avCol};font-variant-numeric:tabular-nums;">${isLend ? '+' : '-'}${fmtMoney(d.amount)}</div>
              <div style="display:flex;gap:4px;justify-content:flex-end;margin-top:4px;">
                ${!d.settled ? `<button type="button" class="mini-btn ok" onclick="settleDebtRecord('${d.id}')">✓ 結清</button>` : ''}
                <button type="button" class="mini-btn del" onclick="deleteDebtRecord('${d.id}')">刪</button>
              </div>
            </div>
          </div>`;
      }).join('');
    }

    // ==================== MOBILE CARRIER BARCODE (CODE-39 SVG) ====================
    const CODE39_MAP = {
      '0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw',
      '5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn',
      'A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn',
      'F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn',
      'K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn',
      'P':'nnwnwnnwn','Q':'nnnnnnwww','R':'wnnnnnwwn','S':'nnwnnnwwn','T':'nnnnwnwwn',
      'U':'wwnnnnnnw','V':'nwwnnnnnw','W':'wwwnnnnnn','X':'nwnnwnnnw','Y':'wwnnwnnnn',
      'Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnnwnn',' ':'nwwnnnwnn','/':'nwnwnnnwn',
      '+':'nwnnnwnwn','*':'nwnnwnwnn'
    };

    function renderCode39Svg(code) {
      const full = '*' + String(code || '').toUpperCase() + '*';
      let x = 10;
      const rects = [];
      for (const ch of full) {
        const pat = CODE39_MAP[ch];
        if (!pat) continue;
        for (let i = 0; i < pat.length; i++) {
          const w = pat[i] === 'w' ? 3 : 1.2;
          if (i % 2 === 0) rects.push(`<rect x="${x.toFixed(1)}" y="0" width="${w}" height="68" fill="#111827"/>`);
          x += w;
        }
        x += 1.4;
      }
      const totalW = Math.ceil(x + 10);
      return `<svg viewBox="0 0 ${totalW} 68" width="100%" height="68" preserveAspectRatio="xMidYMid meet">${rects.join('')}</svg>`;
    }

    function openCarrierModal() {
      const code = settings.carrierCode || '';
      document.getElementById('carrierCodeInput').value = code;
      updateCarrierModalDisplay(code);
      document.getElementById('carrierModal').classList.add('open');
    }
    function closeCarrierModal() { document.getElementById('carrierModal').classList.remove('open'); }
    function updateCarrierModalDisplay(code) {
      const disp = document.getElementById('carrierBarcodeDisplay');
      if (code && /^\/[0-9A-Z.+\-]{7}$/.test(code)) {
        disp.style.display = 'block';
        document.getElementById('carrierSvgWrap').innerHTML = renderCode39Svg(code);
        document.getElementById('carrierCodeLabel').textContent = code;
      } else {
        disp.style.display = 'none';
      }
    }
    function saveCarrierCode() {
      const raw = (document.getElementById('carrierCodeInput').value || '').trim().toUpperCase();
      if (!/^\/[0-9A-Z.+\-]{7}$/.test(raw)) {
        showToast('載具格式需為「/」開頭加 7 碼英數（共 8 碼）');
        return;
      }
      settings.carrierCode = raw;
      saveAllData(true);
      updateCarrierModalDisplay(raw);
      renderMoreMenuStatuses();
      showToast(`✅ 已儲存載具 ${raw}`);
    }
    function clearCarrierCode() {
      settings.carrierCode = '';
      document.getElementById('carrierCodeInput').value = '';
      saveAllData(true);
      updateCarrierModalDisplay('');
      renderMoreMenuStatuses();
      showToast('已清除載具設定');
    }

    // ==================== v17 MULTI-BRAND PAINLESS MIGRATION ENGINE ====================
    const MIGRATE_BRANDS = [
      { id: 'moze',       name: 'MOZE 3.0',      hint: 'iOS 主力',   guide: '<strong>MOZE 3.0 匯出方式</strong>：開啟帳戶／專案／統計報表 → 右上角選單 → <strong>匯出 CSV</strong>（官方說明指出匯出不含分期關聯、發票號碼與圖片，純文字明細皆可搬家；搬完若有未到期分期可再補建）。' },
      { id: 'andromoney', name: 'AndroMoney',    hint: '跨平台經典', guide: '<strong>AndroMoney 匯出方式</strong>：左上角三條線選單 → <strong>匯出 / 備份 → 匯出 CSV 檔</strong>（可先存到 iCloud／Google 雲端硬碟再選檔，系統自動處理 Big5／UTF-8 編碼）。' },
      { id: 'cwmoney',    name: 'CWMoney',       hint: '台灣老牌',   guide: '<strong>CWMoney 匯出方式</strong>：功能選單 → <strong>資料匯出 → 匯出 CSV / Excel</strong>（VIP / Pro 可匯出 CSV；匯出的 .csv 或 .xls 表格都能直接丟進來）。' },
      { id: 'tiantian',   name: '天天記帳',      hint: '免費高人氣', guide: '<strong>天天記帳匯出方式</strong>：設定 → <strong>備份 → 傳出資料（Excel / CSV）</strong>，寄至信箱存檔到手機後直接選取上傳。' },
      { id: 'moneybook',  name: '麻布記帳',      hint: '網銀同步',   guide: '<strong>麻布記帳（Moneybook）匯出方式</strong>：進階版匯出交易明細 CSV 檔後直接選取，系統會自動對齊帳戶名稱、金額與收支類型。' },
      { id: 'generic',    name: '簡單/其他Excel', hint: '萬用通用',   guide: '<strong>通用搬家模式</strong>：任何 App（如簡單記帳、Ahorro、Money Manager、Google 試算表／Excel）匯出的 CSV 或 TSV 檔都支援，匯入後可直接微調欄位對應。' }
    ];

    let migSelectedBrand = 'moze';
    let migRawHeaders = [];
    let migRawRows = [];
    let migParsedPlan = { txs: [], newAccounts: [], newCategories: [], skippedDup: 0, expCnt: 0, incCnt: 0, trfCnt: 0 };
    let isMigratingNow = false;

    function renderMigrateBrandGrid() {
      const grid = document.getElementById('migBrandGrid');
      const guide = document.getElementById('migBrandGuide');
      if (!grid || !guide) return;
      grid.innerHTML = MIGRATE_BRANDS.map(b => `
        <button type="button" class="mig-brand-card ${migSelectedBrand === b.id ? 'active' : ''}" onclick="selectMigrateBrand('${b.id}')">
          <div class="mig-brand-name">${b.name}</div>
          <div class="mig-brand-hint">${b.hint}</div>
        </button>`).join('');
      const cur = MIGRATE_BRANDS.find(b => b.id === migSelectedBrand) || MIGRATE_BRANDS[0];
      guide.innerHTML = cur.guide;
    }

    function selectMigrateBrand(id) {
      migSelectedBrand = id;
      renderMigrateBrandGrid();
    }

    function detectMigrateBrand(headers) {
      const h = headers.map(x => String(x || '').replace(/\s+/g, '').toLowerCase());
      const has = re => h.some(col => re.test(col));
      if (has(/主類別|recordtype/) && has(/子類別/) && (has(/記錄類型|紀錄類型|幣別|名稱/) || has(/帳戶|account/))) return 'MOZE 3.0';
      if (has(/income\/expense/) || (has(/account/) && has(/subcategory/) && has(/note/))) return '天天記帳 / Money Manager';
      if (has(/收款/) && has(/付款/)) return 'AndroMoney';
      if (has(/i_money|i_date|帳本/)) return 'CWMoney';
      if (has(/帳戶/) && has(/類別|分類/) && has(/專案|店家|商家|備註/)) return '麻布 / 通用中文格式';
      if (has(/金額|money|amount/) && has(/日期|date/)) return '通用 CSV / Excel 格式';
      return '自訂欄位格式';
    }

    function autoPickMigCol(headers, patterns, excludeIndices = []) {
      for (const re of patterns) {
        const idx = headers.findIndex((h, i) => !excludeIndices.includes(i) && re.test(String(h || '').replace(/\s+/g, '')));
        if (idx >= 0) return idx;
      }
      return -1;
    }

    function populateMigSelect(id, headers, selectedIdx, allowEmpty = true) {
      const sel = document.getElementById(id);
      if (!sel) return;
      let opts = allowEmpty ? `<option value="-1">（不使用）</option>` : '';
      opts += headers.map((h, i) => `<option value="${i}">[第${i + 1}欄] ${escapeHtml(String(h || '空白欄').slice(0, 22))}</option>`).join('');
      sel.innerHTML = opts;
      sel.value = String(selectedIdx);
    }

    async function handleMigrateFileSelect(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const buf = await file.arrayBuffer();
        const text = decodeBankCsvText(buf);
        let tableLines = [];

        if (/<table[\s>]|<tr[\s>]/i.test(text)) {
          const doc = new DOMParser().parseFromString(text, 'text/html');
          doc.querySelectorAll('tr').forEach(tr => {
            if (tr.querySelector('table')) return;
            const cells = Array.from(tr.children)
              .filter(el => el.tagName === 'TD' || el.tagName === 'TH')
              .map(td => td.textContent.replace(/\s+/g, ' ').trim());
            if (cells.some(Boolean)) tableLines.push(cells);
          });
        } else {
          const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
          tableLines = lines.map(l => {
            const tabCount = (l.match(/\t/g) || []).length;
            const commaCount = (l.match(/,/g) || []).length;
            return tabCount > commaCount ? l.split('\t').map(s => s.trim().replace(/^"|"$/g, '')) : parseCsvLine(l);
          });
        }

        if (tableLines.length < 2) {
          showToast('檔案資料列過少，請確認是明細匯出檔');
          return;
        }

        let headerIdx = 0;
        for (let i = 0; i < Math.min(20, tableLines.length); i++) {
          const joined = tableLines[i].join(' ');
          if (/日期|date|i_date|時間|time/i.test(joined) && /金額|支出|收入|amount|money|price|i_money/i.test(joined)) {
            headerIdx = i;
            break;
          }
        }

        migRawHeaders = tableLines[headerIdx].map(h => String(h || '').trim());
        migRawRows = tableLines.slice(headerIdx + 1).filter(r => r.some(c => String(c || '').trim() !== ''));

        const brandLabel = detectMigrateBrand(migRawHeaders);
        document.getElementById('migDetectedBrandBadge').textContent = `偵測：${brandLabel}`;

        const idxDate   = autoPickMigCol(migRawHeaders, [/^日期$/i, /交易日|記帳日|消費日|日期|i_date|date/i]);
        const idxType   = autoPickMigCol(migRawHeaders, [/記錄類型|紀錄類型|收支類型|收支別|類型|類別屬性|income\/expense|recordtype|^type$/i]);
        const idxInc    = autoPickMigCol(migRawHeaders, [/^收入$|^存入$|^收入金額$|^credit$|^income$/i]);
        const idxAmount = autoPickMigCol(migRawHeaders, [/^金額$|^金額\(.*?\)$|^支出金額$|^支出$|^提款$|^扣款$|i_money|amount|money|debit/i], [idxInc]);
        const idxCat    = autoPickMigCol(migRawHeaders, [/^主類別$|^分類$|^類別$|^大分類$|^category$/i, /主分類|大類|分類|類別|category/i]);
        const idxSub    = autoPickMigCol(migRawHeaders, [/^子類別$|^子分類$|^次分類$|^細項$|^subcategory$/i, /子類|子分|細項|sub/i]);
        const idxAcc    = autoPickMigCol(migRawHeaders, [/^轉出帳戶$|^付款$|^付款方式$|^帳戶$|^帳號$|^account$/i, /帳戶|付款|錢包|account/i]);
        const idxToAcc  = autoPickMigCol(migRawHeaders, [/^轉入帳戶$|^收款$|^收款帳戶$|^toaccount$/i, /轉入|收款/i], [idxAcc]);
        const idxTitle  = autoPickMigCol(migRawHeaders, [/^名稱$|^品項$|^摘要$|^店家$|^商店$|^備註$|^說明$|^note$|^memo$|^title$|^desc/i, /名稱|品項|備註|說明|摘要|note|memo/i]);
        const idxTags   = autoPickMigCol(migRawHeaders, [/標籤|專案|tag|project/i]);

        populateMigSelect('migColDate', migRawHeaders, idxDate, false);
        populateMigSelect('migColAmount', migRawHeaders, idxAmount, false);
        populateMigSelect('migColType', migRawHeaders, idxType, true);
        populateMigSelect('migColIncome', migRawHeaders, idxInc, true);
        populateMigSelect('migColCategory', migRawHeaders, idxCat, true);
        populateMigSelect('migColSubcat', migRawHeaders, idxSub, true);
        populateMigSelect('migColAccount', migRawHeaders, idxAcc, true);
        populateMigSelect('migColToAccount', migRawHeaders, idxToAcc, true);
        populateMigSelect('migColTitle', migRawHeaders, idxTitle, true);
        populateMigSelect('migColTags', migRawHeaders, idxTags, true);

        document.getElementById('migMapperCard').style.display = 'block';
        document.getElementById('migPreviewCard').style.display = 'block';
        refreshMigratePreview();
        showToast(`✅ 已讀取 ${migRawRows.length} 列（${brandLabel}）`);
      } catch (err) {
        showToast('讀取檔案失敗：' + (err.message || err));
      }
    }

    function normalizeMigrateDate(raw) {
      const s = String(raw || '').trim();
      if (!s) return '';
      const m = s.match(/(\d{3,4})[\/\-\.年](\d{1,2})[\/\-\.月](\d{1,2})/);
      if (m) {
        let y = parseInt(m[1], 10); if (y < 200) y += 1911;
        return `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
      }
      const d8 = s.match(/^(\d{4})(\d{2})(\d{2})/);
      if (d8) return `${d8[1]}-${d8[2]}-${d8[3]}`;
      const d7 = s.match(/^(\d{3})(\d{2})(\d{2})/);
      if (d7) return `${parseInt(d7[1], 10) + 1911}-${d7[2]}-${d7[3]}`;
      return '';
    }

    function inferMigrateType(typeRaw, rawExp, rawInc, titleRaw, hasToAcc) {
      const t = String(typeRaw || '').trim().toLowerCase();
      if (hasToAcc || /轉帳|transfer|繳費|儲值|還款/i.test(t)) return 'transfer';
      if (/收入|存入|進帳|income|in\b|refund|退|利息/i.test(t)) return 'income';
      if (/支出|消費|扣款|expense|out\b|spend/i.test(t)) return 'expense';
      if (rawInc > 0 && rawExp === 0) return 'income';
      if (rawExp > 0 && /薪資|獎金|配息|現金回饋|退款|入帳/.test(titleRaw) && !t) return 'income';
      return 'expense';
    }

    function guessMigrateEmoji(catName, type) {
      const n = String(catName || '');
      if (type === 'income') {
        if (/薪|工資/.test(n)) return '💼';
        if (/獎|零用|紅包/.test(n)) return '🧧';
        if (/股|息|投|利|回饋/.test(n)) return '📈';
        if (/代墊|分攤|還/.test(n)) return '🤝';
        return '💰';
      }
      if (/食|餐|喝|飲|咖啡|吃|早餐|午餐|晚餐/.test(n)) return '🍔';
      if (/交|油|車|機|捷運|公車|高鐵|停車/.test(n)) return '🛵';
      if (/日用|超市|全聯|生活|採買/.test(n)) return '🛒';
      if (/貓|狗|寵/.test(n)) return '🐱';
      if (/娛|遊戲|電影|旅|玩|串流/.test(n)) return '🎮';
      if (/3c|電子|手機|電腦|軟體/i.test(n)) return '💻';
      if (/購|衣|服|鞋|網購|美妝|禮/.test(n)) return '🛍️';
      if (/居|房|租|電|水|網|通訊/.test(n)) return '🏠';
      if (/醫|藥|保|健|看診|牙/.test(n)) return '💊';
      if (/學|書|課|教/.test(n)) return '📚';
      return '📦';
    }

    function refreshMigratePreview() {
      if (!migRawRows.length) return;
      const gCol = id => parseInt(document.getElementById(id).value, 10);
      const cDate = gCol('migColDate');
      const cAmt  = gCol('migColAmount');
      const cType = gCol('migColType');
      const cInc  = gCol('migColIncome');
      const cCat  = gCol('migColCategory');
      const cSub  = gCol('migColSubcat');
      const cAcc  = gCol('migColAccount');
      const cTo   = gCol('migColToAccount');
      const cTit  = gCol('migColTitle');
      const cTag  = gCol('migColTags');

      const optCreateAcc = document.getElementById('migOptCreateAcc').checked;
      const optCreateCat = document.getElementById('migOptCreateCat').checked;
      const optDedup     = document.getElementById('migOptDedup').checked;

      const fallbackAcc = accounts[0] || { id: 'acc_bank1', name: '主力銀行帳戶' };
      const existingAccByName = new Map(accounts.map(a => [String(a.name || '').trim().toLowerCase(), a]));
      const existingExpCats = new Map(getAllCats('expense').map(c => [c.id, new Set(c.subs || [])]));
      const existingIncCats = new Map(getAllCats('income').map(c => [c.id, new Set(c.subs || [])]));

      const existingIds = new Set(transactions.map(t => t.id));
      const existingSigs = new Set(transactions.map(t => `${t.date}|${t.type}|${Math.round(Number(t.amount || 0))}|${String(t.title || '').trim().toLowerCase()}`));

      const newAccNames = new Map();
      const newCatMap = new Map();
      const occCounter = {};
      const parsedTxs = [];
      let skippedDup = 0, expCnt = 0, incCnt = 0, trfCnt = 0;

      const registerAcc = nameRaw => {
        const clean = String(nameRaw || '').trim();
        if (!clean) return fallbackAcc.name;
        const low = clean.toLowerCase();
        if (existingAccByName.has(low)) return existingAccByName.get(low).name;
        if (optCreateAcc) {
          if (!newAccNames.has(low)) newAccNames.set(low, clean);
          return clean;
        }
        return fallbackAcc.name;
      };

      const registerCat = (type, catRaw, subRaw) => {
        if (type === 'transfer') return;
        const catClean = String(catRaw || '').trim();
        if (!catClean) return;
        const subClean = String(subRaw || '').trim();
        const catMap = type === 'income' ? existingIncCats : existingExpCats;
        const existsCat = catMap.has(catClean);
        const existsSub = existsCat && (!subClean || catMap.get(catClean).has(subClean));
        if (optCreateCat && (!existsCat || !existsSub)) {
          const key = `${type}:${catClean}`;
          if (!newCatMap.has(key)) newCatMap.set(key, { type, name: catClean, subs: new Set() });
          if (subClean) newCatMap.get(key).subs.add(subClean);
        }
      };

      migRawRows.forEach(cols => {
        if (cDate < 0) return;
        const date = normalizeMigrateDate(cols[cDate]);
        if (!date) return;

        const rawAmtNum = cAmt >= 0 ? parseMoneyValue(cols[cAmt]) : 0;
        const rawIncNum = cInc >= 0 ? parseMoneyValue(cols[cInc]) : 0;
        const amount = Math.abs(rawIncNum > 0 && rawAmtNum === 0 ? rawIncNum : rawAmtNum);
        if (!(amount > 0)) return;

        const typeRaw = cType >= 0 ? cols[cType] : '';
        const titleRaw = cTit >= 0 ? String(cols[cTit] || '').trim() : '';
        const accNameRaw = cAcc >= 0 ? String(cols[cAcc] || '').trim() : '';
        const toAccRaw = cTo >= 0 ? String(cols[cTo] || '').trim() : '';
        const hasDistinctTo = !!(toAccRaw && toAccRaw !== accNameRaw);

        let type = inferMigrateType(typeRaw, Math.abs(rawAmtNum), Math.abs(rawIncNum), titleRaw, hasDistinctTo);
        if (cType < 0 && cInc < 0 && rawAmtNum < 0) type = 'expense';

        const catRaw = (cCat >= 0 ? String(cols[cCat] || '').trim() : '') || (type === 'income' ? '其他收入' : (type === 'transfer' ? '轉帳' : '其他'));
        const subRaw = cSub >= 0 ? String(cols[cSub] || '').trim() : '';
        const title = titleRaw || subRaw || catRaw || '搬家匯入明細';
        const tagsRaw = cTag >= 0 ? String(cols[cTag] || '').trim() : '';
        const tags = tagsRaw ? tagsRaw.split(/[,，、;\s#]+/).filter(Boolean).slice(0, 6) : [];

        const fromAccName = registerAcc(accNameRaw);
        const toAccName = type === 'transfer' ? registerAcc(toAccRaw || fallbackAcc.name) : '';
        if (type !== 'transfer') registerCat(type, catRaw, subRaw);

        const sigBase = `${date}|${type}|${Math.round(amount)}|${title.toLowerCase()}`;
        occCounter[sigBase] = (occCounter[sigBase] || 0) + 1;
        const detId = 'mig_' + stableStatementHash(`${sigBase}|${fromAccName}#${occCounter[sigBase]}`);

        if (optDedup && (existingIds.has(detId) || existingSigs.has(sigBase))) {
          skippedDup++;
          return;
        }

        if (type === 'income') incCnt++;
        else if (type === 'transfer') trfCnt++;
        else expCnt++;

        parsedTxs.push({
          id: detId,
          type,
          amount: Math.round(amount * 100) / 100,
          date,
          category: type === 'transfer' ? '轉帳' : catRaw,
          subcat: type === 'transfer' ? '' : subRaw,
          title: title.slice(0, 60),
          fromAccName,
          toAccName,
          tags,
          note: '從其他記帳 App 無痛搬家匯入'
        });
      });

      migParsedPlan = {
        txs: parsedTxs,
        newAccounts: Array.from(newAccNames.values()),
        newCategories: Array.from(newCatMap.values()).map(x => ({ ...x, subs: Array.from(x.subs) })),
        skippedDup, expCnt, incCnt, trfCnt
      };

      document.getElementById('migPreviewCountBadge').textContent = `將匯入 ${parsedTxs.length} 筆`;
      document.getElementById('migPreviewStats').innerHTML = `
        <div class="mig-stat-box"><div class="lbl">支出筆數</div><div class="val" style="color:var(--expense)">${expCnt}</div></div>
        <div class="mig-stat-box"><div class="lbl">收入筆數</div><div class="val" style="color:var(--income)">${incCnt}</div></div>
        <div class="mig-stat-box"><div class="lbl">轉帳筆數</div><div class="val" style="color:var(--transfer)">${trfCnt}</div></div>
        <div class="mig-stat-box"><div class="lbl">略過重複</div><div class="val" style="color:var(--amber)">${skippedDup}</div></div>`;

      const hintBox = document.getElementById('migNewAssetsHint');
      const parts = [];
      if (migParsedPlan.newAccounts.length) parts.push(`🏦 將自動建立 <strong>${migParsedPlan.newAccounts.length}</strong> 個帳戶：${migParsedPlan.newAccounts.map(escapeHtml).join('、')}`);
      if (migParsedPlan.newCategories.length) parts.push(`🏷️ 將自動補建 <strong>${migParsedPlan.newCategories.length}</strong> 個分類/子分類：${migParsedPlan.newCategories.slice(0, 6).map(c => escapeHtml(c.name)).join('、')}${migParsedPlan.newCategories.length > 6 ? ' 等' : ''}`);
      if (parts.length) {
        hintBox.style.display = 'block';
        hintBox.innerHTML = parts.join('<br>');
      } else {
        hintBox.style.display = 'none';
      }

      const prevEl = document.getElementById('migPreviewRows');
      if (!parsedTxs.length) {
        prevEl.innerHTML = '<div class="empty-state">目前條件下無新增明細（請確認欄位對應或取消勾選「略過重複」）</div>';
      } else {
        prevEl.innerHTML = parsedTxs.slice(0, 12).map(tx => `
          <div class="diff-row">
            <div style="flex:1;min-width:0;">
              <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(tx.title)}</div>
              <div style="font-size:10.5px;color:var(--text-sec);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${tx.date} · ${escapeHtml(tx.category)}${tx.subcat ? '/' + escapeHtml(tx.subcat) : ''} · ${escapeHtml(tx.fromAccName)}${tx.toAccName ? '➜' + escapeHtml(tx.toAccName) : ''}</div>
            </div>
            <strong style="white-space:nowrap;color:${tx.type === 'income' ? 'var(--income)' : (tx.type === 'transfer' ? 'var(--transfer)' : 'var(--expense)')}">${tx.type === 'income' ? '+' : (tx.type === 'expense' ? '-' : '')}${fmtMoneyRaw(tx.amount)}</strong>
          </div>`).join('') + (parsedTxs.length > 12 ? `<div style="text-align:center;font-size:11px;color:var(--text-sec);padding-top:6px;">… 還有 ${parsedTxs.length - 12} 筆待匯入</div>` : '');
      }

      const execBtn = document.getElementById('migExecuteBtn');
      if (execBtn) {
        execBtn.disabled = !parsedTxs.length;
        execBtn.textContent = parsedTxs.length ? `🚀 確認匯入 ${parsedTxs.length} 筆明細` : '無可匯入的明細';
      }
    }

    async function executeMigrationImport() {
      if (isMigratingNow || !migParsedPlan.txs.length) return;
      isMigratingNow = true;
      const btn = document.getElementById('migExecuteBtn');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ 正在搬家匯入中...'; }

      try {
        const accColorPool = ['#0D9488', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#0EA5E9', '#E11D48'];
        migParsedPlan.newAccounts.forEach((accName, idx) => {
          const isCredit = /信用卡|credit|卡$/i.test(accName) && !/簽帳|金融|debit/i.test(accName);
          const isCash = /現金|錢包|cash/i.test(accName);
          const isEwallet = /line|街口|悠遊|全支付|icash|支付/i.test(accName);
          accounts.push({
            id: 'acc_mig_' + stableStatementHash(accName),
            name: accName,
            group: isCredit ? 'credit' : (isCash ? 'cash' : (isEwallet ? 'ewallet' : 'bank')),
            initialBalance: 0,
            creditLimit: isCredit ? 50000 : 0,
            color: accColorPool[idx % accColorPool.length]
          });
        });

        migParsedPlan.newCategories.forEach((c, idx) => {
          upsertCustomCategory_(c.type, guessMigrateEmoji(c.name, c.type), c.name, CATEGORY_COLOR_PALETTE[(idx * 3) % CATEGORY_COLOR_PALETTE.length], c.subs);
        });

        const accLookup = new Map(accounts.map(a => [String(a.name || '').trim().toLowerCase(), a.id]));
        const fallbackId = accounts[0].id;
        const now = Date.now();
        const existingIdSet = new Set(transactions.map(t => t.id));
        const finalTxs = [];

        migParsedPlan.txs.forEach((pt, idx) => {
          if (existingIdSet.has(pt.id)) return;
          existingIdSet.add(pt.id);
          const fId = accLookup.get(String(pt.fromAccName || '').trim().toLowerCase()) || fallbackId;
          const tId = pt.toAccName ? (accLookup.get(String(pt.toAccName || '').trim().toLowerCase()) || fallbackId) : '';
          const obj = {
            id: pt.id,
            type: pt.type,
            amount: pt.amount,
            date: pt.date,
            category: pt.category,
            subcat: pt.subcat,
            title: pt.title,
            tags: pt.tags,
            status: 'confirmed',
            source: 'app_migrate',
            note: pt.note,
            photo: '',
            updatedAt: now + idx
          };
          if (pt.type === 'transfer') {
            obj.fromAccountId = fId;
            obj.toAccountId = (tId && tId !== fId) ? tId : (accounts.find(a => a.id !== fId)?.id || fId);
            obj.fee = 0;
          } else {
            obj.accountId = fId;
          }
          finalTxs.push(obj);
        });

        transactions = [...finalTxs, ...transactions];
        transactions.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (Number(b.updatedAt || 0) - Number(a.updatedAt || 0)));
        saveAllData(true);

        if (!suppressRemoteWrite && fbDb && cloudCfg && finalTxs.length) {
          const ref = getLedgerDocRef();
          for (let i = 0; i < finalTxs.length; i += 400) {
            const batch = fbDb.batch();
            finalTxs.slice(i, i + 400).forEach(tx => {
              batch.set(ref.collection('transactions').doc(tx.id), tx, { merge: true });
            });
            await batch.commit();
          }
          cloudLastSync = nowTimeStr();
          setCloudUI('connected');
        }

        const totalImported = finalTxs.length;
        const addedAccCnt = migParsedPlan.newAccounts.length;
        migRawRows = [];
        migParsedPlan = { txs: [], newAccounts: [], newCategories: [], skippedDup: 0, expCnt: 0, incCnt: 0, trfCnt: 0 };
        document.getElementById('migFileInput').value = '';
        document.getElementById('migMapperCard').style.display = 'none';
        document.getElementById('migPreviewCard').style.display = 'none';

        renderAll();
        showToast(`🎉 搬家完成！共匯入 ${totalImported} 筆${addedAccCnt ? '（含 ' + addedAccCnt + ' 個新帳戶）' : ''}`);
      } catch (err) {
        showToast('搬家匯入異常：' + (err.message || err));
      } finally {
        isMigratingNow = false;
        if (btn) btn.disabled = false;
      }
    }

    // ==================== UTF-8 BOM CSV EXPORT (EXCEL READY) ====================
    function exportTransactionsCSV() {
      if (!transactions.length) { showToast('目前尚無明細可匯出'); return; }
      const esc = v => {
        const s = String(v ?? '').replace(/\r?\n/g, ' ');
        return /[",]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      const typeLabel = t => t === 'expense' ? '支出' : (t === 'income' ? '收入' : '轉帳');
      const header = ['日期', '類型', '分類', '子分類', '品項', '金額', '手續費', '帳戶', '轉入帳戶', '標籤', '備註'];
      const sorted = [...transactions].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const lines = [header.join(',')];
      sorted.forEach(tx => {
        const acc1 = tx.type === 'transfer' ? getAccountById(tx.fromAccountId).name : getAccountById(tx.accountId).name;
        const acc2 = tx.type === 'transfer' ? getAccountById(tx.toAccountId).name : '';
        const row = [
          tx.date || '',
          typeLabel(tx.type),
          tx.category || '',
          tx.subcat || '',
          tx.title || '',
          Number(tx.amount || 0),
          Number(tx.fee || 0),
          acc1,
          acc2,
          (tx.tags || []).map(x => '#' + x).join(' '),
          tx.note || ''
        ];
        lines.push(row.map(esc).join(','));
      });
      const csvText = '\uFEFF' + lines.join('\r\n');
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = `橘豚記帳_明細報表_${todayStr()}.csv`; a.click(); URL.revokeObjectURL(u);
      showToast(`📊 已匯出 ${sorted.length} 筆明細 CSV（Excel 開啟不亂碼）`);
    }

    async function exportBackupJSON() {
      const exportTxs = (window.ReceiptDB && ReceiptDB.resolveTxForTransfer)
        ? await Promise.all(transactions.map(t => ReceiptDB.resolveTxForTransfer(t)))
        : transactions;
      const payload = { app: 'JuTun-Bookkeeping-v2.6.6', exportedAt: new Date().toISOString(), accounts, transactions: exportTxs, etfHoldings, etfPrices, bankReportedBal, recurringRules, categoryBudgets, customCats, debts, savingGoals, loans, merchantRules, quickTemplates, netWorthSnapshots, settings, compareItems, splitState };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = `JuTun_v2.6.6_Backup_${todayStr()}.json`; a.click(); URL.revokeObjectURL(u);
      showToast('已下載完整 JSON 備份');
    }
    function importBackupJSON(ev) {
      const f = ev.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = async e => {
        try {
          const d = JSON.parse(e.target.result);
          if (typeof createSafetySnapshot === 'function') createSafetySnapshot('匯入 JSON 備份前備份', true, false);
          if (Array.isArray(d.accounts)) accounts = d.accounts;
          if (Array.isArray(d.transactions)) transactions = d.transactions;
          if (Array.isArray(d.etfHoldings)) etfHoldings = d.etfHoldings;
          if (d.etfPrices) etfPrices = d.etfPrices;
          if (d.bankReportedBal) bankReportedBal = d.bankReportedBal;
          if (Array.isArray(d.recurringRules)) recurringRules = d.recurringRules;
          if (d.categoryBudgets) categoryBudgets = d.categoryBudgets;
          if (d.customCats) customCats = d.customCats;
          if (Array.isArray(d.debts)) debts = d.debts;
          if (Array.isArray(d.savingGoals)) savingGoals = d.savingGoals;
          if (Array.isArray(d.loans)) loans = d.loans;
          if (d.merchantRules && typeof d.merchantRules === 'object') merchantRules = { ...merchantRules, ...d.merchantRules };
          if (Array.isArray(d.quickTemplates) && d.quickTemplates.length) quickTemplates = d.quickTemplates;
          if (Array.isArray(d.netWorthSnapshots)) netWorthSnapshots = d.netWorthSnapshots;
          if (d.settings) { settings = { ...settings, ...d.settings }; applyTheme(settings.theme); applyPrivacyUI(); }
          markIntentionalMetaEdit_(10000);
          saveLocalOnly(); if (fbDb && cloudCfg) await pushAllLocalToCloud(true, true);
          renderAll(); showToast('✅ 備份還原成功（還原前已自動留存時光機快照）');
        } catch { showToast('JSON 格式錯誤'); }
      };
      r.readAsText(f); ev.target.value = '';
    }
    function clearAllData() {
      if (!confirm('確定清空本機所有明細？（系統會先自動保留一份時光機還原點）')) return;
      if (typeof createSafetySnapshot === 'function') createSafetySnapshot('清空本機明細前備份', false, false);
      transactions = []; if (window.ReceiptDB && ReceiptDB.clear) ReceiptDB.clear(); if (window.OfflineSyncQueue && OfflineSyncQueue.clear) OfflineSyncQueue.clear(); saveLocalOnly(); renderAll(); showToast('已清空本機明細');
    }

    // ==================== v18 CREDIT CARD BILLING CYCLE STATEMENT ====================
    function getCcBillingCycleRange(billingDay, offsetCycles = 0) {
      const bDay = Math.min(28, Math.max(1, parseInt(billingDay || 15, 10) || 15));
      const now = new Date();
      let baseYear = now.getFullYear();
      let baseMonth = now.getMonth() + (now.getDate() > bDay ? 1 : 0) + offsetCycles;
      const endDt = new Date(baseYear, baseMonth, bDay);
      const startDt = new Date(baseYear, baseMonth - 1, bDay + 1);
      const todayS = todayStr();
      const endS = formatDateYMD(endDt);
      const startS = formatDateYMD(startDt);
      let status = '本期消費中';
      if (endS < todayS) status = '已結帳帳單';
      else if (startS > todayS) status = '下期未出帳';
      return {
        bDay, startStr: startS, endStr: endS,
        label: `${startS.slice(5).replace('-', '/')} ~ ${endS.slice(5).replace('-', '/')}`,
        status
      };
    }

    function openCcStatementModal(accId) {
      ccStmtAccId = accId;
      ccStmtOffset = 0;
      renderCcStatementModal();
      document.getElementById('ccStatementModal').classList.add('open');
    }

    function closeCcStatementModal() {
      document.getElementById('ccStatementModal').classList.remove('open');
    }

    function shiftCcStmtCycle(delta) {
      ccStmtOffset += delta;
      renderCcStatementModal();
    }

    function renderCcStatementModal() {
      const acc = accounts.find(a => a.id === ccStmtAccId);
      if (!acc) return;
      const cyc = getCcBillingCycleRange(acc.billingDay || 15, ccStmtOffset);
      document.getElementById('ccStmtTitle').textContent = `💳 ${acc.name} 對帳單`;
      document.getElementById('ccStmtRangeLabel').textContent = cyc.label;
      document.getElementById('ccStmtBillDayVal').textContent = `每月 ${cyc.bDay} 日`;
      const bdg = document.getElementById('ccStmtStatusBadge');
      bdg.textContent = cyc.status;
      bdg.className = 'badge ' + (cyc.status === '已結帳帳單' ? 'amber' : (cyc.status === '下期未出帳' ? 'purple' : 'blue'));

      const items = transactions
        .filter(t => t.type === 'expense' && t.accountId === acc.id && t.date >= cyc.startStr && t.date <= cyc.endStr)
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

      const total = items.reduce((s, t) => s + Number(t.amount || 0), 0);
      const checkedCnt = items.filter(t => t.reconciled).length;
      document.getElementById('ccStmtTotalVal').textContent = fmtMoney(total);
      document.getElementById('ccStmtCheckVal').textContent = `${checkedCnt} / ${items.length}`;

      const listEl = document.getElementById('ccStmtList');
      if (!items.length) {
        listEl.innerHTML = '<div class="empty-state" style="padding:18px 0;">此結帳週期尚無刷卡消費紀錄</div>';
        return;
      }
      listEl.innerHTML = items.map(tx => {
        const meta = getCatMeta('expense', tx.category);
        return `
          <div class="cc-stmt-row ${tx.reconciled ? 'checked' : ''}">
            <input type="checkbox" class="cc-stmt-chk" ${tx.reconciled ? 'checked' : ''} onchange="toggleCcTxReconciled('${tx.id}', this.checked)" />
            <div style="flex:1;min-width:0;cursor:pointer;" onclick="closeCcStatementModal();openQuickAdd('${tx.id}')">
              <div class="cc-stmt-title" style="font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${meta.emoji} ${escapeHtml(tx.title || tx.subcat || tx.category)}</div>
              <div style="font-size:11px;color:var(--text-sec);">${tx.date} · ${escapeHtml(tx.category)}</div>
            </div>
            <strong style="white-space:nowrap;color:var(--expense);font-variant-numeric:tabular-nums;">-${fmtMoney(tx.amount)}</strong>
          </div>`;
      }).join('');
    }

    function toggleCcTxReconciled(txId, checked) {
      const tx = transactions.find(t => t.id === txId);
      if (!tx) return;
      tx.reconciled = !!checked;
      tx.updatedAt = Date.now();
      saveLocalOnly();
      syncTxUpsertToCloud(tx);
      renderCcStatementModal();
    }

    function checkAllCcStmtItems() {
      const acc = accounts.find(a => a.id === ccStmtAccId);
      if (!acc) return;
      const cyc = getCcBillingCycleRange(acc.billingDay || 15, ccStmtOffset);
      const items = transactions.filter(t => t.type === 'expense' && t.accountId === acc.id && t.date >= cyc.startStr && t.date <= cyc.endStr);
      if (!items.length) { showToast('此週期沒有可核對項目'); return; }
      items.forEach(tx => { tx.reconciled = true; tx.updatedAt = Date.now(); syncTxUpsertToCloud(tx); });
      saveLocalOnly();
      renderCcStatementModal();
      showToast(`✅ 已標記本期 ${items.length} 筆帳單全數核對完成！`);
    }

