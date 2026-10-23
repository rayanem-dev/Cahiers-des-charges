const test = require('node:test');
const assert = require('node:assert');
const M = require('../commun/moteur.js');

test('montant en lettres', () => {
  const cas = [
    [0, 'zéro dinar algérien'],
    [1, 'un dinar algérien'],
    [21, 'vingt et un dinars algériens'],
    [71, 'soixante et onze dinars algériens'],
    [80, 'quatre-vingts dinars algériens'],
    [81, 'quatre-vingt-un dinars algériens'],
    [91, 'quatre-vingt-onze dinars algériens'],
    [100, 'cent dinars algériens'],
    [200, 'deux cents dinars algériens'],
    [201, 'deux cent un dinars algériens'],
    [1000, 'mille dinars algériens'],
    [2000, 'deux mille dinars algériens'],
    [80000, 'quatre-vingt mille dinars algériens'],
    [200000, 'deux cent mille dinars algériens'],
    [1234.5, 'mille deux cent trente-quatre dinars algériens et cinquante centimes'],
    [1000000, 'un million dinars algériens'],
    [2500000, 'deux millions cinq cent mille dinars algériens'],
    [1200.01, 'mille deux cents dinars algériens et un centime']
  ];
  for (const [n, txt] of cas) assert.strictEqual(M.montantEnLettres(n), txt, String(n));
});

test('comparaison des montants en lettres', () => {
  assert.ok(M.memeMontantLettres('Mille deux cents dinars algériens', 'mille deux cents dinars'));
  assert.ok(!M.memeMontantLettres('mille deux cents dinars', 'mille trois cents dinars'));
});

test('totaux HT / TVA / TTC', () => {
  const t = M.totaux([{ designation: 'A', qte: 10, pu: 1500 }, { designation: 'B', qte: 2, pu: 12345.67 }, { designation: '', qte: '', pu: '' }], 19);
  assert.strictEqual(t.ht, 39691.34);
  assert.strictEqual(t.tva, 7541.35);
  assert.strictEqual(t.ttc, 47232.69);
  assert.strictEqual(t.incompletes, 0);
  assert.strictEqual(M.totaux([{ designation: 'A', qte: 0, pu: 10 }]).incompletes, 1);
});

function soumission(extra) {
  const check = {};
  M.modelePour('travaux').forEach(m => { check[m.id] = { etat: 'ok', valide: '2027-12-31', emis: '2026-10-01' }; });
  const lignes = [{ designation: 'Terrassement', unite: 'm3', qte: 100, pu: 1000 }];
  const t = M.totaux(lignes, 19);
  return Object.assign({ type: 'travaux', dateLimite: '2026-11-30', caution: false, visite: false, lignes, tva: 19, totalLettres: M.montantEnLettres(t.ttc), montantHT: t.ht, check }, extra);
}

test('dossier complet : prêt, score 100', () => {
  const r = M.controler(soumission(), [], '2026-10-23');
  assert.strictEqual(r.bloquants.length, 0, JSON.stringify(r.bloquants));
  assert.strictEqual(r.score, 100);
  assert.ok(r.pret);
});

test('pièce expirée avant la date de dépôt = bloquant', () => {
  const s = soumission(); s.check.cnas.valide = '2026-11-15';
  const r = M.controler(s, [], '2026-10-23');
  assert.ok(!r.pret);
  assert.ok(r.bloquants.some(p => p.id === 'cnas' && p.etat === 'expire'));
});

test('extrait trop ancien (RC > 3 mois à la date de dépôt)', () => {
  const s = soumission(); s.check.rc.emis = '2026-07-01';
  const r = M.controler(s, [], '2026-10-23');
  assert.ok(r.bloquants.some(p => p.id === 'rc' && p.etat === 'expire'));
});

test('pièce non cochée : manquante ; non applicable : ignorée', () => {
  const s = soumission(); s.check.memoire = {}; s.check.statuts = { etat: 'na' };
  const r = M.controler(s, [], '2026-10-23');
  assert.ok(r.bloquants.some(p => p.id === 'memoire'));
  assert.ok(r.points.find(p => p.id === 'statuts').etat === 'na');
  assert.ok(r.score < 100);
});

test('montant en lettres erroné, caution exigée, date dépassée', () => {
  let r = M.controler(soumission({ totalLettres: 'cent dinars' }), [], '2026-10-23');
  assert.ok(r.bloquants.some(p => p.id === 'a_lettres'));
  const s = soumission({ caution: true }); s.check.caution = {};
  r = M.controler(s, [], '2026-10-23');
  assert.ok(r.bloquants.some(p => p.id === 'a_caution'));
  r = M.controler(soumission(), [], '2026-12-01');
  assert.ok(r.bloquants.some(p => p.id === 'a_delai'));
});

test('le bordereau incomplet bloque', () => {
  const r = M.controler(soumission({ lignes: [{ designation: 'X', qte: 5, pu: '' }] }), [], '2026-10-23');
  assert.ok(r.bloquants.some(p => p.id === 'a_lignes'));
});

test('pièces propres au type de marché', () => {
  assert.ok(M.modelePour('travaux').some(m => m.id === 'qualification'));
  assert.ok(!M.modelePour('services').some(m => m.id === 'qualification'));
  assert.ok(M.modelePour('fournitures').some(m => m.id === 'fiches_tech'));
});

test('échéances et recours', () => {
  assert.deepStrictEqual(M.echeance('2026-10-25', '2026-10-23'), { jours: 2, niveau: 'urgent' });
  assert.strictEqual(M.echeance('2026-10-20', '2026-10-23').niveau, 'depasse');
  assert.strictEqual(M.finRecours('2026-10-23'), '2026-11-02');
});

test('statistiques A et B', () => {
  const a = M.statsCahiers([
    { statut: 'publie', dateLimite: '2026-10-20', dateCreation: '2026-09-01', datePublication: '2026-09-11', responsable: 'Sara', montantEstime: 100 },
    { statut: 'attribue', responsable: 'Sara', montantAttribue: 80, offresRecues: 4 },
    { statut: 'infructueux', responsable: 'Ali', offresRecues: 0 }
  ], '2026-10-23');
  assert.strictEqual(a.retard.length, 1);
  assert.strictEqual(a.delaiMoyenPublication, 10);
  assert.strictEqual(a.tauxInfructueux, 50);
  assert.strictEqual(a.parResponsable.Sara.attribues, 1);
  const b = M.statsOffres([
    { statut: 'gagne', montantHT: 500, dateLimite: '2026-09-01' }, { statut: 'perdu', motifRejet: 'Prix', dateLimite: '2026-09-02' },
    { statut: 'preparation', dateLimite: '2026-10-26', maitre: 'APC' }
  ], '2026-10-23');
  assert.strictEqual(b.tauxReussite, 50);
  assert.strictEqual(b.semaine.length, 1);
  assert.strictEqual(b.motifs.Prix, 1);
});
