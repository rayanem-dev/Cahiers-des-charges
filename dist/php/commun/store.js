/* store — données des deux logiciels.
 * Quatre modes, choisis par APP_CONFIG.mode (fichier config.js de chaque application) :
 *   local : tout dans le navigateur (démo, hors ligne) ;
 *   http  : navigateur + Google Sheets par l'adresse /exec réglée dans Réglages (serveur/Code.gs, clé d'accès) ;
 *   gas   : application servie par Apps Script (google.script.run), comptes et rôles gérés par le serveur ;
 *   php   : application servie par PHP + MySQL (api.php), session par cookie, comptes et rôles gérés par le serveur.
 * Dans les modes gas et php, le serveur fait foi : le navigateur n'en garde qu'une copie. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Store = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function nouvelId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /**
   * options : { prefix, tables: ['cahiers', …], config: { mode, api }, stockage, fetch, gas (google.script.run) }
   */
  function creer(options) {
    var prefix = options.prefix, tables = options.tables, config = options.config || {};
    var mem = {};                                     // repli si localStorage est indisponible
    var ls = options.stockage || (typeof localStorage !== 'undefined' ? localStorage : null);
    var ss = options.session || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
    var http = options.fetch || (typeof fetch !== 'undefined' ? fetch.bind(root_()) : null);
    var ecouteurs = [], file = Promise.resolve(), etat = { mode: 'local', erreur: '', derniere: '', utilisateur: null };

    function root_() { return typeof self !== 'undefined' ? self : globalThis; }
    function lire(cle) { try { var v = ls ? ls.getItem(prefix + ':' + cle) : mem[cle]; return v ? JSON.parse(v) : null; } catch (e) { return null; } }
    function ecrire(cle, val) { try { if (ls) ls.setItem(prefix + ':' + cle, JSON.stringify(val)); else mem[cle] = JSON.stringify(val); } catch (e) { mem[cle] = JSON.stringify(val); } }
    function jeton(v) { try { if (v === undefined) return (ss ? ss.getItem(prefix + ':jeton') : mem.jeton) || ''; if (ss) { if (v) ss.setItem(prefix + ':jeton', v); else ss.removeItem(prefix + ':jeton'); } else mem.jeton = v; } catch (e) { mem.jeton = v; } return v; }
    function prevenir() { ecouteurs.forEach(function (f) { try { f(); } catch (e) { /* ignore */ } }); }

    function liste(table) { return lire('t_' + table) || []; }
    function get(table, id) { var l = liste(table); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }

    /* ── mode et connexion ── */
    function connexion() { return lire('connexion') || { url: '', cle: '' }; }
    function fixerConnexion(c) { ecrire('connexion', { url: String(c.url || '').trim(), cle: String(c.cle || '').trim() }); }
    function mode() { return config.mode === 'gas' || config.mode === 'php' ? config.mode : (connexion().url ? 'http' : 'local'); }
    function integre() { return mode() === 'gas' || mode() === 'php'; }
    function actif() { return mode() !== 'local'; }

    /** Rôle courant : admin / editeur / lecteur (admin hors serveur : l'utilisateur est seul). */
    function role() { return integre() ? (etat.utilisateur ? etat.utilisateur.role : '') : 'admin'; }
    function peutEcrire(table) { var r = role(); return r === 'admin' || (r === 'editeur' && table !== 'reglages'); }

    /* ── transport ── */
    function transport(corps) {
      var m = mode();
      if (m === 'gas') {
        var run = options.gas || (root_().google && root_().google.script && root_().google.script.run);
        if (!run) return Promise.reject(new Error('Apps Script indisponible'));
        corps.jeton = jeton();
        return new Promise(function (ok, ko) { run.withSuccessHandler(function (r) { ok(typeof r === 'string' ? JSON.parse(r) : r); }).withFailureHandler(function (e) { ko(new Error(e && e.message || String(e))); }).api(JSON.stringify(corps)); });
      }
      if (!http) return Promise.reject(new Error('Réseau indisponible'));
      if (m === 'php') {
        return http(config.api || 'api.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' }, body: JSON.stringify(corps) })
          .then(function (r) { return r.json(); });
      }
      var c = connexion(); if (!c.url) return Promise.resolve(null);
      corps.cle = c.cle;
      return http(c.url, { method: 'POST', body: JSON.stringify(corps), redirect: 'follow' }).then(function (r) { return r.json(); });
    }
    function appeler(corps) {
      if (!actif()) return Promise.resolve(null);
      return transport(corps).then(function (j) {
        if (j && j.erreur) { var e = new Error(j.erreur); e.code = j.code; e.premier = !!j.premier; throw e; }
        etat.mode = 'sync'; etat.erreur = ''; etat.derniere = new Date().toISOString(); return j;
      }).catch(function (e) { if (e.code === 401) etat.mode = 'deconnecte'; else { etat.mode = 'erreur'; etat.erreur = e.message || String(e); } throw e; });
    }
    function envoyer(corps) { if (!actif()) return; file = file.then(function () { return appeler(corps); }).catch(function () { prevenir(); /* l'état « erreur » est visible dans l'application */ }); }

    /* ── lecture / écriture ── */
    function sauver(table, ligne) {
      var l = liste(table), r = Object.assign({}, ligne);
      if (!r.id) r.id = nouvelId();
      r.maj = new Date().toISOString();
      var i = -1; l.forEach(function (x, k) { if (x.id === r.id) i = k; });
      if (i >= 0) l[i] = r; else l.push(r);
      ecrire('t_' + table, l); envoyer({ action: 'save', table: table, ligne: r }); prevenir();
      return r;
    }
    function supprimer(table, id) {
      ecrire('t_' + table, liste(table).filter(function (x) { return x.id !== id; }));
      envoyer({ action: 'remove', table: table, id: id }); prevenir();
    }
    function remplacer(table, lignes, sansEnvoi) {
      ecrire('t_' + table, lignes);
      if (!sansEnvoi) envoyer({ action: 'replace', table: table, lignes: lignes });
      prevenir();
    }

    /** Réglages partagés (une ligne `config` par table `reglages`). */
    function reglages() { return get('reglages', 'config') || { id: 'config' }; }
    function fixerReglages(patch) { return sauver('reglages', Object.assign({}, reglages(), patch)); }

    /* ── comptes (modes gas et php) ── */
    /** Qui suis-je ? { email, nom, role } ; rejette avec code 401 si la connexion est nécessaire (et `premier` si aucun compte n'existe). */
    function moi() {
      if (!integre()) return Promise.resolve({ email: '', nom: '', role: 'admin' });
      return appeler({ action: 'me' }).then(function (r) { etat.utilisateur = r.utilisateur; etat.version = r.version; etat.appNom = r.app; return r; });
    }
    function ouvrirSession(email, mdp, code) {
      return appeler({ action: code ? 'installer' : 'login', email: email, mot_de_passe: mdp, code: code }).then(function (r) { if (r.jeton) jeton(r.jeton); etat.utilisateur = r.utilisateur; return r; });
    }
    function fermerSession() { return appeler({ action: 'logout' }).catch(function () { /* déjà fermée */ }).then(function () { jeton(''); etat.utilisateur = null; tables.forEach(function (t) { ecrire('t_' + t, []); }); }); }
    function utilisateurs() { return appeler({ action: 'users_list' }).then(function (r) { return r.utilisateurs || []; }); }
    function sauverUtilisateur(u) { return appeler({ action: 'user_save', utilisateur: u }); }
    function supprimerUtilisateur(email) { return appeler({ action: 'user_remove', email: email }); }
    function changerMotDePasse(ancien, nouveau) { return appeler({ action: 'password', ancien: ancien, nouveau: nouveau }); }

    /** Tire les données du serveur. Mode http : si le serveur est vide, y pousse les données locales. Modes gas/php : le serveur fait foi. */
    function synchroniser() {
      if (!actif()) return Promise.resolve({ mode: 'local' });
      var debut = integre() ? moi() : appeler({ action: 'ping' }).then(function (p) { etat.version = p && p.version; return p; });
      return debut.then(function () {
        return tables.reduce(function (suite, t) {
          return suite.then(function () {
            return appeler({ action: 'list', table: t }).then(function (r) {
              var distant = (r && r.lignes) || [];
              if (distant.length || integre()) remplacer(t, distant, true);
              else if (liste(t).length) return appeler({ action: 'replace', table: t, lignes: liste(t) });
            });
          });
        }, Promise.resolve());
      }).then(function () { return { mode: 'sync', version: etat.version }; });
    }

    function exporter() { var o = {}; tables.forEach(function (t) { o[t] = liste(t); }); return { prefix: prefix, date: new Date().toISOString(), tables: o }; }
    function importer(obj) { if (!obj || !obj.tables) throw new Error('Fichier non reconnu'); tables.forEach(function (t) { if (Array.isArray(obj.tables[t])) remplacer(t, obj.tables[t]); }); }
    function vide() { return tables.every(function (t) { return liste(t).length === 0; }); }

    return {
      liste: liste, get: get, sauver: sauver, supprimer: supprimer, remplacer: remplacer, reglages: reglages, fixerReglages: fixerReglages,
      connexion: connexion, fixerConnexion: fixerConnexion, actif: actif, mode: mode, integre: integre, role: role, peutEcrire: peutEcrire,
      moi: moi, ouvrirSession: ouvrirSession, fermerSession: fermerSession, utilisateurs: utilisateurs, sauverUtilisateur: sauverUtilisateur, supprimerUtilisateur: supprimerUtilisateur, changerMotDePasse: changerMotDePasse,
      synchroniser: synchroniser, exporter: exporter, importer: importer, vide: vide,
      surChangement: function (f) { ecouteurs.push(f); }, etat: function () { return etat; }, nouvelId: nouvelId, tables: tables
    };
  }

  return { creer: creer, nouvelId: nouvelId };
});
