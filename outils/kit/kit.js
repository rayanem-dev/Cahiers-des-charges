#!/usr/bin/env node
/* Refait tout le kit commercial dans l'ordre : versions (dist/), captures de l'aide, démonstration, aide Markdown, manuel / flyer / dépliant (PDF),
 * présentations (PowerPoint), e-mails. Usage : node outils/kit/kit.js [--sans-captures] [--php]
 *   --sans-captures : garde les captures existantes ; --php : refait aussi « connexion » et « comptes » (base MySQL de test). */
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const sansCaptures = process.argv.includes('--sans-captures'), php = process.argv.includes('--php');
const etapes = [
  ['dist', 'outils/construire.js', []],
  ...(sansCaptures ? [] : [['captures de l\'aide', 'outils/captures.js', php ? ['--php'] : []]]),
  ['démonstration', 'outils/kit/demo.js', []],
  ['aide (Markdown)', 'outils/kit/aide-md.js', []],
  ['manuels, flyers, dépliants (PDF)', 'outils/kit/documents.js', []],
  ['présentations (PowerPoint)', 'outils/kit/presentation.js', []],
  ['e-mails', 'outils/kit/emails.js', []]
];
for (const [nom, script, args] of etapes) {
  console.log('\n== ' + nom);
  const r = spawnSync('node', [path.join(__dirname, '..', '..', script), ...args], { stdio: 'inherit' });
  if (r.status) { console.error('ÉCHEC à l\'étape « ' + nom + ' »'); process.exit(r.status); }
}
console.log('\nKit complet dans kit/.');
