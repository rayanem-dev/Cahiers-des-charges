/* Outils communs aux scripts de captures et du kit commercial. */
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const racine = path.join(__dirname, '..', '..');
const attendre = ms => new Promise(r => setTimeout(r, ms));

/** Serveur statique minimal (évite de dépendre d'un outil externe). */
function serveurStatique(dossier = racine) {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
  const srv = http.createServer((req, res) => {
    const f = path.join(dossier, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(dossier) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok({ srv, port: srv.address().port })));
}

/** Un navigateur par langue : le format des champs date suit la langue du système (JJ/MM/AAAA en français). */
async function lancerNavigateurs() {
  const lancer = langue => chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--lang=' + (langue === 'ar' ? 'ar' : 'fr-FR')],
    env: Object.assign({}, process.env, langue === 'ar' ? { LANGUAGE: 'ar', LC_ALL: 'ar_DZ.UTF-8', LANG: 'ar_DZ.UTF-8' } : { LANGUAGE: 'fr', LC_ALL: 'fr_FR.UTF-8', LANG: 'fr_FR.UTF-8' }) });
  return { fr: await lancer('fr'), ar: await lancer('ar') };
}

/** Entoure en orange les éléments à montrer. */
async function surligner(p, selecteurs) {
  await p.evaluate(sels => { sels.forEach(s => { const e = document.querySelector(s); if (e) { e.style.outline = '3px solid #e8590c'; e.style.outlineOffset = '3px'; e.style.borderRadius = e.style.borderRadius || '8px'; } }); }, [].concat(selecteurs || []));
}

module.exports = { chromium, racine, attendre, serveurStatique, lancerNavigateurs, surligner };
