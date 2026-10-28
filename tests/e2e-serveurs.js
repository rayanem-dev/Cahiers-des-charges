// Parcours navigateur des versions serveur : PHP + MySQL (vrai serveur PHP et vraie base) et Apps Script (page de dist/ + serveur simulé).
//   node tests/e2e-serveurs.js [php|gas|tous] [dossier-de-captures]
// Prérequis : npm run build (dist/), Chromium (Playwright), pour PHP : base MySQL (voir tests/php.test.js).
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { monde } = require('./fake-google.js');

const quoi = process.argv[2] || 'tous', sortie = process.argv[3] || fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-'));
const racine = path.join(__dirname, '..');
const DB = { hote: process.env.TEST_DB_HOTE || 'localhost', base: process.env.TEST_DB_BASE || 'cdc_test', utilisateur: process.env.TEST_DB_USER || 'cdc', mot_de_passe: process.env.TEST_DB_PASS || 'cdcpass' };
const attendre = ms => new Promise(r => setTimeout(r, ms));

/** Parcours commun (même interface dans les deux versions). `ouvrir()` rend une page neuve sur l'application. */
async function parcours(nom, ouvrir, photo) {
  const erreurs = [];
  let p = await ouvrir(erreurs);
  try { await parcoursInterne(nom, p, erreurs, photo); } catch (e) { await photo(p, 'ECHEC').catch(() => {}); console.error('URL au moment de l\'échec :', p.url(), '| erreurs console :', erreurs); throw e; }
}
async function parcoursInterne(nom, p, erreurs, photo) {
  const connecter = async (email, mdp, code) => {
    await p.fill('input[name=email]', email); await p.fill('input[name=mot_de_passe]', mdp);
    if (code) await p.fill('input[name=code]', code);
    await p.click('form button[type=submit]');
  };
  // 1. première installation
  await p.waitForSelector('text=Installation'); await photo(p, 'connexion-installation');
  await p.fill('input[name=email]', 'admin@exemple.dz'); await p.fill('input[name=mot_de_passe]', 'motdepasse1'); await p.fill('input[name=code]', 'mauvais-code');
  await p.click('form button[type=submit]'); await p.waitForSelector('.alerte.rouge:has-text("incorrect")');
  await connecter('admin@exemple.dz', 'motdepasse1', 'code-secret');
  await p.waitForSelector('.utilisateur:has-text("admin@exemple.dz")');
  assert.ok(await p.locator('.utilisateur .badge:has-text("Administrateur")').count(), 'badge administrateur');
  // 2. données de démonstration puis comptes
  await p.click('text=Charger des données de démonstration'); await p.waitForSelector('tbody tr', { timeout: 5000 }).catch(() => {});
  await p.evaluate(() => { location.hash = '#/reglages'; }); await p.waitForSelector('text=Comptes et rôles');
  await photo(p, 'comptes');
  const creer = async (email, role, mdp) => {
    const bloc = p.locator('.carte:has(h2:has-text("Comptes et rôles"))');
    await bloc.locator('input[name=email]').fill(email); await bloc.locator('select[name=role]').selectOption(role); await bloc.locator('input[name=mot_de_passe]').fill(mdp);
    await bloc.locator('button:has-text("Créer le compte")').click(); await bloc.locator(`td:has-text("${email}")`).waitFor();
  };
  await creer('editeur@exemple.dz', 'editeur', 'motdepasse2'); await creer('lecteur@exemple.dz', 'lecteur', 'motdepasse3');
  // mot de passe trop court : message d'erreur du serveur affiché
  const bloc = p.locator('.carte:has(h2:has-text("Comptes et rôles"))');
  await bloc.locator('input[name=email]').fill('court@exemple.dz'); await bloc.locator('input[name=mot_de_passe]').fill('abc'); await bloc.locator('button:has-text("Créer le compte")').click();
  await p.waitForSelector('.toast:has-text("8 caractères")');
  // 3. déconnexion / lecteur : lecture seule
  await p.click('button:has-text("Déconnexion")'); await p.waitForSelector('text=Connexion');
  await connecter('lecteur@exemple.dz', 'motdepasse3');
  await p.waitForSelector('.utilisateur:has-text("lecteur@exemple.dz")');
  await p.evaluate(() => { location.hash = '#/cahiers'; }); await p.waitForSelector('tbody tr');
  assert.strictEqual(await p.locator('.menu a:has-text("Réglages")').count(), 0, 'le lecteur ne voit pas Réglages');
  assert.strictEqual(await p.locator('.menu a:has-text("Saisie"), .menu a:has-text("Nouvelle soumission")').count(), 0, 'le lecteur ne voit pas la saisie');
  assert.strictEqual(await p.locator('.btn.ecriture:visible').count(), 0, 'aucun bouton de modification visible');
  await p.evaluate(() => { location.hash = '#/reglages'; }); await p.waitForSelector('text=Réservé à l\'administrateur');
  // une écriture forcée est refusée par le serveur
  const refus = await p.evaluate(async () => { const s = (window.__cdc || window.__ao).store; const t = window.__cdc ? 'cahiers' : 'offres'; s.sauver(t, { id: 'pirate', ref: 'X', objet: 'x', intitule: 'x' }); await new Promise(r => setTimeout(r, 1200)); return s.etat().mode + '|' + s.etat().erreur; });
  assert.match(refus, /^erreur\|.*lecture seule/, 'le serveur refuse l\'écriture du lecteur : ' + refus);
  // la donnée refusée disparaît après relecture
  await p.reload(); await p.waitForSelector('.utilisateur:has-text("lecteur@exemple.dz")');
  assert.ok(!(await p.evaluate(() => JSON.stringify((window.__cdc || window.__ao).store.exporter())).then(x => x.includes('pirate'))), 'la ligne refusée n\'est pas conservée');
  // 4. éditeur : écrit les données, pas les réglages
  await p.click('button:has-text("Déconnexion")'); await p.waitForSelector('text=Connexion');
  await connecter('editeur@exemple.dz', 'motdepasse2'); await p.waitForSelector('.utilisateur:has-text("editeur@exemple.dz")');
  assert.strictEqual(await p.locator('.menu a:has-text("Réglages")').count(), 0, 'l\'éditeur ne voit pas Réglages');
  await p.evaluate(() => { location.hash = window.__cdc ? '#/saisie' : '#/offre'; }); await p.waitForSelector('[name=ref]');
  await p.fill((await p.locator('[name=intitule]').count()) ? '[name=intitule]' : '[name=objet]', 'Créé par l\'éditeur');
  if (await p.locator('[name=dateLimite]').count()) await p.fill('[name=dateLimite]', '2026-12-30');
  await p.click('button.primaire'); await p.waitForTimeout(800);
  // 5. l'administrateur retrouve la donnée (persistance serveur) et la page d'aide s'ouvre au bon guide
  await p.click('button:has-text("Déconnexion")'); await p.waitForSelector('text=Connexion');
  await connecter('admin@exemple.dz', 'motdepasse1'); await p.waitForSelector('.utilisateur:has-text("admin@exemple.dz")');
  await p.evaluate(() => { location.hash = window.__cdc ? '#/cahiers' : '#/offres'; }); await p.waitForSelector('tbody tr');
  assert.ok((await p.locator('tbody').innerText()).includes('Créé par l\'éditeur'), 'la saisie de l\'éditeur est visible pour l\'administrateur');
  await p.evaluate(() => { location.hash = '#/aide/comptes'; }); await p.waitForSelector('details.guide[open] .etape');
  await photo(p, 'aide');
  // 6. relance du navigateur : la session survit au rechargement
  await p.reload(); await p.waitForSelector('.utilisateur:has-text("admin@exemple.dz")');
  assert.deepStrictEqual(erreurs, [], nom + ' : erreurs de console');
  await p.context().close();
}

async function lancerPhp(browser) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'e2ephp-'));
  const config = path.join(dossier, 'config.php');
  fs.writeFileSync(config, `<?php return ['db' => ['hote' => '${DB.hote}', 'base' => '${DB.base}', 'utilisateur' => '${DB.utilisateur}', 'mot_de_passe' => '${DB.mot_de_passe}', 'port' => 3306], 'code_installation' => 'code-secret', 'prefixes' => ['cdc' => 'ecdc', 'ao' => 'eao']];`);
  spawnSync('php', ['-r', `$p = new PDO("mysql:host=${DB.hote};dbname=${DB.base}", "${DB.utilisateur}", "${DB.mot_de_passe}"); foreach (["eao_offres","eao_reglages","eao_utilisateurs","ecdc_cahiers","ecdc_reglages","ecdc_utilisateurs"] as $t) { $p->exec("DROP TABLE IF EXISTS $t"); }`]);
  const port = 18600 + Math.floor(Math.random() * 300);
  const srv = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', path.join(racine, 'dist/php')], { env: Object.assign({}, process.env, { CDC_CONFIG: config }), stdio: 'ignore' });
  await attendre(1200);
  try {
    for (const app of ['suivi-cdc', 'prepa-offre']) {
      await parcours('PHP ' + app, async erreurs => {
        const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, locale: 'fr-FR' }); const p = await ctx.newPage();
        p.on('pageerror', e => erreurs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) erreurs.push('CONSOLE ' + m.text()); });
        await p.goto(`http://127.0.0.1:${port}/${app}/`); return p;
      }, (p, n) => p.screenshot({ path: path.join(sortie, `php-${app}-${n}.png`), fullPage: true }));
      console.log('PHP + MySQL', app, ': OK');
    }
  } finally { srv.kill(); }
}

async function lancerGas(browser) {
  for (const app of ['suivi-cdc', 'prepa-offre']) {
    const m = monde({ INSTALL_CODE: 'code-secret' }, path.join(racine, 'dist/appscript', app, 'Code.gs'));
    const dir = path.join(racine, 'dist/appscript', app), lire = f => fs.readFileSync(path.join(dir, f), 'utf8');
    const page = lire('Index.html').replace("<?!= include('Style') ?>", () => lire('Style.html')).replace("<?!= include('Scripts') ?>", () => lire('Scripts.html'));
    await parcours('Apps Script ' + app, async erreurs => {
      const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, locale: 'fr-FR' }); const p = await ctx.newPage();
      p.on('pageerror', e => erreurs.push('PAGEERR ' + e.message)); p.on('console', msg => { if (msg.type() === 'error' && !/favicon|Failed to load resource/.test(msg.text())) erreurs.push('CONSOLE ' + msg.text()); });
      await p.exposeFunction('__serveur', texte => m.ctx.api(texte));
      await p.addInitScript(() => {   // simulation de google.script.run
        const faire = () => { const o = {}; o.withSuccessHandler = f => { o.ok = f; return o; }; o.withFailureHandler = f => { o.ko = f; return o; }; o.api = t => { window.__serveur(t).then(o.ok, o.ko); }; return o; };
        window.google = { script: { get run() { return faire(); } } };
      });
      await p.route('http://gas.test/**', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: page }));
      await p.goto('http://gas.test/exec'); return p;
    }, (p, n) => p.screenshot({ path: path.join(sortie, `gas-${app}-${n}.png`), fullPage: true }));
    console.log('Apps Script', app, ': OK');
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    if (quoi === 'gas' || quoi === 'tous') await lancerGas(browser);
    if (quoi === 'php' || quoi === 'tous') await lancerPhp(browser);
  } finally { await browser.close(); }
  console.log('captures :', sortie);
})().catch(e => { console.error('ÉCHEC', e.message); process.exit(1); });
