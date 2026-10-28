<?php
// Point d'entrée de Suivi CDC : le noyau commun fait tout.
require __DIR__ . '/../core/api.php';
run_api('cdc', 'Suivi CDC', ['cahiers', 'reglages']);
