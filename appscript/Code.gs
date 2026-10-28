/**
 * Serveur Apps Script de Suivi CDC / Prépa Offre.
 *
 * Deux usages, un seul fichier :
 *   1. application complète servie par Apps Script (doGet → Index.html, appels google.script.run → api()) :
 *      comptes (e-mail + mot de passe), rôles admin / editeur / lecteur, session par jeton ;
 *   2. serveur de données seul pour une page hébergée ailleurs (doPost + clé d'accès API_KEY).
 *
 * Les données vivent dans le classeur Google Sheets : une feuille par table (cahiers, offres, reglages) et une
 * feuille « utilisateurs ». Les champs simples sont de vraies colonnes (lisibles et exportables en Excel) ;
 * les listes et objets sont rangés en JSON dans des colonnes « nom:json ».
 *
 * Aucune adresse, clé ni code dans ce fichier : propriétés de script API_KEY, INSTALL_CODE, CLASSEUR_ID.
 * Installation : voir INSTALLER.md.
 */
var VERSION = '1.1.0';
var APP = { id: 'cdc', nom: 'Suivi CDC' };        // remplacé à la construction (outils/construire.js)
var TABLES = ['cahiers', 'offres', 'reglages'];   // idem : les tables de l'application
var ROLES = ['admin', 'editeur', 'lecteur'];
var FEUILLE_UTILISATEURS = 'utilisateurs';
var DUREE_SESSION = 21600;                        // secondes (maximum du cache Apps Script : 6 h)
var ESSAIS_MAX = 5, BLOCAGE_MIN = 10;

/* ───────────── Entrées web ───────────── */

function doGet() {
  try {
    return HtmlService.createTemplateFromFile('Index').evaluate().setTitle(APP.nom)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (e) {
    return json_({ ok: true, version: VERSION, app: APP.id });
  }
}

/** Inclusion d'un fichier HTML dans le gabarit : <?!= include('Style') ?>. */
function include(nom) { return HtmlService.createHtmlOutputFromFile(nom).getContent(); }

/** Appel depuis la page (google.script.run.api) : reçoit et rend du texte JSON. */
function api(texte) {
  var req;
  try { req = JSON.parse(texte); } catch (e) { return JSON.stringify({ erreur: 'Requête illisible.', code: 400 }); }
  return JSON.stringify(traiter_(req, 'jeton'));
}

/** Appel externe avec clé d'accès (page hébergée ailleurs). */
function doPost(e) {
  var req;
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return json_({ erreur: 'Requête illisible.', code: 400 }); }
  return json_(traiter_(req, 'cle'));
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function echec_(message, code) { return { erreur: message, code: code }; }

/* ───────────── Aiguillage ───────────── */

function traiter_(req, canal) {
  var verrou = LockService.getScriptLock(), pris = false;
  try {
    var user;
    if (canal === 'cle') {
      var cle = PropertiesService.getScriptProperties().getProperty('API_KEY');
      if (!cle) return echec_('API_KEY non définie dans les propriétés de script.', 500);
      if (req.cle !== cle) return echec_('Clé d\'accès refusée.', 403);
      if (req.action === 'ping') return { ok: true, version: VERSION, app: APP.id };
      user = { email: '(clé d\'accès)', nom: '', role: 'admin' };
    } else {
      if (req.action === 'ping') return { ok: true, version: VERSION, app: APP.id };
      verrou.waitLock(20000); pris = true;
      if (req.action === 'login') return connexion_(req);
      if (req.action === 'installer') return installer_(req);
      user = utilisateurDuJeton_(req.jeton);
      if (req.action === 'me') return user ? { utilisateur: publique_(user), version: VERSION, app: APP.id } : Object.assign(echec_('Connexion nécessaire.', 401), { premier: lireUtilisateurs_().length === 0 });
      if (!user) return echec_('Connexion nécessaire.', 401);
      if (req.action === 'logout') { CacheService.getScriptCache().remove('s_' + req.jeton); return { ok: true }; }
      if (req.action === 'password') return changerMotDePasse_(user, req);
      if (req.action === 'users_list') return user.role === 'admin' ? { utilisateurs: lireUtilisateurs_().map(publique_) } : echec_('Réservé à l\'administrateur.', 403);
      if (req.action === 'user_save') return user.role === 'admin' ? sauverUtilisateur_(req.utilisateur) : echec_('Réservé à l\'administrateur.', 403);
      if (req.action === 'user_remove') return user.role === 'admin' ? supprimerUtilisateur_(req.email, user) : echec_('Réservé à l\'administrateur.', 403);
    }
    if (TABLES.indexOf(req.table) < 0) return echec_('Table inconnue : ' + req.table, 400);
    if (!pris) { verrou.waitLock(20000); pris = true; }
    if (req.action === 'list') return { lignes: lire_(req.table) };
    var ecriture = req.action === 'save' || req.action === 'remove';
    if (ecriture && !peutEcrire_(user, req.table)) return echec_('Accès en lecture seule : modification refusée.', 403);
    if (req.action === 'save') { enregistrer_(req.table, req.ligne); return { ok: true }; }
    if (req.action === 'remove') { supprimer_(req.table, req.id); return { ok: true }; }
    if (req.action === 'replace') { if (user.role !== 'admin') return echec_('Réservé à l\'administrateur.', 403); remplacer_(req.table, req.lignes || []); return { ok: true }; }
    return echec_('Action inconnue : ' + req.action, 400);
  } catch (err) {
    return echec_(String(err && err.message || err), 500);
  } finally {
    if (pris) { try { verrou.releaseLock(); } catch (x) { /* verrou non pris */ } }
  }
}

function peutEcrire_(user, table) { return user.role === 'admin' || (user.role === 'editeur' && table !== 'reglages'); }

/* ───────────── Comptes et sessions ───────────── */

function classeur_() {
  var id = PropertiesService.getScriptProperties().getProperty('CLASSEUR_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}
function feuille_(nom) { var c = classeur_(); return c.getSheetByName(nom) || c.insertSheet(nom); }

var COLONNES_UTILISATEURS = ['email', 'nom', 'role', 'sel', 'hash', 'cree', 'derniere', 'echecs', 'bloque'];

function lireUtilisateurs_() {
  var f = feuille_(FEUILLE_UTILISATEURS);
  if (f.getLastRow() < 1) { f.getRange(1, 1, 1, COLONNES_UTILISATEURS.length).setValues([COLONNES_UTILISATEURS]); f.setFrozenRows(1); return []; }
  var n = f.getLastRow(); if (n < 2) return [];
  return f.getRange(2, 1, n - 1, COLONNES_UTILISATEURS.length).getValues().map(function (v, i) {
    var o = { _ligne: i + 2 }; COLONNES_UTILISATEURS.forEach(function (c, k) { o[c] = v[k] === undefined ? '' : v[k]; }); return o;
  }).filter(function (o) { return o.email; });
}
function ecrireUtilisateur_(u) {
  var f = feuille_(FEUILLE_UTILISATEURS); lireUtilisateurs_();
  var vals = COLONNES_UTILISATEURS.map(function (c) { return u[c] === undefined ? '' : u[c]; });
  var ligne = u._ligne || (f.getLastRow() + 1);
  f.getRange(ligne, 1, 1, COLONNES_UTILISATEURS.length).setValues([vals]);
}
function trouverUtilisateur_(email) {
  email = String(email || '').trim().toLowerCase();
  var l = lireUtilisateurs_();
  for (var i = 0; i < l.length; i++) if (String(l[i].email).toLowerCase() === email) return l[i];
  return null;
}
function publique_(u) { return { email: u.email, nom: u.nom || '', role: u.role, derniere: u.derniere || '' }; }

function sel_() { return Utilities.getUuid().replace(/-/g, ''); }
/** Empreinte du mot de passe : SHA-256 salé, répété (le serveur Apps Script n'offre ni bcrypt ni PBKDF2). */
function hacher_(mdp, sel) {
  var h = String(mdp) + String(sel), i;
  for (i = 0; i < 300; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + sel));
  return h;
}
function motDePasseValide_(mdp) { return typeof mdp === 'string' && mdp.length >= 8; }

function ouvrirSession_(u) {
  var jeton = Utilities.getUuid() + Utilities.getUuid().slice(0, 8);
  CacheService.getScriptCache().put('s_' + jeton, String(u.email).toLowerCase(), DUREE_SESSION);
  u.derniere = new Date().toISOString(); u.echecs = 0; u.bloque = ''; ecrireUtilisateur_(u);
  return { jeton: jeton, utilisateur: publique_(u) };
}
function utilisateurDuJeton_(jeton) {
  if (!jeton) return null;
  var email = CacheService.getScriptCache().get('s_' + jeton);
  return email ? trouverUtilisateur_(email) : null;
}

function connexion_(req) {
  var u = trouverUtilisateur_(req.email);
  var maintenant = new Date().getTime();
  if (u && u.bloque && Number(u.bloque) > maintenant) return echec_('Trop d\'essais : réessayez dans quelques minutes.', 429);
  if (!u || hacher_(req.mot_de_passe || '', u.sel) !== u.hash) {
    if (u) { u.echecs = Number(u.echecs || 0) + 1; if (u.echecs >= ESSAIS_MAX) { u.bloque = maintenant + BLOCAGE_MIN * 60000; u.echecs = 0; } ecrireUtilisateur_(u); }
    return echec_('E-mail ou mot de passe incorrect.', 401);
  }
  return ouvrirSession_(u);
}

/** Création du premier administrateur : seulement si aucun compte n'existe, avec le code INSTALL_CODE du propriétaire. */
function installer_(req) {
  if (lireUtilisateurs_().length > 0) return echec_('L\'application est déjà installée.', 403);
  var code = PropertiesService.getScriptProperties().getProperty('INSTALL_CODE');
  if (!code) return echec_('INSTALL_CODE non défini dans les propriétés de script.', 500);
  if (req.code !== code) return echec_('Code d\'installation incorrect.', 403);
  var email = String(req.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return echec_('Adresse e-mail invalide.', 400);
  if (!motDePasseValide_(req.mot_de_passe)) return echec_('Mot de passe : 8 caractères au moins.', 400);
  var s = sel_(), u = { email: email, nom: '', role: 'admin', sel: s, hash: hacher_(req.mot_de_passe, s), cree: new Date().toISOString() };
  ecrireUtilisateur_(u);
  return ouvrirSession_(trouverUtilisateur_(email));
}

function sauverUtilisateur_(d) {
  d = d || {};
  var email = String(d.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return echec_('Adresse e-mail invalide.', 400);
  if (ROLES.indexOf(d.role) < 0) return echec_('Rôle inconnu.', 400);
  var u = trouverUtilisateur_(email), admins = lireUtilisateurs_().filter(function (x) { return x.role === 'admin'; });
  if (u && u.role === 'admin' && d.role !== 'admin' && admins.length <= 1) return echec_('Il doit rester au moins un administrateur.', 400);
  if (!u) {
    if (!motDePasseValide_(d.mot_de_passe)) return echec_('Mot de passe : 8 caractères au moins.', 400);
    u = { email: email, cree: new Date().toISOString() };
  }
  u.nom = d.nom === undefined ? (u.nom || '') : String(d.nom); u.role = d.role;
  if (d.mot_de_passe) { if (!motDePasseValide_(d.mot_de_passe)) return echec_('Mot de passe : 8 caractères au moins.', 400); u.sel = sel_(); u.hash = hacher_(d.mot_de_passe, u.sel); }
  ecrireUtilisateur_(u);
  return { ok: true };
}
function supprimerUtilisateur_(email, courant) {
  var u = trouverUtilisateur_(email); if (!u) return { ok: true };
  if (String(u.email).toLowerCase() === String(courant.email).toLowerCase()) return echec_('Vous ne pouvez pas supprimer votre propre compte.', 400);
  var f = feuille_(FEUILLE_UTILISATEURS); f.deleteRow(u._ligne);
  return { ok: true };
}
function changerMotDePasse_(user, req) {
  if (hacher_(req.ancien || '', user.sel) !== user.hash) return echec_('Mot de passe actuel incorrect.', 401);
  if (!motDePasseValide_(req.nouveau)) return echec_('Mot de passe : 8 caractères au moins.', 400);
  user.sel = sel_(); user.hash = hacher_(req.nouveau, user.sel); ecrireUtilisateur_(user);
  return { ok: true };
}

/* ───────────── Données ───────────── */

function entetes_(f) { var n = f.getLastColumn(); return n ? f.getRange(1, 1, 1, n).getValues()[0].map(String) : []; }

function aPlat_(ligne) {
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
