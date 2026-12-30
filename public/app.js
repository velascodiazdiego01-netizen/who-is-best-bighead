(function () {
  const { Catalog, Scoring, Charts, Poster, FirebaseSync } = window.OverallApp;

  const STORAGE_KEY = 'overall_rivals_state_v1';
  const ROLE_KEY = 'overall_rivals_role_v1';

  let appState = loadLocalState();
  let currentRole = localStorage.getItem(ROLE_KEY) || 'p1';
  let activeView = 'dashboard';
  let activeCatFilter = 'all';
  let resultDraft = { winner: 'p1', bonusTo: 'none', allInBy: 'none', refereeStatus: 'none', winnerManual: false, evidencePhoto: '', fromScheduled: false };
  let photoDraft = { p1: null, p2: null, ref: null };
  let detailChallengeId = null;
  let posterMode = 'overview';
  let roulettePickedId = null;
  let rouletteTimer = null;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function defaultState() {
    return {
      tournament: deepClone(Catalog.DEFAULT_TOURNAMENT),
      challenges: deepClone(Catalog.DEFAULT_CHALLENGES),
      results: []
    };
  }

  function categorySvg(catId, extraClass) {
    const cls = `ico ${extraClass || ''}`;
    switch (catId) {
      case 'fisico':
        return `<svg class="${cls}" viewBox="0 0 24 24"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>`;
      case 'deportes':
        return `<svg class="${cls}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="3" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="21"/><line x1="3" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="21" y2="12"/></svg>`;
      case 'motor_gaming':
        return `<svg class="${cls}" viewBox="0 0 24 24"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/><line x1="6" y1="19" x2="18" y2="19"/></svg>`;
      case 'mesa':
        return `<svg class="${cls}" viewBox="0 0 24 24"><polygon points="12 2 20 7 20 17 12 22 4 17 4 7 12 2"/><path d="M12 22V12"/><path d="m20 7-8 5-8-5"/></svg>`;
      case 'intelectual':
        return `<svg class="${cls}" viewBox="0 0 24 24"><path d="M12 3a7 7 0 0 0-4 12.75V18a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-2.25A7 7 0 0 0 12 3z"/><line x1="9" y1="22" x2="15" y2="22"/></svg>`;
      case 'azar':
        return `<svg class="${cls}" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.2"/><circle cx="15.5" cy="15.5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="15.5" cy="8.5" r="1.2"/><circle cx="8.5" cy="15.5" r="1.2"/></svg>`;
      default:
        return `<svg class="${cls}" viewBox="0 0 24 24"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/><path d="M4 22h16"/></svg>`;
    }
  }

  function mergeWithDefaultCatalog(existingChallenges) {
    const existing = Array.isArray(existingChallenges) ? [...existingChallenges] : [];
    const seenIds = new Set(existing.map((c) => c.id));
    Catalog.DEFAULT_CHALLENGES.forEach((def) => {
      if (!seenIds.has(def.id)) {
        existing.push(deepClone(def));
        seenIds.add(def.id);
      }
    });
    return existing;
  }

  function getReferee() {
    return appState.tournament.referee || {
      name: 'Árbitro',
      nickname: 'JUEZ DEL OCTÁGONO',
      avatar: 'AR',
      photo: 'avatars/referee.jpg?v=5',
      color: '#C9A24B'
    };
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.tournament && Array.isArray(parsed.challenges)) {
          if (!Array.isArray(parsed.results)) parsed.results = [];
          if (parsed.tournament.name === 'OVERALL RIVALS') {
            parsed.tournament.name = 'WHO IS BEST BIGHEAD';
          }
          const p1 = parsed.tournament.players && parsed.tournament.players.p1;
          const p2 = parsed.tournament.players && parsed.tournament.players.p2;
          if (p1) {
            if (p1.name === 'Jugador 1') { p1.name = 'Diego'; p1.avatar = 'DI'; }
            if (!p1.photo || /^avatars\/diego\.jpg(\?v=[234])?$/.test(p1.photo)) {
              p1.photo = 'avatars/diego.jpg?v=5';
            }
            if (!p1.color || p1.color.toUpperCase() === '#FF3B5C') p1.color = '#C8323F';
          }
          if (p2) {
            if (p2.name === 'Jugador 2') { p2.name = 'Álvaro'; p2.avatar = 'AL'; }
            if (!p2.photo || /^avatars\/alvaro\.jpg(\?v=[234])?$/.test(p2.photo)) {
              p2.photo = 'avatars/alvaro.jpg?v=5';
            }
            if (!p2.color || p2.color.toUpperCase() === '#00D2FF') p2.color = '#3B9AD9';
          }
          if (!parsed.tournament.referee) {
            parsed.tournament.referee = deepClone(Catalog.DEFAULT_TOURNAMENT.referee);
          } else if (!parsed.tournament.referee.photo || parsed.tournament.referee.photo === 'avatars/referee.jpg') {
            parsed.tournament.referee.photo = 'avatars/referee.jpg?v=5';
          }
          if (!parsed.tournament.scoring) {
            parsed.tournament.scoring = { win: 3, draw: 1, loss: 0, bonus: 1, allInLimit: 2, allInPenalty: 1 };
          } else {
            if (parsed.tournament.scoring.allInLimit === undefined) parsed.tournament.scoring.allInLimit = 2;
            if (parsed.tournament.scoring.allInPenalty === undefined) parsed.tournament.scoring.allInPenalty = 1;
          }
          if (parsed.tournament.nextChallenge === undefined) {
            parsed.tournament.nextChallenge = null;
          }
          // Auto-merge newly added official challenges (e.g. 28 -> 100) without losing edits or custom items
          parsed.challenges = mergeWithDefaultCatalog(parsed.challenges);
          return parsed;
        }
      }
    } catch (_) {}
    return defaultState();
  }

  function renderAvatarHtml(player, imgClass, fallbackText) {
    const initials = esc(fallbackText || (player && player.avatar) || '??');
    if (player && player.photo) {
      return `<img src="${esc(player.photo)}" alt="${esc(player.name || '')}" class="${esc(imgClass)}" data-fallback="${initials}" onerror="const s=document.createElement('span');s.textContent=this.dataset.fallback;this.replaceWith(s);">`;
    }
    return `<span>${initials}</span>`;
  }

  function compressImageToDataUrl(file, maxSize, keepAspect) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Formato de imagen no válido.'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          if (keepAspect) {
            const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          } else {
            canvas.width = maxSize;
            canvas.height = maxSize;
            const ctx = canvas.getContext('2d');
            const side = Math.min(img.width, img.height);
            const sx = (img.width - side) / 2;
            const sy = Math.max(0, (img.height - side) * 0.25);
            ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
          }
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function formatCountdown(isoLocal) {
    if (!isoLocal) return 'Fecha por confirmar';
    const target = new Date(isoLocal).getTime();
    if (Number.isNaN(target)) return String(isoLocal);
    const diffMs = target - Date.now();
    if (diffMs <= 0) return 'Listo para registrar';
    const totalMins = Math.floor(diffMs / 60000);
    const days = Math.floor(totalMins / 1440);
    const hours = Math.floor((totalMins % 1440) / 60);
    const mins = totalMins % 60;
    if (days > 0) return `En ${days}d ${hours}h`;
    if (hours > 0) return `En ${hours}h ${mins}m`;
    return `En ${Math.max(1, mins)}m`;
  }

  function formatDateTimeShort(raw) {
    if (!raw) return '';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw);
    try {
      return d.toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (_) {
      return String(raw);
    }
  }

  function formatSignedPts(n) {
    return n >= 0 ? `+${n}` : String(n);
  }

  function safeHttpUrl(raw) {
    const str = String(raw || '').trim();
    if (!str) return '';
    if (/^https?:\/\//i.test(str)) return str;
    return '';
  }

  function persistLocalState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch (_) {}
  }

  function esc(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function showToast(msg, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type || ''}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(12px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  function getStandings() {
    return Scoring.computeStandings(appState.challenges, appState.results, appState.tournament.scoring);
  }

  function getChallengeById(id) {
    return appState.challenges.find((c) => c.id === id) || null;
  }

  function applyThemeColors() {
    const p1 = appState.tournament.players.p1;
    const p2 = appState.tournament.players.p2;
    document.documentElement.style.setProperty('--p1', p1.color || '#C8323F');
    document.documentElement.style.setProperty('--p2', p2.color || '#3B9AD9');
  }

  function updateHeader() {
    const { tournament } = appState;
    const title = tournament.name || 'WHO IS BEST BIGHEAD';
    document.getElementById('header-title').textContent = title;
    document.title = `${title} · Competición 1v1`;
    document.getElementById('header-season').textContent = tournament.season || 'Temporada 1';

    const ref = getReferee();
    const roleSel = document.getElementById('active-role-select');
    roleSel.options[0].textContent = tournament.players.p1.name;
    roleSel.options[1].textContent = tournament.players.p2.name;
    roleSel.options[2].textContent = ref.name || 'Árbitro';
    roleSel.value = currentRole;

    const pill = document.getElementById('role-switch-pill');
    const roleAvatar = document.getElementById('header-role-avatar');
    pill.classList.toggle('is-ref', currentRole === 'ref');
    const activeProfile = currentRole === 'p1'
      ? tournament.players.p1
      : currentRole === 'p2'
        ? tournament.players.p2
        : ref;
    roleAvatar.style.borderColor = activeProfile.color || '#C9A24B';
    roleAvatar.innerHTML = renderAvatarHtml(activeProfile, '', activeProfile.avatar || 'AR');

    const standings = getStandings();
    const pendingBadge = document.getElementById('nav-pending-badge');
    if (standings.pendingConfirmations > 0) {
      pendingBadge.textContent = String(standings.pendingConfirmations);
      pendingBadge.classList.remove('hidden');
    } else {
      pendingBadge.classList.add('hidden');
    }
  }

  function updateSyncUi(statusObj) {
    const pill = document.getElementById('sync-status-btn');
    const txt = document.getElementById('sync-status-text');
    const tag = document.getElementById('cloud-state-tag');
    const discBtn = document.getElementById('btn-disconnect-room');
    const inviteWrap = document.getElementById('invite-link-wrap');
    const inviteBox = document.getElementById('invite-link-box');

    pill.dataset.status = statusObj.status;
    if (statusObj.status === 'connected') {
      txt.textContent = 'En vivo';
      tag.textContent = `Conectado · ${statusObj.roomId}`;
      tag.className = 'tag tag-green';
      discBtn.classList.remove('hidden');
      inviteWrap.classList.remove('hidden');
      inviteBox.textContent = FirebaseSync.buildInviteUrl(statusObj.roomId);
    } else if (statusObj.status === 'connecting') {
      txt.textContent = 'Conectando';
      tag.textContent = 'Conectando...';
      tag.className = 'tag tag-gold';
      discBtn.classList.add('hidden');
    } else if (statusObj.status === 'error') {
      txt.textContent = 'Error';
      tag.textContent = statusObj.message || 'Error nube';
      tag.className = 'tag';
      discBtn.classList.add('hidden');
    } else {
      txt.textContent = 'Local';
      tag.textContent = 'Modo local';
      tag.className = 'tag';
      discBtn.classList.add('hidden');
      inviteWrap.classList.add('hidden');
    }
  }

  function switchView(viewName) {
    activeView = viewName;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.add('active');
    const btn = document.querySelector(`.nav-btn[data-view="${viewName}"]`);
    if (btn) btn.classList.add('active');
    renderActiveView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderAll() {
    applyThemeColors();
    updateHeader();
    renderActiveView();
  }

  function renderActiveView() {
    if (activeView === 'dashboard') renderDashboard();
    else if (activeView === 'challenges') renderChallenges();
    else if (activeView === 'history') renderHistory();
    else if (activeView === 'stats') renderStats();
    else if (activeView === 'settings') renderSettingsForm();
  }

  function renderDashboard() {
    const s = getStandings();
    const { p1, p2 } = appState.tournament.players;
    const ref = getReferee();
    const leaderText = s.totalMatches === 0
      ? 'TEMPORADA SIN ESTRENAR'
      : s.leader === 'tie'
        ? 'EMPATE ABSOLUTO'
        : `LÍDER: ${s.leader === 'p1' ? p1.name : p2.name}${s.tieBreaker ? ` · ${s.tieBreaker}` : ''}`;

    // Referee active mode banner
    const refSlot = document.getElementById('referee-mode-slot');
    if (currentRole === 'ref') {
      refSlot.innerHTML = `
        <div class="referee-mode-banner">
          <span class="referee-mode-left">
            <span class="mini-avatar" style="border-color:${esc(ref.color || '#C9A24B')};">${renderAvatarHtml(ref, '', ref.avatar || 'AR')}</span>
            <span><strong>Modo ${esc(ref.name || 'Árbitro')} activo</strong> · Puedes validar o impugnar cualquier resultado oficial</span>
          </span>
          <button type="button" class="btn btn-gold btn-sm" id="btn-ref-go-history">Revisar duelos</button>
        </div>
      `;
      document.getElementById('btn-ref-go-history').addEventListener('click', () => switchView('history'));
    } else {
      refSlot.innerHTML = '';
    }

    const totalPts = s.p1Points + s.p2Points;
    const p1Width = totalPts > 0 ? Math.round((s.p1Points / totalPts) * 100) : 50;
    const p2Width = 100 - p1Width;

    const streakTxt = s.activeStreak.count > 0
      ? `${s.activeStreak.player === 'p1' ? p1.name : p2.name} x${s.activeStreak.count}`
      : '—';

    const beltHolder = s.belt.holder;
    const beltStripText = beltHolder
      ? `Cinturón lineal: ${beltHolder === 'p1' ? p1.name : p2.name} · ${s.belt.defenses} defensa${s.belt.defenses === 1 ? '' : 's'}`
      : 'Cinturón lineal vacante (se gana en Prueba Reina x2 o racha de 3)';

    // Scheduled fight card slot
    const schSlot = document.getElementById('scheduled-fight-slot');
    const nc = appState.tournament.nextChallenge;
    if (nc && nc.challengeId) {
      const schCh = getChallengeById(nc.challengeId);
      const challengerTxt = nc.challenger === 'p1' ? `Retó ${p1.name}` : nc.challenger === 'p2' ? `Retó ${p2.name}` : 'Mutuo acuerdo';
      const allInTxt = nc.allInBy === 'both' ? 'Ambos ALL-IN' : nc.allInBy === 'p1' ? `ALL-IN ${p1.name}` : nc.allInBy === 'p2' ? `ALL-IN ${p2.name}` : '';
      schSlot.innerHTML = `
        <div class="scheduled-card">
          <div class="scheduled-top">
            <span class="scheduled-kicker">Próximo desafío programado</span>
            <span class="countdown-pill">${esc(formatCountdown(nc.scheduledAt))}</span>
          </div>
          <div class="scheduled-title">${esc(schCh ? schCh.name : 'Disciplina')} ${schCh && Number(schCh.multiplier) === 2 ? '<span class="tag tag-gold">Reina x2</span>' : ''} ${allInTxt ? `<span class="tag tag-allin">${esc(allInTxt)}</span>` : ''}</div>
          <div class="scheduled-meta">
            <span>${esc(formatDateTimeShort(nc.scheduledAt))}</span>
            ${nc.location ? `<span>Sede: ${esc(nc.location)}</span>` : ''}
            <span>${esc(challengerTxt)}</span>
            ${nc.handicapNote ? `<span style="color:#8cc4eb;">Hándicap: ${esc(nc.handicapNote)}</span>` : ''}
          </div>
          <div class="stack-btns">
            <button type="button" class="btn btn-primary btn-sm" id="btn-sch-log-now">Registrar este duelo</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-sch-poster">Póster reto</button>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-sch-edit">Editar</button>
          </div>
        </div>
      `;
      document.getElementById('btn-sch-log-now').addEventListener('click', () => {
        openResultModal(nc.challengeId, null, false, nc);
      });
      document.getElementById('btn-sch-poster').addEventListener('click', () => openPosterModal('scheduled'));
      document.getElementById('btn-sch-edit').addEventListener('click', () => openScheduleModal(nc.challengeId));
    } else {
      schSlot.innerHTML = '';
    }

    const hero = document.getElementById('hero-board');
    hero.innerHTML = `
      <div class="hero-meta">
        <span>${esc(appState.tournament.season)}</span>
        <span class="hero-leader-pill">${esc(leaderText)}</span>
      </div>

      <div class="hero-banner-stage">
        <img src="avatars/hero-fight.jpg?v=5" alt="${esc(p1.name)} vs ${esc(p2.name)} · ${esc(ref.name || 'Árbitro')}" class="hero-banner-img">
        <div class="hero-stage-badge">
          <span class="vs-sep">VS</span>
          <span>${s.diff === 0 ? 'EMPATE' : `+${s.diff} PTS`}</span>
        </div>
      </div>

      <div class="hero-score-strip">
        <div class="fighter-col">
          <span class="fighter-corner-pill" style="border-color:${esc(p1.color)}66;color:${esc(p1.color)};">${esc(p1.nickname || 'ESQUINA ROJA')}</span>
          <div class="fighter-name">${esc(p1.name)}</div>
          <div class="fighter-score" style="color:var(--text);border-bottom-color:${esc(p1.color)}">${s.p1Points}</div>
          <div class="fighter-pts-label">Puntos</div>
          <div class="fighter-quick-meta">${s.p1Wins}V · ${s.p1Bonuses}B · ${s.allInRemaining.p1} AI</div>
          ${beltHolder === 'p1' ? '<span class="fighter-status-chip">CINTURÓN</span>' : (s.leader === 'p1' && s.totalMatches > 0 ? '<span class="fighter-status-chip">LÍDER</span>' : '')}
        </div>

        <div class="referee-center-box">
          <div class="referee-avatar-frame" style="border-color:${esc(ref.color || '#C9A24B')};">
            ${renderAvatarHtml(ref, '', ref.avatar || 'AR')}
          </div>
          <span class="referee-label">Árbitro</span>
          <div class="referee-name">${esc(ref.name || 'Árbitro')}</div>
          <button type="button" class="btn ${currentRole === 'ref' ? 'btn-gold' : 'btn-ghost'} btn-sm" id="btn-toggle-ref-mode" style="min-height:26px;font-size:10px;padding:0 9px;margin-top:2px;">
            ${currentRole === 'ref' ? 'Activo' : 'Entrar'}
          </button>
        </div>

        <div class="fighter-col">
          <span class="fighter-corner-pill" style="border-color:${esc(p2.color)}66;color:${esc(p2.color)};">${esc(p2.nickname || 'ESQUINA AZUL')}</span>
          <div class="fighter-name">${esc(p2.name)}</div>
          <div class="fighter-score" style="color:var(--text);border-bottom-color:${esc(p2.color)}">${s.p2Points}</div>
          <div class="fighter-pts-label">Puntos</div>
          <div class="fighter-quick-meta">${s.p2Wins}V · ${s.p2Bonuses}B · ${s.allInRemaining.p2} AI</div>
          ${beltHolder === 'p2' ? '<span class="fighter-status-chip">CINTURÓN</span>' : (s.leader === 'p2' && s.totalMatches > 0 ? '<span class="fighter-status-chip">LÍDER</span>' : '')}
        </div>
      </div>

      <div class="tug-bar-wrap">
        <div class="tug-bar">
          <div class="tug-p1" style="width:${p1Width}%;background:${esc(p1.color)}"></div>
          <div class="tug-p2" style="width:${p2Width}%;background:${esc(p2.color)}"></div>
        </div>
      </div>

      <div class="hero-stats-row">
        <div class="mini-stat">
          <div class="mini-stat-val"><span style="color:${esc(p1.color)}">${s.p1Wins}</span>-${s.draws}-<span style="color:${esc(p2.color)}">${s.p2Wins}</span></div>
          <div class="mini-stat-lbl">V - E - V</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-val text-gold">${s.p1Bonuses} / ${s.p2Bonuses}</div>
          <div class="mini-stat-lbl">Bonus</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-val">${s.allInRemaining.p1} / ${s.allInRemaining.p2}</div>
          <div class="mini-stat-lbl">All-In rest.</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-val" style="font-size:12px;">${esc(streakTxt)}</div>
          <div class="mini-stat-lbl">Racha</div>
        </div>
      </div>

      <div class="belt-strip">
        <span class="belt-strip-left">${esc(beltStripText)}</span>
        <span class="belt-strip-right">${s.belt.history.length} cambio${s.belt.history.length === 1 ? '' : 's'} de título</span>
      </div>

      <div class="hero-actions">
        <button type="button" class="btn btn-primary" id="hero-log-btn">+ Registrar resultado</button>
        <button type="button" class="btn btn-secondary" id="hero-roulette-btn">Sortear prueba</button>
      </div>
      <div class="hero-sub-actions">
        <button type="button" class="btn btn-ghost btn-sm" id="hero-schedule-btn">Programar desafío</button>
        <button type="button" class="btn btn-gold btn-sm" id="hero-poster-btn">Exportar póster PNG</button>
      </div>
    `;

    document.getElementById('hero-log-btn').addEventListener('click', () => openResultModal(null, null));
    document.getElementById('hero-roulette-btn').addEventListener('click', openRouletteModal);
    document.getElementById('hero-schedule-btn').addEventListener('click', () => openScheduleModal(null));
    document.getElementById('hero-poster-btn').addEventListener('click', () => openPosterModal('overview'));
    document.getElementById('btn-toggle-ref-mode').addEventListener('click', () => {
      currentRole = currentRole === 'ref' ? 'p1' : 'ref';
      localStorage.setItem(ROLE_KEY, currentRole);
      renderAll();
      showToast(currentRole === 'ref' ? `Modo ${ref.name || 'Árbitro'} activado.` : `Has vuelto a ${p1.name}.`, 'success');
    });

    // Draft Turn Bar
    const draftBar = document.getElementById('draft-turn-bar');
    const dtName = s.draftTurn.player === 'p1' ? p1.name : s.draftTurn.player === 'p2' ? p2.name : 'Sorteo o mutuo acuerdo';
    const dtColor = s.draftTurn.player === 'p1' ? p1.color : s.draftTurn.player === 'p2' ? p2.color : 'var(--gold)';
    draftBar.innerHTML = `
      <div class="draft-bar">
        <span>Turno de Draft: <strong style="color:${esc(dtColor)}">${esc(dtName)}</strong> · ${esc(s.draftTurn.reason)}</span>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-draft-go-challenges">Elegir disciplina</button>
      </div>
    `;
    document.getElementById('btn-draft-go-challenges').addEventListener('click', () => {
      document.getElementById('challenge-status-filter').value = 'pending';
      switchView('challenges');
    });

    // Pending confirmation banner
    const banner = document.getElementById('dashboard-pending-banner');
    if (s.pendingConfirmations > 0) {
      banner.classList.remove('hidden');
      document.getElementById('dashboard-pending-text').textContent =
        `${s.pendingConfirmations} resultado${s.pendingConfirmations > 1 ? 's' : ''} pendiente${s.pendingConfirmations > 1 ? 's' : ''} de validación rival.`;
    } else {
      banner.classList.add('hidden');
    }

    // Progress & categories
    document.getElementById('season-progress-pct').textContent = `${s.completionPct}%`;
    document.getElementById('season-progress-fill').style.width = `${s.completionPct}%`;
    document.getElementById('season-progress-caption').textContent =
      `${s.completedUniqueChallenges} de ${s.totalChallenges} pruebas disputadas (${s.totalMatches} duelos totales)`;

    document.getElementById('dashboard-categories').innerHTML = s.categoryBreakdown.map((c) => {
      const total = c.p1Points + c.p2Points;
      const w1 = total > 0 ? Math.round((c.p1Points / total) * 100) : 50;
      const w2 = total > 0 ? 100 - w1 : 50;
      return `
        <div class="cat-row">
          <div class="cat-row-top">
            <span class="cat-name-inline"><span style="color:${esc(c.color)}">${categorySvg(c.id, 'ico-sm')}</span>${esc(c.name)} <span class="text-muted" style="font-size:11px;font-weight:500;">(${c.uniquePlayed}/${c.totalChallenges})</span></span>
            <span class="cat-score-mono">
              <span style="color:${esc(p1.color)}">${c.p1Points}</span> - <span style="color:${esc(p2.color)}">${c.p2Points}</span>
            </span>
          </div>
          <div class="dual-bar">
            <div class="dual-bar-p1" style="width:${total > 0 ? w1 : 0}%;background:${esc(p1.color)}"></div>
            <div class="dual-bar-p2" style="width:${total > 0 ? w2 : 0}%;background:${esc(p2.color)}"></div>
          </div>
        </div>
      `;
    }).join('');

    // Recent duels
    const recentContainer = document.getElementById('dashboard-recent');
    const recent = s.recentResults.slice(0, 4);
    if (!recent.length) {
      recentContainer.innerHTML = `
        <div class="empty-state">
          <p style="font-weight:600;color:var(--text);">Temporada sin registros</p>
          <p class="field-hint mt-12">Pulsa <strong>+ Registrar resultado</strong> o sortea la próxima disciplina para comenzar.</p>
        </div>
      `;
      return;
    }

    recentContainer.innerHTML = `<div class="history-list">${recent.map((r) => buildResultCardHtml(r, true)).join('')}</div>`;
    bindHistoryCardEvents(recentContainer);
  }

  function renderCategoryChips() {
    const wrap = document.getElementById('category-chips');
    const allChip = `<button type="button" class="chip ${activeCatFilter === 'all' ? 'active' : ''}" data-cat="all">Todas (${appState.challenges.length})</button>`;
    const catChips = Catalog.CATEGORIES.map((c) => {
      const count = appState.challenges.filter((ch) => ch.category === c.id).length;
      return `<button type="button" class="chip ${activeCatFilter === c.id ? 'active' : ''}" data-cat="${esc(c.id)}">${esc(c.shortName)} (${count})</button>`;
    }).join('');
    wrap.innerHTML = allChip + catChips;
    wrap.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCatFilter = btn.dataset.cat;
        renderChallenges();
      });
    });
  }

  function renderChallenges() {
    renderCategoryChips();
    const s = getStandings();
    const catMap = Catalog.getCategoryMap();
    const search = (document.getElementById('challenge-search').value || '').trim().toLowerCase();
    const statusFilter = document.getElementById('challenge-status-filter').value;
    const { p1, p2 } = appState.tournament.players;
    const dtEl = document.getElementById('challenges-draft-bar');
    const dtName = s.draftTurn.player === 'p1' ? p1.name : s.draftTurn.player === 'p2' ? p2.name : 'Sorteo o mutuo acuerdo';
    const dtColor = s.draftTurn.player === 'p1' ? p1.color : s.draftTurn.player === 'p2' ? p2.color : 'var(--gold)';
    dtEl.innerHTML = `<div class="draft-bar"><span>Turno de Draft: <strong style="color:${esc(dtColor)}">${esc(dtName)}</strong> · ${esc(s.draftTurn.reason)}</span><span class="field-hint">Pulsa en cualquier prueba para ver récords (PRs) y H2H</span></div>`;

    const filtered = appState.challenges.filter((ch) => {
      if (activeCatFilter !== 'all' && ch.category !== activeCatFilter) return false;
      const played = (s.challengeResultsMap[ch.id] || []).length > 0;
      if (statusFilter === 'pending' && played) return false;
      if (statusFilter === 'done' && !played) return false;
      if (statusFilter === 'queen' && Number(ch.multiplier) !== 2) return false;
      if (search) {
        const hay = `${ch.name} ${ch.rules} ${ch.bonusHint} ${(catMap[ch.category] || {}).name || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const listEl = document.getElementById('challenges-list');
    if (!filtered.length) {
      listEl.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <p>No hay pruebas con ese filtro.</p>
          <button type="button" class="btn btn-primary btn-sm mt-12" id="btn-empty-add-ch">+ Crear prueba personalizada</button>
        </div>
      `;
      const addBtn = document.getElementById('btn-empty-add-ch');
      if (addBtn) addBtn.addEventListener('click', () => openChallengeModal(null));
      return;
    }

    listEl.innerHTML = filtered.map((ch) => {
      const cat = catMap[ch.category] || { shortName: ch.category, icon: '🏆', color: '#94A3B8' };
      const resultsForCh = s.challengeResultsMap[ch.id] || [];
      const last = resultsForCh.length ? resultsForCh[resultsForCh.length - 1] : null;
      const isQueen = Number(ch.multiplier) === 2;
      const metric = Catalog.getMetricMeta(ch.metricType);

      let lastHtml = '';
      if (last) {
        const winLabel = last.winner === 'draw' ? 'Empate' : `Ganó ${last.winner === 'p1' ? p1.name : p2.name}`;
        const winColor = last.winner === 'p1' ? p1.color : last.winner === 'p2' ? p2.color : '#F5B700';
        const scoreStr = (last.p1Value || last.p2Value) ? `${esc(last.p1Value || '—')} vs ${esc(last.p2Value || '—')}` : 'Sin marca';
        lastHtml = `
          <div class="ch-last-result">
            <div>
              <strong style="color:${esc(winColor)}">${esc(winLabel)}</strong>
              <span class="text-muted"> · ${scoreStr}</span>
            </div>
            <span class="text-muted" style="font-size:11px;">${resultsForCh.length}x</span>
          </div>
        `;
      }

      return `
        <article class="ch-card ${isQueen ? 'queen' : ''}">
          <div class="ch-head">
            <div class="ch-title-wrap ch-clickable" data-detail-ch="${esc(ch.id)}" title="Ver ficha cara a cara y récords">
              <div class="ch-icon-tile" style="color:${esc(cat.color)};border-color:${esc(cat.color)}44;">${categorySvg(ch.category)}</div>
              <div style="min-width:0;">
                <div class="ch-name">${esc(ch.name)}</div>
                <div class="ch-tags">
                  <span class="tag" style="color:${esc(cat.color)};border-color:${esc(cat.color)}33;">${esc(cat.shortName)}</span>
                  ${isQueen ? '<span class="tag tag-gold">Reina x2</span>' : ''}
                  <span class="tag ${last ? 'tag-green' : 'tag-pending'}">${last ? 'Jugada' : 'Pendiente'}</span>
                  ${ch.handicap ? '<span class="tag tag-handicap">Hándicap</span>' : ''}
                  ${ch.unit ? `<span class="tag">${esc(ch.unit)}</span>` : ''}
                </div>
              </div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-edit-ch="${esc(ch.id)}" title="Editar prueba">Editar</button>
          </div>
          <p class="ch-rules">${esc(ch.rules || metric.hint)}</p>
          ${ch.handicap ? `<div class="ch-handicap-note"><strong>Hándicap:</strong> ${esc(ch.handicap)}</div>` : ''}
          ${ch.bonusHint ? `<div class="ch-bonus"><strong>Bonus (+${appState.tournament.scoring.bonus}):</strong> ${esc(ch.bonusHint)}</div>` : ''}
          ${lastHtml}
          <div class="ch-footer">
            <button type="button" class="btn btn-ghost btn-sm" data-detail-ch="${esc(ch.id)}">H2H / PRs</button>
            <button type="button" class="btn ${last ? 'btn-secondary' : 'btn-primary'} btn-sm" style="flex:1;" data-log-ch="${esc(ch.id)}" data-rematch="${last ? '1' : '0'}">
              ${last ? 'Revancha' : 'Registrar'}
            </button>
          </div>
        </article>
      `;
    }).join('');

    listEl.querySelectorAll('[data-log-ch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openResultModal(btn.dataset.logCh, null, btn.dataset.rematch === '1');
      });
    });
    listEl.querySelectorAll('[data-edit-ch]').forEach((btn) => {
      btn.addEventListener('click', () => openChallengeModal(btn.dataset.editCh));
    });
    listEl.querySelectorAll('[data-detail-ch]').forEach((el) => {
      el.addEventListener('click', () => openChallengeDetailModal(el.dataset.detailCh));
    });
  }

  function buildResultCardHtml(res, compact) {
    const ch = getChallengeById(res.challengeId) || { name: 'Prueba eliminada', icon: '🏆', multiplier: 1, unit: '', category: 'deportes' };
    const pts = Scoring.computeResultPoints(res, ch, appState.tournament.scoring);
    const { p1, p2 } = appState.tournament.players;
    const isQueen = pts.multiplier === 2;

    const p1Win = res.winner === 'p1';
    const p2Win = res.winner === 'p2';
    const confirmTag = res.confirmedByRival
      ? '<span class="tag tag-green">Validado</span>'
      : '<span class="tag tag-gold">Pendiente</span>';

    const showConfirmBtn = !res.confirmedByRival && (currentRole === 'ref' || currentRole !== res.loggedBy);
    const hasEvidence = Boolean(res.evidencePhoto || safeHttpUrl(res.evidenceUrl));
    const p1AllIn = pts.allInBy === 'p1' || pts.allInBy === 'both';
    const p2AllIn = pts.allInBy === 'p2' || pts.allInBy === 'both';
    const ref = getReferee();
    const refBadge = res.refereeStatus === 'verified'
      ? `<span class="tag tag-ref-verified" style="gap:5px;"><span class="mini-avatar" style="width:14px;height:14px;border-radius:3px;border-color:var(--gold);">${renderAvatarHtml(ref, '', ref.avatar || 'AR')}</span>${esc(ref.name || 'Árbitro')} · Oficial</span>`
      : res.refereeStatus === 'disputed'
        ? '<span class="tag tag-ref-disputed">Impugnado</span>'
        : '';

    return `
      <article class="h-card">
        <div class="h-top">
          <div class="h-title">
            <span style="color:${esc((Catalog.getCategoryMap()[ch.category] || {}).color || '#9AA3B2')};display:inline-flex;">${categorySvg(ch.category, 'ico-sm')}</span>
            <span>${esc(ch.name)}</span>
            ${isQueen ? '<span class="tag tag-gold">x2</span>' : ''}
            ${res.isRematch ? '<span class="tag">Revancha</span>' : ''}
            ${pts.allInBy !== 'none' ? '<span class="tag tag-allin">All-In</span>' : ''}
          </div>
          <span class="h-date">${esc(Scoring.formatShortDate(res.playedAt))}</span>
        </div>

        <div class="h-scoreline">
          <div class="h-side">
            <span class="h-player-name" style="color:${p1Win ? esc(p1.color) : 'var(--text-muted)'}">
              <span class="mini-avatar" style="border-color:${esc(p1.color)};">${renderAvatarHtml(p1, '', p1.avatar || 'DI')}</span>
              ${esc(p1.name)}${p1Win ? ' · WIN' : ''}
            </span>
            <span class="h-val">${esc(res.p1Value || (p1Win ? 'WIN' : res.winner === 'draw' ? 'EMPATE' : '—'))}</span>
            <span class="h-pts-pill" style="color:${pts.p1Total < 0 ? '#f0959d' : esc(p1.color)}">${formatSignedPts(pts.p1Total)} pts${pts.p1Bonus > 0 ? ' +B' : ''}${p1AllIn ? ' · AI' : ''}</span>
          </div>
          <span class="text-muted" style="font-size:10px;font-weight:700;letter-spacing:0.1em;">VS</span>
          <div class="h-side right">
            <span class="h-player-name" style="color:${p2Win ? esc(p2.color) : 'var(--text-muted)'}">
              ${p2Win ? 'WIN · ' : ''}${esc(p2.name)}
              <span class="mini-avatar" style="border-color:${esc(p2.color)};">${renderAvatarHtml(p2, '', p2.avatar || 'AL')}</span>
            </span>
            <span class="h-val">${esc(res.p2Value || (p2Win ? 'WIN' : res.winner === 'draw' ? 'EMPATE' : '—'))}</span>
            <span class="h-pts-pill" style="color:${pts.p2Total < 0 ? '#f0959d' : esc(p2.color)}">${formatSignedPts(pts.p2Total)} pts${pts.p2Bonus > 0 ? ' +B' : ''}${p2AllIn ? ' · AI' : ''}</span>
          </div>
        </div>

        ${res.bonusReason ? `<div class="field-hint text-gold">Bonus: ${esc(res.bonusReason)}</div>` : ''}
        ${res.refereeNote ? `<div class="field-hint" style="color:#ebd59e;">Veredicto ${esc(ref.name || 'Árbitro')}: ${esc(res.refereeNote)}</div>` : ''}
        ${!compact && res.notes ? `<p class="h-notes">"${esc(res.notes)}"</p>` : ''}

        <div class="h-actions">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${confirmTag}
            ${refBadge}
            ${hasEvidence ? `<button type="button" class="btn btn-ghost btn-sm" data-evidence-res="${esc(res.id)}">Evidencia</button>` : ''}
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${currentRole === 'ref' && res.refereeStatus !== 'verified' ? `<button type="button" class="btn btn-gold btn-sm" data-ref-verify="${esc(res.id)}">Validar oficial</button>` : ''}
            ${currentRole === 'ref' && res.refereeStatus !== 'disputed' ? `<button type="button" class="btn btn-danger btn-sm" data-ref-dispute="${esc(res.id)}">Impugnar</button>` : ''}
            ${showConfirmBtn && currentRole !== 'ref' ? `<button type="button" class="btn btn-gold btn-sm" data-confirm-res="${esc(res.id)}">Confirmar</button>` : ''}
            <button type="button" class="btn btn-ghost btn-sm" data-edit-res="${esc(res.id)}">Editar</button>
          </div>
        </div>
      </article>
    `;
  }

  function bindHistoryCardEvents(container) {
    container.querySelectorAll('[data-edit-res]').forEach((btn) => {
      btn.addEventListener('click', () => openResultModal(null, btn.dataset.editRes));
    });
    container.querySelectorAll('[data-confirm-res]').forEach((btn) => {
      btn.addEventListener('click', () => toggleConfirmResult(btn.dataset.confirmRes));
    });
    container.querySelectorAll('[data-evidence-res]').forEach((btn) => {
      btn.addEventListener('click', () => openEvidenceModal(btn.dataset.evidenceRes));
    });
    container.querySelectorAll('[data-ref-verify]').forEach((btn) => {
      btn.addEventListener('click', () => applyRefereeVerdict(btn.dataset.refVerify, 'verified'));
    });
    container.querySelectorAll('[data-ref-dispute]').forEach((btn) => {
      btn.addEventListener('click', () => applyRefereeVerdict(btn.dataset.refDispute, 'disputed'));
    });
  }

  async function applyRefereeVerdict(resultId, status) {
    const res = appState.results.find((r) => r.id === resultId);
    if (!res) return;
    const ref = getReferee();
    let note = res.refereeNote || '';
    if (status === 'disputed') {
      const input = prompt(`Motivo de la impugnación (${ref.name || 'Árbitro'}):`, note || 'Revisar marca o reglas.');
      if (input === null) return;
      note = input.trim().slice(0, 200);
    }
    const updated = {
      ...res,
      refereeStatus: status,
      refereeNote: note,
      confirmedByRival: status === 'verified' ? true : res.confirmedByRival,
      updatedAt: Date.now()
    };
    appState.results = appState.results.map((r) => (r.id === resultId ? updated : r));
    persistLocalState();
    renderAll();
    showToast(status === 'verified' ? 'Resultado sellado oficialmente por el árbitro.' : 'Resultado marcado como impugnado.', status === 'verified' ? 'success' : 'error');
    try {
      await FirebaseSync.syncResult(updated);
    } catch (_) {}
  }

  function renderHistory() {
    const s = getStandings();
    const statusFilter = document.getElementById('history-filter-status').value;
    const catFilter = document.getElementById('history-filter-cat').value;
    const catSel = document.getElementById('history-filter-cat');
    if (catSel.options.length <= 1) {
      Catalog.CATEGORIES.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name;
        catSel.appendChild(opt);
      });
    }

    const filtered = s.recentResults.filter((r) => {
      const ch = getChallengeById(r.challengeId);
      if (catFilter !== 'all' && (!ch || ch.category !== catFilter)) return false;
      if (statusFilter === 'pending' && r.confirmedByRival) return false;
      if (statusFilter === 'p1' && r.winner !== 'p1') return false;
      if (statusFilter === 'p2' && r.winner !== 'p2') return false;
      if (statusFilter === 'draw' && r.winner !== 'draw') return false;
      if (statusFilter === 'bonus' && r.bonusTo === 'none') return false;
      return true;
    });

    const listEl = document.getElementById('history-list');
    if (!filtered.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>No hay resultados registrados con este filtro.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered.map((r) => buildResultCardHtml(r, false)).join('');
    bindHistoryCardEvents(listEl);
  }

  function renderStats() {
    const s = getStandings();
    const { players } = appState.tournament;
    Charts.renderRadarChart(document.getElementById('radar-chart-container'), s.categoryBreakdown, players);
    Charts.renderProgressionChart(document.getElementById('progression-chart-container'), s.timeline, players);

    const tableEl = document.getElementById('stats-comparison-table');
    tableEl.innerHTML = `
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="border-bottom:1px solid var(--border);color:var(--text-muted);text-transform:uppercase;font-size:11px;">
              <th style="text-align:left;padding:8px 6px;">Categoría</th>
              <th style="text-align:center;padding:8px 6px;">Duelos</th>
              <th style="text-align:center;padding:8px 6px;color:${esc(players.p1.color)}">
                <span class="mini-avatar" style="background:${esc(players.p1.color)};border-color:${esc(players.p1.color)};margin-right:4px;">${renderAvatarHtml(players.p1, '', players.p1.avatar || 'DI')}</span>${esc(players.p1.name)}
              </th>
              <th style="text-align:center;padding:8px 6px;color:${esc(players.p2.color)}">
                <span class="mini-avatar" style="background:${esc(players.p2.color)};border-color:${esc(players.p2.color)};margin-right:4px;">${renderAvatarHtml(players.p2, '', players.p2.avatar || 'AL')}</span>${esc(players.p2.name)}
              </th>
              <th style="text-align:right;padding:8px 6px;">Líder</th>
            </tr>
          </thead>
          <tbody>
            ${s.categoryBreakdown.map((c) => {
              const leaderTxt = c.playedMatches === 0
                ? '—'
                : c.leader === 'tie'
                  ? 'Empate'
                  : c.leader === 'p1' ? players.p1.name : players.p2.name;
              const leaderColor = c.leader === 'p1' ? players.p1.color : c.leader === 'p2' ? players.p2.color : 'var(--text-muted)';
              return `
                <tr style="border-bottom:1px solid rgba(32,37,49,0.7);">
                  <td style="padding:10px 6px;font-weight:600;"><span class="cat-name-inline"><span style="color:${esc(c.color)}">${categorySvg(c.id, 'ico-sm')}</span>${esc(c.name)}</span></td>
                  <td style="text-align:center;padding:10px 6px;font-family:var(--font-mono);color:var(--text-muted);">${c.playedMatches}</td>
                  <td style="text-align:center;padding:10px 6px;font-family:var(--font-mono);font-weight:700;">${c.p1Points} pts <span class="text-muted" style="font-size:11px;">(${c.p1Wins}V)</span></td>
                  <td style="text-align:center;padding:10px 6px;font-family:var(--font-mono);font-weight:700;">${c.p2Points} pts <span class="text-muted" style="font-size:11px;">(${c.p2Wins}V)</span></td>
                  <td style="text-align:right;padding:10px 6px;font-weight:700;color:${esc(leaderColor)}">${esc(leaderTxt)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;

    const beltEl = document.getElementById('stats-belt-history');
    if (!s.belt.history.length) {
      beltEl.innerHTML = '<p class="section-sub">El cinturón lineal aún está vacante. Se conquista ganando una Prueba Reina (x2) o encadenando 3 victorias seguidas.</p>';
    } else {
      const currentOwner = s.belt.holder === 'p1' ? players.p1 : players.p2;
      beltEl.innerHTML = `
        <div class="belt-strip" style="margin-top:0;margin-bottom:10px;">
          <span class="belt-strip-left">Campeón actual: ${esc(currentOwner.name)}</span>
          <span class="belt-strip-right">${s.belt.defenses} defensa${s.belt.defenses === 1 ? '' : 's'} · Récord: ${players.p1.name} ${s.belt.maxDefenses.p1} / ${players.p2.name} ${s.belt.maxDefenses.p2}</span>
        </div>
        ${[...s.belt.history].reverse().map((ev) => {
          const nw = ev.newHolder === 'p1' ? players.p1 : players.p2;
          const pv = ev.prevHolder ? (ev.prevHolder === 'p1' ? players.p1.name : players.p2.name) : null;
          return `
            <div class="belt-history-item">
              <div>
                <strong style="color:${esc(nw.color)}">${esc(nw.name)}</strong>
                <span class="text-muted"> ${pv ? `destrona a ${esc(pv)}` : 'inaugura el cinturón'} · ${esc(ev.challengeName)}</span>
              </div>
              <div style="text-align:right;">
                <span class="tag tag-gold">${esc(ev.reason)}</span>
                <div class="h-date">${esc(Scoring.formatShortDate(ev.date))}</div>
              </div>
            </div>
          `;
        }).join('')}
      `;
    }

    const badgesEl = document.getElementById('stats-badges');
    if (!s.badges.length) {
      badgesEl.innerHTML = '<p class="section-sub">Las insignias se desbloquearán automáticamente en cuanto registréis resultados.</p>';
    } else {
      badgesEl.innerHTML = `<div class="badges-grid">${s.badges.map((b) => {
        const owner = b.player === 'p1' ? players.p1 : players.p2;
        return `
          <div class="badge-card" style="border-left-color:${esc(owner.color)};">
            <div class="badge-ico-box" style="color:${esc(owner.color)};">
              <svg class="ico" viewBox="0 0 24 24"><path d="M12 2l3 6 6.5.9-4.7 4.6 1.1 6.5L12 17l-5.9 3 1.1-6.5L2.5 8.9 9 8z"/></svg>
            </div>
            <div>
              <div class="badge-title">${esc(b.title)}</div>
              <div class="badge-desc"><strong style="color:${esc(owner.color)}">${esc(owner.name)}</strong> · ${esc(b.desc)}</div>
            </div>
          </div>
        `;
      }).join('')}</div>`;
    }
  }

  function renderSettingsPreviews() {
    const p1 = appState.tournament.players.p1;
    const p2 = appState.tournament.players.p2;
    const ref = getReferee();
    const p1Prev = document.getElementById('cfg-p1-photo-preview');
    const p2Prev = document.getElementById('cfg-p2-photo-preview');
    const refPrev = document.getElementById('cfg-ref-photo-preview');
    const p1Display = { ...p1, photo: photoDraft.p1 !== null ? photoDraft.p1 : p1.photo };
    const p2Display = { ...p2, photo: photoDraft.p2 !== null ? photoDraft.p2 : p2.photo };
    const refDisplay = { ...ref, photo: photoDraft.ref !== null ? photoDraft.ref : ref.photo };
    p1Prev.style.borderColor = p1.color || '#C8323F';
    p1Prev.style.background = p1.color || '#C8323F';
    p1Prev.innerHTML = renderAvatarHtml(p1Display, '', p1.avatar || 'DI');
    p2Prev.style.borderColor = p2.color || '#3B9AD9';
    p2Prev.style.background = p2.color || '#3B9AD9';
    p2Prev.innerHTML = renderAvatarHtml(p2Display, '', p2.avatar || 'AL');
    refPrev.style.borderColor = ref.color || '#C9A24B';
    refPrev.style.background = '#13161D';
    refPrev.innerHTML = renderAvatarHtml(refDisplay, '', ref.avatar || 'AR');
  }

  function renderSettingsForm() {
    const { tournament } = appState;
    const ref = getReferee();
    photoDraft = { p1: null, p2: null, ref: null };
    document.getElementById('cfg-tourney-name').value = tournament.name || '';
    document.getElementById('cfg-tourney-season').value = tournament.season || '';
    document.getElementById('cfg-p1-name').value = tournament.players.p1.name || '';
    document.getElementById('cfg-p1-nick').value = tournament.players.p1.nickname || '';
    document.getElementById('cfg-p1-avatar').value = tournament.players.p1.avatar || '';
    document.getElementById('cfg-p1-color').value = tournament.players.p1.color || '#C8323F';
    document.getElementById('cfg-p2-name').value = tournament.players.p2.name || '';
    document.getElementById('cfg-p2-nick').value = tournament.players.p2.nickname || '';
    document.getElementById('cfg-p2-avatar').value = tournament.players.p2.avatar || '';
    document.getElementById('cfg-p2-color').value = tournament.players.p2.color || '#3B9AD9';
    document.getElementById('cfg-ref-name').value = ref.name || 'Árbitro';
    document.getElementById('cfg-ref-nick').value = ref.nickname || '';
    document.getElementById('cfg-ref-avatar').value = ref.avatar || 'AR';
    document.getElementById('cfg-ref-color').value = ref.color || '#C9A24B';
    document.getElementById('cfg-score-win').value = tournament.scoring.win;
    document.getElementById('cfg-score-draw').value = tournament.scoring.draw;
    document.getElementById('cfg-score-loss').value = tournament.scoring.loss;
    document.getElementById('cfg-score-bonus').value = tournament.scoring.bonus;
    document.getElementById('cfg-score-allin-limit').value = tournament.scoring.allInLimit !== undefined ? tournament.scoring.allInLimit : 2;
    document.getElementById('cfg-score-allin-penalty').value = tournament.scoring.allInPenalty !== undefined ? tournament.scoring.allInPenalty : 1;
    renderSettingsPreviews();

    const storedCfg = FirebaseSync.getStoredConfig();
    if (storedCfg) {
      document.getElementById('fb-config-input').value = JSON.stringify(storedCfg, null, 2);
    }
    const storedRoom = FirebaseSync.getStoredRoom();
    if (storedRoom && storedRoom.roomId && !document.getElementById('fb-room-id').value) {
      document.getElementById('fb-room-id').value = storedRoom.roomId;
    }
    updateSyncUi(FirebaseSync.getStatus());
  }

  /* ====== MODALS ====== */
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  function renderEvidencePreview() {
    const img = document.getElementById('res-evidence-preview');
    const clearBtn = document.getElementById('btn-res-evidence-clear');
    if (resultDraft.evidencePhoto) {
      img.src = resultDraft.evidencePhoto;
      img.classList.remove('hidden');
      clearBtn.classList.remove('hidden');
    } else {
      img.src = '';
      img.classList.add('hidden');
      clearBtn.classList.add('hidden');
    }
  }

  function openResultModal(preselectChallengeId, editResultId, markRematch, fromScheduledObj) {
    const chSelect = document.getElementById('res-challenge');
    chSelect.innerHTML = appState.challenges
      .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}${Number(c.multiplier) === 2 ? ' (x2)' : ''}</option>`)
      .join('');

    const { p1, p2 } = appState.tournament.players;
    const s = getStandings();
    document.getElementById('res-p1-label').textContent = `Marca ${p1.name}`;
    document.getElementById('res-p2-label').textContent = `Marca ${p2.name}`;
    document.getElementById('win-btn-p1').textContent = p1.name;
    document.getElementById('win-btn-p2').textContent = p2.name;
    document.getElementById('bonus-btn-p1').textContent = p1.name;
    document.getElementById('bonus-btn-p2').textContent = p2.name;
    document.getElementById('allin-btn-p1').textContent = p1.name;
    document.getElementById('allin-btn-p2').textContent = p2.name;
    document.getElementById('res-bonus-amount').textContent = String(appState.tournament.scoring.bonus);
    document.getElementById('res-allin-hint').textContent = `(${p1.name}: ${s.allInRemaining.p1} · ${p2.name}: ${s.allInRemaining.p2} disp.)`;

    const existing = editResultId ? appState.results.find((r) => r.id === editResultId) : null;
    const delBtn = document.getElementById('btn-delete-result');

    if (existing) {
      document.getElementById('modal-result-title').textContent = 'Editar Resultado';
      document.getElementById('res-id').value = existing.id;
      chSelect.value = existing.challengeId;
      document.getElementById('res-date').value = existing.playedAt || todayIso();
      document.getElementById('res-p1-val').value = existing.p1Value || '';
      document.getElementById('res-p2-val').value = existing.p2Value || '';
      document.getElementById('res-bonus-reason').value = existing.bonusReason || '';
      document.getElementById('res-notes').value = existing.notes || '';
      document.getElementById('res-evidence-url').value = existing.evidenceUrl || '';
      document.getElementById('res-ref-note').value = existing.refereeNote || '';
      document.getElementById('res-is-rematch').checked = Boolean(existing.isRematch);
      document.getElementById('res-confirmed').checked = Boolean(existing.confirmedByRival);
      resultDraft = {
        winner: existing.winner,
        bonusTo: existing.bonusTo || 'none',
        allInBy: existing.allInBy || 'none',
        refereeStatus: existing.refereeStatus || 'none',
        winnerManual: true,
        evidencePhoto: existing.evidencePhoto || '',
        fromScheduled: false
      };
      delBtn.classList.remove('hidden');
    } else {
      document.getElementById('modal-result-title').textContent = markRematch ? 'Registrar Revancha' : 'Registrar Resultado';
      document.getElementById('res-id').value = '';
      if (preselectChallengeId) chSelect.value = preselectChallengeId;
      document.getElementById('res-date').value = todayIso();
      document.getElementById('res-p1-val').value = '';
      document.getElementById('res-p2-val').value = '';
      document.getElementById('res-bonus-reason').value = '';
      document.getElementById('res-notes').value = (fromScheduledObj && fromScheduledObj.handicapNote) ? `Hándicap: ${fromScheduledObj.handicapNote}` : '';
      document.getElementById('res-evidence-url').value = '';
      document.getElementById('res-ref-note').value = '';
      document.getElementById('res-is-rematch').checked = Boolean(markRematch);
      document.getElementById('res-confirmed').checked = currentRole === 'ref';
      resultDraft = {
        winner: 'p1',
        bonusTo: 'none',
        allInBy: (fromScheduledObj && fromScheduledObj.allInBy) || 'none',
        refereeStatus: currentRole === 'ref' ? 'verified' : 'none',
        winnerManual: false,
        evidencePhoto: '',
        fromScheduled: Boolean(fromScheduledObj)
      };
      delBtn.classList.add('hidden');
    }

    renderEvidencePreview();
    refreshResultModalMeta();
    updateResultButtons();
    updateResultPreview();
    openModal('modal-result');
  }

  function refreshResultModalMeta() {
    const ch = getChallengeById(document.getElementById('res-challenge').value);
    if (!ch) return;
    const metric = Catalog.getMetricMeta(ch.metricType);
    const hcp = ch.handicap ? ` · Hándicap: ${ch.handicap}` : '';
    document.getElementById('res-challenge-rules').textContent = `${metric.hint}${ch.unit ? ` (${ch.unit})` : ''} · ${ch.rules || ''}${hcp}`;
    document.getElementById('res-p1-val').placeholder = ch.unit ? `Ej: ${metric.placeholder.replace('Ej: ', '')} (${ch.unit})` : metric.placeholder;
    document.getElementById('res-p2-val').placeholder = ch.unit ? `Ej: ${metric.placeholder.replace('Ej: ', '')} (${ch.unit})` : metric.placeholder;
    document.getElementById('res-bonus-hint-box').textContent = ch.bonusHint
      ? `Hazaña sugerida: ${ch.bonusHint}`
      : 'Bonus extra por una hazaña destacada en este duelo.';
  }

  function maybeAutoSuggestWinner() {
    const ch = getChallengeById(document.getElementById('res-challenge').value);
    if (!ch) return;
    const p1v = document.getElementById('res-p1-val').value;
    const p2v = document.getElementById('res-p2-val').value;
    const suggested = Scoring.suggestWinner(p1v, p2v, ch.metricType);
    const hint = document.getElementById('res-auto-hint');
    if (suggested) {
      resultDraft.winner = suggested;
      hint.textContent = '(auto-detectado)';
      updateResultButtons();
      updateResultPreview();
    } else {
      hint.textContent = '';
    }
  }

  function updateResultButtons() {
    document.querySelectorAll('#res-winner-group .seg-btn').forEach((btn) => {
      btn.classList.remove('active', 'active-p1', 'active-p2');
      if (btn.dataset.winner === resultDraft.winner) {
        if (resultDraft.winner === 'p1') btn.classList.add('active-p1');
        else if (resultDraft.winner === 'p2') btn.classList.add('active-p2');
        else btn.classList.add('active');
      }
    });
    document.querySelectorAll('#res-bonus-group .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.bonus === resultDraft.bonusTo);
    });
    document.querySelectorAll('#res-allin-group .seg-btn').forEach((btn) => {
      btn.classList.remove('active', 'active-p1', 'active-p2');
      if (btn.dataset.allin === resultDraft.allInBy) {
        if (resultDraft.allInBy === 'p1') btn.classList.add('active-p1');
        else if (resultDraft.allInBy === 'p2') btn.classList.add('active-p2');
        else btn.classList.add('active');
      }
    });
    document.querySelectorAll('#res-ref-status-group .seg-btn').forEach((btn) => {
      btn.classList.remove('active', 'active-p1');
      if (btn.dataset.refstatus === resultDraft.refereeStatus) {
        btn.classList.add(resultDraft.refereeStatus === 'disputed' ? 'active-p1' : 'active');
      }
    });
  }

  function updateResultPreview() {
    const ch = getChallengeById(document.getElementById('res-challenge').value);
    const pts = Scoring.computeResultPoints(
      { winner: resultDraft.winner, bonusTo: resultDraft.bonusTo, allInBy: resultDraft.allInBy },
      ch,
      appState.tournament.scoring
    );
    const { p1, p2 } = appState.tournament.players;
    const d1 = [pts.p1Base, pts.p1AllInDelta ? formatSignedPts(pts.p1AllInDelta) : '', pts.p1Bonus ? `+${pts.p1Bonus}` : ''].filter(Boolean).join('');
    const d2 = [pts.p2Base, pts.p2AllInDelta ? formatSignedPts(pts.p2AllInDelta) : '', pts.p2Bonus ? `+${pts.p2Bonus}` : ''].filter(Boolean).join('');
    document.getElementById('res-points-preview').innerHTML = `
      <span style="color:${pts.p1Total < 0 ? '#f0959d' : esc(p1.color)}"><strong>${esc(p1.name)}:</strong> ${formatSignedPts(pts.p1Total)} pts (${d1 || '0'})</span>
      <span class="text-gold">${pts.multiplier === 2 ? 'x2 REINA' : 'x1'}${pts.allInBy !== 'none' ? ' · ALL-IN' : ''}</span>
      <span style="color:${pts.p2Total < 0 ? '#f0959d' : esc(p2.color)}"><strong>${esc(p2.name)}:</strong> ${formatSignedPts(pts.p2Total)} pts (${d2 || '0'})</span>
    `;
  }

  async function saveResultForm(e) {
    e.preventDefault();
    const idField = document.getElementById('res-id').value;
    const isEdit = Boolean(idField);
    const now = Date.now();
    const existing = isEdit ? appState.results.find((r) => r.id === idField) : null;

    const record = {
      id: isEdit ? idField : `res_${now}_${Math.random().toString(36).slice(2, 6)}`,
      challengeId: document.getElementById('res-challenge').value,
      playedAt: document.getElementById('res-date').value || todayIso(),
      p1Value: document.getElementById('res-p1-val').value.trim(),
      p2Value: document.getElementById('res-p2-val').value.trim(),
      winner: resultDraft.winner,
      bonusTo: resultDraft.bonusTo,
      bonusReason: document.getElementById('res-bonus-reason').value.trim(),
      notes: document.getElementById('res-notes').value.trim(),
      loggedBy: existing ? existing.loggedBy : currentRole,
      confirmedByRival: document.getElementById('res-confirmed').checked,
      isRematch: document.getElementById('res-is-rematch').checked,
      allInBy: resultDraft.allInBy || 'none',
      evidenceUrl: document.getElementById('res-evidence-url').value.trim(),
      evidencePhoto: resultDraft.evidencePhoto || '',
      refereeStatus: resultDraft.refereeStatus || 'none',
      refereeNote: document.getElementById('res-ref-note').value.trim(),
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now
    };

    if (isEdit) {
      appState.results = appState.results.map((r) => (r.id === record.id ? record : r));
    } else {
      appState.results.push(record);
      if (resultDraft.fromScheduled && appState.tournament.nextChallenge && appState.tournament.nextChallenge.challengeId === record.challengeId) {
        appState.tournament.nextChallenge = null;
        FirebaseSync.syncTournamentMeta(appState.tournament).catch(() => {});
      }
    }
    persistLocalState();
    closeModal('modal-result');
    renderAll();

    const ch = getChallengeById(record.challengeId);
    const winName = record.winner === 'draw' ? 'Empate registrado' : `Victoria de ${record.winner === 'p1' ? appState.tournament.players.p1.name : appState.tournament.players.p2.name}`;
    showToast(`${winName}${ch ? ` · ${ch.name}` : ''}`, 'success');

    try {
      await FirebaseSync.syncResult(record);
    } catch (err) {
      showToast('Guardado local; error al subir a Firebase.', 'error');
    }
  }

  async function deleteCurrentResult() {
    const id = document.getElementById('res-id').value;
    if (!id) return;
    if (!confirm('¿Eliminar este resultado de forma permanente?')) return;
    appState.results = appState.results.filter((r) => r.id !== id);
    persistLocalState();
    closeModal('modal-result');
    renderAll();
    showToast('Resultado eliminado.');
    try {
      await FirebaseSync.deleteResultCloud(id);
    } catch (_) {}
  }

  async function toggleConfirmResult(resultId) {
    const res = appState.results.find((r) => r.id === resultId);
    if (!res) return;
    const updated = { ...res, confirmedByRival: true, updatedAt: Date.now() };
    appState.results = appState.results.map((r) => (r.id === resultId ? updated : r));
    persistLocalState();
    renderAll();
    showToast('Resultado confirmado oficialmente.', 'success');
    try {
      await FirebaseSync.syncResult(updated);
    } catch (_) {}
  }

  function openChallengeModal(challengeId) {
    const catSel = document.getElementById('ch-category');
    const metricSel = document.getElementById('ch-metric-type');
    if (!catSel.options.length) {
      Catalog.CATEGORIES.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name;
        catSel.appendChild(opt);
      });
    }
    if (!metricSel.options.length) {
      Catalog.METRIC_TYPES.forEach((m) => {
        const opt = document.createElement('option');
        opt.value = m.id;
        opt.textContent = m.label;
        metricSel.appendChild(opt);
      });
    }

    const existing = challengeId ? getChallengeById(challengeId) : null;
    const delBtn = document.getElementById('btn-delete-challenge');
    if (existing) {
      document.getElementById('modal-challenge-title').textContent = 'Editar Prueba';
      document.getElementById('ch-id').value = existing.id;
      document.getElementById('ch-name').value = existing.name;
      document.getElementById('ch-icon').value = existing.icon || '🏆';
      catSel.value = existing.category;
      document.getElementById('ch-multiplier').value = String(existing.multiplier || 1);
      metricSel.value = existing.metricType || 'winner_only';
      document.getElementById('ch-unit').value = existing.unit || '';
      document.getElementById('ch-rules').value = existing.rules || '';
      document.getElementById('ch-bonus-hint').value = existing.bonusHint || '';
      document.getElementById('ch-handicap').value = existing.handicap || '';
      delBtn.classList.remove('hidden');
    } else {
      document.getElementById('modal-challenge-title').textContent = 'Nueva Prueba';
      document.getElementById('ch-id').value = '';
      document.getElementById('ch-name').value = '';
      document.getElementById('ch-icon').value = '🏆';
      catSel.value = activeCatFilter !== 'all' ? activeCatFilter : 'deportes';
      document.getElementById('ch-multiplier').value = '1';
      metricSel.value = 'score_higher';
      document.getElementById('ch-unit').value = '';
      document.getElementById('ch-rules').value = '';
      document.getElementById('ch-bonus-hint').value = '';
      document.getElementById('ch-handicap').value = '';
      delBtn.classList.add('hidden');
    }
    openModal('modal-challenge');
  }

  async function saveChallengeForm(e) {
    e.preventDefault();
    const idField = document.getElementById('ch-id').value;
    const isEdit = Boolean(idField);
    const existing = isEdit ? getChallengeById(idField) : null;
    const ch = {
      id: isEdit ? idField : `ch_custom_${Date.now()}`,
      name: document.getElementById('ch-name').value.trim(),
      icon: document.getElementById('ch-icon').value.trim() || '🏆',
      category: document.getElementById('ch-category').value,
      multiplier: Number(document.getElementById('ch-multiplier').value) === 2 ? 2 : 1,
      metricType: document.getElementById('ch-metric-type').value,
      unit: document.getElementById('ch-unit').value.trim(),
      rules: document.getElementById('ch-rules').value.trim(),
      bonusHint: document.getElementById('ch-bonus-hint').value.trim(),
      handicap: document.getElementById('ch-handicap').value.trim(),
      isCustom: existing ? Boolean(existing.isCustom) : true
    };
    if (!ch.name) return;

    if (isEdit) {
      appState.challenges = appState.challenges.map((c) => (c.id === ch.id ? ch : c));
    } else {
      appState.challenges.push(ch);
    }
    persistLocalState();
    closeModal('modal-challenge');
    renderAll();
    showToast(isEdit ? 'Prueba actualizada.' : 'Prueba añadida al catálogo.', 'success');
    try {
      await FirebaseSync.syncChallenge(ch);
    } catch (_) {}
  }

  async function deleteCurrentChallenge() {
    const id = document.getElementById('ch-id').value;
    if (!id) return;
    if (!confirm('¿Eliminar esta prueba del catálogo?')) return;
    appState.challenges = appState.challenges.filter((c) => c.id !== id);
    persistLocalState();
    closeModal('modal-challenge');
    renderAll();
    showToast('Prueba eliminada.');
    try {
      await FirebaseSync.deleteChallengeCloud(id);
    } catch (_) {}
  }

  /* ====== ROULETTE ====== */
  function openRouletteModal() {
    const sel = document.getElementById('roulette-cat');
    if (sel.options.length <= 1) {
      Catalog.CATEGORIES.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name;
        sel.appendChild(opt);
      });
    }
    roulettePickedId = null;
    document.getElementById('roulette-emoji').innerHTML = '<svg class="ico ico-lg" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.2"/><circle cx="15.5" cy="15.5" r="1.2"/><circle cx="12" cy="12" r="1.2"/></svg>';
    document.getElementById('roulette-name').textContent = 'Siguiente enfrentamiento';
    document.getElementById('roulette-meta').textContent = 'Pulsa sortear para elegir una disciplina pendiente.';
    document.getElementById('btn-roulette-log').classList.add('hidden');
    openModal('modal-roulette');
  }

  function spinRoulette() {
    if (rouletteTimer) clearInterval(rouletteTimer);
    const s = getStandings();
    const cat = document.getElementById('roulette-cat').value;
    let pool = appState.challenges.filter((c) => {
      if (cat !== 'all' && c.category !== cat) return false;
      return (s.challengeResultsMap[c.id] || []).length === 0;
    });
    if (!pool.length) {
      pool = appState.challenges.filter((c) => cat === 'all' || c.category === cat);
    }
    if (!pool.length) {
      showToast('No hay pruebas en esta categoría.', 'error');
      return;
    }

    const stage = document.getElementById('roulette-stage');
    stage.classList.add('spinning');
    document.getElementById('btn-roulette-log').classList.add('hidden');
    let ticks = 0;
    const totalTicks = 18;
    const catMap = Catalog.getCategoryMap();

    rouletteTimer = setInterval(() => {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const catInfo = catMap[pick.category];
      document.getElementById('roulette-emoji').innerHTML = categorySvg(pick.category, 'ico-lg');
      document.getElementById('roulette-emoji').style.color = catInfo ? catInfo.color : 'var(--gold)';
      document.getElementById('roulette-name').textContent = pick.name;
      document.getElementById('roulette-meta').textContent = `${catInfo ? catInfo.name : ''}${Number(pick.multiplier) === 2 ? ' · Prueba Reina x2' : ''}`;
      ticks += 1;
      if (ticks >= totalTicks) {
        clearInterval(rouletteTimer);
        rouletteTimer = null;
        stage.classList.remove('spinning');
        roulettePickedId = pick.id;
        document.getElementById('roulette-meta').textContent = pick.rules || 'Disciplina seleccionada.';
        document.getElementById('btn-roulette-log').classList.remove('hidden');
      }
    }, 85);
  }

  /* ====== CHALLENGE DETAIL / H2H & PRs ====== */
  function openChallengeDetailModal(challengeId) {
    const ch = getChallengeById(challengeId);
    if (!ch) return;
    detailChallengeId = ch.id;
    const profile = Scoring.computeChallengeProfile(ch, appState.results, appState.tournament.scoring);
    const cat = Catalog.getCategoryMap()[ch.category] || { name: ch.category, color: '#9AA3B2' };
    const { p1, p2 } = appState.tournament.players;
    const rec = profile.overallRecord;

    document.getElementById('detail-ch-title').textContent = ch.name;
    document.getElementById('detail-ch-body').innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <span class="tag" style="color:${esc(cat.color)};border-color:${esc(cat.color)}44;">${esc(cat.name)}</span>
        ${Number(ch.multiplier) === 2 ? '<span class="tag tag-gold">Prueba Reina x2</span>' : '<span class="tag">Estándar x1</span>'}
        ${ch.unit ? `<span class="tag">${esc(ch.unit)}</span>` : ''}
      </div>
      <p class="ch-rules">${esc(ch.rules || '')}</p>
      ${ch.handicap ? `<div class="ch-handicap-note"><strong>Hándicap pactado:</strong> ${esc(ch.handicap)}</div>` : ''}
      ${ch.bonusHint ? `<div class="ch-bonus"><strong>Bonus (+${appState.tournament.scoring.bonus}):</strong> ${esc(ch.bonusHint)}</div>` : ''}

      <div class="pr-grid">
        <div class="pr-card">
          <div class="pr-label">Cara a cara</div>
          <div class="pr-val"><span style="color:${esc(p1.color)}">${profile.p1Wins}</span>-${profile.draws}-<span style="color:${esc(p2.color)}">${profile.p2Wins}</span></div>
          <div class="pr-sub">${profile.p1Points} vs ${profile.p2Points} pts</div>
        </div>
        <div class="pr-card">
          <div class="pr-label">PR ${esc(p1.name)}</div>
          <div class="pr-val" style="color:${esc(p1.color)}">${esc(profile.p1Best ? profile.p1Best.value : '—')}</div>
          <div class="pr-sub">${profile.p1Best ? esc(Scoring.formatShortDate(profile.p1Best.date)) : 'Sin marca'}</div>
        </div>
        <div class="pr-card">
          <div class="pr-label">PR ${esc(p2.name)}</div>
          <div class="pr-val" style="color:${esc(p2.color)}">${esc(profile.p2Best ? profile.p2Best.value : '—')}</div>
          <div class="pr-sub">${profile.p2Best ? esc(Scoring.formatShortDate(profile.p2Best.date)) : 'Sin marca'}</div>
        </div>
      </div>

      ${rec ? `<div class="belt-strip" style="margin-top:0;"><span class="belt-strip-left">Récord absoluto: ${esc(rec.value)}</span><span class="belt-strip-right">${esc(rec.player === 'p1' ? p1.name : p2.name)} · ${esc(Scoring.formatShortDate(rec.date))}</span></div>` : ''}

      <div class="divider"></div>
      <div class="card-title" style="font-size:14px;margin-bottom:4px;"><span>Historial en esta disciplina (${profile.totalPlayed})</span></div>
      ${profile.results.length
        ? `<div class="history-list">${profile.results.map((r) => buildResultCardHtml(r, false)).join('')}</div>`
        : '<p class="section-sub">Aún no se ha disputado ningún duelo en esta prueba.</p>'
      }
    `;
    bindHistoryCardEvents(document.getElementById('detail-ch-body'));
    openModal('modal-challenge-detail');
  }

  /* ====== SCHEDULE NEXT FIGHT ====== */
  function openScheduleModal(preselectChallengeId) {
    const sel = document.getElementById('sch-challenge');
    sel.innerHTML = appState.challenges
      .map((c) => `<option value="${esc(c.id)}">${esc(c.name)}${Number(c.multiplier) === 2 ? ' (x2)' : ''}</option>`)
      .join('');
    const { p1, p2 } = appState.tournament.players;
    const chgSel = document.getElementById('sch-challenger');
    chgSel.options[1].textContent = p1.name;
    chgSel.options[2].textContent = p2.name;
    const aiSel = document.getElementById('sch-allin');
    aiSel.options[1].textContent = p1.name;
    aiSel.options[2].textContent = p2.name;

    const existing = appState.tournament.nextChallenge;
    const cancelBtn = document.getElementById('btn-cancel-schedule');
    if (existing && existing.challengeId) {
      sel.value = preselectChallengeId || existing.challengeId;
      document.getElementById('sch-datetime').value = existing.scheduledAt || '';
      document.getElementById('sch-location').value = existing.location || '';
      chgSel.value = existing.challenger || 'both';
      aiSel.value = existing.allInBy || 'none';
      document.getElementById('sch-handicap').value = existing.handicapNote || '';
      document.getElementById('sch-notes').value = existing.notes || '';
      cancelBtn.classList.remove('hidden');
    } else {
      if (preselectChallengeId) sel.value = preselectChallengeId;
      const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
      tomorrow.setMinutes(0, 0, 0);
      const localIso = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      document.getElementById('sch-datetime').value = localIso;
      document.getElementById('sch-location').value = '';
      chgSel.value = 'both';
      aiSel.value = 'none';
      document.getElementById('sch-handicap').value = '';
      document.getElementById('sch-notes').value = '';
      cancelBtn.classList.add('hidden');
    }
    openModal('modal-schedule');
  }

  async function saveScheduleForm(e) {
    e.preventDefault();
    appState.tournament.nextChallenge = {
      challengeId: document.getElementById('sch-challenge').value,
      scheduledAt: document.getElementById('sch-datetime').value,
      location: document.getElementById('sch-location').value.trim(),
      challenger: document.getElementById('sch-challenger').value,
      allInBy: document.getElementById('sch-allin').value,
      handicapNote: document.getElementById('sch-handicap').value.trim(),
      notes: document.getElementById('sch-notes').value.trim()
    };
    persistLocalState();
    closeModal('modal-schedule');
    renderAll();
    showToast('Desafío añadido a la cartelera.', 'success');
    try {
      await FirebaseSync.syncTournamentMeta(appState.tournament);
    } catch (_) {}
  }

  async function cancelScheduledFight() {
    appState.tournament.nextChallenge = null;
    persistLocalState();
    closeModal('modal-schedule');
    renderAll();
    showToast('Desafío cancelado.');
    try {
      await FirebaseSync.syncTournamentMeta(appState.tournament);
    } catch (_) {}
  }

  /* ====== FIGHT POSTER PNG ====== */
  async function refreshPosterCanvas() {
    document.querySelectorAll('#poster-mode-group .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.posterMode === posterMode);
    });
    const canvas = document.getElementById('poster-canvas');
    await Poster.renderPosterCanvas(canvas, appState, getStandings(), posterMode);
  }

  async function openPosterModal(mode) {
    posterMode = mode || 'overview';
    openModal('modal-poster');
    await refreshPosterCanvas();
  }

  /* ====== EVIDENCE LIGHTBOX ====== */
  function openEvidenceModal(resultId) {
    const res = appState.results.find((r) => r.id === resultId);
    if (!res) return;
    const ch = getChallengeById(res.challengeId);
    const safeUrl = safeHttpUrl(res.evidenceUrl);
    document.getElementById('modal-evidence-title').textContent = `Evidencia · ${ch ? ch.name : 'Duelo'}`;
    document.getElementById('evidence-modal-body').innerHTML = `
      ${res.evidencePhoto ? `<img src="${esc(res.evidencePhoto)}" alt="Evidencia del resultado" class="evidence-lightbox-img">` : ''}
      ${safeUrl ? `<a href="${esc(safeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-block">Abrir enlace externo</a>` : ''}
      ${res.notes ? `<p class="h-notes">"${esc(res.notes)}"</p>` : ''}
    `;
    openModal('modal-evidence');
  }

  /* ====== SETTINGS & DATA ====== */
  async function saveTournamentSettings(e) {
    e.preventDefault();
    const p1Photo = photoDraft.p1 !== null ? photoDraft.p1 : (appState.tournament.players.p1.photo || '');
    const p2Photo = photoDraft.p2 !== null ? photoDraft.p2 : (appState.tournament.players.p2.photo || '');
    const prevRef = getReferee();
    const refPhoto = photoDraft.ref !== null ? photoDraft.ref : (prevRef.photo || '');
    appState.tournament = {
      name: document.getElementById('cfg-tourney-name').value.trim() || 'WHO IS BEST BIGHEAD',
      season: document.getElementById('cfg-tourney-season').value.trim() || 'Temporada 1',
      players: {
        p1: {
          name: document.getElementById('cfg-p1-name').value.trim() || 'Diego',
          nickname: document.getElementById('cfg-p1-nick').value.trim(),
          avatar: document.getElementById('cfg-p1-avatar').value.trim() || 'DI',
          photo: p1Photo,
          color: document.getElementById('cfg-p1-color').value || '#C8323F'
        },
        p2: {
          name: document.getElementById('cfg-p2-name').value.trim() || 'Álvaro',
          nickname: document.getElementById('cfg-p2-nick').value.trim(),
          avatar: document.getElementById('cfg-p2-avatar').value.trim() || 'AL',
          photo: p2Photo,
          color: document.getElementById('cfg-p2-color').value || '#3B9AD9'
        }
      },
      referee: {
        name: document.getElementById('cfg-ref-name').value.trim() || 'Árbitro',
        nickname: document.getElementById('cfg-ref-nick').value.trim(),
        avatar: document.getElementById('cfg-ref-avatar').value.trim() || 'AR',
        photo: refPhoto,
        color: document.getElementById('cfg-ref-color').value || '#C9A24B'
      },
      scoring: {
        win: Math.max(0, Number(document.getElementById('cfg-score-win').value) || 0),
        draw: Math.max(0, Number(document.getElementById('cfg-score-draw').value) || 0),
        loss: Math.max(0, Number(document.getElementById('cfg-score-loss').value) || 0),
        bonus: Math.max(0, Number(document.getElementById('cfg-score-bonus').value) || 0),
        allInLimit: Math.max(0, Math.min(20, Number(document.getElementById('cfg-score-allin-limit').value) || 0)),
        allInPenalty: Math.max(0, Math.min(20, Number(document.getElementById('cfg-score-allin-penalty').value) || 0))
      },
      nextChallenge: appState.tournament.nextChallenge || null
    };
    persistLocalState();
    renderAll();
    showToast('Configuración guardada.', 'success');
    try {
      await FirebaseSync.syncTournamentMeta(appState.tournament);
    } catch (_) {}
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `overall-rivals-backup-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado.', 'success');
  }

  function importJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !parsed.tournament || !Array.isArray(parsed.challenges)) {
          throw new Error('Formato no válido');
        }
        appState = {
          tournament: parsed.tournament,
          challenges: parsed.challenges,
          results: Array.isArray(parsed.results) ? parsed.results : []
        };
        persistLocalState();
        renderAll();
        showToast('Respaldo importado correctamente.', 'success');
      } catch (err) {
        showToast('No se pudo importar: archivo JSON inválido.', 'error');
      }
    };
    reader.readAsText(file);
  }

  function loadDemoData() {
    if (appState.results.length > 0 && !confirm('Esto sustituirá los resultados actuales por 8 duelos de demostración. ¿Continuar?')) {
      return;
    }
    appState.results = deepClone(Catalog.getDemoResults());
    persistLocalState();
    renderAll();
    switchView('dashboard');
    showToast('Demo cargada: 8 duelos listos para explorar.', 'success');
  }

  function resetSeason() {
    if (!confirm('¿Borrar todos los resultados registrados de esta temporada? (Se conservan las pruebas y jugadores)')) return;
    appState.results = [];
    persistLocalState();
    renderAll();
    showToast('Resultados reiniciados.');
  }

  /* ====== FIREBASE SYNC HOOKS ====== */
  function setupFirebase() {
    FirebaseSync.setHandlers({
      status: (st) => updateSyncUi(st),
      tournament: (data) => {
        if (!data || !data.players) return;
        const localP1Photo = appState.tournament.players.p1.photo || '';
        const localP2Photo = appState.tournament.players.p2.photo || '';
        const localRef = getReferee();
        const incomingRef = data.referee || localRef;
        appState.tournament = {
          name: data.name || appState.tournament.name,
          season: data.season || appState.tournament.season,
          players: {
            p1: { ...data.players.p1, photo: data.players.p1.photo || localP1Photo },
            p2: { ...data.players.p2, photo: data.players.p2.photo || localP2Photo }
          },
          referee: { ...incomingRef, photo: incomingRef.photo || localRef.photo },
          scoring: { ...appState.tournament.scoring, ...(data.scoring || {}) },
          nextChallenge: data.nextChallenge !== undefined ? data.nextChallenge : appState.tournament.nextChallenge
        };
        persistLocalState();
        renderAll();
      },
      challenges: (list) => {
        if (!Array.isArray(list) || !list.length) return;
        appState.challenges = mergeWithDefaultCatalog(list).sort((a, b) => String(a.name).localeCompare(String(b.name)));
        persistLocalState();
        renderAll();
      },
      results: (list) => {
        if (!Array.isArray(list)) return;
        const localPhotos = {};
        appState.results.forEach((r) => { if (r.evidencePhoto) localPhotos[r.id] = r.evidencePhoto; });
        appState.results = list.map((r) => ({ ...r, evidencePhoto: r.evidencePhoto || localPhotos[r.id] || '' }));
        persistLocalState();
        renderAll();
      }
    });

    const invite = FirebaseSync.readInviteFromUrl();
    if (invite.embeddedCfg) {
      showToast('Configuración de Firebase cargada desde el enlace.', 'success');
    }
    if (invite.room) {
      document.getElementById('invite-room-input').value = invite.room;
      document.getElementById('fb-room-id').value = invite.room;
      const storedRoom = FirebaseSync.getStoredRoom();
      if (!storedRoom || storedRoom.roomId !== invite.room) {
        openModal('modal-invite');
      }
    }

    FirebaseSync.autoReconnect();
  }

  /* ====== EVENT BINDINGS ====== */
  function bindEvents() {
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.getElementById('sync-status-btn').addEventListener('click', () => switchView('settings'));
    document.getElementById('btn-go-confirm').addEventListener('click', () => {
      document.getElementById('history-filter-status').value = 'pending';
      switchView('history');
    });
    document.getElementById('btn-see-all-history').addEventListener('click', () => switchView('history'));

    document.getElementById('active-role-select').addEventListener('change', (e) => {
      currentRole = e.target.value;
      localStorage.setItem(ROLE_KEY, currentRole);
      renderAll();
    });

    document.getElementById('btn-open-roulette').addEventListener('click', openRouletteModal);
    document.getElementById('btn-new-challenge').addEventListener('click', () => openChallengeModal(null));
    document.getElementById('btn-history-log').addEventListener('click', () => openResultModal(null, null));

    document.getElementById('challenge-search').addEventListener('input', renderChallenges);
    document.getElementById('challenge-status-filter').addEventListener('change', renderChallenges);
    document.getElementById('history-filter-status').addEventListener('change', renderHistory);
    document.getElementById('history-filter-cat').addEventListener('change', renderHistory);

    // Close modals
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.classList.remove('open');
      });
    });

    // Result modal
    document.getElementById('res-challenge').addEventListener('change', () => {
      refreshResultModalMeta();
      maybeAutoSuggestWinner();
      updateResultPreview();
    });
    document.getElementById('res-p1-val').addEventListener('input', maybeAutoSuggestWinner);
    document.getElementById('res-p2-val').addEventListener('input', maybeAutoSuggestWinner);
    document.querySelectorAll('#res-winner-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        resultDraft.winner = btn.dataset.winner;
        resultDraft.winnerManual = true;
        document.getElementById('res-auto-hint').textContent = '';
        updateResultButtons();
        updateResultPreview();
      });
    });
    document.querySelectorAll('#res-bonus-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        resultDraft.bonusTo = btn.dataset.bonus;
        updateResultButtons();
        updateResultPreview();
      });
    });
    document.querySelectorAll('#res-allin-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        resultDraft.allInBy = btn.dataset.allin;
        updateResultButtons();
        updateResultPreview();
      });
    });
    document.querySelectorAll('#res-ref-status-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        resultDraft.refereeStatus = btn.dataset.refstatus;
        if (resultDraft.refereeStatus === 'verified') {
          document.getElementById('res-confirmed').checked = true;
        }
        updateResultButtons();
      });
    });
    document.getElementById('btn-res-evidence-pick').addEventListener('click', () => {
      document.getElementById('res-evidence-file').click();
    });
    document.getElementById('res-evidence-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        resultDraft.evidencePhoto = await compressImageToDataUrl(file, 960, true);
        renderEvidencePreview();
        showToast('Evidencia adjuntada.', 'success');
      } catch (err) {
        showToast(err.message || 'No se pudo cargar la foto.', 'error');
      }
      e.target.value = '';
    });
    document.getElementById('btn-res-evidence-clear').addEventListener('click', () => {
      resultDraft.evidencePhoto = '';
      renderEvidencePreview();
    });
    document.getElementById('form-result').addEventListener('submit', saveResultForm);
    document.getElementById('btn-delete-result').addEventListener('click', deleteCurrentResult);

    // Challenge detail modal actions
    document.getElementById('btn-detail-edit').addEventListener('click', () => {
      closeModal('modal-challenge-detail');
      if (detailChallengeId) openChallengeModal(detailChallengeId);
    });
    document.getElementById('btn-detail-schedule').addEventListener('click', () => {
      closeModal('modal-challenge-detail');
      if (detailChallengeId) openScheduleModal(detailChallengeId);
    });
    document.getElementById('btn-detail-log').addEventListener('click', () => {
      const chId = detailChallengeId;
      closeModal('modal-challenge-detail');
      if (chId) {
        const played = appState.results.some((r) => r.challengeId === chId);
        openResultModal(chId, null, played);
      }
    });

    // Schedule modal
    document.getElementById('form-schedule').addEventListener('submit', saveScheduleForm);
    document.getElementById('btn-cancel-schedule').addEventListener('click', cancelScheduledFight);

    // Poster modal
    document.querySelectorAll('#poster-mode-group .seg-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        posterMode = btn.dataset.posterMode;
        await refreshPosterCanvas();
      });
    });
    document.getElementById('btn-poster-download').addEventListener('click', () => {
      const canvas = document.getElementById('poster-canvas');
      Poster.downloadPoster(canvas, `who-is-best-bighead-${posterMode}-${todayIso()}.png`);
      showToast('Póster PNG descargado.', 'success');
    });
    document.getElementById('btn-poster-copy').addEventListener('click', async () => {
      try {
        await Poster.copyPosterToClipboard(document.getElementById('poster-canvas'));
        showToast('Póster copiado al portapapeles.', 'success');
      } catch (err) {
        showToast(err.message || 'Usa Descargar PNG.', 'error');
      }
    });

    // Challenge modal
    document.getElementById('form-challenge').addEventListener('submit', saveChallengeForm);
    document.getElementById('btn-delete-challenge').addEventListener('click', deleteCurrentChallenge);

    // Roulette
    document.getElementById('btn-spin-roulette').addEventListener('click', spinRoulette);
    document.getElementById('btn-roulette-log').addEventListener('click', () => {
      closeModal('modal-roulette');
      if (roulettePickedId) openResultModal(roulettePickedId, null);
    });

    // Settings
    document.getElementById('form-tournament').addEventListener('submit', saveTournamentSettings);
    ['p1', 'p2', 'ref'].forEach((slot) => {
      const defaultPhoto = slot === 'p1' ? 'avatars/diego.jpg?v=5' : slot === 'p2' ? 'avatars/alvaro.jpg?v=5' : 'avatars/referee.jpg?v=5';
      document.getElementById(`btn-${slot}-photo-pick`).addEventListener('click', () => {
        document.getElementById(`cfg-${slot}-photo-input`).click();
      });
      document.getElementById(`cfg-${slot}-photo-input`).addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          photoDraft[slot] = await compressImageToDataUrl(file, 240);
          renderSettingsPreviews();
          showToast('Foto cargada. Pulsa Guardar configuración para aplicarla.', 'success');
        } catch (err) {
          showToast(err.message || 'No se pudo cargar la foto.', 'error');
        }
        e.target.value = '';
      });
      document.getElementById(`btn-${slot}-photo-reset`).addEventListener('click', () => {
        photoDraft[slot] = defaultPhoto;
        renderSettingsPreviews();
        showToast('Foto original restaurada. Pulsa Guardar configuración.');
      });
    });
    document.getElementById('btn-sync-catalog-cloud').addEventListener('click', async () => {
      try {
        const count = await FirebaseSync.syncAllChallengesBatch(appState.challenges);
        await FirebaseSync.syncTournamentMeta(appState.tournament);
        showToast(`Catálogo (${count} pruebas) y árbitro sincronizados en la nube.`, 'success');
      } catch (err) {
        showToast(err.message || 'No se pudo sincronizar el catálogo.', 'error');
      }
    });
    document.getElementById('btn-load-demo').addEventListener('click', loadDemoData);
    document.getElementById('btn-export-json').addEventListener('click', exportJson);
    document.getElementById('btn-import-json').addEventListener('click', () => {
      document.getElementById('import-file-input').click();
    });
    document.getElementById('import-file-input').addEventListener('change', (e) => {
      importJsonFile(e.target.files[0]);
      e.target.value = '';
    });
    document.getElementById('btn-reset-season').addEventListener('click', resetSeason);

    // Firebase buttons
    document.getElementById('btn-save-fb-config').addEventListener('click', () => {
      try {
        const cfg = FirebaseSync.parseFirebaseConfigInput(document.getElementById('fb-config-input').value);
        FirebaseSync.saveConfig(cfg);
        showToast('Configuración de Firebase guardada.', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.getElementById('btn-clear-fb-config').addEventListener('click', () => {
      if (!confirm('¿Borrar la configuración de Firebase de este navegador?')) return;
      FirebaseSync.clearConfig();
      document.getElementById('fb-config-input').value = '';
      showToast('Configuración borrada.');
    });

    document.getElementById('btn-create-room').addEventListener('click', async () => {
      try {
        const roomId = document.getElementById('fb-room-id').value;
        const pin = document.getElementById('fb-room-pin').value;
        await FirebaseSync.createRoom(roomId, pin, appState);
        showToast('Sala creada y sincronizada en tiempo real.', 'success');
      } catch (err) {
        showToast(err.message || 'No se pudo crear la sala.', 'error');
      }
    });

    document.getElementById('btn-join-room').addEventListener('click', async () => {
      try {
        const roomId = document.getElementById('fb-room-id').value;
        const pin = document.getElementById('fb-room-pin').value;
        await FirebaseSync.joinRoom(roomId, pin);
        showToast('Conectado a la sala en tiempo real.', 'success');
      } catch (err) {
        showToast(err.message || 'No se pudo unir a la sala.', 'error');
      }
    });

    document.getElementById('btn-disconnect-room').addEventListener('click', () => {
      FirebaseSync.clearRoomSession();
      FirebaseSync.disconnect();
      showToast('Desconectado. Sigues en modo local.');
    });

    document.getElementById('btn-copy-invite').addEventListener('click', async () => {
      const link = document.getElementById('invite-link-box').textContent;
      try {
        await navigator.clipboard.writeText(link);
        showToast('Enlace de invitación copiado.', 'success');
      } catch (_) {
        showToast('Selecciona y copia el enlace manualmente.', 'error');
      }
    });

    document.getElementById('form-invite').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const roomId = document.getElementById('invite-room-input').value;
        const pin = document.getElementById('invite-pin-input').value;
        await FirebaseSync.joinRoom(roomId, pin);
        closeModal('modal-invite');
        showToast('¡Dentro del torneo! Sincronización en vivo activa.', 'success');
      } catch (err) {
        showToast(err.message || 'PIN incorrecto.', 'error');
      }
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  function init() {
    bindEvents();
    renderAll();
    setupFirebase();
    registerServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
