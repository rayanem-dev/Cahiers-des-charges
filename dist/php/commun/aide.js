/* aide — page d'aide intégrée (bouton « ? »), alimentée par un contenu unique par application (aide-cdc.js, aide-ao.js).
 * Le même contenu sert à fabriquer le manuel PDF du kit commercial (outils/kit) : une seule source, jamais deux textes à tenir à jour.
 *
 * contenu[langue] = { titre, intro, guides: [{ id, titre, resume, roles: ['admin','editeur','lecteur'], serveur?: true,
 *                     etapes: [{ texte, img?, conseil? }] }], faq: [{ q, a }], contact } */
(function (root) {
  'use strict';
  var h = root.UI.h, t = root.I18n.t;

  var ROLES = [['admin', 'Administrateur'], ['editeur', 'Éditeur'], ['lecteur', 'Lecteur']];

  function guideVisible(g, role, serveur) { return (!g.roles || g.roles.indexOf(role) >= 0) && (!g.serveur || serveur); }

  /** Route '/aide' : ctx.param = identifiant du guide à ouvrir. */
  function route(contenu, store) {
    return function (ctx) {
      var langue = root.I18n.langue(), c = contenu[langue] || contenu.fr, cfg = root.APP_CONFIG || {};
      var base = cfg.aideImages === undefined ? 'aide/' : cfg.aideImages;
      var serveur = store ? store.integre() : false;
      var filtre = { role: '', q: '' }, zone = h('div');

      function etape(e, i) {
        return h('div', { class: 'etape' }, h('div', { class: 'no' }, i + 1),
          h('div', null, h('div', null, e.texte), e.conseil ? h('div', { class: 'conseil' }, '💡 ' + e.conseil) : null,
            e.img && base ? h('img', { src: base + langue + '/' + e.img + '.jpg', alt: e.texte, loading: 'lazy', onerror: function (ev) { ev.target.style.display = 'none'; } }) : null));
      }
      function dessiner() {
        UI.vider(zone);
        var q = filtre.q.toLowerCase(), n = 0;
        c.guides.forEach(function (g) {
          if (filtre.role ? (g.roles || []).indexOf(filtre.role) < 0 : false) return;
          if (g.serveur && !serveur && !filtre.role && ctx.param !== g.id) return;
          if (q && JSON.stringify(g).toLowerCase().indexOf(q) < 0) return;
          n++;
          zone.appendChild(h('details', { class: 'guide', id: 'guide-' + g.id, open: ctx.param === g.id || !!q || null },
            h('summary', null, g.titre, ' ', h('span', { class: 'resume' }, g.resume)),
            h('div', { class: 'corps' }, g.etapes.map(etape))));
        });
        if (!n) zone.appendChild(h('div', { class: 'carte vide' }, t('Aucun guide ne correspond.')));
        var faq = c.faq.filter(function (f) { return !q || (f.q + f.a).toLowerCase().indexOf(q) >= 0; });
        if (faq.length) {
          zone.appendChild(h('h2', { style: 'margin-top:22px' }, t('Questions fréquentes')));
          faq.forEach(function (f) { zone.appendChild(h('details', { class: 'guide' }, h('summary', null, f.q), h('div', { class: 'corps' }, h('p', null, f.a)))); });
        }
      }
      ctx.el.appendChild(h('div', { class: 'titre-page' }, h('h1', null, c.titre)));
      ctx.el.appendChild(h('p', null, c.intro));
      ctx.el.appendChild(h('div', { class: 'puces' }, [['', t('Tous')]].concat(ROLES.map(function (r) { return [r[0], t(r[1])]; })).map(function (r) {
        return h('button', { class: filtre.role === r[0] ? 'actif' : '', onclick: function (e) { filtre.role = r[0]; Array.prototype.forEach.call(e.target.parentNode.children, function (b) { b.className = b === e.target ? 'actif' : ''; }); dessiner(); } }, r[1]);
      })));
      ctx.el.appendChild(h('div', { class: 'outils' }, h('input', { type: 'search', placeholder: t('Rechercher dans l\'aide…'), 'aria-label': t('Rechercher'), oninput: function (e) { filtre.q = e.target.value; dessiner(); } })));
      ctx.el.appendChild(zone);
      ctx.el.appendChild(h('div', { class: 'carte', style: 'margin-top:22px' }, h('h2', null, t('Besoin d\'aide ?')), h('p', null, c.contact)));
      dessiner();
      if (ctx.param) { var cible = document.getElementById('guide-' + ctx.param); if (cible) cible.scrollIntoView({ block: 'start' }); }
    };
  }

  root.Aide = { route: route, guideVisible: guideVisible, ROLES: ROLES };
})(typeof self !== 'undefined' ? self : this);
