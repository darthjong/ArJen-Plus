<?php
declare(strict_types=1);

if (!defined('ARJEN_WEB_ENTRY')) {
    http_response_code(403);
    exit('Forbidden');
}

/** @var PDO $pdo */
/** @var string $shortSlug */
/** @var string $portablePayload */

$status = 'checking'; // ready | paused | invalid | not-found
$targetUrl = '';
$linkTitle = 'Short Link';
$errorMessage = '';

if ($portablePayload !== '') {
    $decoded = arjen_b64url_decode($portablePayload);
    if ($decoded !== false) {
        $safe = arjen_safe_http_url($decoded);
        if ($safe !== '') {
            $status = 'ready';
            $targetUrl = $safe;
            $linkTitle = 'Portable Redirect';
        } else {
            $status = 'invalid';
            $errorMessage = 'This short link is malformed or uses an unsupported protocol.';
        }
    } else {
        $status = 'invalid';
        $errorMessage = 'This short link is malformed or incomplete.';
    }
} else {
    $cleanSlug = strtolower(trim($shortSlug));
    if (!preg_match('/^[a-z0-9-]{3,64}$/', $cleanSlug)) {
        http_response_code(404);
        $status = 'not-found';
        $errorMessage = 'We could not find a short link for "/r/' . $cleanSlug . '".';
    } else {
        $stmt = $pdo->prepare('SELECT owner_id, original_url, title, is_active FROM public_short_urls WHERE id = ?');
        $stmt->execute([$cleanSlug]);
        $row = $stmt->fetch();

        if (!$row) {
            http_response_code(404);
            $status = 'not-found';
            $errorMessage = 'We could not find a short link for "/r/' . $cleanSlug . '".';
        } else {
            $safeUrl = arjen_safe_http_url((string) $row['original_url']);
            $linkTitle = (string) ($row['title'] ?: 'Short Link');
            $isActive = ((int) $row['is_active']) !== 0;

            if ($safeUrl === '') {
                $status = 'invalid';
                $errorMessage = 'The destination for this link is invalid or uses an unsafe protocol.';
            } elseif (!$isActive) {
                $status = 'paused';
                $errorMessage = 'This short link is temporarily paused by its owner.';
            } else {
                $pdo->prepare(
                    "UPDATE short_links SET clicks = clicks + 1, updated_at = ?
                     WHERE owner_id = ? AND slug = ? AND provider = 'native'"
                )->execute([arjen_iso_now(), $row['owner_id'], $cleanSlug]);
                $status = 'ready';
                $targetUrl = $safeUrl;
            }
        }
    }
}

$pageTitle = $status === 'ready'
    ? 'Redirecting · ArJen Plus'
    : 'Short Link · ArJen Plus';

arjen_render_head($pageTitle, 'ArJen Plus smart redirect gateway.');
?>
  <body class="min-h-screen bg-[#f4f6f9] dark:bg-[#0d1117] text-slate-900 dark:text-slate-100 antialiased flex items-center justify-center p-4">
    <div class="max-w-md w-full bg-white dark:bg-[#161b22] rounded-lg border border-[#dee2e6] dark:border-slate-800 p-6 shadow-md space-y-4 text-center">
      <div class="w-12 h-12 rounded-xl bg-white dark:bg-slate-900 border border-[#dee2e6] dark:border-slate-700 overflow-hidden shadow-xs flex items-center justify-center mx-auto">
        <img src="/assets/aistudio/ArjenPlus_2c0ea34b.jpeg" alt="ArJen Plus" class="w-full h-full object-contain" />
      </div>

      <?php if ($status === 'ready'): ?>
        <div class="space-y-1">
          <h1 class="text-base font-display font-bold text-slate-900 dark:text-white">
            Redirecting to destination...
          </h1>
          <p class="text-xs text-slate-500 dark:text-slate-400">
            <?= e($linkTitle) ?>
          </p>
        </div>

        <div class="p-3 rounded-md bg-slate-50 dark:bg-slate-900 border border-[#dee2e6] dark:border-slate-800 text-left">
          <div class="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Destination
          </div>
          <div class="text-xs font-mono text-slate-700 dark:text-slate-200 break-all">
            <?= e($targetUrl) ?>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
          <a
            href="<?= e($targetUrl) ?>"
            class="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] text-white transition-colors"
          >
            <span>Continue Now</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
          </a>
          <a
            href="/"
            class="px-3.5 py-2 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            ArJen Plus Workspace
          </a>
        </div>

        <script>
          (function () {
            var target = <?= json_encode($targetUrl, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
            window.setTimeout(function () {
              window.location.replace(target);
            }, 350);
          })();
        </script>
      <?php else: ?>
        <div class="space-y-1.5">
          <div class="w-10 h-10 rounded-full mx-auto flex items-center justify-center <?= $status === 'paused' ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600' : 'bg-rose-50 dark:bg-rose-950/50 text-rose-600' ?>">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
          </div>
          <h1 class="text-base font-display font-bold text-slate-900 dark:text-white">
            <?= $status === 'paused' ? 'Short Link Paused' : ($status === 'not-found' ? 'Short Link Not Found' : 'Invalid Short Link') ?>
          </h1>
          <p class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            <?= e($errorMessage) ?>
          </p>
        </div>

        <a
          href="/"
          class="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] text-white transition-colors"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
          <span>Open ArJen Plus</span>
        </a>
      <?php endif; ?>
    </div>
  </body>
</html>
<?php
exit;
