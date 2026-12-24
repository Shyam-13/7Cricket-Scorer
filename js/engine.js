/* ============================================================================
   7 — Pure Cricket Scoring Engine (MCC Rules + Full Undo Snapshots)
   ============================================================================ */
(function (global) {
  'use strict';

  const DISMISSAL_TYPES = [
    { id: 'bowled',     label: 'Bowled',       bowlerCredit: true },
    { id: 'caught',     label: 'Caught',       bowlerCredit: true },
    { id: 'lbw',        label: 'LBW',          bowlerCredit: true },
    { id: 'runout',     label: 'Run Out',      bowlerCredit: false },
    { id: 'stumped',    label: 'Stumped',      bowlerCredit: true },
    { id: 'hitwicket',  label: 'Hit Wicket',   bowlerCredit: true },
    { id: 'retired',    label: 'Retired Out',  bowlerCredit: false }
  ];

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function formatOvers(legalBalls) {
    const b = Math.max(0, Number(legalBalls) || 0);
    return Math.floor(b / 6) + '.' + (b % 6);
  }

  function calcRate(runs, legalBalls) {
    if (!legalBalls || legalBalls <= 0) return '0.00';
    return (runs / (legalBalls / 6)).toFixed(2);
  }

  function calcStrikeRate(runs, balls) {
    if (!balls || balls <= 0) return '0.0';
    return ((runs / balls) * 100).toFixed(1);
  }

  function calcEconomy(runs, legalBalls) {
    if (!legalBalls || legalBalls <= 0) return '0.00';
    return (runs / (legalBalls / 6)).toFixed(2);
  }

  function makeBatterStat(name) {
    return {
      name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      dismissal: 'not out',
      order: 0
    };
  }

  function makeBowlerStat(name) {
    return {
      name,
      balls: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      wides: 0,
      noBalls: 0
    };
  }

  function createInnings(number, battingTeam, bowlingTeam, usePlayers, battingSquad, bowlingSquad, openSquad, customMaxWickets) {
    const maxWickets = (customMaxWickets && customMaxWickets >= 1)
      ? Math.min(20, parseInt(customMaxWickets, 10))
      : (!openSquad && usePlayers && Array.isArray(battingSquad) && battingSquad.length >= 2)
      ? Math.min(10, battingSquad.length - 1)
      : 10;

    return {
      number,
      battingTeam: clone(battingTeam),
      bowlingTeam: clone(bowlingTeam),
      battingSquad: usePlayers ? clone(battingSquad || []) : [],
      bowlingSquad: usePlayers ? clone(bowlingSquad || []) : [],
      runs: 0,
      wickets: 0,
      balls: 0, // legal balls only
      maxWickets,
      extras: { wd: 0, nb: 0, b: 0, lb: 0, total: 0 },
      overs: [], // array of completed + live over objects
      currentOver: {
        number: 1,
        bowlerName: null,
        deliveries: [],
        runs: 0,
        bowlerRuns: 0,
        wickets: 0,
        extras: 0,
        legalBalls: 0,
        scoreAfter: '0/0',
        isMaiden: false
      },
      batters: [],
      bowlers: [],
      strikerName: null,
      nonStrikerName: null,
      bowlerName: null,
      lastBowlerName: null,
      fallOfWickets: [],
      nextBatOrder: 1
    };
  }

  function createMatch(config) {
    const totalOvers = Math.max(1, parseInt(config.totalOvers, 10) || 10);
    const usePlayers = config.mode === 'detailed' && !!config.usePlayers;
    const openSquad = usePlayers && !!config.openSquad;
    const t1 = clone(config.team1);
    const t2 = clone(config.team2);
    const squad1 = usePlayers ? clone(config.squad1 || []) : [];
    const squad2 = usePlayers ? clone(config.squad2 || []) : [];

    // Determine batting first based on toss
    let firstBat = t1;
    let firstBowl = t2;
    let firstBatSquad = squad1;
    let firstBowlSquad = squad2;

    if (config.toss && config.toss.winnerId && config.toss.decision) {
      const winnerIsT1 = config.toss.winnerId === t1.id;
      const batFirstIsT1 = (winnerIsT1 && config.toss.decision === 'bat') || (!winnerIsT1 && config.toss.decision === 'bowl');
      if (!batFirstIsT1) {
        firstBat = t2;
        firstBowl = t1;
        firstBatSquad = squad2;
        firstBowlSquad = squad1;
      }
    }

    return {
      id: 'match_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      createdAt: new Date().toISOString(),
      mode: config.mode || 'quick',
      usePlayers,
      openSquad,
      totalOvers,
      totalBalls: totalOvers * 6,
      team1: t1,
      team2: t2,
      squad1,
      squad2,
      toss: config.toss ? clone(config.toss) : null,
      phase: usePlayers ? 'openers' : 'live', // openers | live | break | finished
      currentInningsNumber: 1,
      target: null,
      innings: [
        createInnings(1, firstBat, firstBowl, usePlayers, firstBatSquad, firstBowlSquad, openSquad),
        null
      ],
      result: null,
      needBowlerChange: false,
      needBatterChange: false,
      pendingDismissalInfo: null,
      undoStack: [],
      savedToHistory: false
    };
  }

  function syncMasterSquads(state, inn) {
    if (!state || !inn) return;
    if (inn.battingTeam.id === state.team1.id) {
      state.squad1 = inn.battingSquad.slice();
      state.squad2 = inn.bowlingSquad.slice();
    } else {
      state.squad2 = inn.battingSquad.slice();
      state.squad1 = inn.bowlingSquad.slice();
    }
  }

  function addPlayerToTeam(state, teamId, rawName) {
    const name = String(rawName || '').trim();
    if (!state || !name) return { ok: false, error: 'Please enter a player name.' };
    const isT1 = teamId === state.team1.id;
    const master = isT1 ? state.squad1 : state.squad2;
    if (master.includes(name)) return { ok: false, error: 'Player already in squad.' };
    master.push(name);

    (state.innings || []).forEach(inn => {
      if (!inn) return;
      if (inn.battingTeam.id === teamId && !inn.battingSquad.includes(name)) {
        inn.battingSquad.push(name);
        if (!state.openSquad && state.usePlayers && inn.battingSquad.length >= 2) {
          inn.maxWickets = Math.min(10, inn.battingSquad.length - 1);
        }
      }
      if (inn.bowlingTeam.id === teamId && !inn.bowlingSquad.includes(name)) {
        inn.bowlingSquad.push(name);
      }
    });
    return { ok: true, name };
  }

  function renamePlayerInTeam(state, teamId, oldName, rawNewName) {
    const newName = String(rawNewName || '').trim();
    if (!state || !oldName || !newName) return { ok: false, error: 'Player name cannot be empty.' };
    if (oldName === newName) return { ok: true };
    const isT1 = teamId === state.team1.id;
    const master = isT1 ? state.squad1 : state.squad2;
    if (master.includes(newName)) return { ok: false, error: 'Another player already has that name.' };
    const idx = master.indexOf(oldName);
    if (idx >= 0) master[idx] = newName;

    (state.innings || []).forEach(inn => {
      if (!inn) return;
      if (inn.battingTeam.id === teamId) {
        const bi = inn.battingSquad.indexOf(oldName);
        if (bi >= 0) inn.battingSquad[bi] = newName;
        if (inn.strikerName === oldName) inn.strikerName = newName;
        if (inn.nonStrikerName === oldName) inn.nonStrikerName = newName;
        (inn.batters || []).forEach(b => { if (b.name === oldName) b.name = newName; });
        (inn.fallOfWickets || []).forEach(f => { if (f.batterName === oldName) f.batterName = newName; });
      }
      if (inn.bowlingTeam.id === teamId) {
        const bwi = inn.bowlingSquad.indexOf(oldName);
        if (bwi >= 0) inn.bowlingSquad[bwi] = newName;
        if (inn.bowlerName === oldName) inn.bowlerName = newName;
        if (inn.lastBowlerName === oldName) inn.lastBowlerName = newName;
        if (inn.currentOver && inn.currentOver.bowlerName === oldName) inn.currentOver.bowlerName = newName;
        (inn.overs || []).forEach(o => { if (o.bowlerName === oldName) o.bowlerName = newName; });
        (inn.bowlers || []).forEach(b => { if (b.name === oldName) b.name = newName; });
        // Update dismissal text mentioning old bowler name
        (inn.batters || []).forEach(b => {
          if (b.dismissal && b.dismissal.endsWith(' ' + oldName)) {
            b.dismissal = b.dismissal.slice(0, -(oldName.length)) + newName;
          }
        });
      }
    });
    return { ok: true };
  }

  function removePlayerFromTeam(state, teamId, name) {
    if (!state || !name) return { ok: false, error: 'Invalid player.' };
    // Prevent removing active or already-used player
    const inUse = (state.innings || []).some(inn => {
      if (!inn) return false;
      if (inn.battingTeam.id === teamId) {
        if (inn.strikerName === name || inn.nonStrikerName === name) return true;
        if ((inn.batters || []).some(b => b.name === name)) return true;
      }
      if (inn.bowlingTeam.id === teamId) {
        if (inn.bowlerName === name) return true;
        if ((inn.bowlers || []).some(b => b.name === name)) return true;
      }
      return false;
    });
    if (inUse) return { ok: false, error: 'Player already played — you can rename them instead.' };

    const master = teamId === state.team1.id ? state.squad1 : state.squad2;
    const idx = master.indexOf(name);
    if (idx >= 0) master.splice(idx, 1);

    (state.innings || []).forEach(inn => {
      if (!inn) return;
      if (inn.battingTeam.id === teamId) {
        inn.battingSquad = inn.battingSquad.filter(p => p !== name);
      }
      if (inn.bowlingTeam.id === teamId) {
        inn.bowlingSquad = inn.bowlingSquad.filter(p => p !== name);
      }
    });
    return { ok: true };
  }

  function getCurrentInnings(state) {
    return state.innings[state.currentInningsNumber - 1];
  }

  function getOrAddBatter(inn, name) {
    if (!name) return null;
    let b = inn.batters.find(p => p.name === name);
    if (!b) {
      b = makeBatterStat(name);
      b.order = inn.nextBatOrder++;
      inn.batters.push(b);
    }
    return b;
  }

  function getOrAddBowler(inn, name) {
    if (!name) return null;
    let b = inn.bowlers.find(p => p.name === name);
    if (!b) {
      b = makeBowlerStat(name);
      inn.bowlers.push(b);
    }
    return b;
  }

  function setOpeners(state, strikerName, nonStrikerName, bowlerName) {
    const inn = getCurrentInnings(state);
    if (!inn) return state;
    if (strikerName && !inn.battingSquad.includes(strikerName)) inn.battingSquad.push(strikerName);
    if (nonStrikerName && !inn.battingSquad.includes(nonStrikerName)) inn.battingSquad.push(nonStrikerName);
    if (bowlerName && !inn.bowlingSquad.includes(bowlerName)) inn.bowlingSquad.push(bowlerName);
    syncMasterSquads(state, inn);

    // Update maxWickets if squad grew (only in strict fixed-squad mode)
    if (!state.openSquad && state.usePlayers && inn.battingSquad.length >= 2) {
      inn.maxWickets = Math.min(10, inn.battingSquad.length - 1);
    }

    inn.strikerName = strikerName;
    inn.nonStrikerName = nonStrikerName;
    inn.bowlerName = bowlerName;
    inn.currentOver.bowlerName = bowlerName;
    getOrAddBatter(inn, strikerName);
    getOrAddBatter(inn, nonStrikerName);
    getOrAddBowler(inn, bowlerName);
    state.phase = 'live';
    state.needBowlerChange = false;
    state.needBatterChange = false;
    return state;
  }

  function setBowler(state, bowlerName) {
    const inn = getCurrentInnings(state);
    if (!inn || !bowlerName) return state;
    if (!inn.bowlingSquad.includes(bowlerName)) inn.bowlingSquad.push(bowlerName);
    syncMasterSquads(state, inn);
    inn.bowlerName = bowlerName;
    inn.currentOver.bowlerName = bowlerName;
    getOrAddBowler(inn, bowlerName);
    state.needBowlerChange = false;
    return state;
  }

  function setIncomingBatter(state, batterName) {
    const inn = getCurrentInnings(state);
    if (!inn || !batterName) return state;
    if (!inn.battingSquad.includes(batterName)) inn.battingSquad.push(batterName);
    syncMasterSquads(state, inn);
    if (!state.openSquad && state.usePlayers && inn.battingSquad.length >= 2) {
      inn.maxWickets = Math.min(10, inn.battingSquad.length - 1);
    }
    const slot = state.pendingDismissalInfo && state.pendingDismissalInfo.slot === 'nonStriker' ? 'nonStriker' : 'striker';
    if (slot === 'nonStriker') {
      inn.nonStrikerName = batterName;
    } else {
      inn.strikerName = batterName;
    }
    getOrAddBatter(inn, batterName);
    state.needBatterChange = false;
    state.pendingDismissalInfo = null;
    return state;
  }

  function swapStrike(state) {
    const inn = getCurrentInnings(state);
    if (!inn || !state.usePlayers) return;
    const tmp = inn.strikerName;
    inn.strikerName = inn.nonStrikerName;
    inn.nonStrikerName = tmp;
  }

  function replaceBatter(state, slot, rawNewName) {
    const inn = getCurrentInnings(state);
    const name = String(rawNewName || '').trim();
    if (!inn || !state.usePlayers || !name) return { ok: false, error: 'Enter a valid player name.' };
    const other = slot === 'nonStriker' ? inn.strikerName : inn.nonStrikerName;
    if (other && other.toLowerCase() === name.toLowerCase()) {
      return { ok: false, error: 'Batter is already at the other end.' };
    }
    if (!inn.battingSquad.includes(name)) inn.battingSquad.push(name);
    syncMasterSquads(state, inn);
    if (slot === 'nonStriker') inn.nonStrikerName = name;
    else inn.strikerName = name;
    getOrAddBatter(inn, name);
    return { ok: true };
  }

  function recordBonusRuns(state, runs, customLabel) {
    const inn = getCurrentInnings(state);
    if (!inn || state.phase !== 'live' || inn.balls >= state.totalBalls || inn.wickets >= inn.maxWickets) return null;
    pushUndo(state);
    const r = Math.max(0, Number(runs) || 0);
    inn.runs += r;
    inn.extras.total += r;
    const lbl = (customLabel || ('+' + r)).slice(0, 6);
    const delivery = {
      label: lbl,
      kind: 'extra',
      runs: r,
      batRuns: 0,
      extraRuns: r,
      isLegal: false,
      isWicket: false
    };
    addDeliveryToOver(inn, delivery, false);
    const events = evaluateAfterDelivery(state, null, null);
    return Object.assign({ delivery }, events);
  }

  function pushUndo(state) {
    const snap = clone(state);
    snap.undoStack = []; // prevent nested exponential growth
    state.undoStack.push(snap);
    if (state.undoStack.length > 180) {
      state.undoStack.shift();
    }
  }

  function undo(state) {
    if (!state.undoStack || state.undoStack.length === 0) return null;
    const remainingStack = state.undoStack.slice(0, -1);
    const prev = state.undoStack[state.undoStack.length - 1];
    prev.undoStack = remainingStack;
    return prev;
  }

  function addDeliveryToOver(inn, delivery, isLegal) {
    const co = inn.currentOver;
    co.deliveries.push(delivery);
    co.runs += delivery.runs;
    co.extras += delivery.extraRuns;
    if (delivery.isWicket) co.wickets++;
    if (isLegal) co.legalBalls++;
    co.scoreAfter = inn.runs + '/' + inn.wickets;

    if (isLegal && co.legalBalls >= 6) {
      co.isMaiden = (co.bowlerRuns === 0 && co.legalBalls === 6);
      inn.overs.push(clone(co));
      const completedSummary = clone(co);
      inn.lastBowlerName = inn.bowlerName;
      inn.currentOver = {
        number: inn.overs.length + 1,
        bowlerName: null,
        deliveries: [],
        runs: 0,
        bowlerRuns: 0,
        wickets: 0,
        extras: 0,
        legalBalls: 0,
        scoreAfter: inn.runs + '/' + inn.wickets,
        isMaiden: false
      };
      return completedSummary;
    }
    return null;
  }

  function evaluateAfterDelivery(state, overCompleted, dismissedSlot) {
    const inn = getCurrentInnings(state);
    const events = {
      overCompleted: overCompleted || null,
      inningsEnded: false,
      matchFinished: false,
      needBowlerChange: false,
      needBatterChange: false
    };

    if (state.currentInningsNumber === 2) {
      // Check chasing win first
      if (inn.runs >= state.target) {
        finishMatch(state);
        events.matchFinished = true;
        return events;
      }
      // Check overs done or all out
      if (inn.balls >= state.totalBalls || inn.wickets >= inn.maxWickets) {
        finishMatch(state);
        events.matchFinished = true;
        return events;
      }
    } else {
      // First innings completion
      if (inn.balls >= state.totalBalls || inn.wickets >= inn.maxWickets) {
        prepareInningsBreak(state);
        events.inningsEnded = true;
        return events;
      }
    }

    // Strike swap at end of over
    if (overCompleted && state.usePlayers) {
      swapStrike(state);
    }

    // Prompt for incoming batter if wicket fell and innings continues
    if (state.usePlayers && dismissedSlot) {
      state.needBatterChange = true;
      state.pendingDismissalInfo = { slot: dismissedSlot };
      events.needBatterChange = true;
    }

    // Prompt for next bowler if over completed and innings continues
    if (state.usePlayers && overCompleted) {
      inn.bowlerName = null;
      state.needBowlerChange = true;
      events.needBowlerChange = true;
    } else if (!state.usePlayers && overCompleted) {
      inn.currentOver.bowlerName = null;
    }

    return events;
  }

  function recordRun(state, batRuns) {
    const inn = getCurrentInnings(state);
    if (!inn || state.phase !== 'live' || inn.balls >= state.totalBalls || inn.wickets >= inn.maxWickets) return null;

    pushUndo(state);
    const r = Math.max(0, Number(batRuns) || 0);
    inn.runs += r;
    inn.balls++;
    inn.currentOver.bowlerRuns += r;

    if (state.usePlayers) {
      const striker = getOrAddBatter(inn, inn.strikerName);
      if (striker) {
        striker.runs += r;
        striker.balls++;
        if (r === 4) striker.fours++;
        if (r === 6) striker.sixes++;
      }
      const bowler = getOrAddBowler(inn, inn.bowlerName);
      if (bowler) {
        bowler.balls++;
        bowler.runs += r;
        if (inn.currentOver.legalBalls === 5 && inn.currentOver.bowlerRuns === 0) {
          bowler.maidens++;
        }
      }
    }

    const delivery = {
      label: r === 0 ? '•' : String(r),
      kind: r === 0 ? 'dot' : r === 4 ? 'four' : r === 6 ? 'six' : 'run',
      runs: r,
      batRuns: r,
      extraRuns: 0,
      isLegal: true,
      isWicket: false
    };

    const overCompleted = addDeliveryToOver(inn, delivery, true);

    // Odd runs swap strike BEFORE end-of-over swap
    if (state.usePlayers && r % 2 === 1) {
      swapStrike(state);
    }

    const events = evaluateAfterDelivery(state, overCompleted, null);
    return Object.assign({ delivery }, events);
  }

  function recordExtra(state, type, additionalRuns, subType, opts) {
    // type: 'wd' | 'nb' | 'b' | 'lb'
    // opts: { includeBasePenalty?: boolean, countAsLegal?: boolean }
    // For wd: additionalRuns = extra runs beyond the 1 wide penalty (0 => Wd = 1 total when includeBasePenalty !== false; 0 total when false)
    // For nb: additionalRuns = runs beyond the 1 no-ball penalty (subType: 'bat' | 'bye' | 'lb')
    // For b / lb: additionalRuns = total bye / leg bye runs (0..6)
    const inn = getCurrentInnings(state);
    if (!inn || state.phase !== 'live' || inn.balls >= state.totalBalls || inn.wickets >= inn.maxWickets) return null;

    pushUndo(state);
    const options = opts || {};
    const add = Math.max(0, Number(additionalRuns) || 0);
    const hasBasePenalty = options.includeBasePenalty !== false;
    let totalRuns = 0;
    let batRuns = 0;
    let extraRuns = 0;
    let bowlerRuns = 0;
    let isLegal = false;
    let label = '';
    let kind = type;
    let swapForRuns = false;

    if (type === 'wd') {
      const base = hasBasePenalty ? 1 : 0;
      totalRuns = base + add;
      extraRuns = totalRuns;
      bowlerRuns = totalRuns;
      isLegal = options.countAsLegal === true;
      inn.extras.wd += totalRuns;
      inn.extras.total += totalRuns;
      if (totalRuns === 0) label = 'Wd0';
      else label = add > 0 ? ('Wd+' + add) : 'Wd';
      swapForRuns = (add % 2 === 1);
      if (isLegal) inn.balls++;
      if (state.usePlayers) {
        const bowler = getOrAddBowler(inn, inn.bowlerName);
        if (bowler) {
          bowler.runs += totalRuns;
          if (totalRuns > 0) bowler.wides += totalRuns;
          if (isLegal) {
            bowler.balls++;
            if (inn.currentOver.legalBalls === 5 && inn.currentOver.bowlerRuns === 0) {
              bowler.maidens++;
            }
          }
        }
      }
    } else if (type === 'nb') {
      const nbSub = subType || 'bat';
      const base = hasBasePenalty ? 1 : 0;
      totalRuns = base + add;
      isLegal = options.countAsLegal === true;
      if (base > 0) {
        inn.extras.nb += base;
        inn.extras.total += base;
      }
      if (nbSub === 'bat') {
        batRuns = add;
        extraRuns = base;
        bowlerRuns = base + add;
      } else {
        extraRuns = totalRuns;
        bowlerRuns = base;
        if (add > 0) {
          if (nbSub === 'bye') { inn.extras.b += add; inn.extras.total += add; }
          if (nbSub === 'lb') { inn.extras.lb += add; inn.extras.total += add; }
        }
      }
      if (totalRuns === 0) label = 'Nb0';
      else label = add > 0 ? 'Nb+' + add + (nbSub === 'bye' ? 'b' : nbSub === 'lb' ? 'lb' : '') : 'Nb';
      swapForRuns = (add % 2 === 1);
      if (isLegal) inn.balls++;
      if (state.usePlayers) {
        const striker = getOrAddBatter(inn, inn.strikerName);
        if (striker) {
          // Only count ball faced when legal or when penalty/bat runs occurred
          if (isLegal || totalRuns > 0) striker.balls++;
          if (batRuns > 0) {
            striker.runs += batRuns;
            if (batRuns === 4) striker.fours++;
            if (batRuns === 6) striker.sixes++;
          }
        }
        const bowler = getOrAddBowler(inn, inn.bowlerName);
        if (bowler) {
          bowler.runs += bowlerRuns;
          if (base > 0) bowler.noBalls += 1;
          if (isLegal) {
            bowler.balls++;
            if (inn.currentOver.legalBalls === 5 && inn.currentOver.bowlerRuns === 0) {
              bowler.maidens++;
            }
          }
        }
      }
    } else if (type === 'b' || type === 'lb') {
      totalRuns = Math.max(0, add);
      extraRuns = totalRuns;
      bowlerRuns = 0;
      isLegal = options.countAsLegal !== false;
      if (totalRuns > 0) {
        if (type === 'b') inn.extras.b += totalRuns;
        else inn.extras.lb += totalRuns;
        inn.extras.total += totalRuns;
      }
      label = (type === 'b' ? 'B' : 'Lb') + totalRuns;
      swapForRuns = (totalRuns % 2 === 1);
      if (isLegal) inn.balls++;
      if (state.usePlayers) {
        if (isLegal) {
          const striker = getOrAddBatter(inn, inn.strikerName);
          if (striker) striker.balls++;
          const bowler = getOrAddBowler(inn, inn.bowlerName);
          if (bowler) {
            bowler.balls++;
            if (inn.currentOver.legalBalls === 5 && inn.currentOver.bowlerRuns === 0) {
              bowler.maidens++;
            }
          }
        }
      }
    } else {
      return null;
    }

    inn.runs += totalRuns;
    inn.currentOver.bowlerRuns += bowlerRuns;

    const delivery = {
      label,
      kind,
      runs: totalRuns,
      batRuns,
      extraRuns,
      isLegal,
      isWicket: false
    };

    const overCompleted = addDeliveryToOver(inn, delivery, isLegal);

    if (state.usePlayers && swapForRuns) {
      swapStrike(state);
    }

    const events = evaluateAfterDelivery(state, overCompleted, null);
    return Object.assign({ delivery }, events);
  }

  function recordWicket(state, opts) {
    // opts: { dismissalType, whoOut: 'striker'|'nonStriker', runsCompleted: 0 }
    const inn = getCurrentInnings(state);
    if (!inn || state.phase !== 'live' || inn.balls >= state.totalBalls || inn.wickets >= inn.maxWickets) return null;

    pushUndo(state);
    const options = opts || {};
    const dType = DISMISSAL_TYPES.find(d => d.id === options.dismissalType) || DISMISSAL_TYPES[0];
    const whoOut = (options.whoOut === 'nonStriker' && state.usePlayers) ? 'nonStriker' : 'striker';
    const runsCompleted = Math.max(0, Number(options.runsCompleted) || 0);
    const isLegal = dType.id !== 'retired';

    inn.runs += runsCompleted;
    if (isLegal) inn.balls++;
    inn.wickets++;
    inn.currentOver.bowlerRuns += runsCompleted;

    let outName = null;
    if (state.usePlayers) {
      outName = whoOut === 'nonStriker' ? inn.nonStrikerName : inn.strikerName;
      const outBatter = getOrAddBatter(inn, outName);
      const striker = getOrAddBatter(inn, inn.strikerName);
      const bowler = getOrAddBowler(inn, inn.bowlerName);

      if (striker && isLegal) {
        striker.balls++;
        if (runsCompleted > 0 && dType.id === 'runout') {
          striker.runs += runsCompleted;
        }
      }
      if (outBatter) {
        outBatter.isOut = true;
        const bName = inn.bowlerName || '';
        if (dType.id === 'bowled') outBatter.dismissal = bName ? 'b ' + bName : 'bowled';
        else if (dType.id === 'caught') outBatter.dismissal = bName ? 'c & b ' + bName : 'caught';
        else if (dType.id === 'lbw') outBatter.dismissal = bName ? 'lbw b ' + bName : 'lbw';
        else if (dType.id === 'stumped') outBatter.dismissal = bName ? 'st b ' + bName : 'stumped';
        else if (dType.id === 'hitwicket') outBatter.dismissal = bName ? 'hit wkt b ' + bName : 'hit wicket';
        else if (dType.id === 'runout') outBatter.dismissal = 'run out';
        else outBatter.dismissal = 'retired out';
      }
      if (bowler && isLegal) {
        bowler.balls++;
        bowler.runs += runsCompleted;
        if (dType.bowlerCredit) bowler.wickets++;
        if (inn.currentOver.legalBalls === 5 && inn.currentOver.bowlerRuns === 0) {
          bowler.maidens++;
        }
      }

      inn.fallOfWickets.push({
        wicketNum: inn.wickets,
        score: inn.runs,
        overText: formatOvers(inn.balls),
        batterName: outName || ('Batter ' + inn.wickets)
      });
    } else {
      inn.fallOfWickets.push({
        wicketNum: inn.wickets,
        score: inn.runs,
        overText: formatOvers(inn.balls),
        batterName: 'Wicket ' + inn.wickets
      });
    }

    const label = runsCompleted > 0 ? 'W+' + runsCompleted : 'W';
    const delivery = {
      label,
      kind: 'wicket',
      runs: runsCompleted,
      batRuns: runsCompleted,
      extraRuns: 0,
      isLegal,
      isWicket: true,
      dismissal: dType.label,
      outName
    };

    const overCompleted = addDeliveryToOver(inn, delivery, isLegal);

    if (state.usePlayers && runsCompleted % 2 === 1) {
      swapStrike(state);
    }

    const events = evaluateAfterDelivery(state, overCompleted, state.usePlayers ? whoOut : null);
    return Object.assign({ delivery }, events);
  }

  function prepareInningsBreak(state) {
    const first = state.innings[0];
    // Finalize current over if it had balls
    state.target = first.runs + 1;
    state.phase = 'break';
    state.needBowlerChange = false;
    state.needBatterChange = false;
  }

  function endInningsManually(state) {
    if (state.currentInningsNumber === 1) {
      pushUndo(state);
      prepareInningsBreak(state);
      return true;
    }
    if (state.currentInningsNumber === 2) {
      pushUndo(state);
      finishMatch(state);
      return true;
    }
    return false;
  }

  function startSecondInnings(state) {
    const first = state.innings[0];
    if (!first) return state;
    state.currentInningsNumber = 2;
    state.target = first.runs + 1;
    state.innings[1] = createInnings(
      2,
      first.bowlingTeam,
      first.battingTeam,
      state.usePlayers,
      first.bowlingSquad,
      first.battingSquad,
      state.openSquad,
      state.customMaxWickets
    );
    state.needBowlerChange = false;
    state.needBatterChange = false;
    state.pendingDismissalInfo = null;
    state.phase = state.usePlayers ? 'openers' : 'live';
    return state;
  }

  function finishMatch(state) {
    const first = state.innings[0];
    const second = state.innings[1];
    state.phase = 'finished';
    state.needBowlerChange = false;
    state.needBatterChange = false;

    if (!second) {
      state.result = {
        winnerId: first.battingTeam.id,
        winnerName: first.battingTeam.name,
        isTie: false,
        marginText: 'Match ended after 1st innings'
      };
      return state;
    }

    if (second.runs >= state.target) {
      const wktsLeft = Math.max(1, second.maxWickets - second.wickets);
      const unit = wktsLeft === 1 ? 'wicket' : 'wickets';
      state.result = {
        winnerId: second.battingTeam.id,
        winnerName: second.battingTeam.name,
        isTie: false,
        marginText: second.battingTeam.name + ' won by ' + wktsLeft + ' ' + unit
      };
    } else if (second.runs === first.runs) {
      state.result = {
        winnerId: null,
        winnerName: 'Match Tied',
        isTie: true,
        marginText: 'Scores level — Match Tied!'
      };
    } else {
      const runMargin = first.runs - second.runs;
      const unit = runMargin === 1 ? 'run' : 'runs';
      state.result = {
        winnerId: first.battingTeam.id,
        winnerName: first.battingTeam.name,
        isTie: false,
        marginText: first.battingTeam.name + ' won by ' + runMargin + ' ' + unit
      };
    }
    return state;
  }

  function updateTotalOvers(state, newOvers) {
    const inn = getCurrentInnings(state);
    const minOvers = inn ? Math.max(1, Math.ceil(inn.balls / 6)) : 1;
    const n = parseInt(newOvers, 10);
    if (!n || n < minOvers) {
      return { ok: false, error: 'Minimum valid overs is ' + minOvers + ' based on balls already bowled.' };
    }
    state.totalOvers = n;
    state.totalBalls = n * 6;
    return { ok: true, minOvers };
  }

  function updateMaxWickets(state, newMaxWickets, applyBoth) {
    const inn = getCurrentInnings(state);
    if (!inn) return { ok: false, error: 'No active innings.' };
    const minW = Math.max(1, inn.wickets);
    const n = parseInt(newMaxWickets, 10);
    if (!n || n < minW || n > 20) {
      return { ok: false, error: 'Max wickets must be between ' + minW + ' and 20.' };
    }
    pushUndo(state);
    inn.maxWickets = n;
    if (applyBoth) {
      state.customMaxWickets = n;
      (state.innings || []).forEach(item => {
        if (item && item.number !== inn.number && item.wickets <= n) {
          item.maxWickets = n;
        }
      });
    }
    let ended = false;
    let finished = false;
    if (inn.wickets >= inn.maxWickets && state.phase === 'live') {
      if (state.currentInningsNumber === 1) {
        prepareInningsBreak(state);
        ended = true;
      } else {
        finishMatch(state);
        finished = true;
      }
    }
    return { ok: true, minWickets: minW, inningsEnded: ended, matchFinished: finished };
  }

  function getMinAllowedMaxWickets(state) {
    const inn = getCurrentInnings(state);
    if (!inn) return 1;
    return Math.max(1, inn.wickets);
  }

  function getMinAllowedOvers(state) {
    const inn = getCurrentInnings(state);
    if (!inn) return 1;
    return Math.max(1, Math.ceil(inn.balls / 6));
  }

  function getChaseStats(state) {
    if (state.currentInningsNumber !== 2 || state.target == null) return null;
    const inn = getCurrentInnings(state);
    const runsReq = Math.max(0, state.target - inn.runs);
    const ballsRem = Math.max(0, state.totalBalls - inn.balls);
    const rrr = ballsRem > 0 ? (runsReq / (ballsRem / 6)).toFixed(2) : (runsReq > 0 ? '—' : '0.00');
    const pct = Math.min(100, Math.max(0, (inn.runs / state.target) * 100));
    return { target: state.target, runsReq, ballsRem, rrr, pct };
  }

  function getAllOversForInnings(inn) {
    if (!inn) return [];
    const list = inn.overs ? inn.overs.slice() : [];
    if (inn.currentOver && inn.currentOver.deliveries && inn.currentOver.deliveries.length > 0) {
      list.push(Object.assign({}, inn.currentOver, { isLive: true }));
    }
    return list;
  }

  function getInningsHighlights(inn) {
    if (!inn) return { topBatter: null, topBowler: null };
    let topBatter = null;
    if (Array.isArray(inn.batters) && inn.batters.length) {
      topBatter = inn.batters.slice().sort((a, b) => (b.runs - a.runs) || (a.balls - b.balls))[0];
      if (topBatter.runs === 0 && topBatter.balls === 0) topBatter = null;
    }
    let topBowler = null;
    if (Array.isArray(inn.bowlers) && inn.bowlers.length) {
      topBowler = inn.bowlers.slice().sort((a, b) => (b.wickets - a.wickets) || (a.runs - b.runs))[0];
      if (topBowler.balls === 0 && topBowler.wickets === 0) topBowler = null;
    }
    return { topBatter, topBowler };
  }

  function getMatchHighlights(matchObj) {
    const allBatters = [];
    const allBowlers = [];
    (matchObj.innings || []).forEach(inn => {
      if (!inn) return;
      (inn.batters || []).forEach(b => allBatters.push(Object.assign({}, b, { team: inn.battingTeam.name })));
      (inn.bowlers || []).forEach(b => allBowlers.push(Object.assign({}, b, { team: inn.bowlingTeam.name })));
    });
    const topBatter = allBatters.sort((a, b) => (b.runs - a.runs) || (a.balls - b.balls))[0] || null;
    const topBowler = allBowlers.sort((a, b) => (b.wickets - a.wickets) || (a.runs - b.runs))[0] || null;
    return {
      topBatter: (topBatter && (topBatter.runs > 0 || topBatter.balls > 0)) ? topBatter : null,
      topBowler: (topBowler && (topBowler.wickets > 0 || topBowler.balls > 0)) ? topBowler : null
    };
  }

  function toSavedRecord(state) {
    const serializeInnings = (inn) => {
      if (!inn) return null;
      return {
        number: inn.number,
        battingTeam: clone(inn.battingTeam),
        bowlingTeam: clone(inn.bowlingTeam),
        runs: inn.runs,
        wickets: inn.wickets,
        balls: inn.balls,
        maxWickets: inn.maxWickets,
        extras: clone(inn.extras),
        overs: clone(getAllOversForInnings(inn)),
        batters: clone(inn.batters || []),
        bowlers: clone(inn.bowlers || []),
        fallOfWickets: clone(inn.fallOfWickets || [])
      };
    };

    return {
      id: state.id,
      date: state.createdAt,
      completedAt: new Date().toISOString(),
      mode: state.mode,
      usePlayers: state.usePlayers,
      totalOvers: state.totalOvers,
      team1: clone(state.team1),
      team2: clone(state.team2),
      toss: state.toss ? clone(state.toss) : null,
      target: state.target,
      result: clone(state.result),
      innings: [serializeInnings(state.innings[0]), serializeInnings(state.innings[1])]
    };
  }

  function renameTeam(state, teamId, rawNewName) {
    const newName = String(rawNewName || '').trim();
    if (!state || !newName) return { ok: false, error: 'Team name cannot be empty.' };
    let oldName = null;
    if (state.team1 && state.team1.id === teamId) {
      oldName = state.team1.name;
      state.team1.name = newName;
    } else if (state.team2 && state.team2.id === teamId) {
      oldName = state.team2.name;
      state.team2.name = newName;
    } else {
      return { ok: false, error: 'Team not found.' };
    }

    (state.innings || []).forEach(inn => {
      if (!inn) return;
      if (inn.battingTeam && inn.battingTeam.id === teamId) inn.battingTeam.name = newName;
      if (inn.bowlingTeam && inn.bowlingTeam.id === teamId) inn.bowlingTeam.name = newName;
    });

    if (state.toss) {
      if (state.toss.winnerId === teamId) state.toss.winnerName = newName;
      if (oldName && state.toss.callerName === oldName) state.toss.callerName = newName;
    }

    if (state.result && !state.result.isTie && state.result.winnerId === teamId) {
      state.result.winnerName = newName;
      if (oldName && state.result.marginText && state.result.marginText.startsWith(oldName)) {
        state.result.marginText = newName + state.result.marginText.slice(oldName.length);
      }
    }
    return { ok: true, oldName, newName };
  }

  global.CricketEngine = {
    DISMISSAL_TYPES,
    formatOvers,
    calcRate,
    calcStrikeRate,
    calcEconomy,
    createMatch,
    getCurrentInnings,
    setOpeners,
    setBowler,
    setIncomingBatter,
    addPlayerToTeam,
    renamePlayerInTeam,
    removePlayerFromTeam,
    renameTeam,
    replaceBatter,
    recordBonusRuns,
    swapStrike,
    undo,
    recordRun,
    recordExtra,
    recordWicket,
    endInningsManually,
    startSecondInnings,
    finishMatch,
    updateTotalOvers,
    updateMaxWickets,
    getMinAllowedMaxWickets,
    getMinAllowedOvers,
    getChaseStats,
    getAllOversForInnings,
    getInningsHighlights,
    getMatchHighlights,
    toSavedRecord
  };
})(window);
