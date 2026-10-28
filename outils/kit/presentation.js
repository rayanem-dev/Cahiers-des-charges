#!/usr/bin/env node
/* Présentations PowerPoint du kit (français et arabe de droite à gauche) : kit/<application>/3-presentation/presentation-<langue>.pptx
 * Les textes viennent de contenu.js, les images des captures de l'aide ; la mise en page est dans presentation.py (python-pptx).
 * Usage : node outils/kit/presentation.js */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { racine } = require('./commun.js');
const { SIGNATURE, APPS, COMMUN } = require('./contenu.js');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ppt-'));
const donnees = [];
for (const [app, a] of Object.entries(APPS)) {
  for (const langue of ['fr', 'ar']) {
    const t = a[langue], c = COMMUN[langue], img = cle => path.join(racine, app, 'aide', langue, cle + '.jpg');
    const qrf = path.join(tmp, `qr-${app}-${langue}.png`);
    const url = `https://wa.me/${SIGNATURE.telIntl}?text=${encodeURIComponent(c.demandeWhatsapp(a.nom))}`;
    const r = spawnSync('python3', [path.join(__dirname, 'qr.py'), url, qrf, '#000000'], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr);
    const demo = Object.fromEntries(t.demo.map(d => [d[0], d]));
    donnees.push({
      sortie: path.join(racine, 'kit', app, '3-presentation', `presentation-${langue}.pptx`), langue, nom: a.nom, couleur: a.couleur, sombre: a.sombre, clair: a.clair,
      signature: SIGNATURE.nom, tel: SIGNATURE.tel, email: SIGNATURE.email,
      accroche: t.accroche, sousTitre: t.sousTitre, probleme: t.probleme, pourQui: t.pourQui, presentation: c.presentation, problemeTitre: c.problemeTitre,
      commentTitre: c.comment, profilsTitre: c.profils, deploiementTitre: c.deploiement, essai: c.essai, essaiTexte: c.essaiTexte, appelez: c.appelez, langues: c.langues, securite: c.securite,
      etapes: t.etapes, roles: t.roles, versions: c.versions, qr: qrf,
      hero: img(a.fr.points[0][2] === 'liste' ? 'tableau' : a.fr.points[0][2]),
      points: t.points.map(p => ({ titre: p[0], texte: p[1], image: img(p[2]) })),
      notes: {
        couverture: `${t.accroche} ${t.sousTitre}`, probleme: `${t.probleme} ${t.pourQui}`, etapes: t.etapes.map(e => `${e[0]} : ${e[1]}`).join(' / '),
        points: t.points.map(p => `${p[0]} — ${p[1]}`), profils: t.roles.map(e => `${e[0]} : ${e[1]}`).join(' / '), versions: c.versions.map(e => `${e[0]} : ${e[1]}`).join(' / '),
        contact: `${c.essai}. ${c.essaiTexte} ${c.appelez}`
      }
    });
  }
}
const f = path.join(tmp, 'donnees.json'); fs.writeFileSync(f, JSON.stringify(donnees));
for (const d of donnees) fs.mkdirSync(path.dirname(d.sortie), { recursive: true });
const r = spawnSync('python3', [path.join(__dirname, 'presentation.py'), f], { encoding: 'utf8' });
if (r.status) { console.error(r.stderr); process.exit(1); }
console.log(r.stdout.trim().split('\n').map(x => path.relative(racine, x)).join('\n'));
