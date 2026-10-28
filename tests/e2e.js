// Parcours de bout en bout dans Chromium (lancer un serveur statique à la racine du dépôt, puis :
//   node tests/e2e.js http://localhost:8765 dossier-de-captures [ar])
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const assert = require('node:assert');
const [base = 'http://localhost:8765', sortie = '.', lang = 'fr'] = process.argv.slice(2);

async function ouvrir(browser, app, cle) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, locale: 'fr-FR' });
  if (lang === 'ar') await ctx.addInitScript(c => localStorage.setItem(c + '-lang', 'ar'), cle);
  const p = await ctx.newPage(); const erreurs = [];
  p.on('pageerror', e => erreurs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) erreurs.push('CONSOLE ' + m.text()); });
  await p.goto(`${base}/${app}/index.html`); await p.waitForTimeout(300);
  return { p, erreurs, vus: async () => p.evaluate(() => I18n.textesVus()) };
}
const aller = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(200); };
const photo = (p, nom) => p.screenshot({ path: `${sortie}/${lang}-${nom}.png`, fullPage: true });

/** Le bouton « ? » ouvre l'aide au bon guide, avec ses captures ; le filtre par profil et la recherche fonctionnent. */
async function verifierAide(p, guide, nom) {
  await aller(p, '#/aide/' + guide); await p.waitForSelector(`details#guide-${guide}[open] .etape`);
  await p.waitForFunction(() => [...document.querySelectorAll('details[open] .etape img')].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 5000 });
  assert.ok(await p.locator(`details#guide-${guide}[open] .etape img`).count() >= 1, 'captures affichées');
  const total = await p.locator('details.guide').count();
  await p.click('.puces button:nth-child(4)');                         // profil « Lecteur »
  assert.ok(await p.locator('details.guide').count() < total, 'le profil filtre les guides');
  await p.click('.puces button:nth-child(1)'); await p.fill('input[type=search]', 'zzzzzz'); assert.ok(await p.locator('text=/Aucun guide|لا يوجد دليل/').count(), 'recherche sans résultat');
  await p.fill('input[type=search]', ''); await photo(p, nom + '-aide');
  // le bouton « ? » de l'en-tête mène au guide de la page courante
  await aller(p, nom === 'cdc' ? '#/saisie' : '#/offre'); assert.match(await p.getAttribute('.aide-btn', 'href'), /#\/aide\/(saisir|dossier)/);
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const tous = new Set();

  /* ───── Suivi CDC ───── */
  let { p, erreurs, vus } = await ouvrir(browser, 'suivi-cdc', 'cdc');
  await photo(p, 'cdc-vide');
  await p.click('text=/données de démonstration|بيانات تجريبية/'); await p.waitForTimeout(300);
  assert.ok(await p.locator('.tuile').count() >= 8, 'tuiles du tableau de bord');
  await photo(p, 'cdc-tableau');
  await aller(p, '#/cahiers'); assert.ok(await p.locator('tbody tr').count() === 12, '12 cahiers de démonstration'); await photo(p, 'cdc-liste');
  await p.fill('input[type=search]', 'groupe scolaire'); assert.strictEqual(await p.locator('tbody tr').count(), 1, 'recherche');
  // saisie d'un nouveau cahier
  await aller(p, '#/saisie');
  await p.fill('[name=intitule]', 'Test de saisie e2e'); await p.fill('[name=client]', 'APC test'); await p.fill('[name=montantEstime]', '1234567.5'); await p.fill('[name=dateLimite]', '2026-12-31');
  await photo(p, 'cdc-saisie');
  await p.click('button.primaire'); await p.waitForTimeout(300);
  assert.ok(await p.evaluate(() => window.__cdc.store.liste('cahiers').some(c => c.intitule === 'Test de saisie e2e' && c.montantEstime === 1234567.5)), 'cahier enregistré');
  // étape suivante
  const id = await p.evaluate(() => window.__cdc.store.liste('cahiers').find(c => c.intitule === 'Test de saisie e2e').id);
  await aller(p, '#/saisie/' + id); await p.click('.titre-page button.btn'); await p.waitForTimeout(200);
  assert.strictEqual(await p.evaluate(i => window.__cdc.store.get('cahiers', i).statut, id), 'redaction', 'étape suivante');
  // import CSV avec colonnes mixtes
  const n = await p.evaluate(() => window.__cdc.importerCsv('Référence;Objet;Client;Statut;Date limite;Montant estimé;Mon chef de projet\nX1;Pont;DTP;Publié;15/12/2026;1 500 000;Hamid\nX2;Route;APC;Attribué;;;Lyes'));
  assert.strictEqual(n, 2, 'import CSV');
  assert.ok(await p.evaluate(() => window.__cdc.store.reglages().colonnes.some(c => c.nom === 'Mon chef de projet')), 'colonne personnalisée créée à l\'import');
  await aller(p, '#/cahiers'); assert.ok((await p.locator('th').allInnerTexts()).some(x => /chef de projet/i.test(x)), 'colonne personnalisée affichée');
  await aller(p, '#/reglages'); await photo(p, 'cdc-reglages'); await aller(p, '#/nouveautes');
  await verifierAide(p, 'saisir', 'cdc');
  (await vus()).forEach(x => tous.add(x));
  assert.deepStrictEqual(erreurs, [], 'erreurs Suivi CDC');
  console.log('Suivi CDC : OK');

  /* ───── Prépa Offre ───── */
  ({ p, erreurs, vus } = await ouvrir(browser, 'prepa-offre', 'ao'));
  await p.click('text=/données de démonstration|بيانات تجريبية/'); await p.waitForTimeout(300);
  await photo(p, 'ao-tableau'); await aller(p, '#/offres'); await photo(p, 'ao-liste');
  const id1 = await p.evaluate(() => window.__ao.store.liste('offres').find(o => o.ref === 'AO/2026/001').id);
  await aller(p, '#/offre/' + id1); await p.waitForTimeout(200); await photo(p, 'ao-dossier');
  assert.ok(await p.locator('.point .badge:has-text("Bloquant"), .point .badge:has-text("مانع")').count() > 0, 'points bloquants visibles');
  // bloquer le passage à « Prêt » tant que le dossier a des points bloquants
  await p.evaluate(i => { const o = window.__ao.store.get('offres', i); window.__ao.store.sauver('offres', Object.assign({}, o, { statut: 'controle' })); }, id1); await aller(p, '#/offres'); await aller(p, '#/offre/' + id1);
  await p.click('.titre-page button.btn'); await p.waitForTimeout(200);
  assert.ok(await p.locator('.modale').count() === 1, 'fenêtre « dossier non prêt »'); await photo(p, 'ao-bloque'); await p.click('.modale .btn');
  assert.strictEqual(await p.evaluate(i => window.__ao.store.get('offres', i).statut, id1), 'controle', 'le statut n\'a pas changé');
  // cocher une pièce, la rendre « sans objet »
    await p.locator('.point', { hasText: /Bilans financiers|الميزانيات/ }).locator('.etat3 button').first().click();
  assert.strictEqual(await p.evaluate(i => window.__ao.store.get('offres', i).check.bilans.etat, id1), 'ok', 'pièce cochée');
  // onglet Prix
  await p.click('.onglets button:nth-child(3)'); await p.waitForTimeout(150); await photo(p, 'ao-prix');
  await p.click('text=/Générer depuis|إنشاء من/'); await p.waitForTimeout(150);
  const lettres = await p.evaluate(i => window.__ao.store.get('offres', i).totalLettres, id1); assert.ok(/dinars/.test(lettres), 'montant en lettres généré : ' + lettres);
  // onglet Suivi
  await p.click('.onglets button:nth-child(4)'); await p.waitForTimeout(150); await photo(p, 'ao-suivi');
  // nouvelle soumission
  await aller(p, '#/offre'); await p.fill('[name=objet]', 'Marché e2e'); await p.fill('[name=dateLimite]', '2026-12-20'); await photo(p, 'ao-nouvelle');
  await p.click('button.primaire'); await p.waitForTimeout(300);
  assert.ok(await p.evaluate(() => window.__ao.store.liste('offres').some(o => o.objet === 'Marché e2e')), 'soumission créée');
  await aller(p, '#/reglages'); await photo(p, 'ao-reglages'); await aller(p, '#/nouveautes');
  await verifierAide(p, 'dossier', 'ao');
  (await vus()).forEach(x => tous.add(x));
  assert.deepStrictEqual(erreurs, [], 'erreurs Prépa Offre');
  console.log('Prépa Offre : OK');

  require('fs').writeFileSync(`${sortie}/textes-vus.json`, JSON.stringify([...tous].sort(), null, 1));
  await browser.close();
})().catch(e => { console.error('ÉCHEC', e.message); process.exit(1); });
