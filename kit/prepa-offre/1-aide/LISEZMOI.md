# Aide intégrée de Prépa Offre

L'aide est **dans l'application** : bouton « ? » en haut de chaque page (il ouvre le guide de la page en cours), ou `prepa-offre/index.html#/aide`.

- Guides pas à pas **par profil** (administrateur, éditeur, lecteur), avec captures, recherche et questions fréquentes.
- Français et arabe (la langue suit le sélecteur en bas à droite).
- Contenu source : `commun/aide-ao.js` — le manuel PDF est fabriqué à partir du même texte.
- Captures : `prepa-offre/aide/<langue>/*.jpg`, refaites par `node outils/captures.js --php`.

Exports Markdown de cette même aide : `aide-fr.md`, `aide-ar.md`.
