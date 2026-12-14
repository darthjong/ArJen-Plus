<?php
declare(strict_types=1);

if (!defined('ARJEN_WEB_ENTRY')) {
    http_response_code(403);
    exit('Forbidden');
}

/** @var array|null $currentUser */
/** @var array|null $totpStatus */

$bootState = [
    'user' => $currentUser ? [
        'uid' => (string) $currentUser['uid'],
        'email' => (string) $currentUser['email'],
        'displayName' => (string) $currentUser['displayName'],
        'photoURL' => (string) $currentUser['photoURL'],
        'emailVerified' => !empty($currentUser['emailVerified']),
        'hasPassword' => !empty($currentUser['hasPassword']),
    ] : null,
    'totpStatus' => $totpStatus ?? [
        'enabled' => false,
        'backupCodesRemaining' => 0,
        'serverEncrypted' => false,
    ],
    'twoFactorVerified' => $currentUser ? !empty($currentUser['twoFactorVerified']) : false,
];

arjen_render_head(
    'ArJen Plus',
    'Digital business cards, QR code generator, custom URL shortener, and email signature builder — built for everyone.'
);
?>
  <body class="bg-[#f4f6f9] dark:bg-[#0d1117] text-slate-900 dark:text-slate-100 antialiased">
    <div id="app-root" class="min-h-screen flex items-center justify-center">
      <div class="flex flex-col items-center gap-3 p-6">
        <div class="w-12 h-12 rounded-xl bg-white dark:bg-slate-900 border border-[#dee2e6] dark:border-slate-700 overflow-hidden shadow-xs flex items-center justify-center">
          <img src="/assets/aistudio/ArjenPlus_2c0ea34b.jpeg" alt="ArJen Plus" class="w-full h-full object-contain" />
        </div>
        <div class="text-xs font-medium text-slate-600 dark:text-slate-300">
          Loading ArJen Plus...
        </div>
      </div>
    </div>

    <script>
      window.__ARJEN_BOOT__ = <?= json_encode($bootState, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES) ?>;
    </script>
    <script src="<?= e(arjen_asset_url('/assets/js/vendor/qrcode.min.js')) ?>"></script>
    <script src="<?= e(arjen_asset_url('/assets/js/app-utils.js')) ?>"></script>
    <script src="<?= e(arjen_asset_url('/assets/js/banner-effects.js')) ?>"></script>
    <script src="<?= e(arjen_asset_url('/assets/js/card-modal.js')) ?>"></script>
    <script src="<?= e(arjen_asset_url('/assets/js/workspace-tools.js')) ?>"></script>
    <script src="<?= e(arjen_asset_url('/assets/js/app.js')) ?>"></script>
  </body>
</html>
<?php
exit;
