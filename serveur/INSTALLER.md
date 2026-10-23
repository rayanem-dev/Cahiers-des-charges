# Brancher Google Sheets (facultatif)

Sans serveur, chaque application fonctionne dans le navigateur (mode démo / hors ligne). Pour partager les données entre plusieurs personnes et les retrouver dans Google Sheets :

1. Créer un classeur Google Sheets (un par client / par société).
2. **Extensions → Apps Script**, coller le contenu de `Code.gs`.
3. **Paramètres du projet → Propriétés du script** : ajouter `API_KEY` = une longue phrase secrète (jamais dans le code ni dans le dépôt).
4. **Déployer → Nouveau déploiement → Application web** : exécuter en tant que *moi*, accès *tout le monde*. Copier l'adresse `…/exec`.
5. Dans l'application : **Réglages → Serveur et synchronisation** : coller l'adresse et la clé, puis « Enregistrer et synchroniser ». Les données du navigateur sont poussées si le classeur est vide.
6. Après chaque modification de `Code.gs` : **Nouveau déploiement**, puis vérifier la carte « Version » des Réglages (✓ Tout est à jour).

Les deux applications peuvent partager le même classeur : les feuilles sont `cahiers`, `offres` et `reglages` (la ligne `config` de chacune).

## Limites connues (v1)
- Une seule clé d'accès partagée par classeur : pas de comptes individuels ni de rôles. Les rôles (administrateur, éditeur, lecteur) et le compte suprême (brique `comptespreme` de `lib`) sont l'étape suivante.
- Dernière écriture gagnante : deux personnes qui modifient la même fiche en même temps, la dernière enregistrée l'emporte.
- La clé est mémorisée dans le navigateur de chaque utilisateur.
