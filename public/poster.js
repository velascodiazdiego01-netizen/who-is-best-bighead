(function () {
  window.OverallApp = window.OverallApp || {};

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function resolveTaintFreeAvatar(player, slot) {
    const photo = (player && player.photo) || '';
    if (photo.startsWith('data:')) return photo;
    const defaults = window.OverallApp.DefaultAvatarData || {};
    if (defaults[slot]) return defaults[slot];
    return '';
  }

  function drawCoverImage(ctx, img, x, y, w, h) {
    const ir = img.width / img.height;
    const br = w / h;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (ir > br) {
      sw = img.height * br;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / br;
      sy = (img.height - sh) * 0.16;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function truncateText(ctx, text, maxW) {
    const str = String(text || '');
    if (ctx.measureText(str).width <= maxW) return str;
    let out = str;
    while (out.length > 0 && ctx.measureText(`${out}…`).width > maxW) {
      out = out.slice(0, -1);
    }
    return `${out}…`;
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxW) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = word;
        if (lines.length === maxLines - 1) break;
      }
    }
    if (current && lines.length < maxLines) lines.push(truncateText(ctx, current, maxW));
    return lines;
  }

  function formatDateTimeEs(raw) {
    if (!raw) return 'Fecha por confirmar';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw);
    try {
      return d.toLocaleString('es-ES', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      }).toUpperCase();
    } catch (_) {
      return String(raw);
    }
  }

  async function renderPosterCanvas(canvas, appState, standings, mode) {
    if (!canvas) return;
    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const { tournament, challenges } = appState;
    const p1 = tournament.players.p1;
    const p2 = tournament.players.p2;
    const c1 = p1.color || '#C8323F';
    const c2 = p2.color || '#3B9AD9';
    const gold = '#C9A24B';
    const bg = '#0A0B0E';
    const cardBg = '#13161D';
    const border = '#2A3142';

    const effectiveMode = mode || 'overview';
    const chMap = {};
    (challenges || []).forEach((c) => { chMap[c.id] = c; });

    // Background
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle corner side washes
    const gL = ctx.createRadialGradient(0, 380, 40, 0, 380, 560);
    gL.addColorStop(0, `${c1}2B`);
    gL.addColorStop(1, 'rgba(10,11,14,0)');
    ctx.fillStyle = gL;
    ctx.fillRect(0, 0, W, H);

    const gR = ctx.createRadialGradient(W, 380, 40, W, 380, 560);
    gR.addColorStop(0, `${c2}2B`);
    gR.addColorStop(1, 'rgba(10,11,14,0)');
    ctx.fillStyle = gR;
    ctx.fillRect(0, 0, W, H);

    // Top split bar
    ctx.fillStyle = c1;
    ctx.fillRect(0, 0, W * 0.48, 8);
    ctx.fillStyle = border;
    ctx.fillRect(W * 0.48, 0, W * 0.04, 8);
    ctx.fillStyle = c2;
    ctx.fillRect(W * 0.52, 0, W * 0.48, 8);

    // Subtle outer hairline border
    ctx.strokeStyle = '#1E2430';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 32, W - 56, H - 64);

    // Header text
    const modeLabel = effectiveMode === 'latest'
      ? 'RESULTADO OFICIAL'
      : effectiveMode === 'scheduled'
        ? 'PRÓXIMO ENFRENTAMIENTO'
        : 'CLASIFICACIÓN OFICIAL';

    ctx.textAlign = 'center';
    ctx.fillStyle = gold;
    ctx.font = '700 22px Inter, Arial, sans-serif';
    ctx.fillText(modeLabel, W / 2, 92);

    ctx.fillStyle = '#F2F4F8';
    ctx.font = '900 66px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
    ctx.fillText(truncateText(ctx, String(tournament.name || 'WHO IS BEST BIGHEAD').toUpperCase(), W - 120), W / 2, 162);

    ctx.fillStyle = '#8A94A6';
    ctx.font = '600 22px Inter, Arial, sans-serif';
    ctx.fillText(String(tournament.season || 'TEMPORADA 1').toUpperCase(), W / 2, 200);

    // Divider
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(80, 232);
    ctx.lineTo(W - 80, 232);
    ctx.stroke();

    const defaults = window.OverallApp.DefaultAvatarData || {};
    const useHeroFullBody = Boolean(
      defaults.hero &&
      !(p1.photo && p1.photo.startsWith('data:')) &&
      !(p2.photo && p2.photo.startsWith('data:'))
    );
    const beltHolder = (standings.belt && standings.belt.holder) || null;

    if (useHeroFullBody) {
      const heroImg = await loadImageSafe(defaults.hero);
      const refImg = await loadImageSafe(defaults.referee || '');
      const refObj = tournament.referee || { name: 'Árbitro', nickname: 'JUEZ DEL OCTÁGONO', color: gold };
      const stageW = 700;
      const stageH = 440;
      const stageX = (W - stageW) / 2;
      const stageY = 236;

      if (heroImg) {
        ctx.save();
        roundRectPath(ctx, stageX, stageY, stageW, stageH, 16);
        ctx.clip();
        ctx.fillStyle = '#0F1116';
        ctx.fillRect(stageX, stageY, stageW, stageH);
        drawCoverImage(ctx, heroImg, stageX, stageY, stageW, stageH);
        const fade = ctx.createLinearGradient(0, stageY + stageH * 0.72, 0, stageY + stageH);
        fade.addColorStop(0, 'rgba(10,11,14,0)');
        fade.addColorStop(1, 'rgba(10,11,14,0.88)');
        ctx.fillStyle = fade;
        ctx.fillRect(stageX, stageY + stageH * 0.72, stageW, stageH * 0.28);
        ctx.restore();

        roundRectPath(ctx, stageX, stageY, stageW, stageH, 16);
        ctx.strokeStyle = '#333C50';
        ctx.lineWidth = 3;
        ctx.stroke();

        const diffTxt = standings.diff === 0 ? 'VS · EMPATE' : `VS · +${standings.diff} PTS`;
        ctx.font = '800 18px "JetBrains Mono", monospace';
        const bw = ctx.measureText(diffTxt).width + 36;
        roundRectPath(ctx, W / 2 - bw / 2, stageY + stageH - 46, bw, 32, 6);
        ctx.fillStyle = 'rgba(10,11,14,0.92)';
        ctx.fill();
        ctx.strokeStyle = gold;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = gold;
        ctx.textAlign = 'center';
        ctx.fillText(diffTxt, W / 2, stageY + stageH - 24);
      }

      // Clean 3-column scoreboard below banner (Diego | Referee | Álvaro)
      const rowY = 708;
      function drawCompactCol(cx, player, color, score, isLeader, isBelt) {
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.font = '700 15px Inter, Arial, sans-serif';
        ctx.fillText(truncateText(ctx, String(player.nickname || '').toUpperCase(), 260), cx, rowY);

        ctx.fillStyle = '#F2F4F8';
        ctx.font = '900 44px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
        ctx.fillText(truncateText(ctx, String(player.name || '').toUpperCase(), 270), cx, rowY + 46);

        ctx.fillStyle = '#F2F4F8';
        ctx.font = '800 66px "JetBrains Mono", monospace';
        ctx.fillText(String(score), cx, rowY + 114);

        ctx.fillStyle = color;
        ctx.fillRect(cx - 48, rowY + 124, 96, 5);

        if (isBelt || isLeader) {
          ctx.fillStyle = gold;
          ctx.font = '800 14px Inter, Arial, sans-serif';
          ctx.fillText(isBelt ? 'CINTURÓN' : 'LÍDER', cx, rowY + 148);
        }
      }

      drawCompactCol(230, p1, c1, standings.p1Points, standings.totalMatches > 0 && standings.leader === 'p1', beltHolder === 'p1');
      drawCompactCol(W - 230, p2, c2, standings.p2Points, standings.totalMatches > 0 && standings.leader === 'p2', beltHolder === 'p2');

      // Referee center mini badge
      const rx = W / 2 - 34;
      const ry = rowY + 10;
      ctx.save();
      roundRectPath(ctx, rx, ry, 68, 68, 12);
      ctx.clip();
      ctx.fillStyle = '#13161D';
      ctx.fillRect(rx, ry, 68, 68);
      if (refImg) drawCoverImage(ctx, refImg, rx, ry, 68, 68);
      ctx.restore();
      roundRectPath(ctx, rx, ry, 68, 68, 12);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = gold;
      ctx.font = '800 12px Inter, Arial, sans-serif';
      ctx.fillText('ÁRBITRO', W / 2, ry + 88);
      ctx.fillStyle = '#9AA3B2';
      ctx.font = '600 13px Inter, Arial, sans-serif';
      ctx.fillText(truncateText(ctx, String(refObj.name || 'Árbitro').toUpperCase(), 150), W / 2, ry + 108);
    } else {
      // Load taint-free individual portraits (custom uploaded photos)
      const [img1, img2] = await Promise.all([
        loadImageSafe(resolveTaintFreeAvatar(p1, 'p1')),
        loadImageSafe(resolveTaintFreeAvatar(p2, 'p2'))
      ]);

      function drawFighterCard(x, y, w, h, player, img, color, score, isLeader, isBeltHolder) {
        ctx.save();
        roundRectPath(ctx, x, y, w, h, 18);
        ctx.clip();
        ctx.fillStyle = '#0F1116';
        ctx.fillRect(x, y, w, h);
        if (img) {
          drawCoverImage(ctx, img, x, y, w, h);
        } else {
          ctx.fillStyle = `${color}44`;
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '900 96px "Barlow Condensed", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(player.avatar || 'VS', x + w / 2, y + h / 2 + 28);
        }
        const fade = ctx.createLinearGradient(0, y + h * 0.52, 0, y + h);
        fade.addColorStop(0, 'rgba(10,11,14,0)');
        fade.addColorStop(1, 'rgba(10,11,14,0.88)');
        ctx.fillStyle = fade;
        ctx.fillRect(x, y + h * 0.52, w, h * 0.48);
        ctx.restore();

        roundRectPath(ctx, x, y, w, h, 18);
        ctx.strokeStyle = isLeader ? gold : color;
        ctx.lineWidth = isLeader ? 4 : 3;
        ctx.stroke();

        if (isBeltHolder || isLeader) {
          const tagText = isBeltHolder ? 'CINTURÓN' : 'LÍDER';
          ctx.font = '800 17px Inter, Arial, sans-serif';
          const tw = ctx.measureText(tagText).width + 30;
          const tx = x + (w - tw) / 2;
          const ty = y + h - 46;
          roundRectPath(ctx, tx, ty, tw, 30, 6);
          ctx.fillStyle = 'rgba(10,11,14,0.92)';
          ctx.fill();
          ctx.strokeStyle = gold;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = gold;
          ctx.textAlign = 'center';
          ctx.fillText(tagText, x + w / 2, ty + 21);
        }

        const cx = x + w / 2;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#F2F4F8';
        ctx.font = '900 48px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
        ctx.fillText(truncateText(ctx, String(player.name || '').toUpperCase(), w), cx, y + h + 56);

        ctx.fillStyle = '#7D8799';
        ctx.font = '600 17px Inter, Arial, sans-serif';
        ctx.fillText(truncateText(ctx, String(player.nickname || '').toUpperCase(), w), cx, y + h + 84);

        ctx.fillStyle = '#F2F4F8';
        ctx.font = '800 84px "JetBrains Mono", monospace';
        ctx.fillText(String(score), cx, y + h + 174);

        ctx.fillStyle = color;
        ctx.fillRect(cx - 54, y + h + 190, 108, 6);
      }

      const cardY = 266;
      const cardW = 350;
      const cardH = 365;
      const leftX = 92;
      const rightX = W - 92 - cardW;

      drawFighterCard(leftX, cardY, cardW, cardH, p1, img1, c1, standings.p1Points, standings.totalMatches > 0 && standings.leader === 'p1', beltHolder === 'p1');
      drawFighterCard(rightX, cardY, cardW, cardH, p2, img2, c2, standings.p2Points, standings.totalMatches > 0 && standings.leader === 'p2', beltHolder === 'p2');

      roundRectPath(ctx, W / 2 - 48, cardY + 148, 96, 56, 10);
      ctx.fillStyle = '#0F1116';
      ctx.fill();
      ctx.strokeStyle = '#333C50';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#C9CFD9';
      ctx.font = '900 32px "Barlow Condensed", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VS', W / 2, cardY + 187);

      ctx.fillStyle = '#8A94A6';
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(standings.diff === 0 ? 'EMPATE' : `+${standings.diff} PTS`, W / 2, cardY + 236);
    }

    // Middle Dynamic Section
    const midY = 860;
    const midX = 76;
    const midW = W - 152;

    if (effectiveMode === 'latest' && standings.recentResults && standings.recentResults.length > 0) {
      const res = standings.recentResults[0];
      const ch = chMap[res.challengeId] || { name: 'Disciplina', multiplier: 1 };
      const pts = window.OverallApp.Scoring.computeResultPoints(res, ch, tournament.scoring);

      roundRectPath(ctx, midX, midY, midW, 340, 16);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = gold;
      ctx.font = '700 19px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`ÚLTIMO COMBATE · ${String(res.playedAt || '').toUpperCase()}`, W / 2, midY + 46);

      ctx.fillStyle = '#F2F4F8';
      ctx.font = '900 46px "Barlow Condensed", Arial, sans-serif';
      ctx.fillText(truncateText(ctx, `${ch.name.toUpperCase()}${pts.multiplier === 2 ? ' (X2)' : ''}`, midW - 60), W / 2, midY + 102);

      // Scoreline boxes
      ctx.fillStyle = res.winner === 'p1' ? c1 : '#9AA3B2';
      ctx.font = '800 40px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(truncateText(ctx, res.p1Value || (res.winner === 'p1' ? 'WIN' : '—'), 280), midX + 52, midY + 178);
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(`${pts.p1Total >= 0 ? '+' : ''}${pts.p1Total} pts${pts.p1AllInDelta !== 0 ? ' · ALL-IN' : ''}`, midX + 52, midY + 214);

      ctx.fillStyle = res.winner === 'p2' ? c2 : '#9AA3B2';
      ctx.font = '800 40px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(truncateText(ctx, res.p2Value || (res.winner === 'p2' ? 'WIN' : '—'), 280), midX + midW - 52, midY + 178);
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(`${pts.p2Total >= 0 ? '+' : ''}${pts.p2Total} pts${pts.p2AllInDelta !== 0 ? ' · ALL-IN' : ''}`, midX + midW - 52, midY + 214);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#9AA3B2';
      ctx.font = '500 21px Inter, Arial, sans-serif';
      const noteText = res.bonusReason ? `Bonus: ${res.bonusReason}` : (res.notes || `Resultado: ${res.winner === 'draw' ? 'Empate' : res.winner === 'p1' ? `Victoria de ${p1.name}` : `Victoria de ${p2.name}`}`);
      const lines = wrapLines(ctx, noteText, midW - 90, 2);
      lines.forEach((ln, idx) => ctx.fillText(ln, W / 2, midY + 272 + idx * 28));
    } else if (effectiveMode === 'scheduled' && tournament.nextChallenge) {
      const nc = tournament.nextChallenge;
      const ch = chMap[nc.challengeId] || { name: 'Disciplina', multiplier: 1 };

      roundRectPath(ctx, midX, midY, midW, 340, 16);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = gold;
      ctx.font = '700 20px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DESAFÍO PROGRAMADO', W / 2, midY + 50);

      ctx.fillStyle = '#F2F4F8';
      ctx.font = '900 52px "Barlow Condensed", Arial, sans-serif';
      ctx.fillText(truncateText(ctx, `${ch.name.toUpperCase()}${Number(ch.multiplier) === 2 ? ' (X2)' : ''}`, midW - 60), W / 2, midY + 114);

      ctx.fillStyle = '#D6DCE6';
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.fillText(formatDateTimeEs(nc.scheduledAt), W / 2, midY + 170);

      ctx.fillStyle = '#9AA3B2';
      ctx.font = '600 22px Inter, Arial, sans-serif';
      ctx.fillText(nc.location ? `SEDE: ${truncateText(ctx, nc.location.toUpperCase(), midW - 140)}` : 'SEDE POR CONFIRMAR', W / 2, midY + 216);

      const allInLabel = nc.allInBy === 'both'
        ? 'AMBOS ALL-IN'
        : nc.allInBy === 'p1'
          ? `ALL-IN DE ${p1.name.toUpperCase()}`
          : nc.allInBy === 'p2'
            ? `ALL-IN DE ${p2.name.toUpperCase()}`
            : 'PUNTUACIÓN ESTÁNDAR';
      ctx.fillStyle = nc.allInBy && nc.allInBy !== 'none' ? '#E4CC92' : '#7D8799';
      ctx.font = '700 20px Inter, Arial, sans-serif';
      ctx.fillText(allInLabel, W / 2, midY + 266);

      if (nc.handicapNote) {
        ctx.fillStyle = '#9AA3B2';
        ctx.font = '500 19px Inter, Arial, sans-serif';
        ctx.fillText(truncateText(ctx, `Hándicap: ${nc.handicapNote}`, midW - 100), W / 2, midY + 306);
      }
    } else {
      // Overview stats grid + categories
      const totalPts = standings.p1Points + standings.p2Points;
      const w1 = totalPts > 0 ? Math.round((standings.p1Points / totalPts) * midW) : midW / 2;

      // Tug bar
      roundRectPath(ctx, midX, midY, midW, 12, 6);
      ctx.fillStyle = '#181C25';
      ctx.fill();
      ctx.fillStyle = c1;
      ctx.fillRect(midX, midY, w1, 12);
      ctx.fillStyle = c2;
      ctx.fillRect(midX + w1, midY, midW - w1, 12);

      // 4 stats strip
      const statsY = midY + 34;
      const statsH = 92;
      roundRectPath(ctx, midX, statsY, midW, statsH, 12);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const items = [
        { lbl: 'V - E - V', val: `${standings.p1Wins} - ${standings.draws} - ${standings.p2Wins}` },
        { lbl: 'REINA X2', val: `${standings.p1QueenWins} / ${standings.p2QueenWins}` },
        { lbl: 'BONUS', val: `${standings.p1Bonuses} / ${standings.p2Bonuses}` },
        { lbl: 'CINTURÓN', val: beltHolder ? `${beltHolder === 'p1' ? p1.name : p2.name} (${standings.belt.defenses})` : 'VACANTE' }
      ];
      const cellW = midW / 4;
      items.forEach((it, idx) => {
        const cx = midX + cellW * idx + cellW / 2;
        if (idx > 0) {
          ctx.strokeStyle = border;
          ctx.beginPath();
          ctx.moveTo(midX + cellW * idx, statsY + 16);
          ctx.lineTo(midX + cellW * idx, statsY + statsH - 16);
          ctx.stroke();
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = idx === 3 && beltHolder ? gold : '#F2F4F8';
        ctx.font = '800 22px "JetBrains Mono", monospace';
        ctx.fillText(truncateText(ctx, it.val.toUpperCase(), cellW - 18), cx, statsY + 46);
        ctx.fillStyle = '#667084';
        ctx.font = '700 13px Inter, Arial, sans-serif';
        ctx.fillText(it.lbl, cx, statsY + 72);
      });

      // Category breakdown table (fits 6 categories cleanly)
      const catY = statsY + statsH + 20;
      roundRectPath(ctx, midX, catY, midW, 208, 12);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      (standings.categoryBreakdown || []).forEach((cat, idx) => {
        const ry = catY + 30 + idx * 32;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#C9CFD9';
        ctx.font = '600 17px Inter, Arial, sans-serif';
        ctx.fillText(cat.name.toUpperCase(), midX + 26, ry);

        ctx.textAlign = 'right';
        ctx.fillStyle = c1;
        ctx.font = '700 17px "JetBrains Mono", monospace';
        ctx.fillText(String(cat.p1Points), midX + midW - 102, ry);
        ctx.fillStyle = '#535D70';
        ctx.fillText('—', midX + midW - 68, ry);
        ctx.fillStyle = c2;
        ctx.fillText(String(cat.p2Points), midX + midW - 26, ry);
      });
    }

    // Footer
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(80, 1246);
    ctx.lineTo(W - 80, 1246);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7D8799';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(`${standings.completedUniqueChallenges}/${standings.totalChallenges} PRUEBAS · ${standings.totalMatches} DUELOS`, 82, 1288);

    ctx.textAlign = 'right';
    ctx.fillStyle = gold;
    ctx.font = '700 17px Inter, Arial, sans-serif';
    ctx.fillText('OFFICIAL RECORD · WHO IS BEST BIGHEAD', W - 82, 1288);
  }

  function downloadPoster(canvas, filename) {
    const a = document.createElement('a');
    a.download = filename || 'who-is-best-bighead-poster.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  async function copyPosterToClipboard(canvas) {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      throw new Error('Tu navegador no permite copiar imágenes directamente. Usa Descargar PNG.');
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('No se pudo generar la imagen.');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  }

  window.OverallApp.Poster = {
    renderPosterCanvas,
    downloadPoster,
    copyPosterToClipboard
  };
})();
