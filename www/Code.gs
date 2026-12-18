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

function doGet() { return out({ok: true, app: 'Lalits Lechon Manok POS'}); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
