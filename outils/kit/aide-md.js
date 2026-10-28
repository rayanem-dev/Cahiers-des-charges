#!/usr/bin/env node
/* Exporte l'aide intégrée en Markdown (pour un site, un wiki ou une impression) : kit/<application>/1-aide/aide-<langue>.md
 * L'aide elle-même vit dans l'application (bouton « ? », route #/aide) ; c'est la même source (commun/aide-*.js). */
const fs = require('node:fs');
const path = require('node:path');
const { racine } = require('./commun.js');
const { APPS } = require('./contenu.js');
const ROLES = { fr: { admin: 'Administrateur', editeur: 'Éditeur', lecteur: 'Lecteur' }, ar: { admin: 'مسؤول', editeur: 'محرّر', lecteur: 'قارئ' } };

for (const [app, a] of Object.entries(APPS)) {
  for (const langue of ['fr', 'ar']) {
    const c = a.aide[langue], R = ROLES[langue];
    let md = `# ${c.titre}\n\n${c.intro}\n\n`;
    md += (langue === 'ar' ? '## الأدلة\n\n' : '## Guides\n\n') + c.guides.map(g => `- [${g.titre}](#${g.id}) — ${g.resume}`).join('\n') + '\n\n';
    for (const g of c.guides) {
      md += `<a id="${g.id}"></a>\n## ${g.titre}\n\n*${g.resume}* — ${g.roles.map(r => R[r]).join(', ')}${g.serveur ? (langue === 'ar' ? ' — نسخة الخادم' : ' — version serveur') : ''}\n\n`;
      g.etapes.forEach((e, i) => { md += `${i + 1}. ${e.texte}\n${e.conseil ? `   > ${e.conseil}\n` : ''}${e.img ? `\n   ![${g.titre}](../../../${app}/aide/${langue}/${e.img}.jpg)\n` : ''}`; });
      md += '\n';
    }
    md += (langue === 'ar' ? '## الأسئلة الشائعة\n\n' : '## Questions fréquentes\n\n') + c.faq.map(f => `**${f.q}**  \n${f.a}\n`).join('\n') + `\n---\n${c.contact}\n`;
    const dossier = path.join(racine, 'kit', app, '1-aide'); fs.mkdirSync(dossier, { recursive: true });
    fs.writeFileSync(path.join(dossier, `aide-${langue}.md`), md);
  }
  fs.writeFileSync(path.join(racine, 'kit', app, '1-aide', 'LISEZMOI.md'), `# Aide intégrée de ${a.nom}\n\nL'aide est **dans l'application** : bouton « ? » en haut de chaque page (il ouvre le guide de la page en cours), ou \`${app}/index.html#/aide\`.\n\n- Guides pas à pas **par profil** (administrateur, éditeur, lecteur), avec captures, recherche et questions fréquentes.\n- Français et arabe (la langue suit le sélecteur en bas à droite).\n- Contenu source : \`commun/${app === 'suivi-cdc' ? 'aide-cdc.js' : 'aide-ao.js'}\` — le manuel PDF est fabriqué à partir du même texte.\n- Captures : \`${app}/aide/<langue>/*.jpg\`, refaites par \`node outils/captures.js --php\`.\n\nExports Markdown de cette même aide : \`aide-fr.md\`, \`aide-ar.md\`.\n`);
  console.log(app, ': aide exportée (fr, ar)');
}
