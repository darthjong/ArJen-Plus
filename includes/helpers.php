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

function arjen_card_themes(): array
{
    return [
        'classic-blue' => [
            'id' => 'classic-blue',
            'name' => 'ArJen Blue',
            'accentColor' => '#0054A6',
            'headerGradient' => 'linear-gradient(135deg, #0054A6 0%, #0D6EFD 100%)',
        ],
        'deep-navy' => [
            'id' => 'deep-navy',
            'name' => 'Executive Navy',
            'accentColor' => '#002B5C',
            'headerGradient' => 'linear-gradient(135deg, #001B3A 0%, #003876 100%)',
        ],
        'emerald-corporate' => [
            'id' => 'emerald-corporate',
            'name' => 'Emerald Teal',
            'accentColor' => '#0F766E',
            'headerGradient' => 'linear-gradient(135deg, #0F5E59 0%, #0F766E 100%)',
        ],
        'slate-minimal' => [
            'id' => 'slate-minimal',
            'name' => 'Obsidian Slate',
            'accentColor' => '#1E293B',
            'headerGradient' => 'linear-gradient(135deg, #0F172A 0%, #334155 100%)',
        ],
    ];
}

function arjen_banner_animations(): array
{
    return [
        ['id' => 'slice-kenburns', 'name' => 'Slice Cascade', 'description' => 'Vertical slice reveal with Ken Burns drift'],
        ['id' => 'zoom-pan', 'name' => 'Cinematic Pan', 'description' => 'Smooth slow zoom and diagonal glide'],
        ['id' => 'wave-ripple', 'name' => 'Silk Wave', 'description' => 'Fluid ribbon wave shimmer and light gleam'],
        ['id' => 'curtain-split', 'name' => 'Curtain Split', 'description' => 'Center-outward split unveil with soft float'],
        ['id' => 'parallax-glow', 'name' => 'Parallax Glow', 'description' => 'Interactive tilt with moving radial highlight'],
    ];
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
    <link rel="stylesheet" href="/assets/css/app.css" />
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
