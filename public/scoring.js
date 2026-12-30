(function () {
  window.OverallApp = window.OverallApp || {};

  function parseMetricValue(raw, metricType) {
    if (raw === null || raw === undefined) return null;
    const str = String(raw).trim().replace(',', '.');
    if (!str) return null;

    if (metricType === 'time_lower' || metricType === 'time_higher') {
      const timeMatch = str.match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
      if (timeMatch) {
        const hrs = timeMatch[1] ? Number(timeMatch[1]) : 0;
        const mins = Number(timeMatch[2]);
        const secs = Number(timeMatch[3]);
        if (Number.isFinite(hrs) && Number.isFinite(mins) && Number.isFinite(secs)) {
          return hrs * 3600 + mins * 60 + secs;
        }
      }
      const numMatch = str.match(/-?\d+(?:\.\d+)?/);
      if (numMatch) {
        const val = Number(numMatch[0]);
        return Number.isFinite(val) ? val : null;
      }
      return null;
    }

    if (metricType === 'match') {
      const directNum = str.match(/^-?\d+(?:\.\d+)?$/);
      if (directNum) return Number(directNum[0]);
      return null;
    }

    const numMatch = str.match(/-?\d+(?:\.\d+)?/);
    if (numMatch) {
      const val = Number(numMatch[0]);
      return Number.isFinite(val) ? val : null;
    }
    return null;
  }

  function suggestWinner(p1Raw, p2Raw, metricType) {
    if (metricType === 'winner_only') return null;

    if (metricType === 'match') {
      const s1 = String(p1Raw || '').trim();
      const s2 = String(p2Raw || '').trim();
      const n1 = parseMetricValue(s1, 'score_higher');
      const n2 = parseMetricValue(s2, 'score_higher');
      if (s1 && s2 && /^-?\d+(?:\.\d+)?$/.test(s1) && /^-?\d+(?:\.\d+)?$/.test(s2) && n1 !== null && n2 !== null) {
        if (n1 > n2) return 'p1';
        if (n2 > n1) return 'p2';
        return 'draw';
      }
      return null;
    }

    const v1 = parseMetricValue(p1Raw, metricType);
    const v2 = parseMetricValue(p2Raw, metricType);
    if (v1 === null || v2 === null) return null;
    if (Math.abs(v1 - v2) < 1e-9) return 'draw';

    if (metricType === 'time_lower' || metricType === 'score_lower') {
      return v1 < v2 ? 'p1' : 'p2';
    }
    if (metricType === 'time_higher' || metricType === 'score_higher') {
      return v1 > v2 ? 'p1' : 'p2';
    }
    return null;
  }

  function computeResultPoints(result, challenge, scoringRules) {
    const rules = scoringRules || { win: 3, draw: 1, loss: 0, bonus: 1, allInLimit: 2, allInPenalty: 1 };
    const winPts = Number.isFinite(Number(rules.win)) ? Number(rules.win) : 3;
    const drawPts = Number.isFinite(Number(rules.draw)) ? Number(rules.draw) : 1;
    const lossPts = Number.isFinite(Number(rules.loss)) ? Number(rules.loss) : 0;
    const bonusPts = Number.isFinite(Number(rules.bonus)) ? Number(rules.bonus) : 1;
    const penaltyPts = Number.isFinite(Number(rules.allInPenalty)) ? Number(rules.allInPenalty) : 1;
    const multiplier = challenge && Number(challenge.multiplier) === 2 ? 2 : 1;
    const allInBy = ['none', 'p1', 'p2', 'both'].includes(result.allInBy) ? result.allInBy : 'none';

    let p1Base = 0;
    let p2Base = 0;
    if (result.winner === 'p1') {
      p1Base = winPts * multiplier;
      p2Base = lossPts * multiplier;
    } else if (result.winner === 'p2') {
      p1Base = lossPts * multiplier;
      p2Base = winPts * multiplier;
    } else {
      p1Base = drawPts * multiplier;
      p2Base = drawPts * multiplier;
    }

    let p1AllInDelta = 0;
    let p2AllInDelta = 0;
    if (allInBy === 'p1' || allInBy === 'both') {
      if (result.winner === 'p1') p1AllInDelta = p1Base; // Doubles base points
      else if (result.winner === 'p2') p1AllInDelta = -penaltyPts;
    }
    if (allInBy === 'p2' || allInBy === 'both') {
      if (result.winner === 'p2') p2AllInDelta = p2Base; // Doubles base points
      else if (result.winner === 'p1') p2AllInDelta = -penaltyPts;
    }

    let p1Bonus = 0;
    let p2Bonus = 0;
    if (result.bonusTo === 'p1') p1Bonus = bonusPts;
    else if (result.bonusTo === 'p2') p2Bonus = bonusPts;
    else if (result.bonusTo === 'both') {
      p1Bonus = bonusPts;
      p2Bonus = bonusPts;
    }

    return {
      p1Base,
      p2Base,
      p1AllInDelta,
      p2AllInDelta,
      p1Bonus,
      p2Bonus,
      p1Total: p1Base + p1AllInDelta + p1Bonus,
      p2Total: p2Base + p2AllInDelta + p2Bonus,
      multiplier,
      allInBy
    };
  }

  function sortResultsChronological(results) {
    return [...(results || [])].sort((a, b) => {
      const da = String(a.playedAt || '');
      const db = String(b.playedAt || '');
      if (da !== db) return da.localeCompare(db);
      return (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0);
    });
  }

  function computeChallengeProfile(challenge, results, scoringRules) {
    const chResults = sortResultsChronological(
      (results || []).filter((r) => r.challengeId === (challenge && challenge.id))
    );
    let p1Wins = 0;
    let p2Wins = 0;
    let draws = 0;
    let p1Points = 0;
    let p2Points = 0;
    let p1Best = null;
    let p2Best = null;
    let overallRecord = null;

    const metricType = challenge ? challenge.metricType : 'winner_only';
    const isLowerBetter = metricType === 'time_lower' || metricType === 'score_lower';
    const isHigherBetter = metricType === 'time_higher' || metricType === 'score_higher';
    const supportsRecord = isLowerBetter || isHigherBetter;

    function isBetter(candNum, currNum) {
      return isLowerBetter ? candNum < currNum : candNum > currNum;
    }

    chResults.forEach((res) => {
      const pts = computeResultPoints(res, challenge, scoringRules);
      p1Points += pts.p1Total;
      p2Points += pts.p2Total;
      if (res.winner === 'p1') p1Wins += 1;
      else if (res.winner === 'p2') p2Wins += 1;
      else draws += 1;

      if (supportsRecord) {
        const v1 = parseMetricValue(res.p1Value, metricType);
        if (v1 !== null) {
          if (!p1Best || isBetter(v1, p1Best.num)) {
            p1Best = { value: res.p1Value, num: v1, date: res.playedAt || '', player: 'p1' };
          }
          if (!overallRecord || isBetter(v1, overallRecord.num)) {
            overallRecord = { value: res.p1Value, num: v1, date: res.playedAt || '', player: 'p1' };
          }
        }
        const v2 = parseMetricValue(res.p2Value, metricType);
        if (v2 !== null) {
          if (!p2Best || isBetter(v2, p2Best.num)) {
            p2Best = { value: res.p2Value, num: v2, date: res.playedAt || '', player: 'p2' };
          }
          if (!overallRecord || isBetter(v2, overallRecord.num)) {
            overallRecord = { value: res.p2Value, num: v2, date: res.playedAt || '', player: 'p2' };
          }
        }
      }
    });

    return {
      totalPlayed: chResults.length,
      p1Wins,
      p2Wins,
      draws,
      p1Points,
      p2Points,
      p1Best,
      p2Best,
      overallRecord,
      supportsRecord,
      results: [...chResults].reverse()
    };
  }

  function computeStandings(challenges, results, scoringRules) {
    const categories = (window.OverallApp.Catalog && window.OverallApp.Catalog.CATEGORIES) || [];
    const challengeMap = {};
    (challenges || []).forEach((c) => { challengeMap[c.id] = c; });

    const chronological = sortResultsChronological(results);
    const rules = scoringRules || { win: 3, draw: 1, loss: 0, bonus: 1, allInLimit: 2, allInPenalty: 1 };
    const winPts = Number.isFinite(Number(rules.win)) ? Number(rules.win) : 3;
    const allInLimit = Number.isFinite(Number(rules.allInLimit)) ? Number(rules.allInLimit) : 2;

    let p1Points = 0;
    let p2Points = 0;
    let p1Wins = 0;
    let p2Wins = 0;
    let draws = 0;
    let p1Bonuses = 0;
    let p2Bonuses = 0;
    let p1QueenWins = 0;
    let p2QueenWins = 0;
    let pendingConfirmations = 0;
    let allInUsed = { p1: 0, p2: 0 };

    let activeStreak = { player: null, count: 0 };
    let bestStreak = { p1: 0, p2: 0 };
    let runningP1 = 0;
    let runningP2 = 0;

    // Lineal belt tracking
    const belt = {
      holder: null,
      defenses: 0,
      sinceDate: '',
      sinceChallenge: '',
      maxDefenses: { p1: 0, p2: 0 },
      history: []
    };

    const completedSet = new Set();
    const challengeResultsMap = {};
    const timeline = [];
    const catStatsMap = {};

    categories.forEach((cat) => {
      catStatsMap[cat.id] = {
        id: cat.id,
        name: cat.name,
        shortName: cat.shortName,
        icon: cat.icon,
        color: cat.color,
        totalChallenges: 0,
        playedMatches: 0,
        uniquePlayed: 0,
        p1Points: 0,
        p2Points: 0,
        p1Wins: 0,
        p2Wins: 0,
        draws: 0,
        maxPossiblePlayedPts: 0,
        p1Pct: 0,
        p2Pct: 0,
        leader: 'tie'
      };
    });

    (challenges || []).forEach((c) => {
      if (catStatsMap[c.category]) {
        catStatsMap[c.category].totalChallenges += 1;
      }
    });

    const catUniquePlayed = {};
    categories.forEach((cat) => { catUniquePlayed[cat.id] = new Set(); });

    chronological.forEach((res) => {
      const ch = challengeMap[res.challengeId] || {
        id: res.challengeId,
        name: 'Prueba eliminada',
        category: 'deportes',
        icon: '',
        multiplier: 1,
        unit: ''
      };
      const pts = computeResultPoints(res, ch, rules);

      p1Points += pts.p1Total;
      p2Points += pts.p2Total;
      runningP1 += pts.p1Total;
      runningP2 += pts.p2Total;

      if (pts.allInBy === 'p1' || pts.allInBy === 'both') allInUsed.p1 += 1;
      if (pts.allInBy === 'p2' || pts.allInBy === 'both') allInUsed.p2 += 1;

      if (res.winner === 'p1') {
        p1Wins += 1;
        if (pts.multiplier === 2) p1QueenWins += 1;
        if (activeStreak.player === 'p1') activeStreak.count += 1;
        else activeStreak = { player: 'p1', count: 1 };
        if (activeStreak.count > bestStreak.p1) bestStreak.p1 = activeStreak.count;
      } else if (res.winner === 'p2') {
        p2Wins += 1;
        if (pts.multiplier === 2) p2QueenWins += 1;
        if (activeStreak.player === 'p2') activeStreak.count += 1;
        else activeStreak = { player: 'p2', count: 1 };
        if (activeStreak.count > bestStreak.p2) bestStreak.p2 = activeStreak.count;
      } else {
        draws += 1;
        activeStreak = { player: null, count: 0 };
      }

      // Lineal belt rules: claim or change hands on Prueba Reina x2 OR 3-win streak
      const isTitleTrigger = pts.multiplier === 2 || (activeStreak.count >= 3 && activeStreak.player === res.winner);
      if (res.winner === 'p1' || res.winner === 'p2') {
        if (!belt.holder) {
          if (isTitleTrigger) {
            belt.holder = res.winner;
            belt.defenses = 0;
            belt.sinceDate = res.playedAt || '';
            belt.sinceChallenge = ch.name;
            belt.history.push({
              date: res.playedAt || '',
              challengeName: ch.name,
              newHolder: res.winner,
              prevHolder: null,
              reason: pts.multiplier === 2 ? 'Prueba Reina x2' : `Racha de ${activeStreak.count} victorias`
            });
          }
        } else if (res.winner === belt.holder) {
          belt.defenses += 1;
          if (belt.defenses > belt.maxDefenses[belt.holder]) {
            belt.maxDefenses[belt.holder] = belt.defenses;
          }
        } else if (isTitleTrigger) {
          const prev = belt.holder;
          belt.holder = res.winner;
          belt.defenses = 0;
          belt.sinceDate = res.playedAt || '';
          belt.sinceChallenge = ch.name;
          belt.history.push({
            date: res.playedAt || '',
            challengeName: ch.name,
            newHolder: res.winner,
            prevHolder: prev,
            reason: pts.multiplier === 2 ? 'Prueba Reina x2' : `Racha de ${activeStreak.count} victorias`
          });
        }
      }

      if (res.bonusTo === 'p1' || res.bonusTo === 'both') p1Bonuses += 1;
      if (res.bonusTo === 'p2' || res.bonusTo === 'both') p2Bonuses += 1;
      if (!res.confirmedByRival) pendingConfirmations += 1;

      completedSet.add(res.challengeId);
      if (!challengeResultsMap[res.challengeId]) challengeResultsMap[res.challengeId] = [];
      challengeResultsMap[res.challengeId].push(res);

      const catStat = catStatsMap[ch.category];
      if (catStat) {
        catStat.playedMatches += 1;
        catStat.p1Points += pts.p1Total;
        catStat.p2Points += pts.p2Total;
        catStat.maxPossiblePlayedPts += (winPts * pts.multiplier) + (Number(rules.bonus) || 0);
        if (res.winner === 'p1') catStat.p1Wins += 1;
        else if (res.winner === 'p2') catStat.p2Wins += 1;
        else catStat.draws += 1;
        catUniquePlayed[ch.category].add(res.challengeId);
      }

      timeline.push({
        id: res.id,
        date: res.playedAt || '',
        label: formatShortDate(res.playedAt),
        challengeName: ch.name,
        challengeIcon: ch.icon || '',
        p1: runningP1,
        p2: runningP2,
        winner: res.winner,
        p1Gain: pts.p1Total,
        p2Gain: pts.p2Total
      });
    });

    const categoryBreakdown = categories.map((cat) => {
      const s = catStatsMap[cat.id];
      s.uniquePlayed = catUniquePlayed[cat.id].size;
      const p1Clamped = Math.max(0, s.p1Points);
      const p2Clamped = Math.max(0, s.p2Points);
      const denom = p1Clamped + p2Clamped;
      if (denom > 0) {
        s.p1Pct = Math.round((p1Clamped / Math.max(p1Clamped, p2Clamped, 1)) * 100);
        s.p2Pct = Math.round((p2Clamped / Math.max(p1Clamped, p2Clamped, 1)) * 100);
        s.p1Share = Math.round((p1Clamped / denom) * 100);
        s.p2Share = Math.round((p2Clamped / denom) * 100);
      } else {
        s.p1Pct = 0;
        s.p2Pct = 0;
        s.p1Share = 0;
        s.p2Share = 0;
      }
      if (s.p1Points > s.p2Points) s.leader = 'p1';
      else if (s.p2Points > s.p1Points) s.leader = 'p2';
      else s.leader = 'tie';
      return s;
    });

    // Overall leader & tie-breaker
    let leader = 'tie';
    let tieBreaker = '';
    if (p1Points !== p2Points) {
      leader = p1Points > p2Points ? 'p1' : 'p2';
    } else if (p1Wins !== p2Wins) {
      leader = p1Wins > p2Wins ? 'p1' : 'p2';
      tieBreaker = 'Desempate: más victorias';
    } else if (p1QueenWins !== p2QueenWins) {
      leader = p1QueenWins > p2QueenWins ? 'p1' : 'p2';
      tieBreaker = 'Desempate: pruebas Reina (x2)';
    } else if (p1Bonuses !== p2Bonuses) {
      leader = p1Bonuses > p2Bonuses ? 'p1' : 'p2';
      tieBreaker = 'Desempate: bonificaciones';
    } else if (chronological.length > 0) {
      tieBreaker = 'Empate absoluto';
    }

    // Draft Turn: player trailing gets next discipline pick
    let draftTurn = { player: 'tie', reason: 'Inicio de temporada · Sorteo' };
    if (chronological.length > 0) {
      if (p1Points < p2Points) {
        draftTurn = { player: 'p1', reason: 'Elige por ir detrás en la general' };
      } else if (p2Points < p1Points) {
        draftTurn = { player: 'p2', reason: 'Elige por ir detrás en la general' };
      } else {
        draftTurn = { player: 'tie', reason: 'Empate en puntos · Sorteo o acuerdo' };
      }
    }

    const p1CategoriesLed = categoryBreakdown.filter((c) => c.leader === 'p1' && c.playedMatches > 0).length;
    const p2CategoriesLed = categoryBreakdown.filter((c) => c.leader === 'p2' && c.playedMatches > 0).length;

    const badges = [];
    if (chronological.length > 0) {
      if (belt.holder) {
        badges.push({
          player: belt.holder,
          icon: 'belt',
          title: 'Campeón Lineal',
          desc: belt.defenses > 0 ? `${belt.defenses} defensa${belt.defenses > 1 ? 's' : ''} del cinturón` : 'Cinturón en poder'
        });
      }
      if (p1QueenWins > p2QueenWins) {
        badges.push({ player: 'p1', icon: 'queen', title: 'Especialista Reina', desc: `${p1QueenWins} victorias x2` });
      } else if (p2QueenWins > p1QueenWins) {
        badges.push({ player: 'p2', icon: 'queen', title: 'Especialista Reina', desc: `${p2QueenWins} victorias x2` });
      }
      if (bestStreak.p1 >= 3) {
        badges.push({ player: 'p1', icon: 'streak', title: 'Racha Imparable', desc: `Mejor racha: ${bestStreak.p1} seguidas` });
      }
      if (bestStreak.p2 >= 3) {
        badges.push({ player: 'p2', icon: 'streak', title: 'Racha Imparable', desc: `Mejor racha: ${bestStreak.p2} seguidas` });
      }
      if (p1Bonuses >= 2 && p1Bonuses >= p2Bonuses) {
        badges.push({ player: 'p1', icon: 'bonus', title: 'Cazador de Bonus', desc: `${p1Bonuses} hazañas logradas` });
      } else if (p2Bonuses >= 2 && p2Bonuses > p1Bonuses) {
        badges.push({ player: 'p2', icon: 'bonus', title: 'Cazador de Bonus', desc: `${p2Bonuses} hazañas logradas` });
      }
      if (p1CategoriesLed >= 4) {
        badges.push({ player: 'p1', icon: 'allround', title: 'Todoterreno', desc: `Lidera ${p1CategoriesLed}/5 categorías` });
      }
      if (p2CategoriesLed >= 4) {
        badges.push({ player: 'p2', icon: 'allround', title: 'Todoterreno', desc: `Lidera ${p2CategoriesLed}/5 categorías` });
      }
      categoryBreakdown.forEach((c) => {
        if (c.playedMatches >= 1 && c.leader !== 'tie') {
          badges.push({
            player: c.leader,
            icon: c.id,
            title: `Líder ${c.shortName}`,
            desc: `${c.leader === 'p1' ? c.p1Points : c.p2Points} pts en la categoría`
          });
        }
      });
    }

    const totalChallenges = (challenges || []).length;
    const completedUniqueChallenges = (challenges || []).filter((c) => completedSet.has(c.id)).length;
    const completionPct = totalChallenges > 0 ? Math.round((completedUniqueChallenges / totalChallenges) * 100) : 0;

    return {
      p1Points,
      p2Points,
      diff: Math.abs(p1Points - p2Points),
      p1Wins,
      p2Wins,
      draws,
      p1Bonuses,
      p2Bonuses,
      p1QueenWins,
      p2QueenWins,
      allInLimit,
      allInUsed,
      allInRemaining: {
        p1: Math.max(0, allInLimit - allInUsed.p1),
        p2: Math.max(0, allInLimit - allInUsed.p2)
      },
      belt,
      draftTurn,
      leader,
      tieBreaker,
      activeStreak,
      bestStreak,
      totalMatches: chronological.length,
      totalChallenges,
      completedUniqueChallenges,
      completionPct,
      pendingConfirmations,
      categoryBreakdown,
      timeline,
      badges,
      challengeResultsMap,
      chronological,
      recentResults: [...chronological].reverse()
    };
  }

  function formatShortDate(isoDate) {
    if (!isoDate) return '';
    const parts = String(isoDate).split('-');
    if (parts.length !== 3) return String(isoDate);
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const mIdx = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    return `${day} ${months[mIdx] || parts[1]}`;
  }

  window.OverallApp.Scoring = {
    parseMetricValue,
    suggestWinner,
    computeResultPoints,
    computeChallengeProfile,
    sortResultsChronological,
    computeStandings,
    formatShortDate
  };
})();
