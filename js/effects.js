/* ============================================================================
   7 — Celebration Canvas Confetti & Non-Blocking Kinetic Animations
   ============================================================================ */
(function (global) {
  'use strict';

  let canvas = null;
  let ctx = null;
  let particles = [];
  let rafId = null;

  function ensureCanvas() {
    if (!canvas) {
      canvas = document.getElementById('fxCanvas');
      if (canvas) {
        ctx = canvas.getContext('2d');
        resize();
        global.addEventListener('resize', resize);
      }
    }
    return !!ctx;
  }

  function resize() {
    if (!canvas) return;
    canvas.width = global.innerWidth;
    canvas.height = global.innerHeight;
  }

  function spawnConfetti(options) {
    if (!ensureCanvas()) return;
    const opts = options || {};
    const count = opts.count || 75;
    const colors = opts.colors || ['#10B981', '#34D399', '#FBBF24', '#38BDF8', '#FFFFFF', '#F59E0B'];
    const originX = opts.x != null ? opts.x : canvas.width / 2;
    const originY = opts.y != null ? opts.y : canvas.height * 0.42;
    const spread = opts.spread || 14;

    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * Math.PI * 2);
      const speed = (Math.random() * 0.75 + 0.35) * spread;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (opts.lift || 4.5),
        size: Math.random() * 7 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        gravity: opts.gravity || 0.24,
        drag: 0.985,
        life: 1,
        decay: Math.random() * 0.011 + 0.008,
        shape: Math.random() > 0.35 ? 'rect' : 'circle'
      });
    }

    if (!rafId) loop();
  }

  function loop() {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > canvas.height + 40) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      rafId = requestAnimationFrame(loop);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      rafId = null;
    }
  }

  function triggerVignette(kind) {
    const el = document.createElement('div');
    el.className = 'flash-vignette ' + kind;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 700);
  }

  function triggerBanner(kind, mainText, subText, duration) {
    const overlay = document.getElementById('animOverlay');
    if (!overlay) return;
    overlay.innerHTML =
      '<div class="kinetic-banner ' + kind + '">' +
        '<div class="k-main">' + mainText + '</div>' +
        (subText ? '<div class="k-sub">' + subText + '</div>' : '') +
      '</div>';
    setTimeout(() => {
      if (overlay.querySelector('.' + kind)) overlay.innerHTML = '';
    }, duration || 1450);
  }

  function floatRun(text, x, y, type) {
    const el = document.createElement('div');
    el.className = 'float-run ' + (type || 'run');
    el.textContent = text;
    el.style.left = (x || global.innerWidth / 2) + 'px';
    el.style.top = (y || global.innerHeight * 0.55) + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 880);
  }

  function celebrateFour(x, y) {
    triggerVignette('four');
    triggerBanner('four', 'FOUR!', 'BOUNDARY', 1350);
    spawnConfetti({
      count: 42,
      colors: ['#38BDF8', '#0EA5E9', '#34D399', '#E0F2FE'],
      x: x || global.innerWidth / 2,
      y: y || global.innerHeight * 0.52,
      spread: 11,
      lift: 5
    });
  }

  function celebrateSix(x, y) {
    triggerVignette('six');
    triggerBanner('six', 'SIX!', 'MAXIMUM!', 1700);
    spawnConfetti({
      count: 95,
      colors: ['#10B981', '#34D399', '#FDE047', '#FBBF24', '#FFFFFF'],
      x: global.innerWidth * 0.5,
      y: global.innerHeight * 0.45,
      spread: 15,
      lift: 6.5
    });
    setTimeout(() => {
      spawnConfetti({
        count: 50,
        colors: ['#FBBF24', '#34D399', '#38BDF8'],
        x: global.innerWidth * 0.28,
        y: global.innerHeight * 0.55,
        spread: 12,
        lift: 7
      });
      spawnConfetti({
        count: 50,
        colors: ['#FBBF24', '#34D399', '#38BDF8'],
        x: global.innerWidth * 0.72,
        y: global.innerHeight * 0.55,
        spread: 12,
        lift: 7
      });
    }, 180);
  }

  function celebrateWicket() {
    triggerVignette('wicket');
    triggerBanner('wicket', 'WICKET!', 'OUT!', 1500);
    spawnConfetti({
      count: 48,
      colors: ['#EF4444', '#F87171', '#FCA5A5', '#FBBF24'],
      x: global.innerWidth / 2,
      y: global.innerHeight * 0.46,
      spread: 12,
      lift: 3.5,
      gravity: 0.34
    });
  }

  function showOverComplete(overNum, runs, wickets, isMaiden) {
    const old = document.querySelector('.over-complete-toast');
    if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'over-complete-toast';
    const wktTxt = wickets > 0 ? ' • ' + wickets + (wickets === 1 ? ' Wicket' : ' Wickets') : '';
    const extraTxt = isMaiden ? ' • MAIDEN!' : ' • ' + runs + (runs === 1 ? ' Run' : ' Runs') + wktTxt;
    el.textContent = 'OVER ' + overNum + ' COMPLETE' + extraTxt;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2050);
  }

  function celebrateTossWin() {
    spawnConfetti({
      count: 68,
      colors: ['#FBBF24', '#FDE047', '#10B981', '#FFFFFF'],
      x: global.innerWidth / 2,
      y: global.innerHeight * 0.36,
      spread: 13,
      lift: 5.5
    });
  }

  function celebrateMatchWin() {
    spawnConfetti({
      count: 110,
      colors: ['#FBBF24', '#10B981', '#34D399', '#38BDF8', '#FFFFFF', '#F59E0B'],
      x: global.innerWidth * 0.5,
      y: global.innerHeight * 0.32,
      spread: 16,
      lift: 7
    });
    setTimeout(() => {
      spawnConfetti({
        count: 65,
        colors: ['#FDE047', '#34D399', '#38BDF8'],
        x: global.innerWidth * 0.22,
        y: global.innerHeight * 0.4,
        spread: 13,
        lift: 6
      });
      spawnConfetti({
        count: 65,
        colors: ['#FDE047', '#34D399', '#38BDF8'],
        x: global.innerWidth * 0.78,
        y: global.innerHeight * 0.4,
        spread: 13,
        lift: 6
      });
    }, 320);
  }

  function showToast(message, type) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.textContent = message;
    container.appendChild(t);
    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transition = 'opacity 0.2s ease';
      setTimeout(() => t.remove(), 220);
    }, 2400);
  }

  global.CricketFX = {
    spawnConfetti,
    floatRun,
    celebrateFour,
    celebrateSix,
    celebrateWicket,
    showOverComplete,
    celebrateTossWin,
    celebrateMatchWin,
    showToast
  };
})(window);
