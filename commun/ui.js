/* ui — petites fonctions d'interface communes aux deux logiciels (sans dépendance). */
(function (root) {
  'use strict';
  var t = function (s, v) { return root.I18n ? root.I18n.t(s, v) : s; };

  /** h('div', { class: 'carte', onclick: fn }, enfant, 'texte', …) */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'value') el.value = v;
      else if (k === 'checked' || k === 'selected' || k === 'disabled') el[k] = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) ajoute(el, arguments[i]);
    return el;
  }
  function ajoute(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { ajoute(el, x); });
    else el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function vider(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

  /* ── Formats ── */
  function date(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function montant(x, avecUnite) {
    if (x === '' || x === null || x === undefined || !isFinite(Number(x))) return '';
    var n = Number(x), s = n.toFixed(2).replace(/\.00$/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    if (/\./.test(s)) s = s.replace(/^(-?\d[\d ]*)\.(\d+)$/, function (m, a, b) { return a + ',' + b; });
    return avecUnite === false ? s : s + ' ' + t('DA');
  }
  function nombre(x) { return montant(x, false); }

  /* ── Pastilles et tuiles ── */
  function badge(texte, ton) { return h('span', { class: 'badge t-' + (ton || 'gris') }, texte); }
  function tuile(libelle, valeur, sous, ton) {
    return h('div', { class: 'tuile ' + (ton || '') }, h('div', { class: 'v' }, valeur), h('div', { class: 'l' }, libelle), sous ? h('div', { class: 's' }, sous) : null);
  }
  /** données : [{ label, n, ton? }] */
  function barres(donnees) {
    var max = Math.max.apply(null, [1].concat(donnees.map(function (d) { return d.n; })));
    if (!donnees.length) return h('div', { class: 'vide' }, t('Aucune donnée'));
    return h('div', null, donnees.map(function (d) {
      return h('div', { class: 'barre-l' }, h('span', { title: d.label }, d.label),
        h('div', { class: 'piste' }, h('div', { class: 'rempl', style: 'width:' + Math.round(100 * d.n / max) + '%' })), h('span', { class: 'n' }, d.n));
    }));
  }
  function courbeMois(serie) {
    if (!serie.length) return h('div', { class: 'vide' }, t('Aucune donnée'));
    var max = Math.max.apply(null, serie.map(function (s) { return s.n; }));
    return h('div', { class: 'mois' }, serie.slice(-12).map(function (s) {
      return h('div', { title: s.mois + ' : ' + s.n }, h('b', null, s.n), h('i', { style: 'height:' + Math.max(3, Math.round(80 * s.n / max)) + 'px' }), s.mois.slice(5) + '/' + s.mois.slice(2, 4));
    }));
  }

  /* ── Champs de formulaire ── */
  /** champ({ nom, label, type, options:[[val,libelle]], valeur, aide, requis, pas }) → <label> */
  function champ(o) {
    var ctrl, v = o.valeur === undefined || o.valeur === null ? '' : o.valeur;
    if (o.type === 'select') ctrl = h('select', { name: o.nom }, (o.options || []).map(function (op) { return h('option', { value: op[0], selected: String(op[0]) === String(v) }, op[1]); }));
    else if (o.type === 'textarea') ctrl = h('textarea', { name: o.nom, value: v });
    else if (o.type === 'checkbox') return h('label', { class: 'champ', style: 'flex-direction:row;align-items:center;gap:8px' }, h('input', { type: 'checkbox', name: o.nom, checked: !!v }), h('span', null, o.label));
    else ctrl = h('input', { type: o.type || 'text', name: o.nom, value: v, step: o.pas, min: o.min, required: o.requis, placeholder: o.placeholder, list: o.liste });
    return h('label', { class: 'champ' + (o.large ? ' plein' : '') }, h('span', null, o.label + (o.requis ? ' *' : '')), ctrl, o.aide ? h('span', { class: 'aide' }, o.aide) : null);
  }
  /** Lit un formulaire/conteneur : { nom: valeur } (cases à cocher = booléen, nombres = nombre). */
  function lire(racine) {
    var o = {};
    Array.prototype.forEach.call(racine.querySelectorAll('[name]'), function (el) {
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.type === 'number') o[el.name] = el.value === '' ? '' : Number(el.value);
      else o[el.name] = el.value;
    });
    return o;
  }

  /* ── Fenêtres ── */
  function modale(titre, contenu, boutons) {
    var fond = h('div', { class: 'fond', role: 'dialog', 'aria-modal': 'true' });
    function fermer() { if (fond.parentNode) fond.parentNode.removeChild(fond); }
    var pied = h('div', { class: 'pied' }, (boutons || [{ label: t('Fermer') }]).map(function (b) {
      return h('button', { class: 'btn ' + (b.classe || ''), type: 'button', onclick: function () { if (!b.action || b.action(fond) !== false) fermer(); } }, b.label);
    }));
    fond.appendChild(h('div', { class: 'modale' }, h('h2', null, titre), contenu, pied));
    fond.addEventListener('click', function (e) { if (e.target === fond) fermer(); });
    document.body.appendChild(fond);
    var premier = fond.querySelector('input,select,textarea,button'); if (premier) premier.focus();
    return { fermer: fermer, el: fond };
  }
  function confirmer(question, ok, libelle) { modale(t('Confirmation'), h('p', null, question), [{ label: t('Annuler') }, { label: libelle || t('Confirmer'), classe: 'primaire', action: function () { ok(); } }]); }
  function toast(msg) { var e = h('div', { class: 'toast', role: 'status' }, msg); document.body.appendChild(e); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 2600); }

  /* ── Fichiers ── */
  function telecharger(nom, texte, mime) {
    var blob = new Blob(['﻿' + texte], { type: (mime || 'text/plain') + ';charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nom; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csv(colonnes, lignes) {
    function cel(v) { v = v === null || v === undefined ? '' : String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    return [colonnes.map(function (c) { return cel(c.label); }).join(';')].concat(lignes.map(function (l) { return colonnes.map(function (c) { return cel(typeof c.val === 'function' ? c.val(l) : l[c.cle]); }).join(';'); })).join('\r\n');
  }
  function lireTexte(fichier) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(fichier); }); }

  /* ── Blocs de Réglages communs ── */
  function blocConnexion(store, apres) {
    var c = store.connexion(), etat = h('div', { class: 'aide' });
    var zone = h('div', { class: 'grille gform' },
      champ({ nom: 'url', label: t('Adresse du serveur (Apps Script, …/exec)'), valeur: c.url, large: true, aide: t('Laisser vide pour travailler uniquement dans ce navigateur (mode démo).') }),
      champ({ nom: 'cle', label: t('Clé d\'accès'), valeur: c.cle, type: 'password' }));
    function enregistrer() { store.fixerConnexion(lire(zone)); }
    return h('div', { class: 'carte' }, h('h2', null, t('Serveur et synchronisation')), zone,
      h('div', { class: 'outils', style: 'margin-top:10px' },
        h('button', { class: 'btn primaire', onclick: function () {
          enregistrer(); etat.textContent = t('Connexion…');
          store.synchroniser().then(function (r) { etat.textContent = r.mode === 'sync' ? t('Synchronisé avec le serveur (v{v}).', { v: r.version || '?' }) : t('Mode local (aucun serveur).'); if (apres) apres(); })
            .catch(function (e) { etat.textContent = t('Échec : {m}', { m: e.message }); });
        } }, t('Enregistrer et synchroniser')), etat));
  }
  function blocSauvegarde(store, nomFichier, apres) {
    var f = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: function (e) {
      var fic = e.target.files[0]; if (!fic) return;
      lireTexte(fic).then(function (txt) { store.importer(JSON.parse(txt)); toast(t('Données importées.')); if (apres) apres(); }).catch(function (er) { toast(t('Échec : {m}', { m: er.message })); });
    } });
    return h('div', { class: 'carte' }, h('h2', null, t('Sauvegarde')),
      h('p', { class: 'aide' }, t('Exportez régulièrement une copie de vos données.')),
      h('div', { class: 'outils' },
        h('button', { class: 'btn', onclick: function () { telecharger(nomFichier + '-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(store.exporter(), null, 1), 'application/json'); } }, t('Exporter (JSON)')),
        h('button', { class: 'btn', onclick: function () { f.click(); } }, t('Importer')), f));
  }

  root.UI = { h: h, vider: vider, date: date, montant: montant, nombre: nombre, badge: badge, tuile: tuile, barres: barres, courbeMois: courbeMois, champ: champ, lire: lire,
    modale: modale, confirmer: confirmer, toast: toast, telecharger: telecharger, csv: csv, lireTexte: lireTexte, blocConnexion: blocConnexion, blocSauvegarde: blocSauvegarde };
})(typeof self !== 'undefined' ? self : this);
