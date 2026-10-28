# Kit commercial (« kitcom »)

Pour chaque produit (**Suivi CDC**, **Prépa Offre**), en **français et en arabe** (droite → gauche) :

| # | Livrable | Où |
|---|---|---|
| 0 | **Démonstration simulée** de bout en bout : données fictives, parcours réel dans l'application, story-board numéroté et script de présentation | `<produit>/0-demonstration/` (`scenario-fr.md`, `scenario-ar.md`, `fr/`, `ar/`) ; en direct : `<produit>/index.html?demo=1` |
| 1 | **Aide complète dans l'application** (bouton « ? », guides pas à pas par profil, captures, recherche, FAQ) | dans l'application (`#/aide`) ; exports Markdown dans `<produit>/1-aide/` |
| 2 | **Manuel PDF** avec captures pour chaque étape et chaque profil | `<produit>/2-manuel/manuel-fr.pdf`, `manuel-ar.pdf` |
| 3 | **Présentation PowerPoint** (11 diapositives, notes du présentateur ; arabe de droite à gauche) | `<produit>/3-presentation/presentation-fr.pptx`, `presentation-ar.pptx` |
| 4 | **E-mails vendeur en HTML**, prêts à envoyer : premier contact, version direction, relance, message court WhatsApp / SMS. Style : points importants, puis proposition d'essai gratuit | `<produit>/4-emails/fr/`, `ar/` (+ `objets.txt`) |
| 5 | **Flyer A5 recto-verso** avec code QR et **dépliant A4 à deux plis** (PDF prêts à imprimer) | `<produit>/5-flyers/flyer-A5-*.pdf`, `depliant-A4-*.pdf` |

Signature : Rayane Redha Madani — Rayane M. — 0670779792 — rayanem@gmail.com.

## À savoir avant d'envoyer ou d'imprimer
- **Le code QR ouvre WhatsApp** (`wa.me/213670779792`, message « essai gratuit » prérempli, en français ou en arabe). Le numéro est lu comme un numéro algérien (+213) ; à changer dans `outils/kit/contenu.js` (`SIGNATURE.telIntl`) si besoin.
- **Aucun prix, aucun témoignage, aucun chiffre de client** n'est inventé. L'offre annoncée est « essai gratuit, sans engagement » ; sa durée n'est pas précisée : ajoutez-la si vous voulez.
- Les captures montrent des **données fictives**.
- Les e-mails n'ont aucune image distante (compatibles Gmail, Outlook). Ouvrez le fichier `.html` dans le navigateur, sélectionnez tout, copiez, collez dans le corps du message ; l'objet est dans `objets.txt`.
- Les PDF sont en format d'impression (A5 portrait ; A4 paysage pour le dépliant : imprimer recto-verso **bord court**, puis plier). Pas de traits de coupe ni de fond perdu : à ajouter chez l'imprimeur si besoin.
- Les présentations utilisent les polices Calibri (français) et Arial (arabe), présentes sur Windows et macOS.

## Tout refaire
```
node outils/kit/kit.js              # versions (dist), captures, démonstration, aide, PDF, PowerPoint, e-mails
node outils/kit/kit.js --sans-captures
node outils/kit/kit.js --php        # refait aussi « connexion » et « comptes » sur PHP + MySQL (base de test)
```
Prérequis : Node 20+, Chromium (Playwright), Python 3 avec `python-pptx`, `qrcode` et `Pillow`. Les textes commerciaux sont dans `outils/kit/contenu.js` ; l'aide et le manuel partagent `commun/aide-cdc.js` et `commun/aide-ao.js`.
