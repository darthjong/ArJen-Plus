(function (global) {
  'use strict';

  function renderCardPreviewHtml(data, opts) {
    var U = global.ArJenUtils;
    var options = opts || {};
    var fitViewport = Boolean(options.fitViewport);
    var showShare = Boolean(options.showShare);
    var theme = U.getCardThemeSpec(data.cardTheme);
    var accent = data.accentColor || theme.accentColor;
    var displayName = String(data.fullName || '').trim() || 'Your Name';
    var displayTitle = String(data.jobTitle || '').trim() || 'Role or Title';
    var orgLine = [String(data.department || '').trim(), String(data.company || '').trim()]
      .filter(Boolean)
      .join(' · ');
    var avatarSrc = String(data.avatarUrl || '').trim();

    var primaryPhone = String(data.mobilePhone || '').trim() || String(data.workPhone || '').trim();
    var cleanPhoneHref = primaryPhone ? 'tel:' + U.sanitizePhoneForHref(primaryPhone) : '';
    var cleanEmailHref = String(data.email || '').trim() ? 'mailto:' + String(data.email || '').trim() : '';
    var cleanWebsiteHref = String(data.website || '').trim() ? U.sanitizeHttpUrl(data.website) : '';
    var cleanLinkedinHref = String(data.linkedinUrl || '').trim() ? U.sanitizeHttpUrl(data.linkedinUrl) : '';
    var cleanFacebookHref = String(data.facebookUrl || '').trim() ? U.sanitizeHttpUrl(data.facebookUrl) : '';
    var whatsappDigits = String(data.whatsappNumber || '').replace(/\D/g, '');
    var cleanWhatsappHref = whatsappDigits ? 'https://wa.me/' + whatsappDigits : '';
    var cleanViberHref = U.buildViberAddUri(data.viberNumber);

    var contactItems = [];
    if (String(data.mobilePhone || '').trim()) {
      contactItems.push({
        key: 'mobile',
        label: 'Mobile',
        value: String(data.mobilePhone).trim(),
        href: 'tel:' + U.sanitizePhoneForHref(data.mobilePhone),
        icon: 'phone',
      });
    }
    if (String(data.workPhone || '').trim()) {
      contactItems.push({
        key: 'work',
        label: 'Direct Line',
        value: String(data.workPhone).trim(),
        href: 'tel:' + U.sanitizePhoneForHref(data.workPhone),
        icon: 'phone',
      });
    }
    if (cleanViberHref) {
      contactItems.push({
        key: 'viber',
        label: 'Viber',
        value: String(data.viberNumber || '').trim(),
        href: cleanViberHref,
        icon: 'message',
      });
    }
    if (cleanWhatsappHref) {
      contactItems.push({
        key: 'whatsapp',
        label: 'WhatsApp',
        value: String(data.whatsappNumber || '').trim(),
        href: cleanWhatsappHref,
        icon: 'message',
        external: true,
      });
    }
    if (String(data.email || '').trim()) {
      contactItems.push({
        key: 'email',
        label: 'Email',
        value: String(data.email).trim(),
        href: cleanEmailHref,
        icon: 'mail',
        fullWidth: true,
      });
    }
    if (cleanWebsiteHref) {
      contactItems.push({
        key: 'website',
        label: 'Website',
        value: String(data.website).trim().replace(/^https?:\/\//i, ''),
        href: cleanWebsiteHref,
        icon: 'globe',
        external: true,
      });
    }
    if (String(data.officeLocation || '').trim()) {
      contactItems.push({
        key: 'office',
        label: 'Location',
        value: String(data.officeLocation).trim(),
        icon: 'map-pin',
        fullWidth: true,
      });
    }
    if (cleanLinkedinHref) {
      contactItems.push({
        key: 'linkedin',
        label: 'LinkedIn',
        value: String(data.linkedinUrl).trim().replace(/^https?:\/\/(www\.)?/i, ''),
        href: cleanLinkedinHref,
        icon: 'external',
        external: true,
      });
    }
    if (cleanFacebookHref) {
      contactItems.push({
        key: 'facebook',
        label: 'Facebook',
        value: String(data.facebookUrl).trim().replace(/^https?:\/\/(www\.)?/i, ''),
        href: cleanFacebookHref,
        icon: 'external',
        external: true,
      });
    }

    if (fitViewport) {
      var compactItems = contactItems.filter(function (it) { return !it.fullWidth; });
      if (compactItems.length % 2 === 1) {
        var webItem = compactItems.find(function (it) { return it.key === 'website'; });
        if (webItem) webItem.fullWidth = true;
        else compactItems[compactItems.length - 1].fullWidth = true;
      }
    }

    var cardClass = fitViewport
      ? 'w-full max-w-[400px] sm:max-w-[460px] mx-auto bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-md overflow-hidden flex flex-col'
      : 'w-full max-w-[390px] mx-auto bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-md overflow-hidden';

    var headerHeight = fitViewport ? 'h-[340px] sm:h-[350px] md:h-[360px]' : 'h-[350px]';
    var bodyPad = fitViewport
      ? 'px-4 pb-3.5 sm:px-6 sm:pb-5 -mt-9 sm:-mt-11 flex-1 min-h-0 flex flex-col justify-between'
      : 'px-6 pb-6 -mt-12';

    var avatarBoxClass = fitViewport ? 'w-16 h-16 sm:w-20 sm:h-20' : 'w-24 h-24';

    var contactsHtml = '';
    if (contactItems.length > 0) {
      if (fitViewport) {
        contactsHtml = '<div class="mt-2 pt-2 sm:mt-3 sm:pt-3 border-t border-slate-100 grid grid-cols-2 gap-x-2.5 gap-y-2 min-w-0">' +
          contactItems.map(function (item) {
            var spanClass = item.fullWidth ? 'col-span-2 min-w-0' : 'col-span-1 min-w-0';
            var inner = '<div class="flex items-start gap-2 min-w-0">' +
              '<div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 bg-slate-100" style="color:' + U.escapeHtml(accent) + '">' +
                U.iconSvg(item.icon, 'w-3.5 h-3.5 sm:w-4 sm:h-4') +
              '</div>' +
              '<div class="min-w-0 flex-1">' +
                '<div class="text-[10px] sm:text-[11px] font-medium text-slate-400 leading-none">' + U.escapeHtml(item.label) + '</div>' +
                '<div title="' + U.escapeHtml(item.value) + '" class="text-[11px] sm:text-xs font-medium text-slate-800 leading-snug mt-0.5 ' + (item.key === 'office' ? 'line-clamp-2 break-words' : 'truncate') + '">' + U.escapeHtml(item.value) + '</div>' +
              '</div>' +
            '</div>';
            if (!item.href) return '<div class="' + spanClass + '">' + inner + '</div>';
            return '<a href="' + U.escapeHtml(item.href) + '"' + (item.external ? ' target="_blank" rel="noopener noreferrer"' : '') + ' class="' + spanClass + ' block hover:bg-slate-50/90 rounded-lg p-1 -m-1 transition-colors">' + inner + '</a>';
          }).join('') +
        '</div>';
      } else {
        contactsHtml = '<div class="mt-4 pt-3 border-t border-slate-100 divide-y divide-slate-100">' +
          contactItems.map(function (item) {
            var inner = '<div class="flex items-start gap-3 py-2.5">' +
              '<div class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-slate-100" style="color:' + U.escapeHtml(accent) + '">' +
                U.iconSvg(item.icon, 'w-4 h-4') +
              '</div>' +
              '<div class="min-w-0 flex-1">' +
                '<div class="text-[11px] font-medium text-slate-400">' + U.escapeHtml(item.label) + '</div>' +
                '<div class="text-xs font-medium text-slate-800 break-words leading-snug mt-0.5">' + U.escapeHtml(item.value) + '</div>' +
              '</div>' +
            '</div>';
            if (!item.href) return '<div>' + inner + '</div>';
            return '<a href="' + U.escapeHtml(item.href) + '"' + (item.external ? ' target="_blank" rel="noopener noreferrer"' : '') + ' class="block hover:bg-slate-50/90 -mx-2 px-2 rounded-lg transition-colors">' + inner + '</a>';
          }).join('') +
        '</div>';
      }
    }

    return '<div class="' + cardClass + '">' +
      '<div class="relative w-full shrink-0 overflow-hidden ' + headerHeight + '" style="background:' + U.escapeHtml(theme.headerGradient) + '">' +
        '<div data-card-banner-box class="absolute inset-0 overflow-hidden" style="background:' + U.escapeHtml(theme.headerGradient) + '">' +
          '<canvas data-card-banner-canvas aria-hidden="true" class="w-full h-full block select-none"></canvas>' +
          '<div class="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/15 pointer-events-none" aria-hidden="true"></div>' +
        '</div>' +
        '<svg viewBox="0 0 400 48" preserveAspectRatio="none" class="absolute bottom-0 left-0 z-10 pointer-events-none w-full text-white fill-current block ' + (fitViewport ? 'h-8 sm:h-10' : 'h-10') + '" aria-hidden="true">' +
          '<path d="M0,48 L0,18 Q130,52 260,22 T400,14 L400,48 Z" />' +
        '</svg>' +
      '</div>' +
      '<div class="relative z-10 min-w-0 ' + bodyPad + '">' +
        '<div class="min-w-0">' +
          '<div class="flex items-end justify-between gap-3">' +
            '<div class="' + avatarBoxClass + ' rounded-full border-4 border-white shadow-sm flex items-center justify-center shrink-0 overflow-hidden" style="background-color:' + (avatarSrc ? '#ffffff' : U.escapeHtml(accent)) + '">' +
              (avatarSrc
                ? '<img src="' + U.escapeHtml(avatarSrc) + '" alt="' + U.escapeHtml(displayName) + '" referrerpolicy="no-referrer" class="w-full h-full object-contain block" draggable="false" />'
                : '<span class="font-display font-bold text-white tracking-tight ' + (fitViewport ? 'text-lg sm:text-xl' : 'text-2xl') + '">' + U.escapeHtml(U.getInitials(displayName)) + '</span>') +
            '</div>' +
            (showShare
              ? '<button type="button" data-action="open-card-share" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors mb-1 whitespace-nowrap shrink-0 cursor-pointer">' +
                  U.iconSvg('share', 'w-3.5 h-3.5') +
                  '<span>Share</span>' +
                '</button>'
              : '') +
          '</div>' +
          '<div class="' + (fitViewport ? 'mt-2 sm:mt-3 space-y-0.5 min-w-0' : 'mt-3.5 space-y-1 min-w-0') + '">' +
            '<h2 class="font-display font-bold tracking-tight text-slate-900 leading-tight truncate ' + (fitViewport ? 'text-lg sm:text-xl' : 'text-xl') + '">' + U.escapeHtml(displayName) + '</h2>' +
            '<p class="font-semibold truncate ' + (fitViewport ? 'text-xs sm:text-sm' : 'text-sm') + '" style="color:' + U.escapeHtml(accent) + '">' + U.escapeHtml(displayTitle) + '</p>' +
            (orgLine
              ? '<div class="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-600 min-w-0">' +
                  U.iconSvg('building', 'w-3.5 h-3.5 text-slate-400 shrink-0') +
                  '<span class="truncate">' + U.escapeHtml(orgLine) + '</span>' +
                '</div>'
              : '') +
          '</div>' +
          (String(data.bio || '').trim()
            ? '<p class="' + (fitViewport ? 'mt-1.5 sm:mt-2 text-[11px] sm:text-xs text-slate-600 leading-snug line-clamp-2' : 'mt-3 text-xs text-slate-600 leading-relaxed') + '">' + U.escapeHtml(String(data.bio).trim()) + '</p>'
            : '') +
        '</div>' +
        '<div class="grid grid-cols-3 gap-2 border-t border-slate-100 shrink-0 ' + (fitViewport ? 'mt-2.5 pt-2 sm:mt-3.5 sm:pt-3' : 'mt-5 pt-4') + '">' +
          '<a href="' + (cleanPhoneHref ? U.escapeHtml(cleanPhoneHref) : '#') + '"' + (!cleanPhoneHref ? ' aria-disabled="true" onclick="return false"' : '') + ' class="flex flex-col items-center gap-1 rounded-lg transition-colors ' + (fitViewport ? 'py-1 sm:py-1.5' : 'py-2 gap-1.5') + ' ' + (cleanPhoneHref ? 'hover:bg-slate-50 text-slate-800' : 'opacity-40 cursor-not-allowed text-slate-400') + '">' +
            '<span class="' + (fitViewport ? 'w-8 h-8 sm:w-9 sm:h-9' : 'w-9 h-9') + ' rounded-full flex items-center justify-center text-white" style="background-color:' + U.escapeHtml(accent) + '">' + U.iconSvg('phone', 'w-4 h-4') + '</span>' +
            '<span class="text-[11px] font-medium whitespace-nowrap">Call</span>' +
          '</a>' +
          '<a href="' + (cleanEmailHref ? U.escapeHtml(cleanEmailHref) : '#') + '"' + (!cleanEmailHref ? ' aria-disabled="true" onclick="return false"' : '') + ' class="flex flex-col items-center gap-1 rounded-lg transition-colors ' + (fitViewport ? 'py-1 sm:py-1.5' : 'py-2 gap-1.5') + ' ' + (cleanEmailHref ? 'hover:bg-slate-50 text-slate-800' : 'opacity-40 cursor-not-allowed text-slate-400') + '">' +
            '<span class="' + (fitViewport ? 'w-8 h-8 sm:w-9 sm:h-9' : 'w-9 h-9') + ' rounded-full flex items-center justify-center text-white" style="background-color:' + U.escapeHtml(accent) + '">' + U.iconSvg('mail', 'w-4 h-4') + '</span>' +
            '<span class="text-[11px] font-medium whitespace-nowrap">Email</span>' +
          '</a>' +
          '<a href="' + (cleanWebsiteHref ? U.escapeHtml(cleanWebsiteHref) : '#') + '"' + (cleanWebsiteHref ? ' target="_blank" rel="noopener noreferrer"' : ' aria-disabled="true" onclick="return false"') + ' class="flex flex-col items-center gap-1 rounded-lg transition-colors ' + (fitViewport ? 'py-1 sm:py-1.5' : 'py-2 gap-1.5') + ' ' + (cleanWebsiteHref ? 'hover:bg-slate-50 text-slate-800' : 'opacity-40 cursor-not-allowed text-slate-400') + '">' +
            '<span class="' + (fitViewport ? 'w-8 h-8 sm:w-9 sm:h-9' : 'w-9 h-9') + ' rounded-full flex items-center justify-center text-white" style="background-color:' + U.escapeHtml(accent) + '">' + U.iconSvg('globe', 'w-4 h-4') + '</span>' +
            '<span class="text-[11px] font-medium whitespace-nowrap">Web</span>' +
          '</a>' +
        '</div>' +
        contactsHtml +
      '</div>' +
    '</div>';
  }

  function mountCardPreviewEffects(rootEl, data) {
    if (!rootEl || !global.ArJenEffects) return function () {};
    var box = rootEl.querySelector('[data-card-banner-box]');
    var canvas = rootEl.querySelector('[data-card-banner-canvas]');
    if (!box || !canvas) return function () {};
    var bannerSrc = global.ArJenUtils.resolveCardBannerImage(data.bannerUrl);
    return global.ArJenEffects.mountBannerEffect(box, canvas, {
      imageSrc: bannerSrc || null,
      bannerPosition: data.bannerPosition,
      animationEffect: data.bannerAnimation,
      cardTheme: data.cardTheme,
      accentColor: data.accentColor,
    });
  }

  function openShareCardModal(card, initialOption, onExported) {
    var U = global.ArJenUtils;
    var existing = document.getElementById('arjen-share-modal');
    if (existing) existing.remove();

    var selected = initialOption || 'link';
    var themeSpec = U.getCardThemeSpec(card.cardTheme);
    var qrForeground = card.accentColor || themeSpec.accentColor || '#0054A6';
    var shareUrl = U.getPublicCardUrl(card.cardSlug);
    var vcardPayload = U.buildEmployeeVCard(card);
    var viberAddUri = U.buildViberAddUri(U.resolveCardViberNumber(card));

    var overlay = document.createElement('div');
    overlay.id = 'arjen-share-modal';
    overlay.className = 'fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Share Digital Business Card');
    document.body.appendChild(overlay);

    function getActiveConfig() {
      if (selected === 'phone') {
        var phoneSummary = String(card.mobilePhone || '').trim() || String(card.workPhone || '').trim() || String(card.email || '').trim();
        return {
          title: 'QR to Save Contact to Phone',
          description: 'Scanning adds this contact number and details directly into iOS or Android Contacts without needing internet access.',
          payload: vcardPayload,
          previewValue: phoneSummary ? (card.fullName || 'Contact') + ' · ' + phoneSummary : (card.fullName || 'Contact') + ' (vCard)',
          copyLabel: 'Copy vCard',
          fileSuffix: 'contact-qr',
          exportLabel: 'Save to Phone (vCard)',
          unavailableMessage: '',
        };
      }
      if (selected === 'viber') {
        return {
          title: 'QR to Save Contact to Viber',
          description: 'Scanning opens Viber and adds this number directly as a Viber contact.',
          payload: viberAddUri,
          previewValue: viberAddUri,
          copyLabel: 'Copy Viber Link',
          fileSuffix: 'viber-qr',
          exportLabel: 'Save to Viber',
          unavailableMessage: 'Add a Viber or mobile phone number to this profile to generate a Viber QR code.',
        };
      }
      return {
        title: 'QR for Profile Link',
        description: 'Scanning opens this interactive digital business card in any mobile browser.',
        payload: shareUrl,
        previewValue: shareUrl,
        copyLabel: 'Copy Link',
        fileSuffix: 'profile-qr',
        exportLabel: 'Profile Link',
        unavailableMessage: '',
      };
    }

    function cleanup() {
      window.removeEventListener('keydown', onKeyDown);
      overlay.remove();
    }

    function onKeyDown(ev) {
      if (ev.key === 'Escape') cleanup();
    }
    window.addEventListener('keydown', onKeyDown);

    overlay.addEventListener('click', function (ev) {
      if (ev.target === overlay) cleanup();
    });

    function renderModal() {
      var cfg = getActiveConfig();
      var options = [
        { id: 'link', label: 'Profile Link', hint: 'Card URL', icon: 'qr-code' },
        { id: 'phone', label: 'Save to Phone', hint: 'Phone Contacts', icon: 'smartphone' },
        { id: 'viber', label: 'Save to Viber', hint: 'Direct Viber Add', icon: 'message' },
      ];

      overlay.innerHTML =
        '<div class="w-full max-w-md bg-white dark:bg-[#161b22] border border-[#dee2e6] dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">' +
          '<div class="px-5 py-4 border-b border-[#dee2e6] dark:border-slate-800 flex items-center justify-between gap-3">' +
            '<div class="min-w-0">' +
              '<h2 class="text-sm font-display font-semibold text-slate-900 dark:text-white truncate">' +
                'Share ' + U.escapeHtml(card.fullName ? card.fullName + '\'s Card' : 'Digital Card') +
              '</h2>' +
              '<p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Choose how recipients scan and save this contact.</p>' +
            '</div>' +
            '<button type="button" data-share-close class="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer" aria-label="Close share dialog">' +
              U.iconSvg('x', 'w-4 h-4') +
            '</button>' +
          '</div>' +
          '<div class="p-5 space-y-4">' +
            '<div class="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg" role="tablist">' +
              options.map(function (opt) {
                var active = selected === opt.id;
                return '<button type="button" data-share-tab="' + opt.id + '" class="flex flex-col items-center justify-center gap-0.5 px-2 py-2 rounded-md text-center transition-colors cursor-pointer ' +
                  (active ? 'bg-white dark:bg-[#1e2631] text-[#0054A6] dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200') + '">' +
                  U.iconSvg(opt.icon, 'w-4 h-4 shrink-0') +
                  '<span class="text-xs font-semibold whitespace-nowrap">' + opt.label + '</span>' +
                  '<span class="text-[11px] opacity-75 whitespace-nowrap">' + opt.hint + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
            '<div class="flex flex-col items-center text-center space-y-2.5 py-2">' +
              (cfg.payload
                ? '<div class="p-3 bg-white rounded-xl border border-[#dee2e6] shadow-xs"><canvas id="arjen-share-qr-canvas" class="w-[216px] h-[216px] block"></canvas></div>'
                : '<div class="w-full py-10 px-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400">' + U.escapeHtml(cfg.unavailableMessage) + '</div>') +
              '<div class="space-y-1 max-w-sm">' +
                '<div class="text-xs font-semibold text-slate-900 dark:text-white">' + U.escapeHtml(cfg.title) + '</div>' +
                '<p class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">' + U.escapeHtml(cfg.description) + '</p>' +
              '</div>' +
            '</div>' +
            (cfg.payload
              ? '<div class="flex gap-2">' +
                  '<input type="text" readonly value="' + U.escapeHtml(cfg.previewValue) + '" class="flex-1 min-w-0 px-3 py-2 text-xs font-mono rounded-md border border-[#dee2e6] dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200" />' +
                  '<button type="button" data-share-copy class="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-[#dee2e6] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer">' +
                    U.iconSvg('copy', 'w-3.5 h-3.5') + '<span>' + U.escapeHtml(cfg.copyLabel) + '</span>' +
                  '</button>' +
                '</div>' +
                '<div class="flex flex-wrap items-center gap-2 pt-1 border-t border-[#dee2e6] dark:border-slate-800">' +
                  '<button type="button" data-share-png class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-[#0054A6] hover:bg-[#004488] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">' +
                    U.iconSvg('download', 'w-3.5 h-3.5') + '<span>Download PNG</span>' +
                  '</button>' +
                  '<button type="button" data-share-svg class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer">' +
                    U.iconSvg('download', 'w-3.5 h-3.5') + '<span>Download SVG</span>' +
                  '</button>' +
                  (selected === 'phone'
                    ? '<button type="button" data-share-vcf class="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer">' +
                        U.iconSvg('smartphone', 'w-3.5 h-3.5') + '<span>Save .vcf Contact Directly</span>' +
                      '</button>'
                    : '') +
                  (selected === 'viber' && viberAddUri
                    ? '<a href="' + U.escapeHtml(viberAddUri) + '" class="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-[#dee2e6] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap">' +
                        U.iconSvg('external', 'w-3.5 h-3.5') + '<span>Open in Viber</span>' +
                      '</a>'
                    : '') +
                '</div>'
              : '') +
          '</div>' +
        '</div>';

      overlay.querySelector('[data-share-close]').addEventListener('click', cleanup);
      overlay.querySelectorAll('[data-share-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selected = btn.getAttribute('data-share-tab');
          renderModal();
        });
      });

      var qrCanvas = overlay.querySelector('#arjen-share-qr-canvas');
      if (qrCanvas && cfg.payload) {
        U.drawBrandedCardQrToCanvas(qrCanvas, cfg.payload, qrForeground, 260);
      }

      var copyBtn = overlay.querySelector('[data-share-copy]');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          U.copyText(cfg.payload).then(function () {
            copyBtn.innerHTML = U.iconSvg('check', 'w-3.5 h-3.5 text-emerald-600') + '<span>Copied</span>';
            setTimeout(function () {
              if (document.body.contains(copyBtn)) {
                copyBtn.innerHTML = U.iconSvg('copy', 'w-3.5 h-3.5') + '<span>' + U.escapeHtml(cfg.copyLabel) + '</span>';
              }
            }, 1800);
          });
        });
      }

      var pngBtn = overlay.querySelector('[data-share-png]');
      if (pngBtn) {
        pngBtn.addEventListener('click', async function () {
          var off = document.createElement('canvas');
          await U.drawBrandedCardQrToCanvas(off, cfg.payload, qrForeground, 1024);
          var link = document.createElement('a');
          link.download = (card.cardSlug || 'arjen-card') + '-' + cfg.fileSuffix + '.png';
          link.href = off.toDataURL('image/png');
          link.click();
          if (onExported) onExported('Shared Card QR (' + (card.fullName || card.cardSlug) + ')', cfg.exportLabel + ' · 1024px PNG');
        });
      }

      var svgBtn = overlay.querySelector('[data-share-svg]');
      if (svgBtn) {
        svgBtn.addEventListener('click', async function () {
          var svgString = await U.buildBrandedCardQrSvg(cfg.payload, qrForeground);
          var blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
          var url = URL.createObjectURL(blob);
          var link = document.createElement('a');
          link.download = (card.cardSlug || 'arjen-card') + '-' + cfg.fileSuffix + '.svg';
          link.href = url;
          link.click();
          URL.revokeObjectURL(url);
          if (onExported) onExported('Shared Card QR (' + (card.fullName || card.cardSlug) + ')', cfg.exportLabel + ' · Vector SVG');
        });
      }

      var vcfBtn = overlay.querySelector('[data-share-vcf]');
      if (vcfBtn) {
        vcfBtn.addEventListener('click', function () {
          U.downloadEmployeeVCard(card, card.cardSlug);
          if (onExported) onExported('Downloaded Card Contact (' + (card.fullName || card.cardSlug) + ')', 'vCard (.vcf)');
        });
      }
    }

    renderModal();
  }

  global.ArJenCardUI = {
    renderCardPreviewHtml: renderCardPreviewHtml,
    mountCardPreviewEffects: mountCardPreviewEffects,
    openShareCardModal: openShareCardModal,
  };
})(window);
