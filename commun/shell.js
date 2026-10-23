/* shell — squelette commun : en-tête et menu, routeur, langue, pied de page (basdepage), bouton Installer (boutoninstaller). */
(function (root) {
  'use strict';
  var h = root.UI.h, t = root.I18n.t;

  /**
   * options : { nom, version, cle, store, menu: [[chemin, libelle]], routes: { '/chemin': function (ctx) {…} }, defaut, nouveautes: [[version, texte]] }
   * ctx : { el, param, aller(chemin), rendre(), t }
   */
  function demarrer(o) {
    var elEntete = document.getElementById('entete'), elApp = document.getElementById('app'), actuel = { chemin: '', param: '' };
    var etatSync = h('span', { class: 'sync' });

    function lireHash() {
      var m = /^#\/([^/?]*)(?:\/(.*))?$/.exec(location.hash || '');
      return { chemin: '/' + (m ? m[1] : (o.defaut || '').slice(1)), param: m && m[2] ? decodeURIComponent(m[2]) : '' };
    }
    function aller(chemin, param) { location.hash = '#' + chemin + (param ? '/' + encodeURIComponent(param) : ''); }

    function dessinerEntete() {
      UI.vider(elEntete);
      elEntete.appendChild(h('div', { class: 'entete-in' },
        h('span', { class: 'marque' }, o.nom),
        h('nav', { class: 'menu', 'aria-label': t('Navigation') }, o.menu.map(function (m) {
          return h('a', { href: '#' + m[0], class: actuel.chemin === m[0] ? 'actif' : '' }, t(m[1]));
        })),
        h('div', { class: 'droite' }, etatSync, h('span', { id: 'barre' }))));
      majSync();
      if (root.BoutonInstaller) root.BoutonInstaller.monter({ cible: '#barre', langue: root.I18n.langue(), serviceWorker: 'sw.js', t: t });
    }
    function majSync() {
      var e = o.store.etat();
      if (!o.store.actif()) { etatSync.textContent = t('Mode local'); etatSync.className = 'sync'; return; }
      etatSync.textContent = e.mode === 'erreur' ? t('Serveur injoignable') : e.mode === 'sync' ? t('Synchronisé') : t('Connexion…');
      etatSync.className = 'sync' + (e.mode === 'erreur' ? ' erreur' : '');
      etatSync.title = e.erreur || '';
    }

    function rendre() {
      actuel = lireHash();
      var route = o.routes[actuel.chemin] || o.routes[o.defaut];
      document.title = o.nom + ' — ' + t(((o.menu.filter(function (m) { return m[0] === actuel.chemin; })[0]) || o.menu[0])[1]);
      dessinerEntete();
      UI.vider(elApp);
      route({ el: elApp, param: actuel.param, aller: aller, rendre: rendre, t: t });
      window.scrollTo(0, 0);
    }

    // Pied de page, langue, thème : brique basdepage (copiée de lib sans changement)
    root.BasDePage.monter({
      nom: o.nom, version: o.version, versionLien: '#/nouveautes',
      comparer: { urlSite: 'version.json' },
      copyright: '© 2026 JawlaDev — Tous droits réservés',
      copyrightLien: { texte: 'JawlaDev', href: 'https://rayanem-dev.github.io/JawlaDev/' },
      liens: [],
      actualiser: function () { o.store.synchroniser().catch(function () { /* visible dans l'en-tête */ }).then(function () { rendre(); }); },
      langues: [['fr', 'Français'], ['ar', 'العربية']], langue: 'fr', rtl: ['ar'],
      surLangue: function (code) { root.I18n.langue(code); if (root.BoutonInstaller) root.BoutonInstaller.maj({ langue: code }); rendre(); },
      cle: o.cle, t: t
    });
    root.I18n.langue(document.documentElement.lang === 'ar' ? 'ar' : 'fr');
    // Les libellés du pied de page se redessinent dans la langue lue au démarrage
    root.BasDePage.maj({ t: t });

    o.store.surChangement(majSync);
    window.addEventListener('hashchange', rendre);
    if (!location.hash) location.hash = '#' + o.defaut;
    rendre();
    if (o.store.actif()) o.store.synchroniser().catch(function () { /* visible dans l'en-tête */ }).then(rendre);
  }

  /** Page « Nouveautés » commune. liste : [[version, [lignes]]] */
  function pageNouveautes(titre, liste) {
    return function (ctx) {
      ctx.el.appendChild(h('div', { class: 'titre-page' }, h('h1', null, t('Nouveautés'))));
      liste.forEach(function (n) {
        ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, 'v' + n[0]), h('ul', null, n[1].map(function (l) { return h('li', null, t(l)); }))));
      });
    };
  }

  root.Shell = { demarrer: demarrer, pageNouveautes: pageNouveautes };
})(typeof self !== 'undefined' ? self : this);
