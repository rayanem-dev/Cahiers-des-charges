// Contrat commun des serveurs de données (Apps Script et PHP/MySQL) : mêmes actions, mêmes rôles, mêmes erreurs.
// verifier(nouveauClient, { code, table }) : nouveauClient() rend un client indépendant { appeler(req) → Promise<réponse> }
// avec sa propre session (jeton ou cookie).
const assert = require('node:assert');

async function verifier(nouveauClient, opt) {
  const { code, table = 'offres', autre = 'cahiers' } = opt;
  const admin = nouveauClient(), editeur = nouveauClient(), lecteur = nouveauClient(), anonyme = nouveauClient();
  const ok = async (c, req) => { const r = await c.appeler(req); assert.ok(!r.erreur, `${req.action} : ${r.erreur}`); return r; };
  const refuse = async (c, req, codeAttendu) => { const r = await c.appeler(req); assert.ok(r.erreur, `${req.action} aurait dû être refusé`); if (codeAttendu) assert.strictEqual(r.code, codeAttendu, `${req.action} : ${r.erreur}`); return r; };

  // — ping et premier accès —
  assert.ok((await ok(anonyme, { action: 'ping' })).version);
  const me0 = await refuse(anonyme, { action: 'me' }, 401);
  assert.strictEqual(me0.premier, true, 'aucun compte : « premier » doit être vrai');
  await refuse(anonyme, { action: 'list', table }, 401);

  // — installation du premier administrateur —
  await refuse(admin, { action: 'installer', email: 'admin@exemple.dz', mot_de_passe: 'motdepasse1', code: 'mauvais' }, 403);
  await refuse(admin, { action: 'installer', email: 'pas-un-mail', mot_de_passe: 'motdepasse1', code }, 400);
  await refuse(admin, { action: 'installer', email: 'admin@exemple.dz', mot_de_passe: 'court', code }, 400);
  const inst = await ok(admin, { action: 'installer', email: 'Admin@Exemple.dz', mot_de_passe: 'motdepasse1', code });
  assert.strictEqual(inst.utilisateur.role, 'admin');
  assert.strictEqual(inst.utilisateur.email, 'admin@exemple.dz');
  await refuse(anonyme, { action: 'installer', email: 'autre@exemple.dz', mot_de_passe: 'motdepasse1', code }, 403);
  const me = await ok(admin, { action: 'me' });
  assert.strictEqual(me.utilisateur.role, 'admin');

  // — données (administrateur) —
  await ok(admin, { action: 'save', table, ligne: { id: 'a1', ref: 'AO/1', objet: 'Route', statut: 'depose', dateLimite: '2026-12-01', montantHT: 1500.5, check: { rc: { etat: 'ok' } }, lignes: [{ qte: 1 }] } });
  await ok(admin, { action: 'save', table, ligne: { id: 'a2', ref: 'AO/2', objet: 'École d\'été « é » 中' } });
  await ok(admin, { action: 'save', table, ligne: { id: 'a1', ref: 'AO/1', objet: 'Route nationale', statut: 'gagne', dateLimite: '2026-12-01', montantHT: 1500.5, check: { rc: { etat: 'ok' } } } });
  let l = (await ok(admin, { action: 'list', table })).lignes;
  assert.strictEqual(l.length, 2);
  const a1 = l.find(x => x.id === 'a1'), a2 = l.find(x => x.id === 'a2');
  assert.strictEqual(a1.objet, 'Route nationale');
  assert.strictEqual(a1.statut, 'gagne');
  assert.strictEqual(Number(a1.montantHT), 1500.5);
  assert.deepStrictEqual(a1.check, { rc: { etat: 'ok' } });
  assert.strictEqual(a2.objet, 'École d\'été « é » 中', 'accents et arabe/chinois conservés');
  await refuse(admin, { action: 'list', table: 'inconnue' }, 400);
  await refuse(admin, { action: 'nimporte', table }, 400);

  // — comptes et rôles —
  await refuse(admin, { action: 'user_save', utilisateur: { email: 'ed@exemple.dz', role: 'editeur', mot_de_passe: 'court' } }, 400);
  await refuse(admin, { action: 'user_save', utilisateur: { email: 'ed@exemple.dz', role: 'roi', mot_de_passe: 'motdepasse2' } }, 400);
  await ok(admin, { action: 'user_save', utilisateur: { email: 'ed@exemple.dz', nom: 'Éditeur', role: 'editeur', mot_de_passe: 'motdepasse2' } });
  await ok(admin, { action: 'user_save', utilisateur: { email: 'lec@exemple.dz', role: 'lecteur', mot_de_passe: 'motdepasse3' } });
  const us = (await ok(admin, { action: 'users_list' })).utilisateurs;
  assert.deepStrictEqual(us.map(u => u.email).sort(), ['admin@exemple.dz', 'ed@exemple.dz', 'lec@exemple.dz']);
  assert.ok(us.every(u => !('hash' in u) && !('sel' in u) && !('mot_de_passe' in u)), 'aucune empreinte de mot de passe ne sort du serveur');

  await refuse(editeur, { action: 'login', email: 'ed@exemple.dz', mot_de_passe: 'faux-mot-de-passe' }, 401);
  await refuse(editeur, { action: 'login', email: 'inconnu@exemple.dz', mot_de_passe: 'motdepasse2' }, 401);
  assert.strictEqual((await ok(editeur, { action: 'login', email: 'ed@exemple.dz', mot_de_passe: 'motdepasse2' })).utilisateur.role, 'editeur');
  assert.strictEqual((await ok(lecteur, { action: 'login', email: 'LEC@exemple.dz', mot_de_passe: 'motdepasse3' })).utilisateur.role, 'lecteur');

  // éditeur : écrit les données, pas les réglages, pas les comptes, pas « replace »
  await ok(editeur, { action: 'save', table, ligne: { id: 'a3', ref: 'AO/3', objet: 'Ajout éditeur' } });
  await ok(editeur, { action: 'remove', table, id: 'a3' });
  await ok(editeur, { action: 'list', table: 'reglages' });
  await refuse(editeur, { action: 'save', table: 'reglages', ligne: { id: 'config', societe: 'X' } }, 403);
  await refuse(editeur, { action: 'users_list' }, 403);
  await refuse(editeur, { action: 'user_save', utilisateur: { email: 'x@exemple.dz', role: 'admin', mot_de_passe: 'motdepasse9' } }, 403);
  await refuse(editeur, { action: 'replace', table, lignes: [] }, 403);
  // lecteur : lit seulement
  assert.strictEqual((await ok(lecteur, { action: 'list', table })).lignes.length, 2);
  await refuse(lecteur, { action: 'save', table, ligne: { id: 'a9', ref: 'X' } }, 403);
  await refuse(lecteur, { action: 'remove', table, id: 'a1' }, 403);
  assert.strictEqual((await ok(admin, { action: 'list', table })).lignes.length, 2, 'rien n\'a été modifié par le lecteur');
  // administrateur : réglages et remplacement
  await ok(admin, { action: 'save', table: 'reglages', ligne: { id: 'config', societe: 'Ma société', pieces: [{ id: 'p1', libelle: 'Pièce' }] } });
  assert.deepStrictEqual((await ok(lecteur, { action: 'list', table: 'reglages' })).lignes[0].pieces, [{ id: 'p1', libelle: 'Pièce' }]);
  await ok(admin, { action: 'replace', table: autre, lignes: [{ id: 'c1', ref: 'C1' }, { id: 'c2', ref: 'C2', perso: { x: 1 } }] });
  assert.deepStrictEqual((await ok(admin, { action: 'list', table: autre })).lignes.map(x => x.ref).sort(), ['C1', 'C2']);
  await ok(admin, { action: 'replace', table: autre, lignes: [] });
  assert.strictEqual((await ok(admin, { action: 'list', table: autre })).lignes.length, 0);
  await ok(admin, { action: 'remove', table, id: 'a2' });
  assert.strictEqual((await ok(admin, { action: 'list', table })).lignes.length, 1);

  // — garde-fous sur les comptes —
  await refuse(admin, { action: 'user_save', utilisateur: { email: 'admin@exemple.dz', role: 'lecteur' } }, 400);
  await refuse(admin, { action: 'user_remove', email: 'admin@exemple.dz' }, 400);
  await ok(admin, { action: 'user_remove', email: 'lec@exemple.dz' });
  await refuse(lecteur, { action: 'login', email: 'lec@exemple.dz', mot_de_passe: 'motdepasse3' }, 401);
  await refuse(lecteur, { action: 'list', table }, 401);          // sa session ne sert plus : compte supprimé

  // — mot de passe —
  await refuse(editeur, { action: 'password', ancien: 'faux', nouveau: 'nouveaumdp1' }, 401);
  await refuse(editeur, { action: 'password', ancien: 'motdepasse2', nouveau: 'court' }, 400);
  await ok(editeur, { action: 'password', ancien: 'motdepasse2', nouveau: 'nouveaumdp1' });
  const ed2 = nouveauClient();
  await refuse(ed2, { action: 'login', email: 'ed@exemple.dz', mot_de_passe: 'motdepasse2' }, 401);
  await ok(ed2, { action: 'login', email: 'ed@exemple.dz', mot_de_passe: 'nouveaumdp1' });

  // — déconnexion —
  await ok(ed2, { action: 'logout' });
  await refuse(ed2, { action: 'list', table }, 401);

  // — blocage après 5 essais ratés —
  const force = nouveauClient();
  for (let i = 0; i < 5; i++) await refuse(force, { action: 'login', email: 'ed@exemple.dz', mot_de_passe: 'essai' + i }, 401);
  await refuse(force, { action: 'login', email: 'ed@exemple.dz', mot_de_passe: 'nouveaumdp1' }, 429);
}

module.exports = { verifier };
