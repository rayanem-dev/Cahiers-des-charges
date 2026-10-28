// Toute chaîne passée à t() (et les libellés du moteur) doit avoir sa traduction arabe.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../commun/moteur.js');
const I18n = require('../commun/i18n.js');
global.I18n = I18n;
new Function(fs.readFileSync(path.join(__dirname, '../commun/ar.js'), 'utf8'))();

const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const litteraux = (src, re) => [...src.matchAll(re)].map(m => m[1].replace(/\\'/g, "'"));

test('traduction arabe complète', () => {
  const textes = new Set();
  ['suivi-cdc/app.js', 'prepa-offre/app.js', 'commun/shell.js', 'commun/ui.js', 'commun/aide.js'].forEach(f => litteraux(lire(f), /\bt\('((?:[^'\\]|\\.)*)'/g).forEach(x => textes.add(x)));
  litteraux(lire('appscript/Code.gs'), /echec_\('((?:[^'\\]|\\.)*)'/g).forEach(x => textes.add(x));
  litteraux(lire('php/core/api.php'), /echec\('((?:[^'\\]|\\.)*)'/g).forEach(x => textes.add(x.replace(/\\'/g, "'")));
  ['Administrateur', 'Éditeur', 'Lecteur', 'Aide', '© 2026 JawlaDev — Tous droits réservés'].forEach(x => textes.add(x));
  litteraux(lire('commun/moteur.js'), /\bmsg\('((?:[^'\\]|\\.)*)'/g).forEach(x => textes.add(x));
  M.MODELE.forEach(m => textes.add(m.libelle)); M.FAMILLES.forEach(x => textes.add(x));
  M.STATUTS_CDC.concat(M.STATUTS_OFFRE, M.TYPES_MARCHE).forEach(x => textes.add(x.nom));
  // listes de libellés passées à t() plus loin (motifs, états, familles automatiques, brique basdepage/boutoninstaller)
  ['Pièce manquante ou expirée', 'Non-conformité administrative', 'Non-conformité technique', 'Offre financière trop élevée', 'Offre anormalement basse', 'Qualification insuffisante', 'Dépôt hors délai', 'Autre',
    'Prêt', 'Sans objet', 'Manquant', 'Expiré', 'À corriger', 'Contrôles automatiques', 'Date limite de dépôt renseignée', 'Actualiser', 'Langue', 'Mode clair / sombre', 'Mode sombre', 'version', 'nouveautés',
    'Relire les données depuis le serveur', 'Sans limite de validité', 'Date de fin de validité', 'Émise depuis moins de 3 mois', 'Émise depuis moins de 6 mois', 'Texte', 'Nombre', 'Date', 'Liste', 'DA'].forEach(x => textes.add(x));
  const manquants = I18n.manquants('ar', [...textes].filter(x => !/ : $/.test(x)));
  assert.deepStrictEqual(manquants, [], 'sans traduction arabe : ' + JSON.stringify(manquants));
});

test('substitution des valeurs', () => {
  I18n.langue('ar');
  assert.strictEqual(I18n.t('dans {n} j', { n: 3 }), 'خلال 3 يوم');
  I18n.langue('fr');
  assert.strictEqual(I18n.t('dans {n} j', { n: 3 }), 'dans 3 j');
});
