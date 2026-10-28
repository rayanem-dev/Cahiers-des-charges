// Teste php/core/api.php sur une vraie base MySQL / MariaDB (serveur intégré de PHP + cookie de session).
// Prérequis : php-cli avec pdo_mysql, et une base accessible. Variables (valeurs par défaut de l'environnement de développement) :
//   TEST_DB_HOTE=localhost  TEST_DB_BASE=cdc_test  TEST_DB_USER=cdc  TEST_DB_PASS=cdcpass
// Sans PHP ou sans base joignable, ces tests sont ignorés (et le disent).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { verifier } = require('./contrat.js');

const DB = { hote: process.env.TEST_DB_HOTE || 'localhost', base: process.env.TEST_DB_BASE || 'cdc_test', utilisateur: process.env.TEST_DB_USER || 'cdc', mot_de_passe: process.env.TEST_DB_PASS || 'cdcpass', port: 3306 };
const phpOk = spawnSync('php', ['-r', 'exit(extension_loaded("pdo_mysql") ? 0 : 1);']).status === 0;
let baseOk = false;
if (phpOk) {
  const r = spawnSync('php', ['-r', `try { new PDO("mysql:host=${DB.hote};dbname=${DB.base}", "${DB.utilisateur}", "${DB.mot_de_passe}"); exit(0); } catch (Throwable $e) { exit(1); }`]);
  baseOk = r.status === 0;
}

const attendre = ms => new Promise(r => setTimeout(r, ms));

test('contrat commun sur PHP + MySQL', { skip: !baseOk && 'PHP/pdo_mysql ou base MySQL indisponible' }, async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'phpcfg-'));
  const config = path.join(dossier, 'config.php');
  fs.writeFileSync(config, `<?php return ['db' => ${JSON.stringify(DB).replace(/^{/, '[').replace(/}$/, ']').replace(/"([a-z_]+)":/g, "'$1' =>")}, 'code_installation' => 'code-secret-php', 'prefixes' => ['cdc' => 'tcdc', 'ao' => 'tao']];`);
  // base propre : on supprime les tables de test
  spawnSync('php', ['-r', `$p = new PDO("mysql:host=${DB.hote};dbname=${DB.base}", "${DB.utilisateur}", "${DB.mot_de_passe}"); foreach (["tao_offres","tao_cahiers","tao_reglages","tao_utilisateurs","tcdc_cahiers","tcdc_reglages","tcdc_utilisateurs"] as $t) { $p->exec("DROP TABLE IF EXISTS $t"); }`]);
  const port = 18080 + Math.floor(Math.random() * 500);
  const srv = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', path.join(__dirname, '../php')], { env: Object.assign({}, process.env, { CDC_CONFIG: config }), stdio: 'ignore' });
  try {
    await attendre(1200);
    const url = `http://127.0.0.1:${port}/prepa-offre/api.php`;
    const nouveauClient = () => {
      let cookie = '';
      return { async appeler(req) {
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch', Cookie: cookie }, body: JSON.stringify(req) });
        const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
        sc.forEach(c => { cookie = c.split(';')[0]; });
        return r.json();
      } };
    };
    await verifier(nouveauClient, { code: 'code-secret-php', autre: 'reglages' });

    // protections propres à PHP : méthode, en-têtes (CSRF), contenu
    const brut = (opts) => fetch(url, opts).then(async r => ({ statut: r.status, corps: await r.json() }));
    assert.strictEqual((await brut({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"action":"list","table":"offres"}' })).statut, 403, 'sans X-Requested-With : refusé');
    assert.strictEqual((await brut({ method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Requested-With': 'fetch' }, body: 'action=list' })).statut, 403, 'formulaire classique : refusé');
    assert.strictEqual((await brut({ method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' }, body: '{pas du json' })).statut, 400);
    assert.strictEqual((await brut({ method: 'GET' })).corps.app, 'ao');
    // injection SQL : traitée comme une simple chaîne
    const c = nouveauClient();
    await c.appeler({ action: 'login', email: 'admin@exemple.dz', mot_de_passe: 'nouveau-mdp-inutile' });
    const inj = await c.appeler({ action: 'login', email: "' OR '1'='1", mot_de_passe: "' OR '1'='1" });
    assert.strictEqual(inj.code, 401);
    // l'autre application a ses propres comptes (préfixe de tables distinct)
    const urlCdc = `http://127.0.0.1:${port}/suivi-cdc/api.php`;
    const r = await fetch(urlCdc, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' }, body: JSON.stringify({ action: 'me' }) }).then(x => x.json());
    assert.strictEqual(r.premier, true);
  } finally { srv.kill(); }
});
