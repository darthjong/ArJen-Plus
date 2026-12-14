(function (global) {
  'use strict';

  var DEFAULT_CARD_BANNER_URL = '/assets/default-card-banner.jpg';

  var CARD_THEMES = [
    // Corporate & Executive (6)
    { id: 'classic-blue', name: 'ArJen Blue', category: 'Corporate', accentColor: '#0054A6', headerGradient: 'linear-gradient(135deg, #0054A6 0%, #0D6EFD 100%)', bgTop: '#04152d', bgMid: '#082957', bgBottom: '#051c3d', lineRgb: '186, 230, 253', waveRgb: '0, 116, 217', suggestedAnim: 'slice-kenburns' },
    { id: 'deep-navy', name: 'Executive Navy', category: 'Corporate', accentColor: '#002B5C', headerGradient: 'linear-gradient(135deg, #001B3A 0%, #003876 100%)', bgTop: '#030d1e', bgMid: '#071c3d', bgBottom: '#04122a', lineRgb: '147, 197, 253', waveRgb: '37, 99, 235', suggestedAnim: 'zoom-pan' },
    { id: 'emerald-corporate', name: 'Emerald Teal', category: 'Corporate', accentColor: '#0F766E', headerGradient: 'linear-gradient(135deg, #0F5E59 0%, #0F766E 100%)', bgTop: '#041a1a', bgMid: '#0a3330', bgBottom: '#04201f', lineRgb: '153, 246, 228', waveRgb: '15, 118, 110', suggestedAnim: 'wave-ripple' },
    { id: 'slate-minimal', name: 'Obsidian Slate', category: 'Corporate', accentColor: '#1E293B', headerGradient: 'linear-gradient(135deg, #0F172A 0%, #334155 100%)', bgTop: '#090d16', bgMid: '#131c2e', bgBottom: '#0b111e', lineRgb: '203, 213, 225', waveRgb: '71, 85, 105', suggestedAnim: 'parallax-glow' },
    { id: 'burgundy-boardroom', name: 'Burgundy Executive', category: 'Corporate', accentColor: '#881337', headerGradient: 'linear-gradient(135deg, #4C0519 0%, #9F1239 100%)', bgTop: '#1c040c', bgMid: '#3a0a1b', bgBottom: '#220510', lineRgb: '253, 164, 175', waveRgb: '159, 18, 57', suggestedAnim: 'curtain-split' },
    { id: 'graphite-gold', name: 'Graphite & Gold', category: 'Corporate', accentColor: '#B45309', headerGradient: 'linear-gradient(135deg, #18181B 0%, #92400E 100%)', bgTop: '#111114', bgMid: '#291c0d', bgBottom: '#16130e', lineRgb: '253, 230, 138', waveRgb: '180, 83, 9', suggestedAnim: 'bokeh-lights' },

    // Seasons (6)
    { id: 'spring-blossom', name: 'Spring Blossom', category: 'Seasons', accentColor: '#DB2777', headerGradient: 'linear-gradient(135deg, #BE185D 0%, #F472B6 100%)', bgTop: '#240716', bgMid: '#48102d', bgBottom: '#2b091c', lineRgb: '251, 207, 232', waveRgb: '219, 39, 119', suggestedAnim: 'sakura-petals' },
    { id: 'summer-lagoon', name: 'Summer Lagoon', category: 'Seasons', accentColor: '#0284C7', headerGradient: 'linear-gradient(135deg, #0369A1 0%, #06B6D4 100%)', bgTop: '#041d2e', bgMid: '#093c54', bgBottom: '#052538', lineRgb: '165, 243, 252', waveRgb: '6, 182, 212', suggestedAnim: 'wave-ripple' },
    { id: 'golden-autumn', name: 'Golden Autumn', category: 'Seasons', accentColor: '#C2410C', headerGradient: 'linear-gradient(135deg, #7C2D12 0%, #EA580C 100%)', bgTop: '#230d05', bgMid: '#461d0b', bgBottom: '#2a1106', lineRgb: '254, 215, 170', waveRgb: '234, 88, 12', suggestedAnim: 'autumn-leaves' },
    { id: 'winter-frost', name: 'Winter Frost', category: 'Seasons', accentColor: '#1D4ED8', headerGradient: 'linear-gradient(135deg, #1E3A8A 0%, #38BDF8 100%)', bgTop: '#071329', bgMid: '#10294d', bgBottom: '#0a1933', lineRgb: '224, 242, 254', waveRgb: '56, 189, 248', suggestedAnim: 'snowfall-drift' },
    { id: 'tropical-monsoon', name: 'Tropical Mint', category: 'Seasons', accentColor: '#059669', headerGradient: 'linear-gradient(135deg, #065F46 0%, #10B981 100%)', bgTop: '#041f18', bgMid: '#083b2d', bgBottom: '#05261d', lineRgb: '167, 243, 208', waveRgb: '16, 185, 129', suggestedAnim: 'parallax-glow' },
    { id: 'cherry-sakura', name: 'Cherry Sakura', category: 'Seasons', accentColor: '#BE185D', headerGradient: 'linear-gradient(135deg, #831843 0%, #EC4899 100%)', bgTop: '#240718', bgMid: '#420f2b', bgBottom: '#29091b', lineRgb: '252, 231, 243', waveRgb: '236, 72, 153', suggestedAnim: 'sakura-petals' },

    // Celebrations & Holidays (8)
    { id: 'holiday-crimson', name: 'Holiday Crimson', category: 'Celebrations', accentColor: '#B91C1C', headerGradient: 'linear-gradient(135deg, #7F1D1D 0%, #DC2626 100%)', bgTop: '#240707', bgMid: '#450d0d', bgBottom: '#2b0909', lineRgb: '254, 202, 202', waveRgb: '220, 38, 38', suggestedAnim: 'snowfall-drift' },
    { id: 'festive-pine', name: 'Festive Pine', category: 'Celebrations', accentColor: '#15803D', headerGradient: 'linear-gradient(135deg, #14532D 0%, #16A34A 100%)', bgTop: '#061c0f', bgMid: '#0c381f', bgBottom: '#082314', lineRgb: '187, 247, 208', waveRgb: '22, 163, 74', suggestedAnim: 'bokeh-lights' },
    { id: 'new-year-champagne', name: 'New Year Gold', category: 'Celebrations', accentColor: '#A16207', headerGradient: 'linear-gradient(135deg, #1C1917 0%, #CA8A04 100%)', bgTop: '#14110b', bgMid: '#2b2210', bgBottom: '#19140a', lineRgb: '254, 240, 138', waveRgb: '202, 138, 4', suggestedAnim: 'fireworks-spark' },
    { id: 'valentine-rose', name: 'Valentine Rose', category: 'Celebrations', accentColor: '#E11D48', headerGradient: 'linear-gradient(135deg, #881337 0%, #F43F5E 100%)', bgTop: '#240610', bgMid: '#470d1f', bgBottom: '#290813', lineRgb: '254, 205, 211', waveRgb: '244, 63, 94', suggestedAnim: 'bokeh-lights' },
    { id: 'halloween-ember', name: 'Halloween Ember', category: 'Celebrations', accentColor: '#EA580C', headerGradient: 'linear-gradient(135deg, #1E1B4B 0%, #EA580C 100%)', bgTop: '#140c24', bgMid: '#2e1612', bgBottom: '#1a0c18', lineRgb: '253, 186, 116', waveRgb: '234, 88, 12', suggestedAnim: 'autumn-leaves' },
    { id: 'lunar-lantern', name: 'Lunar Lantern', category: 'Celebrations', accentColor: '#DC2626', headerGradient: 'linear-gradient(135deg, #7F1D1D 0%, #D97706 100%)', bgTop: '#240705', bgMid: '#451509', bgBottom: '#290a06', lineRgb: '253, 224, 71', waveRgb: '217, 119, 6', suggestedAnim: 'fireworks-spark' },
    { id: 'pride-prism', name: 'Prism Celebration', category: 'Celebrations', accentColor: '#7C3AED', headerGradient: 'linear-gradient(135deg, #E11D48 0%, #7C3AED 50%, #0284C7 100%)', bgTop: '#170b2b', bgMid: '#261447', bgBottom: '#121838', lineRgb: '233, 213, 255', waveRgb: '124, 58, 237', suggestedAnim: 'confetti-burst' },
    { id: 'fiesta-sunburst', name: 'Fiesta Sunburst', category: 'Celebrations', accentColor: '#D97706', headerGradient: 'linear-gradient(135deg, #C2410C 0%, #F59E0B 100%)', bgTop: '#241104', bgMid: '#452208', bgBottom: '#291405', lineRgb: '253, 230, 138', waveRgb: '245, 158, 11', suggestedAnim: 'confetti-burst' },

    // Events & Milestones (5)
    { id: 'summit-stage', name: 'Summit Stage', category: 'Events', accentColor: '#4F46E5', headerGradient: 'linear-gradient(135deg, #1E1B4B 0%, #4F46E5 100%)', bgTop: '#0d0c24', bgMid: '#1b184a', bgBottom: '#100f2e', lineRgb: '199, 210, 254', waveRgb: '79, 70, 229', suggestedAnim: 'curtain-split' },
    { id: 'wedding-sage', name: 'Wedding Sage', category: 'Events', accentColor: '#047857', headerGradient: 'linear-gradient(135deg, #064E3B 0%, #34D399 100%)', bgTop: '#061c16', bgMid: '#0d362a', bgBottom: '#08221b', lineRgb: '209, 250, 229', waveRgb: '52, 211, 153', suggestedAnim: 'bokeh-lights' },
    { id: 'gala-royal', name: 'Royal Gala', category: 'Events', accentColor: '#6D28D9', headerGradient: 'linear-gradient(135deg, #2E1065 0%, #7C3AED 100%)', bgTop: '#14072b', bgMid: '#281054', bgBottom: '#180936', lineRgb: '221, 214, 254', waveRgb: '124, 58, 237', suggestedAnim: 'fireworks-spark' },
    { id: 'launch-spotlight', name: 'Launch Spotlight', category: 'Events', accentColor: '#2563EB', headerGradient: 'linear-gradient(135deg, #0F172A 0%, #2563EB 100%)', bgTop: '#061026', bgMid: '#0f234d', bgBottom: '#091530', lineRgb: '191, 219, 254', waveRgb: '37, 99, 235', suggestedAnim: 'zoom-pan' },
    { id: 'anniversary-bronze', name: 'Anniversary Bronze', category: 'Events', accentColor: '#92400E', headerGradient: 'linear-gradient(135deg, #451A03 0%, #B45309 100%)', bgTop: '#1c0c03', bgMid: '#361907', bgBottom: '#210f04', lineRgb: '253, 230, 138', waveRgb: '180, 83, 9', suggestedAnim: 'bokeh-lights' },

    // Trendy & Modern (5)
    { id: 'cyber-neon', name: 'Cyber Synthwave', category: 'Trendy', accentColor: '#C026D3', headerGradient: 'linear-gradient(135deg, #3B0764 0%, #DB2777 100%)', bgTop: '#170426', bgMid: '#2e0842', bgBottom: '#1c052b', lineRgb: '245, 208, 254', waveRgb: '217, 70, 239', suggestedAnim: 'neon-grid' },
    { id: 'aurora-borealis', name: 'Aurora Borealis', category: 'Trendy', accentColor: '#0D9488', headerGradient: 'linear-gradient(135deg, #0F172A 0%, #0D9488 55%, #6366F1 100%)', bgTop: '#05151f', bgMid: '#0b2b38', bgBottom: '#091a2e', lineRgb: '153, 246, 228', waveRgb: '20, 184, 166', suggestedAnim: 'aurora-ribbons' },
    { id: 'sunset-terracotta', name: 'Sunset Terracotta', category: 'Trendy', accentColor: '#E11D48', headerGradient: 'linear-gradient(135deg, #7C2D12 0%, #E11D48 100%)', bgTop: '#240b09', bgMid: '#451415', bgBottom: '#290d0c', lineRgb: '254, 205, 211', waveRgb: '225, 29, 72', suggestedAnim: 'wave-ripple' },
    { id: 'midnight-matrix', name: 'Midnight Matrix', category: 'Trendy', accentColor: '#16A34A', headerGradient: 'linear-gradient(135deg, #052E16 0%, #15803D 100%)', bgTop: '#031208', bgMid: '#072613', bgBottom: '#04170b', lineRgb: '134, 239, 172', waveRgb: '34, 197, 94', suggestedAnim: 'matrix-rain' },
    { id: 'lavender-mist', name: 'Lavender Cloud', category: 'Trendy', accentColor: '#6366F1', headerGradient: 'linear-gradient(135deg, #312E81 0%, #818CF8 100%)', bgTop: '#11102b', bgMid: '#212054', bgBottom: '#161538', lineRgb: '224, 231, 255', waveRgb: '129, 140, 248', suggestedAnim: 'starfield-warp' },
  ];

  var BANNER_ANIMATION_OPTIONS = [
    { id: 'slice-kenburns', name: 'Slice Cascade', category: 'Corporate', description: 'Vertical slice reveal with Ken Burns drift' },
    { id: 'zoom-pan', name: 'Cinematic Pan', category: 'Corporate', description: 'Smooth slow zoom and diagonal glide' },
    { id: 'matrix-rain', name: 'Digital Pulse', category: 'Corporate', description: 'Vertical light data streams and glowing nodes' },
    { id: 'wave-ripple', name: 'Silk Wave', category: 'Trendy', description: 'Fluid ribbon wave shimmer and light gleam' },
    { id: 'parallax-glow', name: 'Parallax Glow', category: 'Trendy', description: 'Interactive tilt with moving radial highlight' },
    { id: 'aurora-ribbons', name: 'Aurora Curtains', category: 'Trendy', description: 'Northern lights flowing glowing waves' },
    { id: 'starfield-warp', name: 'Cosmic Starfield', category: 'Trendy', description: 'Twinkling deep-space stars and gentle drift' },
    { id: 'neon-grid', name: 'Retro Cyber Grid', category: 'Trendy', description: 'Perspective synth horizon and laser sweep' },
    { id: 'curtain-split', name: 'Curtain Split', category: 'Events', description: 'Center-outward split unveil with soft float' },
    { id: 'bokeh-lights', name: 'Gala Bokeh', category: 'Events', description: 'Dreamy stage light orbs drifting smoothly' },
    { id: 'confetti-burst', name: 'Festive Confetti', category: 'Celebrations', description: 'Tumbling metallic celebration ribbons' },
    { id: 'fireworks-spark', name: 'Festival Sparks', category: 'Celebrations', description: 'Rising spark trails and celebration bursts' },
    { id: 'snowfall-drift', name: 'Winter Snowfall', category: 'Seasons', description: 'Layered soft snowflakes with wind sway' },
    { id: 'sakura-petals', name: 'Sakura Petals', category: 'Seasons', description: 'Floating spring petals tumbling in the breeze' },
    { id: 'autumn-leaves', name: 'Autumn Drift', category: 'Seasons', description: 'Warm golden leaves and embers drifting past' },
  ];

  var UTM_CHANNEL_PRESETS = [
    { id: 'event-banner', label: 'Event Standee', params: { utmSource: 'event', utmMedium: 'qr_standee' } },
    { id: 'print-flyer', label: 'Print Flyer', params: { utmSource: 'print_flyer', utmMedium: 'qr_code' } },
    { id: 'product-tag', label: 'Product Tag', params: { utmSource: 'product_packaging', utmMedium: 'qr_tag' } },
    { id: 'social-ad', label: 'Social Media', params: { utmSource: 'social', utmMedium: 'social_post' } },
    { id: 'newsletter', label: 'Email Newsletter', params: { utmSource: 'newsletter', utmMedium: 'email' } },
  ];

  function getCardThemeSpec(themeId) {
    for (var i = 0; i < CARD_THEMES.length; i++) {
      if (CARD_THEMES[i].id === themeId) return CARD_THEMES[i];
    }
    return CARD_THEMES[0];
  }

  function resolveCardBannerImage(bannerUrl) {
    if (bannerUrl === 'none') return '';
    var trimmed = (bannerUrl || '').trim();
    return trimmed || DEFAULT_CARD_BANNER_URL;
  }

  function normalizeBannerAnimation(value) {
    for (var i = 0; i < BANNER_ANIMATION_OPTIONS.length; i++) {
      if (BANNER_ANIMATION_OPTIONS[i].id === value) return value;
    }
    return 'slice-kenburns';
  }

  function clampBannerCoord(value) {
    var num = Number(value);
    if (!Number.isFinite(num)) return 50;
    return Math.max(0, Math.min(100, Math.round(num)));
  }

  function formatBannerPosition(x, y) {
    return clampBannerCoord(x) + '% ' + clampBannerCoord(y) + '%';
  }

  function parseBannerPosition(value) {
    var raw = String(value || '').trim();
    var m = raw.match(/^(100|[1-9]?[0-9])%\s+(100|[1-9]?[0-9])%$/);
    if (!m) return { x: 50, y: 50 };
    return { x: clampBannerCoord(m[1]), y: clampBannerCoord(m[2]) };
  }

  function normalizeBannerPosition(value) {
    var parsed = parseBannerPosition(value);
    return formatBannerPosition(parsed.x, parsed.y);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeCardSlug(raw, fallback) {
    var fb = typeof fallback === 'string' ? fallback : 'arjen-card';
    var normalized = String(raw || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64);
    if (normalized.length >= 3) return normalized;
    return (fb.replace(/[^a-z0-9-]+/g, '-').slice(0, 50) + '-card').slice(0, 64);
  }

  function getPublicCardUrl(slug) {
    return window.location.origin + '/?card=' + encodeURIComponent(slug || 'arjen-card');
  }

  function normalizeExternalUrl(raw) {
    var trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return '';
    return 'https://' + trimmed;
  }

  function sanitizeHttpUrl(raw) {
    var trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    try {
      var candidate = /^https?:\/\//i.test(trimmed) ? trimmed : 'https://' + trimmed;
      var parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
      return '';
    } catch (e) {
      return '';
    }
  }

  function isSafeHttpUrl(url) {
    try {
      var parsed = new URL(String(url || '').trim());
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (e) {
      return false;
    }
  }

  function normalizeUrlInput(raw) {
    var trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return trimmed;
    return 'https://' + trimmed;
  }

  function sanitizePhoneForHref(raw) {
    return String(raw || '').replace(/[^+\d]/g, '');
  }

  function formatViberDigits(raw) {
    var digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 11 && digits.charAt(0) === '0') {
      return '63' + digits.slice(1);
    }
    if (digits.length === 10 && digits.charAt(0) === '9') {
      return '63' + digits;
    }
    return digits;
  }

  function resolveCardViberNumber(card) {
    if (!card) return '';
    return String(card.viberNumber || '').trim() ||
      String(card.mobilePhone || '').trim() ||
      String(card.workPhone || '').trim() ||
      '';
  }

  function buildViberAddUri(raw) {
    var digits = formatViberDigits(raw);
    return digits ? 'viber://add?number=' + digits : '';
  }

  function escapeVCardText(value) {
    return String(value || '')
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,');
  }

  function buildEmployeeVCard(card) {
    var fullName = String(card.fullName || '').trim() || 'Contact Card';
    var parts = fullName.split(/\s+/);
    var firstName = parts[0] || fullName;
    var lastName = parts.length > 1 ? parts.slice(1).join(' ') : '';
    var lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'FN:' + escapeVCardText(fullName),
      'N:' + escapeVCardText(lastName) + ';' + escapeVCardText(firstName) + ';;;',
    ];

    var company = String(card.company || '').trim();
    var dept = String(card.department || '').trim();
    if (company || dept) {
      var orgParts = [company, dept].filter(Boolean).map(escapeVCardText);
      lines.push('ORG:' + orgParts.join(';'));
    }
    if (String(card.jobTitle || '').trim()) {
      lines.push('TITLE:' + escapeVCardText(card.jobTitle.trim()));
    }
    if (String(card.mobilePhone || '').trim()) {
      lines.push('TEL;TYPE=CELL,VOICE:' + card.mobilePhone.trim());
    }
    if (String(card.workPhone || '').trim()) {
      lines.push('TEL;TYPE=WORK,VOICE:' + card.workPhone.trim());
    }
    if (String(card.email || '').trim()) {
      lines.push('EMAIL;TYPE=INTERNET,WORK:' + card.email.trim());
    }
    if (String(card.officeLocation || '').trim()) {
      lines.push('ADR;TYPE=WORK:;;' + escapeVCardText(card.officeLocation.trim()) + ';;;;');
    }
    if (String(card.website || '').trim()) {
      lines.push('URL:' + card.website.trim());
    }
    if (String(card.bio || '').trim()) {
      lines.push('NOTE:' + escapeVCardText(card.bio.trim()));
    }
    lines.push('END:VCARD');
    return lines.join('\r\n');
  }

  function downloadEmployeeVCard(card, slug) {
    var vcf = buildEmployeeVCard(card);
    var blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = sanitizeCardSlug(slug || card.fullName || 'contact-card') + '.vcf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function buildUtmCampaignUrl(rawBaseUrl, params, normalizeLowercase) {
    var trimmedBase = String(rawBaseUrl || '').trim() || 'https://example.com';
    var withProtocol = /^https?:\/\//i.test(trimmedBase) ? trimmedBase : 'https://' + trimmedBase;
    var keyMap = [
      ['utmId', 'utm_id'],
      ['utmSource', 'utm_source'],
      ['utmMedium', 'utm_medium'],
      ['utmCampaign', 'utm_campaign'],
      ['utmTerm', 'utm_term'],
      ['utmContent', 'utm_content'],
    ];

    try {
      var parsed = new URL(withProtocol);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return { url: trimmedBase, isValidBaseUrl: false, hasAnyUtm: false };
      }
      var hasAny = false;
      keyMap.forEach(function (pair) {
        var val = String((params && params[pair[0]]) || '').trim();
        if (val && normalizeLowercase) {
          val = val.toLowerCase().replace(/\s+/g, '_');
        }
        if (val) {
          parsed.searchParams.set(pair[1], val);
          hasAny = true;
        } else {
          parsed.searchParams.delete(pair[1]);
        }
      });
      return { url: parsed.toString(), isValidBaseUrl: true, hasAnyUtm: hasAny };
    } catch (e) {
      return { url: trimmedBase, isValidBaseUrl: false, hasAnyUtm: false };
    }
  }

  function encodePortableUrl(url) {
    var bytes = new TextEncoder().encode(url);
    var bin = '';
    bytes.forEach(function (b) {
      bin += String.fromCharCode(b);
    });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function generateRandomShortSlug(length) {
    var len = length || 6;
    var alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
    var out = '';
    var values = new Uint8Array(len);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(values);
    } else {
      for (var i = 0; i < len; i++) values[i] = Math.floor(Math.random() * 256);
    }
    for (var j = 0; j < len; j++) {
      out += alphabet.charAt(values[j] % alphabet.length);
    }
    return out;
  }

  function compressLogoFile(file) {
    var objectUrl = URL.createObjectURL(file);
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        try {
          var size = 256;
          var canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          var ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas not supported.');
          var padding = 16;
          var maxDraw = size - padding * 2;
          var scale = Math.min(maxDraw / img.naturalWidth, maxDraw / img.naturalHeight);
          var drawW = img.naturalWidth * scale;
          var drawH = img.naturalHeight * scale;
          var dx = (size - drawW) / 2;
          var dy = (size - drawH) / 2;

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, size, size);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, dx, dy, drawW, drawH);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        } catch (err) {
          reject(err);
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Could not read the selected image file.'));
      };
      img.src = objectUrl;
    });
  }

  function compressBannerFile(file) {
    var objectUrl = URL.createObjectURL(file);
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        try {
          var natW = Math.max(1, img.naturalWidth);
          var natH = Math.max(1, img.naturalHeight);
          var maxDim = 920;
          var initialScale = Math.min(1, maxDim / Math.max(natW, natH));
          var scales = [1, 0.78, 0.6];
          var qualities = [0.84, 0.72, 0.6, 0.5];

          for (var si = 0; si < scales.length; si++) {
            var targetW = Math.max(160, Math.round(natW * initialScale * scales[si]));
            var targetH = Math.max(160, Math.round(natH * initialScale * scales[si]));
            var canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            var ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas not supported.');
            ctx.fillStyle = '#0054A6';
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, natW, natH, 0, 0, targetW, targetH);

            for (var qi = 0; qi < qualities.length; qi++) {
              var dataUrl = canvas.toDataURL('image/jpeg', qualities[qi]);
              if (dataUrl.length <= 115000) {
                resolve(dataUrl);
                return;
              }
            }
          }

          var fbCanvas = document.createElement('canvas');
          fbCanvas.width = 480;
          fbCanvas.height = Math.max(160, Math.round((natH / natW) * 480));
          var fbCtx = fbCanvas.getContext('2d');
          if (!fbCtx) throw new Error('Unable to compress banner photo.');
          fbCtx.drawImage(img, 0, 0, fbCanvas.width, fbCanvas.height);
          resolve(fbCanvas.toDataURL('image/jpeg', 0.6));
        } catch (err) {
          reject(err);
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Could not read the selected banner image file.'));
      };
      img.src = objectUrl;
    });
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  async function drawBrandedCardQrToCanvas(canvas, payload, foregroundColor, size) {
    if (!global.QRCode || !canvas) return;
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var darkColor = foregroundColor || '#0054A6';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);

    var qrCanvas = document.createElement('canvas');
    await global.QRCode.toCanvas(qrCanvas, payload, {
      width: size,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: darkColor, light: '#FFFFFF' },
    });
    ctx.drawImage(qrCanvas, 0, 0, size, size);

    var badgeSize = Math.round(size * 0.18);
    var cx = size / 2;
    var cy = size / 2;
    var pad = Math.max(4, Math.round(size * 0.018));

    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRectPath(
      ctx,
      cx - badgeSize / 2 - pad,
      cy - badgeSize / 2 - pad,
      badgeSize + pad * 2,
      badgeSize + pad * 2,
      Math.round(badgeSize * 0.24)
    );
    ctx.fill();

    ctx.fillStyle = darkColor;
    drawRoundedRectPath(
      ctx,
      cx - badgeSize / 2,
      cy - badgeSize / 2,
      badgeSize,
      badgeSize,
      Math.round(badgeSize * 0.22)
    );
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 ' + Math.round(badgeSize * 0.48) + 'px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A+', cx, cy + Math.round(badgeSize * 0.03));
    ctx.restore();
  }

  async function buildBrandedCardQrSvg(payload, foregroundColor) {
    var darkColor = foregroundColor || '#0054A6';
    var svgString = await global.QRCode.toString(payload, {
      type: 'svg',
      margin: 2,
      errorCorrectionLevel: 'H',
      color: { dark: darkColor, light: '#FFFFFF' },
    });

    var match = svgString.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
    if (match) {
      var vbSize = Number(match[1]);
      var badgeSize = vbSize * 0.18;
      var cx = vbSize / 2;
      var cy = vbSize / 2;
      var pad = vbSize * 0.02;
      var outerSize = badgeSize + pad * 2;
      var radius = badgeSize * 0.22;
      var overlay =
        '<rect x="' + (cx - outerSize / 2) + '" y="' + (cy - outerSize / 2) +
        '" width="' + outerSize + '" height="' + outerSize + '" rx="' + (radius * 1.15) + '" fill="#FFFFFF" />' +
        '<rect x="' + (cx - badgeSize / 2) + '" y="' + (cy - badgeSize / 2) +
        '" width="' + badgeSize + '" height="' + badgeSize + '" rx="' + radius + '" fill="' + escapeHtml(darkColor) + '" />' +
        '<text x="' + cx + '" y="' + (cy + badgeSize * 0.16) +
        '" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="' +
        (badgeSize * 0.48) + '">A+</text>';
      svgString = svgString.replace('</svg>', overlay + '</svg>');
    }
    return svgString;
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  async function apiFetch(path, options) {
    var opts = options || {};
    var headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    var res = await fetch('/api' + path, {
      method: opts.method || 'GET',
      credentials: 'same-origin',
      headers: headers,
      body: opts.body,
    });
    var data = {};
    try {
      data = await res.json();
    } catch (e) {
      data = {};
    }
    if (!res.ok) {
      var err = new Error(data.error || 'Request failed (' + res.status + ').');
      err.status = res.status;
      err.code = data.code || '';
      throw err;
    }
    return data;
  }

  function getInitials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'A+';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function formatBase32Groups(secret) {
    return String(secret || '').replace(/(.{4})/g, '$1 ').trim();
  }

  var ICON_PATHS = {
    'overview': '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    'user': '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    'credit-card': '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    'qr-code': '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
    'link': '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    'mail': '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    'moon': '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    'menu': '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'copy': '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    'external': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    'trash': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    'upload': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
    'save': '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
    'building': '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    'phone': '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    'globe': '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    'map-pin': '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    'message': '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    'share': '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    'eye': '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    'sparkles': '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>',
    'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    'palette': '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2Z"/>',
    'smartphone': '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
    'lock': '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'key': '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
    'refresh': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    'shuffle': '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
    'search': '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    'sliders': '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
    'pause': '<circle cx="12" cy="12" r="10"/><line x1="10" x2="10" y1="15" y2="9"/><line x1="14" x2="14" y1="15" y2="9"/>',
    'play': '<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
    'pencil': '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>',
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'alert': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    'wifi': '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
    'type': '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
    'code': '<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>',
    'rotate': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    'clicks': '<path d="m9 9 5 12 1.8-5.2L21 14Z"/><path d="M7.2 2.2 8 5.1"/><path d="m5.1 8-2.9-.8"/><path d="M14 4.1 12 6"/><path d="m6 12-1.9 2"/>',
    'history': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  };

  function iconSvg(name, className) {
    var body = ICON_PATHS[name] || '';
    var cls = className || 'w-4 h-4';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' +
      escapeHtml(cls) + '" aria-hidden="true">' + body + '</svg>';
  }

  global.ArJenUtils = {
    DEFAULT_CARD_BANNER_URL: DEFAULT_CARD_BANNER_URL,
    CARD_THEMES: CARD_THEMES,
    BANNER_ANIMATION_OPTIONS: BANNER_ANIMATION_OPTIONS,
    UTM_CHANNEL_PRESETS: UTM_CHANNEL_PRESETS,
    getCardThemeSpec: getCardThemeSpec,
    resolveCardBannerImage: resolveCardBannerImage,
    normalizeBannerAnimation: normalizeBannerAnimation,
    clampBannerCoord: clampBannerCoord,
    formatBannerPosition: formatBannerPosition,
    parseBannerPosition: parseBannerPosition,
    normalizeBannerPosition: normalizeBannerPosition,
    escapeHtml: escapeHtml,
    sanitizeCardSlug: sanitizeCardSlug,
    getPublicCardUrl: getPublicCardUrl,
    normalizeExternalUrl: normalizeExternalUrl,
    sanitizeHttpUrl: sanitizeHttpUrl,
    isSafeHttpUrl: isSafeHttpUrl,
    normalizeUrlInput: normalizeUrlInput,
    sanitizePhoneForHref: sanitizePhoneForHref,
    formatViberDigits: formatViberDigits,
    resolveCardViberNumber: resolveCardViberNumber,
    buildViberAddUri: buildViberAddUri,
    buildEmployeeVCard: buildEmployeeVCard,
    downloadEmployeeVCard: downloadEmployeeVCard,
    buildUtmCampaignUrl: buildUtmCampaignUrl,
    encodePortableUrl: encodePortableUrl,
    generateRandomShortSlug: generateRandomShortSlug,
    compressLogoFile: compressLogoFile,
    compressBannerFile: compressBannerFile,
    drawBrandedCardQrToCanvas: drawBrandedCardQrToCanvas,
    buildBrandedCardQrSvg: buildBrandedCardQrSvg,
    copyText: copyText,
    apiFetch: apiFetch,
    getInitials: getInitials,
    formatBase32Groups: formatBase32Groups,
    iconSvg: iconSvg,
  };
})(window);
