/**
 * Lalits Lechon Manok POS — Google Sheets receiver.
 * Paste this into Extensions > Apps Script of a new Google Sheet, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone). Copy the Web App URL into the POS Settings.
 */
const TABS = {
  sale:  ['Sales',  ['id','at','whole','half','priceWhole','priceHalf','total','paid','change','voided','voidedAt','cashier','device','shiftId']],
  move:  ['Stock Movements', ['id','at','item','type','qty','unit','balance','cost','fromDrawer','note','cashier','device','shiftId','itemId']],
  status: ['Daily Stock Status', ['id','at','type','cashier','device','summary','levels']],
  shift: ['Opening & Closing', ['id','status','openedAt','closedAt','cashier','device','openingCash','cashSales','drawerExpenses','expectedCash','closingCash','overShort','whole','half','openingStock','closingStock']]
};

function sheetFor(kind) {
  const [name, cols] = TABS[kind];
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(cols.map(c => c.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())));
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, cols.length).setFontWeight('bold').setBackground('#c8102e').setFontColor('#ffffff');
  }
  return [sh, cols];
}

function rowOf(sh, id) {
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (ids[i][0] === id) return i + 2;
  return 0;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    (body.records || []).forEach(rec => {
      if (rec.kind === 'void') {
        const [sh, cols] = sheetFor('sale');
        const r = rowOf(sh, rec.row.id);
        if (r) {
          sh.getRange(r, cols.indexOf('voided') + 1).setValue(true);
          sh.getRange(r, cols.indexOf('voidedAt') + 1).setValue(rec.row.voidedAt);
        }
        return;
      }
      if (!TABS[rec.kind]) return;
      const [sh, cols] = sheetFor(rec.kind);
      const row = rec.row;
      if (rec.kind === 'move') row.at = Utilities.formatDate(new Date(row.at), 'Asia/Manila', 'yyyy-MM-dd HH:mm');
      const values = cols.map(c => row[c] === undefined ? '' : row[c]);
      const existing = rowOf(sh, row.id);
      if (existing && rec.kind === 'shift') sh.getRange(existing, 1, 1, cols.length).setValues([values]); // OPEN -> CLOSED
      else if (!existing) sh.appendRow(values);                                                         // skip duplicates
    });
    return out({ok: true});
  } catch (err) {
    return out({ok: false, error: String(err)});
  } finally {
    lock.releaseLock();
  }
}

/* GET ?action=summary&day=yyyy-MM-dd → today's totals per phone, latest stock and status, for the owner's Live From All Phones card. */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action !== 'summary') return out({ok: true, app: 'Lalits Lechon Manok POS'});
  const tz = 'Asia/Manila', day = p.day || Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const dstr = v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd HH:mm') : String(v || '');
  const rows = kind => { const sh = SpreadsheetApp.getActive().getSheetByName(TABS[kind][0]); if (!sh || sh.getLastRow() < 2) return [];
    const cols = TABS[kind][1]; return sh.getRange(2, 1, sh.getLastRow() - 1, cols.length).getValues().map(r => Object.fromEntries(cols.map((c, i) => [c, r[i]]))); };
  const res = {ok: true, day, total: 0, whole: 0, half: 0, orders: 0, devices: [], stock: [], status: null, shift: null};
  const dev = {};
  rows('sale').forEach(s => {
    const at = dstr(s.at); if (at.slice(0, 10) !== day || s.voided === true || s.voided === 'TRUE') return;
    const k = s.device || 'Phone', d = dev[k] = dev[k] || {device: k, cashier: s.cashier, orders: 0, whole: 0, half: 0, total: 0, last: ''};
    d.orders++; d.whole += +s.whole || 0; d.half += +s.half || 0; d.total += +s.total || 0; if (at.slice(11) > d.last) { d.last = at.slice(11); d.cashier = s.cashier; }
  });
  res.devices = Object.values(dev);
  res.devices.forEach(d => { res.orders += d.orders; res.whole += d.whole; res.half += d.half; res.total += d.total; });
  const latest = {};
  rows('move').forEach(m => { const at = dstr(m.at), k = m.itemId || m.item; if (!latest[k] || at >= latest[k].at) latest[k] = {item: m.item, unit: m.unit, balance: m.balance, at}; });
  res.stock = Object.values(latest);
  const st = rows('status').map(x => ({at: dstr(x.at), type: x.type, cashier: x.cashier})).sort((a, b) => a.at < b.at ? 1 : -1)[0];
  res.status = st || null;
  const sh = rows('shift').map(x => ({status: x.status, openedAt: dstr(x.openedAt), closedAt: dstr(x.closedAt), overShort: x.overShort})).sort((a, b) => a.openedAt < b.openedAt ? 1 : -1)[0];
  res.shift = sh || null;
  return out(res);
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
