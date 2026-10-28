#!/usr/bin/env node
/* Fabrique les versions prêtes à déployer à partir des sources (une seule base de code) :
 *   dist/appscript/<application>/  : projet Apps Script (Code.gs, Index.html, Style.html, Scripts.html, appsscript.json)
 *   dist/php/                      : site PHP + MySQL complet (les deux applications, noyau, schéma SQL)
 * Usage : node outils/construire.js [--sortie dist] [--aide-images-url https://…/aide/]
 * Le dossier de sortie est vidé puis recréé : ne rien y modifier à la main. */
const fs = require('node:fs');
const path = require('node:path');

const racine = path.join(__dirname, '..');
const arg = (nom, defaut) => { const i = process.argv.indexOf('--' + nom); return i >= 0 ? process.argv[i + 1] : defaut; };
const sortie = path.resolve(racine, arg('sortie', 'dist'));
const imagesGas = arg('aide-images-url', '');

const APPS = {
  'suivi-cdc': { id: 'cdc', nom: 'Suivi CDC', tables: ['cahiers', 'reglages'], aide: 'aide-cdc.js', couleur: '#0b6e8a', libs: [] },
  'prepa-offre': { id: 'ao', nom: 'Prépa Offre', tables: ['offres', 'reglages'], aide: 'aide-ao.js', couleur: '#1f6f4a', libs: ['autodetect.js'] }
};

const lire = (...p) => fs.readFileSync(path.join(racine, ...p), 'utf8');
function ecrire(chemin, texte) { fs.mkdirSync(path.dirname(chemin), { recursive: true }); fs.writeFileSync(chemin, texte); }
function copier(src, dst, filtre) {
  const st = fs.statSync(src);
  if (st.isDirectory()) { fs.mkdirSync(dst, { recursive: true }); fs.readdirSync(src).forEach(f => { if (!filtre || filtre(path.join(src, f))) copier(path.join(src, f), path.join(dst, f), filtre); }); }
  else { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
}

// Ordre de chargement des scripts (identique à index.html)
function scripts(app, a) {
  const html = lire(app, 'index.html');
  return [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]).filter(s => s !== 'config.js').map(s => path.normalize(path.join(app, s)));
}
function enScript(texte, nom) {
  if (/<\/script/i.test(texte)) throw new Error(nom + ' contient </script> : incompatible avec une inclusion dans une page.');
  return '<script>\n' + texte + '\n</script>\n';
}

/* ───────────── Apps Script ───────────── */
function construireAppsScript(app, a) {
  const dest = path.join(sortie, 'appscript', app);
  let code = lire('appscript', 'Code.gs');
  code = code.replace(/var APP = \{[^\n]*\};[^\n]*/, `var APP = { id: '${a.id}', nom: '${a.nom}' };`)
             .replace(/var TABLES = \[[^\n]*\];[^\n]*/, `var TABLES = [${a.tables.map(t => `'${t}'`).join(', ')}];`);
  ecrire(path.join(dest, 'Code.gs'), code);
  ecrire(path.join(dest, 'appsscript.json'), JSON.stringify({
    timeZone: 'Africa/Algiers', exceptionLogging: 'STACKDRIVER', runtimeVersion: 'V8',
    webapp: { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' },
    oauthScopes: ['https://www.googleapis.com/auth/spreadsheets']
  }, null, 2) + '\n');
  ecrire(path.join(dest, 'Index.html'), `<!DOCTYPE html>
<html lang="fr">
<head>
<base target="_top">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${a.nom}</title>
<?!= include('Style') ?>
</head>
<body>
<header class="entete" id="entete"></header>
<main id="app"></main>
<?!= include('Scripts') ?>
</body>
</html>
`);
  ecrire(path.join(dest, 'Style.html'), '<style>\n' + lire('commun', 'style.css') + '\n' + lire('lib', 'blocversion.css') + `\n:root{--accent:${a.couleur}}\n` + (a.id === 'ao' ? ':root[data-theme="dark"]{--accent:#5cc895;--on-accent:#04210f}\n' : '') + '</style>\n');
  // pas de bouton « Installer » ni de service worker dans une page Apps Script : boutoninstaller n'est pas inclus
  const liste = scripts(app, a).filter(s => !/boutoninstaller/.test(s));
  const config = `window.APP_CONFIG = { mode: 'gas', versionUrl: '', aideImages: ${JSON.stringify(imagesGas)} };`;
  ecrire(path.join(dest, 'Scripts.html'), enScript(config, 'config') + liste.map(s => enScript(fs.readFileSync(path.join(racine, s), 'utf8'), s)).join(''));
  ecrire(path.join(dest, 'LISEZMOI.txt'), lisezmoiGas(a));
}

function lisezmoiGas(a) {
  return `${a.nom} — version Apps Script
============================================

1. Créez un classeur Google Sheets (il contiendra les données), puis Extensions → Apps Script.
2. Créez dans l'éditeur les fichiers : Code.gs (script), Index.html, Style.html et Scripts.html (HTML), et collez le contenu des fichiers du même nom.
   Affichez le manifeste (Paramètres du projet → « Afficher le fichier appsscript.json ») et collez appsscript.json.
   Variante : avec clasp, « clasp push » depuis ce dossier.
3. Paramètres du projet → Propriétés du script : ajoutez INSTALL_CODE = une longue phrase secrète (elle sert une seule fois, à créer le premier administrateur).
4. Déployer → Nouveau déploiement → Application web : exécuter en tant que « Moi », accès « Tout le monde ». Copiez l'adresse /exec.
5. Ouvrez l'adresse : l'écran « Installation » demande l'adresse e-mail, le mot de passe et le code INSTALL_CODE. Vous êtes administrateur ;
   créez ensuite les comptes dans Réglages → Comptes et rôles.
6. Après chaque modification du code : Déployer → Gérer les déploiements → modifier → Nouvelle version.

Les données sont des feuilles du classeur (${a.tables.join(', ')}, utilisateurs). Ne modifiez pas la feuille « utilisateurs » à la main.
Limite : les mots de passe sont conservés sous forme d'empreinte SHA-256 salée (Apps Script n'offre pas bcrypt). Pour un usage sensible, préférez la version PHP.
`;
}

/* ───────────── PHP / MySQL ───────────── */
function schemaSql() {
  let sql = '-- Schéma MySQL / MariaDB (utf8mb4). Facultatif : les tables sont aussi créées automatiquement au premier appel.\n-- Remplacer les préfixes (cdc_, ao_) si vous les changez dans config.php.\n\n';
  for (const a of Object.values(APPS)) {
    for (const t of a.tables) sql += `CREATE TABLE IF NOT EXISTS \`${a.id}_${t}\` (
  ord BIGINT NOT NULL AUTO_INCREMENT,
  id VARCHAR(64) NOT NULL,
  ref VARCHAR(120) NULL,
  statut VARCHAR(40) NULL,
  date_limite DATE NULL,
  maj VARCHAR(40) NULL,
  data LONGTEXT NOT NULL,
  PRIMARY KEY (id), UNIQUE KEY ord (ord), KEY statut (statut), KEY date_limite (date_limite)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

`;
    sql += `CREATE TABLE IF NOT EXISTS \`${a.id}_utilisateurs\` (
  email VARCHAR(190) NOT NULL,
  nom VARCHAR(190) NOT NULL DEFAULT '',
  role ENUM('admin','editeur','lecteur') NOT NULL DEFAULT 'lecteur',
  hash VARCHAR(255) NOT NULL,
  cree DATETIME NOT NULL,
  derniere DATETIME NULL,
  echecs INT NOT NULL DEFAULT 0,
  bloque_jusqua BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

`;
  }
  return sql;
}

function construirePhp() {
  const dest = path.join(sortie, 'php');
  const sansSource = f => !/\.(png)\.tmp$/.test(f);
  copier(path.join(racine, 'commun'), path.join(dest, 'commun'), sansSource);
  copier(path.join(racine, 'lib'), path.join(dest, 'lib'), sansSource);
  copier(path.join(racine, 'php', 'core'), path.join(dest, 'core'));
  copier(path.join(racine, 'php', '.htaccess'), path.join(dest, '.htaccess'));
  copier(path.join(racine, 'php', 'config.sample.php'), path.join(dest, 'config.sample.php'));
  copier(path.join(racine, 'index.html'), path.join(dest, 'index.html'));
  ecrire(path.join(dest, 'schema.sql'), schemaSql());
  for (const [app, a] of Object.entries(APPS)) {
    const d = path.join(dest, app);
    copier(path.join(racine, app), d, f => !/(^|\/)(config\.js)$/.test(f));
    copier(path.join(racine, 'php', app, 'api.php'), path.join(d, 'api.php'));
    ecrire(path.join(d, 'config.js'), "window.APP_CONFIG = { mode: 'php', api: 'api.php' };\n");
  }
  ecrire(path.join(dest, 'LISEZMOI.txt'), `Suivi CDC et Prépa Offre — version PHP / MySQL
============================================

Prérequis : PHP 8.0 ou plus (extensions pdo_mysql et mbstring), MySQL 5.7+ ou MariaDB 10.3+, un hébergement HTTPS.

1. Créez une base MySQL vide (utf8mb4) et un utilisateur ayant tous les droits sur elle (cPanel, phpMyAdmin…).
2. Envoyez tout le contenu de ce dossier sur votre hébergement (par exemple dans public_html/cahiers/).
3. Copiez config.sample.php en config.php et renseignez la base (hote, base, utilisateur, mot_de_passe) et code_installation
   (une longue phrase secrète, utilisée une seule fois pour créer le premier administrateur).
   Le .htaccess fourni interdit l'accès web à config.php et à core/ (Apache). Avec nginx, interdisez-les dans la configuration.
4. Ouvrez https://votre-site/cahiers/suivi-cdc/ (ou /prepa-offre/) : l'écran « Installation » apparaît. Saisissez l'e-mail, le mot de passe et
   le code d'installation : vous êtes administrateur. Les tables sont créées automatiquement (ou importez schema.sql dans phpMyAdmin).
5. Créez les comptes de vos collaborateurs dans Réglages → Comptes et rôles. Retirez ensuite code_installation de config.php.

Sécurité : HTTPS obligatoire (le cookie de session est « Secure » en HTTPS) ; mots de passe en bcrypt (password_hash) ; blocage 10 minutes après 5 essais ratés ;
requêtes préparées PDO ; protection CSRF (en-tête X-Requested-With). Sauvegardez régulièrement la base.
`);
}

/* ───────────── Main ───────────── */
fs.rmSync(sortie, { recursive: true, force: true });
for (const [app, a] of Object.entries(APPS)) construireAppsScript(app, a);
construirePhp();
console.log('Construit dans', path.relative(process.cwd(), sortie) || '.');
