/**
 * Royal Canin – Build A Bowl: game report.
 * Paste this whole file into the Google Sheet's Extensions → Apps Script editor (replace what is there).
 * Setup steps: apps-script/README.md in the app repo.
 *
 * The game sends finished games here as JSON: { plays: [ {...}, ... ] }.
 * Each game becomes one row in the "Plays" tab. A game id that is already in the sheet is skipped,
 * so the game can safely re-send after a network drop without adding duplicate rows.
 */

var PLAYS = 'Plays';
var SUMMARY = 'Summary';

var HEADERS = [
  'Date & time', 'Device', 'Pet name', 'Pet type', 'Breed', 'Ingredient 1', 'Ingredient 2', 'Guess',
  'Nutrients in bowl', 'Nutrients needed', 'Score %', 'Guess vs actual', 'Missing nutrients', 'Covered nutrients', 'Game ID',
];
var ID_COL = HEADERS.length; // Game ID is the last column (O)

/** Run this once from the editor (select "setup" and press Run) to create the tabs and grant access. */
function setup() {
  playsSheet_();
  summarySheet_();
}

/** Opening the Web app URL in a browser shows this: a quick way to check the deployment works. */
function doGet() {
  return json_({ ok: true, service: 'Build A Bowl report', games: Math.max(playsSheet_().getLastRow() - 1, 0) });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000); // one write at a time, so two devices sending together cannot clash
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var plays = Array.isArray(body.plays) ? body.plays : [];
    var sheet = playsSheet_();
    var last = sheet.getLastRow();
    var seen = {};
    if (last > 1) {
      sheet.getRange(2, ID_COL, last - 1, 1).getValues().forEach(function (r) { seen[String(r[0])] = true; });
    }
    var rows = [];
    plays.slice(0, 100).forEach(function (p) {
      if (!p || typeof p.id !== 'string' || !p.id || seen[p.id]) return;
      seen[p.id] = true;
      rows.push(toRow_(p));
    });
    if (rows.length) {
      sheet.getRange(last + 1, 1, rows.length, HEADERS.length).setValues(rows);
      sheet.getRange(last + 1, 1, rows.length, 1).setNumberFormat('dd mmm yyyy, h:mm am/pm');
      sheet.getRange(last + 1, 11, rows.length, 1).setNumberFormat('0%');
    }
    return json_({ ok: true, added: rows.length });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function toRow_(p) {
  var met = num_(p.met);
  var guess = num_(p.guess);
  var time = new Date(p.time);
  return [
    isNaN(time.getTime()) ? new Date() : time,
    text_(p.device),
    text_(p.petName),
    cap_(text_(p.pet)),
    text_(p.breed),
    text_(p.ingredient1),
    text_(p.ingredient2),
    guess,
    met,
    num_(p.required),
    num_(p.scorePct),
    guess - met, // positive = guessed more nutrients than the bowl has
    list_(p.missing),
    list_(p.covered),
    p.id,
  ];
}

function num_(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

/** Plain text only: a value starting with = + - @ would otherwise run as a formula in the sheet. */
function text_(v) {
  var s = String(v == null ? '' : v).slice(0, 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function list_(v) {
  return text_(Array.isArray(v) ? v.join(', ') : '').slice(0, 2000);
}

function cap_(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function playsSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(PLAYS);
  if (!sheet) {
    sheet = ss.getSheets().length === 1 && ss.getSheets()[0].getLastRow() === 0 ? ss.getSheets()[0].setName(PLAYS) : ss.insertSheet(PLAYS);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
      .setFontWeight('bold').setBackground('#ED001A').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 170);
    sheet.setColumnWidths(13, 2, 320);
  }
  return sheet;
}

function summarySheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SUMMARY) || ss.insertSheet(SUMMARY);
  sheet.clear();
  var src = PLAYS + '!A:O';
  var q = function (query) { return '=IFERROR(QUERY(' + src + ',"' + query + '",1),"No games yet")'; };

  sheet.getRange('A1').setValue('Build A Bowl: summary').setFontWeight('bold').setFontSize(16).setFontColor('#ED001A');
  sheet.getRange('A3:B5').setValues([
    ['Total games', '=COUNTA(' + PLAYS + '!O2:O)'],
    ['Average score', '=IFERROR(AVERAGE(' + PLAYS + '!K2:K),"")'],
    ['Average guess vs actual', '=IFERROR(AVERAGE(' + PLAYS + '!L2:L),"")'],
  ]);
  sheet.getRange('B4').setNumberFormat('0%');
  sheet.getRange('B5').setNumberFormat('+0.0;-0.0;0');

  var sections = [
    ['A7', 'By pet type', 'A8', q("select D, count(O), avg(I), avg(K) where O is not null group by D order by count(O) desc label D 'Pet type', count(O) 'Games', avg(I) 'Avg nutrients in bowl', avg(K) 'Avg score' format avg(I) '0.0', avg(K) '0%'")],
    ['A15', 'By device', 'A16', q("select B, count(O), avg(K) where O is not null group by B order by count(O) desc label B 'Device', count(O) 'Games', avg(K) 'Avg score' format avg(K) '0%'")],
    ['A22', 'Most popular bowls (top 10)', 'A23', q("select F, G, count(O), avg(K) where O is not null group by F, G order by count(O) desc limit 10 label F 'Ingredient 1', G 'Ingredient 2', count(O) 'Games', avg(K) 'Avg score' format avg(K) '0%'")],
    ['G7', 'Games per day', 'G8', q("select toDate(A), count(O) where O is not null group by toDate(A) order by toDate(A) desc label toDate(A) 'Day', count(O) 'Games' format toDate(A) 'dd mmm yyyy'")],
  ];
  sections.forEach(function (s) {
    sheet.getRange(s[0]).setValue(s[1]).setFontWeight('bold');
    sheet.getRange(s[2]).setFormula(s[3]);
  });
  sheet.setColumnWidth(1, 190);
  sheet.setColumnWidth(7, 130);
  return sheet;
}
