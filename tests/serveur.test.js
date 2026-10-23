// Teste serveur/Code.gs avec une simulation minimale de Google (feuilles en mémoire).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function monde(cle) {
  const feuilles = {};
  function Feuille() {
    const f = { cells: [], getLastRow() { return f.cells.length; }, getLastColumn() { return f.cells.reduce((m, r) => Math.max(m, r.length), 0); },
      getRange(r, c, nr, nc) { return {
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (f.cells[r - 1 + i] || [])[c - 1 + j] ?? '')),
        setValues: v => { v.forEach((row, i) => { f.cells[r - 1 + i] = f.cells[r - 1 + i] || []; row.forEach((x, j) => { f.cells[r - 1 + i][c - 1 + j] = x; }); }); } }; },
      setFrozenRows() {}, clear() { f.cells = []; }, deleteRow(n) { f.cells.splice(n - 1, 1); } };
    return f;
  }
  const classeur = { getSheetByName: n => feuilles[n] || null, insertSheet: n => (feuilles[n] = Feuille()) };
  const props = { API_KEY: cle };
  const ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: () => classeur }, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    Utilities: { formatDate: () => '' }, Session: { getScriptTimeZone: () => 'UTC' }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../serveur/Code.gs'), 'utf8'), ctx);
  const post = corps => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(corps) } }).t);
  return { post, feuilles };
}

test('clé refusée, table inconnue', () => {
  const { post } = monde('secret');
  assert.match(post({ action: 'list', table: 'cahiers', cle: 'faux' }).erreur, /refusée/);
  assert.match(post({ action: 'list', table: 'autre', cle: 'secret' }).erreur, /Table inconnue/);
});

test('enregistrer, relire (listes en JSON), mettre à jour, supprimer', () => {
  const { post, feuilles } = monde('secret');
  const base = { cle: 'secret', table: 'offres' };
  post({ ...base, action: 'save', ligne: { id: 'a1', objet: 'Route', montantHT: 1500, check: { rc: { etat: 'ok' } }, lignes: [{ qte: 1 }] } });
  post({ ...base, action: 'save', ligne: { id: 'a2', objet: 'École' } });
  post({ ...base, action: 'save', ligne: { id: 'a1', objet: 'Route nationale', montantHT: 1500, check: { rc: { etat: 'ok' } } } });
  const r = post({ ...base, action: 'list' }).lignes;
  assert.strictEqual(r.length, 2);
  assert.strictEqual(r[0].objet, 'Route nationale');
  assert.deepStrictEqual(r[0].check, { rc: { etat: 'ok' } });
  assert.ok(feuilles.offres.cells[0].includes('check:json'));
  post({ ...base, action: 'remove', id: 'a2' });
  assert.strictEqual(post({ ...base, action: 'list' }).lignes.length, 1);
});

test('remplacer toute la table', () => {
  const { post } = monde('secret');
  const base = { cle: 'secret', table: 'cahiers' };
  post({ ...base, action: 'replace', lignes: [{ id: '1', ref: 'A' }, { id: '2', ref: 'B', extra: { x: 1 } }] });
  assert.deepStrictEqual(post({ ...base, action: 'list' }).lignes.map(l => l.ref), ['A', 'B']);
  post({ ...base, action: 'replace', lignes: [] });
  assert.strictEqual(post({ ...base, action: 'list' }).lignes.length, 0);
});
