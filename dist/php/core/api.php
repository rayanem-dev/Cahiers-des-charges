<?php
/**
 * Noyau PHP / MySQL de Suivi CDC et Prépa Offre.
 * Même contrat que le serveur Apps Script (tests/contrat.js) : actions ping, me, login, installer, logout, password,
 * users_list, user_save, user_remove, list, save, remove, replace. Rôles : admin, editeur, lecteur.
 *
 * Sécurité : requêtes préparées (PDO) ; mots de passe en password_hash ; session par cookie HttpOnly + SameSite ;
 * seules les requêtes JSON portant l'en-tête X-Requested-With sont acceptées (protection CSRF) ; blocage après 5 essais ratés.
 */
const VERSION = '1.1.0';
const ROLES = ['admin', 'editeur', 'lecteur'];
const ESSAIS_MAX = 5;
const BLOCAGE_SECONDES = 600;

function run_api(string $app, string $nom, array $tables): void
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    try {
        $cfg = charger_config();
        if ($_SERVER['REQUEST_METHOD'] === 'GET') { sortie(['ok' => true, 'version' => VERSION, 'app' => $app]); }
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') { sortie(echec('Méthode non autorisée.', 405)); }
        if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0 || ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') { sortie(echec('Requête refusée.', 403)); }
        $req = json_decode(file_get_contents('php://input') ?: '', true);
        if (!is_array($req)) { sortie(echec('Requête illisible.', 400)); }
        $pdo = connecter($cfg);
        $prefixe = $cfg['prefixes'][$app] ?? $app;
        sortie(traiter($pdo, $cfg, $app, $prefixe, $tables, $req));
    } catch (Throwable $e) {
        error_log('[' . $app . '] ' . $e->getMessage());
        sortie(echec('Erreur du serveur.', 500));
    }
}

function sortie(array $r): void
{
    $code = $r['code'] ?? 200;
    http_response_code(is_int($code) && $code >= 400 ? $code : 200);
    echo json_encode($r, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function echec(string $message, int $code): array { return ['erreur' => $message, 'code' => $code]; }

function charger_config(): array
{
    $chemin = getenv('CDC_CONFIG') ?: __DIR__ . '/../config.php';
    if (!is_file($chemin)) { throw new RuntimeException('config.php introuvable'); }
    return require $chemin;
}

function connecter(array $cfg): PDO
{
    $d = $cfg['db'];
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $d['hote'], $d['port'] ?? 3306, $d['base']);
    return new PDO($dsn, $d['utilisateur'], $d['mot_de_passe'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

/* ───────────── Schéma ───────────── */

function nom_table(string $prefixe, string $table): string { return '`' . preg_replace('/[^a-z0-9_]/i', '', $prefixe . '_' . $table) . '`'; }

function creer_schema(PDO $pdo, string $prefixe, array $tables): void
{
    foreach ($tables as $t) {
        $pdo->exec('CREATE TABLE IF NOT EXISTS ' . nom_table($prefixe, $t) . ' (
            ord BIGINT NOT NULL AUTO_INCREMENT,
            id VARCHAR(64) NOT NULL,
            ref VARCHAR(120) NULL,
            statut VARCHAR(40) NULL,
            date_limite DATE NULL,
            maj VARCHAR(40) NULL,
            data LONGTEXT NOT NULL,
            PRIMARY KEY (id), UNIQUE KEY ord (ord), KEY statut (statut), KEY date_limite (date_limite)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
    }
    $pdo->exec('CREATE TABLE IF NOT EXISTS ' . nom_table($prefixe, 'utilisateurs') . ' (
        email VARCHAR(190) NOT NULL,
        nom VARCHAR(190) NOT NULL DEFAULT \'\',
        role ENUM(\'admin\',\'editeur\',\'lecteur\') NOT NULL DEFAULT \'lecteur\',
        hash VARCHAR(255) NOT NULL,
        cree DATETIME NOT NULL,
        derniere DATETIME NULL,
        echecs INT NOT NULL DEFAULT 0,
        bloque_jusqua BIGINT NOT NULL DEFAULT 0,
        PRIMARY KEY (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
}

/** Exécute $f ; si une table manque (première utilisation), crée le schéma puis réessaie une fois. */
function avec_schema(PDO $pdo, string $prefixe, array $tables, callable $f)
{
    try { return $f(); } catch (PDOException $e) {
        if ($e->getCode() !== '42S02') { throw $e; }
        creer_schema($pdo, $prefixe, $tables);
        return $f();
    }
}

/* ───────────── Aiguillage ───────────── */

function traiter(PDO $pdo, array $cfg, string $app, string $prefixe, array $tables, array $req): array
{
    $action = (string)($req['action'] ?? '');
    $tUsers = nom_table($prefixe, 'utilisateurs');
    $go = fn(callable $f) => avec_schema($pdo, $prefixe, $tables, $f);
    if ($action === 'ping') { return ['ok' => true, 'version' => VERSION, 'app' => $app]; }

    demarrer_session($app);
    if ($action === 'login') { return $go(fn() => connexion($pdo, $tUsers, $req)); }
    if ($action === 'installer') { return $go(fn() => installer($pdo, $tUsers, $cfg, $req)); }

    $user = $go(fn() => utilisateur_courant($pdo, $tUsers));
    if ($action === 'me') {
        if ($user) { return ['utilisateur' => publique($user), 'version' => VERSION, 'app' => $app]; }
        $n = (int)$go(fn() => $pdo->query("SELECT COUNT(*) FROM $tUsers")->fetchColumn());
        return echec('Connexion nécessaire.', 401) + ['premier' => $n === 0];
    }
    if (!$user) { return echec('Connexion nécessaire.', 401); }
    if ($action === 'logout') { $_SESSION = []; session_destroy(); return ['ok' => true]; }
    if ($action === 'password') { return changer_mot_de_passe($pdo, $tUsers, $user, $req); }

    $admin = $user['role'] === 'admin';
    if ($action === 'users_list') {
        if (!$admin) { return echec('Réservé à l\'administrateur.', 403); }
        $l = $pdo->query("SELECT email, nom, role, derniere FROM $tUsers ORDER BY email")->fetchAll();
        return ['utilisateurs' => $l];
    }
    if ($action === 'user_save') { return $admin ? sauver_utilisateur($pdo, $tUsers, $req['utilisateur'] ?? []) : echec('Réservé à l\'administrateur.', 403); }
    if ($action === 'user_remove') { return $admin ? supprimer_utilisateur($pdo, $tUsers, (string)($req['email'] ?? ''), $user) : echec('Réservé à l\'administrateur.', 403); }

    $table = (string)($req['table'] ?? '');
    if (!in_array($table, $tables, true)) { return echec('Table inconnue : ' . $table, 400); }
    $t = nom_table($prefixe, $table);
    if ($action === 'list') { return ['lignes' => lister($pdo, $t)]; }
    $peut = $admin || ($user['role'] === 'editeur' && $table !== 'reglages');
    if (in_array($action, ['save', 'remove'], true) && !$peut) { return echec('Accès en lecture seule : modification refusée.', 403); }
    if ($action === 'save') { return enregistrer($pdo, $t, $req['ligne'] ?? null); }
    if ($action === 'remove') { $pdo->prepare("DELETE FROM $t WHERE id = ?")->execute([(string)($req['id'] ?? '')]); return ['ok' => true]; }
    if ($action === 'replace') {
        if (!$admin) { return echec('Réservé à l\'administrateur.', 403); }
        return remplacer($pdo, $t, $req['lignes'] ?? []);
    }
    return echec('Action inconnue : ' . $action, 400);
}

/* ───────────── Comptes et sessions ───────────── */

function demarrer_session(string $app): void
{
    if (session_status() === PHP_SESSION_ACTIVE) { return; }
    session_name('sid_' . $app);
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
}

function utilisateur_courant(PDO $pdo, string $tUsers): ?array
{
    $email = $_SESSION['email'] ?? '';
    if ($email === '') { return null; }
    $s = $pdo->prepare("SELECT * FROM $tUsers WHERE email = ?");
    $s->execute([$email]);
    $u = $s->fetch();
    return $u ?: null;
}
function publique(array $u): array { return ['email' => $u['email'], 'nom' => $u['nom'], 'role' => $u['role'], 'derniere' => $u['derniere'] ?? '']; }
function mot_de_passe_valide($m): bool { return is_string($m) && mb_strlen($m) >= 8; }
function email_valide($e): bool { return is_string($e) && (bool)preg_match('/^[^@\s]+@[^@\s]+\.[^@\s]+$/', $e); }

function ouvrir_session(PDO $pdo, string $tUsers, array $u): array
{
    session_regenerate_id(true);
    $_SESSION['email'] = $u['email'];
    $pdo->prepare("UPDATE $tUsers SET derniere = NOW(), echecs = 0, bloque_jusqua = 0 WHERE email = ?")->execute([$u['email']]);
    return ['utilisateur' => publique($u)];
}

function connexion(PDO $pdo, string $tUsers, array $req): array
{
    $email = strtolower(trim((string)($req['email'] ?? '')));
    $s = $pdo->prepare("SELECT * FROM $tUsers WHERE email = ?");
    $s->execute([$email]);
    $u = $s->fetch();
    if ($u && (int)$u['bloque_jusqua'] > time()) { return echec('Trop d\'essais : réessayez dans quelques minutes.', 429); }
    if (!$u || !password_verify((string)($req['mot_de_passe'] ?? ''), $u['hash'])) {
        if ($u) {
            $echecs = (int)$u['echecs'] + 1;
            $bloque = $echecs >= ESSAIS_MAX ? time() + BLOCAGE_SECONDES : 0;
            $pdo->prepare("UPDATE $tUsers SET echecs = ?, bloque_jusqua = ? WHERE email = ?")->execute([$bloque ? 0 : $echecs, $bloque, $email]);
        }
        return echec('E-mail ou mot de passe incorrect.', 401);
    }
    return ouvrir_session($pdo, $tUsers, $u);
}

/** Création du premier administrateur : seulement si aucun compte n'existe, avec le code_installation de config.php. */
function installer(PDO $pdo, string $tUsers, array $cfg, array $req): array
{
    if ((int)$pdo->query("SELECT COUNT(*) FROM $tUsers")->fetchColumn() > 0) { return echec('L\'application est déjà installée.', 403); }
    $code = (string)($cfg['code_installation'] ?? '');
    if ($code === '' || $code === 'CHANGER-CE-CODE') { return echec('code_installation non défini dans config.php.', 500); }
    if (!hash_equals($code, (string)($req['code'] ?? ''))) { return echec('Code d\'installation incorrect.', 403); }
    $email = strtolower(trim((string)($req['email'] ?? '')));
    if (!email_valide($email)) { return echec('Adresse e-mail invalide.', 400); }
    if (!mot_de_passe_valide($req['mot_de_passe'] ?? null)) { return echec('Mot de passe : 8 caractères au moins.', 400); }
    $pdo->prepare("INSERT INTO $tUsers (email, nom, role, hash, cree) VALUES (?, '', 'admin', ?, NOW())")->execute([$email, password_hash($req['mot_de_passe'], PASSWORD_DEFAULT)]);
    $s = $pdo->prepare("SELECT * FROM $tUsers WHERE email = ?"); $s->execute([$email]);
    return ouvrir_session($pdo, $tUsers, $s->fetch());
}

function sauver_utilisateur(PDO $pdo, string $tUsers, array $d): array
{
    $email = strtolower(trim((string)($d['email'] ?? '')));
    if (!email_valide($email)) { return echec('Adresse e-mail invalide.', 400); }
    $role = $d['role'] ?? '';
    if (!in_array($role, ROLES, true)) { return echec('Rôle inconnu.', 400); }
    $s = $pdo->prepare("SELECT * FROM $tUsers WHERE email = ?"); $s->execute([$email]);
    $u = $s->fetch();
    $mdp = $d['mot_de_passe'] ?? '';
    if ($u && $u['role'] === 'admin' && $role !== 'admin') {
        if ((int)$pdo->query("SELECT COUNT(*) FROM $tUsers WHERE role = 'admin'")->fetchColumn() <= 1) { return echec('Il doit rester au moins un administrateur.', 400); }
    }
    if ($mdp !== '' && !mot_de_passe_valide($mdp)) { return echec('Mot de passe : 8 caractères au moins.', 400); }
    if (!$u) {
        if (!mot_de_passe_valide($mdp)) { return echec('Mot de passe : 8 caractères au moins.', 400); }
        $pdo->prepare("INSERT INTO $tUsers (email, nom, role, hash, cree) VALUES (?, ?, ?, ?, NOW())")->execute([$email, (string)($d['nom'] ?? ''), $role, password_hash($mdp, PASSWORD_DEFAULT)]);
    } else {
        $pdo->prepare("UPDATE $tUsers SET nom = ?, role = ? WHERE email = ?")->execute([array_key_exists('nom', $d) ? (string)$d['nom'] : $u['nom'], $role, $email]);
        if ($mdp !== '') { $pdo->prepare("UPDATE $tUsers SET hash = ? WHERE email = ?")->execute([password_hash($mdp, PASSWORD_DEFAULT), $email]); }
    }
    return ['ok' => true];
}

function supprimer_utilisateur(PDO $pdo, string $tUsers, string $email, array $courant): array
{
    $email = strtolower(trim($email));
    if ($email === strtolower($courant['email'])) { return echec('Vous ne pouvez pas supprimer votre propre compte.', 400); }
    $pdo->prepare("DELETE FROM $tUsers WHERE email = ?")->execute([$email]);
    return ['ok' => true];
}

function changer_mot_de_passe(PDO $pdo, string $tUsers, array $user, array $req): array
{
    if (!password_verify((string)($req['ancien'] ?? ''), $user['hash'])) { return echec('Mot de passe actuel incorrect.', 401); }
    if (!mot_de_passe_valide($req['nouveau'] ?? null)) { return echec('Mot de passe : 8 caractères au moins.', 400); }
    $pdo->prepare("UPDATE $tUsers SET hash = ? WHERE email = ?")->execute([password_hash($req['nouveau'], PASSWORD_DEFAULT), $user['email']]);
    return ['ok' => true];
}

/* ───────────── Données ───────────── */

function lister(PDO $pdo, string $t): array
{
    $out = [];
    foreach ($pdo->query("SELECT data FROM $t ORDER BY ord") as $r) {
        $o = json_decode($r['data'], true);
        if (is_array($o)) { $out[] = $o; }
    }
    return $out;
}

function colonnes_ligne(array $l): array
{
    $dl = isset($l['dateLimite']) && preg_match('/^\d{4}-\d{2}-\d{2}/', (string)$l['dateLimite']) ? substr($l['dateLimite'], 0, 10) : null;
    return [
        isset($l['ref']) ? mb_substr((string)$l['ref'], 0, 120) : null,
        isset($l['statut']) ? mb_substr((string)$l['statut'], 0, 40) : null,
        $dl,
        isset($l['maj']) ? mb_substr((string)$l['maj'], 0, 40) : null,
        json_encode($l, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
    ];
}

function ligne_valide($l): bool { return is_array($l) && isset($l['id']) && is_string($l['id']) && $l['id'] !== '' && strlen($l['id']) <= 64; }

function enregistrer(PDO $pdo, string $t, $ligne): array
{
    if (!ligne_valide($ligne)) { return echec('Ligne sans identifiant valide.', 400); }
    [$ref, $statut, $dl, $maj, $data] = colonnes_ligne($ligne);
    $pdo->prepare("INSERT INTO $t (id, ref, statut, date_limite, maj, data) VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE ref = VALUES(ref), statut = VALUES(statut), date_limite = VALUES(date_limite), maj = VALUES(maj), data = VALUES(data)")
        ->execute([$ligne['id'], $ref, $statut, $dl, $maj, $data]);
    return ['ok' => true];
}

function remplacer(PDO $pdo, string $t, $lignes): array
{
    if (!is_array($lignes)) { return echec('Lignes invalides.', 400); }
    foreach ($lignes as $l) { if (!ligne_valide($l)) { return echec('Ligne sans identifiant valide.', 400); } }
    $pdo->beginTransaction();
    try {
        $pdo->exec("DELETE FROM $t");
        foreach ($lignes as $l) { $r = enregistrer($pdo, $t, $l); if (isset($r['erreur'])) { throw new RuntimeException($r['erreur']); } }
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    return ['ok' => true];
}
