// L'aide : français et arabe ont la même structure, chaque capture citée existe, chaque page a son guide.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const APPS = { 'suivi-cdc': require('../commun/aide-cdc.js'), 'prepa-offre': require('../commun/aide-ao.js') };
const PAGES = { 'suivi-cdc': { '/tableau': 'tableau', '/cahiers': 'retrouver', '/saisie': 'saisir', '/reglages': 'colonnes' }, 'prepa-offre': { '/tableau': 'tableau', '/offres': 'creer', '/offre': 'dossier', '/reglages': 'pieces' } };

for (const [app, contenu] of Object.entries(APPS)) {
  test(`${app} : le français et l'arabe disent la même chose, étape par étape`, () => {
    const { fr, ar } = contenu;
    assert.deepStrictEqual(ar.guides.map(g => g.id), fr.guides.map(g => g.id));
    fr.guides.forEach((g, i) => {
      const a = ar.guides[i];
      assert.strictEqual(a.etapes.length, g.etapes.length, `guide ${g.id} : nombre d'étapes`);
      assert.deepStrictEqual(a.roles, g.roles, `guide ${g.id} : profils`);
      g.etapes.forEach((e, k) => {
        assert.strictEqual(a.etapes[k].img, e.img, `guide ${g.id} étape ${k + 1} : même capture`);
        assert.strictEqual(!!a.etapes[k].conseil, !!e.conseil, `guide ${g.id} étape ${k + 1} : conseil dans les deux langues`);
      });
    });
    assert.strictEqual(ar.faq.length, fr.faq.length);
    assert.ok(fr.contact.includes('0670779792') && ar.contact.includes('0670779792'));
  });

  test(`${app} : toutes les captures citées existent (français et arabe)`, () => {
    for (const langue of ['fr', 'ar']) {
      for (const g of contenu[langue].guides) for (const e of g.etapes) {
        if (!e.img) continue;
        const f = path.join(__dirname, '..', app, 'aide', langue, e.img + '.jpg');
        assert.ok(fs.existsSync(f) && fs.statSync(f).size > 5000, `capture manquante : ${f}`);
      }
    }
  });

  test(`${app} : le bouton « ? » ouvre un guide qui existe`, () => {
    const ids = contenu.fr.guides.map(g => g.id);
    for (const guide of Object.values(PAGES[app])) assert.ok(ids.includes(guide), guide);
  });

  test(`${app} : chaque profil a au moins un guide`, () => {
    for (const role of ['admin', 'editeur', 'lecteur']) assert.ok(contenu.fr.guides.some(g => g.roles.includes(role)), role);
  });
}
