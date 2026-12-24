/* ============================================================================
   7 — Main Application Controller & View Renderer
   ============================================================================ */
(function () {
  'use strict';

  const Icons = window.CricketIcons;
  const AudioFX = window.CricketAudio;
  const Store = window.CricketStorage;
  const Engine = window.CricketEngine;
  const FX = window.CricketFX;
  const esc = Icons.escapeHtml;

  const OVER_PRESETS = [2, 5, 6, 8, 10, 12, 15, 20, 50];
  const SAMPLE_SQUAD_A = ['Aarav', 'Rohan', 'Vihaan', 'Kabir', 'Aditya', 'Dev', 'Karan', 'Arjun', 'Siddharth', 'Nikhil', 'Rahul'];
  const SAMPLE_SQUAD_B = ['Virat', 'Ishaan', 'Reyansh', 'Aryan', 'Dhruv', 'Pranav', 'Harsh', 'Kunal', 'Manav', 'Om', 'Yash'];

  const THEMES = [
    { id: 'gold-yellow', name: '7 Dark Gold',  sub: 'Premium Default', swatch: 'linear-gradient(135deg,#080B12 42%,#F5C842 100%)', meta: '#080B12' },
    { id: 'dark-green',  name: 'Dark Green',   sub: 'Classic Cricket', swatch: 'linear-gradient(135deg,#060A13 45%,#10B981 100%)', meta: '#060A13' },
    { id: 'light',       name: 'Light Theme',  sub: 'Bright & Clean',  swatch: 'linear-gradient(135deg,#F8FAFC 45%,#10B981 100%)', meta: '#F1F5F9' },
    { id: 'dark-black',  name: 'Dark Black',   sub: 'AMOLED Pitch',    swatch: 'linear-gradient(135deg,#000000 50%,#22C55E 100%)', meta: '#000000' },
    { id: 'blue-sports', name: 'Blue Sports',  sub: 'Stadium Navy',    swatch: 'linear-gradient(135deg,#040B1A 45%,#3B82F6 100%)', meta: '#040B1A' },
    { id: 'purple',      name: 'Purple Theme', sub: 'Royal Violet',    swatch: 'linear-gradient(135deg,#0B0516 45%,#A855F7 100%)', meta: '#0B0516' }
  ];

  const ACCENT_OPTIONS = [
    { id: 'default', label: 'Default', c3: null, c4: null, c5: null, c6: null, color: '#64748B' },
    { id: 'yellow',  label: 'Yellow',  c3: '#FEF08A', c4: '#FACC15', c5: '#EAB308', c6: '#CA8A04', color: '#FACC15' },
    { id: 'emerald', label: 'Green',   c3: '#6EE7B7', c4: '#34D399', c5: '#10B981', c6: '#059669', color: '#10B981' },
    { id: 'cyan',    label: 'Cyan',    c3: '#7DD3FC', c4: '#38BDF8', c5: '#0EA5E9', c6: '#0284C7', color: '#0EA5E9' },
    { id: 'blue',    label: 'Blue',    c3: '#93C5FD', c4: '#60A5FA', c5: '#3B82F6', c6: '#2563EB', color: '#3B82F6' },
    { id: 'gold',    label: 'Gold',    c3: '#FDE68A', c4: '#FBBF24', c5: '#F59E0B', c6: '#D97706', color: '#F59E0B' },
    { id: 'purple',  label: 'Purple',  c3: '#E9D5FF', c4: '#C084FC', c5: '#A855F7', c6: '#7E22CE', color: '#A855F7' },
    { id: 'crimson', label: 'Red',     c3: '#FCA5A5', c4: '#F87171', c5: '#EF4444', c6: '#DC2626', color: '#EF4444' },
    { id: 'lime',    label: 'Lime',    c3: '#BEF264', c4: '#A3E635', c5: '#84CC16', c6: '#65A30D', color: '#84CC16' },
    { id: 'rose',    label: 'Rose',    c3: '#FDA4AF', c4: '#FB7185', c5: '#F43F5E', c6: '#E11D48', color: '#F43F5E' }
  ];

  const STD_BUTTON_META = [
    { key: 'run_0', label: '0 Run (Dot)' },
    { key: 'run_1', label: '1 Run' },
    { key: 'run_2', label: '2 Runs' },
    { key: 'run_3', label: '3 Runs' },
    { key: 'run_4', label: '4 Runs (Four)' },
    { key: 'run_5', label: '5 Runs' },
    { key: 'run_6', label: '6 Runs (Six)' },
    { key: 'wicket', label: 'Wicket (OUT)' },
    { key: 'wide', label: 'Wide Ball' },
    { key: 'noball', label: 'No Ball' },
    { key: 'bye', label: 'Bye' },
    { key: 'legbye', label: 'Leg Bye' },
    { key: 'undo', label: 'Undo Button' },
    { key: 'end_innings', label: 'End Innings Button' }
  ];

  const CUSTOM_BTN_TYPES = [
    { id: 'run', label: 'Bat Run (legal ball)' },
    { id: 'bonus', label: 'Bonus Run (no ball count)' },
    { id: 'wide', label: 'Wide Extra (no ball count)' },
    { id: 'noball', label: 'No Ball Extra (no ball count)' },
    { id: 'bye', label: 'Bye Extra (legal ball)' },
    { id: 'legbye', label: 'Leg Bye Extra (legal ball)' },
    { id: 'wicket', label: 'Wicket + Runs' }
  ];

  /* ---------------- APP STATE ---------------- */
  let settings = Store.getDefaultSettings();
  let teams = [];
  let liveMatch = null;
  let currentScreen = 'home';

  // View state
  let oversTab = 1;
  let scorecardTab = 1;
  let historyFilter = 'all';
  let detailMatchId = null;
  let detailTab = 'scorecard'; // scorecard | overs
  let detailInnTab = 1;

  // Setup wizard draft
  let setup = resetSetupDraft('detailed');
  let nextTeamSlot = 1;

  // Toss draft
  let tossDraft = {
    standalone: false,
    style: 'heads-tails',
    metal: 'gold',
    callerIndex: 1, // 1 or 2
    call: 'A',      // 'A' or 'B'
    flipping: false,
    landed: null,   // 'A' or 'B'
    resultLabel: null,
    winnerId: null,
    winnerName: null,
    decision: null
  };

  // Opener picker draft
  let openerDraft = { striker: '', nonStriker: '', bowler: '' };

  function resetSetupDraft(mode) {
    const t1 = teams[0] || Icons.DEFAULT_TEAMS[0];
    const t2 = teams[1] || Icons.DEFAULT_TEAMS[1];
    return {
      mode: mode || 'detailed',
      step: 1, // 1: teams, 2: overs & players
      team1Id: t1.id,
      team2Id: t2.id,
      totalOvers: 10,
      usePlayers: mode === 'detailed',
      activeRosterTab: 1,
      squad1: [],
      squad2: []
    };
  }

  function getTeamById(id) {
    return teams.find(t => t.id === id) || teams[0] || Icons.DEFAULT_TEAMS[0];
  }

  function formatDateShort(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) +
        ' • ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return 'Recent Match';
    }
  }

  function renderBallPill(d, sizeClass) {
    let cls = 'ball-pill ' + (sizeClass || '');
    if (d.kind === 'dot') cls += ' dot';
    else if (d.kind === 'four') cls += ' four';
    else if (d.kind === 'six') cls += ' six';
    else if (d.kind === 'wicket') cls += ' wicket';
    else if (d.kind === 'wd') cls += ' extra';
    else if (d.kind === 'nb') cls += ' nb';
    else if (d.kind === 'b' || d.kind === 'lb') cls += ' bye';
    return '<span class="' + cls + '">' + esc(d.label) + '</span>';
  }

  /* ---------------- INIT ---------------- */
  function init() {
    Store.migrateLegacyMatches();
    settings = Store.loadSettings();
    applyThemeSettings();
    AudioFX.setEnabled(settings.soundEnabled);
    teams = Store.loadTeams();
    liveMatch = Store.loadLiveMatch();

    // Hydrate static icons & 7 brand mark
    Icons.hydrateStaticIcons(document);
    const brandSvg = Icons.get('logo7');
    const deskMark = document.getElementById('brandMarkDesktop');
    const mobMark = document.getElementById('brandMarkMobile');
    const splashLogo = document.getElementById('splashLogo');
    if (deskMark) deskMark.innerHTML = brandSvg;
    if (mobMark) mobMark.innerHTML = brandSvg;
    if (splashLogo) splashLogo.innerHTML = brandSvg;

    bindGlobalEvents();
    lockMobileZoom();
    updateSoundUI();
    updateNavBadges();

    // Initialize PWA Service Worker, update notifications & optional Install App prompt
    initPWA();

    // Preserve active screen on page reload (live match data stays safe in LocalStorage)
    let startScreen = 'home';
    try {
      const savedScreen = sessionStorage.getItem('cricket_active_screen');
      if (savedScreen && ['home', 'live', 'overs', 'scorecard', 'openers', 'break', 'result', 'history'].includes(savedScreen)) {
        if ((savedScreen === 'live' || savedScreen === 'overs' || savedScreen === 'scorecard' || savedScreen === 'openers' || savedScreen === 'break' || savedScreen === 'result') && !liveMatch) {
          startScreen = 'home';
        } else if (savedScreen === 'live' && liveMatch) {
          startScreen = liveMatch.phase === 'openers' ? 'openers'
            : liveMatch.phase === 'break' ? 'break'
            : liveMatch.phase === 'finished' ? 'result'
            : 'live';
        } else {
          startScreen = savedScreen;
        }
      }
    } catch (e) {}
    navigate(startScreen);

    // Smoothly dismiss branded splash loader
    const splash = document.getElementById('splashScreen');
    if (splash) {
      setTimeout(() => splash.classList.add('hide'), 380);
      setTimeout(() => splash.remove(), 800);
    }
  }

  /* ---------------- PWA: INSTALL PROMPT, SERVICE WORKER & UPDATES ---------------- */
  let deferredInstallPrompt = null;
  let waitingSW = null;

  function isStandaloneMode() {
    try {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    } catch (e) {
      return false;
    }
  }

  function isIosSafari() {
    const ua = window.navigator.userAgent || '';
    const isIos = /iphone|ipad|ipod/i.test(ua);
    const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios|opios/i.test(ua);
    return isIos && isSafari;
  }

  function setInstallButtonsVisible(show) {
    const tb = document.getElementById('topbarInstallBtn');
    const sb = document.getElementById('sidebarInstallBtn');
    if (tb) tb.classList.toggle('hidden', !show);
    if (sb) sb.classList.toggle('hidden', !show);
  }

  function openIosInstallModal() {
    openModal(
      '<div class="modal-head">' +
        '<h3>Install 7 Cricket</h3>' +
        '<button class="modal-close" id="iosInstClose">' + Icons.get('x') + '</button>' +
      '</div>' +
      '<p class="text-muted" style="margin:0 0 14px;font-size:13.5px;line-height:1.5">Install 7 Cricket on your iPhone for fullscreen scoring with no browser address bar.</p>' +
      '<div class="pp-list">' +
        '<div class="pp-section" style="display:flex;align-items:center;gap:12px">' +
          '<span class="badge badge-gold">1</span>' +
          '<p>Tap the <strong>Share</strong> icon ' + Icons.get('share') + ' in Safari\'s toolbar.</p>' +
        '</div>' +
        '<div class="pp-section" style="display:flex;align-items:center;gap:12px">' +
          '<span class="badge badge-gold">2</span>' +
          '<p>Scroll down and tap <strong>Add to Home Screen</strong>.</p>' +
        '</div>' +
        '<div class="pp-section" style="display:flex;align-items:center;gap:12px">' +
          '<span class="badge badge-gold">3</span>' +
          '<p>Tap <strong>Add</strong> — 7 Cricket opens fullscreen like a native app!</p>' +
        '</div>' +
      '</div>' +
      '<div class="row mt-3"><button class="btn btn-primary" style="flex:1" id="iosInstDone">Got it</button></div>'
    );
    document.getElementById('iosInstClose').onclick = closeModal;
    document.getElementById('iosInstDone').onclick = closeModal;
  }

  async function triggerInstallPrompt() {
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          setInstallButtonsVisible(false);
          FX.showToast('7 Cricket installed!');
        }
      } catch (e) {}
      deferredInstallPrompt = null;
    } else if (isIosSafari() && !isStandaloneMode()) {
      openIosInstallModal();
    }
  }

  function showUpdateBanner(worker) {
    waitingSW = worker;
    const banner = document.getElementById('pwaUpdateBanner');
    if (banner) banner.classList.remove('hidden');
  }

  function initPWA() {
    const tb = document.getElementById('topbarInstallBtn');
    const sb = document.getElementById('sidebarInstallBtn');
    if (tb) tb.addEventListener('click', triggerInstallPrompt);
    if (sb) sb.addEventListener('click', triggerInstallPrompt);

    const refreshBtn = document.getElementById('pwaUpdateRefreshBtn');
    const dismissBtn = document.getElementById('pwaUpdateDismissBtn');
    const banner = document.getElementById('pwaUpdateBanner');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        if (waitingSW) {
          waitingSW.postMessage({ type: 'SKIP_WAITING' });
        } else {
          window.location.reload();
        }
      });
    }
    if (dismissBtn && banner) {
      dismissBtn.addEventListener('click', () => banner.classList.add('hidden'));
    }

    // Hide install UI if already running standalone
    if (isStandaloneMode()) {
      setInstallButtonsVisible(false);
    } else if (isIosSafari()) {
      setInstallButtonsVisible(true);
    }

    // Android Chrome Install App prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (!isStandaloneMode()) setInstallButtonsVisible(true);
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      setInstallButtonsVisible(false);
      FX.showToast('7 Cricket added to your home screen!');
    });

    // Register Service Worker only on HTTP(S) origins (keeps file:// error-free)
    const isSecure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!isSecure || !('serviceWorker' in navigator)) return;

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .then((reg) => {
        // If an updated worker is already waiting, prompt user immediately
        if (reg.waiting && navigator.serviceWorker.controller) {
          showUpdateBanner(reg.waiting);
        }

        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              showUpdateBanner(newWorker);
            }
          });
        });

        // Check for updates when returning to the installed app & periodically
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {});
          }
        });
        setInterval(() => {
          reg.update().catch(() => {});
        }, 30 * 60 * 1000);
      })
      .catch(() => {});
  }

  function lockMobileZoom() {
    // Only block multi-touch pinch zoom — never block single-finger scroll, taps, or pull-to-refresh
    document.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches.length > 1) {
        e.preventDefault();
      }
    }, { passive: false });

    document.addEventListener('touchmove', (e) => {
      if (e.touches && e.touches.length > 1) {
        e.preventDefault();
      }
    }, { passive: false });

    // Prevent iOS Safari pinch / gesture zoom
    ['gesturestart', 'gesturechange', 'gestureend'].forEach((evtName) => {
      document.addEventListener(evtName, (e) => {
        e.preventDefault();
      }, { passive: false });
    });

    // Prevent Ctrl/Cmd + wheel or zoom keyboard shortcuts (does NOT block F5 / Ctrl+R reload)
    document.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    }, { passive: false });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '-' || e.key === '=' || e.key === '0')) {
        e.preventDefault();
      }
    });
  }

  function bindGlobalEvents() {
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', () => {
        const target = el.getAttribute('data-nav');
        if (target === 'live') {
          if (!liveMatch) {
            FX.showToast('Start a match first!', 'warn');
            navigate('home');
            return;
          }
          if (liveMatch.phase === 'openers') navigate('openers');
          else if (liveMatch.phase === 'break') navigate('break');
          else if (liveMatch.phase === 'finished') navigate('result');
          else navigate('live');
          return;
        }
        if ((target === 'overs' || target === 'scorecard') && !liveMatch) {
          FX.showToast('No live match active. Open History to view past matches.', 'warn');
          navigate('history');
          return;
        }
        navigate(target);
      });
    });

    document.getElementById('topbarBackBtn').addEventListener('click', handleBack);
    document.getElementById('topbarSoundBtn').addEventListener('click', toggleSound);
    document.getElementById('sidebarSoundBtn').addEventListener('click', toggleSound);
    const tbTheme = document.getElementById('topbarThemeBtn');
    if (tbTheme) tbTheme.addEventListener('click', openThemeModal);
    const sbTheme = document.getElementById('sidebarThemeBtn');
    if (sbTheme) sbTheme.addEventListener('click', openThemeModal);
    document.getElementById('topbarSettingsBtn').addEventListener('click', openMatchSettingsModal);
    document.getElementById('sidebarSettingsBtn').addEventListener('click', openMatchSettingsModal);
    document.getElementById('topbarNewMatchBtn').addEventListener('click', confirmNewMatchFromLive);
    document.getElementById('sidebarNewMatchBtn').addEventListener('click', () => {
      if (liveMatch && liveMatch.phase !== 'finished') confirmNewMatchFromLive();
      else navigate('home');
    });

    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') {
        const sheet = document.getElementById('modalSheet');
        if (sheet && sheet.dataset.locked === '1') return;
        closeModal();
      }
    });
  }

  function handleBack() {
    if (currentScreen === 'setup') {
      if (setup.mode === 'detailed' && setup.step === 2) {
        setup.step = 1;
        renderSetup();
      } else {
        navigate('home');
      }
    } else if (currentScreen === 'toss') {
      navigate(tossDraft.standalone ? 'home' : 'setup');
    } else if (currentScreen === 'history-detail') {
      navigate('history');
    } else if (currentScreen === 'overs' || currentScreen === 'scorecard') {
      if (liveMatch && liveMatch.phase === 'finished') navigate('result');
      else if (liveMatch && liveMatch.phase === 'live') navigate('live');
      else navigate('home');
    } else {
      navigate('home');
    }
  }

  function toggleSound() {
    settings.soundEnabled = !settings.soundEnabled;
    Store.saveSettings(settings);
    AudioFX.setEnabled(settings.soundEnabled);
    updateSoundUI();
    if (settings.soundEnabled) AudioFX.playTap();
    FX.showToast(settings.soundEnabled ? 'Sound effects ON' : 'Sound effects muted');
  }

  function applyThemeSettings() {
    const root = document.documentElement;
    const thId = settings.theme || 'gold-yellow';
    root.setAttribute('data-theme', thId);
    root.setAttribute('data-bg', settings.bgStyle || 'gradient');
    root.setAttribute('data-btn-tint', settings.buttonColor || 'default');

    // Accent override
    const acc = ACCENT_OPTIONS.find(a => a.id === settings.accent);
    if (acc && acc.id !== 'default' && acc.c5) {
      root.style.setProperty('--emerald-300', acc.c3);
      root.style.setProperty('--emerald-400', acc.c4);
      root.style.setProperty('--emerald-500', acc.c5);
      root.style.setProperty('--emerald-600', acc.c6);
      root.style.setProperty('--emerald-glow', acc.c5 + '47');
      root.style.setProperty('--border-emerald', acc.c5 + '73');
    } else {
      root.style.removeProperty('--emerald-300');
      root.style.removeProperty('--emerald-400');
      root.style.removeProperty('--emerald-500');
      root.style.removeProperty('--emerald-600');
      root.style.removeProperty('--emerald-glow');
      root.style.removeProperty('--border-emerald');
    }

    const thObj = THEMES.find(t => t.id === thId);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme && thObj) metaTheme.setAttribute('content', thObj.meta);
  }

  function updateSoundUI() {
    const icon = settings.soundEnabled ? Icons.get('volumeOn') : Icons.get('volumeOff');
    const topBtn = document.getElementById('topbarSoundBtn');
    const topIcon = document.getElementById('topbarSoundIcon');
    const sideIcon = document.getElementById('sidebarSoundIcon');
    const sideLbl = document.getElementById('sidebarSoundLabel');
    if (topIcon) topIcon.innerHTML = icon;
    if (sideIcon) sideIcon.innerHTML = icon;
    if (sideLbl) sideLbl.textContent = settings.soundEnabled ? 'Sound On' : 'Sound Muted';
    if (topBtn) topBtn.classList.toggle('muted', !settings.soundEnabled);
  }

  function updateNavBadges() {
    const hasLive = !!(liveMatch && liveMatch.phase !== 'finished');
    const count = Store.listMatches().length;

    document.getElementById('sideLiveBadge').classList.toggle('hidden', !hasLive);
    document.getElementById('botLiveDot').classList.toggle('hidden', !hasLive);

    const sideHist = document.getElementById('sideHistoryCount');
    sideHist.textContent = String(count);
    sideHist.classList.toggle('hidden', count === 0);

    const showSettings = !!(liveMatch && (currentScreen === 'live' || currentScreen === 'overs' || currentScreen === 'scorecard' || currentScreen === 'break' || currentScreen === 'openers'));
    document.getElementById('topbarSettingsBtn').classList.toggle('hidden', !showSettings);
    document.getElementById('sidebarSettingsBtn').classList.toggle('hidden', !showSettings);
    document.getElementById('topbarNewMatchBtn').classList.toggle('hidden', !(currentScreen === 'live' || currentScreen === 'result'));
  }

  function updateTopbar(screen) {
    const titleEl = document.getElementById('topbarTitle');
    const subEl = document.getElementById('topbarSub');
    const backBtn = document.getElementById('topbarBackBtn');

    const map = {
      home: { t: '7 Cricket', s: 'Every Run. Every Moment.', back: false },
      setup: { t: setup.mode === 'detailed' ? 'Detailed Match Setup' : 'Quick Match Setup', s: setup.mode === 'detailed' ? 'Step ' + setup.step + ' of 2' : 'Teams & Overs', back: true },
      toss: { t: 'Coin Toss', s: tossDraft.standalone ? 'Quick Coin Flip' : 'Decide Who Bats First', back: true },
      openers: { t: 'Select Openers', s: liveMatch ? ('Innings ' + liveMatch.currentInningsNumber) : '', back: false },
      live: { t: liveMatch ? (liveMatch.team1.name + ' vs ' + liveMatch.team2.name) : 'Live Match', s: liveMatch ? (liveMatch.mode === 'detailed' ? 'Detailed Scoring' : 'Quick Scoring') + ' • ' + liveMatch.totalOvers + ' Overs' : '', back: false },
      break: { t: 'Innings Break', s: 'First Innings Complete', back: false },
      result: { t: 'Match Result', s: 'Full Time', back: false },
      overs: { t: 'Over History', s: liveMatch ? liveMatch.totalOvers + ' Overs Match' : '', back: true },
      scorecard: { t: 'Full Scorecard', s: liveMatch ? (liveMatch.team1.name + ' vs ' + liveMatch.team2.name) : '', back: true },
      history: { t: 'Match History', s: Store.listMatches().length + ' Saved Matches', back: false },
      'history-detail': { t: 'Match Scorecard', s: 'Saved Match Archive', back: true }
    };

    const meta = map[screen] || map.home;
    titleEl.textContent = meta.t;
    subEl.textContent = meta.s;
    backBtn.classList.toggle('hidden', !meta.back);
  }

  function navigate(screen) {
    currentScreen = screen;
    try {
      if (['home', 'live', 'overs', 'scorecard', 'openers', 'break', 'result', 'history'].includes(screen)) {
        sessionStorage.setItem('cricket_active_screen', screen);
      }
    } catch (e) {}
    document.body.classList.toggle('is-live-screen', screen === 'live');
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const target = document.getElementById('screen-' + screen);
    if (target) target.classList.add('active');

    // Sync active nav tab
    const navKey = (screen === 'setup' || screen === 'toss') ? 'home'
      : (screen === 'openers' || screen === 'break' || screen === 'result') ? 'live'
      : (screen === 'history-detail') ? 'history'
      : screen;

    document.querySelectorAll('[data-nav]').forEach(btn => {
      if (btn.classList.contains('nav-item') || btn.classList.contains('bnav-item')) {
        btn.classList.toggle('active', btn.getAttribute('data-nav') === navKey);
      }
    });

    updateTopbar(screen);
    updateNavBadges();

    if (screen === 'home') renderHome();
    else if (screen === 'setup') renderSetup();
    else if (screen === 'toss') renderToss();
    else if (screen === 'openers') renderOpeners();
    else if (screen === 'live') renderLive();
    else if (screen === 'break') renderBreak();
    else if (screen === 'result') renderResult();
    else if (screen === 'overs') renderOvers();
    else if (screen === 'scorecard') renderScorecard();
    else if (screen === 'history') renderHistory();
    else if (screen === 'history-detail') renderHistoryDetail();

    window.scrollTo({ top: 0, behavior: 'instant' });
    const vc = document.getElementById('viewContainer');
    if (vc) vc.scrollTop = 0;
  }

  function persistLive() {
    if (liveMatch) Store.saveLiveMatch(liveMatch);
    else Store.clearLiveMatch();
    updateNavBadges();
  }

  /* ---------------- MODAL SYSTEM ---------------- */
  function openModal(html, locked) {
    const backdrop = document.getElementById('modalBackdrop');
    const sheet = document.getElementById('modalSheet');
    sheet.innerHTML = html;
    sheet.dataset.locked = locked ? '1' : '0';
    backdrop.classList.remove('hidden');
    Icons.hydrateStaticIcons(sheet);
  }

  function closeModal() {
    const backdrop = document.getElementById('modalBackdrop');
    const sheet = document.getElementById('modalSheet');
    backdrop.classList.add('hidden');
    sheet.innerHTML = '';
    sheet.dataset.locked = '0';
  }

  function confirmDialog(title, message, confirmLabel, onConfirm, danger) {
    openModal(
      '<div class="modal-head">' +
        '<h3>' + esc(title) + '</h3>' +
        '<button class="modal-close" id="mdlClose">' + Icons.get('x') + '</button>' +
      '</div>' +
      '<p style="color:var(--text-secondary);margin:0 0 18px;font-size:14px;line-height:1.5">' + esc(message) + '</p>' +
      '<div class="row">' +
        '<button class="btn btn-secondary" style="flex:1" id="mdlCancel">Cancel</button>' +
        '<button class="btn ' + (danger ? 'btn-danger-solid' : 'btn-primary') + '" style="flex:1" id="mdlConfirm">' + esc(confirmLabel) + '</button>' +
      '</div>'
    );
    document.getElementById('mdlClose').onclick = closeModal;
    document.getElementById('mdlCancel').onclick = closeModal;
    document.getElementById('mdlConfirm').onclick = () => {
      closeModal();
      onConfirm();
    };
  }

  function confirmNewMatchFromLive() {
    if (!liveMatch || liveMatch.phase === 'finished') {
      liveMatch = null;
      persistLive();
      navigate('home');
      return;
    }
    confirmDialog(
      'Start a New Match?',
      'Your current live match progress will be cleared so you can set up a fresh match. Your saved match history will NOT be deleted.',
      'Start New Match',
      () => {
        liveMatch = null;
        persistLive();
        navigate('home');
      },
      true
    );
  }

  /* ============================================================================
     1. HOME SCREEN
     ============================================================================ */
  function renderHome() {
    const container = document.getElementById('screen-home');

    let resumeHtml = '';
    if (liveMatch && liveMatch.phase !== 'finished') {
      const inn = Engine.getCurrentInnings(liveMatch);
      const ov = Engine.formatOvers(inn.balls);
      resumeHtml =
        '<div class="resume-banner">' +
          '<div class="resume-info">' +
            '<span class="resume-live-dot"></span>' +
            '<div style="min-width:0">' +
              '<div class="resume-teams">' + esc(liveMatch.team1.name) + ' vs ' + esc(liveMatch.team2.name) + '</div>' +
              '<div class="resume-score">' + esc(inn.battingTeam.name) + ' ' + inn.runs + '/' + inn.wickets + ' (' + ov + '/' + liveMatch.totalOvers + ' ov)</div>' +
            '</div>' +
          '</div>' +
          '<div class="resume-actions">' +
            '<button class="btn btn-primary btn-sm" id="homeResumeBtn">' + Icons.get('play') + ' Resume</button>' +
            '<button class="btn btn-danger btn-sm" id="homeDiscardBtn" aria-label="Discard match">' + Icons.get('trash') + '</button>' +
          '</div>' +
        '</div>';
    }

    container.innerHTML =
      '<div class="home-minimal">' +
        '<div class="home-welcome">' +
          '<h2 class="welcome-title">Every Run. Every Moment.</h2>' +
          '<p class="welcome-sub">Your cricket scoring companion.</p>' +
        '</div>' +

        resumeHtml +

        '<div class="mode-list-minimal">' +
          '<div class="mode-card-min detailed" id="pickDetailedMode" role="button" tabindex="0">' +
            '<div class="mcm-head">' +
              '<div class="mcm-icon">' + Icons.get('clipboard') + '</div>' +
              '<div class="mcm-text">' +
                '<h3>Detailed Scoring</h3>' +
                '<p>Complete match scoring with player statistics.</p>' +
              '</div>' +
            '</div>' +
            '<button class="btn btn-primary btn-block mcm-btn" type="button">Start Match ' + Icons.get('arrowRight') + '</button>' +
          '</div>' +

          '<div class="mode-card-min quick" id="pickQuickMode" role="button" tabindex="0">' +
            '<div class="mcm-head">' +
              '<div class="mcm-icon">' + Icons.get('zap') + '</div>' +
              '<div class="mcm-text">' +
                '<h3>Quick Scoring</h3>' +
                '<p>Simple and fast cricket scoring.</p>' +
              '</div>' +
            '</div>' +
            '<button class="btn btn-secondary btn-block mcm-btn" type="button">Start Match ' + Icons.get('arrowRight') + '</button>' +
          '</div>' +
        '</div>' +

        '<div class="toss-quick-card" id="homeQuickToss" role="button" tabindex="0" aria-label="Open quick coin toss">' +
          '<div class="tqc-left">' +
            '<div class="tqc-icon">' + Icons.get('coin') + '</div>' +
            '<div class="tqc-text">' +
              '<h3>Coin Toss</h3>' +
              '<p>Quick 3D coin flip anytime.</p>' +
            '</div>' +
          '</div>' +
          '<span class="tqc-cta">Flip ' + Icons.get('arrowRight') + '</span>' +
        '</div>' +

        '<footer class="home-credit">' +
          '<span class="hc-text">Developed &amp; Designed by <a href="https://shyamvachhani.com" target="_blank" rel="noopener noreferrer" class="hc-name">Shyam Vachhani</a></span>' +
          '<span class="hc-sep">•</span>' +
          '<span class="hc-links">' +
            '<a href="https://shyamvachhani.com" target="_blank" rel="noopener noreferrer" class="hc-link">shyamvachhani.com</a>' +
            '<span class="hc-dot">•</span>' +
            '<button type="button" class="hc-policy-btn" id="homePrivacyBtn">Privacy Policy</button>' +
          '</span>' +
        '</footer>' +
      '</div>';

    document.getElementById('pickDetailedMode').onclick = () => {
      setup = resetSetupDraft('detailed');
      navigate('setup');
    };
    document.getElementById('pickQuickMode').onclick = () => {
      setup = resetSetupDraft('quick');
      navigate('setup');
    };
    document.getElementById('homeQuickToss').onclick = () => {
      AudioFX.playTap();
      startStandaloneToss();
    };
    document.getElementById('homePrivacyBtn').onclick = openPrivacyPolicyModal;

    const resumeBtn = document.getElementById('homeResumeBtn');
    if (resumeBtn) {
      resumeBtn.onclick = () => {
        if (liveMatch.phase === 'openers') navigate('openers');
        else if (liveMatch.phase === 'break') navigate('break');
        else navigate('live');
      };
    }

    const discardBtn = document.getElementById('homeDiscardBtn');
    if (discardBtn) {
      discardBtn.onclick = () => {
        confirmDialog(
          'Discard Live Match?',
          'This will remove the unfinished live match. Saved Match History will stay completely safe.',
          'Discard',
          () => {
            liveMatch = null;
            persistLive();
            renderHome();
            FX.showToast('Live match cleared');
          },
          true
        );
      };
    }
  }

  /* ============================================================================
     2. MATCH SETUP SCREEN (Teams, Overs, Optional Players)
     ============================================================================ */
  function renderSetup() {
    const container = document.getElementById('screen-setup');
    const t1 = getTeamById(setup.team1Id);
    const t2 = getTeamById(setup.team2Id);
    updateTopbar('setup');

    const stepperHtml = setup.mode === 'detailed' ? (
      '<div class="stepper">' +
        '<div class="step-pill ' + (setup.step === 1 ? 'active' : 'done') + '"><span class="step-num">1</span> Teams</div>' +
        '<div class="step-pill ' + (setup.step === 2 ? 'active' : '') + '"><span class="step-num">2</span> Overs & Players</div>' +
        '<div class="step-pill"><span class="step-num">3</span> Toss</div>' +
      '</div>'
    ) : '';

    if (setup.step === 1) {
      container.innerHTML =
        '<div class="setup-card-wrap">' +
          stepperHtml +
          '<div class="card">' +
            '<div class="section-header">' +
              '<h3 class="section-title">' + Icons.get('shield') + ' Teams</h3>' +
              '<button class="mini-action" id="swapTeamsBtn">' + Icons.get('swap') + ' Swap</button>' +
            '</div>' +
            '<p class="text-muted" style="font-size:12.5px;margin:-4px 0 14px">Tap the pencil icon next to either team to rename it anytime.</p>' +

            '<div class="team-ab-bar">' +
              '<div class="team-ab-slot">' +
                Icons.renderAvatar(t1, 'lg') +
                '<div class="team-ab-role text-emerald">Default Batting</div>' +
                '<div class="team-ab-name-row">' +
                  '<span class="team-ab-name">' + esc(t1.name) + '</span>' +
                  '<button class="team-edit-pencil" data-edit-team="' + esc(t1.id) + '" title="Edit ' + esc(t1.name) + '" aria-label="Edit ' + esc(t1.name) + '">' + Icons.get('edit') + '</button>' +
                '</div>' +
              '</div>' +

              '<div class="vs-circle team-ab-vs">VS</div>' +

              '<div class="team-ab-slot">' +
                Icons.renderAvatar(t2, 'lg') +
                '<div class="team-ab-role text-cyan">Default Bowling</div>' +
                '<div class="team-ab-name-row">' +
                  '<span class="team-ab-name">' + esc(t2.name) + '</span>' +
                  '<button class="team-edit-pencil" data-edit-team="' + esc(t2.id) + '" title="Edit ' + esc(t2.name) + '" aria-label="Edit ' + esc(t2.name) + '">' + Icons.get('edit') + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          (setup.mode === 'quick' ? (
            '<div class="card mt-2">' +
              '<div class="section-header">' +
                '<h3 class="section-title">' + Icons.get('target') + ' Number of Overs</h3>' +
                '<span class="badge badge-cyan mono">' + (setup.totalOvers * 6) + ' balls/inn</span>' +
              '</div>' +
              renderOversSelectorHtml() +
            '</div>'
          ) : '') +

          '<div class="sticky-actions">' +
            (setup.mode === 'detailed'
              ? '<button class="btn btn-primary btn-lg btn-block" id="setupNextStepBtn">Continue to Overs & Players ' + Icons.get('arrowRight') + '</button>'
              : '<button class="btn btn-secondary btn-lg" id="quickSkipTossBtn" style="flex:0.8">' + Icons.get('zap') + ' Start Now</button>' +
                '<button class="btn btn-primary btn-lg" id="goToTossBtn" style="flex:1.2">' + Icons.get('coin') + ' Coin Toss</button>'
            ) +
          '</div>' +
        '</div>';

      container.querySelectorAll('[data-edit-team]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          openTeamModal(btn.getAttribute('data-edit-team'));
        });
      });

      document.getElementById('swapTeamsBtn').onclick = () => {
        const tmp = setup.team1Id;
        setup.team1Id = setup.team2Id;
        setup.team2Id = tmp;
        renderSetup();
      };

      if (setup.mode === 'detailed') {
        document.getElementById('setupNextStepBtn').onclick = () => {
          setup.step = 2;
          renderSetup();
        };
      } else {
        bindOversSelectorEvents(container);
        document.getElementById('goToTossBtn').onclick = startTossFlow;
        document.getElementById('quickSkipTossBtn').onclick = () => launchMatch(null);
      }
      return;
    }

    // DETAILED STEP 2: OVERS & OPTIONAL PLAYERS
    const activeSquad = setup.activeRosterTab === 1 ? setup.squad1 : setup.squad2;
    const activeTeam = setup.activeRosterTab === 1 ? t1 : t2;

    container.innerHTML =
      '<div class="setup-card-wrap">' +
        stepperHtml +
        '<div class="card">' +
          '<div class="section-header">' +
            '<h3 class="section-title">' + Icons.get('target') + ' Number of Overs</h3>' +
            '<span class="badge badge-emerald mono">' + (setup.totalOvers * 6) + ' balls/inn</span>' +
          '</div>' +
          renderOversSelectorHtml() +
        '</div>' +

        '<div class="card mt-2">' +
          '<div class="section-header">' +
            '<h3 class="section-title">' + Icons.get('users') + ' Team Players</h3>' +
            '<span class="badge badge-slate">Optional Now</span>' +
          '</div>' +

          '<div class="roster-tabs">' +
            '<button class="roster-tab ' + (setup.activeRosterTab === 1 ? 'active' : '') + '" id="rosterTab1">' +
              Icons.renderAvatar(t1, 'sm') + '<span>' + esc(t1.name) + ' (' + setup.squad1.length + ')</span>' +
            '</button>' +
            '<button class="roster-tab ' + (setup.activeRosterTab === 2 ? 'active' : '') + '" id="rosterTab2">' +
              Icons.renderAvatar(t2, 'sm') + '<span>' + esc(t2.name) + ' (' + setup.squad2.length + ')</span>' +
            '</button>' +
          '</div>' +

          '<div class="row-between mb-1">' +
            '<span class="field-label" style="margin:0">' + esc(activeTeam.name) + ' Squad</span>' +
            '<button class="mini-action" id="fillSampleSquadBtn">' + Icons.get('plus') + ' Quick Fill XI</button>' +
          '</div>' +

          '<p class="text-muted" style="font-size:12px;margin:0 0 10px">Optional now: add players for one or both teams, or leave empty and type names <strong>live during the match</strong>.</p>' +

          '<div class="player-add-row">' +
            '<input type="text" class="input" id="newPlayerInput" placeholder="Enter player name & press Add" maxlength="28">' +
            '<button class="btn btn-primary" id="addPlayerBtn">' + Icons.get('plus') + ' Add</button>' +
          '</div>' +

          '<div class="player-list">' +
            (activeSquad.length ? activeSquad.map((p, idx) =>
              '<div class="player-item">' +
                '<span class="player-num">' + (idx + 1) + '</span>' +
                '<input class="player-name-input" data-edit-player="' + idx + '" value="' + esc(p) + '" maxlength="28">' +
                '<button class="icon-btn danger" style="width:32px;height:32px" data-del-player="' + idx + '" title="Remove">' + Icons.get('trash') + '</button>' +
              '</div>'
            ).join('') : (
              '<p class="text-muted" style="text-align:center;font-size:12.5px;padding:14px 0">No players added yet for <strong>' + esc(activeTeam.name) + '</strong>. You can add them later during live scoring, or tap <strong>Quick Fill XI</strong>.</p>'
            )) +
          '</div>' +
        '</div>' +

        '<div class="sticky-actions">' +
          '<button class="btn btn-secondary btn-lg" id="setupBackStepBtn" style="flex:0.6">Back</button>' +
          '<button class="btn btn-gold btn-lg" id="setupToTossBtn" style="flex:1.4">' + Icons.get('coin') + ' Proceed to Toss</button>' +
        '</div>' +
      '</div>';

    bindOversSelectorEvents(container);

    setup.usePlayers = true;
    document.getElementById('setupBackStepBtn').onclick = () => { setup.step = 1; renderSetup(); };

    {
      document.getElementById('rosterTab1').onclick = () => { setup.activeRosterTab = 1; renderSetup(); };
      document.getElementById('rosterTab2').onclick = () => { setup.activeRosterTab = 2; renderSetup(); };

      const input = document.getElementById('newPlayerInput');
      const addFn = () => {
        const name = input.value.trim();
        if (!name) return;
        const targetArr = setup.activeRosterTab === 1 ? setup.squad1 : setup.squad2;
        if (targetArr.includes(name)) {
          FX.showToast('Player already in squad', 'warn');
          return;
        }
        targetArr.push(name);
        input.value = '';
        renderSetup();
        const nextInp = document.getElementById('newPlayerInput');
        if (nextInp) nextInp.focus();
      };

      document.getElementById('addPlayerBtn').onclick = addFn;
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addFn(); }
      });

      document.getElementById('fillSampleSquadBtn').onclick = () => {
        if (setup.activeRosterTab === 1) {
          setup.squad1 = SAMPLE_SQUAD_A.slice();
        } else {
          setup.squad2 = SAMPLE_SQUAD_B.slice();
        }
        FX.showToast('Sample squad added!', 'success');
        renderSetup();
      };

      container.querySelectorAll('[data-edit-player]').forEach(inp => {
        inp.addEventListener('change', () => {
          const i = Number(inp.getAttribute('data-edit-player'));
          const val = inp.value.trim();
          const arr = setup.activeRosterTab === 1 ? setup.squad1 : setup.squad2;
          if (val) arr[i] = val;
        });
      });

      container.querySelectorAll('[data-del-player]').forEach(btn => {
        btn.addEventListener('click', () => {
          const i = Number(btn.getAttribute('data-del-player'));
          const arr = setup.activeRosterTab === 1 ? setup.squad1 : setup.squad2;
          arr.splice(i, 1);
          renderSetup();
        });
      });
    }

    document.getElementById('setupToTossBtn').onclick = () => {
      startTossFlow();
    };
  }

  function renderOversSelectorHtml() {
    return (
      '<div class="overs-grid">' +
        OVER_PRESETS.map(o =>
          '<button class="over-chip ' + (setup.totalOvers === o ? 'active' : '') + '" data-over-preset="' + o + '">' + o + '</button>'
        ).join('') +
      '</div>' +
      '<div class="row">' +
        '<span class="text-muted" style="font-size:12.5px;white-space:nowrap;font-weight:600">Custom Overs:</span>' +
        '<input type="number" class="input mono" id="customOversInput" min="1" max="100" value="' + setup.totalOvers + '" style="max-width:110px;text-align:center;font-weight:700">' +
      '</div>'
    );
  }

  function bindOversSelectorEvents(container) {
    container.querySelectorAll('[data-over-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        setup.totalOvers = Number(btn.getAttribute('data-over-preset'));
        AudioFX.playTap();
        renderSetup();
      });
    });
    const inp = document.getElementById('customOversInput');
    if (inp) {
      inp.addEventListener('change', () => {
        const val = Math.max(1, Math.min(100, parseInt(inp.value, 10) || 1));
        setup.totalOvers = val;
        renderSetup();
      });
    }
  }

  function openTeamModal(editId) {
    const existing = teams.find(t => t.id === editId) ||
      (liveMatch && liveMatch.team1.id === editId ? liveMatch.team1 : null) ||
      (liveMatch && liveMatch.team2.id === editId ? liveMatch.team2 : null);
    if (!existing) return;

    openModal(
      '<div class="modal-head">' +
        '<h3>Edit Team Name</h3>' +
        '<button class="modal-close" id="tmClose">' + Icons.get('x') + '</button>' +
      '</div>' +
      '<label class="field-label">Team Name</label>' +
      '<input type="text" class="input input-lg mb-2" id="tmName" value="' + esc(existing.name) + '" placeholder="Enter team name" maxlength="26" autocomplete="off">' +
      '<div class="row mt-2">' +
        '<button class="btn btn-secondary" style="flex:1" id="tmCancel">Cancel</button>' +
        '<button class="btn btn-primary" style="flex:1.4" id="tmSave">Save</button>' +
      '</div>'
    );

    const nameInp = document.getElementById('tmName');
    setTimeout(() => { nameInp.focus(); nameInp.select(); }, 60);

    const saveFn = () => {
      const clean = nameInp.value.trim();
      if (!clean) {
        FX.showToast('Team name cannot be empty', 'warn');
        nameInp.focus();
        return;
      }

      // Update global default teams list (Team A / Team B)
      const master = teams.find(t => t.id === existing.id);
      if (master) {
        master.name = clean;
        Store.saveTeams(teams);
      }

      // Also update live match everywhere (scoreboard, innings, toss, result)
      if (liveMatch && (liveMatch.team1.id === existing.id || liveMatch.team2.id === existing.id)) {
        Engine.renameTeam(liveMatch, existing.id, clean);
        persistLive();
      }

      // If toss winner was edited before launching match
      if (tossDraft && tossDraft.winnerId === existing.id) {
        tossDraft.winnerName = clean;
      }

      closeModal();
      updateTopbar(currentScreen);
      if (currentScreen === 'setup') renderSetup();
      else if (currentScreen === 'toss') renderToss();
      else if (currentScreen === 'live') renderLive();
      else if (currentScreen === 'openers') renderOpeners();
      else if (currentScreen === 'break') renderBreak();
      else if (currentScreen === 'result') renderResult();
      else if (currentScreen === 'scorecard') renderScorecard();
      else if (currentScreen === 'overs') renderOvers();
      else if (currentScreen === 'home') renderHome();

      FX.showToast('Team name updated to "' + clean + '"', 'success');
    };

    document.getElementById('tmClose').onclick = closeModal;
    document.getElementById('tmCancel').onclick = closeModal;
    document.getElementById('tmSave').onclick = saveFn;
    nameInp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveFn(); }
    });
  }

  /* ============================================================================
     3. REALISTIC 3D PHYSICAL COIN TOSS SCREEN
     ============================================================================ */
  const TOSS_STYLES = {
    'heads-tails': {
      id: 'heads-tails',
      name: 'Heads or Tails',
      desc: 'Classic match coin',
      icon: 'coin',
      sideA: {
        id: 'A',
        label: 'HEADS',
        sub: 'CROWN SIDE',
        svg: '<svg viewBox="0 0 64 64" fill="currentColor"><path d="M12 44 8 20l13 10 11-16 11 16 13-10-4 24H12z"/><rect x="12" y="47" width="40" height="6" rx="2"/><circle cx="32" cy="12" r="3"/><circle cx="8" cy="18" r="2.5"/><circle cx="56" cy="18" r="2.5"/></svg>'
      },
      sideB: {
        id: 'B',
        label: 'TAILS',
        sub: 'CRICKET CREST',
        svg: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M16 48 46 18M48 48 18 18"/><rect x="11" y="44" width="9" height="9" rx="2" fill="currentColor" transform="rotate(-45 15 48)"/><rect x="44" y="44" width="9" height="9" rx="2" fill="currentColor" transform="rotate(45 48 48)"/><circle cx="32" cy="14" r="6" fill="currentColor" stroke="none"/></svg>'
      }
    },
    'kato-chhapo': {
      id: 'kato-chhapo',
      name: 'Kato Chhapo',
      desc: 'Gujarati traditional',
      icon: 'star',
      sideA: {
        id: 'A',
        label: 'CHHAPO',
        sub: 'છાપો • EMBLEM',
        svg: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3"><circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="6" fill="currentColor"/><path d="M32 12v14M32 38v14M12 32h14M38 32h14M17.8 17.8l9.9 9.9M36.3 36.3l9.9 9.9M46.2 17.8l-9.9 9.9M27.7 36.3l-9.9 9.9"/></svg>'
      },
      sideB: {
        id: 'B',
        label: 'KATO',
        sub: 'કાંટો • TAIL',
        svg: '<svg viewBox="0 0 64 64" fill="currentColor"><path d="M32 8l6.8 16.5L56 26l-13.2 11.4L46.8 55 32 45.6 17.2 55l4-17.6L8 26l17.2-1.5L32 8z"/></svg>'
      }
    },
    'king-cross': {
      id: 'king-cross',
      name: 'King or Cross',
      desc: 'Street cricket style',
      icon: 'crown',
      sideA: {
        id: 'A',
        label: 'KING',
        sub: 'ROYAL SIDE',
        svg: '<svg viewBox="0 0 64 64" fill="currentColor"><path d="M10 46 14 22l12 11 6-17 6 17 12-11 4 24H10z"/><rect x="10" y="49" width="44" height="6" rx="3"/><circle cx="32" cy="12" r="4"/></svg>'
      },
      sideB: {
        id: 'B',
        label: 'CROSS',
        sub: 'CROSS BLADES',
        svg: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"><path d="M16 16 48 48M48 16 16 48"/></svg>'
      }
    }
  };

  function getFairCoinResult() {
    if (window.crypto && window.crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return (buf[0] % 2 === 0) ? 'A' : 'B';
    }
    return Math.random() < 0.5 ? 'A' : 'B';
  }

  function buildCoinSlicesHtml() {
    let html = '';
    const offsets = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
    for (let i = 0; i < offsets.length; i++) {
      html += '<div class="coin-slice" style="transform:translateZ(' + offsets[i] + 'px)"></div>';
    }
    return html;
  }

  function startTossFlow() {
    tossDraft = {
      standalone: false,
      style: 'heads-tails',
      metal: 'gold',
      callerIndex: 1,
      call: 'A', // 'A' or 'B'
      flipping: false,
      landed: null, // 'A' or 'B'
      resultLabel: null,
      winnerId: null,
      winnerName: null,
      decision: null
    };
    navigate('toss');
  }

  function startStandaloneToss() {
    tossDraft = {
      standalone: true,
      style: tossDraft.style && TOSS_STYLES[tossDraft.style] ? tossDraft.style : 'heads-tails',
      metal: tossDraft.metal === 'silver' ? 'silver' : 'gold',
      callerIndex: 1,
      call: 'A',
      flipping: false,
      landed: null,
      resultLabel: null,
      winnerId: null,
      winnerName: null,
      decision: null
    };
    navigate('toss');
  }

  function renderToss() {
    const container = document.getElementById('screen-toss');
    const isStandalone = Boolean(tossDraft.standalone);
    const t1 = getTeamById(setup.team1Id);
    const t2 = getTeamById(setup.team2Id);
    const caller = tossDraft.callerIndex === 1 ? t1 : t2;
    const st = TOSS_STYLES[tossDraft.style] || TOSS_STYLES['heads-tails'];
    const metalClass = tossDraft.metal === 'silver' ? 'metal-silver' : 'metal-gold';
    const hasResult = isStandalone ? Boolean(tossDraft.resultLabel) : Boolean(tossDraft.winnerId);

    let bodyStateClass = 'idle-tilt';
    if (tossDraft.flipping) {
      bodyStateClass = tossDraft.landed === 'A' ? 'flip-to-a' : 'flip-to-b';
    } else if (hasResult) {
      bodyStateClass = (tossDraft.landed === 'B' ? 'show-side-b ' : '') + 'settled';
    }

    const landedSideObj = tossDraft.landed === 'B' ? st.sideB : st.sideA;
    const calledSideObj = tossDraft.call === 'B' ? st.sideB : st.sideA;
    const isBusy = tossDraft.flipping;

    container.innerHTML =
      '<div class="toss-stage' + (isStandalone ? ' toss-standalone' : '') + '">' +
        '<div class="toss-head-bar">' +
          '<span class="badge badge-gold">' + Icons.get('coin') + ' ' + esc(st.name) + '</span>' +
          '<button class="mini-action" id="tossSoundBtn">' + (settings.soundEnabled ? Icons.get('volumeOn') : Icons.get('volumeOff')) + (settings.soundEnabled ? ' Sound On' : ' Muted') + '</button>' +
        '</div>' +

        (!isStandalone ? (
          '<div class="toss-teams-row">' +
            '<div class="toss-team-col">' + Icons.renderAvatar(t1, 'md') +
              '<div class="team-inline-edit"><span>' + esc(t1.name) + '</span><button class="team-edit-pencil sm" data-toss-edit="' + esc(t1.id) + '" aria-label="Edit ' + esc(t1.name) + '">' + Icons.get('edit') + '</button></div>' +
            '</div>' +
            '<div class="vs-circle">VS</div>' +
            '<div class="toss-team-col">' + Icons.renderAvatar(t2, 'md') +
              '<div class="team-inline-edit"><span>' + esc(t2.name) + '</span><button class="team-edit-pencil sm" data-toss-edit="' + esc(t2.id) + '" aria-label="Edit ' + esc(t2.name) + '">' + Icons.get('edit') + '</button></div>' +
            '</div>' +
          '</div>'
        ) : '') +

        (!hasResult ? (
          '<div class="field-label" style="margin-bottom:6px">Choose Coin Style</div>' +
          '<div class="toss-styles-grid">' +
            Object.values(TOSS_STYLES).map(s =>
              '<button class="toss-style-card ' + (tossDraft.style === s.id ? 'active' : '') + '" data-toss-style="' + s.id + '" ' + (isBusy ? 'disabled' : '') + '>' +
                '<span class="toss-style-icon">' + Icons.get(s.icon) + '</span>' +
                '<strong>' + esc(s.name) + '</strong>' +
                '<small>' + esc(s.desc) + '</small>' +
              '</button>'
            ).join('') +
          '</div>' +

          '<div class="row-between" style="justify-content:center;flex-wrap:wrap;gap:10px;margin-bottom:4px">' +
            '<div class="metal-toggle">' +
              '<button class="metal-btn ' + (tossDraft.metal === 'gold' ? 'active' : '') + '" id="metalGold" ' + (isBusy ? 'disabled' : '') + '><span class="metal-dot gold"></span>Gold</button>' +
              '<button class="metal-btn ' + (tossDraft.metal === 'silver' ? 'active' : '') + '" id="metalSilver" ' + (isBusy ? 'disabled' : '') + '><span class="metal-dot silver"></span>Silver</button>' +
            '</div>' +
            (!isStandalone ? (
              '<div class="caller-select" style="margin-bottom:12px">' +
                '<button class="caller-btn ' + (tossDraft.callerIndex === 1 ? 'active' : '') + '" id="caller1" ' + (isBusy ? 'disabled' : '') + '>' + esc(t1.name) + '</button>' +
                '<button class="caller-btn ' + (tossDraft.callerIndex === 2 ? 'active' : '') + '" id="caller2" ' + (isBusy ? 'disabled' : '') + '>' + esc(t2.name) + '</button>' +
              '</div>'
            ) : '') +
          '</div>'
        ) : '') +

        '<div class="coin-arena">' +
          '<div class="coin-glow ' + (tossDraft.metal === 'silver' ? 'silver' : '') + (hasResult ? ' burst' : '') + '"></div>' +
          '<div class="coin-shadow ' + (isBusy ? 'anim-shadow' : '') + '"></div>' +
          '<div class="coin-flight-wrap ' + (isBusy ? 'toss-anim' : (!hasResult ? 'coin-tap' : '')) + '" id="coinTapTarget">' +
            '<div class="coin-body ' + metalClass + ' ' + bodyStateClass + '">' +
              buildCoinSlicesHtml() +
              '<div class="coin-face coin-face-a">' +
                '<div class="coin-art">' + st.sideA.svg + '</div>' +
                '<div class="coin-face-lbl">' + esc(st.sideA.label) + '</div>' +
                '<div class="coin-face-sub">' + esc(st.sideA.sub) + '</div>' +
              '</div>' +
              '<div class="coin-face coin-face-b">' +
                '<div class="coin-art">' + st.sideB.svg + '</div>' +
                '<div class="coin-face-lbl">' + esc(st.sideB.label) + '</div>' +
                '<div class="coin-face-sub">' + esc(st.sideB.sub) + '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        (!hasResult ? (
          (!isStandalone ? (
            '<div class="field-label" style="margin-bottom:6px">' + esc(caller.name) + ' calls:</div>' +
            '<div class="ht-grid">' +
              '<button class="ht-btn ' + (tossDraft.call === 'A' ? 'active' : '') + '" id="pickSideA" ' + (isBusy ? 'disabled' : '') + '>' +
                '<span>' + esc(st.sideA.label) + '</span>' +
                '<small>' + esc(st.sideA.sub) + '</small>' +
              '</button>' +
              '<button class="ht-btn ' + (tossDraft.call === 'B' ? 'active' : '') + '" id="pickSideB" ' + (isBusy ? 'disabled' : '') + '>' +
                '<span>' + esc(st.sideB.label) + '</span>' +
                '<small>' + esc(st.sideB.sub) + '</small>' +
              '</button>' +
            '</div>'
          ) : (
            '<p class="toss-standalone-hint">Tap the coin or press Toss Now</p>'
          )) +
          '<button class="btn btn-primary btn-lg btn-block" id="flipCoinBtn" ' + (isBusy ? 'disabled' : '') + '>' +
            Icons.get('coin') + (isBusy ? ' Tossing Coin...' : ' TOSS NOW') +
          '</button>' +
          (!isStandalone ? (
            '<button class="btn btn-ghost btn-sm mt-2" id="skipTossBtn" ' + (isBusy ? 'disabled' : '') + '>Skip Toss (' + esc(t1.name) + ' bats first)</button>'
          ) : '')
        ) : (
          isStandalone ? (
            '<div class="toss-result-card">' +
              '<span class="badge badge-gold mb-1">COIN RESULT</span>' +
              '<h3 class="standalone-toss-title">' + esc(landedSideObj.label) + '</h3>' +
              '<p class="text-muted" style="margin:0 0 14px;font-size:12.5px">' + esc(st.name) + ' • ' + esc(landedSideObj.sub) + '</p>' +
              '<div class="decision-grid">' +
                '<button class="btn btn-primary btn-block" id="reTossBtn">' + Icons.get('refresh') + ' Toss Again</button>' +
                '<button class="btn btn-secondary btn-block" id="tossBackHomeBtn">' + Icons.get('home') + ' Home</button>' +
              '</div>' +
            '</div>'
          ) : (
            '<div class="toss-result-card">' +
              '<span class="badge badge-gold mb-1">RESULT: ' + esc(landedSideObj.label) + '</span>' +
              '<div style="display:flex;justify-content:center;margin:10px 0 4px">' + Icons.renderAvatar(tossDraft.winnerId === t1.id ? t1 : t2, 'md') + '</div>' +
              '<h3>' + esc(tossDraft.winnerName) + ' Won the Toss!</h3>' +
              '<p class="text-muted" style="margin:0;font-size:12.5px">' + esc(st.name) + ' • ' + esc(caller.name) + ' called ' + esc(calledSideObj.label) + '. Choose to:</p>' +
              '<div class="decision-grid">' +
                '<button class="decision-btn" id="chooseBatBtn">' + Icons.get('cricketBat') + '<span>Bat First</span></button>' +
                '<button class="decision-btn" id="chooseBowlBtn">' + Icons.get('cricketBall') + '<span>Bowl First</span></button>' +
              '</div>' +
              '<button class="btn btn-ghost btn-sm mt-2" id="reTossBtn">' + Icons.get('refresh') + ' Toss Again</button>' +
            '</div>'
          )
        )) +
      '</div>';

    document.getElementById('tossSoundBtn').onclick = () => {
      toggleSound();
      renderToss();
    };

    container.querySelectorAll('[data-toss-edit]').forEach(btn => {
      btn.onclick = () => {
        if (!isBusy) openTeamModal(btn.getAttribute('data-toss-edit'));
      };
    });

    if (!hasResult) {
      const triggerFlip = () => {
        if (tossDraft.flipping) return;
        const resultSide = getFairCoinResult(); // 'A' or 'B'
        tossDraft.flipping = true;
        tossDraft.landed = resultSide;
        AudioFX.playCoinFlip();
        renderToss();

        setTimeout(() => {
          tossDraft.flipping = false;
          const sideObj = resultSide === 'B' ? st.sideB : st.sideA;
          if (isStandalone) {
            tossDraft.resultLabel = sideObj.label;
          } else {
            const winner = (resultSide === tossDraft.call) ? caller : (tossDraft.callerIndex === 1 ? t2 : t1);
            tossDraft.winnerId = winner.id;
            tossDraft.winnerName = winner.name;
          }
          FX.celebrateTossWin();
          renderToss();
        }, 2900);
      };

      container.querySelectorAll('[data-toss-style]').forEach(btn => {
        btn.onclick = () => {
          if (tossDraft.flipping) return;
          tossDraft.style = btn.getAttribute('data-toss-style');
          tossDraft.call = 'A';
          AudioFX.playTap();
          renderToss();
        };
      });
      document.getElementById('metalGold').onclick = () => { if (!isBusy) { tossDraft.metal = 'gold'; renderToss(); } };
      document.getElementById('metalSilver').onclick = () => { if (!isBusy) { tossDraft.metal = 'silver'; renderToss(); } };
      const caller1El = document.getElementById('caller1');
      const caller2El = document.getElementById('caller2');
      if (caller1El) caller1El.onclick = () => { if (!isBusy) { tossDraft.callerIndex = 1; renderToss(); } };
      if (caller2El) caller2El.onclick = () => { if (!isBusy) { tossDraft.callerIndex = 2; renderToss(); } };
      const pickA = document.getElementById('pickSideA');
      const pickB = document.getElementById('pickSideB');
      if (pickA) pickA.onclick = () => { if (!isBusy) { tossDraft.call = 'A'; AudioFX.playTap(); renderToss(); } };
      if (pickB) pickB.onclick = () => { if (!isBusy) { tossDraft.call = 'B'; AudioFX.playTap(); renderToss(); } };
      const skipBtn = document.getElementById('skipTossBtn');
      if (skipBtn) skipBtn.onclick = () => { if (!isBusy) launchMatch(null); };

      const coinTap = document.getElementById('coinTapTarget');
      if (coinTap) coinTap.onclick = triggerFlip;
      document.getElementById('flipCoinBtn').onclick = triggerFlip;
    } else if (isStandalone) {
      document.getElementById('reTossBtn').onclick = () => {
        tossDraft.landed = null;
        tossDraft.resultLabel = null;
        tossDraft.flipping = false;
        renderToss();
      };
      document.getElementById('tossBackHomeBtn').onclick = () => navigate('home');
    } else {
      const saveTossObj = (decision) => ({
        style: st.id,
        styleName: st.name,
        metal: tossDraft.metal,
        callerName: caller.name,
        call: calledSideObj.label,
        landed: landedSideObj.label,
        winnerId: tossDraft.winnerId,
        winnerName: tossDraft.winnerName,
        decision
      });
      document.getElementById('chooseBatBtn').onclick = () => launchMatch(saveTossObj('bat'));
      document.getElementById('chooseBowlBtn').onclick = () => launchMatch(saveTossObj('bowl'));
      document.getElementById('reTossBtn').onclick = () => {
        tossDraft.landed = null;
        tossDraft.winnerId = null;
        tossDraft.winnerName = null;
        tossDraft.flipping = false;
        renderToss();
      };
    }
  }

  function launchMatch(tossObj) {
    const t1 = getTeamById(setup.team1Id);
    const t2 = getTeamById(setup.team2Id);
    liveMatch = Engine.createMatch({
      mode: setup.mode,
      usePlayers: setup.mode === 'detailed' && setup.usePlayers,
      openSquad: setup.mode === 'detailed' && setup.usePlayers,
      totalOvers: setup.totalOvers,
      team1: t1,
      team2: t2,
      squad1: setup.squad1,
      squad2: setup.squad2,
      toss: tossObj
    });
    oversTab = 1;
    scorecardTab = 1;
    persistLive();

    if (liveMatch.usePlayers) {
      prepareOpenerDraft();
      navigate('openers');
    } else {
      navigate('live');
    }
  }

  /* ============================================================================
     4. SELECT OPENERS SCREEN (Detailed with Player Names)
     ============================================================================ */
  function prepareOpenerDraft() {
    const inn = Engine.getCurrentInnings(liveMatch);
    openerDraft = {
      striker: inn.battingSquad[0] || '',
      nonStriker: inn.battingSquad[1] || '',
      bowler: inn.bowlingSquad[0] || ''
    };
  }

  function renderOpeners() {
    const container = document.getElementById('screen-openers');
    if (!liveMatch) { navigate('home'); return; }
    const inn = Engine.getCurrentInnings(liveMatch);

    const buildOpenerField = (idPrefix, label, squad, currentVal, placeholder) => {
      const hasSquad = squad.length > 0;
      const valInSquad = hasSquad && squad.includes(currentVal);
      return (
        '<div class="mb-2">' +
          '<div class="row-between" style="margin-bottom:5px">' +
            '<label class="field-label" style="margin:0">' + label + '</label>' +
            (!hasSquad ? '<span class="badge badge-cyan" style="font-size:10px;padding:2px 8px">Add Live</span>' : '') +
          '</div>' +
          (hasSquad ? (
            '<select class="input input-lg" id="' + idPrefix + 'Sel" style="margin-bottom:6px">' +
              '<option value="">— Select from squad —</option>' +
              squad.map(p => '<option value="' + esc(p) + '" ' + (valInSquad ? (currentVal === p ? 'selected' : '') : '') + '>' + esc(p) + '</option>').join('') +
            '</select>'
          ) : '') +
          '<input type="text" class="input ' + (!hasSquad ? 'input-lg' : '') + '" id="' + idPrefix + 'Inp" value="' + esc(valInSquad ? '' : currentVal) + '" placeholder="' + esc(placeholder) + '" maxlength="28">' +
        '</div>'
      );
    };

    container.innerHTML =
      '<div class="setup-card-wrap">' +
        '<div class="card">' +
          '<div class="selected-vs-bar" style="margin-bottom:14px">' +
            '<div class="vs-slot">' + Icons.renderAvatar(inn.battingTeam, 'md') + '<div><div class="vs-slot-label text-emerald">Batting</div><div class="vs-slot-name">' + esc(inn.battingTeam.name) + '</div></div></div>' +
            '<div class="vs-circle">INN ' + inn.number + '</div>' +
            '<div class="vs-slot right">' + Icons.renderAvatar(inn.bowlingTeam, 'md') + '<div><div class="vs-slot-label text-cyan">Bowling</div><div class="vs-slot-name">' + esc(inn.bowlingTeam.name) + '</div></div></div>' +
          '</div>' +

          (liveMatch.currentInningsNumber === 2 ? (
            '<div class="chase-card mb-2" style="margin-top:0">' +
              '<div class="chase-headline"><span>Target to Chase</span><strong>' + liveMatch.target + ' Runs in ' + liveMatch.totalOvers + ' Overs</strong></div>' +
            '</div>'
          ) : '') +

          '<p class="text-muted" style="font-size:12.5px;margin:0 0 14px">Pick from a saved squad or type any player name live — new names are automatically saved to the team.</p>' +

          buildOpenerField(
            'openStriker',
            'Opening Striker (' + esc(inn.battingTeam.name) + ')',
            inn.battingSquad,
            openerDraft.striker,
            inn.battingSquad.length ? 'Or type new striker name live' : 'Type striker name'
          ) +

          buildOpenerField(
            'openNonStriker',
            'Opening Non-Striker (' + esc(inn.battingTeam.name) + ')',
            inn.battingSquad,
            openerDraft.nonStriker,
            inn.battingSquad.length ? 'Or type new non-striker name live' : 'Type non-striker name'
          ) +

          buildOpenerField(
            'openBowler',
            'Opening Bowler (' + esc(inn.bowlingTeam.name) + ')',
            inn.bowlingSquad,
            openerDraft.bowler,
            inn.bowlingSquad.length ? 'Or type new bowler name live' : 'Type opening bowler name'
          ) +

          '<button class="btn btn-primary btn-lg btn-block mt-2" id="startInningsBtn">' + Icons.get('play') + ' Start Innings ' + inn.number + '</button>' +
        '</div>' +
      '</div>';

    const bindOpenerField = (idPrefix, key) => {
      const sel = document.getElementById(idPrefix + 'Sel');
      const inp = document.getElementById(idPrefix + 'Inp');
      if (sel) {
        sel.onchange = () => {
          if (sel.value) {
            openerDraft[key] = sel.value;
            if (inp) inp.value = '';
          } else if (inp) {
            openerDraft[key] = inp.value.trim();
          }
        };
      }
      if (inp) {
        inp.oninput = () => {
          const v = inp.value.trim();
          if (v) {
            openerDraft[key] = v;
            if (sel) sel.value = '';
          } else if (sel) {
            openerDraft[key] = sel.value;
          } else {
            openerDraft[key] = '';
          }
        };
      }
    };

    bindOpenerField('openStriker', 'striker');
    bindOpenerField('openNonStriker', 'nonStriker');
    bindOpenerField('openBowler', 'bowler');

    document.getElementById('startInningsBtn').onclick = () => {
      const striker = (document.getElementById('openStrikerInp').value.trim()) ||
        (document.getElementById('openStrikerSel') ? document.getElementById('openStrikerSel').value : '') || '';
      const nonStriker = (document.getElementById('openNonStrikerInp').value.trim()) ||
        (document.getElementById('openNonStrikerSel') ? document.getElementById('openNonStrikerSel').value : '') || '';
      const bowler = (document.getElementById('openBowlerInp').value.trim()) ||
        (document.getElementById('openBowlerSel') ? document.getElementById('openBowlerSel').value : '') || '';

      if (!striker || !nonStriker || !bowler) {
        FX.showToast('Please select or enter both openers and a bowler', 'warn');
        return;
      }
      if (striker.toLowerCase() === nonStriker.toLowerCase()) {
        FX.showToast('Striker and Non-Striker must be different players', 'warn');
        return;
      }
      Engine.setOpeners(liveMatch, striker, nonStriker, bowler);
      persistLive();
      AudioFX.playTap();
      navigate('live');
    };
  }

  /* ============================================================================
     5. LIVE SCORING SCREEN (Detailed & Quick)
     ============================================================================ */
  function renderLive() {
    const container = document.getElementById('screen-live');
    if (!liveMatch) { navigate('home'); return; }
    if (liveMatch.phase === 'openers') { navigate('openers'); return; }
    if (liveMatch.phase === 'break') { navigate('break'); return; }
    if (liveMatch.phase === 'finished') { navigate('result'); return; }

    const inn = Engine.getCurrentInnings(liveMatch);
    const crr = Engine.calcRate(inn.runs, inn.balls);
    const chase = Engine.getChaseStats(liveMatch);
    const ballsRem = Math.max(0, liveMatch.totalBalls - inn.balls);
    const co = inn.currentOver;

    const striker = liveMatch.usePlayers ? inn.batters.find(b => b.name === inn.strikerName) : null;
    const nonStriker = liveMatch.usePlayers ? inn.batters.find(b => b.name === inn.nonStrikerName) : null;
    const bowler = liveMatch.usePlayers ? inn.bowlers.find(b => b.name === inn.bowlerName) : null;

    const canScore = !liveMatch.needBowlerChange && !liveMatch.needBatterChange && liveMatch.phase === 'live';

    const chaseHtml = chase ? (
      '<div class="chase-card">' +
        '<div class="chase-headline">' +
          '<span>TARGET <strong>' + chase.target + '</strong></span>' +
          '<span>Need <strong>' + chase.runsReq + '</strong> off <strong>' + chase.ballsRem + '</strong>b <span class="chase-rrr-inline">• RRR <strong class="text-gold">' + chase.rrr + '</strong></span></span>' +
        '</div>' +
        '<div class="chase-stats">' +
          '<div class="chase-stat"><span>Target</span><b>' + chase.target + '</b></div>' +
          '<div class="chase-stat"><span>Required</span><b>' + chase.runsReq + '</b></div>' +
          '<div class="chase-stat"><span>Balls Left</span><b>' + chase.ballsRem + '</b></div>' +
          '<div class="chase-stat"><span>Req RR</span><b class="text-gold">' + chase.rrr + '</b></div>' +
        '</div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + chase.pct.toFixed(1) + '%"></div></div>' +
      '</div>'
    ) : '';

    const playersHtml = liveMatch.usePlayers ? (
      '<div class="stats-card">' +
        '<div class="stats-card-head">' +
          '<span>Batting</span>' +
          '<div class="row" style="gap:6px">' +
            '<button class="mini-action" id="manageBatSquadBtn">' + Icons.get('users') + ' Squad</button>' +
            '<button class="mini-action" id="changeBatBtn">' + Icons.get('edit') + ' Batter</button>' +
            '<button class="mini-action" id="swapStrikeBtn">' + Icons.get('swap') + ' Swap</button>' +
          '</div>' +
        '</div>' +
        '<table class="stat-table">' +
          '<thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>' +
          '<tbody>' +
            (striker ? (
              '<tr class="striker-row">' +
                '<td class="name-cell"><span class="striker-badge"></span>' + esc(striker.name) + '*</td>' +
                '<td><strong>' + striker.runs + '</strong></td>' +
                '<td>' + striker.balls + '</td>' +
                '<td>' + striker.fours + '</td>' +
                '<td>' + striker.sixes + '</td>' +
                '<td>' + Engine.calcStrikeRate(striker.runs, striker.balls) + '</td>' +
              '</tr>'
            ) : '<tr><td colspan="6" class="text-muted" style="text-align:center">Select incoming batter</td></tr>') +
            (nonStriker ? (
              '<tr>' +
                '<td class="name-cell">' + esc(nonStriker.name) + '</td>' +
                '<td><strong>' + nonStriker.runs + '</strong></td>' +
                '<td>' + nonStriker.balls + '</td>' +
                '<td>' + nonStriker.fours + '</td>' +
                '<td>' + nonStriker.sixes + '</td>' +
                '<td>' + Engine.calcStrikeRate(nonStriker.runs, nonStriker.balls) + '</td>' +
              '</tr>'
            ) : '') +
          '</tbody>' +
        '</table>' +
      '</div>' +

      '<div class="stats-card">' +
        '<div class="stats-card-head">' +
          '<span>Current Bowler</span>' +
          '<div class="row" style="gap:6px">' +
            '<button class="mini-action" id="manageBowlSquadBtn">' + Icons.get('users') + ' Squad</button>' +
            '<button class="mini-action" id="changeBowlerBtn">' + Icons.get('refresh') + ' Change</button>' +
          '</div>' +
        '</div>' +
        '<table class="stat-table">' +
          '<thead><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>ECO</th></tr></thead>' +
          '<tbody>' +
            (bowler ? (
              '<tr>' +
                '<td class="name-cell">' + esc(bowler.name) + '</td>' +
                '<td>' + Engine.formatOvers(bowler.balls) + '</td>' +
                '<td>' + bowler.maidens + '</td>' +
                '<td>' + bowler.runs + '</td>' +
                '<td><strong class="text-crimson">' + bowler.wickets + '</strong></td>' +
                '<td>' + Engine.calcEconomy(bowler.runs, bowler.balls) + '</td>' +
              '</tr>'
            ) : '<tr><td colspan="6" class="text-muted" style="text-align:center">Select bowler to continue</td></tr>') +
          '</tbody>' +
        '</table>' +
      '</div>'
    ) : '';

    const prevOver = (inn.overs && inn.overs.length > 0) ? inn.overs[inn.overs.length - 1] : null;
    const layoutModeCls = liveMatch.usePlayers ? 'has-players' : 'is-quick-live';

    container.innerHTML =
      '<div class="live-layout ' + layoutModeCls + '">' +
        '<div class="live-col-left">' +
          '<div class="scoreboard-card">' +
            '<div class="sb-top-row">' +
              '<span class="badge badge-emerald">' + (inn.number === 1 ? '1st Innings' : '2nd Innings • Chase') + '</span>' +
              '<div class="row" style="gap:6px">' +
                '<button class="mini-action" id="liveEditMaxWktChip" title="Edit Max Wickets">' + Icons.get('edit') + ' ' + inn.maxWickets + ' wkt</button>' +
                '<button class="mini-action" id="liveEditOversBtn" title="Edit Overs">' + Icons.get('edit') + ' ' + liveMatch.totalOvers + ' ov</button>' +
              '</div>' +
            '</div>' +

            '<div class="sb-teams">' +
              '<div class="sb-team batting">' +
                Icons.renderAvatar(inn.battingTeam, 'md') +
                '<div class="sb-team-meta">' +
                  '<div class="team-inline-edit"><span class="sb-team-name">' + esc(inn.battingTeam.name) + '</span><button class="team-edit-pencil sm" data-live-edit-team="' + esc(inn.battingTeam.id) + '" aria-label="Edit ' + esc(inn.battingTeam.name) + '">' + Icons.get('edit') + '</button></div>' +
                  '<div class="sb-team-role">● Batting</div>' +
                '</div>' +
              '</div>' +
              '<div class="vs-circle" style="width:28px;height:28px;font-size:10px">VS</div>' +
              '<div class="sb-team bowling">' +
                Icons.renderAvatar(inn.bowlingTeam, 'md') +
                '<div class="sb-team-meta">' +
                  '<div class="team-inline-edit right"><button class="team-edit-pencil sm" data-live-edit-team="' + esc(inn.bowlingTeam.id) + '" aria-label="Edit ' + esc(inn.bowlingTeam.name) + '">' + Icons.get('edit') + '</button><span class="sb-team-name">' + esc(inn.bowlingTeam.name) + '</span></div>' +
                  '<div class="sb-team-role">Bowling</div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="sb-main-score">' +
              '<div class="score-big">' + inn.runs + '<span class="slash">/</span>' + inn.wickets + '</div>' +
              '<div class="overs-block">' +
                '<div class="overs-val">' + Engine.formatOvers(inn.balls) + '</div>' +
                '<div class="overs-sub">of ' + liveMatch.totalOvers + ' overs</div>' +
              '</div>' +
            '</div>' +

            '<div class="sb-metrics" style="grid-template-columns:repeat(' + (chase ? '4' : '3') + ',1fr)">' +
              '<div class="sb-metric"><div class="sb-metric-lbl">CRR</div><div class="sb-metric-val text-emerald">' + crr + '</div></div>' +
              '<div class="sb-metric"><div class="sb-metric-lbl">Balls Left</div><div class="sb-metric-val">' + ballsRem + '</div></div>' +
              '<div class="sb-metric"><div class="sb-metric-lbl">Extras</div><div class="sb-metric-val text-gold">' + inn.extras.total + '</div></div>' +
              (chase ? '<div class="sb-metric"><div class="sb-metric-lbl">RRR</div><div class="sb-metric-val text-gold">' + chase.rrr + '</div></div>' : '') +
            '</div>' +

            chaseHtml +
          '</div>' +

          '<div class="current-over-card">' +
            '<div class="co-main-row">' +
              '<div class="co-head">' +
                '<div class="co-title-wrap">' +
                  '<span class="co-ov-badge">OVER ' + co.number + '</span>' +
                  (co.bowlerName ? '<span class="co-bowler">' + esc(co.bowlerName) + '</span>' : '') +
                '</div>' +
                '<span class="co-runs-pill mono"><strong>' + co.runs + '</strong> ' + (co.runs === 1 ? 'run' : 'runs') + '</span>' +
              '</div>' +
              '<div class="ball-strip">' +
                (co.deliveries.length
                  ? co.deliveries.map((d, i) => renderBallPill(d, i === co.deliveries.length - 1 ? 'latest' : '')).join('')
                  : '<span class="text-muted co-waiting">Waiting for first ball...</span>') +
              '</div>' +
            '</div>' +
            (prevOver ? (
              '<button class="co-prev-row" id="coPrevOverBtn" type="button">' +
                '<span>Prev Over <strong>OV ' + prevOver.number + '</strong> • ' + prevOver.runs + ' runs' + (prevOver.wickets ? ' • ' + prevOver.wickets + 'W' : '') + '</span>' +
                '<span class="co-prev-link">History ' + Icons.get('chevronRight') + '</span>' +
              '</button>'
            ) : '') +
          '</div>' +

          playersHtml +
        '</div>' +

        '<div class="live-col-right">' +
          '<div class="keypad-card">' +
            (liveMatch.needBatterChange ? (
              '<button class="btn btn-danger-solid btn-block mb-2" id="promptBatterBtn">' + Icons.get('users') + ' Select Incoming Batter to Continue</button>'
            ) : '') +
            (liveMatch.needBowlerChange ? (
              '<button class="btn btn-primary btn-block mb-2" id="promptBowlerBtn">' + Icons.get('cricketBall') + ' Select Next Bowler to Continue</button>'
            ) : '') +

            buildKeypadHtml(inn, canScore) +
          '</div>' +

          '<div class="live-shortcuts-row">' +
            '<button class="btn btn-secondary btn-sm" style="flex:1" id="quickOpenOvers">' + Icons.get('layers') + ' Over History</button>' +
            '<button class="btn btn-secondary btn-sm" style="flex:1" id="quickOpenCard">' + Icons.get('clipboard') + ' Scorecard</button>' +
            '<button class="btn btn-secondary btn-sm" id="quickCustomizeBtns" title="Customize Buttons">' + Icons.get('sliders') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    // Run buttons
    container.querySelectorAll('[data-run]').forEach(btn => {
      btn.addEventListener('click', () => {
        const r = Number(btn.getAttribute('data-run'));
        const res = Engine.recordRun(liveMatch, r);
        if (!res) return;
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + 8;

        if (r === 4) { AudioFX.playFour(); FX.celebrateFour(cx, cy); }
        else if (r === 6) { AudioFX.playSix(); FX.celebrateSix(cx, cy); }
        else if (r === 0) { AudioFX.playDot(); FX.floatRun('•', cx, cy, 'dot'); }
        else { AudioFX.playTap(); FX.floatRun('+' + r, cx, cy, 'run'); }

        handleAfterScoreEvent(res);
      });
    });

    // Extra buttons
    container.querySelectorAll('[data-extra]').forEach(btn => {
      btn.addEventListener('click', () => {
        openExtraModal(btn.getAttribute('data-extra'));
      });
    });

    // Custom scoring buttons
    container.querySelectorAll('[data-custom-btn]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-custom-btn');
        const cfg = (settings.customButtons || []).find(c => c.id === id);
        if (cfg) executeCustomButton(cfg, btn);
      });
    });

    // Wicket button
    const wktBtnEl = document.getElementById('wicketBtn');
    if (wktBtnEl) {
      wktBtnEl.onclick = () => {
        if (liveMatch.usePlayers) {
          openWicketModal();
        } else {
          const res = Engine.recordWicket(liveMatch, { dismissalType: 'bowled', whoOut: 'striker', runsCompleted: 0 });
          if (!res) return;
          AudioFX.playWicket();
          FX.celebrateWicket();
          handleAfterScoreEvent(res);
        }
      };
    }

    // Undo
    const undoBtnEl = document.getElementById('undoBtn');
    if (undoBtnEl) {
      undoBtnEl.onclick = () => {
        const prev = Engine.undo(liveMatch);
        if (!prev) return;
        liveMatch = prev;
        AudioFX.playUndo();
        persistLive();
        renderLive();
        FX.showToast('Last delivery undone');
      };
    }

    // End Innings / End Match
    const endBtnEl = document.getElementById('endInningsBtn');
    if (endBtnEl) {
      endBtnEl.onclick = () => {
        const label = inn.number === 1 ? 'End First Innings?' : 'End Match Now?';
        const msg = inn.number === 1
          ? 'Current score (' + inn.runs + '/' + inn.wickets + ') will set a target of ' + (inn.runs + 1) + ' runs for ' + inn.bowlingTeam.name + '.'
          : 'Finalize the match with the current scores and calculate the result?';
        confirmDialog(label, msg, inn.number === 1 ? 'End Innings' : 'Finish Match', () => {
          Engine.endInningsManually(liveMatch);
          persistLive();
          if (liveMatch.phase === 'break') navigate('break');
          else if (liveMatch.phase === 'finished') onMatchFinished();
        }, false);
      };
    }

    const qCust = document.getElementById('quickCustomizeBtns');
    if (qCust) qCust.onclick = openCustomizeButtonsModal;
    const emptyCust = document.getElementById('emptyCustomizeBtn');
    if (emptyCust) emptyCust.onclick = openCustomizeButtonsModal;
    const changeBatBtn = document.getElementById('changeBatBtn');
    if (changeBatBtn) changeBatBtn.onclick = openChangeBatterModal;

    document.getElementById('liveEditOversBtn').onclick = openEditOversModal;
    const mwChip = document.getElementById('liveEditMaxWktChip');
    if (mwChip) mwChip.onclick = openEditMaxWicketsModal;
    container.querySelectorAll('[data-live-edit-team]').forEach(btn => {
      btn.onclick = () => openTeamModal(btn.getAttribute('data-live-edit-team'));
    });
    document.getElementById('quickOpenOvers').onclick = () => { oversTab = liveMatch.currentInningsNumber; navigate('overs'); };
    document.getElementById('quickOpenCard').onclick = () => { scorecardTab = liveMatch.currentInningsNumber; navigate('scorecard'); };

    const swapBtn = document.getElementById('swapStrikeBtn');
    if (swapBtn) {
      swapBtn.onclick = () => {
        Engine.swapStrike(liveMatch);
        AudioFX.playTap();
        persistLive();
        renderLive();
      };
    }

    const chgBowlerBtn = document.getElementById('changeBowlerBtn');
    if (chgBowlerBtn) chgBowlerBtn.onclick = () => openBowlerPickerModal(false);

    const prevOvBtn = document.getElementById('coPrevOverBtn');
    if (prevOvBtn) prevOvBtn.onclick = () => { oversTab = liveMatch.currentInningsNumber; navigate('overs'); };

    const mgBatBtn = document.getElementById('manageBatSquadBtn');
    if (mgBatBtn) mgBatBtn.onclick = () => openLiveSquadModal(inn.battingTeam.id);

    const mgBowlBtn = document.getElementById('manageBowlSquadBtn');
    if (mgBowlBtn) mgBowlBtn.onclick = () => openLiveSquadModal(inn.bowlingTeam.id);

    const pBat = document.getElementById('promptBatterBtn');
    if (pBat) pBat.onclick = () => openIncomingBatterModal();

    const pBwl = document.getElementById('promptBowlerBtn');
    if (pBwl) pBwl.onclick = () => openBowlerPickerModal(true);
  }

  function handleAfterScoreEvent(res) {
    persistLive();
    if (res.overCompleted && !res.inningsEnded && !res.matchFinished) {
      AudioFX.playOverComplete();
      FX.showOverComplete(
        res.overCompleted.number,
        res.overCompleted.runs,
        res.overCompleted.wickets,
        res.overCompleted.isMaiden
      );
    }

    if (res.matchFinished) {
      onMatchFinished();
      return;
    }
    if (res.inningsEnded) {
      navigate('break');
      return;
    }

    renderLive();

    // Sequential modals if Detailed with players
    if (res.needBatterChange) {
      setTimeout(() => openIncomingBatterModal(), 320);
    } else if (res.needBowlerChange) {
      setTimeout(() => openBowlerPickerModal(true), 320);
    }
  }

  function onMatchFinished() {
    if (!liveMatch.savedToHistory) {
      const record = Engine.toSavedRecord(liveMatch);
      Store.saveMatchRecord(record);
      liveMatch.savedToHistory = true;
      persistLive();
    }
    AudioFX.playWin();
    FX.celebrateMatchWin();
    navigate('result');
  }

  /* ---------------- SCORING MODALS ---------------- */
  function openExtraModal(type) {
    const names = { wd: 'Wide Ball', nb: 'No Ball', b: 'Bye Runs', lb: 'Leg Bye Runs' };
    const isPenType = (type === 'wd' || type === 'nb');
    // For wd/nb: totalSelected = exact total runs added (0 = no run added, 1 = standard +1 penalty, 2+ = penalty + extra runs)
    // For b/lb: totalSelected = exact bye/leg bye runs (0..5)
    let totalSelected = 1;
    let countAsLegal = !isPenType; // default: false for Wd/Nb, true for Bye/Leg Bye
    let nbSub = 'bat';

    const renderMdl = () => {
      const options = (type === 'wd') ? [0, 1, 2, 3, 4, 5]
        : (type === 'nb') ? [0, 1, 2, 3, 4, 5, 6, 7]
        : [0, 1, 2, 3, 4, 5];

      const includeBasePenalty = isPenType ? (totalSelected > 0) : false;
      const addRunsArg = isPenType ? Math.max(0, totalSelected - 1) : totalSelected;

      const ballStatus = countAsLegal ? 'Counts as legal ball (+1 ball)' : 'Ball NOT counted (re-bowl)';
      const runSummary = totalSelected === 0
        ? 'No run added (0 runs)'
        : type === 'wd'
        ? 'Total added: ' + totalSelected + (totalSelected === 1 ? ' (1 wide)' : ' (1 wide + ' + addRunsArg + ')')
        : type === 'nb'
        ? 'Total added: ' + totalSelected + (totalSelected === 1 ? ' (1 Nb)' : ' (1 Nb + ' + addRunsArg + ' ' + nbSub + ')')
        : 'Total added: ' + totalSelected + (totalSelected === 1 ? ' run' : ' runs');

      openModal(
        '<div class="modal-head">' +
          '<h3>' + names[type] + '</h3>' +
          '<button class="modal-close" id="exClose">' + Icons.get('x') + '</button>' +
        '</div>' +
        '<p class="text-muted" style="font-size:12.5px;margin:-4px 0 14px">' + ballStatus + ' • ' + runSummary + '</p>' +

        '<label class="field-label">Runs to Add (select 0 for no run)</label>' +
        '<div class="chip-grid mb-2">' +
          options.map(r =>
            '<button class="pick-chip run-big ' + (totalSelected === r ? 'active' : '') + '" data-ex-run="' + r + '">' + r + '</button>'
          ).join('') +
        '</div>' +

        (type === 'nb' && addRunsArg > 0 ? (
          '<label class="field-label mt-1">Extra Runs Type</label>' +
          '<div class="chip-grid mb-2">' +
            '<button class="pick-chip ' + (nbSub === 'bat' ? 'active' : '') + '" data-nb-sub="bat">Off the Bat</button>' +
            '<button class="pick-chip ' + (nbSub === 'bye' ? 'active' : '') + '" data-nb-sub="bye">Bye</button>' +
            '<button class="pick-chip ' + (nbSub === 'lb' ? 'active' : '') + '" data-nb-sub="lb">Leg Bye</button>' +
          '</div>'
        ) : '') +

        '<label class="field-label mt-1">Count This Delivery in Over?</label>' +
        '<div class="yn-grid mb-2">' +
          '<button class="yn-card ' + (!countAsLegal ? 'active' : '') + '" id="exBallNo">' +
            '<strong>' + Icons.get('x') + ' Don\'t Count</strong>' +
            '<span>Ball NOT counted (re-bowl)</span>' +
          '</button>' +
          '<button class="yn-card ' + (countAsLegal ? 'active' : '') + '" id="exBallYes">' +
            '<strong>' + Icons.get('check') + ' Count Ball</strong>' +
            '<span>Counts as legal delivery</span>' +
          '</button>' +
        '</div>' +

        '<button class="btn btn-primary btn-lg btn-block mt-2" id="exConfirm">' +
          (totalSelected === 0
            ? (countAsLegal ? 'Record 0 Run (Ball Counted)' : 'Record 0 Run (No Ball Count)')
            : ('Add ' + totalSelected + (totalSelected === 1 ? ' Run' : ' Runs') + (countAsLegal ? '' : ' • No Ball Count'))) +
        '</button>'
      );

      document.getElementById('exClose').onclick = closeModal;
      document.querySelectorAll('[data-ex-run]').forEach(b => {
        b.onclick = () => { totalSelected = Number(b.getAttribute('data-ex-run')); renderMdl(); };
      });
      document.querySelectorAll('[data-nb-sub]').forEach(b => {
        b.onclick = () => { nbSub = b.getAttribute('data-nb-sub'); renderMdl(); };
      });
      document.getElementById('exBallNo').onclick = () => { countAsLegal = false; renderMdl(); };
      document.getElementById('exBallYes').onclick = () => { countAsLegal = true; renderMdl(); };

      document.getElementById('exConfirm').onclick = () => {
        closeModal();
        const res = Engine.recordExtra(liveMatch, type, addRunsArg, nbSub, {
          includeBasePenalty,
          countAsLegal
        });
        if (!res) return;
        if (type === 'nb' && nbSub === 'bat' && addRunsArg === 6) {
          AudioFX.playSix(); FX.celebrateSix();
        } else if (type === 'nb' && nbSub === 'bat' && addRunsArg === 4) {
          AudioFX.playFour(); FX.celebrateFour();
        } else {
          AudioFX.playExtra();
          FX.floatRun(res.delivery.label, window.innerWidth / 2, window.innerHeight * 0.56, 'extra');
        }
        handleAfterScoreEvent(res);
      };
    };

    renderMdl();
  }

  function openWicketModal() {
    const inn = Engine.getCurrentInnings(liveMatch);
    let dismissalType = 'bowled';
    let whoOut = 'striker';
    let runsCompleted = 0;

    const renderMdl = () => {
      openModal(
        '<div class="modal-head">' +
          '<h3 class="text-crimson">Wicket!</h3>' +
          '<button class="modal-close" id="wkClose">' + Icons.get('x') + '</button>' +
        '</div>' +
        '<label class="field-label">Dismissal Type</label>' +
        '<div class="chip-grid mb-2">' +
          Engine.DISMISSAL_TYPES.map(d =>
            '<button class="pick-chip ' + (dismissalType === d.id ? 'active' : '') + '" data-wk-type="' + d.id + '">' + esc(d.label) + '</button>'
          ).join('') +
        '</div>' +

        (dismissalType === 'runout' || dismissalType === 'retired' ? (
          '<label class="field-label mt-1">Who is Out?</label>' +
          '<div class="yn-grid mb-2">' +
            '<button class="yn-card ' + (whoOut === 'striker' ? 'active' : '') + '" id="outStriker"><strong>' + esc(inn.strikerName || 'Striker') + '</strong><span>Striker</span></button>' +
            '<button class="yn-card ' + (whoOut === 'nonStriker' ? 'active' : '') + '" id="outNonStriker"><strong>' + esc(inn.nonStrikerName || 'Non-Striker') + '</strong><span>Non-Striker</span></button>' +
          '</div>'
        ) : '') +

        (dismissalType === 'runout' ? (
          '<label class="field-label mt-1">Runs Completed Before Out</label>' +
          '<div class="chip-grid mb-2">' +
            [0, 1, 2, 3].map(r =>
              '<button class="pick-chip run-big ' + (runsCompleted === r ? 'active' : '') + '" data-wk-run="' + r + '">' + r + '</button>'
            ).join('') +
          '</div>'
        ) : '') +

        '<button class="btn btn-danger-solid btn-lg btn-block mt-2" id="wkConfirm">Confirm Wicket</button>'
      );

      document.getElementById('wkClose').onclick = closeModal;
      document.querySelectorAll('[data-wk-type]').forEach(b => {
        b.onclick = () => {
          dismissalType = b.getAttribute('data-wk-type');
          if (dismissalType !== 'runout' && dismissalType !== 'retired') whoOut = 'striker';
          if (dismissalType !== 'runout') runsCompleted = 0;
          renderMdl();
        };
      });
      const sBtn = document.getElementById('outStriker');
      const nsBtn = document.getElementById('outNonStriker');
      if (sBtn) sBtn.onclick = () => { whoOut = 'striker'; renderMdl(); };
      if (nsBtn) nsBtn.onclick = () => { whoOut = 'nonStriker'; renderMdl(); };
      document.querySelectorAll('[data-wk-run]').forEach(b => {
        b.onclick = () => { runsCompleted = Number(b.getAttribute('data-wk-run')); renderMdl(); };
      });
      document.getElementById('wkConfirm').onclick = () => {
        closeModal();
        const res = Engine.recordWicket(liveMatch, { dismissalType, whoOut, runsCompleted });
        if (!res) return;
        AudioFX.playWicket();
        FX.celebrateWicket();
        handleAfterScoreEvent(res);
      };
    };

    renderMdl();
  }

  function openIncomingBatterModal() {
    if (!liveMatch || !liveMatch.usePlayers) return;
    const inn = Engine.getCurrentInnings(liveMatch);
    const unavailable = new Set(
      inn.batters.filter(b => b.isOut).map(b => b.name)
    );
    if (inn.strikerName) unavailable.add(inn.strikerName);
    if (inn.nonStrikerName) unavailable.add(inn.nonStrikerName);
    const available = inn.battingSquad.filter(p => !unavailable.has(p));

    openModal(
      '<div class="modal-head">' +
        '<h3>Select Incoming Batter</h3>' +
      '</div>' +
      '<p class="text-muted" style="font-size:12.5px;margin:-4px 0 12px">Choose the next batter for <strong>' + esc(inn.battingTeam.name) + '</strong>.</p>' +
      (available.length ? (
        '<div class="player-pick-list mb-2">' +
          available.map(p =>
            '<button class="player-pick-btn" data-pick-in-bat="' + esc(p) + '"><span>' + esc(p) + '</span><small>Available</small></button>'
          ).join('') +
        '</div>'
      ) : '') +
      '<div class="player-add-row" style="margin-bottom:0">' +
        '<input class="input" id="customInBat" placeholder="Or add new batter name">' +
        '<button class="btn btn-primary" id="addInBatBtn">Select</button>' +
      '</div>',
      true
    );

    const pick = (name) => {
      Engine.setIncomingBatter(liveMatch, name);
      persistLive();
      closeModal();
      renderLive();
      if (liveMatch.needBowlerChange) {
        setTimeout(() => openBowlerPickerModal(true), 200);
      }
    };

    document.querySelectorAll('[data-pick-in-bat]').forEach(b => {
      b.onclick = () => pick(b.getAttribute('data-pick-in-bat'));
    });

    const addBatFn = () => {
      const val = document.getElementById('customInBat').value.trim();
      if (!val) { FX.showToast('Enter a batter name', 'warn'); return; }
      pick(val);
    };
    document.getElementById('addInBatBtn').onclick = addBatFn;
    document.getElementById('customInBat').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); addBatFn(); }
    });
  }

  function openBowlerPickerModal(forced) {
    if (!liveMatch || !liveMatch.usePlayers) return;
    const inn = Engine.getCurrentInnings(liveMatch);
    const bowlersList = inn.bowlingSquad.slice();

    openModal(
      '<div class="modal-head">' +
        '<h3>' + (forced ? 'Select Next Bowler' : 'Change Bowler') + '</h3>' +
        (!forced ? '<button class="modal-close" id="bwClose">' + Icons.get('x') + '</button>' : '') +
      '</div>' +
      '<p class="text-muted" style="font-size:12.5px;margin:-4px 0 12px">Over ' + inn.currentOver.number + ' • <strong>' + esc(inn.bowlingTeam.name) + '</strong></p>' +
      (bowlersList.length ? (
        '<div class="player-pick-list mb-2">' +
          bowlersList.map(p => {
            const stat = inn.bowlers.find(b => b.name === p);
            const figs = stat ? (Engine.formatOvers(stat.balls) + ' • ' + stat.runs + '/' + stat.wickets) : 'New';
            const isPrev = forced && p === inn.lastBowlerName && bowlersList.length > 1;
            return (
              '<button class="player-pick-btn ' + (p === inn.bowlerName ? 'active' : '') + '" data-pick-bowler="' + esc(p) + '">' +
                '<span>' + esc(p) + (isPrev ? ' <span class="badge badge-gold" style="margin-left:6px;padding:2px 6px;font-size:9px">Last Over</span>' : '') + '</span>' +
                '<small>' + figs + '</small>' +
              '</button>'
            );
          }).join('') +
        '</div>'
      ) : (
        '<p class="text-muted" style="font-size:12.5px;margin:0 0 10px">No bowlers added yet — enter a bowler name below to add live.</p>'
      )) +
      '<div class="player-add-row" style="margin-bottom:0">' +
        '<input class="input" id="customBowlerInp" placeholder="Or add new bowler name">' +
        '<button class="btn btn-primary" id="addBowlerBtn">Select</button>' +
      '</div>',
      forced
    );

    if (!forced) document.getElementById('bwClose').onclick = closeModal;

    const pick = (name) => {
      Engine.setBowler(liveMatch, name);
      persistLive();
      closeModal();
      renderLive();
    };

    document.querySelectorAll('[data-pick-bowler]').forEach(b => {
      b.onclick = () => pick(b.getAttribute('data-pick-bowler'));
    });

    const addBwFn = () => {
      const val = document.getElementById('customBowlerInp').value.trim();
      if (!val) { FX.showToast('Enter a bowler name', 'warn'); return; }
      pick(val);
    };
    document.getElementById('addBowlerBtn').onclick = addBwFn;
    document.getElementById('customBowlerInp').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); addBwFn(); }
    });
  }

  function openLiveSquadModal(initialTeamId) {
    if (!liveMatch || !liveMatch.usePlayers) return;
    let activeTeamId = initialTeamId || liveMatch.team1.id;

    const renderMdl = () => {
      const isT1 = activeTeamId === liveMatch.team1.id;
      const activeTeam = isT1 ? liveMatch.team1 : liveMatch.team2;
      const activeSquad = isT1 ? liveMatch.squad1 : liveMatch.squad2;

      openModal(
        '<div class="modal-head">' +
          '<h3>Manage Team Squads</h3>' +
          '<button class="modal-close" id="sqClose">' + Icons.get('x') + '</button>' +
        '</div>' +
        '<div class="roster-tabs">' +
          '<button class="roster-tab ' + (isT1 ? 'active' : '') + '" id="sqTab1">' +
            Icons.renderAvatar(liveMatch.team1, 'sm') + '<span>' + esc(liveMatch.team1.name) + ' (' + liveMatch.squad1.length + ')</span>' +
          '</button>' +
          '<button class="roster-tab ' + (!isT1 ? 'active' : '') + '" id="sqTab2">' +
            Icons.renderAvatar(liveMatch.team2, 'sm') + '<span>' + esc(liveMatch.team2.name) + ' (' + liveMatch.squad2.length + ')</span>' +
          '</button>' +
        '</div>' +
        '<div class="row-between mb-1">' +
          '<span class="field-label" style="margin:0">' + esc(activeTeam.name) + ' Players</span>' +
          '<button class="mini-action" id="sqFillBtn">' + Icons.get('plus') + ' Quick Fill XI</button>' +
        '</div>' +
        '<div class="player-add-row">' +
          '<input class="input" id="sqNewInput" placeholder="Add new player name live" maxlength="28">' +
          '<button class="btn btn-primary" id="sqAddBtn">' + Icons.get('plus') + ' Add</button>' +
        '</div>' +
        '<div class="player-list">' +
          (activeSquad.length ? activeSquad.map((p, idx) =>
            '<div class="player-item">' +
              '<span class="player-num">' + (idx + 1) + '</span>' +
              '<input class="player-name-input" data-sq-rename="' + esc(p) + '" value="' + esc(p) + '" maxlength="28">' +
              '<button class="icon-btn danger" style="width:32px;height:32px" data-sq-del="' + esc(p) + '" title="Remove">' + Icons.get('trash') + '</button>' +
            '</div>'
          ).join('') : (
            '<p class="text-muted" style="text-align:center;font-size:12.5px;padding:12px 0">No players added yet for <strong>' + esc(activeTeam.name) + '</strong>. Add names above anytime!</p>'
          )) +
        '</div>' +
        '<button class="btn btn-secondary btn-block mt-2" id="sqDoneBtn">Done</button>'
      );

      const refreshAfterChange = () => {
        persistLive();
        if (currentScreen === 'live') renderLive();
        else if (currentScreen === 'scorecard') renderScorecard();
        else if (currentScreen === 'openers') renderOpeners();
      };

      document.getElementById('sqClose').onclick = closeModal;
      document.getElementById('sqDoneBtn').onclick = closeModal;
      document.getElementById('sqTab1').onclick = () => { activeTeamId = liveMatch.team1.id; renderMdl(); };
      document.getElementById('sqTab2').onclick = () => { activeTeamId = liveMatch.team2.id; renderMdl(); };

      const sqInp = document.getElementById('sqNewInput');
      const addFn = () => {
        const res = Engine.addPlayerToTeam(liveMatch, activeTeamId, sqInp.value);
        if (!res.ok) { FX.showToast(res.error, 'warn'); return; }
        refreshAfterChange();
        renderMdl();
        const nextInp = document.getElementById('sqNewInput');
        if (nextInp) nextInp.focus();
      };
      document.getElementById('sqAddBtn').onclick = addFn;
      sqInp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addFn(); }
      });

      document.getElementById('sqFillBtn').onclick = () => {
        const samples = isT1 ? SAMPLE_SQUAD_A : SAMPLE_SQUAD_B;
        samples.forEach(name => Engine.addPlayerToTeam(liveMatch, activeTeamId, name));
        refreshAfterChange();
        FX.showToast('Sample players added!', 'success');
        renderMdl();
      };

      document.querySelectorAll('[data-sq-rename]').forEach(inp => {
        inp.addEventListener('change', () => {
          const oldName = inp.getAttribute('data-sq-rename');
          const res = Engine.renamePlayerInTeam(liveMatch, activeTeamId, oldName, inp.value);
          if (!res.ok) {
            FX.showToast(res.error, 'warn');
            inp.value = oldName;
            return;
          }
          refreshAfterChange();
          FX.showToast('Player renamed', 'success');
          renderMdl();
        });
      });

      document.querySelectorAll('[data-sq-del]').forEach(btn => {
        btn.onclick = () => {
          const name = btn.getAttribute('data-sq-del');
          const res = Engine.removePlayerFromTeam(liveMatch, activeTeamId, name);
          if (!res.ok) { FX.showToast(res.error, 'warn'); return; }
          refreshAfterChange();
          renderMdl();
        };
      });
    };

    renderMdl();
  }

  /* ---------------- EDIT OVERS & MATCH SETTINGS MODALS ---------------- */
  function openEditOversModal() {
    if (!liveMatch) return;
    const minOvers = Engine.getMinAllowedOvers(liveMatch);
    let pendingOvers = liveMatch.totalOvers;

    const renderMdl = () => {
      const inn = Engine.getCurrentInnings(liveMatch);
      const newBallsRem = Math.max(0, pendingOvers * 6 - inn.balls);
      const chaseRrr = (liveMatch.currentInningsNumber === 2 && liveMatch.target != null)
        ? (newBallsRem > 0 ? ((Math.max(0, liveMatch.target - inn.runs)) / (newBallsRem / 6)).toFixed(2) : '—')
        : null;

      openModal(
        '<div class="modal-head">' +
          '<h3>Edit Match Overs</h3>' +
          '<button class="modal-close" id="eoClose">' + Icons.get('x') + '</button>' +
        '</div>' +
        '<p class="text-muted" style="font-size:12.5px;margin:-4px 0 12px">All scored runs, wickets & deliveries will be preserved. Minimum valid overs: <strong>' + minOvers + '</strong>.</p>' +
        '<label class="field-label">New Total Overs</label>' +
        '<input type="number" class="input input-lg mono mb-2" id="eoInput" min="' + minOvers + '" max="100" value="' + pendingOvers + '">' +
        '<div class="sb-metrics mb-2" style="grid-template-columns:repeat(' + (chaseRrr ? '3' : '2') + ',1fr)">' +
          '<div class="sb-metric"><div class="sb-metric-lbl">Total Balls</div><div class="sb-metric-val" id="eoPrevTotal">' + (pendingOvers * 6) + '</div></div>' +
          '<div class="sb-metric"><div class="sb-metric-lbl">Balls Left</div><div class="sb-metric-val text-emerald" id="eoPrevLeft">' + newBallsRem + '</div></div>' +
          (chaseRrr ? '<div class="sb-metric"><div class="sb-metric-lbl">New RRR</div><div class="sb-metric-val text-gold" id="eoPrevRrr">' + chaseRrr + '</div></div>' : '') +
        '</div>' +
        '<div class="row">' +
          '<button class="btn btn-secondary" style="flex:1" id="eoCancel">Cancel</button>' +
          '<button class="btn btn-primary" style="flex:1.4" id="eoSave">Confirm Update</button>' +
        '</div>'
      );

      document.getElementById('eoClose').onclick = closeModal;
      document.getElementById('eoCancel').onclick = closeModal;
      document.getElementById('eoInput').addEventListener('input', (e) => {
        const v = parseInt(e.target.value, 10);
        if (v >= 1) {
          pendingOvers = v;
          const totalEl = document.getElementById('eoPrevTotal');
          const leftEl = document.getElementById('eoPrevLeft');
          const rrrEl = document.getElementById('eoPrevRrr');
          const left = Math.max(0, v * 6 - inn.balls);
          if (totalEl) totalEl.textContent = String(v * 6);
          if (leftEl) leftEl.textContent = String(left);
          if (rrrEl && liveMatch.target != null) {
            rrrEl.textContent = left > 0 ? ((Math.max(0, liveMatch.target - inn.runs)) / (left / 6)).toFixed(2) : '—';
          }
        }
      });
      document.getElementById('eoSave').onclick = () => {
        const val = parseInt(document.getElementById('eoInput').value, 10);
        const res = Engine.updateTotalOvers(liveMatch, val);
        if (!res.ok) { FX.showToast(res.error, 'error'); return; }
        persistLive();
        closeModal();
        FX.showToast('Match updated to ' + val + ' overs!', 'success');
        if (currentScreen === 'live') renderLive();
        else if (currentScreen === 'overs') renderOvers();
        else if (currentScreen === 'scorecard') renderScorecard();
        updateTopbar(currentScreen);
      };
    };

    renderMdl();
  }

  function openEditMaxWicketsModal() {
    if (!liveMatch) return;
    const inn = Engine.getCurrentInnings(liveMatch);
    const minW = Engine.getMinAllowedMaxWickets(liveMatch);
    let pendingW = inn.maxWickets;
    let applyBoth = true;

    const renderMdl = () => {
      const willEndNow = pendingW === inn.wickets && inn.wickets > 0;
      const presets = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter(n => n >= minW);

      openModal(
        '<div class="modal-head">' +
          '<h3>Edit Max Wickets</h3>' +
          '<button class="modal-close" id="mwClose">' + Icons.get('x') + '</button>' +
        '</div>' +
        '<p class="text-muted" style="font-size:12.5px;margin:-4px 0 12px">Wickets already fallen: <strong>' + inn.wickets + '</strong>. Minimum valid max wickets: <strong>' + minW + '</strong>.</p>' +

        '<label class="field-label">Quick Select</label>' +
        '<div class="chip-grid mb-2">' +
          presets.map(n =>
            '<button class="pick-chip run-big ' + (pendingW === n ? 'active' : '') + '" data-mw-preset="' + n + '">' + n + '</button>'
          ).join('') +
        '</div>' +

        '<label class="field-label">Custom Max Wickets (1–20)</label>' +
        '<input type="number" class="input input-lg mono mb-2" id="mwInput" min="' + minW + '" max="20" value="' + pendingW + '">' +

        '<label class="field-label">Apply To</label>' +
        '<div class="yn-grid mb-2">' +
          '<button class="yn-card ' + (applyBoth ? 'active' : '') + '" id="mwBoth">' +
            '<strong>' + Icons.get('check') + ' Both Innings</strong>' +
            '<span>Use for 1st & 2nd innings</span>' +
          '</button>' +
          '<button class="yn-card ' + (!applyBoth ? 'active' : '') + '" id="mwCurr">' +
            '<strong>' + Icons.get('zap') + ' This Innings</strong>' +
            '<span>Only ' + esc(inn.battingTeam.name) + '</span>' +
          '</button>' +
        '</div>' +

        (willEndNow ? (
          '<div class="mc-result mb-2" style="background:rgba(245,158,11,0.12);border-color:rgba(245,158,11,0.4);color:var(--gold-400)">' +
            'Saving ' + pendingW + ' will declare ' + esc(inn.battingTeam.name) + ' All Out right now!' +
          '</div>'
        ) : '') +

        '<div class="row">' +
          '<button class="btn btn-secondary" style="flex:1" id="mwCancel">Cancel</button>' +
          '<button class="btn ' + (willEndNow ? 'btn-danger-solid' : 'btn-primary') + '" style="flex:1.4" id="mwSave">Update Max Wkt</button>' +
        '</div>'
      );

      document.getElementById('mwClose').onclick = closeModal;
      document.getElementById('mwCancel').onclick = closeModal;
      document.querySelectorAll('[data-mw-preset]').forEach(b => {
        b.onclick = () => { pendingW = Number(b.getAttribute('data-mw-preset')); renderMdl(); };
      });
      document.getElementById('mwInput').addEventListener('input', (e) => {
        const v = parseInt(e.target.value, 10);
        if (v >= 1) pendingW = v;
      });
      document.getElementById('mwBoth').onclick = () => { applyBoth = true; renderMdl(); };
      document.getElementById('mwCurr').onclick = () => { applyBoth = false; renderMdl(); };
      document.getElementById('mwSave').onclick = () => {
        const val = parseInt(document.getElementById('mwInput').value, 10);
        const res = Engine.updateMaxWickets(liveMatch, val, applyBoth);
        if (!res.ok) { FX.showToast(res.error, 'error'); return; }
        persistLive();
        closeModal();
        FX.showToast('Max wickets updated to ' + val + '!', 'success');
        if (res.matchFinished) onMatchFinished();
        else if (res.inningsEnded) navigate('break');
        else if (currentScreen === 'live') renderLive();
      };
    };

    renderMdl();
  }

  function buildKeypadHtml(inn, canScore) {
    const vb = settings.visibleButtons || Store.DEFAULT_BUTTON_VISIBILITY;
    const row1Html = [];
    const row2Html = [];
    [0, 1, 2, 3].forEach(r => {
      if (vb['run_' + r] !== false) {
        const cls = r === 0 ? 'dot' : '';
        const sub = r === 0 ? 'Dot' : r === 1 ? 'Run' : 'Runs';
        row1Html.push('<button class="pad-btn ' + cls + '" data-run="' + r + '" ' + (!canScore ? 'disabled' : '') + '>' + r + '<span class="sub">' + sub + '</span></button>');
      }
    });
    [4, 5, 6].forEach(r => {
      if (vb['run_' + r] !== false) {
        const cls = r === 4 ? 'four' : r === 6 ? 'six' : '';
        const sub = r === 4 ? 'Four' : r === 6 ? 'Six' : 'Runs';
        row2Html.push('<button class="pad-btn ' + cls + ' pad-key-lg" data-run="' + r + '" ' + (!canScore ? 'disabled' : '') + '>' + r + '<span class="sub">' + sub + '</span></button>');
      }
    });
    if (vb.wicket !== false) {
      row2Html.push('<button class="pad-btn wicket-key pad-key-lg" id="wicketBtn" ' + (!canScore ? 'disabled' : '') + '>OUT<span class="sub">Wicket</span></button>');
    }

    const extrasHtml = [];
    if (vb.wide !== false) extrasHtml.push('<button class="extra-btn wd" data-extra="wd" ' + (!canScore ? 'disabled' : '') + '>Wide</button>');
    if (vb.noball !== false) extrasHtml.push('<button class="extra-btn nb" data-extra="nb" ' + (!canScore ? 'disabled' : '') + '>No Ball</button>');
    if (vb.bye !== false) extrasHtml.push('<button class="extra-btn bye" data-extra="b" ' + (!canScore ? 'disabled' : '') + '>Bye</button>');
    if (vb.legbye !== false) extrasHtml.push('<button class="extra-btn lb" data-extra="lb" ' + (!canScore ? 'disabled' : '') + '>Leg Bye</button>');

    const customBtns = (settings.customButtons || []).filter(c => c.enabled !== false);
    const customHtml = customBtns.map(c => {
      const th = Icons.getTheme(c.color || 'emerald');
      const subTxt = c.action === 'bonus' ? ('+' + c.runs + ' bonus') : c.action === 'wicket' ? ('W+' + c.runs) : (c.action.toUpperCase() + ' +' + c.runs);
      return '<button class="pad-btn custom-pad" data-custom-btn="' + esc(c.id) + '" style="background:' + th.gradient + ';border-color:rgba(255,255,255,0.22)" ' + (!canScore ? 'disabled' : '') + '>' + esc(c.name) + '<span class="sub">' + esc(subTxt) + '</span></button>';
    });

    const ctrlsHtml = [];
    if (vb.undo !== false) ctrlsHtml.push('<button class="ctrl-btn" id="undoBtn" ' + (!liveMatch.undoStack.length ? 'disabled' : '') + '>' + Icons.get('undo') + ' Undo</button>');
    if (vb.end_innings !== false) ctrlsHtml.push('<button class="ctrl-btn end-inn" id="endInningsBtn">' + Icons.get('flag') + (inn.number === 1 ? ' End Innings' : ' End Match') + '</button>');

    const hasAnyScoring = row1Html.length > 0 || row2Html.length > 0 || extrasHtml.length > 0 || customHtml.length > 0;
    const extCols = Math.min(4, Math.max(1, extrasHtml.length));
    const ctrlCols = Math.max(1, ctrlsHtml.length);

    return (
      (row1Html.length ? '<div class="runs-grid pad-row-1" style="grid-template-columns:repeat(' + row1Html.length + ',1fr)">' + row1Html.join('') + '</div>' : '') +
      (row2Html.length ? '<div class="runs-grid pad-row-2" style="grid-template-columns:repeat(' + row2Html.length + ',1fr)">' + row2Html.join('') + '</div>' : '') +
      (customHtml.length ? '<div class="custom-btns-grid" style="grid-template-columns:repeat(' + Math.min(3, customHtml.length) + ',1fr)">' + customHtml.join('') + '</div>' : '') +
      (extrasHtml.length ? '<div class="extras-grid" style="grid-template-columns:repeat(' + extCols + ',1fr)">' + extrasHtml.join('') + '</div>' : '') +
      (!hasAnyScoring ? (
        '<div style="text-align:center;padding:18px 10px" class="mb-2">' +
          '<p class="text-muted" style="margin:0 0 10px;font-size:13px">All scoring buttons are currently hidden.</p>' +
          '<button class="btn btn-primary btn-sm" id="emptyCustomizeBtn">' + Icons.get('sliders') + ' Customize Buttons</button>' +
        '</div>'
      ) : '') +
      (ctrlsHtml.length ? '<div class="ctrl-grid" style="grid-template-columns:repeat(' + ctrlCols + ',1fr)">' + ctrlsHtml.join('') + '</div>' : '')
    );
  }

  function executeCustomButton(cfg, btnEl) {
    const r = Math.max(0, Number(cfg.runs) || 0);
    const rect = btnEl ? btnEl.getBoundingClientRect() : null;
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy = rect ? rect.top + 8 : window.innerHeight * 0.55;
    let res = null;

    if (cfg.action === 'run') {
      res = Engine.recordRun(liveMatch, r);
      if (res) {
        if (r === 4) { AudioFX.playFour(); FX.celebrateFour(cx, cy); }
        else if (r === 6) { AudioFX.playSix(); FX.celebrateSix(cx, cy); }
        else { AudioFX.playTap(); FX.floatRun('+' + r, cx, cy, 'run'); }
      }
    } else if (cfg.action === 'bonus') {
      res = Engine.recordBonusRuns(liveMatch, r, cfg.name);
      if (res) { AudioFX.playExtra(); FX.floatRun(cfg.name + ' (+' + r + ')', cx, cy, 'extra'); }
    } else if (cfg.action === 'wide') {
      res = Engine.recordExtra(liveMatch, 'wd', Math.max(0, r - 1), 'bat', { includeBasePenalty: r > 0, countAsLegal: false });
      if (res) { AudioFX.playExtra(); FX.floatRun(res.delivery.label, cx, cy, 'extra'); }
    } else if (cfg.action === 'noball') {
      res = Engine.recordExtra(liveMatch, 'nb', Math.max(0, r - 1), 'bat', { includeBasePenalty: r > 0, countAsLegal: false });
      if (res) { AudioFX.playExtra(); FX.floatRun(res.delivery.label, cx, cy, 'extra'); }
    } else if (cfg.action === 'bye') {
      res = Engine.recordExtra(liveMatch, 'b', r, 'bat', { includeBasePenalty: false, countAsLegal: true });
      if (res) { AudioFX.playExtra(); FX.floatRun(res.delivery.label, cx, cy, 'extra'); }
    } else if (cfg.action === 'legbye') {
      res = Engine.recordExtra(liveMatch, 'lb', r, 'bat', { includeBasePenalty: false, countAsLegal: true });
      if (res) { AudioFX.playExtra(); FX.floatRun(res.delivery.label, cx, cy, 'extra'); }
    } else if (cfg.action === 'wicket') {
      res = Engine.recordWicket(liveMatch, { dismissalType: 'bowled', whoOut: 'striker', runsCompleted: r });
      if (res) { AudioFX.playWicket(); FX.celebrateWicket(); }
    }

    if (res) handleAfterScoreEvent(res);
  }

  function openChangeBatterModal() {
    if (!liveMatch || !liveMatch.usePlayers) return;
    const inn = Engine.getCurrentInnings(liveMatch);
    let slot = 'striker';

    const renderMdl = () => {
      const outSet = new Set(inn.batters.filter(b => b.isOut).map(b => b.name));
      const available = inn.battingSquad.filter(p => !outSet.has(p) && p !== inn.strikerName && p !== inn.nonStrikerName);

      openModal(
        '<div class="modal-head">' +
          '<h3>Change Batter</h3>' +
          '<button class="modal-close" id="cbClose">' + Icons.get('x') + '</button>' +
        '</div>' +
        '<div class="yn-grid mb-2">' +
          '<button class="yn-card ' + (slot === 'striker' ? 'active' : '') + '" id="cbSlotS"><strong>Striker</strong><span>' + esc(inn.strikerName || 'None') + '</span></button>' +
          '<button class="yn-card ' + (slot === 'nonStriker' ? 'active' : '') + '" id="cbSlotNS"><strong>Non-Striker</strong><span>' + esc(inn.nonStrikerName || 'None') + '</span></button>' +
        '</div>' +
        (available.length ? (
          '<div class="player-pick-list mb-2">' +
            available.map(p => '<button class="player-pick-btn" data-cb-pick="' + esc(p) + '"><span>' + esc(p) + '</span><small>Squad</small></button>').join('') +
          '</div>'
        ) : '') +
        '<div class="player-add-row" style="margin-bottom:0">' +
          '<input class="input" id="cbCustomInp" placeholder="Or enter new batter name">' +
          '<button class="btn btn-primary" id="cbAddBtn">Change</button>' +
        '</div>'
      );

      document.getElementById('cbClose').onclick = closeModal;
      document.getElementById('cbSlotS').onclick = () => { slot = 'striker'; renderMdl(); };
      document.getElementById('cbSlotNS').onclick = () => { slot = 'nonStriker'; renderMdl(); };

      const applyPick = (name) => {
        const res = Engine.replaceBatter(liveMatch, slot, name);
        if (!res.ok) { FX.showToast(res.error, 'warn'); return; }
        persistLive();
        closeModal();
        renderLive();
        FX.showToast('Batter updated', 'success');
      };

      document.querySelectorAll('[data-cb-pick]').forEach(b => {
        b.onclick = () => applyPick(b.getAttribute('data-cb-pick'));
      });
      document.getElementById('cbAddBtn').onclick = () => applyPick(document.getElementById('cbCustomInp').value);
      document.getElementById('cbCustomInp').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); applyPick(e.target.value); }
      });
    };

    renderMdl();
  }

  function openCustomizeButtonsModal() {
    let tab = 'standard'; // standard | custom

    const renderMdl = () => {
      const vb = settings.visibleButtons;
      const customList = settings.customButtons || [];

      openModal(
        '<div class="modal-head">' +
          '<h3>Customize Scoring Buttons</h3>' +
          '<button class="modal-close" id="cbtnClose">' + Icons.get('x') + '</button>' +
        '</div>' +
        '<div class="inn-tabs" style="margin-bottom:12px">' +
          '<button class="inn-tab ' + (tab === 'standard' ? 'active' : '') + '" id="cbtnTabStd">Standard Buttons</button>' +
          '<button class="inn-tab ' + (tab === 'custom' ? 'active' : '') + '" id="cbtnTabCus">Custom (' + customList.length + ')</button>' +
        '</div>' +

        (tab === 'standard' ? (
          '<p class="text-muted" style="font-size:12px;margin:0 0 10px">Hide any buttons you don\'t need. Hidden buttons remain accessible inside Match Settings so scoring functionality is never lost.</p>' +
          '<div class="toggle-list mb-2">' +
            STD_BUTTON_META.map(b => {
              const on = vb[b.key] !== false;
              return (
                '<div class="toggle-row">' +
                  '<span class="toggle-row-lbl">' + esc(b.label) + '</span>' +
                  '<button class="switch-btn ' + (on ? 'on' : '') + '" data-toggle-btn="' + b.key + '" aria-label="Toggle ' + esc(b.label) + '"></button>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
          '<div class="row">' +
            '<button class="btn btn-secondary btn-sm" style="flex:1" id="cbtnPreset46">Only 4 & 6</button>' +
            '<button class="btn btn-secondary btn-sm" style="flex:1" id="cbtnRestore">' + Icons.get('refresh') + ' Restore Defaults</button>' +
          '</div>'
        ) : (
          '<p class="text-muted" style="font-size:12px;margin:0 0 10px">Create custom scoring buttons with any name, runs value, color, and action type.</p>' +
          '<button class="btn btn-primary btn-block mb-2" id="cbtnAddCustom">' + Icons.get('plus') + ' Add Custom Button</button>' +
          (customList.length ? (
            '<div class="toggle-list">' +
              customList.map(c => {
                const th = Icons.getTheme(c.color || 'emerald');
                return (
                  '<div class="toggle-row">' +
                    '<div class="row" style="gap:8px;min-width:0">' +
                      '<span style="width:18px;height:18px;border-radius:6px;background:' + th.gradient + ';flex-shrink:0"></span>' +
                      '<div style="min-width:0"><strong style="font-size:13px">' + esc(c.name) + '</strong><br><small class="text-muted">' + esc(c.action) + ' • ' + c.runs + ' run(s)</small></div>' +
                    '</div>' +
                    '<div class="row" style="gap:6px">' +
                      '<button class="switch-btn ' + (c.enabled !== false ? 'on' : '') + '" data-toggle-cus="' + esc(c.id) + '"></button>' +
                      '<button class="icon-btn" style="width:30px;height:30px" data-edit-cus="' + esc(c.id) + '">' + Icons.get('edit') + '</button>' +
                      '<button class="icon-btn danger" style="width:30px;height:30px" data-del-cus="' + esc(c.id) + '">' + Icons.get('trash') + '</button>' +
                    '</div>' +
                  '</div>'
                );
              }).join('') +
            '</div>'
          ) : (
            '<p class="text-muted" style="text-align:center;font-size:12.5px;padding:14px 0">No custom buttons yet. Tap <strong>Add Custom Button</strong> above.</p>'
          ))
        )) +
        '<button class="btn btn-secondary btn-block mt-2" id="cbtnDone">Done</button>'
      );

      document.getElementById('cbtnClose').onclick = closeModal;
      document.getElementById('cbtnDone').onclick = closeModal;
      document.getElementById('cbtnTabStd').onclick = () => { tab = 'standard'; renderMdl(); };
      document.getElementById('cbtnTabCus').onclick = () => { tab = 'custom'; renderMdl(); };

      if (tab === 'standard') {
        document.querySelectorAll('[data-toggle-btn]').forEach(b => {
          b.onclick = () => {
            const key = b.getAttribute('data-toggle-btn');
            settings.visibleButtons[key] = !(settings.visibleButtons[key] !== false);
            Store.saveSettings(settings);
            if (currentScreen === 'live') renderLive();
            renderMdl();
          };
        });
        document.getElementById('cbtnPreset46').onclick = () => {
          STD_BUTTON_META.forEach(m => {
            settings.visibleButtons[m.key] = (m.key === 'run_4' || m.key === 'run_6' || m.key === 'undo' || m.key === 'end_innings');
          });
          Store.saveSettings(settings);
          if (currentScreen === 'live') renderLive();
          FX.showToast('Showing only 4 & 6 buttons', 'success');
          renderMdl();
        };
        document.getElementById('cbtnRestore').onclick = () => {
          settings.visibleButtons = Object.assign({}, Store.DEFAULT_BUTTON_VISIBILITY);
          Store.saveSettings(settings);
          if (currentScreen === 'live') renderLive();
          FX.showToast('Default buttons restored!', 'success');
          renderMdl();
        };
      } else {
        document.getElementById('cbtnAddCustom').onclick = () => openCustomButtonEditor(null, () => { tab = 'custom'; renderMdl(); });
        document.querySelectorAll('[data-toggle-cus]').forEach(b => {
          b.onclick = () => {
            const item = settings.customButtons.find(x => x.id === b.getAttribute('data-toggle-cus'));
            if (item) item.enabled = !(item.enabled !== false);
            Store.saveSettings(settings);
            if (currentScreen === 'live') renderLive();
            renderMdl();
          };
        });
        document.querySelectorAll('[data-edit-cus]').forEach(b => {
          b.onclick = () => {
            const item = settings.customButtons.find(x => x.id === b.getAttribute('data-edit-cus'));
            if (item) openCustomButtonEditor(item, () => { tab = 'custom'; renderMdl(); });
          };
        });
        document.querySelectorAll('[data-del-cus]').forEach(b => {
          b.onclick = () => {
            const id = b.getAttribute('data-del-cus');
            settings.customButtons = settings.customButtons.filter(x => x.id !== id);
            Store.saveSettings(settings);
            if (currentScreen === 'live') renderLive();
            renderMdl();
          };
        });
      }
    };

    renderMdl();
  }

  function openCustomButtonEditor(existing, onDone) {
    let draft = existing ? Object.assign({}, existing) : {
      id: 'cb_' + Date.now(),
      name: '',
      runs: 4,
      color: 'emerald',
      action: 'run',
      enabled: true
    };

    const renderMdl = () => {
      openModal(
        '<div class="modal-head">' +
          '<h3>' + (existing ? 'Edit Custom Button' : 'Create Custom Button') + '</h3>' +
          '<button class="modal-close" id="cbeClose">' + Icons.get('x') + '</button>' +
        '</div>' +
        '<label class="field-label">Button Name</label>' +
        '<input class="input mb-2" id="cbeName" value="' + esc(draft.name) + '" placeholder="e.g. Super 4, Bonus 2" maxlength="14">' +
        '<label class="field-label">Runs Value</label>' +
        '<input type="number" class="input mono mb-2" id="cbeRuns" min="0" max="30" value="' + draft.runs + '">' +
        '<label class="field-label">Scoring Action Type</label>' +
        '<select class="input mb-2" id="cbeAction">' +
          CUSTOM_BTN_TYPES.map(t => '<option value="' + t.id + '" ' + (draft.action === t.id ? 'selected' : '') + '>' + esc(t.label) + '</option>').join('') +
        '</select>' +
        '<label class="field-label">Button Color</label>' +
        '<div class="color-swatches mb-2">' +
          Icons.TEAM_THEMES.map(th => '<button class="swatch ' + (draft.color === th.id ? 'active' : '') + '" data-cbe-col="' + th.id + '" style="background:' + th.gradient + '"></button>').join('') +
        '</div>' +
        '<div class="row mt-2">' +
          '<button class="btn btn-secondary" style="flex:1" id="cbeBack">Back</button>' +
          '<button class="btn btn-primary" style="flex:1.4" id="cbeSave">' + (existing ? 'Save Button' : 'Create Button') + '</button>' +
        '</div>'
      );

      document.getElementById('cbeName').addEventListener('input', e => { draft.name = e.target.value; });
      document.getElementById('cbeRuns').addEventListener('input', e => { draft.runs = Math.max(0, parseInt(e.target.value, 10) || 0); });
      document.getElementById('cbeAction').addEventListener('change', e => { draft.action = e.target.value; });
      document.querySelectorAll('[data-cbe-col]').forEach(b => {
        b.onclick = () => { draft.color = b.getAttribute('data-cbe-col'); renderMdl(); };
      });
      document.getElementById('cbeClose').onclick = onDone;
      document.getElementById('cbeBack').onclick = onDone;
      document.getElementById('cbeSave').onclick = () => {
        const cleanName = document.getElementById('cbeName').value.trim();
        if (!cleanName) { FX.showToast('Please enter a button name', 'warn'); return; }
        draft.name = cleanName;
        draft.runs = Math.max(0, parseInt(document.getElementById('cbeRuns').value, 10) || 0);
        draft.action = document.getElementById('cbeAction').value;

        if (existing) {
          const idx = settings.customButtons.findIndex(x => x.id === existing.id);
          if (idx >= 0) settings.customButtons[idx] = draft;
        } else {
          settings.customButtons.push(draft);
        }
        Store.saveSettings(settings);
        if (currentScreen === 'live') renderLive();
        FX.showToast(existing ? 'Custom button updated!' : 'Custom button created!', 'success');
        onDone();
      };
    };

    renderMdl();
  }

  function openThemeModal() {
    const renderMdl = () => {
      openModal(
        '<div class="modal-head">' +
          '<h3>Theme & Appearance</h3>' +
          '<button class="modal-close" id="thClose">' + Icons.get('x') + '</button>' +
        '</div>' +

        '<label class="field-label">Application Theme</label>' +
        '<div class="theme-grid mb-2">' +
          THEMES.map(t =>
            '<button class="theme-card ' + (settings.theme === t.id ? 'active' : '') + '" data-pick-theme="' + t.id + '">' +
              '<span class="theme-dot" style="background:' + t.swatch + '"></span>' +
              '<span><strong>' + esc(t.name) + '</strong><small>' + esc(t.sub) + '</small></span>' +
            '</button>'
          ).join('') +
        '</div>' +

        '<label class="field-label">Accent Color</label>' +
        '<div class="color-swatches mb-2">' +
          ACCENT_OPTIONS.map(a =>
            '<button class="swatch ' + (settings.accent === a.id ? 'active' : '') + '" data-pick-acc="' + a.id + '" style="background:' + a.color + '" title="' + esc(a.label) + '"></button>'
          ).join('') +
        '</div>' +

        '<label class="field-label">Scoring Button Color</label>' +
        '<div class="chip-grid mb-2">' +
          ['default', 'yellow', 'emerald', 'blue', 'gold', 'purple', 'crimson'].map(c =>
            '<button class="pick-chip ' + (settings.buttonColor === c ? 'active' : '') + '" data-pick-btntint="' + c + '" style="padding:7px 12px;font-size:12px;text-transform:capitalize">' + c + '</button>'
          ).join('') +
        '</div>' +

        '<label class="field-label">Background Style</label>' +
        '<div class="chip-grid mb-2">' +
          [
            { id: 'gradient', lbl: 'Gradient Glow' },
            { id: 'solid', lbl: 'Solid Clean' },
            { id: 'stadium', lbl: 'Stadium Pitch' }
          ].map(bg =>
            '<button class="pick-chip ' + (settings.bgStyle === bg.id ? 'active' : '') + '" data-pick-bg="' + bg.id + '" style="padding:8px 13px;font-size:12.5px">' + bg.lbl + '</button>'
          ).join('') +
        '</div>' +

        '<button class="btn btn-primary btn-block mt-2" id="thDone">Save & Close</button>'
      );

      document.getElementById('thClose').onclick = closeModal;
      document.getElementById('thDone').onclick = () => { closeModal(); FX.showToast('Theme saved!', 'success'); };

      document.querySelectorAll('[data-pick-theme]').forEach(b => {
        b.onclick = () => {
          settings.theme = b.getAttribute('data-pick-theme');
          settings.accent = 'default';
          applyThemeSettings();
          Store.saveSettings(settings);
          renderMdl();
        };
      });
      document.querySelectorAll('[data-pick-acc]').forEach(b => {
        b.onclick = () => {
          settings.accent = b.getAttribute('data-pick-acc');
          applyThemeSettings();
          Store.saveSettings(settings);
          renderMdl();
        };
      });
      document.querySelectorAll('[data-pick-btntint]').forEach(b => {
        b.onclick = () => {
          settings.buttonColor = b.getAttribute('data-pick-btntint');
          applyThemeSettings();
          Store.saveSettings(settings);
          renderMdl();
        };
      });
      document.querySelectorAll('[data-pick-bg]').forEach(b => {
        b.onclick = () => {
          settings.bgStyle = b.getAttribute('data-pick-bg');
          applyThemeSettings();
          Store.saveSettings(settings);
          renderMdl();
        };
      });
    };

    renderMdl();
  }

  function openPrivacyPolicyModal() {
    openModal(
      '<div class="modal-head">' +
        '<h3>Privacy Policy – 7 Cricket</h3>' +
        '<button class="modal-close" id="ppClose">' + Icons.get('x') + '</button>' +
      '</div>' +
      '<div class="pp-meta">' +
        '<span class="badge badge-gold">Last Updated: December 24, 2026</span>' +
        '<p>7 Cricket respects your privacy.</p>' +
      '</div>' +
      '<div class="pp-list">' +
        '<div class="pp-section">' +
          '<h4>1. Data Storage</h4>' +
          '<p>7 Cricket stores match information, team names, scores, match history and application settings locally in your browser using LocalStorage.</p>' +
        '</div>' +
        '<div class="pp-section">' +
          '<h4>2. No Personal Data Collection</h4>' +
          '<p>We do not collect personal information, require user registration, or maintain user accounts.</p>' +
        '</div>' +
        '<div class="pp-section">' +
          '<h4>3. No Data Sharing</h4>' +
          '<p>Your locally stored match information is not transmitted to our servers or shared with third parties.</p>' +
        '</div>' +
        '<div class="pp-section">' +
          '<h4>4. Data Control</h4>' +
          '<p>You can clear your browser\'s LocalStorage at any time. Please note that clearing browser data may permanently delete your saved matches and settings.</p>' +
        '</div>' +
        '<div class="pp-section">' +
          '<h4>5. Data Security</h4>' +
          '<p>Your match data remains within your browser\'s local storage. We do not maintain a separate backup of this information.</p>' +
        '</div>' +
        '<div class="pp-section">' +
          '<h4>6. Contact</h4>' +
          '<p>For privacy-related questions, please contact us via <a href="https://shyamvachhani.com" target="_blank" rel="noopener noreferrer">shyamvachhani.com</a>.</p>' +
        '</div>' +
      '</div>' +
      '<div class="row mt-3">' +
        '<button class="btn btn-primary" style="flex:1" id="ppDoneBtn">Done</button>' +
      '</div>'
    );
    document.getElementById('ppClose').onclick = closeModal;
    document.getElementById('ppDoneBtn').onclick = closeModal;
  }

  function openMatchInfoModal() {
    if (!liveMatch) return;
    const inn = Engine.getCurrentInnings(liveMatch);
    const tossTxt = liveMatch.toss
      ? ((liveMatch.toss.styleName ? liveMatch.toss.styleName + ' • ' : '') +
         (liveMatch.toss.landed ? 'Landed ' + liveMatch.toss.landed + ' • ' : '') +
         liveMatch.toss.winnerName + ' chose to ' + liveMatch.toss.decision)
      : 'Skipped';
    openModal(
      '<div class="modal-head">' +
        '<h3>Match Information</h3>' +
        '<button class="modal-close" id="miClose">' + Icons.get('x') + '</button>' +
      '</div>' +
      '<div class="info-kv-list mb-2">' +
        '<div class="info-kv"><span>Matchup</span><strong>' + esc(liveMatch.team1.name) + ' vs ' + esc(liveMatch.team2.name) + '</strong></div>' +
        '<div class="info-kv"><span>Scoring Mode</span><strong>' + (liveMatch.mode === 'detailed' ? ('Detailed' + (liveMatch.usePlayers ? ' (Players)' : ' (Simple)')) : 'Quick Scoring') + '</strong></div>' +
        '<div class="info-kv"><span>Total Overs</span><strong>' + liveMatch.totalOvers + ' Overs</strong></div>' +
        '<div class="info-kv"><span>Max Wickets</span><strong>' + (inn ? inn.maxWickets : 10) + ' Wickets</strong></div>' +
        '<div class="info-kv"><span>Toss</span><strong>' + esc(tossTxt) + '</strong></div>' +
        '<div class="info-kv"><span>Current Innings</span><strong>' + inn.number + ' • ' + esc(inn.battingTeam.name) + '</strong></div>' +
        (liveMatch.target != null ? '<div class="info-kv"><span>Target</span><strong>' + liveMatch.target + ' Runs</strong></div>' : '') +
        '<div class="info-kv"><span>Extras (This Inn)</span><strong>Wd ' + inn.extras.wd + ', Nb ' + inn.extras.nb + ', B ' + inn.extras.b + ', Lb ' + inn.extras.lb + '</strong></div>' +
        '<div class="info-kv"><span>Started</span><strong>' + formatDateShort(liveMatch.createdAt) + '</strong></div>' +
      '</div>' +
      '<button class="btn btn-secondary btn-block" id="miDone">Close</button>'
    );
    document.getElementById('miClose').onclick = closeModal;
    document.getElementById('miDone').onclick = closeModal;
  }

  function openMatchSettingsModal() {
    if (!liveMatch) return;
    const inn = Engine.getCurrentInnings(liveMatch);
    const vb = settings.visibleButtons || Store.DEFAULT_BUTTON_VISIBILITY;
    const hiddenExtras = [];
    if (vb.wide === false) hiddenExtras.push({ type: 'wd', lbl: 'Wide' });
    if (vb.noball === false) hiddenExtras.push({ type: 'nb', lbl: 'No Ball' });
    if (vb.bye === false) hiddenExtras.push({ type: 'b', lbl: 'Bye' });
    if (vb.legbye === false) hiddenExtras.push({ type: 'lb', lbl: 'Leg Bye' });

    openModal(
      '<div class="modal-head">' +
        '<h3>Match Settings</h3>' +
        '<button class="modal-close" id="msClose">' + Icons.get('x') + '</button>' +
      '</div>' +
      '<div class="stack-sm">' +
        (liveMatch.usePlayers ? (
          '<button class="btn btn-secondary btn-block" id="msManageSquads" style="justify-content:flex-start">' + Icons.get('users') + ' Add / Edit Players</button>'
        ) : '') +
        '<button class="btn btn-secondary btn-block" id="msCustomBtns" style="justify-content:flex-start">' + Icons.get('sliders') + ' Customize Scoring Buttons</button>' +
        '<button class="btn btn-secondary btn-block" id="msTheme" style="justify-content:flex-start">' + Icons.get('palette') + ' Change Application Theme</button>' +
        '<button class="btn btn-secondary btn-block" id="msEditOvers" style="justify-content:flex-start">' + Icons.get('edit') + ' Edit Total Overs (' + liveMatch.totalOvers + ' Overs)</button>' +
        '<button class="btn btn-secondary btn-block" id="msEditMaxWkt" style="justify-content:flex-start">' + Icons.get('edit') + ' Edit Max Wickets (' + (inn ? inn.maxWickets : 10) + ' Wickets)</button>' +
        '<button class="btn btn-secondary btn-block" id="msSound" style="justify-content:flex-start">' + (settings.soundEnabled ? Icons.get('volumeOn') : Icons.get('volumeOff')) + ' Sound Effects: ' + (settings.soundEnabled ? 'ON' : 'MUTED') + '</button>' +
        '<button class="btn btn-secondary btn-block" id="msInfo" style="justify-content:flex-start">' + Icons.get('info') + ' Match Information</button>' +
        '<button class="btn btn-secondary btn-block" id="msPrivacy" style="justify-content:flex-start">' + Icons.get('shield') + ' Privacy Policy</button>' +
        (liveMatch.usePlayers && liveMatch.phase === 'live' ? (
          '<div class="divider" style="margin:4px 0"></div>' +
          '<button class="btn btn-secondary btn-block" id="msChangeBat" style="justify-content:flex-start">' + Icons.get('edit') + ' Change Striker / Non-Striker</button>' +
          '<button class="btn btn-secondary btn-block" id="msSwapStrike" style="justify-content:flex-start">' + Icons.get('swap') + ' Swap Batting Strike</button>' +
          '<button class="btn btn-secondary btn-block" id="msChangeBowler" style="justify-content:flex-start">' + Icons.get('cricketBall') + ' Change Current Bowler</button>'
        ) : '') +
        (hiddenExtras.length || vb.undo === false || vb.end_innings === false || vb.wicket === false ? (
          '<div class="divider" style="margin:4px 0"></div>' +
          '<span class="field-label" style="margin:0">Hidden Scoring Actions (Still Available)</span>' +
          '<div class="chip-grid">' +
            hiddenExtras.map(h => '<button class="pick-chip" data-ms-extra="' + h.type + '">' + h.lbl + '</button>').join('') +
            (vb.wicket === false ? '<button class="pick-chip" id="msHiddenWkt">Wicket</button>' : '') +
            (vb.undo === false ? '<button class="pick-chip" id="msHiddenUndo" ' + (!liveMatch.undoStack.length ? 'disabled' : '') + '>Undo</button>' : '') +
            (vb.end_innings === false ? '<button class="pick-chip" id="msHiddenEnd">' + (inn.number === 1 ? 'End Innings' : 'End Match') + '</button>' : '') +
          '</div>'
        ) : '') +
        (liveMatch.currentInningsNumber === 1 && liveMatch.phase === 'live' && vb.end_innings !== false ? (
          '<button class="btn btn-secondary btn-block" id="msEndInn" style="justify-content:flex-start;color:var(--gold-400)">' + Icons.get('flag') + ' End First Innings</button>'
        ) : '') +
        '<div class="divider" style="margin:6px 0"></div>' +
        '<button class="btn btn-danger btn-block" id="msReset" style="justify-content:flex-start">' + Icons.get('trash') + ' Reset / Abandon Match</button>' +
      '</div>'
    );

    document.getElementById('msClose').onclick = closeModal;
    document.getElementById('msCustomBtns').onclick = () => { closeModal(); openCustomizeButtonsModal(); };
    document.getElementById('msTheme').onclick = () => { closeModal(); openThemeModal(); };
    document.getElementById('msEditOvers').onclick = () => { closeModal(); openEditOversModal(); };
    document.getElementById('msEditMaxWkt').onclick = () => { closeModal(); openEditMaxWicketsModal(); };
    document.getElementById('msSound').onclick = () => { toggleSound(); closeModal(); openMatchSettingsModal(); };
    document.getElementById('msInfo').onclick = () => { closeModal(); openMatchInfoModal(); };
    document.getElementById('msPrivacy').onclick = () => { closeModal(); openPrivacyPolicyModal(); };

    const msSq = document.getElementById('msManageSquads');
    if (msSq) msSq.onclick = () => { closeModal(); openLiveSquadModal(liveMatch.team1.id); };
    const msBat = document.getElementById('msChangeBat');
    if (msBat) msBat.onclick = () => { closeModal(); openChangeBatterModal(); };
    const sw = document.getElementById('msSwapStrike');
    if (sw) sw.onclick = () => { Engine.swapStrike(liveMatch); persistLive(); closeModal(); renderLive(); };
    const cb = document.getElementById('msChangeBowler');
    if (cb) cb.onclick = () => { closeModal(); openBowlerPickerModal(false); };

    document.querySelectorAll('[data-ms-extra]').forEach(b => {
      b.onclick = () => { closeModal(); openExtraModal(b.getAttribute('data-ms-extra')); };
    });
    const hw = document.getElementById('msHiddenWkt');
    if (hw) hw.onclick = () => {
      closeModal();
      if (liveMatch.usePlayers) openWicketModal();
      else {
        const res = Engine.recordWicket(liveMatch, { dismissalType: 'bowled', whoOut: 'striker', runsCompleted: 0 });
        if (res) { AudioFX.playWicket(); FX.celebrateWicket(); handleAfterScoreEvent(res); }
      }
    };
    const hu = document.getElementById('msHiddenUndo');
    if (hu) hu.onclick = () => {
      const prev = Engine.undo(liveMatch);
      if (prev) { liveMatch = prev; AudioFX.playUndo(); persistLive(); closeModal(); renderLive(); FX.showToast('Last delivery undone'); }
    };
    const he = document.getElementById('msHiddenEnd');
    if (he) he.onclick = () => {
      closeModal();
      Engine.endInningsManually(liveMatch);
      persistLive();
      if (liveMatch.phase === 'break') navigate('break');
      else if (liveMatch.phase === 'finished') onMatchFinished();
    };

    const ei = document.getElementById('msEndInn');
    if (ei) ei.onclick = () => {
      closeModal();
      confirmDialog('End First Innings?', 'Move to innings break and set the chase target?', 'End Innings', () => {
        Engine.endInningsManually(liveMatch);
        persistLive();
        navigate('break');
      }, false);
    };
    document.getElementById('msReset').onclick = () => {
      closeModal();
      confirmNewMatchFromLive();
    };
  }

  /* ============================================================================
     6. INNINGS BREAK SCREEN
     ============================================================================ */
  function renderBreak() {
    const container = document.getElementById('screen-break');
    if (!liveMatch) { navigate('home'); return; }
    const first = liveMatch.innings[0];
    const hi = Engine.getInningsHighlights(first);
    const reqRR = (liveMatch.target / liveMatch.totalOvers).toFixed(2);

    container.innerHTML =
      '<div class="celebration-card">' +
        '<span class="badge badge-gold mb-2">Innings Break</span>' +
        '<h2 class="winner-title">' + esc(first.battingTeam.name) + ' Posted ' + first.runs + '/' + first.wickets + '</h2>' +
        '<p class="text-muted" style="margin:6px 0 0;font-family:var(--font-mono)">Overs: ' + Engine.formatOvers(first.balls) + ' • CRR: ' + Engine.calcRate(first.runs, first.balls) + ' • Extras: ' + first.extras.total + '</p>' +

        '<div class="chase-card mt-3" style="text-align:left">' +
          '<div class="chase-headline"><span>' + esc(first.bowlingTeam.name) + ' Need</span><strong>' + liveMatch.target + ' Runs</strong></div>' +
          '<div class="chase-stats" style="grid-template-columns:repeat(3,1fr);margin-bottom:0">' +
            '<div class="chase-stat"><span>Target</span><b>' + liveMatch.target + '</b></div>' +
            '<div class="chase-stat"><span>Overs</span><b>' + liveMatch.totalOvers + '</b></div>' +
            '<div class="chase-stat"><span>Req RR</span><b class="text-gold">' + reqRR + '</b></div>' +
          '</div>' +
        '</div>' +

        (hi.topBatter || hi.topBowler ? (
          '<div class="highlights-grid mt-2">' +
            (hi.topBatter ? '<div class="highlight-box"><small>Top Scorer</small><strong>' + esc(hi.topBatter.name) + '</strong><span>' + hi.topBatter.runs + ' (' + hi.topBatter.balls + ' balls)</span></div>' : '') +
            (hi.topBowler ? '<div class="highlight-box"><small>Best Bowler</small><strong>' + esc(hi.topBowler.name) + '</strong><span>' + hi.topBowler.wickets + '/' + hi.topBowler.runs + ' (' + Engine.formatOvers(hi.topBowler.balls) + ' ov)</span></div>' : '') +
          '</div>'
        ) : '') +

        '<div class="stack-sm mt-3">' +
          '<button class="btn btn-primary btn-lg btn-block" id="startSecondBtn">' + Icons.get('play') + ' Start 2nd Innings</button>' +
          '<div class="row">' +
            '<button class="btn btn-secondary" style="flex:1" id="breakUndoBtn">' + Icons.get('undo') + ' Undo Last Ball</button>' +
            '<button class="btn btn-secondary" style="flex:1" id="breakOversBtn">' + Icons.get('layers') + ' 1st Inn Overs</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.getElementById('startSecondBtn').onclick = () => {
      Engine.startSecondInnings(liveMatch);
      oversTab = 2;
      persistLive();
      if (liveMatch.usePlayers) {
        prepareOpenerDraft();
        navigate('openers');
      } else {
        navigate('live');
      }
    };
    document.getElementById('breakUndoBtn').onclick = () => {
      const prev = Engine.undo(liveMatch);
      if (prev) { liveMatch = prev; persistLive(); navigate('live'); }
    };
    document.getElementById('breakOversBtn').onclick = () => { oversTab = 1; navigate('overs'); };
  }

  /* ============================================================================
     7. MATCH RESULT & CELEBRATION SCREEN
     ============================================================================ */
  function renderResult() {
    const container = document.getElementById('screen-result');
    if (!liveMatch || !liveMatch.result) { navigate('home'); return; }
    const first = liveMatch.innings[0];
    const second = liveMatch.innings[1];
    const res = liveMatch.result;
    const winTeam = res.isTie ? null : (res.winnerId === liveMatch.team1.id ? liveMatch.team1 : liveMatch.team2);
    const hi = Engine.getMatchHighlights(liveMatch);

    container.innerHTML =
      '<div class="celebration-card">' +
        '<div class="trophy-ring">' + Icons.get('trophy') + '</div>' +
        (winTeam ? '<div style="display:flex;justify-content:center;margin-bottom:10px">' + Icons.renderAvatar(winTeam, 'lg') + '</div>' : '') +
        '<h2 class="winner-title">' + (res.isTie ? 'MATCH TIED!' : esc(res.winnerName) + ' Wins!') + '</h2>' +
        '<div class="winner-margin">' + esc(res.marginText) + '</div>' +

        '<div class="summary-scores">' +
          '<div class="summary-score-box ' + (!res.isTie && res.winnerId === first.battingTeam.id ? 'winner-box' : '') + '">' +
            Icons.renderAvatar(first.battingTeam, 'sm') +
            '<span style="font-weight:700;font-size:13px">' + esc(first.battingTeam.name) + '</span>' +
            '<div class="s-val">' + first.runs + '/' + first.wickets + '</div>' +
            '<div class="s-ov">' + Engine.formatOvers(first.balls) + ' ov</div>' +
          '</div>' +
          (second ? (
            '<div class="summary-score-box ' + (!res.isTie && res.winnerId === second.battingTeam.id ? 'winner-box' : '') + '">' +
              Icons.renderAvatar(second.battingTeam, 'sm') +
              '<span style="font-weight:700;font-size:13px">' + esc(second.battingTeam.name) + '</span>' +
              '<div class="s-val">' + second.runs + '/' + second.wickets + '</div>' +
              '<div class="s-ov">' + Engine.formatOvers(second.balls) + ' ov</div>' +
            '</div>'
          ) : '') +
        '</div>' +

        (hi.topBatter || hi.topBowler ? (
          '<div class="highlights-grid">' +
            (hi.topBatter ? '<div class="highlight-box"><small>Star Batter</small><strong>' + esc(hi.topBatter.name) + '</strong><span>' + hi.topBatter.runs + ' (' + hi.topBatter.balls + ') • ' + esc(hi.topBatter.team) + '</span></div>' : '') +
            (hi.topBowler ? '<div class="highlight-box"><small>Star Bowler</small><strong>' + esc(hi.topBowler.name) + '</strong><span>' + hi.topBowler.wickets + '/' + hi.topBowler.runs + ' • ' + esc(hi.topBowler.team) + '</span></div>' : '') +
          '</div>'
        ) : '') +

        '<div class="stack-sm">' +
          '<button class="btn btn-primary btn-lg btn-block" id="resScorecardBtn">' + Icons.get('clipboard') + ' View Full Scorecard</button>' +
          '<div class="row">' +
            '<button class="btn btn-secondary" style="flex:1" id="resOversBtn">' + Icons.get('layers') + ' Over History</button>' +
            '<button class="btn btn-secondary" style="flex:1" id="resHistoryBtn">' + Icons.get('trophy') + ' History</button>' +
          '</div>' +
          '<button class="btn btn-gold btn-block" id="resNewMatchBtn">' + Icons.get('plus') + ' Start New Match</button>' +
        '</div>' +
      '</div>';

    document.getElementById('resScorecardBtn').onclick = () => { scorecardTab = 1; navigate('scorecard'); };
    document.getElementById('resOversBtn').onclick = () => { oversTab = 1; navigate('overs'); };
    document.getElementById('resHistoryBtn').onclick = () => navigate('history');
    document.getElementById('resNewMatchBtn').onclick = () => {
      liveMatch = null;
      persistLive();
      navigate('home');
    };
  }

  /* ============================================================================
     8. OVER HISTORY & SCORECARD RENDERERS (Reusable for Live + History!)
     ============================================================================ */
  function buildOverHistoryHtml(matchObj, activeTab, tabAttrName) {
    const inn1 = matchObj.innings[0];
    const inn2 = matchObj.innings[1];
    const selected = (activeTab === 2 && inn2) ? inn2 : inn1;
    const isLiveInn = matchObj.phase === 'live' && matchObj.currentInningsNumber === selected.number;
    const overs = Array.isArray(selected.overs) && !selected.currentOver
      ? selected.overs
      : Engine.getAllOversForInnings(selected);

    const maxRuns = Math.max(6, ...overs.map(o => o.runs || 0));

    return (
      '<div class="inn-tabs">' +
        '<button class="inn-tab ' + (selected.number === 1 ? 'active' : '') + '" ' + tabAttrName + '="1">' +
          esc(inn1.battingTeam.name) + ' <span class="mono">' + inn1.runs + '/' + inn1.wickets + '</span>' +
        '</button>' +
        '<button class="inn-tab ' + (selected.number === 2 ? 'active' : '') + '" ' + tabAttrName + '="2" ' + (!inn2 ? 'disabled' : '') + '>' +
          (inn2 ? (esc(inn2.battingTeam.name) + ' <span class="mono">' + inn2.runs + '/' + inn2.wickets + '</span>') : '2nd Innings') +
        '</button>' +
      '</div>' +

      '<div class="card mb-2">' +
        '<div class="sb-metrics" style="margin:0">' +
          '<div class="sb-metric"><div class="sb-metric-lbl">Score</div><div class="sb-metric-val">' + selected.runs + '/' + selected.wickets + '</div></div>' +
          '<div class="sb-metric"><div class="sb-metric-lbl">Overs</div><div class="sb-metric-val text-emerald">' + Engine.formatOvers(selected.balls) + '</div></div>' +
          '<div class="sb-metric"><div class="sb-metric-lbl">Run Rate</div><div class="sb-metric-val">' + Engine.calcRate(selected.runs, selected.balls) + '</div></div>' +
          '<div class="sb-metric"><div class="sb-metric-lbl">Extras</div><div class="sb-metric-val text-gold">' + (selected.extras ? selected.extras.total : 0) + '</div></div>' +
        '</div>' +
      '</div>' +

      (overs.length ? (
        '<div class="card manhattan-card">' +
          '<div class="section-header" style="margin-bottom:4px">' +
            '<h3 class="section-title">' + Icons.get('activity') + ' Runs Per Over</h3>' +
            '<span class="text-muted" style="font-size:11px">Red bar = wicket fell</span>' +
          '</div>' +
          '<div class="manhattan-chart">' +
            overs.map(o => {
              const h = Math.max(6, Math.round(((o.runs || 0) / maxRuns) * 78));
              return (
                '<div class="m-bar-col">' +
                  '<span class="m-bar-val">' + o.runs + '</span>' +
                  '<div class="m-bar ' + (o.wickets > 0 ? 'has-wicket' : '') + '" style="height:' + h + 'px"></div>' +
                  '<span class="m-bar-lbl">' + o.number + '</span>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="over-timeline">' +
          overs.slice().reverse().map(o =>
            '<div class="over-card ' + (o.isLive && isLiveInn ? 'live-over' : '') + '">' +
              '<div class="over-card-top">' +
                '<div class="over-card-title">' +
                  '<span class="over-num-badge">OV ' + o.number + '</span>' +
                  (o.isLive && isLiveInn ? '<span class="badge badge-emerald">LIVE</span>' : '') +
                  (o.isMaiden ? '<span class="badge badge-cyan">MAIDEN</span>' : '') +
                  (o.bowlerName ? '<span class="over-bowler-name">' + esc(o.bowlerName) + '</span>' : '') +
                '</div>' +
                '<div class="over-card-stats">' +
                  '<span class="over-runs-badge">' + o.runs + 'R' + (o.wickets ? ' • ' + o.wickets + 'W' : '') + '</span>' +
                  '<span class="text-muted">' + esc(o.scoreAfter || '') + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="ball-strip">' +
                o.deliveries.map(d => renderBallPill(d, 'sm')).join('') +
              '</div>' +
              (o.extras ? '<div class="text-muted mt-1" style="font-size:11px">Extras in over: ' + o.extras + '</div>' : '') +
            '</div>'
          ).join('') +
        '</div>'
      ) : (
        '<div class="empty-state"><div class="empty-icon">' + Icons.get('layers') + '</div><h3>No Overs Yet</h3><p>Deliveries will appear here ball by ball.</p></div>'
      ))
    );
  }

  function buildScorecardHtml(matchObj, activeTab, tabAttrName) {
    const inn1 = matchObj.innings[0];
    const inn2 = matchObj.innings[1];
    const selected = (activeTab === 2 && inn2) ? inn2 : inn1;
    const ex = selected.extras || { wd: 0, nb: 0, b: 0, lb: 0, total: 0 };

    return (
      '<div class="inn-tabs">' +
        '<button class="inn-tab ' + (selected.number === 1 ? 'active' : '') + '" ' + tabAttrName + '="1">' +
          esc(inn1.battingTeam.name) + ' <span class="mono">' + inn1.runs + '/' + inn1.wickets + '</span>' +
        '</button>' +
        '<button class="inn-tab ' + (selected.number === 2 ? 'active' : '') + '" ' + tabAttrName + '="2" ' + (!inn2 ? 'disabled' : '') + '>' +
          (inn2 ? (esc(inn2.battingTeam.name) + ' <span class="mono">' + inn2.runs + '/' + inn2.wickets + '</span>') : '2nd Innings') +
        '</button>' +
      '</div>' +

      '<div class="card mb-2">' +
        '<div class="row-between">' +
          '<div class="row">' +
            Icons.renderAvatar(selected.battingTeam, 'md') +
            '<div>' +
              '<div style="font-family:var(--font-display);font-weight:800;font-size:17px">' + esc(selected.battingTeam.name) + '</div>' +
              '<div class="text-muted" style="font-size:12px">CRR ' + Engine.calcRate(selected.runs, selected.balls) + ' • Extras ' + ex.total + ' (Wd ' + ex.wd + ', Nb ' + ex.nb + ', B ' + ex.b + ', Lb ' + ex.lb + ')</div>' +
            '</div>' +
          '</div>' +
          '<div style="text-align:right">' +
            '<div class="mono" style="font-size:24px;font-weight:800">' + selected.runs + '/' + selected.wickets + '</div>' +
            '<div class="mono text-emerald" style="font-size:12px">' + Engine.formatOvers(selected.balls) + ' ov</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      (selected.batters && selected.batters.length ? (
        '<div class="stats-card mb-2 scroll-x">' +
          '<div class="stats-card-head"><span>Batting Scorecard</span></div>' +
          '<table class="stat-table">' +
            '<thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead>' +
            '<tbody>' +
              selected.batters.map(b =>
                '<tr>' +
                  '<td class="name-cell">' + esc(b.name) + '<span class="dismissal-text">' + esc(b.isOut ? b.dismissal : 'not out') + '</span></td>' +
                  '<td><strong>' + b.runs + '</strong></td>' +
                  '<td>' + b.balls + '</td>' +
                  '<td>' + b.fours + '</td>' +
                  '<td>' + b.sixes + '</td>' +
                  '<td>' + Engine.calcStrikeRate(b.runs, b.balls) + '</td>' +
                '</tr>'
              ).join('') +
            '</tbody>' +
          '</table>' +
        '</div>'
      ) : (
        '<div class="card mb-2"><p class="text-muted" style="margin:0;font-size:13px">Player-by-player scorecard is available when Detailed Scoring with player names is enabled.</p></div>'
      )) +

      (selected.bowlers && selected.bowlers.length ? (
        '<div class="stats-card mb-2 scroll-x">' +
          '<div class="stats-card-head"><span>Bowling Figures</span></div>' +
          '<table class="stat-table">' +
            '<thead><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>ECO</th></tr></thead>' +
            '<tbody>' +
              selected.bowlers.map(b =>
                '<tr>' +
                  '<td class="name-cell">' + esc(b.name) + '</td>' +
                  '<td>' + Engine.formatOvers(b.balls) + '</td>' +
                  '<td>' + b.maidens + '</td>' +
                  '<td>' + b.runs + '</td>' +
                  '<td><strong class="text-crimson">' + b.wickets + '</strong></td>' +
                  '<td>' + Engine.calcEconomy(b.runs, b.balls) + '</td>' +
                '</tr>'
              ).join('') +
            '</tbody>' +
          '</table>' +
        '</div>'
      ) : '') +

      (selected.fallOfWickets && selected.fallOfWickets.length ? (
        '<div class="card">' +
          '<div class="field-label" style="margin-bottom:4px">Fall of Wickets</div>' +
          '<div class="fow-chips">' +
            selected.fallOfWickets.map(f =>
              '<span class="fow-chip"><strong>' + f.wicketNum + '-' + f.score + '</strong> (' + esc(f.batterName) + ', ' + f.overText + ')</span>'
            ).join('') +
          '</div>' +
        '</div>'
      ) : '')
    );
  }

  function renderOvers() {
    const container = document.getElementById('screen-overs');
    if (!liveMatch) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon">' + Icons.get('layers') + '</div><h3>No Active Match</h3><p>Start a match or open Match History to view over timelines.</p><button class="btn btn-primary" id="ovGoHomeBtn">Go Home</button></div>';
      const gh = document.getElementById('ovGoHomeBtn');
      if (gh) gh.onclick = () => navigate('home');
      return;
    }
    container.innerHTML = buildOverHistoryHtml(liveMatch, oversTab, 'data-ov-tab');
    container.querySelectorAll('[data-ov-tab]').forEach(b => {
      b.onclick = () => { oversTab = Number(b.getAttribute('data-ov-tab')); renderOvers(); };
    });
  }

  function renderScorecard() {
    const container = document.getElementById('screen-scorecard');
    if (!liveMatch) { navigate('home'); return; }
    container.innerHTML = buildScorecardHtml(liveMatch, scorecardTab, 'data-sc-tab');
    container.querySelectorAll('[data-sc-tab]').forEach(b => {
      b.onclick = () => { scorecardTab = Number(b.getAttribute('data-sc-tab')); renderScorecard(); };
    });
  }

  /* ============================================================================
     9. MATCH HISTORY & DETAIL VIEWER (Match-wise LocalStorage)
     ============================================================================ */
  function renderMatchCardHtml(m, compact) {
    const inn1 = m.innings && m.innings[0];
    const inn2 = m.innings && m.innings[1];
    const res = m.result || { winnerName: 'Completed', marginText: 'Completed' };
    const winId = res.winnerId;

    return (
      '<div class="match-card">' +
        '<div class="mc-top">' +
          '<span class="mc-date">' + formatDateShort(m.date) + '</span>' +
          '<div class="row" style="gap:5px">' +
            '<span class="badge ' + (m.mode === 'detailed' ? 'badge-emerald' : 'badge-cyan') + '">' + (m.mode === 'detailed' ? 'Detailed' : 'Quick') + '</span>' +
            '<span class="badge badge-slate mono">' + m.totalOvers + ' ov</span>' +
          '</div>' +
        '</div>' +
        '<div class="mc-teams">' +
          (inn1 ? (
            '<div class="mc-team-row">' +
              '<div class="mc-team-left">' + Icons.renderAvatar(inn1.battingTeam, 'sm') + '<span class="mc-team-name ' + (winId && inn1.battingTeam.id === winId ? 'winner' : '') + '">' + esc(inn1.battingTeam.name) + '</span></div>' +
              '<div class="mc-score">' + inn1.runs + '/' + inn1.wickets + '<span>(' + Engine.formatOvers(inn1.balls) + ')</span></div>' +
            '</div>'
          ) : '') +
          (inn2 ? (
            '<div class="mc-team-row">' +
              '<div class="mc-team-left">' + Icons.renderAvatar(inn2.battingTeam, 'sm') + '<span class="mc-team-name ' + (winId && inn2.battingTeam.id === winId ? 'winner' : '') + '">' + esc(inn2.battingTeam.name) + '</span></div>' +
              '<div class="mc-score">' + inn2.runs + '/' + inn2.wickets + '<span>(' + Engine.formatOvers(inn2.balls) + ')</span></div>' +
            '</div>'
          ) : '') +
        '</div>' +
        '<div class="mc-result">' + Icons.get('trophy') + ' ' + esc(res.marginText || (res.winnerName + ' won')) + '</div>' +
        (compact ? (
          '<button class="btn btn-secondary btn-sm btn-block" data-open-match="' + esc(m.id) + '" data-open-tab="scorecard">' + Icons.get('eye') + ' View Scorecard</button>'
        ) : (
          '<div class="mc-actions">' +
            '<button class="btn btn-secondary btn-sm" data-open-match="' + esc(m.id) + '" data-open-tab="scorecard">' + Icons.get('clipboard') + ' Scorecard</button>' +
            '<button class="btn btn-secondary btn-sm" data-open-match="' + esc(m.id) + '" data-open-tab="overs">' + Icons.get('layers') + ' Overs</button>' +
            '<button class="icon-btn danger" style="width:36px;height:36px" data-del-match="' + esc(m.id) + '" title="Delete match">' + Icons.get('trash') + '</button>' +
          '</div>'
        )) +
      '</div>'
    );
  }

  function bindMatchCardButtons(container) {
    container.querySelectorAll('[data-open-match]').forEach(btn => {
      btn.onclick = () => {
        detailMatchId = btn.getAttribute('data-open-match');
        detailTab = btn.getAttribute('data-open-tab') || 'scorecard';
        detailInnTab = 1;
        navigate('history-detail');
      };
    });
    container.querySelectorAll('[data-del-match]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-del-match');
        confirmDialog(
          'Delete Match?',
          'Remove this match permanently from LocalStorage?',
          'Delete',
          () => {
            Store.deleteMatchRecord(id);
            updateNavBadges();
            renderHistory();
            FX.showToast('Match deleted');
          },
          true
        );
      };
    });
  }

  function renderHistory() {
    const container = document.getElementById('screen-history');
    const all = Store.listMatches();
    const filtered = all.filter(m => historyFilter === 'all' ? true : m.mode === historyFilter);
    updateTopbar('history');

    container.innerHTML =
      '<div class="history-toolbar">' +
        '<div class="filter-chips">' +
          '<button class="filter-chip ' + (historyFilter === 'all' ? 'active' : '') + '" data-hf="all">All (' + all.length + ')</button>' +
          '<button class="filter-chip ' + (historyFilter === 'detailed' ? 'active' : '') + '" data-hf="detailed">Detailed</button>' +
          '<button class="filter-chip ' + (historyFilter === 'quick' ? 'active' : '') + '" data-hf="quick">Quick</button>' +
        '</div>' +
        '<button class="btn btn-danger btn-sm" id="clearAllHistoryBtn" ' + (!all.length ? 'disabled' : '') + '>' + Icons.get('trash') + ' Clear History</button>' +
      '</div>' +

      (filtered.length ? (
        '<div class="history-grid">' + filtered.map(m => renderMatchCardHtml(m, false)).join('') + '</div>'
      ) : (
        '<div class="empty-state">' +
          '<div class="empty-icon">' + Icons.get('trophy') + '</div>' +
          '<h3>' + (all.length ? 'No Matches in This Filter' : 'No Saved Matches Yet') + '</h3>' +
          '<p>' + (all.length ? 'Try switching to All matches.' : 'Completed matches are automatically saved here independently in your browser.') + '</p>' +
          '<button class="btn btn-primary" id="histStartMatchBtn">' + Icons.get('plus') + ' Start New Match</button>' +
        '</div>'
      ));

    container.querySelectorAll('[data-hf]').forEach(btn => {
      btn.onclick = () => { historyFilter = btn.getAttribute('data-hf'); renderHistory(); };
    });

    const clearBtn = document.getElementById('clearAllHistoryBtn');
    if (clearBtn) {
      clearBtn.onclick = () => {
        confirmDialog(
          'Clear All Match History?',
          'This will permanently delete all ' + all.length + ' saved match records from LocalStorage. This action cannot be undone.',
          'Yes, Clear All',
          () => {
            Store.clearAllHistory();
            updateNavBadges();
            renderHistory();
            FX.showToast('All match history cleared', 'success');
          },
          true
        );
      };
    }

    const startBtn = document.getElementById('histStartMatchBtn');
    if (startBtn) startBtn.onclick = () => navigate('home');

    bindMatchCardButtons(container);
  }

  function renderHistoryDetail() {
    const container = document.getElementById('screen-history-detail');
    const matchObj = detailMatchId ? Store.getMatchRecord(detailMatchId) : null;
    if (!matchObj) { navigate('history'); return; }

    container.innerHTML =
      '<div class="card mb-2">' +
        '<div class="row-between" style="flex-wrap:wrap;gap:8px">' +
          '<div>' +
            '<div style="font-family:var(--font-display);font-weight:800;font-size:18px">' + esc(matchObj.team1.name) + ' vs ' + esc(matchObj.team2.name) + '</div>' +
            '<div class="text-muted" style="font-size:12px">' + formatDateShort(matchObj.date) + ' • ' + matchObj.totalOvers + ' Overs • ' + (matchObj.mode === 'detailed' ? 'Detailed' : 'Quick') + '</div>' +
          '</div>' +
          '<span class="badge badge-emerald">' + esc((matchObj.result && matchObj.result.marginText) || 'Completed') + '</span>' +
        '</div>' +
        (matchObj.toss ? (
          '<div class="text-muted mt-1" style="font-size:12px">Toss: <strong>' + esc(matchObj.toss.winnerName) + '</strong> won the toss and elected to <strong>' + esc(matchObj.toss.decision) + '</strong> first</div>'
        ) : '') +
      '</div>' +

      '<div class="inn-tabs" style="margin-bottom:12px">' +
        '<button class="inn-tab ' + (detailTab === 'scorecard' ? 'active' : '') + '" id="dtTabCard">' + Icons.get('clipboard') + ' Scorecard</button>' +
        '<button class="inn-tab ' + (detailTab === 'overs' ? 'active' : '') + '" id="dtTabOvers">' + Icons.get('layers') + ' Over History</button>' +
      '</div>' +

      (detailTab === 'scorecard'
        ? buildScorecardHtml(matchObj, detailInnTab, 'data-dt-inn')
        : buildOverHistoryHtml(matchObj, detailInnTab, 'data-dt-inn'));

    document.getElementById('dtTabCard').onclick = () => { detailTab = 'scorecard'; renderHistoryDetail(); };
    document.getElementById('dtTabOvers').onclick = () => { detailTab = 'overs'; renderHistoryDetail(); };
    container.querySelectorAll('[data-dt-inn]').forEach(b => {
      b.onclick = () => { detailInnTab = Number(b.getAttribute('data-dt-inn')); renderHistoryDetail(); };
    });
  }

  /* ---------------- BOOT ---------------- */
  document.addEventListener('DOMContentLoaded', init);
})();
