/* ============================================================================
   7 — Match-Wise LocalStorage Persistence & Legacy Migration
   ============================================================================ */
(function (global) {
  'use strict';

  const KEYS = {
    INDEX: 'cricket_match_index',
    MATCH_PREFIX: 'cricket_match_',
    LIVE: 'cricket_live_match',
    TEAMS: 'cricket_custom_teams',
    TEAMS_AB_MIGRATED: 'cricket_teams_ab_v1',
    COMPACT_PAD_MIGRATED: 'cricket_compact_pad_v1',
    SETTINGS: 'cricket_settings',
    LEGACY: 'matches',
    MIGRATED: 'cricket_legacy_migrated_v1'
  };

  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function safeRemove(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {}
  }

  /* ---- Settings ---- */
  const DEFAULT_BUTTON_VISIBILITY = {
    run_0: true, run_1: true, run_2: true, run_3: true,
    run_4: true, run_5: false, run_6: true,
    wicket: true,
    wide: true, noball: true, bye: false, legbye: false,
    undo: true, end_innings: true
  };

  function getDefaultSettings() {
    return {
      soundEnabled: true,
      theme: 'gold-yellow',    // gold-yellow (default) | dark-green | light | dark-black | blue-sports | purple
      accent: 'default',       // default | yellow | emerald | cyan | blue | gold | purple | crimson | lime | rose
      buttonColor: 'default',  // default | yellow | emerald | blue | gold | purple | crimson
      bgStyle: 'gradient',     // gradient | solid | stadium
      visibleButtons: Object.assign({}, DEFAULT_BUTTON_VISIBILITY),
      customButtons: []
    };
  }

  function loadSettings() {
    const saved = safeRead(KEYS.SETTINGS, {}) || {};
    const defaults = getDefaultSettings();
    let vis = Object.assign({}, DEFAULT_BUTTON_VISIBILITY, saved.visibleButtons || {});
    if (!safeRead(KEYS.COMPACT_PAD_MIGRATED, false)) {
      vis.run_5 = false;
      vis.bye = false;
      vis.legbye = false;
      safeWrite(KEYS.COMPACT_PAD_MIGRATED, true);
      const next = Object.assign({}, defaults, saved, {
        visibleButtons: vis,
        customButtons: Array.isArray(saved.customButtons) ? saved.customButtons : []
      });
      safeWrite(KEYS.SETTINGS, next);
      return next;
    }
    return Object.assign({}, defaults, saved, {
      visibleButtons: vis,
      customButtons: Array.isArray(saved.customButtons) ? saved.customButtons : []
    });
  }

  function saveSettings(settings) {
    return safeWrite(KEYS.SETTINGS, settings);
  }

  /* ---- Teams (ONLY Team A & Team B defaults, editable names) ---- */
  function loadTeams() {
    const defaults = global.CricketIcons.DEFAULT_TEAMS.map(t => Object.assign({}, t));
    if (!safeRead(KEYS.TEAMS_AB_MIGRATED, false)) {
      safeWrite(KEYS.TEAMS, defaults);
      safeWrite(KEYS.TEAMS_AB_MIGRATED, true);
      return defaults;
    }
    const saved = safeRead(KEYS.TEAMS, null);
    if (Array.isArray(saved) && saved.length === 2) return saved;
    safeWrite(KEYS.TEAMS, defaults);
    return defaults;
  }

  function saveTeams(teams) {
    return safeWrite(KEYS.TEAMS, teams);
  }

  /* ---- Live Match Auto-Save ---- */
  function loadLiveMatch() {
    return safeRead(KEYS.LIVE, null);
  }

  function saveLiveMatch(matchState) {
    if (!matchState) {
      safeRemove(KEYS.LIVE);
      return true;
    }
    return safeWrite(KEYS.LIVE, matchState);
  }

  function clearLiveMatch() {
    safeRemove(KEYS.LIVE);
  }

  /* ---- Match-Wise History ---- */
  function getMatchIndex() {
    const idx = safeRead(KEYS.INDEX, []);
    return Array.isArray(idx) ? idx : [];
  }

  function saveMatchRecord(record) {
    if (!record || !record.id) return false;
    const saved = safeWrite(KEYS.MATCH_PREFIX + record.id, record);
    if (!saved) return false;
    const idx = getMatchIndex().filter(id => id !== record.id);
    idx.unshift(record.id);
    return safeWrite(KEYS.INDEX, idx);
  }

  function getMatchRecord(id) {
    return safeRead(KEYS.MATCH_PREFIX + id, null);
  }

  function listMatches() {
    const idx = getMatchIndex();
    const out = [];
    for (const id of idx) {
      const m = getMatchRecord(id);
      if (m) out.push(m);
    }
    return out;
  }

  function deleteMatchRecord(id) {
    safeRemove(KEYS.MATCH_PREFIX + id);
    const idx = getMatchIndex().filter(item => item !== id);
    safeWrite(KEYS.INDEX, idx);
  }

  function clearAllHistory() {
    const idx = getMatchIndex();
    for (const id of idx) {
      safeRemove(KEYS.MATCH_PREFIX + id);
    }
    // Also clean any orphaned match keys just in case
    try {
      const toDelete = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(KEYS.MATCH_PREFIX)) toDelete.push(k);
      }
      toDelete.forEach(k => localStorage.removeItem(k));
    } catch (e) {}
    safeRemove(KEYS.INDEX);
    safeRemove(KEYS.LEGACY);
  }

  /* ---- Migrate Old score.html "matches" Array Once ---- */
  function convertLegacyOverHistory(rawOvers) {
    if (!Array.isArray(rawOvers)) return { overs: [], runs: 0, wickets: 0, balls: 0, extras: { wd: 0, nb: 0, b: 0, lb: 0, total: 0 } };
    let runs = 0;
    let wickets = 0;
    let balls = 0;
    const extras = { wd: 0, nb: 0, b: 0, lb: 0, total: 0 };
    const overs = rawOvers.filter(o => Array.isArray(o) && o.length > 0).map((o, oi) => {
      let overRuns = 0;
      let overWickets = 0;
      let overExtras = 0;
      const deliveries = o.map(raw => {
        if (raw === '.') {
          balls++;
          return { label: '•', kind: 'dot', runs: 0, batRuns: 0, extraRuns: 0, isLegal: true, isWicket: false };
        }
        if (raw === 'W') {
          wickets++;
          balls++;
          overWickets++;
          return { label: 'W', kind: 'wicket', runs: 0, batRuns: 0, extraRuns: 0, isLegal: true, isWicket: true };
        }
        if (typeof raw === 'number') {
          runs += raw;
          overRuns += raw;
          balls++;
          return { label: String(raw), kind: raw === 4 ? 'four' : raw === 6 ? 'six' : 'run', runs: raw, batRuns: raw, extraRuns: 0, isLegal: true, isWicket: false };
        }
        if (typeof raw === 'string' && raw.includes('+')) {
          const parts = raw.split('+');
          const type = parts[0];
          const val = parseInt(parts[1], 10) || 1;
          runs += val;
          overRuns += val;
          overExtras += val;
          extras.total += val;
          if (type === 'Wd') extras.wd += val;
          if (type === 'Nb') extras.nb += val;
          return { label: raw, kind: type === 'Wd' ? 'wd' : 'nb', runs: val, batRuns: 0, extraRuns: val, isLegal: false, isWicket: false };
        }
        return { label: String(raw), kind: 'run', runs: 0, batRuns: 0, extraRuns: 0, isLegal: false, isWicket: false };
      });
      return { number: oi + 1, bowlerName: null, deliveries, runs: overRuns, wickets: overWickets, extras: overExtras, scoreAfter: runs + '/' + wickets, isMaiden: false, legalBalls: deliveries.filter(d => d.isLegal).length };
    });
    return { overs, runs, wickets, balls, extras };
  }

  function migrateLegacyMatches() {
    if (safeRead(KEYS.MIGRATED, false)) return;
    const legacy = safeRead(KEYS.LEGACY, null);
    if (Array.isArray(legacy) && legacy.length > 0) {
      legacy.forEach((m, idx) => {
        const names = String(m.teams || 'Team 1 vs Team 2').split(' vs ');
        const t1Name = (names[0] || 'Team 1').trim();
        const t2Name = (names[1] || 'Team 2').trim();
        const f = convertLegacyOverHistory(m.first);
        const s = convertLegacyOverHistory(m.second);
        const id = 'legacy_' + (Date.now() - (legacy.length - idx) * 1000) + '_' + idx;
        saveMatchRecord({
          id,
          date: new Date().toISOString(),
          mode: 'quick',
          usePlayers: false,
          totalOvers: Math.max(1, Math.ceil(Math.max(f.balls, s.balls) / 6)),
          team1: { id: 'leg_1_' + idx, name: t1Name, theme: 'emerald', icon: 'shield' },
          team2: { id: 'leg_2_' + idx, name: t2Name, theme: 'cyan', icon: 'star' },
          toss: null,
          result: {
            winnerName: m.winner || 'Unknown',
            isTie: false,
            marginText: (m.winner || 'Unknown') + ' won the match'
          },
          innings: [
            {
              number: 1,
              battingTeam: { name: t1Name, theme: 'emerald', icon: 'shield' },
              bowlingTeam: { name: t2Name, theme: 'cyan', icon: 'star' },
              runs: f.runs, wickets: f.wickets, balls: f.balls,
              extras: f.extras, overs: f.overs, batters: [], bowlers: [], fallOfWickets: []
            },
            {
              number: 2,
              battingTeam: { name: t2Name, theme: 'cyan', icon: 'star' },
              bowlingTeam: { name: t1Name, theme: 'emerald', icon: 'shield' },
              runs: s.runs, wickets: s.wickets, balls: s.balls,
              extras: s.extras, overs: s.overs, batters: [], bowlers: [], fallOfWickets: []
            }
          ],
          legacy: true
        });
      });
    }
    safeWrite(KEYS.MIGRATED, true);
  }

  global.CricketStorage = {
    DEFAULT_BUTTON_VISIBILITY,
    getDefaultSettings,
    loadSettings,
    saveSettings,
    loadTeams,
    saveTeams,
    loadLiveMatch,
    saveLiveMatch,
    clearLiveMatch,
    saveMatchRecord,
    getMatchRecord,
    listMatches,
    deleteMatchRecord,
    clearAllHistory,
    migrateLegacyMatches
  };
})(window);
