/* Prépa Offre — préparer un dossier de soumission sans faute et suivre ses offres (côté soumissionnaire). */
(function () {
  'use strict';
  var h = UI.h, t = I18n.t, M = Moteur;
  var VERSION = '1.1.0';
  var NOM = 'Prépa Offre';                       // nom de travail : une seule ligne à changer
  var DEMO = /[?&]demo=1/.test(location.search);   // ?demo=1 : démonstration isolée (données fictives, jamais mélangées aux vraies)
  var store = Store.creer({ prefix: DEMO ? 'ao-demo' : 'ao', tables: ['offres', 'reglages'], config: DEMO ? { mode: 'local' } : window.APP_CONFIG });

  var NOUVEAUTES = [['1.1.0', ['Version Apps Script (comptes et rôles) et version PHP / MySQL.', 'Aide intégrée par profil, avec captures, en français et en arabe.', 'Mode démonstration : ajoutez ?demo=1 à l\'adresse.']], ['1.0.0', ['Première version : fiches de soumission, contrôle « sans faute » du dossier, bordereau de prix avec montant en lettres.', 'Tableau de suivi : échéances, taux de réussite, motifs de rejet, délai de recours.', 'Lecture d\'un PDF pour relever les dates de validité (à vérifier avant enregistrement).', 'Français et arabe, thème clair et sombre.']]];

  var TON = { repere: 'gris', preparation: 'bleu', controle: 'ambre', pret: 'vert', depose: 'bleu', evaluation: 'ambre', gagne: 'vert', perdu: 'rouge', rejete: 'rouge', sanssuite: 'gris', nogo: 'gris' };
  var SUIVANT = { repere: 'preparation', preparation: 'controle', controle: 'pret', pret: 'depose', depose: 'evaluation' };
  var TYPES = [['travaux', 'Travaux'], ['fournitures', 'Fournitures'], ['services', 'Services'], ['etudes', 'Études']];
  var MOTIFS = ['Pièce manquante ou expirée', 'Non-conformité administrative', 'Non-conformité technique', 'Offre financière trop élevée', 'Offre anormalement basse', 'Qualification insuffisante', 'Dépôt hors délai', 'Autre'];
  var TON_ETAT = { ok: 'vert', na: 'gris', manquant: 'rouge', expire: 'rouge', corriger: 'ambre' };
  var NOM_ETAT = { ok: 'Prêt', na: 'Sans objet', manquant: 'Manquant', expire: 'Expiré', corriger: 'À corriger' };

  /* ───────── utilitaires ───────── */
  function offres() { return store.liste('offres'); }
  function persos() { return store.reglages().pieces || []; }
  function ctrl(o) { return M.controler(o, persos()); }
  function nomStatut(id) { var s = M.statut(M.STATUTS_OFFRE, id); return s ? t(s.nom) : id; }
  function badgeStatut(id) { return UI.badge(nomStatut(id), TON[id] || 'gris'); }
  function nomType(id) { var x = TYPES.filter(function (y) { return y[0] === id; })[0]; return x ? t(x[1]) : id || ''; }
  function ouverte(o) { return ['repere', 'preparation', 'controle', 'pret'].indexOf(o.statut) >= 0; }
  function badgeEcheance(o) {
    if (!o.dateLimite) return '';
    var txt = UI.date(o.dateLimite) + (o.heureLimite ? ' ' + o.heureLimite : '');
    if (!ouverte(o)) return txt;
    var e = M.echeance(o.dateLimite), mot = e.niveau === 'depasse' ? t('dépassée de {n} j', { n: -e.jours }) : e.jours === 0 ? t('aujourd\'hui') : t('dans {n} j', { n: e.jours });
    return h('span', null, txt + ' ', UI.badge(mot, e.niveau === 'depasse' || e.niveau === 'urgent' ? 'rouge' : e.niveau === 'proche' ? 'ambre' : 'gris'));
  }
  function couleurScore(p) { return p >= 90 ? 'var(--vert)' : p >= 60 ? 'var(--ambre)' : 'var(--rouge)'; }
  function rond(p) { return h('div', { class: 'rond', style: '--p:' + p + ';--col:' + couleurScore(p), role: 'img', 'aria-label': t('Score de préparation : {p} %', { p: p }) }, h('span', null, p + '%')); }
  function prochaineRef() { var an = new Date().getFullYear(), n = 0; offres().forEach(function (o) { var m = /^AO\/(\d{4})\/(\d+)$/.exec(o.ref || ''); if (m && +m[1] === an) n = Math.max(n, +m[2]); }); return 'AO/' + an + '/' + ('00' + (n + 1)).slice(-3); }
  function sauver(o, patch) { return store.sauver('offres', Object.assign({}, o, patch)); }

  /** Un dossier ne passe « Prêt à déposer » / « Déposé » que s'il n'a aucun point bloquant. */
  function peutPasser(o, statut) {
    if (statut !== 'pret' && statut !== 'depose') return true;
    var c = ctrl(o);
    if (c.pret) return true;
    UI.modale(t('Dossier non prêt'), h('div', null, h('p', null, t('{n} point(s) bloquant(s) à lever avant de passer à « {s} » :', { n: c.bloquants.length, s: nomStatut(statut) })),
      h('ul', null, c.bloquants.map(function (p) { return h('li', null, t(p.libelle) + (p.cle ? ' — ' + t(p.cle, p.vars) : ''), ''); }))), [{ label: t('Fermer') }]);
    return false;
  }
  function changerStatut(o, statut) {
    if (!peutPasser(o, statut)) return false;
    var patch = { statut: statut, historique: (o.historique || []).concat([{ date: M.aujourdhui(), statut: statut }]) };
    if (statut === 'depose' && !o.dateDepose) patch.dateDepose = M.aujourdhui();
    return sauver(o, patch);
  }

  /* ───────── Tableau de bord ───────── */
  function pageTableau(ctx) {
    var lignes = offres(), s = M.statsOffres(lignes);
    ctx.el.appendChild(h('div', { class: 'titre-page' }, h('h1', null, t('Tableau de bord')), h('a', { class: 'btn primaire ecriture', href: '#/offre' }, '+ ' + t('Nouvelle soumission'))));
    if (!lignes.length) {
      ctx.el.appendChild(h('div', { class: 'carte vide' }, h('p', null, t('Aucune soumission pour le moment.')), h('a', { class: 'btn primaire ecriture', href: '#/offre' }, t('Créer la première soumission')), ' ',
        h('button', { class: 'btn admin', onclick: function () { chargerDemo(); ctx.rendre(); } }, t('Charger des données de démonstration'))));
      return;
    }
    ctx.el.appendChild(h('div', { class: 'grille g4', style: 'margin-bottom:16px' },
      UI.tuile(t('Soumissions en cours'), s.enCours, t('{n} au total', { n: s.total })),
      UI.tuile(t('Échéances cette semaine'), s.semaine.length, t('à déposer dans les 7 jours'), s.semaine.length ? 'ambre' : ''),
      UI.tuile(t('Échéances dépassées'), s.depasses.length, t('non déposées'), s.depasses.length ? 'rouge' : ''),
      UI.tuile(t('Taux de réussite'), s.tauxReussite === null ? '—' : s.tauxReussite + ' %', t('{g} gagnée(s) sur {d} déposée(s)', { g: s.gagnees, d: s.deposees }), s.tauxReussite >= 30 ? 'vert' : ''),
      UI.tuile(t('Montant gagné'), UI.montant(s.montantGagne), t('HT')),
      UI.tuile(t('Montant en jeu'), UI.montant(s.montantEnJeu), t('offres déposées ou en évaluation')),
      UI.tuile(t('Délai moyen de préparation'), s.delaiPreparation === null ? '—' : t('{n} j', { n: s.delaiPreparation }), t('création → dépôt')),
      UI.tuile(t('Délais de recours ouverts'), s.recours.length, t('à examiner'), s.recours.length ? 'ambre' : '')));

    if (s.depasses.length) ctx.el.appendChild(h('div', { class: 'alerte rouge' }, h('b', null, t('Échéances dépassées : ')), s.depasses.map(function (o) { return o.ref + ' (' + o.objet + ') '; })));
    if (s.semaine.length) ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Échéances de la semaine')),
      h('div', { class: 'defile' }, h('table', null, h('tbody', null, s.semaine.map(function (o) {
        var c = ctrl(o);
        return h('tr', { class: 'clic', onclick: function () { ctx.aller('/offre', o.id); } }, h('td', null, o.ref), h('td', null, o.objet), h('td', null, o.maitre || ''), h('td', null, badgeEcheance(o)),
          h('td', null, badgeStatut(o.statut)), h('td', null, UI.badge(t('Préparation {p} %', { p: c.score }), c.pret ? 'vert' : c.score >= 60 ? 'ambre' : 'rouge')), h('td', null, c.bloquants.length ? UI.badge(t('{n} bloquant(s)', { n: c.bloquants.length }), 'rouge') : ''));
      }))))));
    if (s.recours.length) ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Délais de recours en cours')),
      h('p', { class: 'aide' }, t('Date indicative : 10 jours après la publication de l\'attribution provisoire. À vérifier dans l\'avis et la réglementation en vigueur.')),
      h('div', { class: 'defile' }, h('table', null, h('tbody', null, s.recours.map(function (o) {
        return h('tr', { class: 'clic', onclick: function () { ctx.aller('/offre', o.id); } }, h('td', null, o.ref), h('td', null, o.objet), h('td', null, badgeStatut(o.statut)), h('td', null, t('Fin du recours : {d}', { d: UI.date(M.finRecours(o.datePubAttribution)) })));
      }))))));

    var statuts = M.STATUTS_OFFRE.map(function (x) { return { label: t(x.nom), n: s.parStatut[x.id] || 0 }; }).filter(function (x) { return x.n; });
    var motifs = Object.keys(s.motifs).map(function (k) { return { label: t(k), n: s.motifs[k] }; }).sort(function (a, b) { return b.n - a.n; });
    var maitres = Object.keys(s.parMaitre).filter(Boolean).map(function (k) { return { label: k, n: s.parMaitre[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
    ctx.el.appendChild(h('div', { class: 'grille g2' },
      h('div', { class: 'carte' }, h('h2', null, t('Situation des soumissions')), UI.barres(statuts)),
      h('div', { class: 'carte' }, h('h2', null, t('Motifs de perte ou de rejet')), motifs.length ? UI.barres(motifs) : h('p', { class: 'aide' }, t('Aucun motif enregistré. Renseignez-le dans l\'onglet Suivi d\'une offre perdue ou rejetée : c\'est ce qui permet de s\'améliorer.')),
        h('h2', { style: 'margin-top:16px' }, t('Par maître d\'ouvrage')), UI.barres(maitres)),
      h('div', { class: 'carte' }, h('h2', null, t('Échéances par mois')), UI.courbeMois(s.parMois))));
  }

  /* ───────── Liste ───────── */
  function pageListe(ctx) {
    var f = { q: '', statut: '', type: '' }, zone = h('div');
    function filtrees() {
      var q = f.q.toLowerCase();
      return offres().filter(function (o) { return (!f.statut || o.statut === f.statut) && (!f.type || o.type === f.type) && (!q || [o.ref, o.objet, o.maitre].join(' ').toLowerCase().indexOf(q) >= 0); })
        .sort(function (a, b) { return (ouverte(b) - ouverte(a)) || String(a.dateLimite || '9').localeCompare(String(b.dateLimite || '9')); });
    }
    function dessiner() {
      UI.vider(zone); var l = filtrees();
      if (!l.length) { zone.appendChild(h('div', { class: 'carte vide' }, t('Aucune soumission ne correspond.'))); return; }
      zone.appendChild(h('div', { class: 'carte defile' }, h('table', null,
        h('thead', null, h('tr', null, [t('Référence'), t('Objet'), t('Maître d\'ouvrage'), t('Type'), t('Date limite'), t('Statut')].map(function (x) { return h('th', null, x); }), h('th', { class: 'num' }, t('Montant HT')), h('th', null, t('Dossier')))),
        h('tbody', null, l.map(function (o) {
          var c = ouverte(o) ? ctrl(o) : null;
          return h('tr', { class: 'clic', onclick: function () { ctx.aller('/offre', o.id); } }, h('td', null, o.ref), h('td', null, o.objet), h('td', null, o.maitre || ''), h('td', null, nomType(o.type)),
            h('td', null, badgeEcheance(o)), h('td', null, badgeStatut(o.statut)), h('td', { class: 'num' }, UI.montant(o.montantHT)),
            h('td', null, c ? UI.badge(c.score + ' %' + (c.bloquants.length ? ' · ' + t('{n} bloquant(s)', { n: c.bloquants.length }) : ''), c.pret ? 'vert' : c.score >= 60 ? 'ambre' : 'rouge') : ''));
        })))));
    }
    ctx.el.appendChild(h('div', { class: 'titre-page' }, h('h1', null, t('Soumissions')),
      h('button', { class: 'btn', onclick: function () {
        UI.telecharger('soumissions-' + M.aujourdhui() + '.csv', UI.csv([{ label: t('Référence'), cle: 'ref' }, { label: t('Objet'), cle: 'objet' }, { label: t('Maître d\'ouvrage'), cle: 'maitre' }, { label: t('Type'), val: function (o) { return nomType(o.type); } },
          { label: t('Date limite'), cle: 'dateLimite' }, { label: t('Statut'), val: function (o) { return nomStatut(o.statut); } }, { label: t('Montant HT'), cle: 'montantHT' }, { label: t('Date de dépôt'), cle: 'dateDepose' },
          { label: t('Rang'), cle: 'rang' }, { label: t('Motif'), cle: 'motifRejet' }, { label: t('Prochaine action'), cle: 'prochaineAction' }], filtrees()), 'text/csv');
      } }, t('Exporter (CSV)')), h('a', { class: 'btn primaire ecriture', href: '#/offre' }, '+ ' + t('Nouvelle soumission'))));
    ctx.el.appendChild(h('div', { class: 'outils' },
      h('input', { type: 'search', placeholder: t('Rechercher…'), 'aria-label': t('Rechercher'), oninput: function (e) { f.q = e.target.value; dessiner(); } }),
      h('select', { 'aria-label': t('Statut'), onchange: function (e) { f.statut = e.target.value; dessiner(); } }, h('option', { value: '' }, t('Tous les statuts')), M.STATUTS_OFFRE.map(function (s) { return h('option', { value: s.id }, t(s.nom)); })),
      h('select', { 'aria-label': t('Type'), onchange: function (e) { f.type = e.target.value; dessiner(); } }, h('option', { value: '' }, t('Tous les types')), TYPES.map(function (x) { return h('option', { value: x[0] }, t(x[1])); }))));
    ctx.el.appendChild(zone); dessiner();
  }

  /* ───────── Fiche ───────── */
  function pageOffre(ctx) {
    var o = ctx.param ? store.get('offres', ctx.param) : null, nouveau = !o, onglet = nouveau ? 'infos' : (sessionStorageGet('onglet') || 'dossier');
    if (nouveau) o = { ref: prochaineRef(), statut: 'repere', type: 'travaux', tva: 19, dateCreation: M.aujourdhui(), depot: 'papier', lignes: [{ designation: '', unite: '', qte: '', pu: '' }], check: {}, historique: [] };
    var corps = h('div'), entete = h('div');

    function dessinerEntete() {
      UI.vider(entete);
      var c = nouveau ? null : ctrl(o);
      entete.appendChild(h('div', { class: 'titre-page' }, h('h1', null, nouveau ? t('Nouvelle soumission') : o.ref + ' — ' + o.objet),
        nouveau ? null : badgeStatut(o.statut), nouveau ? null : h('span', null, badgeEcheance(o)),
        !nouveau && SUIVANT[o.statut] ? h('button', { class: 'btn ecriture', onclick: function () { var r = changerStatut(o, SUIVANT[o.statut]); if (r) { o = r; UI.toast(t('Passé à : {s}', { s: nomStatut(o.statut) })); dessiner(); } } }, t('Étape suivante') + ' → ' + nomStatut(SUIVANT[o.statut])) : null,
        h('a', { class: 'btn', href: '#/offres' }, t('Retour'))));
      if (c && ouverte(o)) entete.appendChild(h('div', { class: 'carte score' }, rond(c.score),
        h('div', null, h('b', null, c.pret ? t('Aucun point bloquant : le dossier peut être déposé.') : t('{n} point(s) bloquant(s) à lever avant le dépôt.', { n: c.bloquants.length })),
          h('div', { class: 'aide' }, t('{a} avertissement(s) · {n} point(s) contrôlé(s)', { a: c.avertissements.length, n: c.points.filter(function (p) { return p.etat !== 'na'; }).length })))));
    }
    function dessiner() {
      dessinerEntete();
      var noms = [['infos', 'Informations'], ['dossier', 'Dossier'], ['prix', 'Prix'], ['suivi', 'Suivi']];
      UI.vider(corps);
      corps.appendChild(h('div', { class: 'onglets', role: 'tablist' }, noms.map(function (n) {
        return h('button', { role: 'tab', class: onglet === n[0] ? 'actif' : '', disabled: nouveau && n[0] !== 'infos', onclick: function () { onglet = n[0]; sessionStorageSet('onglet', onglet); dessiner(); } }, t(n[1]));
      })));
      var zone = h('div'); corps.appendChild(zone);
      ({ infos: ongletInfos, dossier: ongletDossier, prix: ongletPrix, suivi: ongletSuivi })[onglet](zone);
      if (!store.peutEcrire('offres')) Array.prototype.forEach.call(zone.querySelectorAll('input,select,textarea,button'), function (x) { x.disabled = true; });
    }

    /* — Informations — */
    function ongletInfos(zone) {
      var form = h('form', { class: 'grille gform', novalidate: true });
      var F = function (nom, label, type, extra) { return UI.champ(Object.assign({ nom: nom, label: t(label), type: type, valeur: o[nom] }, extra || {})); };
      form.appendChild(F('ref', 'Référence de l\'appel d\'offres', 'text', { requis: true }));
      form.appendChild(F('objet', 'Objet', 'text', { requis: true, large: true }));
      form.appendChild(F('maitre', 'Maître d\'ouvrage / service contractant', 'text'));
      form.appendChild(F('type', 'Type de marché', 'select', { options: TYPES.map(function (x) { return [x[0], t(x[1])]; }) }));
      form.appendChild(F('dateLimite', 'Date limite de dépôt', 'date', { requis: true }));
      form.appendChild(F('heureLimite', 'Heure limite', 'time'));
      form.appendChild(F('depot', 'Mode de dépôt', 'select', { options: [['papier', t('Papier (enveloppes)')], ['electronique', t('Électronique')]] }));
      form.appendChild(F('lien', 'Lien vers le cahier des charges / l\'avis', 'url', { large: true }));
      form.appendChild(F('caution', 'Caution de soumission exigée', 'checkbox'));
      form.appendChild(F('visite', 'Visite des lieux obligatoire', 'checkbox'));
      form.appendChild(F('notes', 'Notes', 'textarea', { large: true }));
      function enregistrer() {
        var v = UI.lire(form);
        if (!String(v.ref).trim() || !String(v.objet).trim()) { UI.toast(t('La référence et l\'objet sont obligatoires.')); return; }
        if (offres().some(function (x) { return x.ref === v.ref && x.id !== o.id; })) { UI.toast(t('Cette référence existe déjà.')); return; }
        var r = sauver(o, v); UI.toast(t('Enregistré.'));
        if (nouveau) ctx.aller('/offre', r.id); else { o = r; dessiner(); }
      }
      zone.appendChild(h('div', { class: 'carte' }, form, h('div', { class: 'outils', style: 'margin-top:14px' },
        h('button', { class: 'btn primaire ecriture', type: 'button', onclick: enregistrer }, t('Enregistrer')),
        nouveau ? h('a', { class: 'btn', href: '#/offres' }, t('Annuler')) : h('button', { class: 'btn danger ecriture', type: 'button', onclick: function () { UI.confirmer(t('Supprimer définitivement cette soumission ?'), function () { store.supprimer('offres', o.id); ctx.aller('/offres'); }, t('Supprimer')); } }, t('Supprimer')))));
    }

    /* — Dossier : check-list et contrôle — */
    function ongletDossier(zone) {
      var c = ctrl(o), parFamille = {};
      c.points.forEach(function (p) { (parFamille[p.famille] = parFamille[p.famille] || []).push(p); });
      if (!o.dateLimite) zone.appendChild(h('div', { class: 'alerte' }, t('Renseignez la date limite de dépôt (onglet Informations) : la validité des pièces est jugée à cette date.')));
      zone.appendChild(h('div', { class: 'outils' }, h('button', { class: 'btn', onclick: function () { window.print(); } }, t('Imprimer le rapport de contrôle'))));
      var ordre = M.FAMILLES.concat(['Contrôles automatiques']);
      Object.keys(parFamille).sort(function (a, b) { return ordre.indexOf(a) - ordre.indexOf(b); }).forEach(function (fam) {
        zone.appendChild(h('div', { class: 'famille' }, t(fam)));
        var carte = h('div', { class: 'carte' }); zone.appendChild(carte);
        parFamille[fam].forEach(function (p) { carte.appendChild(ligne(p)); });
      });
    }
    function ligne(p) {
      var auto = p.id.indexOf('a_') === 0, m = M.modelePour(o.type, persos()).filter(function (x) { return x.id === p.id; })[0], cc = (o.check || {})[p.id] || {};
      function maj(patch) { var ch = Object.assign({}, o.check || {}); ch[p.id] = Object.assign({}, cc, patch); o = sauver(o, { check: ch }); dessiner(); }
      var droite = null, dates = null;
      if (!auto) {
        droite = h('div', { class: 'etat3' },
          h('button', { class: cc.etat === 'ok' ? 'on-ok' : '', 'aria-pressed': String(cc.etat === 'ok'), onclick: function () { maj({ etat: cc.etat === 'ok' ? '' : 'ok' }); } }, '✓ ' + t('Prêt')),
          h('button', { class: cc.etat === 'na' ? 'on-na' : '', 'aria-pressed': String(cc.etat === 'na'), onclick: function () { maj({ etat: cc.etat === 'na' ? '' : 'na' }); } }, t('Sans objet')));
        if (m && m.validite && cc.etat === 'ok') {
          dates = h('div', { class: 'dates' }, m.validite === 'date'
            ? h('label', null, t('Valable jusqu\'au'), h('input', { type: 'date', value: cc.valide || '', 'aria-label': t('Fin de validité'), onchange: function (e) { maj({ valide: e.target.value }); } }))
            : h('label', null, t('Émise le'), h('input', { type: 'date', value: cc.emis || '', 'aria-label': t('Date d\'émission'), onchange: function (e) { maj({ emis: e.target.value }); } })),
            h('button', { class: 'btn petit', onclick: function () { analyserPdf(m, cc, maj); } }, t('Lire un PDF…')));
        }
      }
      return h('div', { class: 'point' }, UI.badge(t(NOM_ETAT[p.etat] || p.etat), TON_ETAT[p.etat] || 'gris'),
        h('div', null, h('div', null, t(p.libelle), p.bloquant ? ' ' : '', p.bloquant ? UI.badge(t('Bloquant'), 'rouge') : null), p.cle ? h('div', { class: 'msg' }, t(p.cle, p.vars)) : null, dates), droite);
    }
    function analyserPdf(m, cc, maj) {
      var fic = h('input', { type: 'file', accept: 'application/pdf,image/*', style: 'display:none', onchange: function (e) {
        var f = e.target.files[0]; if (!f) return;
        if (!window.AutoDetect) { UI.toast(t('Lecture de PDF indisponible.')); return; }
        UI.toast(t('Lecture du document…'));
        AutoDetect.depuisFichier(f).then(function (r) { proposerDates(m, r, maj); }).catch(function (er) { UI.toast(t('Échec : {m}', { m: er.message || String(er) })); });
      } });
      fic.click();
    }
    function proposerDates(m, r, maj) {
      var txt = r.texte || '', dates = [], vu = {}, re = /(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/g, x;
      while ((x = re.exec(txt))) { var iso = x[3] + '-' + ('0' + x[2]).slice(-2) + '-' + ('0' + x[1]).slice(-2); if (!vu[iso] && +x[2] >= 1 && +x[2] <= 12) { vu[iso] = 1; dates.push(iso); } }
      var societe = (store.reglages().societe || '').trim(), alerte = null;
      if (societe && r.entreprise && r.entreprise.toLowerCase().indexOf(societe.toLowerCase().slice(0, 6)) < 0) alerte = h('div', { class: 'alerte' }, t('Le document semble établi au nom de « {e} », pas de « {s} ».', { e: r.entreprise, s: societe }));
      var cle = m.validite === 'date' ? 'valide' : 'emis';
      var corps = h('div', null, alerte, h('p', null, t('Vérifiez avant d\'enregistrer. Choisissez la date correspondante :')),
        dates.length ? h('div', { class: 'outils' }, dates.slice(0, 12).map(function (d) { return h('button', { class: 'btn', onclick: function () { var p = {}; p[cle] = d; maj(p); document.querySelectorAll('.fond').forEach(function (n) { n.remove(); }); } }, UI.date(d)); })) : h('p', { class: 'aide' }, t('Aucune date trouvée dans ce document.')),
        (r.avertissements || []).length ? h('p', { class: 'aide' }, r.avertissements.join(' ')) : null);
      UI.modale(t('Dates relevées dans le document'), corps, [{ label: t('Fermer') }]);
    }

    /* — Prix : bordereau, totaux, montant en lettres — */
    function ongletPrix(zone) {
      var lignes = (o.lignes && o.lignes.length ? o.lignes : [{}]).map(function (l) { return Object.assign({}, l); });
      var tot = h('div'), lettres, ecart = h('div', { class: 'aide' });
      function recalc(sauvegarder) {
        var tt = M.totaux(lignes, o.tva);
        UI.vider(tot);
        tot.appendChild(h('table', null, h('tbody', null,
          h('tr', null, h('td', null, t('Total HT')), h('td', { class: 'num' }, UI.montant(tt.ht))),
          h('tr', null, h('td', null, t('TVA ({p} %)', { p: tt.taux })), h('td', { class: 'num' }, UI.montant(tt.tva))),
          h('tr', null, h('td', null, h('b', null, t('Total TTC'))), h('td', { class: 'num' }, h('b', null, UI.montant(tt.ttc)))))));
        var ok = lettres && lettres.value && M.memeMontantLettres(lettres.value, M.montantEnLettres(tt.ttc));
        ecart.textContent = !lettres || !lettres.value ? '' : ok ? '✓ ' + t('Le montant en lettres correspond au total TTC.') : '⚠ ' + t('Le montant en lettres ne correspond pas : {l}', { l: M.montantEnLettres(tt.ttc) });
        if (sauvegarder) o = sauver(o, { lignes: lignes, montantHT: tt.ht, totalLettres: lettres ? lettres.value : o.totalLettres });
      }
      var corpsT = h('tbody');
      function lignesDom() {
        UI.vider(corpsT);
        lignes.forEach(function (l, i) {
          var total = h('td', { class: 'num' }, UI.nombre(M.arrondi((Number(l.qte) || 0) * (Number(l.pu) || 0))));
          function champ_(cle, type, w) { return h('input', { type: type, value: l[cle] === undefined ? '' : l[cle], step: type === 'number' ? 'any' : null, style: w ? 'min-width:' + w : null, 'aria-label': cle, onchange: function (e) { l[cle] = type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value; total.textContent = UI.nombre(M.arrondi((Number(l.qte) || 0) * (Number(l.pu) || 0))); recalc(true); } }); }
          corpsT.appendChild(h('tr', null, h('td', null, i + 1), h('td', null, champ_('designation', 'text', '220px')), h('td', null, champ_('unite', 'text', '70px')), h('td', null, champ_('qte', 'number', '90px')), h('td', null, champ_('pu', 'number', '110px')), total,
            h('td', null, h('button', { class: 'btn petit danger', 'aria-label': t('Retirer la ligne'), onclick: function () { lignes.splice(i, 1); if (!lignes.length) lignes.push({}); lignesDom(); recalc(true); } }, '✕'))));
        });
      }
      lettres = h('input', { value: o.totalLettres || '', placeholder: t('Montant en lettres (total TTC)'), 'aria-label': t('Montant en lettres'), onchange: function () { recalc(true); } });
      lignesDom();
      zone.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Bordereau des prix / devis quantitatif')),
        h('div', { class: 'defile' }, h('table', null, h('thead', null, h('tr', null, ['#', t('Désignation'), t('Unité'), t('Quantité'), t('Prix unitaire HT'), t('Total HT'), ''].map(function (x, i) { return h('th', { class: i >= 3 && i <= 5 ? 'num' : '' }, x); }))), corpsT)),
        h('div', { class: 'outils', style: 'margin-top:10px' },
          h('button', { class: 'btn', onclick: function () { lignes.push({}); lignesDom(); } }, '+ ' + t('Ajouter une ligne')),
          h('label', { class: 'champ', style: 'flex-direction:row;align-items:center;gap:6px' }, h('span', null, t('TVA')),
            h('select', { style: 'width:auto', onchange: function (e) { o = sauver(o, { tva: Number(e.target.value) }); recalc(true); } }, [19, 9, 0].map(function (v) { return h('option', { value: v, selected: Number(o.tva === undefined ? 19 : o.tva) === v }, v + ' %'); }))))));
      zone.appendChild(h('div', { class: 'carte' }, tot, h('label', { class: 'champ', style: 'margin-top:12px' }, h('span', null, t('Montant en lettres')), lettres),
        h('div', { class: 'outils', style: 'margin-top:8px' }, h('button', { class: 'btn', onclick: function () { lettres.value = M.montantEnLettres(M.totaux(lignes, o.tva).ttc); recalc(true); } }, t('Générer depuis le total TTC')), ecart),
        h('p', { class: 'aide' }, t('Le montant en lettres doit être identique à celui de la lettre de soumission et du bordereau : un écart est une cause d\'élimination.'))));
      recalc(false);
    }

    /* — Suivi : statut, résultat, motif, recours — */
    function ongletSuivi(zone) {
      var form = h('div', { class: 'grille gform' });
      var F = function (nom, label, type, extra) { return UI.champ(Object.assign({ nom: nom, label: t(label), type: type, valeur: o[nom] }, extra || {})); };
      form.appendChild(F('statut', 'Statut', 'select', { options: M.STATUTS_OFFRE.map(function (s) { return [s.id, t(s.nom)]; }) }));
      form.appendChild(F('dateDepose', 'Date de dépôt', 'date'));
      form.appendChild(F('datePubAttribution', 'Publication de l\'attribution provisoire', 'date'));
      form.appendChild(F('rang', 'Rang obtenu', 'number', { min: 1, pas: '1' }));
      form.appendChild(F('nbSoumissionnaires', 'Nombre de soumissionnaires', 'number', { min: 0, pas: '1' }));
      form.appendChild(F('montantMoinsDisant', 'Montant du moins-disant (DA)', 'number', { pas: '0.01', min: 0 }));
      form.appendChild(F('motifRejet', 'Motif de perte / rejet', 'select', { options: [['', '—']].concat(MOTIFS.map(function (x) { return [x, t(x)]; })) }));
      form.appendChild(F('prochaineAction', 'Prochaine action', 'text', { large: true }));
      form.appendChild(F('retour', 'Enseignements (ce qu\'il faudra faire différemment)', 'textarea', { large: true }));
      var fin = M.finRecours(o.datePubAttribution);
      zone.appendChild(h('div', { class: 'carte' }, form,
        fin && (o.statut === 'perdu' || o.statut === 'rejete') ? h('div', { class: 'alerte', style: 'margin-top:12px' }, t('Fin du délai de recours (indicatif, 10 jours) : {d}. À vérifier dans l\'avis d\'attribution.', { d: UI.date(fin) })) : null,
        h('div', { class: 'outils', style: 'margin-top:14px' }, h('button', { class: 'btn primaire', onclick: function () {
          var v = UI.lire(form), patch = Object.assign({}, v);
          if (v.statut !== o.statut) { if (!peutPasser(o, v.statut)) return; patch.historique = (o.historique || []).concat([{ date: M.aujourdhui(), statut: v.statut }]); if (v.statut === 'depose' && !v.dateDepose) patch.dateDepose = M.aujourdhui(); }
          o = sauver(o, patch); UI.toast(t('Enregistré.')); dessiner();
        } }, t('Enregistrer')))));
      if ((o.historique || []).length) zone.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Historique')), h('ul', { class: 'hist' }, o.historique.slice().reverse().map(function (x) { return h('li', null, UI.date(x.date) + ' — ', badgeStatut(x.statut)); }))));
    }

    ctx.el.appendChild(entete); ctx.el.appendChild(corps);
    dessiner();
  }
  function sessionStorageGet(k) { try { return sessionStorage.getItem('ao:' + k); } catch (e) { return ''; } }
  function sessionStorageSet(k, v) { try { sessionStorage.setItem('ao:' + k, v); } catch (e) { /* ignore */ } }

  /* ───────── Réglages ───────── */
  function pageReglages(ctx) {
    var cfg = store.reglages(), pieces = (cfg.pieces || []).slice();
    var societe = h('div', { class: 'grille gform' }, UI.champ({ nom: 'societe', label: t('Raison sociale'), valeur: cfg.societe }), UI.champ({ nom: 'nif', label: t('NIF'), valeur: cfg.nif }), UI.champ({ nom: 'rc', label: t('N° du registre du commerce'), valeur: cfg.rc }));
    var liste = h('div');
    function dessinerPieces() {
      UI.vider(liste);
      if (!pieces.length) liste.appendChild(h('p', { class: 'aide' }, t('Aucune pièce supplémentaire.')));
      pieces.forEach(function (p, i) {
        liste.appendChild(h('div', { class: 'outils' }, h('b', null, p.libelle), UI.badge(t(p.famille), 'gris'), p.bloquant ? UI.badge(t('Bloquant'), 'rouge') : null,
          h('button', { class: 'btn petit danger', onclick: function () { pieces.splice(i, 1); store.fixerReglages({ pieces: pieces }); dessinerPieces(); } }, t('Retirer'))));
      });
    }
    dessinerPieces();
    var lib = h('input', { placeholder: t('Libellé de la pièce'), 'aria-label': t('Libellé') });
    var fam = h('select', { 'aria-label': t('Famille') }, M.FAMILLES.map(function (x) { return h('option', { value: x }, t(x)); }));
    var val = h('select', { 'aria-label': t('Validité') }, [['', 'Sans limite de validité'], ['date', 'Date de fin de validité'], ['3', 'Émise depuis moins de 3 mois'], ['6', 'Émise depuis moins de 6 mois']].map(function (x) { return h('option', { value: x[0] }, t(x[1])); }));
    var bloq = h('input', { type: 'checkbox', id: 'bloq' });
    ctx.el.appendChild(h('div', { class: 'titre-page' }, h('h1', null, t('Réglages'))));
    ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Ma société')), societe,
      h('p', { class: 'aide' }, t('Sert à vérifier que les documents lus sont bien à votre nom.')),
      h('button', { class: 'btn primaire', onclick: function () { store.fixerReglages(UI.lire(societe)); UI.toast(t('Enregistré.')); } }, t('Enregistrer'))));
    ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Pièces supplémentaires à contrôler')),
      h('p', { class: 'aide' }, t('Ajoutez les pièces propres à vos appels d\'offres, en plus de la liste de base.')), liste,
      h('div', { class: 'outils' }, lib, fam, val, h('label', null, bloq, ' ' + t('Bloquant')), h('button', { class: 'btn primaire', onclick: function () {
        if (!lib.value.trim()) return;
        var p = { id: 'p' + Date.now().toString(36), famille: fam.value, libelle: lib.value.trim(), bloquant: bloq.checked };
        if (val.value) p.validite = val.value === 'date' ? 'date' : Number(val.value);
        pieces.push(p); store.fixerReglages({ pieces: pieces }); lib.value = ''; dessinerPieces();
      } }, t('Ajouter')))));
    if (store.integre()) ctx.el.appendChild(UI.blocComptes(store));
    ctx.el.appendChild(UI.blocConnexion(store, function () { ctx.rendre(); }));
    ctx.el.appendChild(UI.blocSauvegarde(store, 'prepa-offre', function () { ctx.rendre(); }));
    ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Données de démonstration')), h('div', { class: 'outils' },
      h('button', { class: 'btn', onclick: function () { chargerDemo(); UI.toast(t('Données de démonstration chargées.')); ctx.rendre(); } }, t('Charger la démonstration')),
      h('button', { class: 'btn danger', onclick: function () { UI.confirmer(t('Effacer toutes les soumissions de ce navigateur ?'), function () { store.remplacer('offres', []); ctx.rendre(); }, t('Effacer')); } }, t('Tout effacer')))));
    var blv = h('div'); ctx.el.appendChild(blv);
    BlocVersion.monter(blv, { site: VERSION, serveur: store.etat().version || '', ok: store.actif() ? undefined : true, libelles: { ancienne: 'non connecté', alerte: 'Le serveur n\'est pas à la même version : recopiez le dernier Code.gs puis « Nouveau déploiement ».' }, t: t });
  }

  /* ───────── Démonstration ───────── */
  function chargerDemo() {
    var auj = M.aujourdhui(), d = function (n) { return M.ajouterJours(auj, n); };
    function complet(type, ok, plus) {
      var ch = {}; M.modelePour(type, []).forEach(function (m) { if (ok.indexOf(m.id) >= 0 || ok === 'tout') ch[m.id] = { etat: 'ok', valide: M.ajouterMois(auj, 8), emis: d(-20) }; });
      return Object.assign(ch, plus || {});
    }
    function ligne(des, u, q, pu) { return { designation: des, unite: u, qte: q, pu: pu }; }
    function avecPrix(o, lignes) { var tt = M.totaux(lignes, 19); return Object.assign(o, { lignes: lignes, montantHT: tt.ht, totalLettres: M.montantEnLettres(tt.ttc) }); }
    var L1 = [ligne('Installation de chantier', 'forfait', 1, 850000), ligne('Terrassement en déblai', 'm3', 1200, 640), ligne('Béton armé pour fondations', 'm3', 85, 38000), ligne('Maçonnerie en élévation', 'm2', 640, 4200)];
    var L2 = [ligne('Ordinateur de bureau', 'unité', 40, 112000), ligne('Écran 24 pouces', 'unité', 40, 28000), ligne('Onduleur 1 kVA', 'unité', 40, 21000)];
    var L3 = [ligne('Étude topographique', 'forfait', 1, 450000), ligne('Étude géotechnique', 'forfait', 1, 780000)];
    var tousTrav = M.modelePour('travaux', []).map(function (m) { return m.id; });
    var offresDemo = [
      avecPrix({ ref: 'AO/2026/001', objet: 'Construction d\'une école primaire de 6 classes', maitre: 'APC de Béjaïa', type: 'travaux', statut: 'preparation', dateLimite: d(5), heureLimite: '10:00', depot: 'papier', caution: true, visite: true, dateCreation: d(-12),
        check: complet('travaux', tousTrav.filter(function (x) { return ['bilans', 'moyens_mat', 'planning', 'caution', 'enveloppes', 'mention', 'visite'].indexOf(x) < 0; }), { cnas: { etat: 'ok', valide: d(2) }, rc: { etat: 'ok', emis: d(-130) } }) }, L1),
      avecPrix({ ref: 'AO/2026/002', objet: 'Fourniture de 40 postes informatiques', maitre: 'Université de Béjaïa', type: 'fournitures', statut: 'pret', dateLimite: d(9), heureLimite: '14:00', depot: 'papier', dateCreation: d(-8),
        check: complet('fournitures', 'tout') }, L2),
      { ref: 'AO/2026/003', objet: 'Étude topographique et géotechnique - rocade Est', maitre: 'DTP de Tizi Ouzou', type: 'etudes', statut: 'repere', dateLimite: d(16), depot: 'papier', dateCreation: d(-1), lignes: [{}], check: {} },
      avecPrix({ ref: 'AO/2026/004', objet: 'Étude de sol - zone industrielle', maitre: 'ANIREF', type: 'etudes', statut: 'evaluation', dateLimite: d(-20), dateDepose: d(-21), depot: 'papier', dateCreation: d(-45), check: complet('etudes', 'tout') }, L3),
      avecPrix({ ref: 'AO/2025/031', objet: 'Aménagement de la cité administrative', maitre: 'Wilaya de Sétif', type: 'travaux', statut: 'gagne', dateLimite: d(-95), dateDepose: d(-96), dateCreation: d(-130), rang: 1, nbSoumissionnaires: 7, depot: 'papier', check: complet('travaux', 'tout') }, L1),
      avecPrix({ ref: 'AO/2025/028', objet: 'Réhabilitation de la piscine communale', maitre: 'APC de Bouira', type: 'travaux', statut: 'perdu', dateLimite: d(-60), dateDepose: d(-61), dateCreation: d(-90), datePubAttribution: d(-52), rang: 3, nbSoumissionnaires: 9, motifRejet: 'Offre financière trop élevée', depot: 'papier', check: complet('travaux', 'tout') }, L1),
      avecPrix({ ref: 'AO/2025/025', objet: 'Fourniture de mobilier de bureau', maitre: 'Direction du commerce de Boumerdès', type: 'fournitures', statut: 'rejete', dateLimite: d(-5), dateDepose: d(-6), dateCreation: d(-30), datePubAttribution: d(-2), motifRejet: 'Pièce manquante ou expirée', depot: 'papier', check: complet('fournitures', 'tout') }, L2)
    ];
    store.remplacer('offres', offresDemo.map(function (o, i) { return Object.assign({ id: 'demo' + i, tva: 19, historique: [{ date: o.dateCreation, statut: 'repere' }], maj: new Date().toISOString() }, o); }));
  }

  /* ───────── Démarrage ───────── */
  if (DEMO && store.vide()) chargerDemo();
  Shell.demarrer({
    nom: NOM, version: VERSION, cle: DEMO ? 'ao-demo' : 'ao', store: store, defaut: '/tableau', demo: DEMO,
    menu: [['/tableau', 'Tableau de bord'], ['/offres', 'Soumissions'], ['/offre', 'Nouvelle soumission', 'ecriture'], ['/reglages', 'Réglages', 'admin']],
    aide: { '/tableau': 'tableau', '/offres': 'creer', '/offre': 'dossier', '/reglages': 'pieces' },
    routes: { '/tableau': pageTableau, '/offres': pageListe, '/offre': pageOffre, '/reglages': pageReglages, '/nouveautes': Shell.pageNouveautes(NOM, NOUVEAUTES), '/aide': Aide.route(window.AIDE_AO, store) }
  });
  window.__ao = { store: store, chargerDemo: chargerDemo };
})();
