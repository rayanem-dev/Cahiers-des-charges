/**
 * Serveur commun de Suivi CDC et Prépa Offre (Google Apps Script, classeur Google Sheets).
 * Une feuille par table (cahiers, offres, reglages). Les champs simples sont de vraies colonnes (lisibles et
 * exportables en Excel) ; les listes et objets sont rangés en JSON dans des colonnes « nom:json ».
 *
 * Installation : voir serveur/INSTALLER.md. Aucune adresse ni clé dans ce fichier :
 * la clé d'accès est la propriété de script API_KEY.
 */
var VERSION = '1.0.0';
var TABLES = ['cahiers', 'offres', 'reglages'];

function doGet() { return json_({ ok: true, version: VERSION }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var cle = PropertiesService.getScriptProperties().getProperty('API_KEY');
    if (!cle) return json_({ erreur: 'API_KEY non définie dans les propriétés de script.' });
    if (req.cle !== cle) return json_({ erreur: 'Clé d\'accès refusée.' });
    if (req.action === 'ping') return json_({ ok: true, version: VERSION });
    if (TABLES.indexOf(req.table) < 0) return json_({ erreur: 'Table inconnue : ' + req.table });
    lock.waitLock(20000);
    if (req.action === 'list') return json_({ lignes: lire_(req.table) });
    if (req.action === 'save') { enregistrer_(req.table, req.ligne); return json_({ ok: true }); }
    if (req.action === 'remove') { supprimer_(req.table, req.id); return json_({ ok: true }); }
    if (req.action === 'replace') { remplacer_(req.table, req.lignes || []); return json_({ ok: true }); }
    return json_({ erreur: 'Action inconnue : ' + req.action });
  } catch (err) {
    return json_({ erreur: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) { /* verrou non pris */ }
  }
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function classeur_() {
  var id = PropertiesService.getScriptProperties().getProperty('CLASSEUR_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}
function feuille_(nom) { var c = classeur_(); return c.getSheetByName(nom) || c.insertSheet(nom); }

/** En-têtes actuels de la feuille (première ligne). */
function entetes_(f) { var n = f.getLastColumn(); return n ? f.getRange(1, 1, 1, n).getValues()[0].map(String) : []; }

function aPlat_(ligne, entetes) {
  var out = {};
  Object.keys(ligne).forEach(function (k) {
    var v = ligne[k];
    if (v !== null && typeof v === 'object') out[k + ':json'] = JSON.stringify(v);
    else out[k] = v === undefined || v === null ? '' : v;
  });
  return out;
}

function deplat_(entetes, valeurs) {
  var o = {};
  entetes.forEach(function (h, i) {
    var v = valeurs[i];
    if (v === '' || v === null || v === undefined) return;
    if (v instanceof Date) v = Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    if (/:json$/.test(h)) { try { o[h.replace(/:json$/, '')] = JSON.parse(v); } catch (e) { /* cellule abîmée : ignorée */ } }
    else o[h] = v;
  });
  return o;
}

function lire_(table) {
  var f = feuille_(table), n = f.getLastRow();
  if (n < 2) return [];
  var h = entetes_(f);
  return f.getRange(2, 1, n - 1, h.length).getValues().map(function (v) { return deplat_(h, v); }).filter(function (o) { return o.id; });
}

function assurerEntetes_(f, cles) {
  var h = entetes_(f), neuf = false;
  if (h.indexOf('id') < 0) { h.unshift('id'); neuf = true; }
  cles.forEach(function (k) { if (h.indexOf(k) < 0) { h.push(k); neuf = true; } });
  if (neuf) { f.getRange(1, 1, 1, h.length).setValues([h]); f.setFrozenRows(1); }
  return h;
}

function enregistrer_(table, ligne) {
  if (!ligne || !ligne.id) throw new Error('Ligne sans identifiant.');
  var f = feuille_(table), plat = aPlat_(ligne), h = assurerEntetes_(f, Object.keys(plat));
  var vals = h.map(function (k) { return plat[k] === undefined ? '' : plat[k]; });
  var n = f.getLastRow(), ids = n > 1 ? f.getRange(2, h.indexOf('id') + 1, n - 1, 1).getValues() : [], pos = -1;
  ids.forEach(function (r, i) { if (String(r[0]) === String(ligne.id)) pos = i + 2; });
  f.getRange(pos > 0 ? pos : n + 1, 1, 1, h.length).setValues([vals]);
}

function supprimer_(table, id) {
  var f = feuille_(table), h = entetes_(f), n = f.getLastRow();
  if (n < 2) return;
  var c = h.indexOf('id') + 1, ids = f.getRange(2, c, n - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === String(id)) f.deleteRow(i + 2);
}

function remplacer_(table, lignes) {
  var f = feuille_(table);
  f.clear();
  if (!lignes.length) return;
  var plats = lignes.map(function (l) { return aPlat_(l); }), cles = [];
  plats.forEach(function (p) { Object.keys(p).forEach(function (k) { if (cles.indexOf(k) < 0) cles.push(k); }); });
  cles = ['id'].concat(cles.filter(function (k) { return k !== 'id'; }));
  var data = [cles].concat(plats.map(function (p) { return cles.map(function (k) { return p[k] === undefined ? '' : p[k]; }); }));
  f.getRange(1, 1, data.length, cles.length).setValues(data);
  f.setFrozenRows(1);
}
