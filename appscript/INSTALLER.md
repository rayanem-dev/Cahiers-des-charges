# Apps Script : deux usages, un seul `Code.gs`

Les projets prêts à copier sont fabriqués par `npm run build` dans `dist/appscript/<application>/` (avec un `LISEZMOI.txt` pas à pas).

## 1. Application complète servie par Apps Script (recommandé)
La page (`Index.html`, `Style.html`, `Scripts.html`) et le serveur (`Code.gs`) sont dans le même projet, lié à un classeur Google Sheets.
- **Comptes** : e-mail + mot de passe, rôles **administrateur / éditeur / lecteur** vérifiés **côté serveur** (un lecteur qui tente d'écrire reçoit « Accès en lecture seule »).
- **Installation** : propriété de script `INSTALL_CODE` (phrase secrète, usage unique) ; le premier visiteur qui la connaît crée le compte administrateur, qui crée ensuite les autres comptes dans Réglages.
- Session : jeton de 6 h (cache Apps Script) ; 5 mots de passe erronés = compte bloqué 10 minutes.
- Déploiement : Application web, exécutée « en tant que moi », accès « tout le monde » (l'accès réel est celui des comptes ci-dessus).

## 2. Serveur de données seul, avec clé d'accès
Pour une page hébergée ailleurs (GitHub Pages, par exemple) : propriété `API_KEY` ; dans l'application, **Réglages → Serveur et synchronisation** : adresse `…/exec` + clé. La clé donne tous les droits : à réserver à un usage personnel.

## Données
Une feuille par table (`cahiers`, `offres`, `reglages`) et une feuille `utilisateurs`. Les champs simples sont de vraies colonnes (exportables en Excel) ; les listes et objets sont en JSON dans des colonnes `nom:json`. Ne modifiez pas la feuille `utilisateurs` à la main.

## Limites
- Les mots de passe sont conservés en SHA-256 salé et répété (Apps Script n'offre ni bcrypt ni PBKDF2) : pour un usage sensible, préférer la version PHP / MySQL.
- Dernière écriture gagnante : deux personnes qui modifient la même fiche en même temps, la dernière enregistrée l'emporte.
- La page est servie dans un cadre Apps Script : pas d'installation en application (PWA) ; les captures d'aide ne s'affichent que si `--aide-images-url` est donné à `npm run build`.
