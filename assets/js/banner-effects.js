(function (global) {
  'use strict';

  function hexToRgbTuple(hex) {
    if (!hex) return null;
    var clean = String(hex).trim().replace(/^#/, '');
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }

  function getThemePalette(cardTheme, accentColor) {
    var U = global.ArJenUtils;
    var spec = U && U.getCardThemeSpec ? U.getCardThemeSpec(cardTheme) : null;
    var accentRgb = hexToRgbTuple(accentColor || (spec && spec.accentColor));
    if (spec && spec.bgTop) {
      return {
        bgTop: spec.bgTop,
        bgMid: spec.bgMid,
        bgBottom: spec.bgBottom,
        glowRgb: accentRgb ? accentRgb.join(', ') : '56, 189, 248',
        lineRgb: spec.lineRgb || '186, 230, 253',
        waveRgb: spec.waveRgb || '0, 116, 217',
      };
    }
    return {
      bgTop: '#04152d',
      bgMid: '#082957',
      bgBottom: '#051c3d',
      glowRgb: accentRgb ? accentRgb.join(', ') : '56, 189, 248',
      lineRgb: '186, 230, 253',
      waveRgb: '0, 116, 217',
    };
  }

  function mountCardBackground(canvas, opts) {
    if (!canvas) return function () {};
    var ctx = canvas.getContext('2d');
    if (!ctx) return function () {};

    var options = opts || {};
    var palette = getThemePalette(options.cardTheme || 'classic-blue', options.accentColor);
    var reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    var prefersReducedMotion = reducedMotionQuery.matches;

    var width = 0;
    var height = 0;
    var dpr = 1;
    var particles = [];
    var rafId = 0;
    var time = 0;
    var pointer = { x: -9999, y: -9999, active: false };

    function createParticles(w, h) {
      var area = w * h;
      var count = Math.max(28, Math.min(72, Math.round(area / 18000)));
      var list = [];
      for (var i = 0; i < count; i++) {
        list.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.42,
          vy: (Math.random() - 0.5) * 0.42,
          radius: 1.4 + Math.random() * 2.2,
          alpha: 0.35 + Math.random() * 0.5,
          pulsePhase: Math.random() * Math.PI * 2,
        });
      }
      return list;
    }

    function resizeCanvas() {
      var parent = canvas.parentElement;
      var rect = parent
        ? parent.getBoundingClientRect()
        : { width: window.innerWidth, height: window.innerHeight };
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(width, height);
    }

    function handlePointerMove(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var relX = clientX - rect.left;
      var relY = clientY - rect.top;
      if (relX >= 0 && relX <= rect.width && relY >= 0 && relY <= rect.height) {
        pointer.x = relX;
        pointer.y = relY;
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    }

    function onMouseMove(e) {
      handlePointerMove(e.clientX, e.clientY);
    }

    function onTouchMove(e) {
      if (e.touches[0]) handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    function drawWaves(t) {
      var waveConfigs = [
        { amp: 28, freq: 0.0045, speed: 0.012, baseRatio: 0.28, opacity: 0.14 },
        { amp: 36, freq: 0.0032, speed: -0.009, baseRatio: 0.58, opacity: 0.12 },
        { amp: 24, freq: 0.0054, speed: 0.015, baseRatio: 0.82, opacity: 0.16 },
      ];
      for (var wIdx = 0; wIdx < waveConfigs.length; wIdx++) {
        var wave = waveConfigs[wIdx];
        ctx.beginPath();
        var baseY = height * wave.baseRatio;
        ctx.moveTo(0, height);
        for (var x = 0; x <= width; x += 24) {
          var y =
            baseY +
            Math.sin(x * wave.freq + t * wave.speed) * wave.amp +
            Math.cos(x * wave.freq * 0.55 - t * wave.speed * 0.7) * (wave.amp * 0.45);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fillStyle = 'rgba(' + palette.waveRgb + ', ' + wave.opacity + ')';
        ctx.fill();
      }
    }

    function renderFrame(animate) {
      var bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, palette.bgTop);
      bgGrad.addColorStop(0.5, palette.bgMid);
      bgGrad.addColorStop(1, palette.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      var orb1 = ctx.createRadialGradient(
        width * 0.2,
        height * 0.18,
        0,
        width * 0.2,
        height * 0.18,
        Math.max(width, height) * 0.55
      );
      orb1.addColorStop(0, 'rgba(' + palette.glowRgb + ', 0.28)');
      orb1.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = orb1;
      ctx.fillRect(0, 0, width, height);

      var orb2 = ctx.createRadialGradient(
        width * 0.85,
        height * 0.82,
        0,
        width * 0.85,
        height * 0.82,
        Math.max(width, height) * 0.5
      );
      orb2.addColorStop(0, 'rgba(' + palette.lineRgb + ', 0.16)');
      orb2.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = orb2;
      ctx.fillRect(0, 0, width, height);

      drawWaves(time);

      var maxDist = Math.min(135, Math.max(90, width * 0.18));
      var maxDistSq = maxDist * maxDist;

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        if (animate) {
          p.x += p.vx;
          p.y += p.vy;
          if (pointer.active) {
            var dx = pointer.x - p.x;
            var dy = pointer.y - p.y;
            var distSq = dx * dx + dy * dy;
            if (distSq > 1 && distSq < 190 * 190) {
              p.x += dx * 0.008 * 0.25;
              p.y += dy * 0.008 * 0.25;
            }
          }
          if (p.x < -10) p.x = width + 10;
          else if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          else if (p.y > height + 10) p.y = -10;
        }
        var pulse = 0.78 + 0.22 * Math.sin(time * 0.03 + p.pulsePhase);
        var alpha = p.alpha * pulse;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + palette.lineRgb + ', ' + alpha.toFixed(3) + ')';
        ctx.fill();
      }

      ctx.lineWidth = 0.8;
      for (var aIdx = 0; aIdx < particles.length; aIdx++) {
        var a = particles[aIdx];
        for (var bIdx = aIdx + 1; bIdx < particles.length; bIdx++) {
          var b = particles[bIdx];
          var ddx = a.x - b.x;
          var ddy = a.y - b.y;
          var dSq = ddx * ddx + ddy * ddy;
          if (dSq < maxDistSq) {
            var ratio = 1 - Math.sqrt(dSq) / maxDist;
            ctx.strokeStyle = 'rgba(' + palette.lineRgb + ', ' + (ratio * 0.28).toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        if (pointer.active) {
          var pdx = a.x - pointer.x;
          var pdy = a.y - pointer.y;
          var pdSq = pdx * pdx + pdy * pdy;
          var pRange = maxDist * 1.25;
          if (pdSq < pRange * pRange) {
            var pRatio = 1 - Math.sqrt(pdSq) / pRange;
            ctx.strokeStyle = 'rgba(255, 255, 255, ' + (pRatio * 0.42).toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      if (animate) time += 1;
    }

    function tick() {
      renderFrame(true);
      rafId = window.requestAnimationFrame(tick);
    }

    resizeCanvas();

    var resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(function () {
            resizeCanvas();
            if (prefersReducedMotion) renderFrame(false);
          })
        : null;
    if (resizeObserver && canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    function handleMotionChange(e) {
      prefersReducedMotion = e.matches;
      window.cancelAnimationFrame(rafId);
      if (prefersReducedMotion) renderFrame(false);
      else tick();
    }

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('mouseleave', onPointerLeave);
    if (reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener('change', handleMotionChange);
    }

    if (prefersReducedMotion) renderFrame(false);
    else tick();

    return function destroy() {
      window.cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('mouseleave', onPointerLeave);
      if (reducedMotionQuery.removeEventListener) {
        reducedMotionQuery.removeEventListener('change', handleMotionChange);
      }
    };
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutQuad(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function mountBannerEffect(container, canvas, opts) {
    if (!container || !canvas) return function () {};
    var ctx = canvas.getContext('2d');
    if (!ctx) return function () {};

    var utils = global.ArJenUtils;
    var options = opts || {};
    var activeEffect = utils.normalizeBannerAnimation(options.animationEffect);
    var pos = utils.parseBannerPosition(options.bannerPosition);
    var loadedImage = null;
    var cancelled = false;

    if (options.imageSrc) {
      var img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.onload = function () {
        if (!cancelled) loadedImage = img;
      };
      img.onerror = function () {
        if (!cancelled) loadedImage = null;
      };
      img.src = options.imageSrc;
    }

    var reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    var prefersReducedMotion = reducedMotionQuery.matches;

    var width = 0;
    var height = 0;
    var dpr = 1;
    var rafId = 0;
    var startTime = performance.now();
    var ripples = [];
    var lastRippleAt = 0;
    var pointer = { targetX: 0.5, targetY: 0.5, currentX: 0.5, currentY: 0.5, active: false };

    function resizeCanvas() {
      var rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function addRipple(x, y, force) {
      var now = performance.now();
      if (!force && now - lastRippleAt < 140) return;
      lastRippleAt = now;
      ripples.push({ x: x, y: y, radius: 6, maxRadius: Math.max(width, height) * 0.36, alpha: 0.34 });
      if (ripples.length > 8) ripples.shift();
    }

    function updatePointer(clientX, clientY, spawnRipple) {
      var rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      var relX = Math.min(rect.width, Math.max(0, clientX - rect.left));
      var relY = Math.min(rect.height, Math.max(0, clientY - rect.top));
      pointer.targetX = relX / rect.width;
      pointer.targetY = relY / rect.height;
      pointer.active = true;
      if (spawnRipple) addRipple(relX, relY);
    }

    function onMouseMove(e) { updatePointer(e.clientX, e.clientY, true); }
    function onMouseEnter(e) { updatePointer(e.clientX, e.clientY, true); }
    function onMouseLeave() {
      pointer.active = false;
      pointer.targetX = 0.5;
      pointer.targetY = 0.5;
    }
    function onTouchStart(e) {
      if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY, true);
    }
    function onTouchMove(e) {
      if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY, true);
    }

    function drawCoverImage(imgEl, offsetX, offsetY, scale, edgeBufferRatio) {
      var buf = edgeBufferRatio || 0;
      var imgW = imgEl.naturalWidth || width;
      var imgH = imgEl.naturalHeight || height;
      var baseScale = Math.max(width / imgW, height / imgH) * scale;
      var drawW = imgW * baseScale;
      var drawH = imgH * baseScale;
      var minX = Math.min(0, width - drawW);
      var minY = Math.min(0, height - drawH);
      var normX = buf + (pos.x / 100) * (1 - buf * 2);
      var normY = buf + (pos.y / 100) * (1 - buf * 2);
      var dx = Math.max(minX, Math.min(0, (width - drawW) * normX + offsetX));
      var dy = Math.max(minY, Math.min(0, (height - drawH) * normY + offsetY));
      ctx.drawImage(imgEl, dx, dy, drawW, drawH);
    }

    function drawSheen(t, alpha, speed) {
      var sweepCycle = (t * (speed || 0.22)) % 1;
      var sweepX = -width * 0.4 + sweepCycle * width * 1.8;
      var sheenGrad = ctx.createLinearGradient(sweepX - 90, 0, sweepX + 90, height);
      sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sheenGrad.addColorStop(0.5, 'rgba(255, 255, 255, ' + (alpha || 0.14) + ')');
      sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(0, 0, width, height);
    }

    function drawInteractiveRipples() {
      for (var i = ripples.length - 1; i >= 0; i--) {
        var r = ripples[i];
        r.radius += 2.6;
        r.alpha *= 0.955;
        if (r.alpha < 0.01 || r.radius > r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + r.alpha.toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    function renderSliceKenBurns(elapsed, t, parallaxX, parallaxY) {
      var kbScale = 1.06 + Math.sin(t * 0.45) * 0.035;
      var kbX = Math.sin(t * 0.32) * 8 + parallaxX;
      var kbY = Math.cos(t * 0.26) * 6 + parallaxY;
      if (loadedImage) {
        if (elapsed < 1150) {
          var sliceCount = 10;
          var sliceWidth = width / sliceCount;
          for (var i = 0; i < sliceCount; i++) {
            var delay = i * 55;
            var localP = Math.max(0, Math.min(1, (elapsed - delay) / 620));
            var eased = easeOutCubic(localP);
            if (eased <= 0) continue;
            var sx = Math.floor(i * sliceWidth);
            var sw = i === sliceCount - 1 ? width - sx : Math.ceil(sliceWidth) + 1;
            var slideOffset = (1 - eased) * (i % 2 === 0 ? -28 : 28);
            ctx.save();
            ctx.beginPath();
            ctx.rect(sx, 0, sw, height * eased);
            ctx.clip();
            ctx.globalAlpha = eased;
            drawCoverImage(loadedImage, kbX, kbY + slideOffset, kbScale + (1 - eased) * 0.08, 0);
            ctx.restore();
          }
        } else {
          drawCoverImage(loadedImage, kbX, kbY, kbScale, 0);
        }
      }
      drawSheen(t, 0.14, 0.22);
    }

    function renderZoomPan(elapsed, t, parallaxX, parallaxY) {
      var entryEase = easeOutCubic(Math.min(1, elapsed / 1200));
      var kbScale = 1.09 + Math.sin(t * 0.32) * 0.055 + (1 - entryEase) * 0.14;
      var panX = Math.sin(t * 0.24) * 16 + parallaxX * 0.85;
      var panY = Math.cos(t * 0.19) * 11 + parallaxY * 0.85;
      if (loadedImage) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, 0.2 + entryEase * 0.8);
        drawCoverImage(loadedImage, panX, panY, kbScale, 0.08);
        ctx.restore();
      }
      var bloomX = width * (0.5 + Math.sin(t * 0.35) * 0.28);
      var bloomY = height * (0.4 + Math.cos(t * 0.28) * 0.2);
      var bloomGrad = ctx.createRadialGradient(bloomX, bloomY, 8, bloomX, bloomY, Math.max(width, height) * 0.55);
      bloomGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      bloomGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = bloomGrad;
      ctx.fillRect(0, 0, width, height);
    }

    function renderWaveRipple(elapsed, t, parallaxX, parallaxY) {
      var entryEase = easeOutCubic(Math.min(1, elapsed / 950));
      if (loadedImage) {
        var bandH = 6;
        var bands = Math.ceil(height / bandH);
        var waveAmp = 4.5 + (1 - entryEase) * 12;
        for (var b = 0; b < bands; b++) {
          var y = b * bandH;
          var waveX = Math.sin(t * 2.1 + y * 0.032) * waveAmp + parallaxX * 0.65;
          var waveY = Math.cos(t * 0.7 + y * 0.01) * 2.5 + parallaxY * 0.55;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, y, width, bandH + 1);
          ctx.clip();
          ctx.globalAlpha = Math.min(1, 0.25 + entryEase * 0.75);
          drawCoverImage(loadedImage, waveX, waveY, 1.09, 0.1);
          ctx.restore();
        }
      }
      for (var i = 0; i < 2; i++) {
        var ringCycle = (t * 0.26 + i * 0.5) % 1;
        var rx = width * (0.3 + i * 0.42 + Math.sin(t * 0.3 + i) * 0.08);
        var ry = height * (0.45 + Math.cos(t * 0.25 + i) * 0.14);
        var radius = 14 + ringCycle * Math.max(width, height) * 0.38;
        var alpha = (1 - ringCycle) * 0.16;
        ctx.beginPath();
        ctx.arc(rx, ry, radius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(3) + ')';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      drawSheen(t, 0.12, 0.3);
    }

    function renderCurtainSplit(elapsed, t, parallaxX, parallaxY) {
      var floatScale = 1.055 + Math.cos(t * 0.38) * 0.025;
      var floatX = Math.sin(t * 0.28) * 6 + parallaxX * 0.8;
      var floatY = Math.sin(t * 0.48) * 5 + parallaxY * 0.8;
      if (loadedImage) {
        if (elapsed < 1050) {
          var p = easeInOutQuad(Math.min(1, elapsed / 1050));
          var halfW = (width / 2) * p;
          var seamGap = (1 - p) * 26;

          ctx.save();
          ctx.beginPath();
          ctx.rect(width / 2 - halfW, 0, halfW, height);
          ctx.clip();
          ctx.globalAlpha = 0.2 + p * 0.8;
          drawCoverImage(loadedImage, floatX - seamGap, floatY, floatScale + (1 - p) * 0.08, 0.08);
          ctx.restore();

          ctx.save();
          ctx.beginPath();
          ctx.rect(width / 2, 0, halfW, height);
          ctx.clip();
          ctx.globalAlpha = 0.2 + p * 0.8;
          drawCoverImage(loadedImage, floatX + seamGap, floatY, floatScale + (1 - p) * 0.08, 0.08);
          ctx.restore();

          var seamAlpha = (1 - p) * 0.55;
          if (seamAlpha > 0.01) {
            ctx.fillStyle = 'rgba(255, 255, 255, ' + seamAlpha.toFixed(3) + ')';
            ctx.fillRect(width / 2 - halfW - 1, 0, 2, height);
            ctx.fillRect(width / 2 + halfW - 1, 0, 2, height);
          }
        } else {
          drawCoverImage(loadedImage, floatX, floatY, floatScale, 0.06);
        }
      }
      var glowAlpha = 0.08 + Math.sin(t * 0.9) * 0.03;
      var edgeGrad = ctx.createLinearGradient(0, 0, width, 0);
      edgeGrad.addColorStop(0, 'rgba(255, 255, 255, ' + glowAlpha.toFixed(3) + ')');
      edgeGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
      edgeGrad.addColorStop(1, 'rgba(255, 255, 255, ' + glowAlpha.toFixed(3) + ')');
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(0, 0, width, height);
    }

    function renderParallaxGlow(elapsed, t) {
      var entryEase = easeOutCubic(Math.min(1, elapsed / 850));
      var idleX = 0.5 + Math.sin(t * 0.55) * 0.14;
      var idleY = 0.45 + Math.cos(t * 0.42) * 0.12;
      var focusX = pointer.active ? pointer.currentX : idleX;
      var focusY = pointer.active ? pointer.currentY : idleY;
      var deepX = (focusX - 0.5) * -28;
      var deepY = (focusY - 0.5) * -20;

      if (loadedImage) {
        ctx.save();
        ctx.globalAlpha = entryEase;
        drawCoverImage(loadedImage, deepX, deepY, 1.12, 0.14);
        ctx.restore();
      }
      var spotX = focusX * width;
      var spotY = focusY * height;
      var spotGrad = ctx.createRadialGradient(spotX, spotY, 4, spotX, spotY, Math.max(width, height) * 0.58);
      spotGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
      spotGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.08)');
      spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
      ctx.fillStyle = spotGrad;
      ctx.fillRect(0, 0, width, height);
    }

    var effectParticles = [];
    var fireworkBursts = [];
    var lastBurstAt = 0;

    function ensureEffectParticles(count, factory) {
      while (effectParticles.length < count) {
        effectParticles.push(factory(effectParticles.length));
      }
      if (effectParticles.length > count) {
        effectParticles.length = count;
      }
    }

    function drawBaseDriftPhoto(t, parallaxX, parallaxY, alpha) {
      if (!loadedImage) return;
      ctx.save();
      ctx.globalAlpha = alpha == null ? 1 : alpha;
      var sc = 1.06 + Math.sin(t * 0.35) * 0.025;
      var ox = Math.sin(t * 0.25) * 8 + parallaxX * 0.6;
      var oy = Math.cos(t * 0.22) * 6 + parallaxY * 0.6;
      drawCoverImage(loadedImage, ox, oy, sc, 0.06);
      ctx.restore();
    }

    function renderConfettiBurst(t, parallaxX, parallaxY) {
      drawBaseDriftPhoto(t, parallaxX, parallaxY, 0.92);
      var colors = ['#FDE047', '#F472B6', '#38BDF8', '#34D399', '#FB923C', '#FFFFFF'];
      ensureEffectParticles(42, function (idx) {
        return {
          x: Math.random() * Math.max(320, width),
          y: Math.random() * Math.max(260, height),
          w: 5 + Math.random() * 5,
          h: 3 + Math.random() * 3,
          vy: 0.7 + Math.random() * 1.1,
          vx: (Math.random() - 0.5) * 0.6,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.09,
          color: colors[idx % colors.length],
        };
      });
      for (var i = 0; i < effectParticles.length; i++) {
        var p = effectParticles[i];
        p.x += p.vx + Math.sin(t * 1.4 + i) * 0.35;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > height + 14) { p.y = -12; p.x = Math.random() * width; }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(t * 3 + i));
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
    }

    function renderSnowfallDrift(t, parallaxX, parallaxY) {
      drawBaseDriftPhoto(t, parallaxX, parallaxY, 0.94);
      ensureEffectParticles(50, function () {
        return {
          x: Math.random() * Math.max(320, width),
          y: Math.random() * Math.max(260, height),
          r: 1.3 + Math.random() * 2.8,
          vy: 0.45 + Math.random() * 0.9,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.4 + Math.random() * 0.5,
        };
      });
      for (var i = 0; i < effectParticles.length; i++) {
        var f = effectParticles[i];
        f.y += f.vy;
        f.x += Math.sin(t * 1.1 + f.phase) * 0.45 + parallaxX * 0.015;
        if (f.y > height + 10) { f.y = -8; f.x = Math.random() * width; }
        if (f.x < -8) f.x = width + 8;
        if (f.x > width + 8) f.x = -8;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + f.alpha.toFixed(2) + ')';
        ctx.fill();
      }
      drawSheen(t, 0.08, 0.16);
    }

    function renderSakuraPetals(t, parallaxX, parallaxY) {
      drawBaseDriftPhoto(t, parallaxX, parallaxY, 0.94);
      var petalColors = ['rgba(251, 207, 232, 0.88)', 'rgba(244, 114, 182, 0.78)', 'rgba(255, 241, 242, 0.86)'];
      ensureEffectParticles(28, function (idx) {
        return {
          x: Math.random() * Math.max(320, width),
          y: Math.random() * Math.max(260, height),
          rx: 4 + Math.random() * 4,
          ry: 2.2 + Math.random() * 2.2,
          vx: 0.35 + Math.random() * 0.55,
          vy: 0.55 + Math.random() * 0.7,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.04,
          color: petalColors[idx % petalColors.length],
        };
      });
      for (var i = 0; i < effectParticles.length; i++) {
        var pt = effectParticles[i];
        pt.x += pt.vx + Math.sin(t * 1.3 + i) * 0.3;
        pt.y += pt.vy;
        pt.rot += pt.vrot;
        if (pt.y > height + 14) { pt.y = -12; pt.x = Math.random() * width; }
        if (pt.x > width + 14) pt.x = -12;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.rx, pt.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    function renderAutumnLeaves(t, parallaxX, parallaxY) {
      drawBaseDriftPhoto(t, parallaxX, parallaxY, 0.92);
      var leafColors = ['rgba(251, 146, 60, 0.85)', 'rgba(245, 158, 11, 0.82)', 'rgba(239, 68, 68, 0.78)', 'rgba(253, 224, 71, 0.78)'];
      ensureEffectParticles(24, function (idx) {
        return {
          x: Math.random() * Math.max(320, width),
          y: Math.random() * Math.max(260, height),
          size: 5 + Math.random() * 5,
          vx: -0.3 + Math.random() * 0.8,
          vy: 0.6 + Math.random() * 0.8,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.05,
          color: leafColors[idx % leafColors.length],
        };
      });
      for (var i = 0; i < effectParticles.length; i++) {
        var lf = effectParticles[i];
        lf.x += lf.vx + Math.sin(t * 1.1 + i) * 0.45;
        lf.y += lf.vy;
        lf.rot += lf.vrot;
        if (lf.y > height + 16) { lf.y = -14; lf.x = Math.random() * width; }
        if (lf.x > width + 16) lf.x = -14;
        if (lf.x < -16) lf.x = width + 14;
        ctx.save();
        ctx.translate(lf.x, lf.y);
        ctx.rotate(lf.rot);
        ctx.fillStyle = lf.color;
        ctx.beginPath();
        ctx.moveTo(0, -lf.size);
        ctx.quadraticCurveTo(lf.size * 0.8, 0, 0, lf.size);
        ctx.quadraticCurveTo(-lf.size * 0.8, 0, 0, -lf.size);
        ctx.fill();
        ctx.restore();
      }
    }

    function renderAuroraRibbons(t, parallaxX, parallaxY) {
      drawBaseDriftPhoto(t, parallaxX, parallaxY, 0.88);
      var ribbons = [
        { color: 'rgba(45, 212, 191, 0.28)', amp: 26, yRatio: 0.34, speed: 0.8 },
        { color: 'rgba(129, 140, 248, 0.25)', amp: 32, yRatio: 0.52, speed: -0.65 },
        { color: 'rgba(56, 189, 248, 0.22)', amp: 20, yRatio: 0.68, speed: 1.05 },
      ];
      for (var r = 0; r < ribbons.length; r++) {
        var rb = ribbons[r];
        ctx.beginPath();
        var baseY = height * rb.yRatio + parallaxY * 0.3;
        ctx.moveTo(0, 0);
        for (var x = 0; x <= width; x += 14) {
          var y = baseY + Math.sin(x * 0.015 + t * rb.speed + r) * rb.amp + Math.cos(x * 0.008 - t * 0.5) * 12;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, 0);
        ctx.closePath();
        ctx.fillStyle = rb.color;
        ctx.fill();
      }
      drawSheen(t, 0.12, 0.18);
    }

    function renderFireworksSpark(elapsed, t, parallaxX, parallaxY) {
      drawBaseDriftPhoto(t, parallaxX, parallaxY, 0.88);
      if (elapsed - lastBurstAt > 1100 || fireworkBursts.length === 0) {
        lastBurstAt = elapsed;
        var cx = width * (0.2 + Math.random() * 0.6);
        var cy = height * (0.2 + Math.random() * 0.45);
        var burstColors = ['#FDE047', '#F472B6', '#38BDF8', '#FB923C', '#FFFFFF'];
        var col = burstColors[Math.floor(Math.random() * burstColors.length)];
        for (var s = 0; s < 22; s++) {
          var ang = (Math.PI * 2 * s) / 22 + (Math.random() - 0.5) * 0.2;
          var spd = 0.8 + Math.random() * 2.1;
          fireworkBursts.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            alpha: 1,
            color: col,
            size: 1.5 + Math.random() * 1.8,
          });
        }
        if (fireworkBursts.length > 140) fireworkBursts.splice(0, fireworkBursts.length - 140);
      }
      for (var i = fireworkBursts.length - 1; i >= 0; i--) {
        var sp = fireworkBursts[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.02;
        sp.alpha *= 0.965;
        if (sp.alpha < 0.04) {
          fireworkBursts.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = sp.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function renderStarfieldWarp(t, parallaxX, parallaxY) {
      drawBaseDriftPhoto(t, parallaxX, parallaxY, 0.88);
      ensureEffectParticles(64, function () {
        return {
          x: Math.random() * Math.max(320, width),
          y: Math.random() * Math.max(260, height),
          r: 0.7 + Math.random() * 1.9,
          phase: Math.random() * Math.PI * 2,
          speed: 0.15 + Math.random() * 0.45,
        };
      });
      for (var i = 0; i < effectParticles.length; i++) {
        var st = effectParticles[i];
        st.x -= st.speed;
        if (st.x < -6) { st.x = width + 6; st.y = Math.random() * height; }
        var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + st.phase));
        ctx.beginPath();
        ctx.arc(st.x + parallaxX * 0.25, st.y + parallaxY * 0.25, st.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + tw.toFixed(2) + ')';
        ctx.fill();
      }
      drawSheen(t, 0.09, 0.15);
    }

    function renderNeonGrid(t, parallaxX, parallaxY) {
      drawBaseDriftPhoto(t, parallaxX, parallaxY, 0.85);
      var horizonY = height * 0.46 + parallaxY * 0.3;
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.34)';
      ctx.lineWidth = 1;
      for (var v = -6; v <= 6; v++) {
        ctx.beginPath();
        ctx.moveTo(width / 2 + v * 20 + parallaxX * 0.4, horizonY);
        ctx.lineTo(width / 2 + v * 85, height);
        ctx.stroke();
      }
      for (var h = 0; h < 7; h++) {
        var prog = ((h / 7) + (t * 0.28) % (1 / 7)) % 1;
        var yLine = horizonY + Math.pow(prog, 1.7) * (height - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, yLine);
        ctx.lineTo(width, yLine);
        ctx.strokeStyle = 'rgba(56, 189, 248, ' + (0.14 + prog * 0.3).toFixed(2) + ')';
        ctx.stroke();
      }
      ctx.restore();
      drawSheen(t, 0.14, 0.25);
    }

    function renderBokehLights(t, parallaxX, parallaxY) {
      drawBaseDriftPhoto(t, parallaxX, parallaxY, 0.92);
      ensureEffectParticles(16, function () {
        return {
          x: Math.random() * Math.max(320, width),
          y: Math.random() * Math.max(260, height),
          r: 18 + Math.random() * 28,
          vx: (Math.random() - 0.5) * 0.28,
          vy: -0.15 - Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2,
        };
      });
      for (var i = 0; i < effectParticles.length; i++) {
        var b = effectParticles[i];
        b.x += b.vx;
        b.y += b.vy;
        if (b.y < -b.r) { b.y = height + b.r; b.x = Math.random() * width; }
        if (b.x < -b.r) b.x = width + b.r;
        if (b.x > width + b.r) b.x = -b.r;
        var a = 0.08 + 0.09 * Math.sin(t * 1.2 + b.phase);
        var grad = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r);
        grad.addColorStop(0, 'rgba(255, 255, 255, ' + (a * 1.4).toFixed(3) + ')');
        grad.addColorStop(0.6, 'rgba(255, 255, 255, ' + (a * 0.5).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function renderMatrixRain(t, parallaxX, parallaxY) {
      drawBaseDriftPhoto(t, parallaxX, parallaxY, 0.9);
      ensureEffectParticles(22, function (idx) {
        return {
          x: ((idx + 0.5) / 22) * Math.max(320, width),
          y: Math.random() * Math.max(260, height),
          len: 26 + Math.random() * 44,
          vy: 1.2 + Math.random() * 1.8,
        };
      });
      var cols = effectParticles.length;
      for (var i = 0; i < cols; i++) {
        var drop = effectParticles[i];
        drop.x = ((i + 0.5) / cols) * width;
        drop.y += drop.vy;
        if (drop.y - drop.len > height) drop.y = -drop.len;
        var grad = ctx.createLinearGradient(drop.x, drop.y - drop.len, drop.x, drop.y);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.8, 'rgba(255, 255, 255, 0.22)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0.65)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y - drop.len);
        ctx.lineTo(drop.x, drop.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(drop.x, drop.y, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.fill();
      }
    }

    function renderFrame(now, animate) {
      ctx.clearRect(0, 0, width, height);
      if (!animate) {
        if (loadedImage) drawCoverImage(loadedImage, 0, 0, 1.02, 0);
        return;
      }
      var elapsed = now - startTime;
      var t = elapsed * 0.001;
      pointer.currentX += (pointer.targetX - pointer.currentX) * 0.08;
      pointer.currentY += (pointer.targetY - pointer.currentY) * 0.08;
      var parallaxX = (pointer.currentX - 0.5) * -14;
      var parallaxY = (pointer.currentY - 0.5) * -10;

      switch (activeEffect) {
        case 'zoom-pan': renderZoomPan(elapsed, t, parallaxX, parallaxY); break;
        case 'wave-ripple': renderWaveRipple(elapsed, t, parallaxX, parallaxY); break;
        case 'curtain-split': renderCurtainSplit(elapsed, t, parallaxX, parallaxY); break;
        case 'parallax-glow': renderParallaxGlow(elapsed, t); break;
        case 'confetti-burst': renderConfettiBurst(t, parallaxX, parallaxY); break;
        case 'snowfall-drift': renderSnowfallDrift(t, parallaxX, parallaxY); break;
        case 'sakura-petals': renderSakuraPetals(t, parallaxX, parallaxY); break;
        case 'autumn-leaves': renderAutumnLeaves(t, parallaxX, parallaxY); break;
        case 'aurora-ribbons': renderAuroraRibbons(t, parallaxX, parallaxY); break;
        case 'fireworks-spark': renderFireworksSpark(elapsed, t, parallaxX, parallaxY); break;
        case 'starfield-warp': renderStarfieldWarp(t, parallaxX, parallaxY); break;
        case 'neon-grid': renderNeonGrid(t, parallaxX, parallaxY); break;
        case 'bokeh-lights': renderBokehLights(t, parallaxX, parallaxY); break;
        case 'matrix-rain': renderMatrixRain(t, parallaxX, parallaxY); break;
        case 'slice-kenburns':
        default: renderSliceKenBurns(elapsed, t, parallaxX, parallaxY); break;
      }
      drawInteractiveRipples();
    }

    function tick(now) {
      renderFrame(now, true);
      rafId = window.requestAnimationFrame(tick);
    }

    startTime = performance.now();
    resizeCanvas();

    var resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(function () {
            resizeCanvas();
            if (prefersReducedMotion) renderFrame(performance.now(), false);
          })
        : null;
    if (resizeObserver) resizeObserver.observe(container);

    function handleMotionChange(e) {
      prefersReducedMotion = e.matches;
      window.cancelAnimationFrame(rafId);
      if (prefersReducedMotion) renderFrame(performance.now(), false);
      else {
        startTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    }

    container.addEventListener('mousemove', onMouseMove, { passive: true });
    container.addEventListener('mouseenter', onMouseEnter, { passive: true });
    container.addEventListener('mouseleave', onMouseLeave);
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: true });
    if (reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener('change', handleMotionChange);
    }

    if (prefersReducedMotion) renderFrame(performance.now(), false);
    else rafId = window.requestAnimationFrame(tick);

    return function destroy() {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      container.removeEventListener('mousemove', onMouseMove);
      container.removeEventListener('mouseenter', onMouseEnter);
      container.removeEventListener('mouseleave', onMouseLeave);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      if (reducedMotionQuery.removeEventListener) {
        reducedMotionQuery.removeEventListener('change', handleMotionChange);
      }
    };
  }

  global.ArJenEffects = {
    mountCardBackground: mountCardBackground,
    mountBannerEffect: mountBannerEffect,
  };
})(window);
