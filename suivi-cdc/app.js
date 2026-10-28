/* Suivi CDC — suivi des cahiers des charges édités (côté commanditaire). */
(function () {
  'use strict';
  var h = UI.h, t = I18n.t, M = Moteur;
  var VERSION = '1.1.0';
  var NOM = 'Suivi CDC';                         // nom de travail : une seule ligne à changer
  var DEMO = /[?&]demo=1/.test(location.search);   // ?demo=1 : démonstration isolée (données fictives, jamais mélangées aux vraies)
  var store = Store.creer({ prefix: DEMO ? 'cdc-demo' : 'cdc', tables: ['cahiers', 'reglages'], config: DEMO ? { mode: 'local' } : window.APP_CONFIG });

  var NOUVEAUTES = [['1.1.0', ['Version Apps Script (comptes et rôles) et version PHP / MySQL.', 'Aide intégrée par profil, avec captures, en français et en arabe.', 'Mode démonstration : ajoutez ?demo=1 à l\'adresse.']], ['1.0.0', ['Première version : saisie, liste, tableau de bord, colonnes personnalisées, import CSV.', 'Synchronisation avec Google Sheets (facultative).', 'Français et arabe, thème clair et sombre.']]];

  var TON = { brouillon: 'gris', redaction: 'gris', validation: 'bleu', publie: 'bleu', questions: 'ambre', offres: 'ambre', analyse: 'ambre', attribue: 'vert', infructueux: 'rouge', annule: 'gris' };
  var SUIVANT = { brouillon: 'redaction', redaction: 'validation', validation: 'publie', publie: 'offres', questions: 'offres', offres: 'analyse', analyse: 'attribue' };
  var TYPES = [['travaux', 'Travaux'], ['fournitures', 'Fournitures'], ['services', 'Services'], ['etudes', 'Études']];
  var COLS_FIXES = ['ref', 'intitule', 'client', 'type', 'responsable', 'statut', 'dateLimite', 'montantEstime'];

  /* ───────── utilitaires ───────── */
  function cahiers() { return store.liste('cahiers'); }
  function nomStatut(id) { var s = M.statut(M.STATUTS_CDC, id); return s ? t(s.nom) : id; }
  function badgeStatut(id) { return UI.badge(nomStatut(id), TON[id] || 'gris'); }
  function nomType(id) { var x = TYPES.filter(function (y) { return y[0] === id; })[0]; return x ? t(x[1]) : id || ''; }
  function badgeEcheance(r) {
    if (!r.dateLimite || M.clos(M.STATUTS_CDC, r.statut) || ['brouillon', 'redaction', 'validation'].indexOf(r.statut) >= 0) return UI.date(r.dateLimite);
    var e = M.echeance(r.dateLimite);
    var txt = e.niveau === 'depasse' ? t('dépassée de {n} j', { n: -e.jours }) : e.jours === 0 ? t('aujourd\'hui') : t('dans {n} j', { n: e.jours });
    return h('span', null, UI.date(r.dateLimite) + ' ', UI.badge(txt, e.niveau === 'depasse' || e.niveau === 'urgent' ? 'rouge' : e.niveau === 'proche' ? 'ambre' : 'gris'));
  }
  function responsables() { var o = {}; cahiers().forEach(function (r) { if (r.responsable) o[r.responsable] = 1; }); return Object.keys(o).sort(); }
  function colonnes() { return store.reglages().colonnes || []; }
  function moi() { try { return localStorage.getItem('cdc:moi') || ''; } catch (e) { return ''; } }
  function fixerMoi(v) { try { localStorage.setItem('cdc:moi', v); } catch (e) { /* ignore */ } }
  function prochaineRef() {
    var an = new Date().getFullYear(), n = 0;
    cahiers().forEach(function (r) { var m = /^CDC\/(\d{4})\/(\d+)$/.exec(r.ref || ''); if (m && +m[1] === an) n = Math.max(n, +m[2]); });
    return 'CDC/' + an + '/' + ('00' + (n + 1)).slice(-3);
  }
  function selectResp(valeur, onchange) {
    return h('select', { 'aria-label': t('Responsable'), onchange: onchange },
      h('option', { value: '' }, t('Tous les responsables')), responsables().map(function (r) { return h('option', { value: r, selected: r === valeur }, r); }));
  }

  /* ───────── Tableau de bord ───────── */
  function pageTableau(ctx) {
    var resp = moi() && responsables().indexOf(moi()) >= 0 ? moi() : '';
    function dessiner() {
      UI.vider(ctx.el);
      var lignes = cahiers().filter(function (r) { return !resp || r.responsable === resp; });
      var s = M.statsCahiers(lignes);
      ctx.el.appendChild(h('div', { class: 'titre-page' }, h('h1', null, t('Tableau de bord')),
        selectResp(resp, function (e) { resp = e.target.value; dessiner(); }),
        h('a', { class: 'btn primaire ecriture', href: '#/saisie' }, '+ ' + t('Nouveau cahier'))));
      if (!lignes.length) {
        ctx.el.appendChild(h('div', { class: 'carte vide' }, h('p', null, t('Aucun cahier des charges pour le moment.')),
          h('a', { class: 'btn primaire ecriture', href: '#/saisie' }, t('Saisir le premier cahier')), ' ',
          h('button', { class: 'btn admin', onclick: function () { chargerDemo(); ctx.rendre(); } }, t('Charger des données de démonstration'))));
        return;
      }
      ctx.el.appendChild(h('div', { class: 'grille g4', style: 'margin-bottom:16px' },
        UI.tuile(t('Cahiers au total'), s.total, t('{n} en cours', { n: s.enCours })),
        UI.tuile(t('En retard'), s.retard.length, t('date limite dépassée, sans clôture'), s.retard.length ? 'rouge' : ''),
        UI.tuile(t('Ouvertures cette semaine'), s.ouvertureProche.length, t('dans les 7 prochains jours'), s.ouvertureProche.length ? 'ambre' : ''),
        UI.tuile(t('Montant estimé'), UI.montant(s.montantEstime), t('tous cahiers')),
        UI.tuile(t('Montant attribué'), UI.montant(s.montantAttribue), s.montantEstime ? t('{p} % de l\'estimé', { p: Math.round(100 * s.montantAttribue / s.montantEstime) }) : ''),
        UI.tuile(t('Délai moyen de publication'), s.delaiMoyenPublication === null ? '—' : t('{n} j', { n: s.delaiMoyenPublication }), t('création → publication')),
        UI.tuile(t('Taux d\'infructueux'), s.tauxInfructueux === null ? '—' : s.tauxInfructueux + ' %', t('parmi les cahiers décidés'), s.tauxInfructueux > 25 ? 'rouge' : ''),
        UI.tuile(t('Offres par cahier'), s.offresMoyennes === null ? '—' : s.offresMoyennes, t('moyenne des cahiers avec offres'))));

      var aTraiter = s.retard.concat(s.ouvertureProche.filter(function (r) { return s.retard.indexOf(r) < 0; }));
      if (aTraiter.length) ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('À traiter')),
        h('div', { class: 'defile' }, h('table', null, h('tbody', null, aTraiter.map(function (r) {
          return h('tr', { class: 'clic', onclick: function () { ctx.aller('/saisie', r.id); } }, h('td', null, r.ref), h('td', null, r.intitule), h('td', null, r.responsable || ''), h('td', null, badgeStatut(r.statut)), h('td', null, badgeEcheance(r)));
        }))))));

      var statuts = M.STATUTS_CDC.map(function (x) { return { label: t(x.nom), n: s.parStatut[x.id] || 0 }; }).filter(function (x) { return x.n; });
      var types = TYPES.map(function (x) { return { label: t(x[1]), n: s.parType[x[0]] || 0 }; }).filter(function (x) { return x.n; });
      ctx.el.appendChild(h('div', { class: 'grille g2' },
        h('div', { class: 'carte' }, h('h2', null, t('État d\'avancement')), UI.barres(statuts)),
        h('div', { class: 'carte' }, h('h2', null, t('Par type de marché')), UI.barres(types), h('h2', { style: 'margin-top:16px' }, t('Cahiers créés par mois')), UI.courbeMois(s.parMois))));

      var rs = Object.keys(s.parResponsable).sort();
      if (rs.length > 1 || (rs.length === 1 && rs[0] !== '—')) ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Par responsable')),
        h('div', { class: 'defile' }, h('table', null,
          h('thead', null, h('tr', null, h('th', null, t('Responsable')), h('th', { class: 'num' }, t('Cahiers')), h('th', { class: 'num' }, t('Attribués')), h('th', { class: 'num' }, t('En retard')), h('th', { class: 'num' }, t('Montant attribué')))),
          h('tbody', null, rs.map(function (k) { var o = s.parResponsable[k]; return h('tr', null, h('td', null, k), h('td', { class: 'num' }, o.total), h('td', { class: 'num' }, o.attribues), h('td', { class: 'num' }, o.retard || ''), h('td', { class: 'num' }, UI.montant(o.montant))); }))))));
    }
    dessiner();
  }

  /* ───────── Liste ───────── */
  function pageListe(ctx) {
    var f = { q: '', statut: '', type: '', resp: moi() && responsables().indexOf(moi()) >= 0 ? moi() : '' };
    var zone = h('div');
    function filtrees() {
      var q = f.q.toLowerCase();
      return cahiers().filter(function (r) {
        return (!f.statut || r.statut === f.statut) && (!f.type || r.type === f.type) && (!f.resp || r.responsable === f.resp)
          && (!q || [r.ref, r.intitule, r.client, r.responsable, r.attributaire].join(' ').toLowerCase().indexOf(q) >= 0);
      }).sort(function (a, b) { return String(b.dateCreation || '').localeCompare(String(a.dateCreation || '')) || String(b.ref).localeCompare(String(a.ref)); });
    }
    function dessiner() {
      UI.vider(zone);
      var l = filtrees(), cols = colonnes();
      if (!l.length) { zone.appendChild(h('div', { class: 'carte vide' }, t('Aucun cahier ne correspond.'))); return; }
      zone.appendChild(h('div', { class: 'carte defile' }, h('table', null,
        h('thead', null, h('tr', null, [t('Référence'), t('Intitulé'), t('Client / service'), t('Type'), t('Responsable'), t('Statut'), t('Date limite')].map(function (x) { return h('th', null, x); }),
          h('th', { class: 'num' }, t('Montant estimé')), cols.map(function (c) { return h('th', null, c.nom); }))),
        h('tbody', null, l.map(function (r) {
          return h('tr', { class: 'clic', onclick: function () { ctx.aller('/saisie', r.id); } },
            h('td', null, r.ref), h('td', null, r.intitule), h('td', null, r.client || ''), h('td', null, nomType(r.type)), h('td', null, r.responsable || ''),
            h('td', null, badgeStatut(r.statut)), h('td', null, badgeEcheance(r)), h('td', { class: 'num' }, UI.montant(r.montantEstime)),
            cols.map(function (c) { return h('td', null, (r.perso || {})[c.id] || ''); }));
        })))));
      zone.appendChild(h('div', { class: 'aide' }, t('{n} cahier(s)', { n: l.length })));
    }
    ctx.el.appendChild(h('div', { class: 'titre-page' }, h('h1', null, t('Cahiers des charges')),
      h('button', { class: 'btn', onclick: function () {
        var cols = [{ label: t('Référence'), cle: 'ref' }, { label: t('Intitulé'), cle: 'intitule' }, { label: t('Client / service'), cle: 'client' }, { label: t('Type'), val: function (r) { return nomType(r.type); } },
          { label: t('Responsable'), cle: 'responsable' }, { label: t('Statut'), val: function (r) { return nomStatut(r.statut); } }, { label: t('Montant estimé'), cle: 'montantEstime' },
          { label: t('Date de création'), cle: 'dateCreation' }, { label: t('Date de publication'), cle: 'datePublication' }, { label: t('Date limite'), cle: 'dateLimite' }, { label: t('Date d\'ouverture'), cle: 'dateOuverture' },
          { label: t('Date d\'attribution'), cle: 'dateAttribution' }, { label: t('Offres reçues'), cle: 'offresRecues' }, { label: t('Attributaire'), cle: 'attributaire' }, { label: t('Montant attribué'), cle: 'montantAttribue' }, { label: t('Observations'), cle: 'observations' }]
          .concat(colonnes().map(function (c) { return { label: c.nom, val: function (r) { return (r.perso || {})[c.id]; } }; }));
        UI.telecharger('cahiers-' + M.aujourdhui() + '.csv', UI.csv(cols, filtrees()), 'text/csv');
      } }, t('Exporter (CSV)')),
      h('a', { class: 'btn primaire ecriture', href: '#/saisie' }, '+ ' + t('Nouveau cahier'))));
    ctx.el.appendChild(h('div', { class: 'outils' },
      h('input', { type: 'search', placeholder: t('Rechercher…'), 'aria-label': t('Rechercher'), oninput: function (e) { f.q = e.target.value; dessiner(); } }),
      h('select', { 'aria-label': t('Statut'), onchange: function (e) { f.statut = e.target.value; dessiner(); } }, h('option', { value: '' }, t('Tous les statuts')), M.STATUTS_CDC.map(function (s) { return h('option', { value: s.id }, t(s.nom)); })),
      h('select', { 'aria-label': t('Type'), onchange: function (e) { f.type = e.target.value; dessiner(); } }, h('option', { value: '' }, t('Tous les types')), TYPES.map(function (x) { return h('option', { value: x[0] }, t(x[1])); })),
      selectResp(f.resp, function (e) { f.resp = e.target.value; dessiner(); })));
    ctx.el.appendChild(zone);
    dessiner();
  }

  /* ───────── Saisie / fiche ───────── */
  function pageSaisie(ctx) {
    var ancien = ctx.param ? store.get('cahiers', ctx.param) : null;
    var r = ancien || { ref: prochaineRef(), statut: 'brouillon', type: 'travaux', dateCreation: M.aujourdhui(), responsable: moi(), perso: {} };
    var form = h('form', { class: 'grille gform', novalidate: true });
    var datalist = h('datalist', { id: 'dl-resp' }, responsables().map(function (x) { return h('option', { value: x }); }));
    var F = function (nom, label, type, extra) { return UI.champ(Object.assign({ nom: nom, label: t(label), type: type, valeur: r[nom] }, extra || {})); };
    form.appendChild(F('ref', 'Référence', 'text', { requis: true }));
    form.appendChild(F('intitule', 'Intitulé', 'text', { requis: true, large: true }));
    form.appendChild(F('client', 'Client / service contractant', 'text'));
    form.appendChild(F('type', 'Type de marché', 'select', { options: TYPES.map(function (x) { return [x[0], t(x[1])]; }) }));
    form.appendChild(F('responsable', 'Responsable (commercial / éditeur)', 'text', { liste: 'dl-resp' }));
    form.appendChild(F('statut', 'Statut', 'select', { options: M.STATUTS_CDC.map(function (s) { return [s.id, t(s.nom)]; }) }));
    form.appendChild(F('montantEstime', 'Montant estimé (DA)', 'number', { pas: '0.01', min: 0 }));
    form.appendChild(F('dateCreation', 'Date de création', 'date'));
    form.appendChild(F('datePublication', 'Date de publication', 'date'));
    form.appendChild(F('dateLimite', 'Date limite de remise des offres', 'date'));
    form.appendChild(F('dateOuverture', 'Date d\'ouverture des plis', 'date'));
    form.appendChild(F('dateAttribution', 'Date d\'attribution', 'date'));
    form.appendChild(F('offresRecues', 'Offres reçues', 'number', { min: 0, pas: '1' }));
    form.appendChild(F('attributaire', 'Attributaire', 'text'));
    form.appendChild(F('montantAttribue', 'Montant attribué (DA)', 'number', { pas: '0.01', min: 0 }));
    colonnes().forEach(function (c) {
      var v = (r.perso || {})[c.id];
      form.appendChild(UI.champ({ nom: 'perso:' + c.id, label: c.nom, type: c.type === 'liste' ? 'select' : c.type === 'nombre' ? 'number' : c.type === 'date' ? 'date' : 'text', valeur: v,
        options: c.type === 'liste' ? [['', '']].concat((c.options || '').split(',').map(function (x) { x = x.trim(); return [x, x]; }).filter(function (x) { return x[0]; })) : null }));
    });
    form.appendChild(F('observations', 'Observations', 'textarea', { large: true }));
    form.appendChild(datalist);

    function enregistrer(e) {
      if (e) e.preventDefault();
      var v = UI.lire(form), perso = {};
      Object.keys(v).forEach(function (k) { if (k.indexOf('perso:') === 0) { perso[k.slice(6)] = v[k]; delete v[k]; } });
      if (!String(v.intitule).trim() || !String(v.ref).trim()) { UI.toast(t('La référence et l\'intitulé sont obligatoires.')); return; }
      var doublon = cahiers().some(function (x) { return x.ref === v.ref && x.id !== r.id; });
      if (doublon) { UI.toast(t('Cette référence existe déjà.')); return; }
      if (v.dateLimite && v.datePublication && v.dateLimite < v.datePublication) { UI.toast(t('La date limite précède la date de publication.')); return; }
      var hist = (r.historique || []).slice();
      if (!ancien || ancien.statut !== v.statut) hist.push({ date: M.aujourdhui(), statut: v.statut });
      if (v.statut === 'publie' && !v.datePublication) v.datePublication = M.aujourdhui();
      if (v.responsable) fixerMoi(moi() || v.responsable);
      store.sauver('cahiers', Object.assign({}, r, v, { perso: perso, historique: hist }));
      UI.toast(t('Enregistré.')); ctx.aller('/cahiers');
    }
    form.addEventListener('submit', enregistrer);
    if (!store.peutEcrire('cahiers')) Array.prototype.forEach.call(form.querySelectorAll('input,select,textarea'), function (x) { x.disabled = true; });

    ctx.el.appendChild(h('div', { class: 'titre-page' }, h('h1', null, ancien ? t('Cahier {ref}', { ref: r.ref }) : t('Nouveau cahier des charges')),
      ancien && SUIVANT[r.statut] ? h('button', { class: 'btn ecriture', type: 'button', onclick: function () {
        var s = SUIVANT[r.statut], hist = (r.historique || []).concat([{ date: M.aujourdhui(), statut: s }]);
        var maj = Object.assign({}, r, { statut: s, historique: hist }); if (s === 'publie' && !maj.datePublication) maj.datePublication = M.aujourdhui();
        store.sauver('cahiers', maj); UI.toast(t('Passé à : {s}', { s: nomStatut(s) })); ctx.rendre();
      } }, t('Étape suivante') + ' → ' + nomStatut(SUIVANT[r.statut])) : null));
    ctx.el.appendChild(h('div', { class: 'carte' }, form,
      h('div', { class: 'outils', style: 'margin-top:14px' },
        h('button', { class: 'btn primaire ecriture', type: 'button', onclick: function () { enregistrer(); } }, t('Enregistrer')),
        h('a', { class: 'btn', href: '#/cahiers' }, t('Annuler')),
        ancien ? h('button', { class: 'btn danger ecriture', type: 'button', onclick: function () { UI.confirmer(t('Supprimer définitivement ce cahier ?'), function () { store.supprimer('cahiers', r.id); ctx.aller('/cahiers'); }, t('Supprimer')); } }, t('Supprimer')) : null)));
    if (ancien && (r.historique || []).length) ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Historique des statuts')),
      h('ul', { class: 'hist' }, r.historique.slice().reverse().map(function (x) { return h('li', null, UI.date(x.date) + ' — ', badgeStatut(x.statut)); }))));
  }

  /* ───────── Réglages ───────── */
  function pageReglages(ctx) {
    var cols = colonnes().slice();
    var listeCols = h('div');
    function sauverCols() { store.fixerReglages({ colonnes: cols }); }
    function dessinerCols() {
      UI.vider(listeCols);
      if (!cols.length) listeCols.appendChild(h('p', { class: 'aide' }, t('Aucune colonne personnalisée. Ajoutez les colonnes de votre suivi actuel.')));
      cols.forEach(function (c, i) {
        listeCols.appendChild(h('div', { class: 'outils' }, h('b', null, c.nom), UI.badge(t({ texte: 'Texte', nombre: 'Nombre', date: 'Date', liste: 'Liste' }[c.type] || 'Texte'), 'gris'), c.options ? h('span', { class: 'aide' }, c.options) : null,
          h('button', { class: 'btn petit danger', onclick: function () { UI.confirmer(t('Retirer cette colonne ? Les valeurs déjà saisies restent enregistrées.'), function () { cols.splice(i, 1); sauverCols(); dessinerCols(); }); } }, t('Retirer'))));
      });
    }
    dessinerCols();
    var nom = h('input', { placeholder: t('Nom de la colonne'), 'aria-label': t('Nom de la colonne') });
    var type = h('select', { 'aria-label': t('Type') }, [['texte', 'Texte'], ['nombre', 'Nombre'], ['date', 'Date'], ['liste', 'Liste']].map(function (x) { return h('option', { value: x[0] }, t(x[1])); }));
    var opts = h('input', { placeholder: t('Choix séparés par des virgules (type Liste)'), 'aria-label': t('Choix') });

    var moiSel = h('select', { 'aria-label': t('Mon nom'), onchange: function (e) { fixerMoi(e.target.value); UI.toast(t('Enregistré.')); } },
      h('option', { value: '' }, t('— personne —')), responsables().map(function (x) { return h('option', { value: x, selected: x === moi() }, x); }));
    var csvFic = h('input', { type: 'file', accept: '.csv,text/csv', style: 'display:none', onchange: function (e) {
      var fic = e.target.files[0]; if (!fic) return;
      UI.lireTexte(fic).then(function (txt) { var n = importerCsv(txt); UI.toast(t('{n} cahier(s) importé(s).', { n: n })); ctx.rendre(); }).catch(function (er) { UI.toast(t('Échec : {m}', { m: er.message })); });
    } });

    ctx.el.appendChild(h('div', { class: 'titre-page' }, h('h1', null, t('Réglages'))));
    ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Colonnes personnalisées')),
      h('p', { class: 'aide' }, t('Vos propres colonnes s\'ajoutent à la saisie, à la liste et à l\'export.')), listeCols,
      h('div', { class: 'outils' }, nom, type, opts, h('button', { class: 'btn primaire', onclick: function () {
        if (!nom.value.trim()) return;
        cols.push({ id: 'c' + Date.now().toString(36), nom: nom.value.trim(), type: type.value, options: type.value === 'liste' ? opts.value : '' });
        sauverCols(); nom.value = ''; opts.value = ''; dessinerCols();
      } }, t('Ajouter')))));
    ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Importer un suivi existant (CSV)')),
      h('p', { class: 'aide' }, t('La première ligne contient les noms de colonnes. Celles qui correspondent aux champs connus sont rangées au bon endroit ; les autres deviennent des colonnes personnalisées.')),
      h('div', { class: 'outils' }, h('button', { class: 'btn', onclick: function () { csvFic.click(); } }, t('Choisir un fichier CSV')), csvFic)));
    ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Mon espace')), h('label', { class: 'champ' }, h('span', null, t('Mon nom (filtre « mes cahiers » par défaut)')), moiSel)));
    if (store.integre()) ctx.el.appendChild(UI.blocComptes(store));
    ctx.el.appendChild(UI.blocConnexion(store, function () { ctx.rendre(); }));
    ctx.el.appendChild(UI.blocSauvegarde(store, 'suivi-cdc', function () { ctx.rendre(); }));
    ctx.el.appendChild(h('div', { class: 'carte' }, h('h2', null, t('Données de démonstration')),
      h('div', { class: 'outils' },
        h('button', { class: 'btn', onclick: function () { chargerDemo(); UI.toast(t('Données de démonstration chargées.')); ctx.rendre(); } }, t('Charger la démonstration')),
        h('button', { class: 'btn danger', onclick: function () { UI.confirmer(t('Effacer tous les cahiers de ce navigateur ?'), function () { store.remplacer('cahiers', []); ctx.rendre(); }, t('Effacer')); } }, t('Tout effacer')))));
    var blv = h('div'); ctx.el.appendChild(blv);
    BlocVersion.monter(blv, { site: VERSION, serveur: store.etat().version || '', ok: store.actif() ? undefined : true, libelles: { serveur: 'Serveur (Apps Script)', ancienne: 'non connecté', alerte: 'Le serveur n\'est pas à la même version : recopiez le dernier Code.gs puis « Nouveau déploiement ».' }, t: t });
  }

  /* ───────── Import CSV ───────── */
  var NOMS_CHAMPS = { ref: ['reference', 'ref', 'n', 'numero'], intitule: ['intitule', 'objet', 'designation', 'libelle'], client: ['client', 'client service', 'service contractant', 'maitre d ouvrage'], type: ['type', 'type de marche'],
    responsable: ['responsable', 'commercial', 'editeur'], statut: ['statut', 'etat', 'avancement'], montantEstime: ['montant estime', 'estimation', 'budget'], dateCreation: ['date de creation', 'creation'],
    datePublication: ['date de publication', 'publication'], dateLimite: ['date limite', 'date limite de remise', 'remise des offres'], dateOuverture: ['date d ouverture', 'ouverture des plis', 'ouverture'],
    dateAttribution: ['date d attribution', 'attribution'], offresRecues: ['offres recues', 'nombre d offres', 'offres'], attributaire: ['attributaire'], montantAttribue: ['montant attribue'], observations: ['observations', 'remarques', 'commentaire'] };
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’_\-]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function decouperCsv(txt) {
    txt = txt.replace(/^﻿/, ''); var sep = (txt.split('\n')[0].match(/;/g) || []).length >= (txt.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    var rows = [], row = [], cel = '', q = false;
    for (var i = 0; i < txt.length; i++) {
      var c = txt[i];
      if (q) { if (c === '"' && txt[i + 1] === '"') { cel += '"'; i++; } else if (c === '"') q = false; else cel += c; }
      else if (c === '"') q = true; else if (c === sep) { row.push(cel); cel = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cel); cel = ''; if (row.some(function (x) { return x !== ''; })) rows.push(row); row = []; }
      else cel += c;
    }
    row.push(cel); if (row.some(function (x) { return x !== ''; })) rows.push(row);
    return rows;
  }
  function dateIso(s) { s = String(s || '').trim(); var m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(s); if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : ''; }
  function importerCsv(txt) {
    var rows = decouperCsv(txt); if (rows.length < 2) throw new Error(t('Fichier vide'));
    var cols = colonnes().slice(), map = rows[0].map(function (hd) {
      var n = norm(hd), champ = null;
      Object.keys(NOMS_CHAMPS).forEach(function (k) { if (NOMS_CHAMPS[k].indexOf(n) >= 0) champ = k; });
      if (champ) return { champ: champ };
      if (!n) return null;
      var ex = cols.filter(function (c) { return norm(c.nom) === n; })[0];
      if (!ex) { ex = { id: 'c' + Date.now().toString(36) + cols.length, nom: hd.trim(), type: 'texte', options: '' }; cols.push(ex); }
      return { perso: ex.id };
    });
    var compte = 0, statutsParNom = {}; M.STATUTS_CDC.forEach(function (s) { statutsParNom[norm(s.nom)] = s.id; statutsParNom[s.id] = s.id; });
    var typesParNom = {}; TYPES.forEach(function (x) { typesParNom[norm(x[1])] = x[0]; typesParNom[x[0]] = x[0]; });
    var lignes = cahiers().slice();
    rows.slice(1).forEach(function (cells) {
      var r = { id: Store.nouvelId() + compte, statut: 'brouillon', type: 'travaux', perso: {}, dateCreation: M.aujourdhui() };
      map.forEach(function (m, i) {
        var v = (cells[i] || '').trim(); if (!m || v === '') return;
        if (m.perso) { r.perso[m.perso] = v; return; }
        if (/^date/.test(m.champ)) r[m.champ] = dateIso(v);
        else if (/^montant|offresRecues/.test(m.champ)) r[m.champ] = Number(v.replace(/\s/g, '').replace(',', '.')) || 0;
        else if (m.champ === 'statut') r.statut = statutsParNom[norm(v)] || 'brouillon';
        else if (m.champ === 'type') r.type = typesParNom[norm(v)] || 'travaux';
        else r[m.champ] = v;
      });
      if (!r.intitule && !r.ref) return;
      if (!r.ref) r.ref = 'IMP/' + ('000' + (lignes.length + 1)).slice(-3);
      if (!r.intitule) r.intitule = r.ref;
      lignes.push(r); compte++;
    });
    store.fixerReglages({ colonnes: cols });
    store.remplacer('cahiers', lignes.map(function (l) { return l.maj ? l : Object.assign({ maj: new Date().toISOString() }, l); }));
    return compte;
  }

  /* ───────── Démonstration ───────── */
  function chargerDemo() {
    var auj = M.aujourdhui(), d = function (n) { return M.ajouterJours(auj, n); };
    var base = [
      ['Construction d\'un groupe scolaire de 12 classes', 'APC de Tizi Ouzou', 'travaux', 'Samira Benali', 'attribue', -75, -60, -30, -28, -20, 18500000, 6, 17900000, 'ETB Djurdjura'],
      ['Fourniture de matériel informatique', 'Université de Constantine 1', 'fournitures', 'Karim Haddad', 'offres', -40, -28, -5, -4, null, 4200000, 5],
      ['Étude de réhabilitation du réseau d\'AEP', 'DRE de Sétif', 'etudes', 'Samira Benali', 'analyse', -55, -45, -12, -11, null, 2600000, 3],
      ['Nettoyage et gardiennage des locaux', 'Direction de la santé de Béjaïa', 'services', 'Karim Haddad', 'publie', -20, -10, 5, 6, null, 3100000],
      ['Aménagement de la voirie urbaine - lot 2', 'APC de Blida', 'travaux', 'Samira Benali', 'publie', -26, -14, -3, -2, null, 22400000],
      ['Acquisition de véhicules utilitaires', 'Wilaya d\'Oran', 'fournitures', 'Nadia Messaoudi', 'validation', -6, null, null, null, null, 9800000],
      ['Maintenance des ascenseurs', 'CHU de Annaba', 'services', 'Nadia Messaoudi', 'infructueux', -90, -80, -50, -49, null, 1500000, 0],
      ['Étude de faisabilité d\'une zone d\'activités', 'Agence foncière de Batna', 'etudes', 'Karim Haddad', 'redaction', -3, null, null, null, null, 5400000],
      ['Réalisation d\'un réseau d\'assainissement', 'APC de Tlemcen', 'travaux', 'Nadia Messaoudi', 'questions', -22, -12, 9, 10, null, 31000000],
      ['Fourniture de mobilier scolaire', 'Direction de l\'éducation de Médéa', 'fournitures', 'Samira Benali', 'brouillon', -1, null, null, null, null, 2300000],
      ['Gestion de la restauration universitaire', 'ONOU - résidence de Skikda', 'services', 'Karim Haddad', 'attribue', -120, -110, -80, -79, -70, 7600000, 4, 7100000, 'Sté El Ikram'],
      ['Rénovation de la salle de conférences', 'APC d\'Alger-Centre', 'travaux', 'Nadia Messaoudi', 'annule', -45, -35, null, null, null, 6400000]
    ];
    var lignes = base.map(function (b, i) {
      var r = { id: 'demo' + i, ref: 'CDC/' + new Date().getFullYear() + '/' + ('00' + (i + 1)).slice(-3), intitule: b[0], client: b[1], type: b[2], responsable: b[3], statut: b[4], dateCreation: d(b[5]), datePublication: b[6] === null ? '' : d(b[6]),
        dateLimite: b[7] === null ? '' : d(b[7]), dateOuverture: b[8] === null ? '' : d(b[8]), dateAttribution: b[9] === null ? '' : d(b[9]), montantEstime: b[10], offresRecues: b[11] === undefined ? '' : b[11], montantAttribue: b[12] === undefined ? '' : b[12],
        attributaire: b[13] || '', perso: {}, historique: [{ date: d(b[5]), statut: 'brouillon' }], maj: new Date().toISOString() };
      return r;
    });
    store.remplacer('cahiers', lignes);
  }

  /* ───────── Démarrage ───────── */
  if (DEMO && store.vide()) chargerDemo();
  Shell.demarrer({
    nom: NOM, version: VERSION, cle: DEMO ? 'cdc-demo' : 'cdc', store: store, defaut: '/tableau', demo: DEMO,
    menu: [['/tableau', 'Tableau de bord'], ['/cahiers', 'Cahiers'], ['/saisie', 'Saisie', 'ecriture'], ['/reglages', 'Réglages', 'admin']],
    aide: { '/tableau': 'tableau', '/cahiers': 'retrouver', '/saisie': 'saisir', '/reglages': 'colonnes' },
    routes: { '/tableau': pageTableau, '/cahiers': pageListe, '/saisie': pageSaisie, '/reglages': pageReglages, '/nouveautes': Shell.pageNouveautes(NOM, NOUVEAUTES), '/aide': Aide.route(window.AIDE_CDC, store) }
  });
  window.__cdc = { store: store, importerCsv: importerCsv, chargerDemo: chargerDemo };
})();
