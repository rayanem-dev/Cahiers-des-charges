<?php
// Point d'entrée de Prépa Offre : le noyau commun fait tout.
require __DIR__ . '/../core/api.php';
run_api('ao', 'Prépa Offre', ['offres', 'reglages']);
