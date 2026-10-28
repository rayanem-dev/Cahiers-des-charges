# Aide — Suivi CDC

Suivi CDC sert à saisir les cahiers des charges que vous éditez, suivre leur avancement et lire des statistiques fiables. Choisissez votre profil ci-dessous : seuls les guides qui vous concernent s'affichent.

## Guides

- [Premiers pas](#demarrer) — Connexion, langue, thème, démonstration
- [Saisir un cahier des charges](#saisir) — Créer et enregistrer une fiche
- [Faire avancer un cahier](#avancer) — Statuts, étape suivante, historique
- [Retrouver, filtrer et exporter](#retrouver) — Recherche, filtres, export Excel
- [Lire le tableau de bord](#tableau) — Chiffres clés et avancement
- [Ajouter vos colonnes et importer votre suivi](#colonnes) — Colonnes personnalisées, import CSV
- [Comptes et rôles](#comptes) — Créer des utilisateurs (serveur)
- [Sauvegarde et serveur](#sauvegarde) — Exporter, importer, synchroniser

<a id="demarrer"></a>
## Premiers pas

*Connexion, langue, thème, démonstration* — Administrateur, Éditeur, Lecteur

1. Ouvrez l'application. Si un serveur est utilisé, connectez-vous avec votre adresse e-mail et le mot de passe donné par votre administrateur.
   > Après 5 mots de passe erronés, le compte est bloqué 10 minutes.

   ![Premiers pas](../../../suivi-cdc/aide/fr/connexion.jpg)
2. Choisissez la langue (Français ou العربية) et le thème clair ou sombre avec les deux boutons en bas à droite de l'écran. Votre choix est mémorisé.

   ![Premiers pas](../../../suivi-cdc/aide/fr/tableau.jpg)
3. Pour essayer sans risque : Réglages → « Charger la démonstration ». Des cahiers fictifs apparaissent ; « Tout effacer » les retire.
   > Ne chargez pas la démonstration sur vos vraies données : elle remplace la liste.
4. Le bouton « ? » en haut de l'écran ouvre cette aide, directement au guide de la page où vous êtes.

<a id="saisir"></a>
## Saisir un cahier des charges

*Créer et enregistrer une fiche* — Administrateur, Éditeur

1. Cliquez sur « + Nouveau cahier » (ou sur « Saisie » dans le menu).

   ![Saisir un cahier des charges](../../../suivi-cdc/aide/fr/liste.jpg)
2. Vérifiez la référence proposée (elle est unique) et saisissez l'intitulé. Ajoutez le client ou service contractant, le type de marché, le responsable et le montant estimé.

   ![Saisir un cahier des charges](../../../suivi-cdc/aide/fr/saisie.jpg)
3. Renseignez les dates au fur et à mesure : création, publication, date limite de remise des offres, ouverture des plis, attribution.
   > La date limite sert aux alertes : le cahier devient rouge quand elle est dépassée.
4. Cliquez sur « Enregistrer ». La fiche apparaît dans la liste et alimente le tableau de bord.

<a id="avancer"></a>
## Faire avancer un cahier

*Statuts, étape suivante, historique* — Administrateur, Éditeur

1. Ouvrez le cahier depuis la liste (un clic sur la ligne).

   ![Faire avancer un cahier](../../../suivi-cdc/aide/fr/fiche.jpg)
2. Cliquez sur « Étape suivante » : Brouillon → En rédaction → En validation → Publié → Offres reçues → En analyse → Attribué. La date de publication se remplit toute seule.
3. Pour « Questions / addendum », « Infructueux » ou « Annulé », changez le statut dans la fiche puis cliquez sur « Enregistrer ».
4. À l'attribution, renseignez l'attributaire, le montant attribué et le nombre d'offres reçues : ils alimentent les statistiques.
   > L'historique des statuts, en bas de la fiche, garde la date de chaque changement.

<a id="retrouver"></a>
## Retrouver, filtrer et exporter

*Recherche, filtres, export Excel* — Administrateur, Éditeur, Lecteur

1. Ouvrez « Cahiers » et tapez dans la zone de recherche : référence, intitulé, client, responsable ou attributaire.

   ![Retrouver, filtrer et exporter](../../../suivi-cdc/aide/fr/liste.jpg)
2. Affinez avec les listes « Statut », « Type » et « Responsable ».

   ![Retrouver, filtrer et exporter](../../../suivi-cdc/aide/fr/filtres.jpg)
3. Les dates limites proches sont signalées : orange à moins de 10 jours, rouge à moins de 3 jours ou dépassée.
4. Cliquez sur « Exporter (CSV) » : le fichier s'ouvre dans Excel et contient la liste affichée, y compris vos colonnes personnalisées.

<a id="tableau"></a>
## Lire le tableau de bord

*Chiffres clés et avancement* — Administrateur, Éditeur, Lecteur

1. Les tuiles du haut donnent les chiffres clés : nombre de cahiers, en retard, ouvertures de la semaine, montants estimé et attribué, délai moyen de publication, taux d'infructueux.

   ![Lire le tableau de bord](../../../suivi-cdc/aide/fr/tableau.jpg)
2. Le bloc « À traiter » liste les cahiers en retard ou à ouvrir dans les 7 jours : cliquez sur une ligne pour l'ouvrir.
3. Les graphiques montrent l'état d'avancement, la répartition par type de marché, les créations par mois et le tableau par responsable.
4. La liste « Tous les responsables » permet de ne voir que les cahiers d'une personne.
   > Réglages → « Mon nom » choisit le responsable affiché par défaut.

<a id="colonnes"></a>
## Ajouter vos colonnes et importer votre suivi

*Colonnes personnalisées, import CSV* — Administrateur

1. Réglages → « Colonnes personnalisées » : saisissez le nom, choisissez le type (Texte, Nombre, Date ou Liste) puis « Ajouter ».

   ![Ajouter vos colonnes et importer votre suivi](../../../suivi-cdc/aide/fr/colonnes.jpg)
2. Les nouvelles colonnes apparaissent dans la saisie, la liste et l'export.
3. Pour reprendre un suivi existant : enregistrez votre fichier Excel au format CSV (première ligne = noms de colonnes), puis Réglages → « Choisir un fichier CSV ».

   ![Ajouter vos colonnes et importer votre suivi](../../../suivi-cdc/aide/fr/import.jpg)
4. Les colonnes reconnues (référence, objet, client, statut, dates…) sont rangées au bon endroit ; les autres deviennent des colonnes personnalisées. Les dates JJ/MM/AAAA sont acceptées.
   > Exportez une sauvegarde avant d'importer : l'import s'ajoute à la liste existante.

<a id="comptes"></a>
## Comptes et rôles

*Créer des utilisateurs (serveur)* — Administrateur — version serveur

1. Réglages → « Comptes et rôles » : la liste des comptes s'affiche.

   ![Comptes et rôles](../../../suivi-cdc/aide/fr/comptes.jpg)
2. Pour créer un compte : adresse e-mail, nom, rôle et mot de passe provisoire (8 caractères au moins), puis « Créer le compte ». Transmettez le mot de passe à la personne.
3. Rôles : Administrateur = tout, y compris les réglages et les comptes ; Éditeur = saisit et modifie les cahiers ; Lecteur = consulte seulement.
4. Changez le rôle dans la liste, réinitialisez un mot de passe ou supprimez un compte. Il doit toujours rester un administrateur.
   > Chaque utilisateur change lui-même son mot de passe avec le bouton « Mot de passe » en haut de l'écran.

<a id="sauvegarde"></a>
## Sauvegarde et serveur

*Exporter, importer, synchroniser* — Administrateur

1. Réglages → « Sauvegarde » → « Exporter (JSON) » : gardez cette copie en lieu sûr, régulièrement.

   ![Sauvegarde et serveur](../../../suivi-cdc/aide/fr/sauvegarde.jpg)
2. Pour restaurer : « Importer » puis choisissez le fichier JSON.
3. Sans serveur, les données restent dans ce navigateur : vider les données du navigateur les efface. Avec Apps Script ou PHP, elles sont dans votre classeur Google Sheets ou votre base MySQL.
4. Le pied de page indique la version : ✓ tout est à jour, ⚠ une mise à jour est à déployer.

## Questions fréquentes

**Où sont mes données ?**  
Sans serveur : dans ce navigateur seulement. Avec Apps Script : dans votre classeur Google Sheets. Avec PHP : dans la base MySQL de votre hébergeur.

**Puis-je travailler sans connexion Internet ?**  
Oui en mode local. Avec un serveur, il faut une connexion pour enregistrer.

**Comment installer l'application sur mon téléphone ?**  
Utilisez le bouton « Installer » en haut de l'écran. Sur iPhone : Partager → Sur l'écran d'accueil.

**Qui voit mes cahiers ?**  
Tous les comptes du même serveur. Le filtre « Responsable » est un confort de lecture, pas une restriction d'accès.

**Un cahier est en rouge, que faire ?**  
Sa date limite est dépassée (ou à moins de 3 jours). Ouvrez la fiche : passez à l'étape suivante, ou corrigez la date.

---
Support : Rayane M. — 0670779792 — rayanem@gmail.com
