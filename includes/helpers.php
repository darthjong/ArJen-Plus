<?php
declare(strict_types=1);

if (!defined('ARJEN_WEB_ENTRY')) {
    http_response_code(403);
    exit('Forbidden');
}

function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function arjen_safe_http_url(string $raw): string
{
    $trimmed = trim($raw);
    if ($trimmed === '') {
        return '';
    }
    $candidate = preg_match('/^https?:\/\//i', $trimmed) ? $trimmed : 'https://' . $trimmed;
    $scheme = parse_url($candidate, PHP_URL_SCHEME);
    if (!is_string($scheme) || !in_array(strtolower($scheme), ['http', 'https'], true)) {
        return '';
    }
    return $candidate;
}

function arjen_safe_phone_href(string $raw): string
{
    $cleaned = preg_replace('/[^+\d]/', '', $raw) ?? '';
    return $cleaned !== '' ? 'tel:' . $cleaned : '';
}

function arjen_asset_url(string $relativePath): string
{
    $clean = '/' . ltrim($relativePath, '/');
    $diskPath = dirname(__DIR__) . $clean;
    $ver = is_file($diskPath) ? (string) @filemtime($diskPath) : '1';
    return $clean . '?v=' . rawurlencode($ver);
}

function arjen_render_head(string $title, string $description): void
{
    ?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title><?= e($title) ?></title>
    <meta name="description" content="<?= e($description) ?>" />
    <meta property="og:title" content="<?= e($title) ?>" />
    <meta property="og:description" content="<?= e($description) ?>" />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" type="image/jpeg" href="/assets/aistudio/ArjenPlus_2c0ea34b.jpeg" />
    <link rel="shortcut icon" type="image/jpeg" href="/assets/aistudio/ArjenPlus_2c0ea34b.jpeg" />
    <link rel="apple-touch-icon" href="/assets/aistudio/ArjenPlus_2c0ea34b.jpeg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@500;700&family=JetBrains+Mono:wght@400;500;600&family=Manrope:wght@500;700&family=Outfit:wght@500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Public+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="<?= e(arjen_asset_url('/assets/css/app.css')) ?>" />
    <script>
      (function () {
        try {
          var t = localStorage.getItem('arjen_plus_theme_v1');
          if (t === 'dark') document.documentElement.classList.add('dark');
        } catch (e) {}
      })();
    </script>
  </head>
    <?php
}
