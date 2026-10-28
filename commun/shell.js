/* shell — squelette commun : connexion et rôles, en-tête et menu, routeur, aide, langue, pied de page (basdepage), bouton Installer (boutoninstaller). */
(function (root) {
  'use strict';
  var h = root.UI.h, t = root.I18n.t;

  /**
   * options : { nom, version, cle, store, menu: [[chemin, libelle, 'admin'?]], routes: { '/chemin': function (ctx) {…} }, defaut,
   *             aide: { '/chemin': 'idGuide' }, demo: bool }
   * ctx : { el, param, aller(chemin), rendre(), t }
   */
  function demarrer(o) {
    var elEntete = document.getElementById('entete'), elApp = document.getElementById('app'), actuel = { chemin: '', param: '' };
    var cfg = root.APP_CONFIG || {}, store = o.store, etatSync = h('span', { class: 'sync' }), enMarche = false;

    function lireHash() {
      var m = /^#\/([^/?]*)(?:\/(.*))?$/.exec(location.hash || '');
      return { chemin: '/' + (m ? m[1] : (o.defaut || '').slice(1)), param: m && m[2] ? decodeURIComponent(m[2]) : '' };
    }
    function aller(chemin, param) { location.hash = '#' + chemin + (param ? '/' + encodeURIComponent(param) : ''); }
    function permis(m) { return !m[2] || (m[2] === 'ecriture' ? store.role() !== 'lecteur' : store.role() === m[2]); }
    function menu() { return o.menu.filter(permis); }
    function appliquerRole() { document.documentElement.setAttribute('data-role', store.role() || ''); }

    function dessinerEntete() {
      UI.vider(elEntete);
      var u = store.etat().utilisateur, guide = (o.aide || {})[actuel.chemin] || '';
      elEntete.appendChild(h('div', { class: 'entete-in' },
        h('span', { class: 'marque' }, o.nom),
        h('nav', { class: 'menu', 'aria-label': t('Navigation') }, menu().map(function (m) {
          return h('a', { href: '#' + m[0], class: actuel.chemin === m[0] ? 'actif' : '' }, t(m[1]));
        })),
        h('div', { class: 'droite' }, etatSync,
          u ? h('span', { class: 'utilisateur', title: u.email }, u.nom || u.email, ' ', UI.badge(t(NOMS_ROLES[u.role] || u.role), u.role === 'admin' ? 'bleu' : 'gris')) : null,
          u ? h('button', { class: 'btn petit', onclick: function () { UI.modaleMotDePasse(store); } }, t('Mot de passe')) : null,
          u ? h('button', { class: 'btn petit', onclick: function () { store.fermerSession().then(function () { location.reload(); }); } }, t('Déconnexion')) : null,
          h('a', { class: 'aide-btn', href: '#/aide' + (guide ? '/' + guide : ''), title: t('Aide'), 'aria-label': t('Aide') }, '?'),
          h('span', { id: 'barre' }))));
      majSync();
      if (root.BoutonInstaller && !store.integre()) root.BoutonInstaller.monter({ cible: '#barre', langue: root.I18n.langue(), serviceWorker: 'sw.js', t: t });
    }
    function majSync() {
      var e = store.etat();
      if (!store.actif()) { etatSync.textContent = o.demo ? t('Démonstration') : t('Mode local'); etatSync.className = 'sync'; return; }
      etatSync.textContent = e.mode === 'erreur' ? t('Serveur injoignable') : e.mode === 'sync' ? t('Synchronisé') : e.mode === 'deconnecte' ? t('Non connecté') : t('Connexion…');
      etatSync.className = 'sync' + (e.mode === 'erreur' ? ' erreur' : '');
      etatSync.title = e.erreur || '';
    }

    function rendre() {
      if (!enMarche) return;
      actuel = lireHash();
      var route = o.routes[actuel.chemin] || o.routes[o.defaut];
      var entree = o.menu.filter(function (m) { return m[0] === actuel.chemin; })[0];
      document.title = o.nom + ' — ' + t(entree ? entree[1] : 'Aide');
      dessinerEntete();
      UI.vider(elApp);
      if (o.demo) elApp.appendChild(h('div', { class: 'alerte' }, h('b', null, t('Démonstration')), ' — ', t('données fictives, enregistrées uniquement dans ce navigateur.')));
      if (entree && !permis(entree)) { elApp.appendChild(h('div', { class: 'carte vide' }, t(entree && entree[2] === 'ecriture' ? 'Accès en lecture seule : modification refusée.' : 'Réservé à l\'administrateur.'))); return; }
      route({ el: elApp, param: actuel.param, aller: aller, rendre: rendre, t: t });
      window.scrollTo(0, 0);
    }

    /* ── connexion (modes serveur) ── */
    function ecranConnexion(premier) {
      UI.vider(elEntete); UI.vider(elApp);
      elEntete.appendChild(h('div', { class: 'entete-in' }, h('span', { class: 'marque' }, o.nom)));
      var erreur = h('div', { class: 'alerte rouge', style: 'display:none', role: 'alert' });
      var form = h('form', { class: 'grille', novalidate: true, style: 'max-width:420px' },
        UI.champ({ nom: 'email', label: t('Adresse e-mail'), type: 'email', requis: true }),
        UI.champ({ nom: 'mot_de_passe', label: t('Mot de passe'), type: 'password', requis: true, aide: premier ? t('8 caractères au moins.') : '' }),
        premier ? UI.champ({ nom: 'code', label: t('Code d\'installation'), type: 'password', requis: true, aide: t('Défini par le propriétaire du serveur (code_installation / INSTALL_CODE).') }) : null,
        erreur, h('button', { class: 'btn primaire', type: 'submit' }, premier ? t('Créer le compte administrateur') : t('Se connecter')));
      form.addEventListener('submit', function (e) {
        e.preventDefault(); var v = UI.lire(form);
        store.ouvrirSession(v.email, v.mot_de_passe, premier ? v.code : '').then(function () { lancer(); })
          .catch(function (er) { erreur.style.display = ''; erreur.textContent = t(er.message); });
      });
      elApp.appendChild(h('div', { class: 'carte', style: 'max-width:480px;margin:40px auto' },
        h('h1', null, premier ? t('Installation') : t('Connexion')),
        premier ? h('p', { class: 'aide' }, t('Aucun compte n\'existe encore : créez le compte administrateur.')) : null, form));
      var champ = form.querySelector('input'); if (champ) champ.focus();
    }

    function lancer() {
      enMarche = true; appliquerRole();
      if (!location.hash) location.hash = '#' + o.defaut;
      rendre();
      if (store.actif()) store.synchroniser().catch(function () { /* visible dans l'en-tête */ }).then(function () { appliquerRole(); rendre(); });
    }

    // Pied de page, langue, thème : brique basdepage (copiée de lib sans changement)
    var versionUrl = cfg.versionUrl === undefined ? 'version.json' : cfg.versionUrl;
    var bdp = {
      nom: o.nom, version: o.version, versionLien: '#/nouveautes',
      copyright: COPYRIGHT,
      copyrightLien: { texte: 'JawlaDev', href: 'https://rayanem-dev.github.io/JawlaDev/' },
      liens: [{ label: 'Aide', href: '#/aide' }],
      actualiser: function () { store.synchroniser().catch(function () { /* visible dans l'en-tête */ }).then(function () { rendre(); }); },
      langues: [['fr', 'Français'], ['ar', 'العربية']], langue: 'fr', rtl: ['ar'],
      surLangue: function (code) { root.I18n.langue(code); root.BasDePage.maj({ copyright: t(COPYRIGHT) }); if (root.BoutonInstaller) root.BoutonInstaller.maj({ langue: code }); rendre(); },
      cle: o.cle, t: t
    };
    if (versionUrl) bdp.comparer = { urlSite: versionUrl };     // modes local et PHP ; Apps Script : page et serveur sont déployés ensemble
    root.BasDePage.monter(bdp);
    root.I18n.langue(document.documentElement.lang === 'ar' ? 'ar' : 'fr');
    root.BasDePage.maj({ t: t, copyright: t(COPYRIGHT) });       // libellés du pied de page dans la langue lue au démarrage

    store.surChangement(majSync);
    window.addEventListener('hashchange', rendre);

    if (store.integre()) {
      store.moi().then(lancer).catch(function (e) {
        if (e.code === 401) ecranConnexion(e.premier);
        else { elApp.appendChild(h('div', { class: 'alerte rouge' }, t('Serveur injoignable') + ' : ' + e.message)); }
      });
    } else lancer();
  }

  var COPYRIGHT = '© 2026 JawlaDev — Tous droits réservés';   // « JawlaDev » reste le lien vers le portfolio, dans toutes les langues
  var NOMS_ROLES = { admin: 'Administrateur', editeur: 'Éditeur', lecteur: 'Lecteur' };

  /** Page « Nouveautés » commune. liste : [[version, [lignes]]] */
  function pageNouveautes(titre, liste) {
    return function (ctx) {
      ctx.el.appendChild(h('div', { class: 'titre-page' }, h('h1', null, t('Nouveautés'))));
      liste.forEach(function (n) {
        ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, 'v' + n[0]), h('ul', null, n[1].map(function (l) { return h('li', null, t(l)); }))));
      });
    };
  }

  root.Shell = { demarrer: demarrer, pageNouveautes: pageNouveautes, NOMS_ROLES: NOMS_ROLES };
})(typeof self !== 'undefined' ? self : this);
