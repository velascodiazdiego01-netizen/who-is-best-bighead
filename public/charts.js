(function () {
  window.OverallApp = window.OverallApp || {};

  function escapeAttr(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderRadarChart(container, categoryStats, players) {
    if (!container) return;
    const p1 = (players && players.p1) || { name: 'Diego', color: '#C8323F' };
    const p2 = (players && players.p2) || { name: 'Álvaro', color: '#3B9AD9' };
    const stats = categoryStats || [];

    if (stats.length < 3) {
      container.innerHTML = '<div class="chart-empty">Sin categorías suficientes.</div>';
      return;
    }

    const size = 340;
    const cx = size / 2;
    const cy = size / 2 + 4;
    const radius = 104;
    const labelRadius = 136;
    const count = stats.length;
    const hasAnyData = stats.some((s) => s.playedMatches > 0);

    function pointAt(idx, r) {
      const angle = (-Math.PI / 2) + (idx * 2 * Math.PI) / count;
      return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
    }

    const rings = [0.25, 0.5, 0.75, 1].map((level) => {
      const pts = stats.map((_, i) => pointAt(i, radius * level).map((n) => n.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="rgba(154,163,178,${level === 1 ? '0.24' : '0.12'})" stroke-width="1" />`;
    }).join('');

    const axes = stats.map((_, i) => {
      const [x, y] = pointAt(i, radius);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(154,163,178,0.14)" stroke-width="1" />`;
    }).join('');

    const p1PolyPts = stats.map((s, i) => {
      const pct = s.playedMatches > 0 ? Math.max(12, s.p1Share) / 100 : 0.08;
      return pointAt(i, radius * pct).map((n) => n.toFixed(1)).join(',');
    }).join(' ');

    const p2PolyPts = stats.map((s, i) => {
      const pct = s.playedMatches > 0 ? Math.max(12, s.p2Share) / 100 : 0.08;
      return pointAt(i, radius * pct).map((n) => n.toFixed(1)).join(',');
    }).join(' ');

    const p1Dots = stats.map((s, i) => {
      const pct = s.playedMatches > 0 ? Math.max(12, s.p1Share) / 100 : 0.08;
      const [x, y] = pointAt(i, radius * pct);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.8" fill="${escapeAttr(p1.color)}" stroke="#0A0B0E" stroke-width="1.5">
        <title>${escapeAttr(p1.name)} · ${escapeAttr(s.shortName)}: ${s.p1Points} pts (${s.p1Share}%)</title>
      </circle>`;
    }).join('');

    const p2Dots = stats.map((s, i) => {
      const pct = s.playedMatches > 0 ? Math.max(12, s.p2Share) / 100 : 0.08;
      const [x, y] = pointAt(i, radius * pct);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.8" fill="${escapeAttr(p2.color)}" stroke="#0A0B0E" stroke-width="1.5">
        <title>${escapeAttr(p2.name)} · ${escapeAttr(s.shortName)}: ${s.p2Points} pts (${s.p2Share}%)</title>
      </circle>`;
    }).join('');

    const labels = stats.map((s, i) => {
      const [x, y] = pointAt(i, labelRadius);
      let anchor = 'middle';
      if (x < cx - 28) anchor = 'end';
      else if (x > cx + 28) anchor = 'start';
      const subText = s.playedMatches > 0 ? `${s.p1Points} - ${s.p2Points}` : '0 - 0';
      const titleUpper = String(s.shortName || '').toUpperCase();
      return `
        <g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">
          <text text-anchor="${anchor}" y="-4" fill="#E6E9F0" font-size="10.5" font-weight="700" letter-spacing="0.08em" font-family="Inter, sans-serif">${escapeAttr(titleUpper)}</text>
          <text text-anchor="${anchor}" y="11" fill="#8A94A6" font-size="10.5" font-weight="600" font-family="JetBrains Mono, monospace">${subText}</text>
        </g>`;
    }).join('');

    container.innerHTML = `
      <svg class="radar-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Gráfico radar comparativo por categorías">
        ${rings}
        ${axes}
        ${hasAnyData ? `
          <polygon points="${p1PolyPts}" fill="${escapeAttr(p1.color)}" fill-opacity="0.18" stroke="${escapeAttr(p1.color)}" stroke-width="2" stroke-linejoin="round" />
          <polygon points="${p2PolyPts}" fill="${escapeAttr(p2.color)}" fill-opacity="0.18" stroke="${escapeAttr(p2.color)}" stroke-width="2" stroke-linejoin="round" />
          ${p1Dots}
          ${p2Dots}
        ` : `
          <circle cx="${cx}" cy="${cy}" r="36" fill="rgba(154,163,178,0.05)" stroke="rgba(154,163,178,0.22)" stroke-dasharray="3 4"/>
          <text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="#667084" font-size="10" font-weight="600" letter-spacing="0.08em" font-family="Inter, sans-serif">SIN DATOS</text>
        `}
        ${labels}
      </svg>
      <div class="chart-legend">
        <span class="legend-item"><i style="background:${escapeAttr(p1.color)}"></i>${escapeAttr(p1.name)}</span>
        <span class="legend-item"><i style="background:${escapeAttr(p2.color)}"></i>${escapeAttr(p2.name)}</span>
      </div>
    `;
  }

  function renderProgressionChart(container, timeline, players) {
    if (!container) return;
    const p1 = (players && players.p1) || { name: 'Diego', color: '#C8323F' };
    const p2 = (players && players.p2) || { name: 'Álvaro', color: '#3B9AD9' };
    const points = timeline || [];

    if (!points.length) {
      container.innerHTML = '<div class="chart-empty">Registra el primer resultado para activar la evolución acumulada.</div>';
      return;
    }

    const series = [{ label: 'Inicio', p1: 0, p2: 0, challengeName: 'Arranque' }, ...points];
    const width = 520;
    const height = 220;
    const padL = 36;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const maxPts = Math.max(6, ...series.map((s) => Math.max(s.p1, s.p2)));
    const yMax = Math.ceil(maxPts / 3) * 3;
    const stepX = series.length > 1 ? plotW / (series.length - 1) : plotW;

    function getX(idx) { return padL + idx * stepX; }
    function getY(val) { return padT + plotH - (val / yMax) * plotH; }

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const y = getY(yMax * t);
      const val = Math.round(yMax * t);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="rgba(154,163,178,0.12)" stroke-dasharray="${t === 0 ? '' : '3 4'}" stroke-width="1"/>
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#667084" font-size="10" font-family="JetBrains Mono, monospace">${val}</text>
      `;
    }).join('');

    const p1Path = series.map((s, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(s.p1).toFixed(1)}`).join(' ');
    const p2Path = series.map((s, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(s.p2).toFixed(1)}`).join(' ');

    const p1Area = `${p1Path} L ${getX(series.length - 1).toFixed(1)} ${getY(0).toFixed(1)} L ${padL} ${getY(0).toFixed(1)} Z`;
    const p2Area = `${p2Path} L ${getX(series.length - 1).toFixed(1)} ${getY(0).toFixed(1)} L ${padL} ${getY(0).toFixed(1)} Z`;

    const maxLabels = 6;
    const labelEvery = Math.max(1, Math.ceil(series.length / maxLabels));
    const xLabels = series.map((s, i) => {
      if (i !== 0 && i !== series.length - 1 && i % labelEvery !== 0) return '';
      const short = s.label || `#${i}`;
      return `<text x="${getX(i).toFixed(1)}" y="${height - 10}" text-anchor="middle" fill="#667084" font-size="10" font-family="Inter, sans-serif">${escapeAttr(short)}</text>`;
    }).join('');

    const dots = series.map((s, i) => {
      if (i === 0) return '';
      const x = getX(i).toFixed(1);
      const y1 = getY(s.p1).toFixed(1);
      const y2 = getY(s.p2).toFixed(1);
      return `
        <circle cx="${x}" cy="${y1}" r="3.4" fill="${escapeAttr(p1.color)}" stroke="#0A0B0E" stroke-width="1.5">
          <title>${escapeAttr(s.challengeName)} (${escapeAttr(s.label)}) · ${escapeAttr(p1.name)}: ${s.p1} pts (+${s.p1Gain})</title>
        </circle>
        <circle cx="${x}" cy="${y2}" r="3.4" fill="${escapeAttr(p2.color)}" stroke="#0A0B0E" stroke-width="1.5">
          <title>${escapeAttr(s.challengeName)} (${escapeAttr(s.label)}) · ${escapeAttr(p2.name)}: ${s.p2} pts (+${s.p2Gain})</title>
        </circle>
      `;
    }).join('');

    container.innerHTML = `
      <svg class="line-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Evolución acumulada de puntos">
        <defs>
          <linearGradient id="areaP1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${escapeAttr(p1.color)}" stop-opacity="0.16"/>
            <stop offset="100%" stop-color="${escapeAttr(p1.color)}" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="areaP2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${escapeAttr(p2.color)}" stop-opacity="0.16"/>
            <stop offset="100%" stop-color="${escapeAttr(p2.color)}" stop-opacity="0"/>
          </linearGradient>
        </defs>
        ${gridLines}
        <path d="${p1Area}" fill="url(#areaP1)"/>
        <path d="${p2Area}" fill="url(#areaP2)"/>
        <path d="${p1Path}" fill="none" stroke="${escapeAttr(p1.color)}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${p2Path}" fill="none" stroke="${escapeAttr(p2.color)}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        ${dots}
        ${xLabels}
      </svg>
    `;
  }

  window.OverallApp.Charts = {
    renderRadarChart,
    renderProgressionChart
  };
})();
