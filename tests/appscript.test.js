// Teste appscript/Code.gs avec une simulation de Google (feuilles, cache, propriétés, verrou en mémoire).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { verifier } = require('./contrat.js');
const { monde } = require('./fake-google.js');

test('contrat commun : comptes, rôles, données (appels depuis la page, par jeton)', async () => {
  const m = monde({ INSTALL_CODE: 'code-secret' });
  const nouveauClient = () => {
    let jeton = '';
    return { async appeler(req) {
      const r = JSON.parse(m.ctx.api(JSON.stringify(Object.assign({}, req, { jeton }))));
      if (r.jeton) jeton = r.jeton;
      if (req.action === 'logout' && !r.erreur) jeton = '';
      return r;
    } };
  };
  await verifier(nouveauClient, { code: 'code-secret' });
  // les données sont de vraies colonnes dans le classeur ; les empreintes restent dans la feuille « utilisateurs »
  assert.ok(m.feuilles.offres.cells[0].includes('check:json'));
  assert.ok(m.feuilles.offres.cells[0].includes('objet'));
});

test('installation refusée sans INSTALL_CODE', async () => {
  const m = monde({});
  const r = JSON.parse(m.ctx.api(JSON.stringify({ action: 'installer', email: 'a@b.dz', mot_de_passe: 'motdepasse1', code: 'x' })));
  assert.match(r.erreur, /INSTALL_CODE/);
});

test('appel externe avec clé d\'accès (page hébergée ailleurs)', () => {
  const m = monde({ API_KEY: 'secret' });
  const post = corps => JSON.parse(m.ctx.doPost({ postData: { contents: JSON.stringify(corps) } }).t);
  assert.match(post({ action: 'list', table: 'offres', cle: 'faux' }).erreur, /refusée/);
  assert.match(post({ action: 'list', table: 'autre', cle: 'secret' }).erreur, /Table inconnue/);
  assert.ok(post({ action: 'ping', cle: 'secret' }).version);
  post({ action: 'save', table: 'offres', cle: 'secret', ligne: { id: 'x', objet: 'Pont', lignes: [{ qte: 2 }] } });
  assert.deepStrictEqual(post({ action: 'list', table: 'offres', cle: 'secret' }).lignes, [{ id: 'x', objet: 'Pont', lignes: [{ qte: 2 }] }]);
  post({ action: 'replace', table: 'offres', cle: 'secret', lignes: [] });
  assert.strictEqual(post({ action: 'list', table: 'offres', cle: 'secret' }).lignes.length, 0);
});

test('une requête illisible ne plante pas', () => {
  const m = monde({});
  assert.strictEqual(JSON.parse(m.ctx.api('{pas du json')).code, 400);
});
