<?php
declare(strict_types=1);

define('ARJEN_WEB_ENTRY', true);
define('ARJEN_API_ENTRY', true);

require_once __DIR__ . '/api/config.php';
require_once __DIR__ . '/api/db.php';
require_once __DIR__ . '/api/security.php';
require_once __DIR__ . '/api/auth.php';
require_once __DIR__ . '/api/themes.php';
require_once __DIR__ . '/includes/helpers.php';

try {
    $pdo = arjen_get_pdo();
} catch (Throwable $e) {
    http_response_code(500);
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>ArJen Plus</title></head>'
        . '<body style="font-family:system-ui,sans-serif;padding:2rem;background:#f4f6f9;color:#0f172a;">'
        . '<h1>Service Unavailable</h1><p>Database initialization failed. Check PHP PDO configuration or /api/config.local.php.</p>'
        . '</body></html>';
    exit;
}

// 1. Portable URL redirect (?u=...)
if (isset($_GET['u']) && is_string($_GET['u']) && trim($_GET['u']) !== '') {
    $shortSlug = '';
    $portablePayload = trim($_GET['u']);
    require __DIR__ . '/includes/short-redirect.php';
}

// 2. Query-param short slug (?s=...)
if (isset($_GET['s']) && is_string($_GET['s']) && trim($_GET['s']) !== '') {
    $shortSlug = trim($_GET['s']);
    $portablePayload = '';
    require __DIR__ . '/includes/short-redirect.php';
}

// 3. Path-based short URL (/r/<slug>)
$requestPath = (string) (parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?: '/');
if (preg_match('#(?:^|/)r/([a-zA-Z0-9-]{1,64})/?$#', $requestPath, $matches)) {
    $shortSlug = $matches[1];
    $portablePayload = '';
    require __DIR__ . '/includes/short-redirect.php';
}

$currentUser = arjen_resolve_authenticated_user($pdo);

// 4. Public Digital Business Card (?card=<slug>)
if (isset($_GET['card']) && is_string($_GET['card']) && trim($_GET['card']) !== '') {
    $cardSlug = trim($_GET['card']);
    require __DIR__ . '/includes/public-card.php';
}

// 5. Authenticated / Login Workspace Shell
$totpStatus = $currentUser ? arjen_get_totp_status_summary($pdo, (string) $currentUser['uid']) : null;
require __DIR__ . '/includes/workspace-shell.php';
