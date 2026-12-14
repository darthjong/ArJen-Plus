(function (global) {
  'use strict';

  var U = global.ArJenUtils;

  function renderDigitalCardView(container, app) {
    var profile = app.workspace.employeeProfile;
    var cardUi = global.ArJenCardUI;
    var effects = global.ArJenEffects;
    var cleanups = [];

    var state = {
      qrMode: 'link',
      slugDraft: profile.cardSlug || '',
      bannerUrlDraft: profile.bannerUrl || U.DEFAULT_CARD_BANNER_URL,
      positionDraft: U.normalizeBannerPosition(profile.bannerPosition),
      animationDraft: U.normalizeBannerAnimation(profile.bannerAnimation),
      themeDraft: profile.cardTheme || 'classic-blue',
      accentDraft: profile.accentColor || '#0054A6',
      themeCategory: 'All',
      animCategory: 'All',
      autoPairAnim: true,
      savingBannerTheme: false,
      bannerThemeSaved: false,
      updatingMeta: false,
      slugSaved: false,
      copiedLink: false,
      metaError: '',
    };

    var THEME_CATEGORIES = ['All', 'Corporate', 'Seasons', 'Celebrations', 'Events', 'Trendy'];

    function getAnimSpec(id) {
      for (var i = 0; i < U.BANNER_ANIMATION_OPTIONS.length; i++) {
        if (U.BANNER_ANIMATION_OPTIONS[i].id === id) return U.BANNER_ANIMATION_OPTIONS[i];
      }
      return U.BANNER_ANIMATION_OPTIONS[0];
    }

    function getDraftProfile() {
      return Object.assign({}, profile, {
        bannerUrl: state.bannerUrlDraft,
        bannerPosition: state.positionDraft,
        bannerAnimation: state.animationDraft,
        cardTheme: state.themeDraft,
        accentColor: state.accentDraft,
      });
    }

    function hasBannerThemeChanges() {
      var savedBanner = profile.bannerUrl || U.DEFAULT_CARD_BANNER_URL;
      var savedPos = U.normalizeBannerPosition(profile.bannerPosition);
      var savedAnim = U.normalizeBannerAnimation(profile.bannerAnimation);
      var savedAccent = profile.accentColor || U.getCardThemeSpec(profile.cardTheme).accentColor;
      return (
        state.bannerUrlDraft !== savedBanner ||
        state.positionDraft !== savedPos ||
        state.animationDraft !== savedAnim ||
        state.themeDraft !== profile.cardTheme ||
        state.accentDraft !== savedAccent
      );
    }

    function unmountPreviews() {
      cleanups.forEach(function (fn) { try { fn(); } catch (e) {} });
      cleanups = [];
    }

    function updatePreviewOnly() {
      unmountPreviews();
      var draft = getDraftProfile();
      var bgCanvas = container.querySelector('#dc-bg-canvas');
      if (bgCanvas && effects) {
        cleanups.push(effects.mountCardBackground(bgCanvas, {
          cardTheme: draft.cardTheme,
          accentColor: draft.accentColor,
        }));
      }
      var previewMount = container.querySelector('#dc-preview-mount');
      if (previewMount && cardUi) {
        previewMount.innerHTML = cardUi.renderCardPreviewHtml(draft, { showShare: true });
        cleanups.push(cardUi.mountCardPreviewEffects(previewMount, draft));
        var shareBtn = previewMount.querySelector('[data-action="open-card-share"]');
        if (shareBtn) {
          shareBtn.addEventListener('click', function () {
            cardUi.openShareCardModal(draft, state.qrMode === 'vcard' ? 'phone' : state.qrMode, function (a, d) {
              app.recordExported(a, d);
            });
          });
        }
      }
      var thumbBox = container.querySelector('#dc-thumb-box');
      if (thumbBox) {
        var themeSpec = U.getCardThemeSpec(state.themeDraft);
        thumbBox.style.background = themeSpec.headerGradient;
        var resolved = U.resolveCardBannerImage(state.bannerUrlDraft);
        thumbBox.innerHTML = resolved
          ? '<img src="' + U.escapeHtml(resolved) + '" alt="Card banner preview" style="object-position:' + U.escapeHtml(state.positionDraft) + '" class="absolute inset-0 w-full h-full object-cover" />'
          : '';
      }
      var posLabel = container.querySelector('#dc-pos-label');
      if (posLabel) posLabel.textContent = state.positionDraft;
      var parsedPos = U.parseBannerPosition(state.positionDraft);
      var xBadge = container.querySelector('#dc-pos-x-val');
      var yBadge = container.querySelector('#dc-pos-y-val');
      if (xBadge) xBadge.textContent = parsedPos.x + '%';
      if (yBadge) yBadge.textContent = parsedPos.y + '%';
    }

    function renderQrSection() {
      var shareUrl = U.getPublicCardUrl(profile.cardSlug);
      var viberUri = U.buildViberAddUri(U.resolveCardViberNumber(profile));
      var payload = state.qrMode === 'vcard' ? U.buildEmployeeVCard(profile) : (state.qrMode === 'viber' ? viberUri : shareUrl);
      var fg = state.accentDraft || U.getCardThemeSpec(state.themeDraft).accentColor;
      var qrCanvas = container.querySelector('#dc-scan-qr-canvas');
      if (qrCanvas && payload) {
        U.drawBrandedCardQrToCanvas(qrCanvas, payload, fg, 240);
      }
    }

    function renderAll() {
      unmountPreviews();
      profile = app.workspace.employeeProfile;
      var shareUrl = U.getPublicCardUrl(profile.cardSlug);
      var viberUri = U.buildViberAddUri(U.resolveCardViberNumber(profile));
      var qrPayload = state.qrMode === 'vcard' ? U.buildEmployeeVCard(profile) : (state.qrMode === 'viber' ? viberUri : shareUrl);
      var themeSpec = U.getCardThemeSpec(state.themeDraft);
      var resolvedBanner = U.resolveCardBannerImage(state.bannerUrlDraft);
      var parsedPos = U.parseBannerPosition(state.positionDraft);
      var hasChanges = hasBannerThemeChanges();
      var needsProfile = !String(profile.fullName || '').trim() || (!String(profile.email || '').trim() && !String(profile.mobilePhone || '').trim());
      var mailtoHref = 'mailto:?subject=' + encodeURIComponent((profile.fullName || 'Digital') + ' Business Card') +
        '&body=' + encodeURIComponent('Connect with ' + (profile.fullName || 'me') + (profile.company ? ' at ' + profile.company : '') + ':\n' + shareUrl);

      var posPresets = [
        { label: 'Top', value: '50% 0%' },
        { label: 'Center', value: '50% 50%' },
        { label: 'Bottom', value: '50% 100%' },
        { label: 'Left', value: '0% 50%' },
        { label: 'Right', value: '100% 50%' },
      ];

      container.innerHTML =
        '<div class="space-y-6">' +
          '<div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">' +
            '<div>' +
              '<h1 class="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">Digital Business Card</h1>' +
              '<p class="text-sm text-slate-600 dark:text-slate-400 mt-1">Share your interactive digital contact card via QR scan, custom link, or instant vCard download.</p>' +
            '</div>' +
            '<button type="button" id="dc-edit-profile" class="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-[#161b22] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer">' +
              U.iconSvg('user', 'w-3.5 h-3.5') + '<span>Edit Profile Details</span>' +
            '</button>' +
          '</div>' +

          (needsProfile
            ? '<div class="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300">' +
                '<span>Complete your Profile (Full Name, Role, and Phone/Email) and click <strong>Save Profile</strong> to update your live business card.</span>' +
                '<button type="button" data-goto-profile class="px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-semibold whitespace-nowrap self-start sm:self-auto cursor-pointer">Complete Profile</button>' +
              '</div>'
            : '') +

          (state.metaError
            ? '<div class="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">' + U.escapeHtml(state.metaError) + '</div>'
            : '') +

          '<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">' +
            '<div class="lg:col-span-5 relative overflow-hidden flex flex-col items-center bg-[#04152d] border border-[#dee2e6] dark:border-slate-800 rounded-lg p-5 sm:p-6">' +
              '<canvas id="dc-bg-canvas" aria-hidden="true" class="absolute inset-0 z-0 w-full h-full pointer-events-none select-none"></canvas>' +
              '<div id="dc-preview-mount" class="relative z-10 w-full"></div>' +
            '</div>' +

            '<div class="lg:col-span-7 space-y-6">' +
              '<div class="bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg overflow-hidden">' +
                '<div class="px-5 py-3.5 border-b border-[#dee2e6] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">' +
                  '<h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Card Banner &amp; Theme</h2>' +
                  '<div class="flex items-center gap-2.5">' +
                    (state.bannerThemeSaved ? '<span class="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">' + U.iconSvg('check', 'w-3.5 h-3.5') + '<span>Saved across browsers</span></span>' : '') +
                    (!state.bannerThemeSaved && hasChanges ? '<span class="text-xs font-medium text-amber-600 dark:text-amber-400">Unsaved changes</span>' : '') +
                    '<button type="button" data-save-banner ' + ((state.savingBannerTheme || !hasChanges) ? 'disabled' : '') + ' class="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors whitespace-nowrap cursor-pointer">' +
                      U.iconSvg(state.bannerThemeSaved ? 'check' : 'save', 'w-3.5 h-3.5') + '<span>' + (state.savingBannerTheme ? 'Saving...' : (state.bannerThemeSaved ? 'Saved' : 'Save Settings')) + '</span>' +
                    '</button>' +
                  '</div>' +
                '</div>' +

                '<div class="p-5 space-y-5">' +
                  '<div class="space-y-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">' +
                    '<div class="text-xs font-medium text-slate-700 dark:text-slate-300">Header Photo Banner</div>' +
                    '<div class="flex flex-col sm:flex-row sm:items-center gap-3.5">' +
                      '<div id="dc-thumb-box" class="w-28 h-24 rounded-lg overflow-hidden border border-[#dee2e6] dark:border-slate-700 relative shrink-0" style="background:' + U.escapeHtml(themeSpec.headerGradient) + '">' +
                        (resolvedBanner ? '<img src="' + U.escapeHtml(resolvedBanner) + '" alt="Card banner preview" style="object-position:' + U.escapeHtml(state.positionDraft) + '" class="absolute inset-0 w-full h-full object-cover" />' : '') +
                      '</div>' +
                      '<div class="flex flex-wrap items-center gap-2">' +
                        '<input type="file" id="dc-banner-file" accept="image/png,image/jpeg,image/webp" class="hidden" />' +
                        '<button type="button" id="dc-upload-banner" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer">' + U.iconSvg('upload', 'w-3.5 h-3.5') + '<span>Upload Photo Banner</span></button>' +
                        (state.bannerUrlDraft !== U.DEFAULT_CARD_BANNER_URL
                          ? '<button type="button" id="dc-default-banner" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer">' + U.iconSvg('image', 'w-3.5 h-3.5') + '<span>Default Sky Photo</span></button>'
                          : '') +
                        (state.bannerUrlDraft !== 'none'
                          ? '<button type="button" id="dc-none-banner" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer">' + U.iconSvg('palette', 'w-3.5 h-3.5') + '<span>Solid Theme Only</span></button>'
                          : '') +
                      '</div>' +
                    '</div>' +

                    (state.bannerUrlDraft !== 'none'
                      ? '<div class="pt-3 space-y-3">' +
                          '<div class="flex flex-wrap items-center justify-between gap-2">' +
                            '<span class="text-xs font-medium text-slate-700 dark:text-slate-300">Banner Image Position</span>' +
                            '<span id="dc-pos-label" class="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">' + U.escapeHtml(state.positionDraft) + '</span>' +
                          '</div>' +
                          '<div class="flex flex-wrap items-center gap-1.5">' +
                            posPresets.map(function (p) {
                              var active = state.positionDraft === p.value;
                              return '<button type="button" data-pos-preset="' + p.value + '" class="px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ' +
                                (active ? 'border-[#0054A6] bg-[#0054A6] text-white dark:border-blue-500 dark:bg-blue-600' : 'border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200') + '">' + p.label + '</button>';
                            }).join('') +
                          '</div>' +
                          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">' +
                            '<div>' +
                              '<div class="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1"><span>Horizontal (Left → Right)</span><span id="dc-pos-x-val" class="font-mono tabular-nums">' + parsedPos.x + '%</span></div>' +
                              '<input type="range" id="dc-pos-x" min="0" max="100" value="' + parsedPos.x + '" class="w-full accent-[#0054A6]" />' +
                            '</div>' +
                            '<div>' +
                              '<div class="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1"><span>Vertical (Top → Bottom)</span><span id="dc-pos-y-val" class="font-mono tabular-nums">' + parsedPos.y + '%</span></div>' +
                              '<input type="range" id="dc-pos-y" min="0" max="100" value="' + parsedPos.y + '" class="w-full accent-[#0054A6]" />' +
                            '</div>' +
                          '</div>' +
                        '</div>'
                      : '') +
                  '</div>' +

                  '<div class="space-y-3 pb-4 border-b border-slate-100 dark:border-slate-800">' +
                    '<div class="flex flex-wrap items-center justify-between gap-2">' +
                      '<span class="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">' + U.iconSvg('sparkles', 'w-3.5 h-3.5 text-[#0054A6] dark:text-blue-400') + '<span>Banner Animation Effect (' + U.BANNER_ANIMATION_OPTIONS.length + ' JS Effects)</span></span>' +
                      '<div class="flex flex-wrap items-center gap-2">' +
                        (themeSpec.suggestedAnim && themeSpec.suggestedAnim !== state.animationDraft
                          ? '<button type="button" data-apply-suggested="' + U.escapeHtml(themeSpec.suggestedAnim) + '" class="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-[#0054A6] dark:border-blue-400 text-[#0054A6] dark:text-blue-400 hover:bg-[#0054A6]/5 transition-colors whitespace-nowrap cursor-pointer">Pair: ' + U.escapeHtml(getAnimSpec(themeSpec.suggestedAnim).name) + '</button>'
                          : '<span class="text-[11px] text-slate-500 dark:text-slate-400">Live preview on card</span>') +
                      '</div>' +
                    '</div>' +
                    '<div class="flex flex-wrap items-center gap-1.5">' +
                      THEME_CATEGORIES.map(function (cat) {
                        var active = state.animCategory === cat;
                        return '<button type="button" data-anim-cat="' + cat + '" class="px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ' +
                          (active ? 'border-[#0054A6] bg-[#0054A6] text-white dark:border-blue-500 dark:bg-blue-600' : 'border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200') + '">' + U.escapeHtml(cat) + '</button>';
                      }).join('') +
                    '</div>' +
                    '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">' +
                      U.BANNER_ANIMATION_OPTIONS.filter(function (ef) {
                        return state.animCategory === 'All' || ef.category === state.animCategory;
                      }).map(function (ef) {
                        var active = state.animationDraft === ef.id;
                        return '<button type="button" data-anim-id="' + ef.id + '" class="p-2.5 rounded-lg border text-left transition-colors cursor-pointer ' +
                          (active ? 'border-[#0054A6] bg-[#0054A6]/5 dark:border-blue-400 dark:bg-blue-500/10' : 'border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800') + '">' +
                          '<div class="flex items-center justify-between gap-1.5">' +
                            '<span class="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">' + U.escapeHtml(ef.name) + '</span>' +
                            (active ? U.iconSvg('check', 'w-3.5 h-3.5 text-[#0054A6] dark:text-blue-400 shrink-0') : '<span class="text-[10px] font-medium text-slate-400 dark:text-slate-500 shrink-0">' + U.escapeHtml(ef.category) + '</span>') +
                          '</div>' +
                          '<div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">' + U.escapeHtml(ef.description) + '</div>' +
                        '</button>';
                      }).join('') +
                    '</div>' +
                  '</div>' +

                  '<div class="space-y-3">' +
                    '<div class="flex flex-wrap items-center justify-between gap-2">' +
                      '<span class="text-xs font-medium text-slate-700 dark:text-slate-300">Accent &amp; Fallback Color Theme (' + U.CARD_THEMES.length + ' Selections)</span>' +
                      '<label class="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer select-none">' +
                        '<input type="checkbox" id="dc-autopair-anim" ' + (state.autoPairAnim ? 'checked' : '') + ' class="accent-[#0054A6] rounded" />' +
                        '<span>Auto-pair JS effect</span>' +
                      '</label>' +
                    '</div>' +
                    '<div class="flex flex-wrap items-center gap-1.5">' +
                      THEME_CATEGORIES.map(function (cat) {
                        var active = state.themeCategory === cat;
                        var count = cat === 'All'
                          ? U.CARD_THEMES.length
                          : U.CARD_THEMES.filter(function (th) { return th.category === cat; }).length;
                        return '<button type="button" data-theme-cat="' + cat + '" class="px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ' +
                          (active ? 'border-[#0054A6] bg-[#0054A6] text-white dark:border-blue-500 dark:bg-blue-600' : 'border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200') + '">' + U.escapeHtml(cat) + ' (' + count + ')</button>';
                      }).join('') +
                    '</div>' +
                    '<div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">' +
                      U.CARD_THEMES.filter(function (th) {
                        return state.themeCategory === 'All' || th.category === state.themeCategory;
                      }).map(function (th) {
                        var active = state.themeDraft === th.id;
                        var paired = getAnimSpec(th.suggestedAnim);
                        return '<button type="button" data-theme-id="' + th.id + '" class="p-2.5 rounded-lg border text-left transition-colors cursor-pointer ' +
                          (active ? 'border-[#0054A6] bg-[#0054A6]/5 dark:border-blue-400 dark:bg-blue-500/10' : 'border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800') + '">' +
                          '<div class="h-5 w-full rounded mb-2" style="background:' + th.headerGradient + '"></div>' +
                          '<div class="flex items-center justify-between gap-1">' +
                            '<div class="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">' + U.escapeHtml(th.name) + '</div>' +
                            (active ? U.iconSvg('check', 'w-3.5 h-3.5 text-[#0054A6] dark:text-blue-400 shrink-0') : '') +
                          '</div>' +
                          '<div class="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">' + U.escapeHtml(th.category) + ' &bull; ' + U.escapeHtml(paired.name) + '</div>' +
                        '</button>';
                      }).join('') +
                    '</div>' +
                  '</div>' +

                  '<div class="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">' +
                    '<p class="text-[11px] text-slate-500 dark:text-slate-400">' +
                      (hasChanges ? 'Preview updates live. Click Save Settings to sync across browsers and your public card.' : 'Your banner photo, position, animation, and color theme are saved to your account.') +
                    '</p>' +
                    '<button type="button" data-save-banner ' + ((state.savingBannerTheme || !hasChanges) ? 'disabled' : '') + ' class="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer">' +
                      U.iconSvg(state.bannerThemeSaved ? 'check' : 'save', 'w-3.5 h-3.5') + '<span>' + (state.savingBannerTheme ? 'Saving...' : (state.bannerThemeSaved ? 'Banner & Theme Saved' : 'Save Banner & Theme')) + '</span>' +
                    '</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +

              '<div class="bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg overflow-hidden">' +
                '<div class="px-5 py-3.5 border-b border-[#dee2e6] dark:border-slate-800 flex items-center justify-between gap-3">' +
                  '<h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Share &amp; Distribute</h2>' +
                  '<button type="button" id="dc-toggle-publish" ' + (state.updatingMeta ? 'disabled' : '') + ' class="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ' +
                    (profile.cardPublished ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300') + '">' +
                    U.iconSvg(profile.cardPublished ? 'eye' : 'eye-off', 'w-3.5 h-3.5') +
                    '<span>' + (profile.cardPublished ? 'Published Publicly' : 'Hidden Draft') + '</span>' +
                  '</button>' +
                '</div>' +
                '<div class="p-5 space-y-4">' +
                  '<div>' +
                    '<label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Custom Card Link Slug</label>' +
                    '<div class="flex flex-col sm:flex-row gap-2">' +
                      '<input type="text" id="dc-slug-input" value="' + U.escapeHtml(state.slugDraft) + '" placeholder="alex-rivera" class="flex-1 px-3 py-2 text-xs font-mono rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0054A6]" />' +
                      '<button type="button" id="dc-save-slug" class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] disabled:opacity-50 text-white transition-colors whitespace-nowrap cursor-pointer">' +
                        (state.slugSaved ? U.iconSvg('check', 'w-3.5 h-3.5') + '<span>Slug Updated</span>' : '<span>Update Slug</span>') +
                      '</button>' +
                    '</div>' +
                  '</div>' +
                  '<div>' +
                    '<label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Public Card Link</label>' +
                    '<div class="flex flex-col sm:flex-row gap-2">' +
                      '<input type="text" readonly value="' + U.escapeHtml(shareUrl) + '" class="flex-1 px-3 py-2 text-xs font-mono rounded-md border border-[#dee2e6] dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200" />' +
                      '<button type="button" id="dc-copy-link" class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer">' +
                        U.iconSvg(state.copiedLink ? 'check' : 'copy', 'w-3.5 h-3.5') + '<span>' + (state.copiedLink ? 'Copied' : 'Copy Link') + '</span>' +
                      '</button>' +
                    '</div>' +
                  '</div>' +
                  '<div class="flex flex-wrap gap-2.5 pt-1">' +
                    '<a href="' + U.escapeHtml(shareUrl) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap">' + U.iconSvg('external', 'w-3.5 h-3.5') + '<span>Open Live Card</span></a>' +
                    '<button type="button" id="dc-shorten-link" class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer">' + U.iconSvg('link', 'w-3.5 h-3.5') + '<span>Shorten Card Link</span></button>' +
                    '<a href="' + U.escapeHtml(mailtoHref) + '" class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap">' + U.iconSvg('mail', 'w-3.5 h-3.5') + '<span>Email My Card</span></a>' +
                    '<button type="button" id="dc-download-vcf" class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer">' + U.iconSvg('download', 'w-3.5 h-3.5') + '<span>Download .vcf</span></button>' +
                  '</div>' +
                '</div>' +
              '</div>' +

              '<div class="bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg overflow-hidden">' +
                '<div class="px-5 py-3.5 border-b border-[#dee2e6] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">' +
                  '<h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white flex items-center gap-2">' + U.iconSvg('qr-code', 'w-4 h-4 text-[#0054A6] dark:text-blue-400') + '<span>Scan to Save Contact</span></h2>' +
                  '<div class="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">' +
                    [['link', 'Profile Link'], ['vcard', 'Save to Phone'], ['viber', 'Save to Viber']].map(function (t) {
                      var active = state.qrMode === t[0];
                      return '<button type="button" data-qrmode="' + t[0] + '" class="px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ' +
                        (active ? 'bg-white dark:bg-slate-700 text-[#0054A6] dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-300') + '">' + t[1] + '</button>';
                    }).join('') +
                  '</div>' +
                '</div>' +
                '<div class="p-5 flex flex-col sm:flex-row items-center gap-6">' +
                  (qrPayload
                    ? '<div class="p-3 bg-white rounded-xl border border-[#dee2e6] shadow-xs shrink-0"><canvas id="dc-scan-qr-canvas" class="w-[180px] h-[180px] block"></canvas></div>'
                    : '<div class="w-[206px] h-[206px] p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400 shrink-0">Add a Viber or mobile number in My Profile first.</div>') +
                  '<div class="flex-1 space-y-3 min-w-0">' +
                    '<div class="text-sm font-semibold text-slate-900 dark:text-white">' +
                      (state.qrMode === 'link' ? 'QR for Profile Link' : (state.qrMode === 'vcard' ? 'QR to Save Contact to Phone' : 'QR to Save Contact to Viber')) +
                    '</div>' +
                    '<p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">' +
                      (state.qrMode === 'link'
                        ? 'Scanning opens your mobile business card in any browser with clickable phone, messaging, and one-tap Save Contact.'
                        : (state.qrMode === 'vcard'
                          ? 'Encodes your phone number and contact details directly inside the QR matrix so phones save your contact without internet.'
                          : (viberUri ? 'Scanning launches Viber directly using ' + U.escapeHtml(viberUri) + ' so contacts can save and chat immediately.' : 'Add a Viber or mobile number in My Profile to generate a direct Viber contact QR code.'))) +
                    '</p>' +
                    '<div class="flex flex-wrap gap-2.5 pt-1">' +
                      '<button type="button" id="dc-qr-png" ' + (!qrPayload ? 'disabled' : '') + ' class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] disabled:opacity-45 text-white transition-colors whitespace-nowrap cursor-pointer">' + U.iconSvg('download', 'w-3.5 h-3.5') + '<span>Download QR PNG</span></button>' +
                      '<button type="button" id="dc-qr-svg" ' + (!qrPayload ? 'disabled' : '') + ' class="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white disabled:opacity-45 text-white dark:text-slate-900 transition-colors whitespace-nowrap cursor-pointer">' + U.iconSvg('download', 'w-3.5 h-3.5') + '<span>Download QR SVG</span></button>' +
                    '</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      updatePreviewOnly();
      renderQrSection();

      container.querySelector('#dc-edit-profile').addEventListener('click', function () { app.selectTool('profile'); });
      var gotoBtn = container.querySelector('[data-goto-profile]');
      if (gotoBtn) gotoBtn.addEventListener('click', function () { app.selectTool('profile'); });

      container.querySelectorAll('[data-save-banner]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          if (!hasBannerThemeChanges() || state.savingBannerTheme) return;
          state.metaError = '';
          state.savingBannerTheme = true;
          renderAll();
          try {
            await app.saveProfile(Object.assign({}, profile, {
              bannerUrl: state.bannerUrlDraft,
              bannerPosition: U.normalizeBannerPosition(state.positionDraft),
              bannerAnimation: U.normalizeBannerAnimation(state.animationDraft),
              cardTheme: state.themeDraft,
              accentColor: state.accentDraft,
            }), profile.cardSlug);
            state.bannerThemeSaved = true;
            renderAll();
            setTimeout(function () { state.bannerThemeSaved = false; }, 2200);
          } catch (err) {
            state.metaError = err.message || 'Unable to save banner settings.';
            renderAll();
          } finally {
            state.savingBannerTheme = false;
          }
        });
      });

      var bannerFile = container.querySelector('#dc-banner-file');
      container.querySelector('#dc-upload-banner').addEventListener('click', function () { bannerFile.click(); });
      bannerFile.addEventListener('change', async function () {
        var f = bannerFile.files && bannerFile.files[0];
        if (!f) return;
        state.metaError = '';
        state.bannerThemeSaved = false;
        try {
          state.bannerUrlDraft = await U.compressBannerFile(f);
          renderAll();
        } catch (err) {
          state.metaError = err.message || 'Unable to read banner photo.';
          renderAll();
        } finally {
          bannerFile.value = '';
        }
      });

      var defBtn = container.querySelector('#dc-default-banner');
      if (defBtn) defBtn.addEventListener('click', function () {
        state.bannerThemeSaved = false;
        state.bannerUrlDraft = U.DEFAULT_CARD_BANNER_URL;
        renderAll();
      });
      var noneBtn = container.querySelector('#dc-none-banner');
      if (noneBtn) noneBtn.addEventListener('click', function () {
        state.bannerThemeSaved = false;
        state.bannerUrlDraft = 'none';
        renderAll();
      });

      container.querySelectorAll('[data-pos-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.bannerThemeSaved = false;
          state.positionDraft = U.normalizeBannerPosition(btn.getAttribute('data-pos-preset'));
          renderAll();
        });
      });

      var posX = container.querySelector('#dc-pos-x');
      var posY = container.querySelector('#dc-pos-y');
      if (posX) posX.addEventListener('input', function () {
        var p = U.parseBannerPosition(state.positionDraft);
        state.positionDraft = U.formatBannerPosition(Number(posX.value), p.y);
        state.bannerThemeSaved = false;
        updatePreviewOnly();
        container.querySelectorAll('[data-save-banner]').forEach(function (b) { b.disabled = false; });
      });
      if (posY) posY.addEventListener('input', function () {
        var p = U.parseBannerPosition(state.positionDraft);
        state.positionDraft = U.formatBannerPosition(p.x, Number(posY.value));
        state.bannerThemeSaved = false;
        updatePreviewOnly();
        container.querySelectorAll('[data-save-banner]').forEach(function (b) { b.disabled = false; });
      });

      container.querySelectorAll('[data-anim-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.animCategory = btn.getAttribute('data-anim-cat') || 'All';
          renderAll();
        });
      });

      var applySuggestedBtn = container.querySelector('[data-apply-suggested]');
      if (applySuggestedBtn) {
        applySuggestedBtn.addEventListener('click', function () {
          state.bannerThemeSaved = false;
          state.animationDraft = U.normalizeBannerAnimation(applySuggestedBtn.getAttribute('data-apply-suggested'));
          renderAll();
        });
      }

      container.querySelectorAll('[data-anim-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.bannerThemeSaved = false;
          state.animationDraft = U.normalizeBannerAnimation(btn.getAttribute('data-anim-id'));
          renderAll();
        });
      });

      var autoPairChk = container.querySelector('#dc-autopair-anim');
      if (autoPairChk) {
        autoPairChk.addEventListener('change', function () {
          state.autoPairAnim = !!autoPairChk.checked;
        });
      }

      container.querySelectorAll('[data-theme-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.themeCategory = btn.getAttribute('data-theme-cat') || 'All';
          renderAll();
        });
      });

      container.querySelectorAll('[data-theme-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var spec = U.getCardThemeSpec(btn.getAttribute('data-theme-id'));
          state.bannerThemeSaved = false;
          state.themeDraft = spec.id;
          state.accentDraft = spec.accentColor;
          if (state.autoPairAnim && spec.suggestedAnim) {
            state.animationDraft = U.normalizeBannerAnimation(spec.suggestedAnim);
          }
          renderAll();
        });
      });

      container.querySelector('#dc-toggle-publish').addEventListener('click', async function () {
        state.metaError = '';
        state.updatingMeta = true;
        renderAll();
        try {
          await app.saveProfile(Object.assign({}, profile, { cardPublished: !profile.cardPublished }), profile.cardSlug);
        } catch (err) {
          state.metaError = err.message || 'Unable to update card visibility.';
        } finally {
          state.updatingMeta = false;
          renderAll();
        }
      });

      var slugIn = container.querySelector('#dc-slug-input');
      slugIn.addEventListener('input', function () {
        state.slugDraft = slugIn.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
        slugIn.value = state.slugDraft;
      });
      container.querySelector('#dc-save-slug').addEventListener('click', async function () {
        var clean = U.sanitizeCardSlug(state.slugDraft, '');
        if (clean.length < 3) {
          state.metaError = 'Custom card link slug must be at least 3 characters (letters, numbers, or hyphens).';
          renderAll();
          return;
        }
        if (clean === profile.cardSlug) return;
        state.metaError = '';
        state.updatingMeta = true;
        renderAll();
        try {
          var saved = await app.saveProfile(Object.assign({}, profile, { cardSlug: clean }), profile.cardSlug);
          state.slugDraft = saved.cardSlug;
          state.slugSaved = true;
          setTimeout(function () { state.slugSaved = false; }, 1800);
        } catch (err) {
          state.metaError = err.message || 'Unable to update custom card link slug.';
        } finally {
          state.updatingMeta = false;
          renderAll();
        }
      });

      container.querySelector('#dc-copy-link').addEventListener('click', function () {
        U.copyText(shareUrl).then(function () {
          state.copiedLink = true;
          renderAll();
          setTimeout(function () { state.copiedLink = false; }, 1800);
        });
      });
      container.querySelector('#dc-shorten-link').addEventListener('click', function () {
        app.prefillShortenerUrl = shareUrl;
        app.selectTool('shortener');
      });
      container.querySelector('#dc-download-vcf').addEventListener('click', function () {
        U.downloadEmployeeVCard(profile, profile.cardSlug);
        app.recordExported('Downloaded Card Contact (' + (profile.fullName || profile.cardSlug) + ')', 'vCard (.vcf)');
      });

      container.querySelectorAll('[data-qrmode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.qrMode = btn.getAttribute('data-qrmode');
          renderAll();
        });
      });

      var pngBtn = container.querySelector('#dc-qr-png');
      if (pngBtn) pngBtn.addEventListener('click', async function () {
        var payload = state.qrMode === 'vcard' ? U.buildEmployeeVCard(profile) : (state.qrMode === 'viber' ? viberUri : shareUrl);
        if (!payload) return;
        var off = document.createElement('canvas');
        var fg = state.accentDraft || U.getCardThemeSpec(state.themeDraft).accentColor;
        await U.drawBrandedCardQrToCanvas(off, payload, fg, 1024);
        var a = document.createElement('a');
        a.download = (profile.cardSlug || 'arjen-card') + '-' + state.qrMode + '-qr.png';
        a.href = off.toDataURL('image/png');
        a.click();
        app.recordExported('Exported Digital Card QR (' + (profile.fullName || profile.cardSlug) + ')', state.qrMode + ' · 1024px PNG');
      });

      var svgBtn = container.querySelector('#dc-qr-svg');
      if (svgBtn) svgBtn.addEventListener('click', async function () {
        var payload = state.qrMode === 'vcard' ? U.buildEmployeeVCard(profile) : (state.qrMode === 'viber' ? viberUri : shareUrl);
        if (!payload) return;
        var fg = state.accentDraft || U.getCardThemeSpec(state.themeDraft).accentColor;
        var svgStr = await U.buildBrandedCardQrSvg(payload, fg);
        var blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.download = (profile.cardSlug || 'arjen-card') + '-' + state.qrMode + '-qr.svg';
        a.href = url;
        a.click();
        URL.revokeObjectURL(url);
        app.recordExported('Exported Digital Card QR (' + (profile.fullName || profile.cardSlug) + ')', state.qrMode + ' · Vector SVG');
      });
    }

    renderAll();
    return unmountPreviews;
  }

  function renderQrGeneratorView(container, app) {
    var ep = app.workspace.employeeProfile || {};
    var state = {
      payloadType: 'url',
      label: app.prefillQrUrl ? 'Short Link QR' : 'Website Link QR',
      urlValue: app.prefillQrUrl || 'https://example.com',
      textValue: 'Welcome! Scan to view shared info or event details.',
      wifiSsid: '',
      wifiEncryption: 'WPA',
      wifiPassword: '',
      vcardName: ep.fullName || '',
      vcardOrg: ep.company || '',
      vcardPhone: ep.mobilePhone || ep.workPhone || '',
      vcardEmail: ep.email || '',
      vcardUrl: ep.website || '',
      emailTo: '',
      emailSubject: 'Quick Follow-Up',
      emailBody: '',
      fgColor: '#0054A6',
      bgColor: '#FFFFFF',
      includeLogo: false,
      customLogoDataUrl: '',
      sizePx: 512,
      errorMsg: '',
    };
    app.prefillQrUrl = '';

    var COLOR_PRESETS = [
      { name: 'ArJen Blue', fg: '#0054A6', bg: '#FFFFFF' },
      { name: 'Deep Navy', fg: '#0F172A', bg: '#FFFFFF' },
      { name: 'Classic Black', fg: '#111827', bg: '#FFFFFF' },
      { name: 'Reversed White', fg: '#FFFFFF', bg: '#0054A6' },
    ];

    function getComputedPayload() {
      if (state.payloadType === 'url') {
        var tr = String(state.urlValue || '').trim();
        if (!tr) return 'https://example.com';
        return /^https?:\/\//i.test(tr) ? tr : 'https://' + tr;
      }
      if (state.payloadType === 'text') return String(state.textValue || '').trim() || 'ArJen Plus QR';
      if (state.payloadType === 'wifi') {
        var esc = function (s) { return String(s || '').replace(/([\\;,:])/g, '\\$1'); };
        return 'WIFI:T:' + state.wifiEncryption + ';S:' + esc(state.wifiSsid) + ';P:' + (state.wifiEncryption === 'nopass' ? '' : esc(state.wifiPassword)) + ';;';
      }
      if (state.payloadType === 'vcard') {
        return [
          'BEGIN:VCARD',
          'VERSION:3.0',
          'FN:' + state.vcardName.trim(),
          state.vcardOrg.trim() ? 'ORG:' + state.vcardOrg.trim() : '',
          state.vcardPhone.trim() ? 'TEL;TYPE=CELL:' + state.vcardPhone.trim() : '',
          state.vcardEmail.trim() ? 'EMAIL:' + state.vcardEmail.trim() : '',
          state.vcardUrl.trim() ? 'URL:' + state.vcardUrl.trim() : '',
          'END:VCARD',
        ].filter(Boolean).join('\n');
      }
      var params = new URLSearchParams();
      if (state.emailSubject.trim()) params.set('subject', state.emailSubject.trim());
      if (state.emailBody.trim()) params.set('body', state.emailBody.trim());
      var qs = params.toString();
      return 'mailto:' + state.emailTo.trim() + (qs ? '?' + qs : '');
    }

    function drawCenterBadge(ctx, targetSize, fg, bg, logoUrl) {
      var badgeSize = Math.round(targetSize * 0.22);
      var pad = Math.max(4, Math.round(targetSize * 0.02));
      var cx = targetSize / 2;
      var cy = targetSize / 2;
      var radius = Math.round(badgeSize * 0.22);

      ctx.save();
      ctx.fillStyle = bg;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cx - badgeSize / 2 - pad, cy - badgeSize / 2 - pad, badgeSize + pad * 2, badgeSize + pad * 2, radius + 2);
      else ctx.rect(cx - badgeSize / 2 - pad, cy - badgeSize / 2 - pad, badgeSize + pad * 2, badgeSize + pad * 2);
      ctx.fill();

      if (logoUrl) {
        return new Promise(function (resolve) {
          var img = new Image();
          img.onload = function () {
            ctx.save();
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(cx - badgeSize / 2, cy - badgeSize / 2, badgeSize, badgeSize, radius);
            else ctx.rect(cx - badgeSize / 2, cy - badgeSize / 2, badgeSize, badgeSize);
            ctx.clip();
            ctx.drawImage(img, cx - badgeSize / 2, cy - badgeSize / 2, badgeSize, badgeSize);
            ctx.restore();
            ctx.restore();
            resolve();
          };
          img.onerror = function () { ctx.restore(); resolve(); };
          img.src = logoUrl;
        });
      }

      ctx.fillStyle = fg === '#FFFFFF' ? '#0054A6' : fg;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cx - badgeSize / 2, cy - badgeSize / 2, badgeSize, badgeSize, radius);
      else ctx.rect(cx - badgeSize / 2, cy - badgeSize / 2, badgeSize, badgeSize);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 ' + Math.round(badgeSize * 0.46) + 'px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('A+', cx, cy + Math.round(badgeSize * 0.03));
      ctx.restore();
      return Promise.resolve();
    }

    async function updateQrCanvas() {
      var canvas = container.querySelector('#qr-preview-canvas');
      var payloadBox = container.querySelector('#qr-encoded-preview');
      var errEl = container.querySelector('#qr-error-msg');
      var payload = getComputedPayload();
      if (payloadBox) payloadBox.textContent = payload;
      if (!canvas || !global.QRCode) return;
      try {
        if (errEl) errEl.classList.add('hidden');
        var dim = 280;
        canvas.width = dim;
        canvas.height = dim;
        await global.QRCode.toCanvas(canvas, payload, {
          width: dim,
          margin: 2,
          errorCorrectionLevel: state.includeLogo ? 'H' : 'M',
          color: { dark: state.fgColor, light: state.bgColor },
        });
        if (state.includeLogo) {
          var ctx = canvas.getContext('2d');
          if (ctx) await drawCenterBadge(ctx, dim, state.fgColor, state.bgColor, state.customLogoDataUrl);
        }
      } catch (e) {
        if (errEl) {
          errEl.textContent = 'Input exceeds QR capacity. Please shorten the text.';
          errEl.classList.remove('hidden');
        }
      }
    }

    function renderAll() {
      var tabs = [
        { id: 'url', label: 'Website URL', icon: 'qr-code' },
        { id: 'vcard', label: 'Contact vCard', icon: 'user' },
        { id: 'wifi', label: 'Wi-Fi Access', icon: 'wifi' },
        { id: 'email', label: 'Email', icon: 'mail' },
        { id: 'text', label: 'Plain Text', icon: 'type' },
      ];
      var history = app.workspace.qrHistory || [];

      var fieldsHtml = '';
      if (state.payloadType === 'url') {
        fieldsHtml = '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Destination URL</label>' +
          '<input type="url" id="qr-in-url" value="' + U.escapeHtml(state.urlValue) + '" placeholder="https://example.com/your-link" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>';
      } else if (state.payloadType === 'text') {
        fieldsHtml = '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Plain Text Message</label>' +
          '<textarea rows="3" id="qr-in-text" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white">' + U.escapeHtml(state.textValue) + '</textarea>' +
          '<div class="mt-2 flex flex-wrap gap-1.5">' +
            [['Welcome Note', 'Welcome! Thank you for connecting with us.'], ['Event Pass', 'CHECK-IN PASS · Show this confirmation at the registration desk.'], ['Support Info', 'Need assistance? Reach out to support@example.com.']].map(function (p, i) {
              return '<button type="button" data-text-preset="' + i + '" class="px-2 py-1 text-[11px] font-medium rounded border border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer">' + p[0] + '</button>';
            }).join('') +
          '</div></div>';
      } else if (state.payloadType === 'wifi') {
        fieldsHtml = '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
          '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Network Name (SSID)</label><input type="text" id="qr-in-ssid" value="' + U.escapeHtml(state.wifiSsid) + '" placeholder="Office-Guest-WiFi" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
          '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Security Type</label><select id="qr-in-enc" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"><option value="WPA"' + (state.wifiEncryption === 'WPA' ? ' selected' : '') + '>WPA / WPA2</option><option value="WEP"' + (state.wifiEncryption === 'WEP' ? ' selected' : '') + '>WEP</option><option value="nopass"' + (state.wifiEncryption === 'nopass' ? ' selected' : '') + '>Open (No Password)</option></select></div>' +
          '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Password</label><input type="text" id="qr-in-wpass" ' + (state.wifiEncryption === 'nopass' ? 'disabled' : '') + ' value="' + U.escapeHtml(state.wifiPassword) + '" placeholder="Enter Wi-Fi key" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white disabled:opacity-50" /></div>' +
        '</div>';
      } else if (state.payloadType === 'vcard') {
        fieldsHtml = '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
          '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label><input type="text" id="qr-in-vname" value="' + U.escapeHtml(state.vcardName) + '" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
          '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Company / Organization</label><input type="text" id="qr-in-vorg" value="' + U.escapeHtml(state.vcardOrg) + '" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
          '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label><input type="text" id="qr-in-vphone" value="' + U.escapeHtml(state.vcardPhone) + '" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
          '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label><input type="email" id="qr-in-vemail" value="' + U.escapeHtml(state.vcardEmail) + '" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
          '<div class="sm:col-span-2"><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Website</label><input type="url" id="qr-in-vurl" value="' + U.escapeHtml(state.vcardUrl) + '" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
        '</div>';
      } else {
        fieldsHtml = '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
          '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Recipient Email</label><input type="email" id="qr-in-eto" value="' + U.escapeHtml(state.emailTo) + '" placeholder="hello@example.com" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
          '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject Line</label><input type="text" id="qr-in-esub" value="' + U.escapeHtml(state.emailSubject) + '" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
          '<div class="sm:col-span-2"><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Prefilled Message</label><textarea rows="2" id="qr-in-ebody" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white">' + U.escapeHtml(state.emailBody) + '</textarea></div>' +
        '</div>';
      }

      container.innerHTML =
        '<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">' +
          '<div class="lg:col-span-7 space-y-4">' +
            '<div class="bg-white dark:bg-[#161b22] rounded-md border border-[#dee2e6] dark:border-slate-800 shadow-xs">' +
              '<div class="px-4 py-3 border-b border-[#dee2e6] dark:border-slate-800 flex items-center justify-between gap-2">' +
                '<div>' +
                  '<h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white">QR Payload &amp; Styling</h2>' +
                  '<p class="text-xs text-slate-500 dark:text-slate-400">Configure high-contrast scannable QR codes with optional center logo embedding.</p>' +
                '</div>' +
                '<button type="button" id="qr-save-history" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-[#0054A6] dark:border-blue-500 text-[#0054A6] dark:text-blue-400 hover:bg-[#0054A6]/5 transition-colors cursor-pointer whitespace-nowrap shrink-0">' +
                  U.iconSvg('sparkles', 'w-3.5 h-3.5') + 'Save to History</button>' +
              '</div>' +
              '<div class="p-4 space-y-4">' +
                '<div class="grid grid-cols-2 sm:grid-cols-5 gap-1.5">' +
                  tabs.map(function (t) {
                    var active = state.payloadType === t.id;
                    return '<button type="button" data-qr-tab="' + t.id + '" class="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ' +
                      (active ? 'bg-[#0054A6] text-white border-[#0054A6]' : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-[#dee2e6] dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800') + '">' +
                      U.iconSvg(t.icon, 'w-3.5 h-3.5 shrink-0') + '<span class="truncate">' + t.label + '</span></button>';
                  }).join('') +
                '</div>' +
                '<div>' +
                  '<label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">QR Title / Reference Label</label>' +
                  '<input type="text" id="qr-in-label" value="' + U.escapeHtml(state.label) + '" placeholder="e.g., Event Registration Link" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />' +
                '</div>' +
                fieldsHtml +
                '<div class="pt-3 border-t border-[#dee2e6] dark:border-slate-800 space-y-3">' +
                  '<div class="flex flex-wrap items-center justify-between gap-2">' +
                    '<span class="text-xs font-semibold text-slate-700 dark:text-slate-300">Color Palette &amp; Export Size</span>' +
                    '<div class="flex flex-wrap gap-1.5">' +
                      COLOR_PRESETS.map(function (pr, idx) {
                        return '<button type="button" data-color-preset="' + idx + '" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#dee2e6] dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap">' +
                          '<span class="w-3 h-3 rounded-full border border-slate-300 shrink-0" style="background-color:' + pr.fg + '"></span>' + pr.name + '</button>';
                      }).join('') +
                    '</div>' +
                  '</div>' +
                  '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
                    '<div><label class="block text-xs text-slate-600 dark:text-slate-400 mb-1">Foreground Color</label><div class="flex items-center gap-2"><input type="color" id="qr-fg-pick" value="' + U.escapeHtml(state.fgColor) + '" class="w-9 h-9 rounded border border-[#dee2e6] dark:border-slate-700 cursor-pointer" /><input type="text" id="qr-fg-txt" value="' + U.escapeHtml(state.fgColor) + '" class="flex-1 px-2.5 py-1.5 text-xs font-mono rounded border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200" /></div></div>' +
                    '<div><label class="block text-xs text-slate-600 dark:text-slate-400 mb-1">Background Color</label><div class="flex items-center gap-2"><input type="color" id="qr-bg-pick" value="' + U.escapeHtml(state.bgColor) + '" class="w-9 h-9 rounded border border-[#dee2e6] dark:border-slate-700 cursor-pointer" /><input type="text" id="qr-bg-txt" value="' + U.escapeHtml(state.bgColor) + '" class="flex-1 px-2.5 py-1.5 text-xs font-mono rounded border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200" /></div></div>' +
                    '<div><label class="block text-xs text-slate-600 dark:text-slate-400 mb-1">PNG Resolution</label><select id="qr-size-sel" class="w-full px-2.5 py-2 text-xs rounded border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">' +
                      [[256, '256 × 256 px (Web)'], [512, '512 × 512 px (Standard)'], [1024, '1024 × 1024 px (Print HD)'], [2048, '2048 × 2048 px (Large Signage)']].map(function (s) {
                        return '<option value="' + s[0] + '"' + (state.sizePx === s[0] ? ' selected' : '') + '>' + s[1] + '</option>';
                      }).join('') +
                    '</select></div>' +
                  '</div>' +
                  '<div class="flex flex-wrap items-center justify-between gap-3 pt-1">' +
                    '<label class="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">' +
                      '<input type="checkbox" id="qr-include-logo" ' + (state.includeLogo ? 'checked' : '') + ' class="rounded border-slate-300 text-[#0054A6] focus:ring-[#0054A6]" /> Embed center badge / custom logo (ECC Level H)' +
                    '</label>' +
                    '<div class="flex items-center gap-2">' +
                      '<input type="file" id="qr-logo-file" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="hidden" />' +
                      '<button type="button" id="qr-upload-logo" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border border-[#dee2e6] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer">' + U.iconSvg('image', 'w-3.5 h-3.5') + (state.customLogoDataUrl ? 'Replace Logo' : 'Upload Center Logo') + '</button>' +
                      (state.customLogoDataUrl ? '<button type="button" id="qr-remove-logo" class="p-1.5 rounded border border-[#dee2e6] dark:border-slate-700 text-slate-500 hover:text-rose-600 cursor-pointer">' + U.iconSvg('x', 'w-3.5 h-3.5') + '</button>' : '') +
                    '</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="bg-white dark:bg-[#161b22] rounded-md border border-[#dee2e6] dark:border-slate-800 shadow-xs">' +
              '<div class="px-4 py-3 border-b border-[#dee2e6] dark:border-slate-800 flex items-center gap-2">' +
                U.iconSvg('history', 'w-4 h-4 text-[#0054A6] dark:text-blue-400') +
                '<h3 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Recent QR History</h3>' +
              '</div>' +
              '<div class="divide-y divide-[#dee2e6] dark:divide-slate-800">' +
                (history.length === 0
                  ? '<div class="p-6 text-center text-xs text-slate-500 dark:text-slate-400">Export or save a QR code to populate your quick history list.</div>'
                  : history.slice(0, 6).map(function (it) {
                      return '<div class="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40">' +
                        '<button type="button" data-load-qr="' + U.escapeHtml(it.id) + '" class="text-left min-w-0 flex-1 cursor-pointer">' +
                          '<div class="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">' + U.escapeHtml(it.label) + '</div>' +
                          '<div class="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">' + U.escapeHtml(it.payload) + '</div>' +
                        '</button>' +
                        '<div class="flex items-center gap-1.5 shrink-0">' +
                          '<span class="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">' + U.escapeHtml(it.type) + '</span>' +
                          '<button type="button" data-del-qr="' + U.escapeHtml(it.id) + '" class="p-1 text-slate-400 hover:text-rose-500 cursor-pointer" aria-label="Delete QR history item">' + U.iconSvg('trash', 'w-3.5 h-3.5') + '</button>' +
                        '</div></div>';
                    }).join('')) +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="lg:col-span-5 lg:sticky lg:top-20">' +
            '<div class="bg-white dark:bg-[#161b22] rounded-md border border-[#dee2e6] dark:border-slate-800 shadow-xs">' +
              '<div class="px-4 py-3 border-b border-[#dee2e6] dark:border-slate-800"><h3 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Live Scannable Preview</h3></div>' +
              '<div class="p-5 flex flex-col items-center">' +
                '<div class="p-4 rounded-lg border border-[#dee2e6] dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60"><canvas id="qr-preview-canvas" class="w-[240px] h-[240px] rounded shadow-xs block"></canvas></div>' +
                '<div id="qr-error-msg" class="hidden mt-3 text-xs text-rose-600 dark:text-rose-400 font-medium"></div>' +
                '<div class="w-full mt-4 p-2.5 rounded bg-slate-50 dark:bg-slate-900 border border-[#dee2e6] dark:border-slate-800">' +
                  '<div class="flex items-center justify-between gap-2 mb-1">' +
                    '<span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Encoded Payload</span>' +
                    '<button type="button" id="qr-copy-payload" class="inline-flex items-center gap-1 text-[11px] font-medium text-[#0054A6] dark:text-blue-400 hover:underline cursor-pointer">' + U.iconSvg('copy', 'w-3 h-3') + ' Copy</button>' +
                  '</div>' +
                  '<pre id="qr-encoded-preview" class="text-[11px] font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-all max-h-20 overflow-y-auto"></pre>' +
                '</div>' +
                '<div class="w-full mt-4 grid grid-cols-2 gap-2.5">' +
                  '<button type="button" id="qr-dl-png" class="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] text-white transition-colors cursor-pointer whitespace-nowrap">' + U.iconSvg('download', 'w-3.5 h-3.5 shrink-0') + 'Download PNG (<span id="qr-dl-sz">' + state.sizePx + '</span>px)</button>' +
                  '<button type="button" id="qr-dl-svg" class="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-md bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 transition-colors cursor-pointer whitespace-nowrap">' + U.iconSvg('download', 'w-3.5 h-3.5 shrink-0') + 'Download Vector SVG</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      updateQrCanvas();

      function bindLive(id, prop) {
        var el = container.querySelector('#' + id);
        if (!el) return;
        el.addEventListener('input', function () {
          state[prop] = el.value;
          updateQrCanvas();
        });
      }
      bindLive('qr-in-label', 'label');
      bindLive('qr-in-url', 'urlValue');
      bindLive('qr-in-text', 'textValue');
      bindLive('qr-in-ssid', 'wifiSsid');
      bindLive('qr-in-wpass', 'wifiPassword');
      bindLive('qr-in-vname', 'vcardName');
      bindLive('qr-in-vorg', 'vcardOrg');
      bindLive('qr-in-vphone', 'vcardPhone');
      bindLive('qr-in-vemail', 'vcardEmail');
      bindLive('qr-in-vurl', 'vcardUrl');
      bindLive('qr-in-eto', 'emailTo');
      bindLive('qr-in-esub', 'emailSubject');
      bindLive('qr-in-ebody', 'emailBody');

      var encSel = container.querySelector('#qr-in-enc');
      if (encSel) encSel.addEventListener('change', function () {
        state.wifiEncryption = encSel.value;
        renderAll();
      });

      container.querySelectorAll('[data-text-preset]').forEach(function (btn) {
        var presets = [
          ['Welcome Note', 'Welcome! Thank you for connecting with us.'],
          ['Event Pass', 'CHECK-IN PASS · Show this confirmation at the registration desk.'],
          ['Support Info', 'Need assistance? Reach out to support@example.com.'],
        ];
        btn.addEventListener('click', function () {
          var p = presets[Number(btn.getAttribute('data-text-preset'))];
          if (p) { state.label = p[0]; state.textValue = p[1]; renderAll(); }
        });
      });

      container.querySelectorAll('[data-qr-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.payloadType = btn.getAttribute('data-qr-tab');
          renderAll();
        });
      });

      container.querySelectorAll('[data-color-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var p = COLOR_PRESETS[Number(btn.getAttribute('data-color-preset'))];
          if (p) { state.fgColor = p.fg; state.bgColor = p.bg; renderAll(); }
        });
      });

      var fgPick = container.querySelector('#qr-fg-pick');
      var fgTxt = container.querySelector('#qr-fg-txt');
      var bgPick = container.querySelector('#qr-bg-pick');
      var bgTxt = container.querySelector('#qr-bg-txt');
      fgPick.addEventListener('input', function () { state.fgColor = fgPick.value; fgTxt.value = fgPick.value; updateQrCanvas(); });
      fgTxt.addEventListener('input', function () { state.fgColor = fgTxt.value; if (/^#[0-9a-fA-F]{6}$/.test(fgTxt.value)) fgPick.value = fgTxt.value; updateQrCanvas(); });
      bgPick.addEventListener('input', function () { state.bgColor = bgPick.value; bgTxt.value = bgPick.value; updateQrCanvas(); });
      bgTxt.addEventListener('input', function () { state.bgColor = bgTxt.value; if (/^#[0-9a-fA-F]{6}$/.test(bgTxt.value)) bgPick.value = bgTxt.value; updateQrCanvas(); });

      var sizeSel = container.querySelector('#qr-size-sel');
      sizeSel.addEventListener('change', function () {
        state.sizePx = Number(sizeSel.value);
        var lbl = container.querySelector('#qr-dl-sz');
        if (lbl) lbl.textContent = String(state.sizePx);
      });

      var incLogo = container.querySelector('#qr-include-logo');
      incLogo.addEventListener('change', function () {
        state.includeLogo = incLogo.checked;
        updateQrCanvas();
      });

      var logoInput = container.querySelector('#qr-logo-file');
      container.querySelector('#qr-upload-logo').addEventListener('click', function () { logoInput.click(); });
      logoInput.addEventListener('change', function () {
        var f = logoInput.files && logoInput.files[0];
        if (!f) return;
        if (f.size > 1024 * 1024) {
          var errEl = container.querySelector('#qr-error-msg');
          if (errEl) { errEl.textContent = 'Logo image must be smaller than 1 MB.'; errEl.classList.remove('hidden'); }
          return;
        }
        var rd = new FileReader();
        rd.onload = function () {
          if (typeof rd.result === 'string') {
            state.customLogoDataUrl = rd.result;
            state.includeLogo = true;
            renderAll();
          }
        };
        rd.readAsDataURL(f);
        logoInput.value = '';
      });
      var remLogo = container.querySelector('#qr-remove-logo');
      if (remLogo) remLogo.addEventListener('click', function () { state.customLogoDataUrl = ''; renderAll(); });

      async function saveRecord() {
        await app.saveQrPreset({
          id: 'qr-' + Date.now(),
          label: state.label.trim() || state.payloadType.toUpperCase() + ' QR Code',
          type: state.payloadType,
          payload: getComputedPayload(),
          fgColor: state.fgColor,
          bgColor: state.bgColor,
          includeLogo: state.includeLogo,
          createdAt: new Date().toISOString(),
        });
        renderAll();
      }

      container.querySelector('#qr-save-history').addEventListener('click', saveRecord);
      container.querySelectorAll('[data-load-qr]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-load-qr');
          var item = history.find(function (x) { return x.id === id; });
          if (!item) return;
          state.payloadType = item.type;
          state.label = item.label;
          state.fgColor = item.fgColor;
          state.bgColor = item.bgColor;
          state.includeLogo = item.includeLogo;
          if (item.type === 'url') state.urlValue = item.payload;
          if (item.type === 'text') state.textValue = item.payload;
          renderAll();
        });
      });
      container.querySelectorAll('[data-del-qr]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          await app.deleteQrPreset(btn.getAttribute('data-del-qr'));
          renderAll();
        });
      });

      var copyBtn = container.querySelector('#qr-copy-payload');
      copyBtn.addEventListener('click', function () {
        U.copyText(getComputedPayload()).then(function () {
          copyBtn.innerHTML = U.iconSvg('check', 'w-3 h-3') + ' Copied';
          setTimeout(function () {
            if (document.body.contains(copyBtn)) copyBtn.innerHTML = U.iconSvg('copy', 'w-3 h-3') + ' Copy';
          }, 1800);
        });
      });

      container.querySelector('#qr-dl-png').addEventListener('click', async function () {
        var payload = getComputedPayload();
        var off = document.createElement('canvas');
        off.width = state.sizePx;
        off.height = state.sizePx;
        await global.QRCode.toCanvas(off, payload, {
          width: state.sizePx,
          margin: 2,
          errorCorrectionLevel: state.includeLogo ? 'H' : 'M',
          color: { dark: state.fgColor, light: state.bgColor },
        });
        if (state.includeLogo) {
          var ctx = off.getContext('2d');
          if (ctx) await drawCenterBadge(ctx, state.sizePx, state.fgColor, state.bgColor, state.customLogoDataUrl);
        }
        var a = document.createElement('a');
        var slug = (state.label || state.payloadType).toLowerCase().replace(/[^a-z0-9]+/g, '-');
        a.download = 'qr-' + slug + '-' + state.sizePx + 'px.png';
        a.href = off.toDataURL('image/png');
        a.click();
        await saveRecord();
      });

      container.querySelector('#qr-dl-svg').addEventListener('click', async function () {
        var payload = getComputedPayload();
        var svgString = await global.QRCode.toString(payload, {
          type: 'svg',
          margin: 2,
          errorCorrectionLevel: state.includeLogo ? 'H' : 'M',
          color: { dark: state.fgColor, light: state.bgColor },
        });
        if (state.includeLogo) {
          var match = svgString.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
          if (match) {
            var vbSize = Number(match[1]);
            var badgeSize = vbSize * 0.22;
            var pad = vbSize * 0.022;
            var outer = badgeSize + pad * 2;
            var cx = vbSize / 2;
            var cy = vbSize / 2;
            var radius = badgeSize * 0.22;
            var fill = state.fgColor === '#FFFFFF' ? '#0054A6' : state.fgColor;
            var inner = state.customLogoDataUrl
              ? '<image href="' + U.escapeHtml(state.customLogoDataUrl) + '" x="' + (cx - badgeSize / 2) + '" y="' + (cy - badgeSize / 2) + '" width="' + badgeSize + '" height="' + badgeSize + '" preserveAspectRatio="xMidYMid slice" />'
              : '<rect x="' + (cx - badgeSize / 2) + '" y="' + (cy - badgeSize / 2) + '" width="' + badgeSize + '" height="' + badgeSize + '" rx="' + radius + '" fill="' + U.escapeHtml(fill) + '" /><text x="' + cx + '" y="' + (cy + badgeSize * 0.16) + '" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="' + (badgeSize * 0.46) + '">A+</text>';
            svgString = svgString.replace('</svg>', '<rect x="' + (cx - outer / 2) + '" y="' + (cy - outer / 2) + '" width="' + outer + '" height="' + outer + '" rx="' + (radius * 1.1) + '" fill="' + U.escapeHtml(state.bgColor) + '" />' + inner + '</svg>');
          }
        }
        var blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        var slug = (state.label || state.payloadType).toLowerCase().replace(/[^a-z0-9]+/g, '-');
        a.download = 'qr-' + slug + '.svg';
        a.href = url;
        a.click();
        URL.revokeObjectURL(url);
        await saveRecord();
      });
    }

    renderAll();
  }

  function renderUrlShortenerView(container, app) {
    var state = {
      originalUrl: app.prefillShortenerUrl || '',
      title: '',
      customSlug: '',
      mode: 'native',
      utmOpen: false,
      utmParams: { utmId: '', utmSource: '', utmMedium: '', utmCampaign: '', utmTerm: '', utmContent: '' },
      slugCheckStatus: 'idle',
      slugCheckMsg: '',
      submitting: false,
      errorMsg: '',
      statusMsg: '',
      lastCreatedUrl: '',
      searchTerm: '',
      filterMode: 'all',
      editingItem: null,
      editTitle: '',
      editUrl: '',
      editActive: true,
      editError: '',
      editSaving: false,
    };
    app.prefillShortenerUrl = '';

    function getEffectiveUrl() {
      var normalized = U.normalizeUrlInput(state.originalUrl);
      if (!normalized) return '';
      var hasUtm = Object.keys(state.utmParams).some(function (k) { return String(state.utmParams[k] || '').trim().length > 0; });
      if (!hasUtm) return normalized;
      var built = U.buildUtmCampaignUrl(normalized, state.utmParams, true);
      return built.isValidBaseUrl ? built.url : normalized;
    }

    function getPreviewShortUrl() {
      if (state.mode === 'portable') return window.location.origin + '/?u=...';
      var clean = state.customSlug.trim() ? U.sanitizeCardSlug(state.customSlug.trim(), '') : 'xxxxxx';
      return window.location.origin + '/r/' + (clean || 'xxxxxx');
    }

    function formatProviderLabel(p) {
      if (p === 'native') return 'ArJen /r/ Link';
      if (p === 'portable' || p === 'uratex-portable') return 'Portable (?u=)';
      if (p === 'shlink') return 'Shlink (Legacy)';
      if (p === 'kutt') return 'Kutt (Legacy)';
      return 'Legacy Link';
    }

    async function checkSlugAvailability(slugToCheck) {
      var trimmed = slugToCheck.trim();
      if (!trimmed) { state.slugCheckStatus = 'idle'; state.slugCheckMsg = ''; renderAll(); return; }
      var norm = U.sanitizeCardSlug(trimmed, '');
      if (!/^[a-z0-9-]{3,64}$/.test(norm)) {
        state.slugCheckStatus = 'invalid';
        state.slugCheckMsg = 'Use 3–64 lowercase letters, numbers, or hyphens.';
        renderAll();
        return;
      }
      state.slugCheckStatus = 'checking';
      state.slugCheckMsg = '';
      try {
        var res = await U.apiFetch('/workspace/short-urls/check?slug=' + encodeURIComponent(norm));
        if (res.available) {
          state.slugCheckStatus = 'available';
          state.slugCheckMsg = res.ownedByMe ? '/' + res.normalizedSlug + ' is yours (saving will update it)' : '/r/' + res.normalizedSlug + ' is available';
        } else {
          state.slugCheckStatus = 'taken';
          state.slugCheckMsg = '/r/' + res.normalizedSlug + ' is already claimed by another user';
        }
      } catch (e) {
        state.slugCheckStatus = 'idle';
        state.slugCheckMsg = '';
      }
      renderAll();
    }

    function getFilteredLinks() {
      var links = app.workspace.shortLinks || [];
      var q = state.searchTerm.trim().toLowerCase();
      return links.filter(function (l) {
        var act = l.isActive !== false;
        if (state.filterMode === 'active' && !act) return false;
        if (state.filterMode === 'paused' && act) return false;
        if (state.filterMode === 'native' && l.provider !== 'native') return false;
        if (state.filterMode === 'portable' && l.provider !== 'portable' && l.provider !== 'uratex-portable') return false;
        if (!q) return true;
        return (
          String(l.title || '').toLowerCase().includes(q) ||
          String(l.originalUrl || '').toLowerCase().includes(q) ||
          String(l.shortUrl || '').toLowerCase().includes(q) ||
          String(l.slug || '').toLowerCase().includes(q)
        );
      });
    }

    function renderAll() {
      var filtered = getFilteredLinks();
      var editModalHtml = '';
      if (state.editingItem) {
        editModalHtml =
          '<div id="sh-edit-modal" class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">' +
            '<div class="w-full max-w-md bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-lg shadow-xl overflow-hidden">' +
              '<div class="px-5 py-3.5 border-b border-[#dee2e6] dark:border-slate-800 flex items-center justify-between gap-3">' +
                '<div class="min-w-0"><h3 class="text-sm font-display font-semibold text-slate-900 dark:text-white truncate">Edit Short Link</h3><p class="text-xs font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">' + U.escapeHtml(state.editingItem.shortUrl) + '</p></div>' +
                '<button type="button" id="sh-edit-close" class="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer">' + U.iconSvg('x', 'w-4 h-4') + '</button>' +
              '</div>' +
              '<form id="sh-edit-form" class="p-5 space-y-4">' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Link Title</label><input type="text" id="sh-edit-title" value="' + U.escapeHtml(state.editTitle) + '" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Destination URL</label><input type="text" id="sh-edit-url" value="' + U.escapeHtml(state.editUrl) + '" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                (state.editingItem.provider === 'native'
                  ? '<label class="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"><input type="checkbox" id="sh-edit-active" ' + (state.editActive ? 'checked' : '') + ' class="rounded border-slate-300 text-[#0054A6]" /> Active (uncheck to pause redirect temporarily)</label>'
                  : '') +
                (state.editError ? '<div class="p-2.5 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300">' + U.escapeHtml(state.editError) + '</div>' : '') +
                '<div class="flex items-center justify-end gap-2 pt-2 border-t border-[#dee2e6] dark:border-slate-800">' +
                  '<button type="button" id="sh-edit-cancel" class="px-3.5 py-2 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">Cancel</button>' +
                  '<button type="submit" ' + (state.editSaving ? 'disabled' : '') + ' class="px-4 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] text-white disabled:opacity-60 cursor-pointer">' + (state.editSaving ? 'Saving...' : 'Save Changes') + '</button>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</div>';
      }

      container.innerHTML =
        '<div class="space-y-4">' +
          '<div class="bg-white dark:bg-[#161b22] rounded-md border border-[#dee2e6] dark:border-slate-800 shadow-xs">' +
            '<div class="px-4 py-3 border-b border-[#dee2e6] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">' +
              '<div>' +
                '<h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white">ArJen Plus URL Shortener</h2>' +
                '<p class="text-xs text-slate-500 dark:text-slate-400">Built-in first-party shortener with custom slugs, live destination editing, UTM tagging, and click tracking.</p>' +
              '</div>' +
              '<div class="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-md border border-[#dee2e6] dark:border-slate-800" role="tablist">' +
                '<button type="button" data-sh-mode="native" class="px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ' + (state.mode === 'native' ? 'bg-white dark:bg-[#1e2631] text-[#0054A6] dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900') + '">Managed Short Link (/r/)</button>' +
                '<button type="button" data-sh-mode="portable" class="px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ' + (state.mode === 'portable' ? 'bg-white dark:bg-[#1e2631] text-[#0054A6] dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900') + '">Stateless Portable (?u=)</button>' +
              '</div>' +
            '</div>' +

            '<form id="sh-create-form" class="p-4 space-y-4">' +
              '<div class="grid grid-cols-1 md:grid-cols-12 gap-3">' +
                '<div class="md:col-span-6"><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Destination URL <span class="text-rose-500">*</span></label><input type="text" id="sh-dest" value="' + U.escapeHtml(state.originalUrl) + '" placeholder="https://example.com/your-landing-page" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div class="md:col-span-3"><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Link Title (Optional)</label><input type="text" id="sh-title" value="' + U.escapeHtml(state.title) + '" placeholder="Summer Campaign" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div class="md:col-span-3"><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Custom Slug ' + (state.mode === 'portable' ? '(Auto-Encoded)' : '(Optional)') + '</label>' +
                  '<div class="flex items-center gap-1.5">' +
                    '<input type="text" id="sh-slug" value="' + U.escapeHtml(state.customSlug) + '" ' + (state.mode === 'portable' ? 'disabled' : '') + ' placeholder="' + (state.mode === 'portable' ? 'Encoded' : 'summer-2026') + '" class="flex-1 min-w-0 px-3 py-2 text-sm font-mono rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white disabled:opacity-50" />' +
                    (state.mode === 'native' ? '<button type="button" id="sh-rand-slug" title="Generate random short slug" class="p-2 rounded-md border border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer">' + U.iconSvg('shuffle', 'w-4 h-4') + '</button>' : '') +
                  '</div>' +
                  (state.mode === 'native' && state.slugCheckMsg ? '<p class="mt-1 text-[11px] ' + (state.slugCheckStatus === 'available' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400') + '">' + U.escapeHtml(state.slugCheckMsg) + '</p>' : '') +
                '</div>' +
              '</div>' +

              '<div class="border-t border-slate-100 dark:border-slate-800 pt-3">' +
                '<button type="button" id="sh-utm-toggle" class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-[#0054A6] dark:hover:text-blue-400 cursor-pointer">' +
                  U.iconSvg('sliders', 'w-3.5 h-3.5') + '<span>Campaign UTM Tagging (Optional)</span>' +
                '</button>' +
                (state.utmOpen
                  ? '<div class="mt-3 p-3.5 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-[#dee2e6] dark:border-slate-800 space-y-3">' +
                      '<div class="flex flex-wrap items-center justify-between gap-2"><span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">Quick channel presets:</span><div class="flex flex-wrap gap-1.5">' +
                        U.UTM_CHANNEL_PRESETS.map(function (pr) {
                          return '<button type="button" data-utm-preset="' + pr.id + '" class="px-2.5 py-1 text-[11px] font-medium rounded border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#0054A6] transition-colors cursor-pointer whitespace-nowrap">' + pr.label + '</button>';
                        }).join('') +
                      '</div></div>' +
                      '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
                        '<div><label class="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">utm_source</label><input type="text" id="sh-utm-src" value="' + U.escapeHtml(state.utmParams.utmSource) + '" placeholder="instagram" class="w-full px-2.5 py-1.5 text-xs rounded border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                        '<div><label class="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">utm_medium</label><input type="text" id="sh-utm-med" value="' + U.escapeHtml(state.utmParams.utmMedium) + '" placeholder="social_bio" class="w-full px-2.5 py-1.5 text-xs rounded border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                        '<div><label class="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">utm_campaign</label><input type="text" id="sh-utm-cmp" value="' + U.escapeHtml(state.utmParams.utmCampaign) + '" placeholder="launch_2026" class="w-full px-2.5 py-1.5 text-xs rounded border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                      '</div>' +
                    '</div>'
                  : '') +
              '</div>' +

              '<div class="flex flex-wrap items-center justify-between gap-3 pt-1">' +
                '<div class="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 min-w-0">' + U.iconSvg('sparkles', 'w-3.5 h-3.5 text-[#0054A6] dark:text-blue-400 shrink-0') + '<span id="sh-preview-url" class="truncate font-mono">Preview: ' + U.escapeHtml(getPreviewShortUrl()) + '</span></div>' +
                '<button type="submit" ' + (state.submitting ? 'disabled' : '') + ' class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] text-white transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0">' + U.iconSvg('link', 'w-3.5 h-3.5') + (state.submitting ? 'Creating Short Link...' : 'Create Short Link') + '</button>' +
              '</div>' +
              (state.errorMsg ? '<div class="p-2.5 rounded-md bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-700 dark:text-rose-300">' + U.escapeHtml(state.errorMsg) + '</div>' : '') +
              (state.statusMsg
                ? '<div class="p-3 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-700 dark:text-emerald-300">' +
                    '<span class="font-medium break-all">' + U.escapeHtml(state.statusMsg) + '</span>' +
                    (state.lastCreatedUrl
                      ? '<div class="flex items-center gap-1.5 shrink-0"><button type="button" id="sh-copy-latest" class="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 font-semibold cursor-pointer whitespace-nowrap">' + U.iconSvg('copy', 'w-3 h-3') + ' Copy Link</button>' +
                        '<button type="button" id="sh-qr-latest" class="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0054A6] text-white font-semibold cursor-pointer whitespace-nowrap">' + U.iconSvg('qr-code', 'w-3 h-3') + ' Make QR</button></div>'
                      : '') +
                  '</div>'
                : '') +
            '</form>' +
          '</div>' +

          '<div class="bg-white dark:bg-[#161b22] rounded-md border border-[#dee2e6] dark:border-slate-800 shadow-xs">' +
            '<div class="px-4 py-3 border-b border-[#dee2e6] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">' +
              '<div class="flex flex-wrap items-center gap-2.5">' +
                '<h3 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Your Short Links (<span id="sh-count">' + filtered.length + '</span>)</h3>' +
                '<div class="flex flex-wrap rounded-md border border-[#dee2e6] dark:border-slate-700 overflow-hidden">' +
                  [['all', 'All'], ['active', 'Active'], ['paused', 'Paused'], ['native', 'Managed (/r/)'], ['portable', 'Portable']].map(function (f) {
                    var active = state.filterMode === f[0];
                    return '<button type="button" data-sh-filter="' + f[0] + '" class="px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ' + (active ? 'bg-[#0054A6] text-white' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800') + '">' + f[1] + '</button>';
                  }).join('') +
                '</div>' +
              '</div>' +
              '<div class="flex items-center gap-2">' +
                '<div class="relative"><span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">' + U.iconSvg('search', 'w-3.5 h-3.5') + '</span><input type="text" id="sh-search" value="' + U.escapeHtml(state.searchTerm) + '" placeholder="Search title, URL, slug..." class="pl-8 pr-3 py-1.5 text-xs rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200" /></div>' +
                '<button type="button" id="sh-export-csv" ' + (filtered.length === 0 ? 'disabled' : '') + ' class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-[#dee2e6] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer">' + U.iconSvg('download', 'w-3.5 h-3.5') + ' Export CSV</button>' +
              '</div>' +
            '</div>' +

            '<div class="overflow-x-auto"><table class="w-full text-left border-collapse">' +
              '<thead><tr class="border-b border-[#dee2e6] dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"><th class="py-2.5 px-4">Title &amp; Status</th><th class="py-2.5 px-4">Short URL</th><th class="py-2.5 px-4">Destination URL</th><th class="py-2.5 px-4 text-right">Clicks</th><th class="py-2.5 px-4 text-right">Actions</th></tr></thead>' +
              '<tbody id="sh-table-body" class="divide-y divide-[#dee2e6] dark:divide-slate-800 text-xs">' +
                (filtered.length === 0
                  ? '<tr><td colspan="5" class="py-8 text-center text-slate-500 dark:text-slate-400">No short links match your filter. Create your first short link above.</td></tr>'
                  : filtered.map(function (it) {
                      var act = it.isActive !== false;
                      var canEdit = it.provider === 'native' || it.provider === 'portable';
                      var safeShort = U.isSafeHttpUrl(it.shortUrl);
                      var safeOrig = U.isSafeHttpUrl(it.originalUrl);
                      return '<tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">' +
                        '<td class="py-3 px-4"><div class="font-semibold text-slate-900 dark:text-white">' + U.escapeHtml(it.title) + '</div><div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5"><span>' + U.escapeHtml(formatProviderLabel(it.provider)) + '</span><span>·</span><span class="' + (act ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-amber-600 dark:text-amber-400 font-medium') + '">' + (act ? 'Active' : 'Paused') + '</span></div></td>' +
                        '<td class="py-3 px-4 font-mono text-xs">' + (safeShort ? '<a href="' + U.escapeHtml(it.shortUrl) + '" target="_blank" rel="noopener noreferrer" data-click-id="' + U.escapeHtml(it.id) + '" class="inline-flex items-center gap-1 hover:underline max-w-[230px] truncate ' + (act ? 'text-[#0054A6] dark:text-blue-400' : 'text-slate-400 line-through') + '"><span class="truncate">' + U.escapeHtml(it.shortUrl) + '</span>' + U.iconSvg('external', 'w-3 h-3 shrink-0') + '</a>' : U.escapeHtml(it.shortUrl)) + '</td>' +
                        '<td class="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-[260px]">' + (safeOrig ? '<a href="' + U.escapeHtml(it.originalUrl) + '" target="_blank" rel="noopener noreferrer" class="hover:underline truncate block">' + U.escapeHtml(it.originalUrl) + '</a>' : '<div class="truncate">' + U.escapeHtml(it.originalUrl) + '</div>') + '</td>' +
                        '<td class="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200"><span class="inline-flex items-center gap-1">' + U.iconSvg('clicks', 'w-3 h-3 text-slate-400') + Number(it.clicks || 0) + '</span></td>' +
                        '<td class="py-3 px-4"><div class="flex items-center justify-end gap-1">' +
                          '<button type="button" data-copy-id="' + U.escapeHtml(it.id) + '" title="Copy short URL" class="p-1.5 rounded border border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">' + U.iconSvg('copy', 'w-3.5 h-3.5') + '</button>' +
                          (it.provider === 'native' ? '<button type="button" data-toggle-id="' + U.escapeHtml(it.id) + '" title="' + (act ? 'Pause redirect' : 'Resume redirect') + '" class="p-1.5 rounded border border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">' + U.iconSvg(act ? 'pause' : 'play', 'w-3.5 h-3.5 ' + (act ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400')) + '</button>' : '') +
                          (canEdit ? '<button type="button" data-edit-id="' + U.escapeHtml(it.id) + '" title="Edit link" class="p-1.5 rounded border border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">' + U.iconSvg('pencil', 'w-3.5 h-3.5') + '</button>' : '') +
                          '<button type="button" data-qr-url="' + U.escapeHtml(it.shortUrl) + '" title="Generate QR" class="p-1.5 rounded border border-[#dee2e6] dark:border-slate-700 text-[#0054A6] dark:text-blue-400 hover:bg-[#0054A6]/10 cursor-pointer">' + U.iconSvg('qr-code', 'w-3.5 h-3.5') + '</button>' +
                          '<button type="button" data-del-id="' + U.escapeHtml(it.id) + '" title="Delete link" class="p-1.5 rounded border border-[#dee2e6] dark:border-slate-700 text-slate-500 hover:text-rose-600 cursor-pointer">' + U.iconSvg('trash', 'w-3.5 h-3.5') + '</button>' +
                        '</div></td></tr>';
                    }).join('')) +
              '</tbody>' +
            '</table></div>' +
          '</div>' +
        '</div>' + editModalHtml;

      container.querySelectorAll('[data-sh-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.mode = btn.getAttribute('data-sh-mode');
          state.errorMsg = '';
          renderAll();
        });
      });

      var destIn = container.querySelector('#sh-dest');
      var titleIn = container.querySelector('#sh-title');
      var slugIn = container.querySelector('#sh-slug');
      destIn.addEventListener('input', function () { state.originalUrl = destIn.value; });
      titleIn.addEventListener('input', function () { state.title = titleIn.value; });
      slugIn.addEventListener('input', function () {
        state.customSlug = slugIn.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
        slugIn.value = state.customSlug;
        state.slugCheckStatus = 'idle';
        state.slugCheckMsg = '';
        var pv = container.querySelector('#sh-preview-url');
        if (pv) pv.textContent = 'Preview: ' + getPreviewShortUrl();
      });
      slugIn.addEventListener('blur', function () {
        if (state.mode === 'native' && state.customSlug.trim()) checkSlugAvailability(state.customSlug);
      });

      var randBtn = container.querySelector('#sh-rand-slug');
      if (randBtn) randBtn.addEventListener('click', function () {
        state.customSlug = U.generateRandomShortSlug(6);
        checkSlugAvailability(state.customSlug);
      });

      container.querySelector('#sh-utm-toggle').addEventListener('click', function () {
        state.utmOpen = !state.utmOpen;
        renderAll();
      });
      if (state.utmOpen) {
        container.querySelector('#sh-utm-src').addEventListener('input', function (e) { state.utmParams.utmSource = e.target.value; });
        container.querySelector('#sh-utm-med').addEventListener('input', function (e) { state.utmParams.utmMedium = e.target.value; });
        container.querySelector('#sh-utm-cmp').addEventListener('input', function (e) { state.utmParams.utmCampaign = e.target.value; });
        container.querySelectorAll('[data-utm-preset]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var p = U.UTM_CHANNEL_PRESETS.find(function (x) { return x.id === btn.getAttribute('data-utm-preset'); });
            if (p) { Object.assign(state.utmParams, p.params); renderAll(); }
          });
        });
      }

      container.querySelector('#sh-create-form').addEventListener('submit', async function (ev) {
        ev.preventDefault();
        state.errorMsg = '';
        state.statusMsg = '';
        state.lastCreatedUrl = '';

        var targetUrl = getEffectiveUrl();
        if (!targetUrl || !U.isSafeHttpUrl(targetUrl)) {
          state.errorMsg = 'Please enter a valid http:// or https:// destination URL.';
          renderAll();
          return;
        }
        var rawSlug = state.customSlug.trim();
        if (state.mode === 'native' && rawSlug) {
          var san = U.sanitizeCardSlug(rawSlug, '');
          if (!/^[a-z0-9-]{3,64}$/.test(san)) {
            state.errorMsg = 'Custom slug must be 3–64 characters using lowercase letters, numbers, or hyphens.';
            renderAll();
            return;
          }
        }

        state.submitting = true;
        renderAll();
        try {
          var hostTitle = 'Shortened Link';
          try { hostTitle = new URL(targetUrl).hostname.replace(/^www\./, ''); } catch (e) {}
          var dispTitle = state.title.trim() || hostTitle;

          if (state.mode === 'native') {
            var reqSlug = rawSlug ? U.sanitizeCardSlug(rawSlug, U.generateRandomShortSlug(6)) : U.generateRandomShortSlug(6);
            var created = await U.apiFetch('/workspace/short-urls', {
              method: 'POST',
              body: JSON.stringify({ slug: reqSlug, originalUrl: targetUrl, title: dispTitle }),
            });
            var shortUrl = window.location.origin + '/r/' + created.slug;
            await app.addShortLink({
              id: 'lnk-' + Date.now(),
              title: dispTitle,
              originalUrl: targetUrl,
              shortUrl: shortUrl,
              slug: created.slug,
              provider: 'native',
              clicks: 0,
              isActive: true,
              createdAt: new Date().toISOString(),
            });
            state.lastCreatedUrl = shortUrl;
            state.statusMsg = 'Short link ready: ' + shortUrl;
          } else {
            var encoded = U.encodePortableUrl(targetUrl);
            var portableUrl = window.location.origin + '/?u=' + encoded;
            await app.addShortLink({
              id: 'lnk-' + Date.now(),
              title: dispTitle,
              originalUrl: targetUrl,
              shortUrl: portableUrl,
              slug: encoded.slice(0, 10),
              provider: 'portable',
              clicks: 0,
              isActive: true,
              createdAt: new Date().toISOString(),
            });
            state.lastCreatedUrl = portableUrl;
            state.statusMsg = 'Portable redirect link created and saved.';
          }

          state.originalUrl = '';
          state.title = '';
          state.customSlug = '';
          state.utmParams = { utmId: '', utmSource: '', utmMedium: '', utmCampaign: '', utmTerm: '', utmContent: '' };
          state.slugCheckStatus = 'idle';
          state.slugCheckMsg = '';
        } catch (err) {
          state.errorMsg = err.message || 'Unable to create short link.';
        } finally {
          state.submitting = false;
          renderAll();
        }
      });

      var copyLatest = container.querySelector('#sh-copy-latest');
      if (copyLatest) copyLatest.addEventListener('click', function () {
        U.copyText(state.lastCreatedUrl).then(function () {
          copyLatest.innerHTML = U.iconSvg('check', 'w-3 h-3') + ' Copied';
        });
      });
      var qrLatest = container.querySelector('#sh-qr-latest');
      if (qrLatest) qrLatest.addEventListener('click', function () {
        app.prefillQrUrl = state.lastCreatedUrl;
        app.selectTool('qr');
      });

      container.querySelectorAll('[data-sh-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.filterMode = btn.getAttribute('data-sh-filter');
          renderAll();
        });
      });
      var searchIn = container.querySelector('#sh-search');
      searchIn.addEventListener('input', function () {
        var pos = searchIn.selectionStart;
        state.searchTerm = searchIn.value;
        renderAll();
        var nextIn = container.querySelector('#sh-search');
        if (nextIn) { nextIn.focus(); nextIn.setSelectionRange(pos, pos); }
      });

      container.querySelector('#sh-export-csv').addEventListener('click', function () {
        var rows = filtered.map(function (l) {
          return [
            '"' + String(l.title || '').replace(/"/g, '""') + '"',
            l.isActive === false ? 'Paused' : 'Active',
            '"' + String(l.shortUrl || '').replace(/"/g, '""') + '"',
            '"' + String(l.originalUrl || '').replace(/"/g, '""') + '"',
            '"' + String(l.slug || '').replace(/"/g, '""') + '"',
            l.provider,
            String(l.clicks || 0),
            l.createdAt,
          ].join(',');
        });
        var csv = ['Title,Status,Short URL,Destination URL,Slug,Type,Clicks,Created'].concat(rows).join('\n');
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'arjen-plus-short-links-' + new Date().toISOString().slice(0, 10) + '.csv';
        a.click();
        URL.revokeObjectURL(url);
      });

      container.querySelectorAll('[data-click-id]').forEach(function (a) {
        a.addEventListener('click', function () { app.incrementShortLinkClick(a.getAttribute('data-click-id')); });
      });
      container.querySelectorAll('[data-copy-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var item = (app.workspace.shortLinks || []).find(function (x) { return x.id === btn.getAttribute('data-copy-id'); });
          if (!item) return;
          U.copyText(item.shortUrl).then(function () {
            btn.innerHTML = U.iconSvg('check', 'w-3.5 h-3.5 text-emerald-600');
            setTimeout(function () {
              if (document.body.contains(btn)) btn.innerHTML = U.iconSvg('copy', 'w-3.5 h-3.5');
            }, 1800);
          });
        });
      });
      container.querySelectorAll('[data-toggle-id]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var item = (app.workspace.shortLinks || []).find(function (x) { return x.id === btn.getAttribute('data-toggle-id'); });
          if (!item) return;
          await app.updateShortLink({ id: item.id, title: item.title, originalUrl: item.originalUrl, isActive: item.isActive === false });
          renderAll();
        });
      });
      container.querySelectorAll('[data-edit-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var item = (app.workspace.shortLinks || []).find(function (x) { return x.id === btn.getAttribute('data-edit-id'); });
          if (!item) return;
          state.editingItem = item;
          state.editTitle = item.title;
          state.editUrl = item.originalUrl;
          state.editActive = item.isActive !== false;
          state.editError = '';
          renderAll();
        });
      });
      container.querySelectorAll('[data-qr-url]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          app.prefillQrUrl = btn.getAttribute('data-qr-url');
          app.selectTool('qr');
        });
      });
      container.querySelectorAll('[data-del-id]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          await app.deleteShortLink(btn.getAttribute('data-del-id'));
          renderAll();
        });
      });

      if (state.editingItem) {
        var modal = container.querySelector('#sh-edit-modal');
        modal.addEventListener('click', function (ev) {
          if (ev.target === modal) { state.editingItem = null; renderAll(); }
        });
        container.querySelector('#sh-edit-close').addEventListener('click', function () { state.editingItem = null; renderAll(); });
        container.querySelector('#sh-edit-cancel').addEventListener('click', function () { state.editingItem = null; renderAll(); });
        container.querySelector('#sh-edit-form').addEventListener('submit', async function (ev) {
          ev.preventDefault();
          var t = container.querySelector('#sh-edit-title').value;
          var rawU = container.querySelector('#sh-edit-url').value;
          var actBox = container.querySelector('#sh-edit-active');
          var actVal = actBox ? actBox.checked : state.editActive;
          var norm = U.normalizeUrlInput(rawU);
          if (!norm || !U.isSafeHttpUrl(norm)) {
            state.editTitle = t;
            state.editUrl = rawU;
            state.editActive = actVal;
            state.editError = 'Please enter a valid http:// or https:// destination URL.';
            renderAll();
            return;
          }
          state.editSaving = true;
          state.editError = '';
          try {
            await app.updateShortLink({
              id: state.editingItem.id,
              title: t.trim() || state.editingItem.title,
              originalUrl: norm,
              isActive: actVal,
            });
            state.editingItem = null;
          } catch (err) {
            state.editError = err.message || 'Unable to save link changes.';
          } finally {
            state.editSaving = false;
            renderAll();
          }
        });
      }
    }

    renderAll();
  }

  function renderEmailSignatureView(container, app) {
    var sig = app.workspace.signatureProfile || {};
    var ep = app.workspace.employeeProfile || {};
    var prefsKey = 'arjen_sig_prefs_v1_' + (app.user && app.user.uid ? app.user.uid : 'default');
    var savedPrefs = {};
    try {
      savedPrefs = JSON.parse(localStorage.getItem(prefsKey) || '{}') || {};
    } catch (e) {
      savedPrefs = {};
    }

    var SIGNATURE_TEMPLATES = [
      { id: 'classic-divider', name: 'Classic Corporate', desc: 'Logo left + vertical accent rule' },
      { id: 'executive-header', name: 'Executive Top Bar', desc: 'Bold colored header with logo' },
      { id: 'minimal-clean', name: 'Minimal Editorial', desc: 'Clean type + inline contacts' },
      { id: 'modern-card', name: 'Modern Card Box', desc: 'Framed soft card + crisp badge' },
      { id: 'two-column-split', name: 'Split Two-Column', desc: 'Identity left, contacts right' },
      { id: 'top-logo-stacked', name: 'Top Brand Stack', desc: 'Logo above accent underline' },
      { id: 'badge-pill', name: 'Accent Role Pill', desc: 'Highlighted role tag + logo' },
      { id: 'dark-slate-pro', name: 'Dark Slate Header', desc: 'High-contrast dark top strip' },
      { id: 'compact-inline', name: 'Compact Reply', desc: 'Space-saving horizontal layout' },
      { id: 'left-stripe-box', name: 'Left Accent Stripe', desc: 'Full-height 4px colored border' },
      { id: 'right-logo-editorial', name: 'Right-Aligned Logo', desc: 'Details left, logo balanced right' },
      { id: 'digital-card-cta', name: 'Digital Card & CTA', desc: 'Includes live business card link' },
    ];

    var ACCENTS = ['#0054A6', '#0F766E', '#1E293B', '#7C3AED', '#B91C1C', '#C2410C', '#0284C7'];

    var state = {
      fullName: sig.fullName || ep.fullName || '',
      jobTitle: sig.jobTitle || ep.jobTitle || '',
      department: sig.department || ep.department || '',
      contactNumber: sig.contactNumber || ep.mobilePhone || ep.workPhone || '',
      email: sig.email || ep.email || '',
      company: sig.company || ep.company || '',
      address: sig.address || ep.officeLocation || '',
      website: ep.website || '',
      templateId: savedPrefs.templateId || 'classic-divider',
      logoSource: savedPrefs.logoSource || 'profile',
      logoShape: savedPrefs.logoShape || 'rounded',
      customLogoUrl: savedPrefs.customLogoUrl || '',
      accentColor: savedPrefs.accentColor || ep.accentColor || '#0054A6',
      includeDisclaimer: Boolean(savedPrefs.includeDisclaimer),
      savedNotice: false,
      logoError: '',
    };

    function saveLocalPrefs() {
      try {
        localStorage.setItem(prefsKey, JSON.stringify({
          templateId: state.templateId,
          logoSource: state.logoSource,
          logoShape: state.logoShape,
          customLogoUrl: state.customLogoUrl,
          accentColor: state.accentColor,
          includeDisclaimer: state.includeDisclaimer,
        }));
      } catch (e) {}
    }

    function sanitizeSignatureImageUrl(raw) {
      var trimmed = String(raw || '').trim();
      if (!trimmed) return '';
      if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
        return trimmed;
      }
      if (/^\/assets\/[A-Za-z0-9/_.-]+\.(png|jpe?g|webp|gif)$/i.test(trimmed)) {
        return window.location.origin + trimmed;
      }
      return U.sanitizeHttpUrl(trimmed);
    }

    function resolveActiveLogoUrl() {
      if (state.logoSource === 'initials') return '';
      if (state.logoSource === 'custom') {
        return sanitizeSignatureImageUrl(state.customLogoUrl);
      }
      return sanitizeSignatureImageUrl(ep.avatarUrl || '') || sanitizeSignatureImageUrl(state.customLogoUrl);
    }

    function getLogoRadius(size) {
      if (state.logoShape === 'circle') return Math.round(size / 2) + 'px';
      if (state.logoShape === 'square') return '2px';
      return '10px';
    }

    function renderLogoHtml(size, opts) {
      var o = opts || {};
      var px = size || 64;
      var rad = getLogoRadius(px);
      var cleanLogo = resolveActiveLogoUrl();
      var altText = U.escapeHtml(state.company.trim() || state.fullName.trim() || 'Company Logo');
      var borderCss = o.whiteFrame
        ? 'border:2px solid #ffffff;background-color:#ffffff;'
        : 'border:1px solid #e2e8f0;background-color:#ffffff;';

      if (cleanLogo) {
        return '<img src="' + U.escapeHtml(cleanLogo) + '" alt="' + altText + '" width="' + px + '" height="' + px + '" style="width:' + px + 'px;height:' + px + 'px;max-width:' + px + 'px;object-fit:contain;display:block;' + borderCss + 'border-radius:' + rad + ';" />';
      }
      var initials = (state.fullName.trim() || state.company.trim() || 'A+')
        .split(/\s+/).slice(0, 2).map(function (p) { return (p[0] || '').toUpperCase(); }).join('');
      var bg = o.badgeBg || ( /^#[0-9a-fA-F]{6}$/.test(state.accentColor) ? state.accentColor : '#0054A6' );
      var fg = o.badgeFg || '#ffffff';
      var fontSize = Math.max(14, Math.round(px * 0.34));
      return '<div style="width:' + px + 'px;height:' + px + 'px;border-radius:' + rad + ';background-color:' + bg + ';color:' + fg + ';font-family:Arial,Helvetica,sans-serif;font-size:' + fontSize + 'px;font-weight:700;line-height:' + px + 'px;text-align:center;">' + U.escapeHtml(initials || 'A+') + '</div>';
    }

    function buildHtml() {
      var fullName = U.escapeHtml(state.fullName.trim() || 'Your Name');
      var jobTitle = U.escapeHtml(state.jobTitle.trim());
      var department = U.escapeHtml(state.department.trim());
      var contactNumber = U.escapeHtml(state.contactNumber.trim());
      var email = U.escapeHtml(state.email.trim());
      var company = U.escapeHtml(state.company.trim());
      var address = U.escapeHtml(state.address.trim());
      var accent = /^#[0-9a-fA-F]{6}$/.test(state.accentColor) ? state.accentColor : '#0054A6';
      var cleanWeb = U.sanitizeHttpUrl(state.website);
      var roleLine = [jobTitle, department].filter(Boolean).join(' · ');
      var webDisplay = cleanWeb ? U.escapeHtml(cleanWeb.replace(/^https?:\/\//i, '').replace(/\/$/, '')) : '';
      var cardUrl = ep.cardSlug ? U.getPublicCardUrl(ep.cardSlug) : cleanWeb;

      var contactRowsHtml =
        '<table cellpadding="0" cellspacing="0" border="0" style="margin-top:6px;border-collapse:collapse;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#475569;line-height:1.5;">' +
          (contactNumber ? '<tr><td style="padding:1px 0;"><strong style="color:' + accent + ';">Tel:</strong> <a href="tel:' + U.escapeHtml(U.sanitizePhoneForHref(contactNumber)) + '" style="color:#334155;text-decoration:none;">' + contactNumber + '</a></td></tr>' : '') +
          (email ? '<tr><td style="padding:1px 0;"><strong style="color:' + accent + ';">Email:</strong> <a href="mailto:' + email + '" style="color:' + accent + ';text-decoration:none;">' + email + '</a></td></tr>' : '') +
          (cleanWeb ? '<tr><td style="padding:1px 0;"><strong style="color:' + accent + ';">Web:</strong> <a href="' + U.escapeHtml(cleanWeb) + '" style="color:#334155;text-decoration:none;">' + webDisplay + '</a></td></tr>' : '') +
          (address ? '<tr><td style="padding:1px 0;"><strong style="color:' + accent + ';">Location:</strong> ' + address + '</td></tr>' : '') +
        '</table>';

      var inlineContacts = [
        contactNumber ? '<a href="tel:' + U.escapeHtml(U.sanitizePhoneForHref(contactNumber)) + '" style="color:#334155;text-decoration:none;">' + contactNumber + '</a>' : '',
        email ? '<a href="mailto:' + email + '" style="color:' + accent + ';text-decoration:none;">' + email + '</a>' : '',
        cleanWeb ? '<a href="' + U.escapeHtml(cleanWeb) + '" style="color:#334155;text-decoration:none;">' + webDisplay + '</a>' : '',
      ].filter(Boolean).join(' <span style="color:#cbd5e1;">&nbsp;|&nbsp;</span> ');

      var discText = 'This email and any attachments are confidential and intended solely for the named recipient(s). If you received this message in error, please notify the sender and delete it.';
      var discWrap = function (colspan) {
        return state.includeDisclaimer
          ? '<tr><td colspan="' + colspan + '" style="padding-top:10px;font-family:Arial,Helvetica,sans-serif;font-size:10px;line-height:1.45;color:#6c757d;">' + discText + '</td></tr>'
          : '';
      };

      var tid = state.templateId;

      if (tid === 'executive-header') {
        return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#212529;border-collapse:collapse;width:100%;max-width:560px;border:1px solid #e2e8f0;border-radius:8px;">' +
          '<tr><td style="background-color:' + accent + ';padding:14px 18px;">' +
            '<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>' +
              '<td style="vertical-align:middle;padding-right:14px;">' + renderLogoHtml(58, { whiteFrame: true, badgeBg: '#ffffff', badgeFg: accent }) + '</td>' +
              '<td style="vertical-align:middle;font-family:Arial,Helvetica,sans-serif;">' +
                '<div style="font-size:16px;font-weight:700;color:#ffffff;line-height:1.2;">' + fullName + '</div>' +
                (roleLine ? '<div style="font-size:12px;color:#e2e8f0;line-height:1.35;margin-top:2px;">' + roleLine + '</div>' : '') +
                (company ? '<div style="font-size:11.5px;font-weight:700;color:#ffffff;line-height:1.35;margin-top:2px;">' + company + '</div>' : '') +
              '</td>' +
            '</tr></table>' +
          '</td></tr>' +
          '<tr><td style="background-color:#ffffff;padding:12px 18px;">' + contactRowsHtml + '</td></tr>' +
          (state.includeDisclaimer ? '<tr><td style="padding:0 18px 12px 18px;font-family:Arial,Helvetica,sans-serif;font-size:10px;line-height:1.45;color:#6c757d;">' + discText + '</td></tr>' : '') +
        '</table>';
      }

      if (tid === 'minimal-clean') {
        return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#1e293b;border-collapse:collapse;max-width:560px;">' +
          '<tr>' +
            '<td style="vertical-align:middle;padding:2px 14px 2px 0;">' + renderLogoHtml(54) + '</td>' +
            '<td style="vertical-align:middle;font-family:Arial,Helvetica,sans-serif;">' +
              '<div style="font-size:15px;font-weight:700;color:#0f172a;line-height:1.25;">' + fullName + '</div>' +
              (roleLine || company ? '<div style="font-size:12px;color:#64748b;line-height:1.4;margin-top:2px;">' + [roleLine, company ? '<strong style="color:' + accent + ';">' + company + '</strong>' : ''].filter(Boolean).join(' &bull; ') + '</div>' : '') +
            '</td>' +
          '</tr>' +
          '<tr><td colspan="2" style="padding:8px 0 6px 0;"><div style="height:1px;background-color:' + accent + ';font-size:0;line-height:0;">&nbsp;</div></td></tr>' +
          (inlineContacts ? '<tr><td colspan="2" style="font-family:Arial,Helvetica,sans-serif;font-size:11.5px;line-height:1.5;color:#475569;">' + inlineContacts + '</td></tr>' : '') +
          (address ? '<tr><td colspan="2" style="padding-top:3px;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#64748b;">' + address + '</td></tr>' : '') +
          discWrap(2) +
        '</table>';
      }

      if (tid === 'modern-card') {
        return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#1e293b;border-collapse:collapse;max-width:560px;background-color:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;">' +
          '<tr><td style="padding:16px 18px;">' +
            '<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>' +
              '<td style="vertical-align:top;padding-right:16px;">' + renderLogoHtml(68) + '</td>' +
              '<td style="vertical-align:top;font-family:Arial,Helvetica,sans-serif;">' +
                '<div style="font-size:16px;font-weight:700;color:#0f172a;line-height:1.2;">' + fullName + '</div>' +
                (roleLine ? '<div style="font-size:12px;font-weight:600;color:' + accent + ';line-height:1.35;margin-top:2px;">' + roleLine + '</div>' : '') +
                (company ? '<div style="font-size:12px;font-weight:700;color:#334155;line-height:1.35;margin-top:2px;">' + company + '</div>' : '') +
                contactRowsHtml +
              '</td>' +
            '</tr></table>' +
          '</td></tr>' +
          (state.includeDisclaimer ? '<tr><td style="padding:0 18px 14px 18px;font-family:Arial,Helvetica,sans-serif;font-size:10px;line-height:1.45;color:#6c757d;">' + discText + '</td></tr>' : '') +
        '</table>';
      }

      if (tid === 'two-column-split') {
        return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#1e293b;border-collapse:collapse;max-width:600px;">' +
          '<tr>' +
            '<td style="vertical-align:top;padding:4px 18px 4px 0;min-width:190px;">' +
              '<div style="margin-bottom:8px;">' + renderLogoHtml(56) + '</div>' +
              '<div style="font-size:15.5px;font-weight:700;color:' + accent + ';line-height:1.25;">' + fullName + '</div>' +
              (roleLine ? '<div style="font-size:12px;font-weight:600;color:#334155;line-height:1.35;margin-top:2px;">' + roleLine + '</div>' : '') +
              (company ? '<div style="font-size:12px;font-weight:700;color:#0f172a;line-height:1.35;margin-top:2px;">' + company + '</div>' : '') +
            '</td>' +
            '<td style="width:2px;background-color:' + accent + ';padding:0;font-size:0;line-height:0;">&nbsp;</td>' +
            '<td style="vertical-align:middle;padding:4px 0 4px 18px;">' + contactRowsHtml + '</td>' +
          '</tr>' +
          discWrap(3) +
        '</table>';
      }

      if (tid === 'top-logo-stacked') {
        return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#1e293b;border-collapse:collapse;max-width:520px;">' +
          '<tr><td style="padding-bottom:10px;">' + renderLogoHtml(64) + '</td></tr>' +
          '<tr><td style="padding-bottom:8px;"><div style="width:48px;height:3px;background-color:' + accent + ';font-size:0;line-height:0;">&nbsp;</div></td></tr>' +
          '<tr><td>' +
            '<div style="font-size:16px;font-weight:700;color:#0f172a;line-height:1.25;">' + fullName + '</div>' +
            (roleLine ? '<div style="font-size:12.5px;font-weight:600;color:' + accent + ';line-height:1.35;margin-top:2px;">' + roleLine + '</div>' : '') +
            (company ? '<div style="font-size:12px;font-weight:700;color:#334155;line-height:1.35;margin-top:2px;">' + company + '</div>' : '') +
            contactRowsHtml +
          '</td></tr>' +
          discWrap(1) +
        '</table>';
      }

      if (tid === 'badge-pill') {
        return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#1e293b;border-collapse:collapse;max-width:580px;">' +
          '<tr>' +
            '<td style="vertical-align:top;padding:2px 16px 2px 0;width:72px;">' + renderLogoHtml(64) + '</td>' +
            '<td style="vertical-align:top;font-family:Arial,Helvetica,sans-serif;">' +
              '<div style="font-size:16px;font-weight:700;color:#0f172a;line-height:1.25;">' + fullName + '</div>' +
              (roleLine ? '<div style="margin-top:4px;"><span style="display:inline-block;padding:2px 8px;border-radius:4px;background-color:' + accent + ';color:#ffffff;font-size:11px;font-weight:700;line-height:1.3;">' + roleLine + '</span></div>' : '') +
              (company ? '<div style="font-size:12px;font-weight:700;color:#334155;line-height:1.4;margin-top:4px;">' + company + '</div>' : '') +
              contactRowsHtml +
            '</td>' +
          '</tr>' +
          discWrap(2) +
        '</table>';
      }

      if (tid === 'dark-slate-pro') {
        return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#1e293b;border-collapse:collapse;width:100%;max-width:560px;border:1px solid #cbd5e1;border-radius:8px;">' +
          '<tr><td style="background-color:#0f172a;padding:14px 18px;border-bottom:3px solid ' + accent + ';">' +
            '<table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>' +
              '<td style="vertical-align:middle;padding-right:14px;">' + renderLogoHtml(56, { whiteFrame: true }) + '</td>' +
              '<td style="vertical-align:middle;font-family:Arial,Helvetica,sans-serif;">' +
                '<div style="font-size:16px;font-weight:700;color:#ffffff;line-height:1.2;">' + fullName + '</div>' +
                (roleLine ? '<div style="font-size:12px;color:#cbd5e1;line-height:1.35;margin-top:2px;">' + roleLine + '</div>' : '') +
                (company ? '<div style="font-size:11.5px;font-weight:700;color:#93c5fd;line-height:1.35;margin-top:2px;">' + company + '</div>' : '') +
              '</td>' +
            '</tr></table>' +
          '</td></tr>' +
          '<tr><td style="background-color:#ffffff;padding:12px 18px;">' + contactRowsHtml + '</td></tr>' +
          (state.includeDisclaimer ? '<tr><td style="padding:0 18px 12px 18px;font-family:Arial,Helvetica,sans-serif;font-size:10px;line-height:1.45;color:#6c757d;">' + discText + '</td></tr>' : '') +
        '</table>';
      }

      if (tid === 'compact-inline') {
        return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#1e293b;border-collapse:collapse;max-width:600px;">' +
          '<tr>' +
            '<td style="vertical-align:middle;padding:2px 12px 2px 0;">' + renderLogoHtml(46) + '</td>' +
            '<td style="vertical-align:middle;font-family:Arial,Helvetica,sans-serif;">' +
              '<div style="font-size:14px;font-weight:700;color:#0f172a;line-height:1.3;">' +
                '<span style="color:' + accent + ';">' + fullName + '</span>' +
                (roleLine ? ' <span style="font-weight:400;color:#64748b;">&mdash; ' + roleLine + '</span>' : '') +
                (company ? ' <span style="font-weight:700;color:#0f172a;">(' + company + ')</span>' : '') +
              '</div>' +
              (inlineContacts ? '<div style="font-size:11.5px;line-height:1.45;color:#475569;margin-top:2px;">' + inlineContacts + '</div>' : '') +
              (address ? '<div style="font-size:11px;color:#64748b;margin-top:1px;">' + address + '</div>' : '') +
            '</td>' +
          '</tr>' +
          discWrap(2) +
        '</table>';
      }

      if (tid === 'left-stripe-box') {
        return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#1e293b;border-collapse:collapse;max-width:580px;border-left:4px solid ' + accent + ';background-color:#f8fafc;">' +
          '<tr>' +
            '<td style="vertical-align:top;padding:12px 14px 12px 16px;width:68px;">' + renderLogoHtml(60) + '</td>' +
            '<td style="vertical-align:top;padding:12px 18px 12px 0;font-family:Arial,Helvetica,sans-serif;">' +
              '<div style="font-size:15.5px;font-weight:700;color:' + accent + ';line-height:1.25;">' + fullName + '</div>' +
              (roleLine ? '<div style="font-size:12px;font-weight:600;color:#334155;line-height:1.35;margin-top:2px;">' + roleLine + '</div>' : '') +
              (company ? '<div style="font-size:12px;font-weight:700;color:#0f172a;line-height:1.35;margin-top:2px;">' + company + '</div>' : '') +
              contactRowsHtml +
            '</td>' +
          '</tr>' +
          discWrap(2) +
        '</table>';
      }

      if (tid === 'right-logo-editorial') {
        return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#1e293b;border-collapse:collapse;max-width:580px;">' +
          '<tr>' +
            '<td style="vertical-align:top;padding:2px 20px 2px 0;font-family:Arial,Helvetica,sans-serif;">' +
              '<div style="font-size:16px;font-weight:700;color:' + accent + ';line-height:1.25;">' + fullName + '</div>' +
              (roleLine ? '<div style="font-size:12.5px;font-weight:600;color:#334155;line-height:1.4;margin-top:2px;">' + roleLine + '</div>' : '') +
              (company ? '<div style="font-size:12px;font-weight:700;color:#0f172a;line-height:1.4;margin-top:2px;">' + company + '</div>' : '') +
              contactRowsHtml +
            '</td>' +
            '<td style="width:2px;background-color:' + accent + ';padding:0;font-size:0;line-height:0;">&nbsp;</td>' +
            '<td style="vertical-align:middle;padding:4px 0 4px 18px;">' + renderLogoHtml(72) + '</td>' +
          '</tr>' +
          discWrap(3) +
        '</table>';
      }

      if (tid === 'digital-card-cta') {
        var ctaBtn = cardUrl
          ? '<div style="margin-top:8px;"><a href="' + U.escapeHtml(cardUrl) + '" style="display:inline-block;padding:6px 12px;background-color:' + accent + ';color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:11.5px;font-weight:700;text-decoration:none;border-radius:5px;">' + (ep.cardSlug ? 'View Digital Business Card &rarr;' : 'Visit Website &rarr;') + '</a></div>'
          : '';
        return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#1e293b;border-collapse:collapse;max-width:600px;">' +
          '<tr>' +
            '<td style="vertical-align:top;padding:4px 16px 4px 0;width:76px;">' + renderLogoHtml(68) + '</td>' +
            '<td style="width:3px;background-color:' + accent + ';padding:0;font-size:0;line-height:0;">&nbsp;</td>' +
            '<td style="vertical-align:top;padding:2px 0 2px 16px;font-family:Arial,Helvetica,sans-serif;">' +
              '<div style="font-size:16px;font-weight:700;color:' + accent + ';line-height:1.25;">' + fullName + '</div>' +
              (roleLine ? '<div style="font-size:12.5px;font-weight:600;color:#334155;line-height:1.4;margin-top:2px;">' + roleLine + '</div>' : '') +
              (company ? '<div style="font-size:12px;font-weight:700;color:#111827;line-height:1.4;margin-top:3px;">' + company + '</div>' : '') +
              contactRowsHtml +
              ctaBtn +
            '</td>' +
          '</tr>' +
          discWrap(3) +
        '</table>';
      }

      // Default: 'classic-divider' (Classic Corporate with Company Logo)
      return '<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;color:#212529;border-collapse:collapse;max-width:600px;"><tr>' +
        '<td style="vertical-align:top;padding:4px 16px 4px 0;width:76px;">' + renderLogoHtml(68) + '</td>' +
        '<td style="width:3px;background-color:' + accent + ';padding:0;font-size:0;line-height:0;">&nbsp;</td>' +
        '<td style="vertical-align:top;padding:2px 0 2px 16px;font-family:Arial,Helvetica,sans-serif;">' +
          '<div style="font-size:16px;font-weight:700;color:' + accent + ';line-height:1.25;margin:0;">' + fullName + '</div>' +
          (roleLine ? '<div style="font-size:12.5px;font-weight:600;color:#334155;line-height:1.4;margin-top:2px;">' + roleLine + '</div>' : '') +
          (company ? '<div style="font-size:12px;font-weight:700;color:#111827;line-height:1.4;margin-top:3px;">' + company + '</div>' : '') +
          contactRowsHtml +
        '</td></tr>' + discWrap(3) + '</table>';
    }

    function updatePreview() {
      saveLocalPrefs();
      var box = container.querySelector('#sig-live-preview');
      if (box) box.innerHTML = buildHtml();
    }

    function renderAll() {
      saveLocalPrefs();
      var hasProfileLogo = Boolean(sanitizeSignatureImageUrl(ep.avatarUrl || ''));
      var activeLogoPreview = resolveActiveLogoUrl();

      container.innerHTML =
        '<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">' +
          '<form id="sig-form" class="lg:col-span-5 bg-white dark:bg-[#161b22] rounded-md border border-[#dee2e6] dark:border-slate-800 shadow-xs">' +
            '<div class="px-4 py-3 border-b border-[#dee2e6] dark:border-slate-800 flex items-center justify-between gap-2">' +
              '<div><h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Signature Details</h2><p class="text-xs text-slate-500 dark:text-slate-400">Table-safe layouts synced with your Company Logo.</p></div>' +
              '<button type="button" id="sig-reset" class="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap">' + U.iconSvg('rotate', 'w-3 h-3') + ' Sync Profile</button>' +
            '</div>' +
            '<div class="p-4 space-y-3">' +
              '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label><input type="text" id="sig-fullname" value="' + U.escapeHtml(state.fullName) + '" placeholder="Alex Morgan" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Job Title / Role</label><input type="text" id="sig-title" value="' + U.escapeHtml(state.jobTitle) + '" placeholder="Product Designer" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Department / Team</label><input type="text" id="sig-dept" value="' + U.escapeHtml(state.department) + '" placeholder="Design Systems" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
              '</div>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Company / Organization</label><input type="text" id="sig-comp" value="' + U.escapeHtml(state.company) + '" placeholder="Northstar Labs" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Website URL</label><input type="url" id="sig-web" value="' + U.escapeHtml(state.website) + '" placeholder="https://example.com" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
              '</div>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Contact Number</label><input type="text" id="sig-phone" value="' + U.escapeHtml(state.contactNumber) + '" placeholder="+1 555 014 8920" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
                '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label><input type="email" id="sig-email" value="' + U.escapeHtml(state.email) + '" placeholder="alex@example.com" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +
              '</div>' +
              '<div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Office / Location Address</label><input type="text" id="sig-addr" value="' + U.escapeHtml(state.address) + '" placeholder="Suite 400, 120 Market St" class="w-full px-3 py-2 text-sm rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" /></div>' +

              '<div class="pt-3 border-t border-[#dee2e6] dark:border-slate-800 space-y-3">' +
                '<div class="flex flex-wrap items-center justify-between gap-2">' +
                  '<span class="text-xs font-semibold text-slate-700 dark:text-slate-300">Company Logo Source</span>' +
                  '<div class="flex flex-wrap items-center gap-1">' +
                    [['profile', 'My Profile Logo'], ['custom', 'Custom / Upload'], ['initials', 'Monogram']].map(function (opt) {
                      var active = state.logoSource === opt[0];
                      return '<button type="button" data-sig-logosrc="' + opt[0] + '" class="px-2 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ' +
                        (active ? 'border-[#0054A6] bg-[#0054A6] text-white dark:border-blue-500 dark:bg-blue-600' : 'border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800') + '">' + opt[1] + '</button>';
                    }).join('') +
                  '</div>' +
                '</div>' +

                (state.logoSource === 'profile'
                  ? '<div class="flex items-center justify-between gap-3 p-2.5 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-[#dee2e6] dark:border-slate-800">' +
                      '<div class="flex items-center gap-2.5 min-w-0">' +
                        (hasProfileLogo
                          ? '<img src="' + U.escapeHtml(ep.avatarUrl) + '" alt="Company Logo" class="w-10 h-10 object-contain bg-white border border-slate-200 shrink-0 ' + (state.logoShape === 'circle' ? 'rounded-full' : (state.logoShape === 'square' ? 'rounded-xs' : 'rounded-md')) + '" />'
                          : '<div class="w-10 h-10 rounded-md bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-500 shrink-0">' + U.iconSvg('image', 'w-4 h-4') + '</div>') +
                        '<div class="min-w-0">' +
                          '<div class="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">' + (hasProfileLogo ? 'Synced with My Profile Company Logo' : 'No Company Logo in My Profile yet') + '</div>' +
                          '<div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">' + (hasProfileLogo ? 'Updates automatically when you change it in My Profile.' : 'Upload a Company Logo in My Profile or switch to Custom.') + '</div>' +
                        '</div>' +
                      '</div>' +
                      (!hasProfileLogo
                        ? '<button type="button" id="sig-goto-profile" class="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[#0054A6] text-white whitespace-nowrap shrink-0 cursor-pointer">My Profile</button>'
                        : '') +
                    '</div>'
                  : '') +

                (state.logoSource === 'custom'
                  ? '<div class="space-y-2">' +
                      '<div class="flex flex-wrap items-center gap-2">' +
                        '<input type="file" id="sig-logo-file" accept="image/png,image/jpeg,image/webp" class="hidden" />' +
                        '<button type="button" id="sig-upload-logo" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap">' + U.iconSvg('upload', 'w-3.5 h-3.5') + '<span>Upload Logo File</span></button>' +
                        '<span class="text-[11px] text-slate-500 dark:text-slate-400">or paste a hosted image URL below</span>' +
                      '</div>' +
                      '<input type="url" id="sig-logo" value="' + U.escapeHtml(state.customLogoUrl) + '" placeholder="https://example.com/company-logo.png" class="w-full px-3 py-2 text-xs font-mono rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white" />' +
                      (state.logoError ? '<div class="text-[11px] text-rose-600 dark:text-rose-400">' + U.escapeHtml(state.logoError) + '</div>' : '') +
                    '</div>'
                  : '') +

                '<div class="flex flex-wrap items-center justify-between gap-2">' +
                  '<span class="text-xs font-semibold text-slate-700 dark:text-slate-300">Logo Frame Shape</span>' +
                  '<div class="flex items-center gap-1">' +
                    [['rounded', 'Rounded'], ['circle', 'Circle'], ['square', 'Square']].map(function (sh) {
                      var active = state.logoShape === sh[0];
                      return '<button type="button" data-sig-shape="' + sh[0] + '" class="px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ' +
                        (active ? 'border-[#0054A6] bg-[#0054A6] text-white dark:border-blue-500 dark:bg-blue-600' : 'border-[#dee2e6] dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800') + '">' + sh[1] + '</button>';
                    }).join('') +
                  '</div>' +
                '</div>' +

                '<div class="flex flex-wrap items-center justify-between gap-2"><span class="text-xs font-semibold text-slate-700 dark:text-slate-300">Accent Color</span><div class="flex items-center gap-1.5">' +
                  ACCENTS.map(function (hex) {
                    var active = state.accentColor.toLowerCase() === hex.toLowerCase();
                    return '<button type="button" data-sig-accent="' + hex + '" class="w-6 h-6 rounded-md border-2 cursor-pointer ' + (active ? 'border-slate-900 dark:border-white scale-105' : 'border-transparent') + '" style="background-color:' + hex + '"></button>';
                  }).join('') +
                  '<input type="color" id="sig-accent-pick" value="' + U.escapeHtml(state.accentColor) + '" class="w-7 h-6 rounded border border-[#dee2e6] dark:border-slate-700 cursor-pointer" />' +
                '</div></div>' +

                '<label class="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"><input type="checkbox" id="sig-disc" ' + (state.includeDisclaimer ? 'checked' : '') + ' class="rounded border-slate-300 text-[#0054A6]" /> Include standard email confidentiality notice</label>' +
              '</div>' +
              '<div class="pt-2 flex items-center justify-between gap-3">' +
                '<button type="submit" class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0">' + U.iconSvg('save', 'w-3.5 h-3.5') + ' Save Signature Defaults</button>' +
                '<span id="sig-saved-msg" class="' + (state.savedNotice ? '' : 'hidden ') + 'text-xs font-medium text-emerald-600 dark:text-emerald-400">Saved to profile</span>' +
              '</div>' +
            '</div>' +
          '</form>' +

          '<div class="lg:col-span-7 space-y-4">' +
            '<div class="bg-white dark:bg-[#161b22] rounded-md border border-[#dee2e6] dark:border-slate-800 shadow-xs">' +
              '<div class="px-4 py-3 border-b border-[#dee2e6] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">' +
                '<div class="flex items-center gap-2">' + U.iconSvg('sparkles', 'w-4 h-4 text-[#0054A6] dark:text-blue-400') + '<h3 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Signature Layout Templates (' + SIGNATURE_TEMPLATES.length + ' Designs)</h3></div>' +
                '<span class="text-[11px] text-slate-500 dark:text-slate-400">Click any design to preview</span>' +
              '</div>' +
              '<div class="p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">' +
                SIGNATURE_TEMPLATES.map(function (tpl) {
                  var active = state.templateId === tpl.id;
                  return '<button type="button" data-sig-tpl="' + tpl.id + '" class="p-2.5 rounded-lg border text-left transition-colors cursor-pointer ' +
                    (active ? 'border-[#0054A6] bg-[#0054A6]/5 dark:border-blue-400 dark:bg-blue-500/10' : 'border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800') + '">' +
                    '<div class="flex items-center justify-between gap-1.5">' +
                      '<span class="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">' + U.escapeHtml(tpl.name) + '</span>' +
                      (active ? U.iconSvg('check', 'w-3.5 h-3.5 text-[#0054A6] dark:text-blue-400 shrink-0') : '') +
                    '</div>' +
                    '<div class="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">' + U.escapeHtml(tpl.desc) + '</div>' +
                  '</button>';
                }).join('') +
              '</div>' +
            '</div>' +

            '<div class="bg-white dark:bg-[#161b22] rounded-md border border-[#dee2e6] dark:border-slate-800 shadow-xs">' +
              '<div class="px-4 py-3 border-b border-[#dee2e6] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">' +
                '<div class="flex items-center gap-2">' + U.iconSvg('mail', 'w-4 h-4 text-[#0054A6] dark:text-blue-400') + '<h3 class="text-sm font-display font-semibold text-slate-900 dark:text-white">Email Client Preview</h3></div>' +
                '<div class="flex flex-wrap items-center gap-2">' +
                  '<button type="button" id="sig-copy-rich" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0">' + U.iconSvg('copy', 'w-3.5 h-3.5') + ' Copy for Gmail / Outlook</button>' +
                  '<button type="button" id="sig-copy-html" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-[#dee2e6] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0">' + U.iconSvg('code', 'w-3.5 h-3.5') + ' Copy HTML</button>' +
                  '<button type="button" id="sig-dl-html" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-[#dee2e6] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0">' + U.iconSvg('download', 'w-3.5 h-3.5') + ' .html</button>' +
                '</div>' +
              '</div>' +
              '<div class="p-4 bg-slate-50 dark:bg-slate-900/60"><div class="rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white overflow-hidden shadow-xs">' +
                '<div class="px-4 py-2.5 bg-slate-100 border-b border-slate-200 text-xs text-slate-600 flex items-center justify-between"><div><span class="font-semibold text-slate-800">Subject:</span> Partnership &amp; Project Update</div><span class="text-[11px] text-slate-400">Preview</span></div>' +
                '<div class="p-5 text-xs text-slate-600 space-y-4"><p>Hello,</p><p>Thank you for your note. Please find the updated materials attached below and let me know if you need anything else.</p><p>Best regards,</p><div id="sig-live-preview" class="pt-2 border-t border-slate-100 overflow-x-auto"></div></div>' +
              '</div>' +
              (activeLogoPreview.indexOf('data:') === 0
                ? '<p class="text-[11px] text-slate-500 dark:text-slate-400 mt-2">Using your embedded Company Logo. If Gmail web strips embedded images when pasting, switch Logo Source to <strong>Custom / Upload</strong> and paste a public <code class="font-mono">https://</code> logo URL.</p>'
                : '') +
              '</div>' +
            '</div>' +
            '<div class="bg-white dark:bg-[#161b22] rounded-md border border-[#dee2e6] dark:border-slate-800 p-4 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">' +
              '<div class="font-semibold text-slate-800 dark:text-slate-200">How to install in Gmail or Outlook</div>' +
              '<ol class="list-decimal list-inside space-y-1"><li>Click <strong class="text-slate-800 dark:text-slate-200">Copy for Gmail / Outlook</strong> above.</li><li>In <strong class="text-slate-800 dark:text-slate-200">Gmail</strong>: Settings → See all settings → Signature → Create new → Paste (<code class="font-mono">Ctrl+V</code> / <code class="font-mono">Cmd+V</code>) → Save Changes.</li><li>In <strong class="text-slate-800 dark:text-slate-200">Outlook</strong>: Settings → Mail → Compose and reply → Email signature → Paste → Save.</li></ol>' +
            '</div>' +
          '</div>' +
        '</div>';

      updatePreview();

      function bindSig(id, prop) {
        var el = container.querySelector('#' + id);
        if (!el) return;
        el.addEventListener('input', function (e) {
          state[prop] = e.target.value;
          updatePreview();
        });
      }
      bindSig('sig-fullname', 'fullName');
      bindSig('sig-title', 'jobTitle');
      bindSig('sig-dept', 'department');
      bindSig('sig-comp', 'company');
      bindSig('sig-web', 'website');
      bindSig('sig-phone', 'contactNumber');
      bindSig('sig-email', 'email');
      bindSig('sig-addr', 'address');
      bindSig('sig-logo', 'customLogoUrl');

      container.querySelectorAll('[data-sig-tpl]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.templateId = btn.getAttribute('data-sig-tpl') || 'classic-divider';
          renderAll();
        });
      });

      container.querySelectorAll('[data-sig-logosrc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.logoSource = btn.getAttribute('data-sig-logosrc') || 'profile';
          state.logoError = '';
          renderAll();
        });
      });

      container.querySelectorAll('[data-sig-shape]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.logoShape = btn.getAttribute('data-sig-shape') || 'rounded';
          renderAll();
        });
      });

      var gotoProfBtn = container.querySelector('#sig-goto-profile');
      if (gotoProfBtn) {
        gotoProfBtn.addEventListener('click', function () { app.selectTool('profile'); });
      }

      var sigLogoFile = container.querySelector('#sig-logo-file');
      var sigUploadBtn = container.querySelector('#sig-upload-logo');
      if (sigUploadBtn && sigLogoFile) {
        sigUploadBtn.addEventListener('click', function () { sigLogoFile.click(); });
        sigLogoFile.addEventListener('change', async function () {
          var f = sigLogoFile.files && sigLogoFile.files[0];
          if (!f) return;
          state.logoError = '';
          try {
            state.customLogoUrl = await U.compressLogoFile(f);
            state.logoSource = 'custom';
            renderAll();
          } catch (err) {
            state.logoError = err.message || 'Unable to read logo image.';
            renderAll();
          } finally {
            sigLogoFile.value = '';
          }
        });
      }

      container.querySelectorAll('[data-sig-accent]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.accentColor = btn.getAttribute('data-sig-accent');
          renderAll();
        });
      });
      container.querySelector('#sig-accent-pick').addEventListener('input', function (e) {
        state.accentColor = e.target.value;
        updatePreview();
      });
      container.querySelector('#sig-disc').addEventListener('change', function (e) {
        state.includeDisclaimer = e.target.checked;
        updatePreview();
      });
      container.querySelector('#sig-reset').addEventListener('click', function () {
        state.fullName = ep.fullName || '';
        state.jobTitle = ep.jobTitle || '';
        state.department = ep.department || '';
        state.contactNumber = ep.mobilePhone || ep.workPhone || '';
        state.email = ep.email || '';
        state.company = ep.company || '';
        state.address = ep.officeLocation || '';
        state.website = ep.website || '';
        state.logoSource = 'profile';
        state.accentColor = ep.accentColor || '#0054A6';
        renderAll();
      });

      function payloadForSave() {
        return {
          fullName: state.fullName,
          jobTitle: state.jobTitle,
          department: state.department,
          contactNumber: state.contactNumber,
          email: state.email,
          company: state.company,
          address: state.address,
        };
      }

      container.querySelector('#sig-form').addEventListener('submit', async function (ev) {
        ev.preventDefault();
        saveLocalPrefs();
        await app.saveSignature(payloadForSave());
        var n = container.querySelector('#sig-saved-msg');
        if (n) { n.classList.remove('hidden'); setTimeout(function () { n.classList.add('hidden'); }, 1800); }
      });

      var copyRichBtn = container.querySelector('#sig-copy-rich');
      copyRichBtn.addEventListener('click', async function () {
        app.saveSignature(payloadForSave());
        var html = buildHtml();
        try {
          if (typeof ClipboardItem !== 'undefined' && navigator.clipboard && navigator.clipboard.write) {
            var plain = [state.fullName || 'Your Name', [state.jobTitle, state.department].filter(Boolean).join(' · '), state.company, state.contactNumber, state.email, state.website, state.address].filter(Boolean).join('\n');
            await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }) })]);
          } else {
            await U.copyText(html);
          }
        } catch (e) {
          await U.copyText(html);
        }
        copyRichBtn.innerHTML = U.iconSvg('check', 'w-3.5 h-3.5') + ' Copied Signature';
        setTimeout(function () { if (document.body.contains(copyRichBtn)) copyRichBtn.innerHTML = U.iconSvg('copy', 'w-3.5 h-3.5') + ' Copy for Gmail / Outlook'; }, 2000);
        app.recordSignatureExport('Copied Email Signature', (state.fullName || 'Custom') + ' · ' + state.templateId);
      });

      var copyHtmlBtn = container.querySelector('#sig-copy-html');
      copyHtmlBtn.addEventListener('click', async function () {
        app.saveSignature(payloadForSave());
        await U.copyText(buildHtml());
        copyHtmlBtn.innerHTML = U.iconSvg('check', 'w-3.5 h-3.5 text-emerald-600') + ' Copied HTML';
        setTimeout(function () { if (document.body.contains(copyHtmlBtn)) copyHtmlBtn.innerHTML = U.iconSvg('code', 'w-3.5 h-3.5') + ' Copy HTML'; }, 1800);
        app.recordSignatureExport('Copied Signature HTML', (state.fullName || 'Custom') + ' · ' + state.templateId);
      });

      container.querySelector('#sig-dl-html').addEventListener('click', function () {
        app.saveSignature(payloadForSave());
        var doc = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + U.escapeHtml(state.fullName || 'Email') + ' Signature</title></head><body style="margin:24px;background:#ffffff;">' + buildHtml() + '</body></html>';
        var blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = (state.fullName || 'email').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-signature.html';
        a.click();
        URL.revokeObjectURL(url);
        app.recordSignatureExport('Downloaded Signature HTML', (state.fullName || 'Custom') + ' · ' + state.templateId);
      });
    }

    renderAll();
  }

  global.ArJenToolViews = {
    renderDigitalCardView: renderDigitalCardView,
    renderQrGeneratorView: renderQrGeneratorView,
    renderUrlShortenerView: renderUrlShortenerView,
    renderEmailSignatureView: renderEmailSignatureView,
  };
})(window);
