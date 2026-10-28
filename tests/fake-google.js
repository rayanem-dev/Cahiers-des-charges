// Simulation minimale de Google (feuilles, cache, propriétés, verrou en mémoire) pour exécuter appscript/Code.gs dans Node.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const crypto = require('node:crypto');

function monde(props, fichier) {
  const feuilles = {}, cache = {};
  function Feuille() {
    const f = { cells: [], getLastRow() { return f.cells.length; }, getLastColumn() { return f.cells.reduce((m, r) => Math.max(m, r.length), 0); },
      getRange(r, c, nr, nc) { return {
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (f.cells[r - 1 + i] || [])[c - 1 + j] ?? '')),
        setValues: v => { v.forEach((row, i) => { f.cells[r - 1 + i] = f.cells[r - 1 + i] || []; row.forEach((x, j) => { f.cells[r - 1 + i][c - 1 + j] = x; }); }); } }; },
      setFrozenRows() {}, clear() { f.cells = []; }, deleteRow(n) { f.cells.splice(n - 1, 1); } };
    return f;
  }
  const classeur = { getSheetByName: n => feuilles[n] || null, insertSheet: n => (feuilles[n] = Feuille()) };
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => classeur }, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    HtmlService: { createTemplateFromFile() { throw new Error('pas de gabarit'); } },
    Utilities: { formatDate: () => '', getUuid: () => crypto.randomUUID(), base64Encode: b => Buffer.from(b).toString('base64'),
      computeDigest: (alg, s) => crypto.createHash('sha256').update(String(s)).digest(), DigestAlgorithm: { SHA_256: 'sha256' } },
    Session: { getScriptTimeZone: () => 'UTC' }, console
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(fichier || path.join(__dirname, '../appscript/Code.gs'), 'utf8'), ctx);
  return { ctx, feuilles, props };
}

module.exports = { monde };
