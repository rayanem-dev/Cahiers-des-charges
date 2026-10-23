/* store — données des deux logiciels.
 * Toujours lues et écrites dans le navigateur (mode démo / hors ligne), et recopiées vers Google Sheets
 * (serveur/Code.gs, Apps Script) dès qu'une adresse de serveur est réglée. Dernière écriture gagnante. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Store = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function nouvelId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /**
   * options : { prefix, tables: ['cahiers', …], stockage (défaut localStorage), fetch (défaut fetch) }
   */
  function creer(options) {
    var prefix = options.prefix, tables = options.tables;
    var mem = {};                                     // repli si localStorage est indisponible
    var ls = options.stockage || (typeof localStorage !== 'undefined' ? localStorage : null);
    var http = options.fetch || (typeof fetch !== 'undefined' ? fetch.bind(root_()) : null);
    var ecouteurs = [], file = Promise.resolve(), etat = { mode: 'local', erreur: '', derniere: '' };

    function root_() { return typeof self !== 'undefined' ? self : globalThis; }
    function lire(cle) { try { var v = ls ? ls.getItem(prefix + ':' + cle) : mem[cle]; return v ? JSON.parse(v) : null; } catch (e) { return null; } }
    function ecrire(cle, val) { try { if (ls) ls.setItem(prefix + ':' + cle, JSON.stringify(val)); else mem[cle] = JSON.stringify(val); } catch (e) { mem[cle] = JSON.stringify(val); } }
    function prevenir() { ecouteurs.forEach(function (f) { try { f(); } catch (e) { /* ignore */ } }); }

    function liste(table) { return lire('t_' + table) || []; }
    function get(table, id) { var l = liste(table); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }

    function connexion() { return lire('connexion') || { url: '', cle: '' }; }
    function fixerConnexion(c) { ecrire('connexion', { url: String(c.url || '').trim(), cle: String(c.cle || '').trim() }); }
    function actif() { return !!connexion().url; }

    function appeler(corps) {
      var c = connexion();
      if (!c.url || !http) return Promise.resolve(null);
      corps.cle = c.cle;
      return http(c.url, { method: 'POST', body: JSON.stringify(corps), redirect: 'follow' })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (j && j.erreur) throw new Error(j.erreur); etat.mode = 'sync'; etat.erreur = ''; etat.derniere = new Date().toISOString(); return j; })
        .catch(function (e) { etat.mode = 'erreur'; etat.erreur = e.message || String(e); throw e; });
    }
    function envoyer(corps) { if (!actif()) return; file = file.then(function () { return appeler(corps); }).catch(function () { /* l'état « erreur » est visible dans l'application */ }); }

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

    /** Tire les données du serveur ; si le serveur est vide, y pousse les données locales. */
    function synchroniser() {
      if (!actif()) return Promise.resolve({ mode: 'local' });
      return appeler({ action: 'ping' }).then(function (p) {
        etat.version = p && p.version;
        return tables.reduce(function (suite, t) {
          return suite.then(function () {
            return appeler({ action: 'list', table: t }).then(function (r) {
              var distant = (r && r.lignes) || [];
              if (distant.length) remplacer(t, distant, true);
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
      connexion: connexion, fixerConnexion: fixerConnexion, actif: actif, synchroniser: synchroniser, exporter: exporter, importer: importer, vide: vide,
      surChangement: function (f) { ecouteurs.push(f); }, etat: function () { return etat; }, nouvelId: nouvelId, tables: tables
    };
  }

  return { creer: creer, nouvelId: nouvelId };
});
