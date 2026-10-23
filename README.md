# Cahiers des charges — Suivi CDC et Prépa Offre

Deux applications web sans dépendance, en français et en arabe (droite → gauche), thème clair / sombre, installables (PWA). Conception : [`CONCEPTION.md`](CONCEPTION.md).

| Application | Pour qui | Dossier |
|---|---|---|
| **Suivi CDC** | celui qui édite des cahiers des charges (commerciaux, éditeurs) : saisie, liste, état d'avancement, statistiques, colonnes personnalisées, import CSV | `suivi-cdc/` |
| **Prépa Offre** | celui qui soumissionne (entrepreneurs, sociétés, prestataires) : dossier contrôlé « sans faute », bordereau de prix avec montant en lettres, suivi de chaque offre | `prepa-offre/` |

Les noms sont provisoires : une constante `NOM` en tête de `suivi-cdc/app.js` et de `prepa-offre/app.js`, plus le titre des pages `index.html` et `manifest.json`.

## Essayer
```
python3 -m http.server 8765      # à la racine du dépôt
```
puis ouvrir `http://localhost:8765/` et, dans chaque application, « Charger des données de démonstration ». Sans serveur Google, les données restent dans le navigateur ; pour les partager : [`serveur/INSTALLER.md`](serveur/INSTALLER.md).

## Organisation
- `commun/` : socle partagé. `moteur.js` (statuts, check-list, contrôle, prix, montant en lettres, statistiques : logique pure), `store.js` (données locales + Google Sheets), `ui.js`, `shell.js` (en-tête, routeur, langue), `i18n.js` et `ar.js` (traduction), `style.css`.
- `lib/` : briques de `rayanem-dev/lib` copiées **sans modification** : `basdepage`, `blocversion`, `boutoninstaller`, `autodetect`.
- `serveur/Code.gs` : serveur Apps Script (une feuille par table).
- `tests/` : `npm test` (moteur, serveur simulé, couverture des traductions) ; `tests/e2e.js` : parcours complet dans Chromium (Playwright).

## Le contrôle « sans faute » (Prépa Offre)
Liste de base inspirée des marchés publics algériens (trois enveloppes : candidature, offre technique, offre financière). Chaque pièce est « prête », « sans objet » ou manquante ; une pièce bloquante manquante ou périmée **interdit** de passer à « Prêt à déposer » et à « Déposé ». La validité est jugée à la date limite de dépôt. Contrôles automatiques : date limite, caution et visite exigées, bordereau complet, total non nul, montant en lettres = montant en chiffres, cohérence HT. Les pièces propres à un appel d'offres s'ajoutent dans Réglages.

> La liste de pièces, les durées de validité (3 mois pour le RC et le casier) et le délai de recours (10 jours) sont une base de départ **à faire valider** par rapport au cahier des charges de chaque appel d'offres et à la réglementation en vigueur.

## Pas encore fait
- Comptes et rôles (administrateur / éditeur / lecteur) ; compte suprême (`comptespreme`, qui s'appuie sur le socle Sijil : `Store`, `Auth`…).
- Rappels d'échéances par e-mail ; lien Suivi CDC → Prépa Offre ; kitcom (démo, manuel, flyer).
- Lecture automatique des PDF : branchée (`autodetect`) mais non essayée de bout en bout, le réseau de l'environnement de développement bloquant le chargement de pdf.js.
