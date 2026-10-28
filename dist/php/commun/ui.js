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
    if (store.integre()) return h('div', { class: 'carte' }, h('h2', null, t('Serveur et synchronisation')), h('p', null, store.mode() === 'gas' ? t('Cette application est servie par Apps Script : les données sont dans votre classeur Google Sheets.') : t('Cette application est servie par PHP : les données sont dans la base MySQL du serveur.')),
      h('div', { class: 'outils' }, h('button', { class: 'btn', onclick: function () { store.synchroniser().then(function () { toast(t('Synchronisé')); if (apres) apres(); }).catch(function (e) { toast(message(e)); }); } }, t('Relire les données depuis le serveur'))));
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


  /* ── Comptes (modes serveur) ── */
  var ROLES = [['admin', 'Administrateur'], ['editeur', 'Éditeur'], ['lecteur', 'Lecteur']];
  function message(e) { return t(e && e.message ? e.message : String(e)); }

  function modaleMotDePasse(store) {
    var f = h('div', { class: 'grille' }, champ({ nom: 'ancien', label: t('Mot de passe actuel'), type: 'password' }), champ({ nom: 'nouveau', label: t('Nouveau mot de passe'), type: 'password', aide: t('8 caractères au moins.') }));
    modale(t('Changer mon mot de passe'), f, [{ label: t('Annuler') }, { label: t('Enregistrer'), classe: 'primaire', action: function () {
      var v = lire(f); store.changerMotDePasse(v.ancien, v.nouveau).then(function () { toast(t('Mot de passe modifié.')); }).catch(function (e) { toast(message(e)); });
    } }]);
  }

  /** Gestion des comptes : réservée à l'administrateur, uniquement avec un serveur (Apps Script ou PHP). */
  function blocComptes(store) {
    var zone = h('div'), carte = h('div', { class: 'carte' }, h('h2', null, t('Comptes et rôles')),
      h('p', { class: 'aide' }, t('Administrateur : tout. Éditeur : saisit et modifie les données. Lecteur : consulte seulement.')), zone);
    function dessiner() {
      store.utilisateurs().then(function (liste) {
        vider(zone);
        zone.appendChild(h('div', { class: 'defile' }, h('table', null,
          h('thead', null, h('tr', null, [t('Adresse e-mail'), t('Nom'), t('Rôle'), t('Dernière connexion'), ''].map(function (x) { return h('th', null, x); }))),
          h('tbody', null, liste.map(function (u) {
            return h('tr', null, h('td', null, u.email), h('td', null, u.nom || ''),
              h('td', null, h('select', { 'aria-label': t('Rôle'), onchange: function (e) { store.sauverUtilisateur({ email: u.email, nom: u.nom, role: e.target.value }).then(function () { toast(t('Enregistré.')); }).catch(function (er) { toast(message(er)); dessiner(); }); } },
                ROLES.map(function (r) { return h('option', { value: r[0], selected: r[0] === u.role }, t(r[1])); }))),
              h('td', null, u.derniere ? String(u.derniere).replace('T', ' ').slice(0, 16) : '—'),
              h('td', null, h('button', { class: 'btn petit', onclick: function () {
                var f = h('div', null, champ({ nom: 'mot_de_passe', label: t('Nouveau mot de passe'), type: 'password', aide: t('8 caractères au moins.') }));
                modale(t('Nouveau mot de passe pour {e}', { e: u.email }), f, [{ label: t('Annuler') }, { label: t('Enregistrer'), classe: 'primaire', action: function () {
                  store.sauverUtilisateur({ email: u.email, nom: u.nom, role: u.role, mot_de_passe: lire(f).mot_de_passe }).then(function () { toast(t('Mot de passe modifié.')); }).catch(function (er) { toast(message(er)); }); } }]);
              } }, t('Mot de passe')), ' ', h('button', { class: 'btn petit danger', onclick: function () {
                confirmer(t('Supprimer le compte {e} ?', { e: u.email }), function () { store.supprimerUtilisateur(u.email).then(dessiner).catch(function (er) { toast(message(er)); }); }, t('Supprimer'));
              } }, t('Supprimer'))));
          })))));
        var f = h('div', { class: 'grille gform', style: 'margin-top:12px' }, champ({ nom: 'email', label: t('Adresse e-mail'), type: 'email' }), champ({ nom: 'nom', label: t('Nom'), type: 'text' }),
          champ({ nom: 'role', label: t('Rôle'), type: 'select', valeur: 'editeur', options: ROLES.map(function (r) { return [r[0], t(r[1])]; }) }), champ({ nom: 'mot_de_passe', label: t('Mot de passe provisoire'), type: 'password', aide: t('8 caractères au moins.') }));
        zone.appendChild(f);
        zone.appendChild(h('div', { class: 'outils', style: 'margin-top:10px' }, h('button', { class: 'btn primaire', onclick: function () {
          store.sauverUtilisateur(lire(f)).then(function () { toast(t('Compte créé.')); dessiner(); }).catch(function (er) { toast(message(er)); });
        } }, t('Créer le compte'))));
      }).catch(function (er) { vider(zone); zone.appendChild(h('div', { class: 'alerte rouge' }, message(er))); });
    }
    dessiner();
    return carte;
  }

  root.UI = { h: h, vider: vider, date: date, montant: montant, nombre: nombre, badge: badge, tuile: tuile, barres: barres, courbeMois: courbeMois, champ: champ, lire: lire,
    modale: modale, confirmer: confirmer, toast: toast, telecharger: telecharger, csv: csv, lireTexte: lireTexte, blocConnexion: blocConnexion, blocSauvegarde: blocSauvegarde, blocComptes: blocComptes, modaleMotDePasse: modaleMotDePasse, message: message };
})(typeof self !== 'undefined' ? self : this);
