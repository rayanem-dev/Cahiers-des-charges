// Le dossier dist/ (versions Apps Script et PHP) doit être exactement ce que produit outils/construire.js : sinon relancer « npm run build ».
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function arbre(dossier, base = dossier, out = {}) {
  for (const f of fs.readdirSync(dossier)) {
    const p = path.join(dossier, f);
    if (fs.statSync(p).isDirectory()) arbre(p, base, out); else out[path.relative(base, p)] = fs.readFileSync(p).toString('base64');
  }
  return out;
}

test('dist/ est à jour', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dist-'));
  const r = spawnSync('node', [path.join(__dirname, '../outils/construire.js'), '--sortie', tmp], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr);
  const neuf = arbre(tmp), actuel = arbre(path.join(__dirname, '../dist'));
  assert.deepStrictEqual(Object.keys(actuel).sort(), Object.keys(neuf).sort(), 'liste de fichiers différente : lancer npm run build');
  const diff = Object.keys(neuf).filter(k => neuf[k] !== actuel[k]);
  assert.deepStrictEqual(diff, [], 'fichiers périmés : lancer npm run build');
});

test('une page Apps Script ne contient aucune balise de script qui casserait l\'inclusion', () => {
  for (const app of ['suivi-cdc', 'prepa-offre']) {
    const s = fs.readFileSync(path.join(__dirname, '../dist/appscript', app, 'Scripts.html'), 'utf8');
    const ouvertes = (s.match(/<script>/g) || []).length, fermees = (s.match(/<\/script>/g) || []).length;
    assert.strictEqual(ouvertes, fermees);
  }
});
