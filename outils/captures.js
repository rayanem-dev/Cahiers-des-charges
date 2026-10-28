#!/usr/bin/env node
/* Fabrique les captures d'écran de l'aide et du kit commercial : <application>/aide/<langue>/<nom>.jpg (français et arabe).
 * Parcours en données de démonstration fictives, éléments à cliquer entourés en orange.
 *
 * Usage : node outils/captures.js [--php]
 *   (sans option)  captures du mode navigateur (serveur statique lancé ici même) ;
 *   --php          ajoute « connexion » et « comptes », prises sur la version PHP + MySQL (base de test, voir tests/php.test.js).
 * Prérequis : Chromium (Playwright). */
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const racine = path.join(__dirname, '..');
const avecPhp = process.argv.includes('--php');
const LARGEUR = 1100, HAUTEUR = 700;
const attendre = ms => new Promise(r => setTimeout(r, ms));

/** Serveur statique minimal (évite de dépendre d'un outil externe). */
function serveurStatique() {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
  const srv = http.createServer((req, res) => {
    const f = path.join(racine, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok({ srv, port: srv.address().port })));
}

async function surligner(p, selecteurs) {
  await p.evaluate(sels => { sels.forEach(s => { const e = document.querySelector(s); if (e) { e.style.outline = '3px solid #e8590c'; e.style.outlineOffset = '3px'; e.style.borderRadius = e.style.borderRadius || '8px'; } }); }, [].concat(selecteurs || []));
}
async function prise(p, dossier, nom, o = {}) {
  await p.setViewportSize({ width: LARGEUR, height: o.hauteur || HAUTEUR });
  await p.evaluate(h => { location.hash = h; }, o.hash); await attendre(250);
  if (o.avant) await o.avant(p);
  if (nom !== 'tableau') await p.addStyleTag({ content: '.bdp-prefs{display:none!important}' });   // les boutons langue / thème ne servent qu'à la capture « tableau »
  await surligner(p, o.surligner);
  if (o.defiler) await p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); }, o.defiler);
  await attendre(150);
  fs.mkdirSync(dossier, { recursive: true });
  await p.screenshot({ path: path.join(dossier, nom + '.jpg'), type: 'jpeg', quality: 84 });
}

/* Parcours : [nom, options]. Les sélecteurs ne dépendent pas de la langue. */
const SCENARIOS = {
  'suivi-cdc': { cle: 'cdc', demo: () => window.__cdc.chargerDemo(), prises: [
    ['tableau', { hash: '#/tableau', surligner: ['.grille.g4'], hauteur: 760 }],
    ['liste', { hash: '#/cahiers', surligner: ['.titre-page .btn.primaire', 'input[type=search]'] }],
    ['saisie', { hash: '#/saisie', avant: async p => { await p.fill('[name=intitule]', 'Construction d\'une école de 12 classes'); await p.fill('[name=client]', 'APC de Tizi Ouzou'); await p.fill('[name=montantEstime]', '18500000'); }, surligner: ['[name=intitule]', 'button.primaire'], hauteur: 820 }],
    ['fiche', { hash: '#/saisie/demo3', surligner: ['.titre-page button.ecriture'], hauteur: 820 }],
    ['filtres', { hash: '#/cahiers', avant: async p => { await p.selectOption('.outils select:nth-of-type(1)', 'publie'); }, surligner: ['.outils'] }],
    ['colonnes', { hash: '#/reglages', avant: async p => { await p.fill('main > div.carte:nth-child(2) input', 'Chef de projet'); }, surligner: ['main > div.carte:nth-child(2)'], hauteur: 520 }],
    ['import', { hash: '#/reglages', surligner: ['main > div.carte:nth-child(3)'], defiler: 'main > div.carte:nth-child(3)', hauteur: 520 }],
    ['sauvegarde', { hash: '#/reglages', surligner: ['main > div.carte:nth-child(6)'], defiler: 'main > div.carte:nth-child(5)', hauteur: 560 }]
  ] },
  'prepa-offre': { cle: 'ao', demo: () => window.__ao.chargerDemo(), prises: [
    ['tableau', { hash: '#/tableau', surligner: ['.grille.g4'], hauteur: 760 }],
    ['liste', { hash: '#/offres', surligner: ['.titre-page .btn.primaire'] }],
    ['infos', { hash: '#/offre', avant: async p => { await p.fill('[name=objet]', 'Construction d\'une école primaire de 6 classes'); await p.fill('[name=maitre]', 'APC de Béjaïa'); await p.fill('[name=dateLimite]', new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10)); await p.fill('[name=heureLimite]', '10:00'); }, surligner: ['[name=dateLimite]', 'button.primaire'], hauteur: 820 }],
    ['dossier', { hash: '#/offre/demo0', surligner: ['.score'], hauteur: 900 }],
    ['validite', { hash: '#/offre/demo0', surligner: ['.point .dates'], defiler: '.point .dates', hauteur: 560 }],
    ['prix', { hash: '#/offre/demo0', avant: async p => { await p.click('.onglets button:nth-child(3)'); }, surligner: ['.onglets + div .carte table'], hauteur: 820 }],
    ['lettres', { hash: '#/offre/demo0', avant: async p => { await p.click('.onglets button:nth-child(3)'); }, surligner: ['.onglets + div > .carte:nth-of-type(2)'], defiler: '.onglets + div > .carte:nth-of-type(2)', hauteur: 520 }],
    ['bloque', { hash: '#/offre/demo0', avant: async p => { await p.evaluate(() => { const s = window.__ao.store, o = s.get('offres', 'demo0'); s.sauver('offres', Object.assign({}, o, { statut: 'controle' })); }); await p.evaluate(() => { location.hash = '#/offres'; }); await attendre(200); await p.evaluate(() => { location.hash = '#/offre/demo0'; }); await attendre(250); await p.click('.titre-page button.ecriture'); }, hauteur: 780 }],
    ['suivi', { hash: '#/offre/demo5', avant: async p => { await p.click('.onglets button:nth-child(4)'); }, surligner: ['[name=statut]', '[name=motifRejet]'], hauteur: 820 }],
    ['recours', { hash: '#/offre/demo6', avant: async p => { await p.click('.onglets button:nth-child(4)'); }, surligner: ['.alerte'], hauteur: 820 }],
    ['pieces', { hash: '#/reglages', surligner: ['main > div.carte:nth-child(3)'], hauteur: 640 }],
    ['sauvegarde', { hash: '#/reglages', surligner: ['main > div.carte:nth-child(5)'], defiler: 'main > div.carte:nth-child(4)', hauteur: 560 }]
  ] }
};

async function contexte(browser, port, app, langue, cle) {
  const ctx = await browser.newContext({ viewport: { width: LARGEUR, height: HAUTEUR }, locale: langue === 'ar' ? 'ar-DZ' : 'fr-FR' });
  await ctx.addInitScript(([c, l]) => { localStorage.setItem(c + '-lang', l); localStorage.setItem(c + '-theme', 'light'); }, [cle, langue]);
  const p = await ctx.newPage();
  p.on('pageerror', e => { throw e; });
  await p.goto(`http://127.0.0.1:${port}/${app}/index.html`);
  return p;
}

(async () => {
  const { srv, port } = await serveurStatique();
  // Le format des champs date suit la langue du système : on la fixe pour chaque navigateur (JJ/MM/AAAA en français).
  const lancer = langue => chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--lang=' + (langue === 'ar' ? 'ar' : 'fr-FR')],
    env: Object.assign({}, process.env, langue === 'ar' ? { LANGUAGE: 'ar', LC_ALL: 'ar_DZ.UTF-8', LANG: 'ar_DZ.UTF-8' } : { LANGUAGE: 'fr', LC_ALL: 'fr_FR.UTF-8', LANG: 'fr_FR.UTF-8' }) });
  const navigateurs = { fr: await lancer('fr'), ar: await lancer('ar') }, browser = navigateurs.fr;
  try {
    for (const [app, sc] of Object.entries(SCENARIOS)) {
      for (const langue of ['fr', 'ar']) {
        const p = await contexte(navigateurs[langue], port, app, langue, sc.cle);
        await p.evaluate(sc.demo); await p.reload(); await attendre(400);
        const dossier = path.join(racine, app, 'aide', langue);
        for (const [nom, o] of sc.prises) {
          await p.reload(); await attendre(300);        // état propre à chaque prise
          await prise(p, dossier, nom, o);
        }
        await p.context().close();
        console.log(app, langue, ':', sc.prises.length, 'captures');
      }
    }
    if (avecPhp) await capturesPhp(navigateurs);
  } finally { await navigateurs.fr.close(); await navigateurs.ar.close(); srv.close(); }
})().catch(e => { console.error('ÉCHEC', e); process.exit(1); });

/** « connexion » et « comptes » : version PHP + MySQL réelle (base de test). */
async function capturesPhp(navigateurs) {
  const DB = { hote: process.env.TEST_DB_HOTE || 'localhost', base: process.env.TEST_DB_BASE || 'cdc_test', utilisateur: process.env.TEST_DB_USER || 'cdc', mot_de_passe: process.env.TEST_DB_PASS || 'cdcpass' };
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'capphp-')), config = path.join(dossier, 'config.php');
  fs.writeFileSync(config, `<?php return ['db' => ['hote' => '${DB.hote}', 'base' => '${DB.base}', 'utilisateur' => '${DB.utilisateur}', 'mot_de_passe' => '${DB.mot_de_passe}', 'port' => 3306], 'code_installation' => 'code-capture', 'prefixes' => ['cdc' => 'kcdc', 'ao' => 'kao']];`);
  spawnSync('php', ['-r', `$p = new PDO("mysql:host=${DB.hote};dbname=${DB.base}", "${DB.utilisateur}", "${DB.mot_de_passe}"); foreach (["kao_offres","kao_reglages","kao_utilisateurs","kcdc_cahiers","kcdc_reglages","kcdc_utilisateurs"] as $t) { $p->exec("DROP TABLE IF EXISTS $t"); }`]);
  const port = 19100 + Math.floor(Math.random() * 300);
  const php = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', path.join(racine, 'dist/php')], { env: Object.assign({}, process.env, { CDC_CONFIG: config }), stdio: 'ignore' });
  await attendre(1200);
  try {
    for (const [app, sc] of Object.entries(SCENARIOS)) {
      for (const langue of ['fr', 'ar']) {
        const browser = navigateurs[langue];
        const ctx = await browser.newContext({ viewport: { width: LARGEUR, height: HAUTEUR }, locale: langue === 'ar' ? 'ar-DZ' : 'fr-FR' });
        await ctx.addInitScript(([c, l]) => { localStorage.setItem(c + '-lang', l); localStorage.setItem(c + '-theme', 'light'); }, [sc.cle, langue]);
        const p = await ctx.newPage(); const url = `http://127.0.0.1:${port}/${app}/`;
        await p.goto(url); await p.waitForSelector('input[name=mot_de_passe]');
        await p.fill('input[name=email]', 'admin@exemple.dz'); await p.fill('input[name=mot_de_passe]', 'motdepasse1');
        if (await p.locator('input[name=code]').count()) await p.fill('input[name=code]', 'code-capture');   // première installation
        await p.click('form button[type=submit]');
        await p.waitForSelector('.utilisateur');
        // données fictives et comptes d'exemple
        await p.evaluate(sc.demo); await p.reload(); await p.waitForSelector('.utilisateur'); await attendre(300);
        await p.evaluate(h => { location.hash = h; }, '#/reglages'); await p.waitForSelector('td'); await attendre(300);
        // création des comptes par l'interface
        for (const [email, role, nom] of [['sara@exemple.dz', 'editeur', 'Sara B.'], ['direction@exemple.dz', 'lecteur', 'Direction']]) {
          const bloc = p.locator('.carte:has(table input[name=email]), .carte:has(input[name=email])').last();
          if (await p.locator(`td:has-text("${email}")`).count()) continue;
          await bloc.locator('input[name=email]').fill(email); await bloc.locator('input[name=nom]').fill(nom); await bloc.locator('select[name=role]').selectOption(role); await bloc.locator('input[name=mot_de_passe]').fill('motdepasse2');
          await bloc.locator('.btn.primaire').click(); await p.waitForSelector(`td:has-text("${email}")`);
        }
        const dest = path.join(racine, app, 'aide', langue);
        await p.evaluate(() => { document.querySelectorAll('.carte').forEach(c => { if (c.querySelector('input[name=email]')) { c.style.outline = '3px solid #e8590c'; c.style.outlineOffset = '3px'; c.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); } }); });
        await p.addStyleTag({ content: '.bdp-prefs{display:none!important}' }); await attendre(200); fs.mkdirSync(dest, { recursive: true });
        await p.screenshot({ path: path.join(dest, 'comptes.jpg'), type: 'jpeg', quality: 84 });
        // écran de connexion : nouvelle session sans cookie
        const ctx2 = await browser.newContext({ viewport: { width: LARGEUR, height: HAUTEUR }, locale: langue === 'ar' ? 'ar-DZ' : 'fr-FR' });
        await ctx2.addInitScript(([c, l]) => { localStorage.setItem(c + '-lang', l); localStorage.setItem(c + '-theme', 'light'); }, [sc.cle, langue]);
        const p2 = await ctx2.newPage(); await p2.goto(url); await p2.waitForSelector('input[name=mot_de_passe]');
        await p2.fill('input[name=email]', 'sara@exemple.dz'); await surligner(p2, ['form button[type=submit]']); await p2.addStyleTag({ content: '.bdp-prefs{display:none!important}' }); await p2.setViewportSize({ width: LARGEUR, height: 520 });
        await p2.screenshot({ path: path.join(dest, 'connexion.jpg'), type: 'jpeg', quality: 84 });
        await ctx.close(); await ctx2.close();
        console.log(app, langue, ': connexion et comptes (PHP)');
      }
    }
  } finally { php.kill(); }
}
