<?php
// Copier ce fichier en config.php (même dossier) et renseigner la base MySQL / MariaDB.
// config.php ne doit jamais être publié : le .htaccess fourni en interdit l'accès web.
return [
    'db' => [
        'hote'         => 'localhost',
        'port'         => 3306,
        'base'         => 'nom_de_la_base',
        'utilisateur'  => 'utilisateur_mysql',
        'mot_de_passe' => 'mot_de_passe_mysql',
    ],
    // Code à saisir une seule fois pour créer le premier administrateur (écran « Installation »).
    // Choisir une longue phrase, puis le retirer ou le changer une fois l'installation faite.
    'code_installation' => 'CHANGER-CE-CODE',
    // Préfixe des tables de chaque application (plusieurs applications peuvent partager une base).
    'prefixes' => ['cdc' => 'cdc', 'ao' => 'ao'],
];
