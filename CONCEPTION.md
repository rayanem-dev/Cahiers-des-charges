# Conception — deux logiciels, un socle commun

Deux produits inspirés de « Suivi CPM », construits sur la même pile que Sijil et sur les briques de `rayanem-dev/lib`.

| | **A — Suivi CDC** (côté commanditaire) | **B — Prépa Offre** (côté soumissionnaire) |
|---|---|---|
| Public | commerciaux, éditeurs de cahiers des charges | entrepreneurs, sociétés, prestataires qui soumissionnent |
| Idée | copie vierge de Suivi CPM : saisie + tableau de bord | préparer le dossier sans faute + suivre ses soumissions |
| Nouveauté | non (adaptation) | oui (jamais fait) |

## 1. Choix technique (décidé)

**Application web légère + Google Sheets comme base de données + Apps Script côté serveur**, installable (PWA). C'est exactement la pile de Sijil, donc :
- aucune infrastructure à payer ou à héberger, un classeur par client (multi-entreprises déjà résolu par `comptespreme`) ;
- on réutilise les briques de `lib` telles quelles, sans les recoder (règle du dépôt) ;
- un export Excel/CSV reste possible à tout moment depuis les onglets.

Un fichier Excel seul a été écarté : pas de rôles, pas de contrôle automatique, pas de rappels d'échéances, pas de multi-utilisateurs.

## 2. Briques de `lib` à brancher

| Brique | Usage dans A et B |
|---|---|
| `basdepage` | pied de page, version ✓/⚠, langue FR/AR, thème clair/sombre |
| `blocversion` | carte « Version » dans les Réglages |
| `boutoninstaller` | bouton « Installer » (PWA) |
| `comptespreme` | compte suprême : clients, licences, essais gratuits, support, connexions. À étendre avec les tables `Clients` et `Prospects` |
| `_autodetect` | **clé pour B** : lire un PDF (RC, CCAP, attestations) et en extraire noms, fonctions, entreprise, dates, pour pré-remplir et contrôler |
| kitcom | une fois les produits prêts : démo simulée, aide, manuel PDF, PowerPoint, e-mails, flyer |

Règles du dépôt à respecter : copier les briques sans les modifier, textes en français, arabe de droite à gauche, aucune adresse ni secret dans le code, dépôt `lib` privé.

## 3. Socle commun (à faire une seule fois)

- Authentification et rôles : Administrateur, Éditeur, Lecteur.
- Multi-entreprises (un classeur par client) et licences/essais via `comptespreme`.
- Tableau de bord : tuiles de chiffres, répartition par statut, courbe dans le temps, liste « à traiter ».
- Notifications d'échéances par e-mail, journal d'activité, export CSV/Excel.
- Même cycle de vie de statut, vu de deux côtés (voir §4 et §5).

## 4. Logiciel A — Suivi CDC

**Écrans** : Saisie, Liste/Fiche, Tableau de bord, Réglages.

**Table `Cahiers`** : id, référence, intitulé, client/service, type (travaux, fournitures, services, études), commercial/éditeur responsable, montant estimé, dates (création, publication, limite de remise, ouverture des plis, attribution), statut, pièces jointes (liens), observations.

**Statuts** : Brouillon → En rédaction → En validation → Publié → Questions/addenda → Offres reçues → Analyse → Attribué / Infructueux / Annulé.

**Tableau de bord** : nombre de cahiers par statut, délais moyens par étape, cahiers en retard, montants cumulés (estimé vs attribué), taux d'infructueux, performance par commercial, nombre d'offres reçues par cahier.

**Vue « mes cahiers »** : un éditeur individuel ne voit que les siens.

## 5. Logiciel B — Prépa Offre

### 5.1 Les trois fonctions
1. **Dossier d'offre** : une fiche par appel d'offres, avec son check-list.
2. **Contrôle « sans faute »** : le moteur vérifie le dossier avant dépôt.
3. **Suivi des soumissions** : tableau de bord de toutes les offres et de leur situation.

### 5.2 Table `Soumissions`
id, référence AO, maître d'ouvrage, objet, lien vers le cahier, date limite de remise (date + heure), mode de dépôt (papier/électronique), montant HT/TTC, caution requise, statut, résultat, motif de rejet, rang, prochaine action.

**Statuts** : Repéré → Go/No-Go → En préparation → En contrôle → Prêt à déposer → Déposé → Ouverture des plis → En évaluation → Gagné / Perdu / Rejeté / Sans suite. Pour « Perdu » et « Rejeté », on saisit le motif et l'écart de prix, pour apprendre.

### 5.3 Le moteur de contrôle (le cœur du produit)
Un **modèle de check-list par type de marché** (bibliothèque modifiable), appliqué à chaque soumission. Chaque point est : OK / manquant / à corriger / non applicable, avec un bloquant ou un simple avertissement.

| Famille | Exemples de contrôles |
|---|---|
| Administratif | registre de commerce, NIF/NIS, attestations fiscales et sociales à jour, casier, déclarations sur l'honneur signées |
| Capacité | références similaires, effectifs, matériel, chiffre d'affaires minimal, qualifications/agréments |
| Technique | mémoire technique complet, planning, méthodologie, CV de l'équipe |
| Financier | bordereau de prix complet, cohérence HT/TVA/TTC, total en lettres = total en chiffres, caution/garantie de soumission |
| Forme | signatures et cachets, pagination, nombre d'exemplaires, enveloppes, intitulé exact sur l'enveloppe, langue |
| Délais | date et heure limite, **validité des pièces à la date de dépôt**, date de visite de site obligatoire |
| Critères | tableau « critère d'évaluation → où le traite-t-on dans mon dossier » pour que rien n'échappe à la notation |

**Lecture automatique** : `_autodetect` extrait des PDF fournis les dates de validité, noms, fonctions et entreprise, puis les compare au dossier. L'utilisateur vérifie toujours avant d'enregistrer.

**Cause d'élimination n°1 à intercepter** : pièce expirée, signature manquante, bordereau incomplet, dépôt hors délai.

**Score de préparation** : pourcentage de points OK, avec la liste des bloquants à lever avant le bouton « Prêt à déposer ».

### 5.4 Tableau de bord
Offres en cours par statut, **échéances de la semaine**, taux de réussite (gagnées/déposées), montant gagné et en jeu, motifs de rejet les plus fréquents, délai moyen de préparation, offres par maître d'ouvrage.

### 5.5 Lien entre A et B
Un cahier publié dans A peut être importé comme AO dans B (même format de référence). Ce lien est optionnel et vient en phase 3.

## 6. Plan de réalisation

| Phase | Contenu | Livrable |
|---|---|---|
| 0 | Socle : projet Apps Script, rôles, tables, intégration des briques `lib`, `comptespreme` | squelette qui démarre |
| 1 | **A** complet (saisie, fiche, tableau de bord) | version utilisable |
| 2 | **B** : soumissions + suivi + tableau de bord | suivi des offres |
| 3 | **B** : moteur de contrôle + modèles de check-list + lecture PDF | « sans faute » |
| 4 | Liaison A↔B, rappels e-mail, kitcom | démo, manuel, flyer |

Ordre conseillé : A d'abord (rapide, valide le socle), puis B, qui est le produit nouveau.

## 7. Décisions prises
- A est créé **vierge** (pas de reprise de Suivi CPM) et mélange nos colonnes avec celles de l'utilisateur : colonnes personnalisées dans Réglages et import CSV qui crée les colonnes inconnues.
- Pays visé : **Algérie** (marchés publics : RC, NIF, NIS, CNAS, CASNOS, extrait de rôles, trois enveloppes, DA, TVA 19 %).
- Langues : **français + arabe** (droite → gauche) ; vocabulaire arabe des marchés publics.
- Noms de travail : *Suivi CDC* et *Prépa Offre* (propositions de noms dans la réponse du 23/10).
- Réalisé dans la v1 : phases 0 à 3 du plan en version simple (voir `README.md`, « Pas encore fait »).
- v1.1 : trois versions (navigateur, Apps Script, PHP / MySQL) avec comptes et rôles côté serveur, aide intégrée par profil, mode démonstration, kit commercial complet (français et arabe).
