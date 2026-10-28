# Cahiers des charges — Suivi CDC et Prépa Offre

Deux applications web sans dépendance, en français et en arabe (droite → gauche), thème clair / sombre, installables (PWA). Conception : [`CONCEPTION.md`](CONCEPTION.md).

| Application | Pour qui | Dossier |
|---|---|---|
| **Suivi CDC** | celui qui édite des cahiers des charges (commerciaux, éditeurs) : saisie, liste, état d'avancement, statistiques, colonnes personnalisées, import CSV | `suivi-cdc/` |
| **Prépa Offre** | celui qui soumissionne (entrepreneurs, sociétés, prestataires) : dossier contrôlé « sans faute », bordereau de prix avec montant en lettres, suivi de chaque offre | `prepa-offre/` |

Les noms sont provisoires : une constante `NOM` en tête de `suivi-cdc/app.js` et de `prepa-offre/app.js`, plus le titre des pages `index.html` et `manifest.json`.

## Trois versions, une seule base de code
| Version | Données | Comptes et rôles | Où |
|---|---|---|---|
| **Navigateur** | dans le navigateur (démo, hors ligne) ; Google Sheets facultatif par clé d'accès | non (utilisateur unique) | `suivi-cdc/`, `prepa-offre/` |
| **Apps Script** | classeur Google Sheets | oui : administrateur / éditeur / lecteur, appliqués par le serveur | `dist/appscript/<application>/` (voir [`appscript/INSTALLER.md`](appscript/INSTALLER.md)) |
| **PHP / MySQL** | base MySQL ou MariaDB | oui, mêmes rôles ; mots de passe bcrypt, session par cookie, protection CSRF | `dist/php/` (voir `dist/php/LISEZMOI.txt`) |

`npm run build` fabrique `dist/` ; un test vérifie qu'il est à jour. Les trois versions parlent le même protocole (`tests/contrat.js` : mêmes actions, mêmes rôles, mêmes erreurs, vérifié contre Apps Script simulé et contre un vrai MySQL).

## Aide, démonstration et kit commercial
- **Aide intégrée** : bouton « ? » (guide de la page en cours), guides pas à pas par profil, captures, recherche, FAQ ; français et arabe.
- **Démonstration** : ajoutez `?demo=1` à l'adresse (données fictives, isolées des vraies).
- **Kit commercial** dans [`kit/`](kit/README.md) : démonstration, manuel PDF, PowerPoint, e-mails, flyer A5, dépliant A4, en français et en arabe. `node outils/kit/kit.js` refait tout.

## Essayer
```
python3 -m http.server 8765      # à la racine du dépôt
```
puis ouvrir `http://localhost:8765/` et, dans chaque application, « Charger des données de démonstration ».

## Organisation
- `commun/` : socle partagé. `moteur.js` (statuts, check-list, contrôle, prix, montant en lettres, statistiques : logique pure), `store.js` (données locales + Google Sheets), `ui.js`, `shell.js` (en-tête, routeur, langue), `i18n.js` et `ar.js` (traduction), `style.css`.
- `lib/` : briques de `rayanem-dev/lib` copiées **sans modification** : `basdepage`, `blocversion`, `boutoninstaller`, `autodetect`.
- `appscript/Code.gs` : serveur Apps Script (page + comptes + données) ; `php/` : noyau PHP / MySQL ; `outils/` : construction (`construire.js`), captures, kit.
- `tests/` : `npm test` (moteur, Apps Script simulé, PHP + MySQL réel, traductions, aide, dist, kit) ; `tests/e2e.js` et `tests/e2e-serveurs.js` : parcours complets dans Chromium (Playwright).

## Le contrôle « sans faute » (Prépa Offre)
Liste de base inspirée des marchés publics algériens (trois enveloppes : candidature, offre technique, offre financière). Chaque pièce est « prête », « sans objet » ou manquante ; une pièce bloquante manquante ou périmée **interdit** de passer à « Prêt à déposer » et à « Déposé ». La validité est jugée à la date limite de dépôt. Contrôles automatiques : date limite, caution et visite exigées, bordereau complet, total non nul, montant en lettres = montant en chiffres, cohérence HT. Les pièces propres à un appel d'offres s'ajoutent dans Réglages.

> La liste de pièces, les durées de validité (3 mois pour le RC et le casier) et le délai de recours (10 jours) sont une base de départ **à faire valider** par rapport au cahier des charges de chaque appel d'offres et à la réglementation en vigueur.

## Pas encore fait
- Rappels d'échéances par e-mail ; lien Suivi CDC → Prépa Offre ; compte suprême multi-clients (`comptespreme`, qui s'appuie sur le socle Sijil : `Store`, `Auth`…).
- Lecture automatique des PDF : branchée (`autodetect`) mais non essayée de bout en bout, le réseau de l'environnement de développement bloquant le chargement de pdf.js.
- Version Apps Script : essayée avec une simulation de Google, pas encore dans un vrai classeur. Version PHP : essayée sur MariaDB 10.11, pas sur un hébergement mutualisé.
