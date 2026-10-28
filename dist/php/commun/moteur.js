/* moteur — logique pure des deux logiciels (aucun navigateur requis, testable en Node).
 *   Statuts, modèles de check-list (marchés publics algériens), contrôle « sans faute », prix, statistiques.
 * Le modèle de check-list est une base de départ : chaque pièce se règle dans l'application (Réglages). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Moteur = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ───────────── Dates ───────────── */
  function aujourdhui() { var d = new Date(); return iso(d); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function parse(s) { if (!s) return null; var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s)); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  /** Nombre de jours de a à b (b - a) ; null si une date manque. */
  function jours(a, b) { var x = parse(a), y = parse(b); return x && y ? Math.round((y - x) / 86400000) : null; }
  function ajouterJours(s, n) { var d = parse(s); if (!d) return ''; d.setDate(d.getDate() + n); return iso(d); }
  function ajouterMois(s, n) { var d = parse(s); if (!d) return ''; d.setMonth(d.getMonth() + n); return iso(d); }

  /* ───────────── Statuts ───────────── */
  // Logiciel A — cycle de vie d'un cahier des charges
  var STATUTS_CDC = [
    { id: 'brouillon', nom: 'Brouillon', phase: 0 },
    { id: 'redaction', nom: 'En rédaction', phase: 0 },
    { id: 'validation', nom: 'En validation', phase: 0 },
    { id: 'publie', nom: 'Publié', phase: 1 },
    { id: 'questions', nom: 'Questions / addendum', phase: 1 },
    { id: 'offres', nom: 'Offres reçues', phase: 2 },
    { id: 'analyse', nom: 'En analyse', phase: 2 },
    { id: 'attribue', nom: 'Attribué', phase: 3 },
    { id: 'infructueux', nom: 'Infructueux', phase: 3 },
    { id: 'annule', nom: 'Annulé', phase: 3 }
  ];
  // Logiciel B — cycle de vie d'une soumission
  var STATUTS_OFFRE = [
    { id: 'repere', nom: 'Repéré', phase: 0 },
    { id: 'preparation', nom: 'En préparation', phase: 1 },
    { id: 'controle', nom: 'En contrôle', phase: 1 },
    { id: 'pret', nom: 'Prêt à déposer', phase: 1 },
    { id: 'depose', nom: 'Déposé', phase: 2 },
    { id: 'evaluation', nom: 'En évaluation', phase: 2 },
    { id: 'gagne', nom: 'Gagné', phase: 3 },
    { id: 'perdu', nom: 'Perdu', phase: 3 },
    { id: 'rejete', nom: 'Rejeté', phase: 3 },
    { id: 'sanssuite', nom: 'Sans suite', phase: 3 },
    { id: 'nogo', nom: 'Abandonné (No-Go)', phase: 3 }
  ];
  function statut(liste, id) { for (var i = 0; i < liste.length; i++) if (liste[i].id === id) return liste[i]; return null; }
  function clos(liste, id) { var s = statut(liste, id); return !!s && s.phase === 3; }

  /* ───────────── Types de marché ───────────── */
  var TYPES_MARCHE = [
    { id: 'travaux', nom: 'Travaux' },
    { id: 'fournitures', nom: 'Fournitures' },
    { id: 'services', nom: 'Services' },
    { id: 'etudes', nom: 'Études' }
  ];

  /* ───────────── Modèle de check-list (Algérie, marchés publics) ─────────────
   * Trois enveloppes + enveloppe extérieure : dossier de candidature, offre technique, offre financière.
   * validite : 'date'  → la pièce porte une date de fin de validité à saisir ;
   *            nombre  → la pièce doit avoir été émise il y a au plus N mois à la date de dépôt ;
   *            absent  → pas de limite de validité.
   * types : liste des types de marché concernés (absent = tous). bloquant : l'absence élimine l'offre. */
  var FAMILLES = ['Candidature', 'Capacité', 'Offre technique', 'Offre financière', 'Forme et dépôt'];
  var MODELE = [
    { id: 'decl_cand', famille: 'Candidature', libelle: 'Déclaration de candidature signée et cachetée', bloquant: true },
    { id: 'decl_prob', famille: 'Candidature', libelle: 'Déclaration de probité signée et cachetée', bloquant: true },
    { id: 'statuts', famille: 'Candidature', libelle: 'Statuts de la société (sociétés uniquement)', bloquant: false },
    { id: 'pouvoirs', famille: 'Candidature', libelle: 'Pouvoirs / habilitation du signataire', bloquant: true },
    { id: 'rc', famille: 'Candidature', libelle: 'Extrait du registre du commerce (RC)', bloquant: true, validite: 3 },
    { id: 'nif', famille: 'Candidature', libelle: 'Carte / attestation d\'immatriculation fiscale (NIF)', bloquant: true },
    { id: 'nis', famille: 'Candidature', libelle: 'Numéro d\'identification statistique (NIS)', bloquant: false },
    { id: 'extrait_roles', famille: 'Candidature', libelle: 'Extrait de rôles apuré ou échéancier en cours de validité', bloquant: true, validite: 'date' },
    { id: 'cnas', famille: 'Candidature', libelle: 'Attestation de mise à jour CNAS', bloquant: true, validite: 'date' },
    { id: 'casnos', famille: 'Candidature', libelle: 'Attestation de mise à jour CASNOS (non-salariés)', bloquant: false, validite: 'date' },
    { id: 'casier', famille: 'Candidature', libelle: 'Extrait de casier judiciaire (n° 3) du dirigeant', bloquant: false, validite: 3 },
    { id: 'depot_comptes', famille: 'Candidature', libelle: 'Attestation de dépôt légal des comptes sociaux (CNRC)', bloquant: false, validite: 'date' },
    { id: 'bilans', famille: 'Capacité', libelle: 'Bilans financiers des trois dernières années', bloquant: false },
    { id: 'ca', famille: 'Capacité', libelle: 'Chiffre d\'affaires des trois dernières années', bloquant: false },
    { id: 'references', famille: 'Capacité', libelle: 'Références de projets similaires', bloquant: true },
    { id: 'bonne_exec', famille: 'Capacité', libelle: 'Attestations de bonne exécution', bloquant: false },
    { id: 'moyens_hum', famille: 'Capacité', libelle: 'Moyens humains : liste du personnel, CV et diplômes', bloquant: false },
    { id: 'moyens_mat', famille: 'Capacité', libelle: 'Moyens matériels : liste, cartes grises, justificatifs', bloquant: false },
    { id: 'qualification', famille: 'Capacité', libelle: 'Certificat de qualification et de classification professionnelles', bloquant: true, validite: 'date', types: ['travaux'] },
    { id: 'agrement', famille: 'Capacité', libelle: 'Agréments / autorisations propres à l\'activité', bloquant: false, validite: 'date' },
    { id: 'lettre_sout', famille: 'Offre technique', libelle: 'Lettre de soumission (offre technique) signée et cachetée', bloquant: true },
    { id: 'memoire', famille: 'Offre technique', libelle: 'Mémoire technique justificatif complet', bloquant: true },
    { id: 'planning', famille: 'Offre technique', libelle: 'Planning / délai d\'exécution', bloquant: false, types: ['travaux', 'services', 'etudes'] },
    { id: 'fiches_tech', famille: 'Offre technique', libelle: 'Fiches techniques et échantillons demandés', bloquant: false, types: ['fournitures'] },
    { id: 'cdc_signe', famille: 'Offre technique', libelle: 'Cahier des charges paraphé et portant « lu et accepté »', bloquant: true },
    { id: 'visite', famille: 'Offre technique', libelle: 'Attestation de visite des lieux (si exigée)', bloquant: false },
    { id: 'lettre_fin', famille: 'Offre financière', libelle: 'Lettre de soumission (offre financière) signée et cachetée', bloquant: true },
    { id: 'bordereau', famille: 'Offre financière', libelle: 'Bordereau des prix unitaires (BPU) rempli et signé', bloquant: true },
    { id: 'dqe', famille: 'Offre financière', libelle: 'Devis quantitatif et estimatif (DQE) rempli et signé', bloquant: true },
    { id: 'caution', famille: 'Offre financière', libelle: 'Caution / garantie de soumission (si exigée)', bloquant: false },
    { id: 'enveloppes', famille: 'Forme et dépôt', libelle: 'Trois enveloppes distinctes et cachetées, dans une enveloppe extérieure', bloquant: true },
    { id: 'mention', famille: 'Forme et dépôt', libelle: 'Mention exacte sur l\'enveloppe extérieure (référence et objet, « à ne pas ouvrir »)', bloquant: true },
    { id: 'exemplaires', famille: 'Forme et dépôt', libelle: 'Nombre d\'exemplaires demandé (original et copies)', bloquant: false },
    { id: 'pagination', famille: 'Forme et dépôt', libelle: 'Pages numérotées et sommaire à jour', bloquant: false }
  ];

  /** Modèle applicable à un type de marché (pièces ajoutées par l'utilisateur comprises). */
  function modelePour(type, perso) {
    var base = MODELE.filter(function (p) { return !p.types || p.types.indexOf(type) >= 0; });
    return base.concat((perso || []).filter(function (p) { return !p.types || p.types.indexOf(type) >= 0; }));
  }

  /* ───────────── Prix ───────────── */
  function arrondi(x) { return Math.round((Number(x) + Number.EPSILON) * 100) / 100; }
  /** lignes : [{ designation, unite, qte, pu }] → { ht, tva, ttc, incompletes } */
  function totaux(lignes, tauxTva) {
    var ht = 0, inc = 0, taux = tauxTva === undefined || tauxTva === '' || tauxTva === null ? 19 : Number(tauxTva);
    (lignes || []).forEach(function (l) {
      if (!String(l.designation || '').trim() && !(Number(l.qte) > 0) && !(Number(l.pu) > 0)) return;     // ligne vide
      var q = Number(l.qte), p = Number(l.pu);
      if (!(String(l.designation || '').trim()) || !isFinite(q) || q <= 0 || !isFinite(p) || p <= 0) inc++;
      ht += arrondi((isFinite(q) ? q : 0) * (isFinite(p) ? p : 0));
    });
    ht = arrondi(ht);
    var tva = arrondi(ht * taux / 100);
    return { ht: ht, tva: tva, ttc: arrondi(ht + tva), taux: taux, incompletes: inc };
  }

  /* ───────────── Montant en lettres (français) ───────────── */
  var U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  var D = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
  function moins100(n, final) {
    if (n < 20) return U[n];
    var d = Math.floor(n / 10), u = n % 10;
    if (d === 7 || d === 9) { var base = d === 7 ? 'soixante' : 'quatre-vingt'; var r = 10 + u; return base + (d === 7 && u === 1 ? ' et ' : '-') + U[r]; }
    if (d === 8) return u === 0 ? 'quatre-vingt' + (final ? 's' : '') : 'quatre-vingt-' + U[u];
    return D[d] + (u === 0 ? '' : (u === 1 ? ' et un' : '-' + U[u]));
  }
  function moins1000(n, final) {
    var c = Math.floor(n / 100), r = n % 100, s = '';
    if (c > 0) { s = (c > 1 ? U[c] + ' ' : '') + 'cent' + (c > 1 && r === 0 && final ? 's' : ''); }
    if (r > 0) s += (s ? ' ' : '') + moins100(r, final);
    return s;
  }
  function entierEnLettres(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'zéro';
    var parts = [], echelles = [[1e9, 'milliard'], [1e6, 'million']], reste = n, s;
    echelles.forEach(function (e) {
      var q = Math.floor(reste / e[0]);
      if (q > 0) { parts.push(moins1000(q, false) + ' ' + e[1] + (q > 1 ? 's' : '')); reste -= q * e[0]; }
    });
    var mille = Math.floor(reste / 1000); reste = reste % 1000;
    if (mille > 0) parts.push((mille === 1 ? '' : moins1000(mille, false) + ' ') + 'mille');
    if (reste > 0) parts.push(moins1000(reste, true));
    s = parts.join(' ');
    return s;
  }
  /** 1234.5 → « mille deux cent trente-quatre dinars algériens et cinquante centimes » */
  function montantEnLettres(x) {
    var v = arrondi(x), ent = Math.floor(v), cts = Math.round((v - ent) * 100);
    var s = entierEnLettres(ent) + (ent > 1 ? ' dinars algériens' : ' dinar algérien');
    if (cts > 0) s += ' et ' + entierEnLettres(cts) + (cts > 1 ? ' centimes' : ' centime');
    return s;
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[-\s]+/g, ' ').replace(/\bet\b/g, ' ').replace(/\s+/g, ' ').replace(/\bdinars?( algeriens?)?\b/g, '').replace(/\bcentimes?\b/g, '').trim(); }
  /** Les deux textes disent-ils le même montant ? (accents, tirets, pluriels de « dinar » ignorés) */
  function memeMontantLettres(a, b) { return norm(a) === norm(b); }

  /* ───────────── Contrôle « sans faute » ───────────── */
  // Les messages gardent leur modèle (cle) et leurs valeurs (vars) pour pouvoir être traduits par l'interface.
  function rendre(cle, vars) { return String(cle).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] !== undefined ? vars[k] : m; }); }
  function msg(cle, vars) { return { message: rendre(cle, vars), cle: cle, vars: vars || {} }; }
  /**
   * soum : une soumission. Retourne { points, score, bloquants, avertissements, pret }.
   * Chaque point : { id, famille, libelle, etat: 'ok'|'manquant'|'expire'|'corriger'|'na', bloquant, message }.
   * `maintenant` (AAAA-MM-JJ) sert aux tests ; le dépôt est jugé à la date limite (cas le plus prudent).
   */
  function controler(soum, perso, maintenant) {
    var now = maintenant || aujourdhui(), type = soum.type || 'travaux', coche = soum.check || {};
    var depot = soum.dateLimite || '';
    var points = [];
    function ajoute(p) { points.push(p); }

    modelePour(type, perso).forEach(function (m) {
      var c = coche[m.id] || {}, etat, mm = null;
      if (c.etat === 'na') { ajoute({ id: m.id, famille: m.famille, libelle: m.libelle, etat: 'na', bloquant: false, message: '' }); return; }
      if (c.etat !== 'ok') { etat = 'manquant'; mm = msg('Pièce non prête.'); }
      else {
        etat = 'ok';
        if (m.validite === 'date') {
          if (!c.valide) { etat = 'corriger'; mm = msg('Saisir la date de fin de validité.'); }
          else if (depot && jours(depot, c.valide) < 0) { etat = 'expire'; mm = msg('Expire le {v}, avant la date limite de dépôt ({d}).', { v: c.valide, d: depot }); }
          else if (!depot && jours(now, c.valide) < 0) { etat = 'expire'; mm = msg('Expirée depuis le {v}.', { v: c.valide }); }
        } else if (typeof m.validite === 'number') {
          if (!c.emis) { etat = 'corriger'; mm = msg('Saisir la date d\'émission.'); }
          else {
            var limite = ajouterMois(c.emis, m.validite), ref = depot || now;
            if (jours(ref, limite) < 0) { etat = 'expire'; mm = msg('Émise le {e} : a plus de {n} mois à la date de dépôt.', { e: c.emis, n: m.validite }); }
          }
        }
      }
      ajoute(Object.assign({ id: m.id, famille: m.famille, libelle: m.libelle, etat: etat, bloquant: !!m.bloquant && etat !== 'ok', message: '' }, mm || {}));
    });

    // Contrôles automatiques
    var auto = 'Contrôles automatiques';
    function auto_(id, libelle, ok, mm, bloquant) { ajoute(Object.assign({ id: id, famille: auto, libelle: libelle, etat: ok ? 'ok' : 'corriger', bloquant: !ok && !!bloquant, message: '' }, ok ? {} : mm)); }
    auto_('a_date', 'Date limite de dépôt renseignée', !!soum.dateLimite, msg('Renseigner la date limite de dépôt.'), true);
    if (soum.dateLimite) {
      var reste = jours(now, soum.dateLimite);
      auto_('a_delai', 'Date limite non dépassée', reste >= 0, msg('La date limite est dépassée de {n} jour(s).', { n: -reste }), true);
    }
    if (soum.caution) auto_('a_caution', 'Caution de soumission fournie (exigée par l\'appel d\'offres)', (coche.caution || {}).etat === 'ok', msg('Une caution est exigée : la cocher dans la liste ou obtenir l\'original.'), true);
    if (soum.visite) auto_('a_visite', 'Visite des lieux effectuée (obligatoire)', (coche.visite || {}).etat === 'ok', msg('La visite est obligatoire : joindre l\'attestation.'), true);
    var t = totaux(soum.lignes, soum.tva);
    var nonVides = (soum.lignes || []).some(function (l) { return String(l.designation || '').trim() || Number(l.qte) > 0 || Number(l.pu) > 0; });
    auto_('a_lignes', 'Bordereau des prix : aucune ligne incomplète', nonVides && t.incompletes === 0, nonVides ? msg('{n} ligne(s) sans désignation, quantité ou prix.', { n: t.incompletes }) : msg('Le bordereau est vide.'), true);
    auto_('a_total', 'Montant total de l\'offre supérieur à zéro', t.ttc > 0, msg('Le total de l\'offre est nul.'), true);
    if (soum.totalLettres || t.ttc > 0) {
      var okL = !!soum.totalLettres && memeMontantLettres(soum.totalLettres, montantEnLettres(t.ttc));
      auto_('a_lettres', 'Montant en lettres identique au montant en chiffres', okL, soum.totalLettres ? msg('Le montant en lettres ne correspond pas au total TTC calculé : {l}.', { l: montantEnLettres(t.ttc) }) : msg('Saisir le montant en lettres (total TTC).'), true);
    }
    if (soum.montantHT !== undefined && soum.montantHT !== '' && t.ht > 0) {
      auto_('a_coherence', 'Montant HT de la fiche identique au bordereau', Math.abs(Number(soum.montantHT) - t.ht) < 0.01, msg('La fiche indique {a} DA HT, le bordereau donne {b} DA.', { a: soum.montantHT, b: t.ht }), false);
    }

    var utiles = points.filter(function (p) { return p.etat !== 'na'; });
    var ok = utiles.filter(function (p) { return p.etat === 'ok'; }).length;
    var bloq = points.filter(function (p) { return p.bloquant; });
    var avert = points.filter(function (p) { return !p.bloquant && p.etat !== 'ok' && p.etat !== 'na'; });
    return { points: points, score: utiles.length ? Math.round(100 * ok / utiles.length) : 0, bloquants: bloq, avertissements: avert, pret: bloq.length === 0, totaux: t };
  }

  /* ───────────── Alertes de délai ───────────── */
  /** Jours restants avant la date limite ; { jours, niveau: 'depasse'|'urgent'|'proche'|'ok'|'' } */
  function echeance(dateLimite, maintenant) {
    var j = jours(maintenant || aujourdhui(), dateLimite);
    if (j === null) return { jours: null, niveau: '' };
    return { jours: j, niveau: j < 0 ? 'depasse' : j <= 3 ? 'urgent' : j <= 10 ? 'proche' : 'ok' };
  }
  /** Fin du délai de recours (indicatif : 10 jours après la publication de l'attribution provisoire). */
  function finRecours(datePublication) { return datePublication ? ajouterJours(datePublication, 10) : ''; }

  /* ───────────── Statistiques ───────────── */
  function compte(rows, cle) { var o = {}; rows.forEach(function (r) { var k = r[cle] || ''; o[k] = (o[k] || 0) + 1; }); return o; }
  function somme(rows, cle) { return rows.reduce(function (s, r) { var v = Number(r[cle]); return s + (isFinite(v) ? v : 0); }, 0); }

  /** Logiciel A. */
  function statsCahiers(rows, maintenant) {
    var now = maintenant || aujourdhui();
    var enCours = rows.filter(function (r) { return !clos(STATUTS_CDC, r.statut); });
    var retard = rows.filter(function (r) { return ['publie', 'questions'].indexOf(r.statut) >= 0 && r.dateLimite && jours(now, r.dateLimite) < 0; });
    var ouvertureProche = rows.filter(function (r) { var j = jours(now, r.dateLimite); return ['publie', 'questions', 'offres'].indexOf(r.statut) >= 0 && j !== null && j >= 0 && j <= 7; });
    var delais = rows.map(function (r) { return jours(r.dateCreation, r.datePublication); }).filter(function (j) { return j !== null && j >= 0; });
    var decides = rows.filter(function (r) { return r.statut === 'attribue' || r.statut === 'infructueux'; });
    var avecOffres = rows.filter(function (r) { return Number(r.offresRecues) > 0; });
    var parResp = {};
    rows.forEach(function (r) {
      var k = r.responsable || '—', o = parResp[k] || (parResp[k] = { total: 0, attribues: 0, retard: 0, montant: 0 });
      o.total++; if (r.statut === 'attribue') { o.attribues++; o.montant += Number(r.montantAttribue) || 0; }
    });
    retard.forEach(function (r) { var k = r.responsable || '—'; if (parResp[k]) parResp[k].retard++; });
    return {
      total: rows.length, enCours: enCours.length, parStatut: compte(rows, 'statut'), parType: compte(rows, 'type'),
      retard: retard, ouvertureProche: ouvertureProche,
      delaiMoyenPublication: delais.length ? Math.round(delais.reduce(function (a, b) { return a + b; }, 0) / delais.length) : null,
      montantEstime: somme(rows, 'montantEstime'), montantAttribue: somme(rows.filter(function (r) { return r.statut === 'attribue'; }), 'montantAttribue'),
      tauxInfructueux: decides.length ? Math.round(100 * rows.filter(function (r) { return r.statut === 'infructueux'; }).length / decides.length) : null,
      offresMoyennes: avecOffres.length ? Math.round(10 * somme(avecOffres, 'offresRecues') / avecOffres.length) / 10 : null,
      parResponsable: parResp,
      parMois: parMois(rows, 'dateCreation')
    };
  }

  function parMois(rows, cle) {
    var o = {}; rows.forEach(function (r) { var d = r[cle]; if (d && d.length >= 7) o[d.slice(0, 7)] = (o[d.slice(0, 7)] || 0) + 1; });
    return Object.keys(o).sort().map(function (k) { return { mois: k, n: o[k] }; });
  }

  /** Logiciel B. */
  function statsOffres(rows, maintenant) {
    var now = maintenant || aujourdhui();
    var enCours = rows.filter(function (r) { return !clos(STATUTS_OFFRE, r.statut); });
    var deposees = rows.filter(function (r) { return ['depose', 'evaluation', 'gagne', 'perdu', 'rejete'].indexOf(r.statut) >= 0; });
    var gagnees = rows.filter(function (r) { return r.statut === 'gagne'; });
    var semaine = rows.filter(function (r) { var j = jours(now, r.dateLimite); return ['repere', 'preparation', 'controle', 'pret'].indexOf(r.statut) >= 0 && j !== null && j >= 0 && j <= 7; })
      .sort(function (a, b) { return String(a.dateLimite).localeCompare(String(b.dateLimite)); });
    var depasses = rows.filter(function (r) { var j = jours(now, r.dateLimite); return ['repere', 'preparation', 'controle', 'pret'].indexOf(r.statut) >= 0 && j !== null && j < 0; });
    var motifs = {}; rows.filter(function (r) { return (r.statut === 'rejete' || r.statut === 'perdu') && r.motifRejet; }).forEach(function (r) { motifs[r.motifRejet] = (motifs[r.motifRejet] || 0) + 1; });
    var recours = rows.filter(function (r) { var f = finRecours(r.datePubAttribution); return (r.statut === 'perdu' || r.statut === 'rejete') && f && jours(now, f) >= 0; });
    var prep = rows.map(function (r) { return jours(r.dateCreation, r.dateDepose); }).filter(function (j) { return j !== null && j >= 0; });
    return {
      total: rows.length, enCours: enCours.length, parStatut: compte(rows, 'statut'), semaine: semaine, depasses: depasses, recours: recours,
      deposees: deposees.length, gagnees: gagnees.length,
      tauxReussite: deposees.length ? Math.round(100 * gagnees.length / deposees.length) : null,
      montantGagne: somme(gagnees, 'montantHT'), montantEnJeu: somme(rows.filter(function (r) { return ['depose', 'evaluation'].indexOf(r.statut) >= 0; }), 'montantHT'),
      motifs: motifs, delaiPreparation: prep.length ? Math.round(prep.reduce(function (a, b) { return a + b; }, 0) / prep.length) : null,
      parMaitre: compte(rows, 'maitre'),
      parMois: parMois(rows, 'dateLimite')
    };
  }

  return {
    aujourdhui: aujourdhui, jours: jours, ajouterJours: ajouterJours, ajouterMois: ajouterMois, parse: parse,
    STATUTS_CDC: STATUTS_CDC, STATUTS_OFFRE: STATUTS_OFFRE, statut: statut, clos: clos, TYPES_MARCHE: TYPES_MARCHE,
    FAMILLES: FAMILLES, MODELE: MODELE, modelePour: modelePour,
    totaux: totaux, arrondi: arrondi, entierEnLettres: entierEnLettres, montantEnLettres: montantEnLettres, memeMontantLettres: memeMontantLettres,
    controler: controler, echeance: echeance, finRecours: finRecours, statsCahiers: statsCahiers, statsOffres: statsOffres
  };
});
