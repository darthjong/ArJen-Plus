<?php
declare(strict_types=1);

if (!defined('ARJEN_WEB_ENTRY')) {
    http_response_code(403);
    exit('Forbidden');
}

/** @var PDO $pdo */
/** @var string $cardSlug */
/** @var array|null $currentUser */

$cleanSlug = strtolower(trim($cardSlug));
$cardData = null;

if (preg_match('/^[a-z0-9-]{3,64}$/', $cleanSlug)) {
    $stmt = $pdo->prepare(
        'SELECT id, owner_id, is_published, full_name, job_title, department, company,
                office_location, email, mobile_phone, work_phone, website, bio,
                linkedin_url, facebook_url, viber_number, whatsapp_number, avatar_url,
                banner_url, banner_position, banner_animation, card_theme, accent_color
         FROM public_cards WHERE id = ?'
    );
    $stmt->execute([$cleanSlug]);
    $row = $stmt->fetch();

    if ($row) {
        $isPublished = !empty($row['is_published']);
        $isOwner = is_array($currentUser) && $currentUser['uid'] === (string) $row['owner_id'];
        if ($isPublished || $isOwner) {
            $validThemes = arjen_valid_card_themes();
            $validAnims = arjen_valid_banner_animations();
            $bannerVal = trim((string) ($row['banner_url'] ?? ''));
            $posRaw = trim((string) ($row['banner_position'] ?? ''));
            $bannerPos = preg_match('/^(100|[1-9]?[0-9])%\s+(100|[1-9]?[0-9])%$/', $posRaw) ? $posRaw : '50% 50%';
            $animRaw = (string) ($row['banner_animation'] ?? '');
            $bannerAnim = in_array($animRaw, $validAnims, true) ? $animRaw : 'slice-kenburns';

            $cardData = [
                'fullName' => (string) ($row['full_name'] ?? ''),
                'jobTitle' => (string) ($row['job_title'] ?? ''),
                'department' => (string) ($row['department'] ?? ''),
                'company' => (string) ($row['company'] ?? ''),
                'officeLocation' => (string) ($row['office_location'] ?? ''),
                'email' => (string) ($row['email'] ?? ''),
                'mobilePhone' => (string) ($row['mobile_phone'] ?? ''),
                'workPhone' => (string) ($row['work_phone'] ?? ''),
                'website' => (string) ($row['website'] ?? ''),
                'bio' => (string) ($row['bio'] ?? ''),
                'linkedinUrl' => (string) ($row['linkedin_url'] ?? ''),
                'facebookUrl' => (string) ($row['facebook_url'] ?? ''),
                'viberNumber' => (string) ($row['viber_number'] ?? ''),
                'whatsappNumber' => (string) ($row['whatsapp_number'] ?? ''),
                'avatarUrl' => (string) ($row['avatar_url'] ?? ''),
                'bannerUrl' => $bannerVal !== '' ? $bannerVal : '/assets/default-card-banner.jpg',
                'bannerPosition' => $bannerPos,
                'bannerAnimation' => $bannerAnim,
                'cardSlug' => (string) $row['id'],
                'cardTheme' => in_array((string) ($row['card_theme'] ?? ''), $validThemes, true)
                    ? (string) $row['card_theme']
                    : 'classic-blue',
                'accentColor' => (string) ($row['accent_color'] ?? '#0054A6'),
            ];
        }
    }
}

if ($cardData === null) {
    http_response_code(404);
}

$title = $cardData !== null && trim($cardData['fullName']) !== ''
    ? $cardData['fullName'] . ' · Digital Business Card'
    : 'Digital Business Card · ArJen Plus';
$desc = $cardData !== null && trim($cardData['jobTitle']) !== ''
    ? trim($cardData['jobTitle'] . ($cardData['company'] !== '' ? ' · ' . $cardData['company'] : ''))
    : 'Interactive Digital Business Card powered by ArJen Plus.';

arjen_render_head($title, $desc);
?>
  <body class="bg-[#04152d] text-slate-900 antialiased">
    <?php if ($cardData === null): ?>
      <div class="relative h-dvh w-full overflow-hidden flex items-center justify-center bg-[#04152d] p-6">
        <canvas id="public-bg-canvas" aria-hidden="true" class="absolute inset-0 z-0 w-full h-full pointer-events-none select-none"></canvas>
        <div class="relative z-10 max-w-md w-full bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-xl p-8 text-center space-y-4 shadow-xl">
          <div class="w-12 h-12 rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs flex items-center justify-center mx-auto">
            <img src="/assets/aistudio/ArjenPlus_2c0ea34b.jpeg" alt="ArJen Plus" class="w-full h-full object-contain" />
          </div>
          <div>
            <h1 class="text-lg font-display font-bold text-slate-900 dark:text-white">
              Digital Business Card Not Found
            </h1>
            <p class="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
              This digital card may be unpublished or the link may have changed.
            </p>
          </div>
          <a
            href="/"
            class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] text-white transition-colors"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
            <span>Open ArJen Plus</span>
          </a>
        </div>
      </div>
      <script src="<?= e(arjen_asset_url('/assets/js/app-utils.js')) ?>"></script>
      <script src="<?= e(arjen_asset_url('/assets/js/banner-effects.js')) ?>"></script>
      <script>
        (function () {
          var bgCanvas = document.getElementById('public-bg-canvas');
          if (bgCanvas && window.ArJenEffects) {
            window.ArJenEffects.mountCardBackground(bgCanvas, { cardTheme: 'classic-blue', accentColor: '#0054A6' });
          }
        })();
      </script>
    <?php else: ?>
      <div class="relative min-h-dvh w-full overflow-hidden bg-[#04152d] px-3 py-3 sm:px-6 sm:py-5 flex flex-col items-center justify-between gap-3">
        <canvas id="public-bg-canvas" aria-hidden="true" class="absolute inset-0 z-0 w-full h-full pointer-events-none select-none"></canvas>
        <div id="public-card-mount" class="relative z-10 w-full max-w-[400px] sm:max-w-[460px] flex-1 flex items-center justify-center"></div>
        <footer class="relative z-10 shrink-0 text-center text-[11px] text-white/75 py-0.5 whitespace-nowrap">
          Digital Business Card · <span class="font-semibold text-white">ArJen Plus</span>
        </footer>
      </div>

      <script src="<?= e(arjen_asset_url('/assets/js/vendor/qrcode.min.js')) ?>"></script>
      <script src="<?= e(arjen_asset_url('/assets/js/app-utils.js')) ?>"></script>
      <script src="<?= e(arjen_asset_url('/assets/js/banner-effects.js')) ?>"></script>
      <script src="<?= e(arjen_asset_url('/assets/js/card-modal.js')) ?>"></script>
      <script>
        (function () {
          var card = <?= json_encode($cardData, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES) ?>;
          var bgCanvas = document.getElementById('public-bg-canvas');
          if (bgCanvas && window.ArJenEffects) {
            window.ArJenEffects.mountCardBackground(bgCanvas, {
              cardTheme: card.cardTheme,
              accentColor: card.accentColor,
            });
          }
          var mount = document.getElementById('public-card-mount');
          if (mount && window.ArJenCardUI) {
            mount.innerHTML = window.ArJenCardUI.renderCardPreviewHtml(card, {
              fitViewport: true,
              showShare: true,
            });
            window.ArJenCardUI.mountCardPreviewEffects(mount, card);
            var shareBtn = mount.querySelector('[data-action="open-card-share"]');
            if (shareBtn) {
              shareBtn.addEventListener('click', function () {
                window.ArJenCardUI.openShareCardModal(card, 'link');
              });
            }
          }
        })();
      </script>
    <?php endif; ?>
  </body>
</html>
<?php
exit;
