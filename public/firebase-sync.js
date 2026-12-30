(function () {
  window.OverallApp = window.OverallApp || {};

  const STORAGE_FB_CONFIG = 'overall_rivals_fb_config';
  const STORAGE_FB_ROOM = 'overall_rivals_fb_room';
  const FIREBASE_SDK_VERSION = '11.1.0';

  let sdk = null;
  let fbApp = null;
  let fbAuth = null;
  let fbDb = null;
  let activeConfigKey = '';
  let unsubs = [];
  let state = {
    status: 'disconnected', // disconnected | connecting | connected | error
    message: 'Modo local',
    roomId: null,
    uid: null
  };
  let listeners = {
    status: null,
    tournament: null,
    challenges: null,
    results: null
  };

  function setHandlers(handlers) {
    listeners = { ...listeners, ...(handlers || {}) };
  }

  function updateStatus(status, message) {
    state.status = status;
    state.message = message || '';
    if (typeof listeners.status === 'function') {
      listeners.status({ ...state });
    }
  }

  function getStatus() {
    return { ...state };
  }

  function getStoredConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_FB_CONFIG);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.apiKey && parsed.projectId) return parsed;
      }
    } catch (_) {}
    if (window.OVERALL_FIREBASE_CONFIG && window.OVERALL_FIREBASE_CONFIG.apiKey && window.OVERALL_FIREBASE_CONFIG.projectId) {
      return window.OVERALL_FIREBASE_CONFIG;
    }
    return null;
  }

  function saveConfig(configObj) {
    if (!configObj || !configObj.apiKey || !configObj.projectId) {
      throw new Error('La configuración de Firebase debe incluir al menos apiKey y projectId.');
    }
    localStorage.setItem(STORAGE_FB_CONFIG, JSON.stringify(configObj));
    return configObj;
  }

  function clearConfig() {
    disconnect();
    localStorage.removeItem(STORAGE_FB_CONFIG);
    localStorage.removeItem(STORAGE_FB_ROOM);
  }

  function getStoredRoom() {
    try {
      const raw = localStorage.getItem(STORAGE_FB_ROOM);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveRoomSession(roomId, pinHash) {
    localStorage.setItem(STORAGE_FB_ROOM, JSON.stringify({ roomId, pinHash }));
  }

  function clearRoomSession() {
    localStorage.removeItem(STORAGE_FB_ROOM);
  }

  function parseFirebaseConfigInput(rawText) {
    const text = String(rawText || '').trim();
    if (!text) throw new Error('Pega el objeto JSON o snippet de Firebase.');
    // Try pure JSON first
    try {
      const obj = JSON.parse(text);
      if (obj && obj.apiKey && obj.projectId) return obj;
    } catch (_) {}
    // Extract key: value pairs from JS firebaseConfig snippet
    const result = {};
    const keys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId', 'measurementId'];
    keys.forEach((key) => {
      const re = new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']+)["']`);
      const m = text.match(re);
      if (m && m[1]) result[key] = m[1].trim();
    });
    if (!result.apiKey || !result.projectId) {
      throw new Error('No se encontraron apiKey y projectId en el texto pegado.');
    }
    return result;
  }

  // SHA-256 hex using Web Crypto with pure-JS fallback for insecure contexts
  async function sha256Hex(message) {
    const text = String(message || '');
    if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
      try {
        const data = new TextEncoder().encode(text);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
      } catch (_) {}
    }
    return sha256Fallback(text);
  }

  function sha256Fallback(ascii) {
    function rightRotate(value, amount) { return (value >>> amount) | (value << (32 - amount)); }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = '';
    const words = [];
    const utf8 = unescape(encodeURIComponent(ascii));
    const asciiBitLength = utf8.length * 8;
    const hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    let str = utf8 + '\x80';
    while ((str.length % 64) - 56) str += '\x00';
    for (let i = 0; i < str.length; i++) {
      const j = str.charCodeAt(i);
      if (j >> 8) return '';
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 = hash[7]
          + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & hash[5]) ^ ((~e) & hash[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash.unshift((temp1 + temp2) | 0);
        hash[4] = (hash[4] + temp1) | 0;
        hash.length = 8;
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  function sanitizeRoomId(raw) {
    return String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
  }

  async function ensureSdkLoaded() {
    if (sdk) return sdk;
    if (window.location.protocol === 'file:') {
      throw new Error('La nube Firebase requiere abrir la app desde HTTPS o localhost (no file://). Usa el modo local o súbela a Firebase Hosting / Netlify.');
    }
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-firestore.js`)
    ]);
    sdk = { appMod, authMod, fsMod };
    return sdk;
  }

  async function ensureFirebaseInitialized(configOverride) {
    const cfg = configOverride || getStoredConfig();
    if (!cfg) throw new Error('Configura primero tu proyecto de Firebase.');
    const loaded = await ensureSdkLoaded();
    const key = `${cfg.projectId}|${cfg.apiKey}`;
    if (!fbApp || activeConfigKey !== key) {
      const appName = `overall-${cfg.projectId}`;
      const existing = loaded.appMod.getApps().find((a) => a.name === appName);
      fbApp = existing || loaded.appMod.initializeApp(cfg, appName);
      fbAuth = loaded.authMod.getAuth(fbApp);
      fbDb = loaded.fsMod.getFirestore(fbApp);
      activeConfigKey = key;
    }
    if (!fbAuth.currentUser) {
      await loaded.authMod.signInAnonymously(fbAuth);
    }
    state.uid = fbAuth.currentUser.uid;
    return { sdk: loaded, db: fbDb, uid: fbAuth.currentUser.uid };
  }

  function clearUnsubs() {
    unsubs.forEach((fn) => { try { fn(); } catch (_) {} });
    unsubs = [];
  }

  function disconnect() {
    clearUnsubs();
    state.roomId = null;
    updateStatus('disconnected', 'Modo local');
  }

  function startListeners(roomId) {
    clearUnsubs();
    const { fsMod } = sdk;
    const tRef = fsMod.doc(fbDb, 'tournaments', roomId);
    const cRef = fsMod.collection(fbDb, 'tournaments', roomId, 'challenges');
    const rRef = fsMod.collection(fbDb, 'tournaments', roomId, 'results');

    unsubs.push(fsMod.onSnapshot(tRef, (snap) => {
      if (snap.exists() && typeof listeners.tournament === 'function') {
        listeners.tournament(snap.data());
      }
    }, (err) => {
      updateStatus('error', err.code === 'permission-denied' ? 'Sin acceso a la sala' : 'Error de sincronización');
    }));

    unsubs.push(fsMod.onSnapshot(cRef, (snap) => {
      const list = [];
      snap.forEach((docSnap) => list.push(docSnap.data()));
      if (typeof listeners.challenges === 'function') {
        listeners.challenges(list);
      }
    }, () => {}));

    unsubs.push(fsMod.onSnapshot(rRef, (snap) => {
      const list = [];
      snap.forEach((docSnap) => list.push(docSnap.data()));
      if (typeof listeners.results === 'function') {
        listeners.results(list);
      }
    }, () => {}));

    state.roomId = roomId;
    updateStatus('connected', `En vivo · ${roomId}`);
  }

  function safePhotoForCloud(photo) {
    const str = String(photo || '');
    return str.length <= 256 ? str : '';
  }

  function sanitizeNextChallenge(nc) {
    if (!nc || !nc.challengeId || !nc.scheduledAt) return null;
    return {
      challengeId: String(nc.challengeId).slice(0, 80),
      scheduledAt: String(nc.scheduledAt).slice(0, 32),
      location: String(nc.location || '').slice(0, 80),
      challenger: ['p1', 'p2', 'both'].includes(nc.challenger) ? nc.challenger : 'both',
      allInBy: ['none', 'p1', 'p2', 'both'].includes(nc.allInBy) ? nc.allInBy : 'none',
      handicapNote: String(nc.handicapNote || '').slice(0, 160),
      notes: String(nc.notes || '').slice(0, 200)
    };
  }

  function buildScoringDoc(scoring) {
    const s = scoring || {};
    return {
      win: Math.max(0, Math.min(50, Math.round(Number(s.win) || 0))),
      draw: Math.max(0, Math.min(50, Math.round(Number(s.draw) || 0))),
      loss: Math.max(0, Math.min(50, Math.round(Number(s.loss) || 0))),
      bonus: Math.max(0, Math.min(50, Math.round(Number(s.bonus) || 0))),
      allInLimit: Math.max(0, Math.min(20, Math.round(s.allInLimit !== undefined ? Number(s.allInLimit) : 2))),
      allInPenalty: Math.max(0, Math.min(20, Math.round(s.allInPenalty !== undefined ? Number(s.allInPenalty) : 1)))
    };
  }

  function buildPlayerDoc(player, fallbackName, fallbackAvatar, fallbackColor) {
    const p = player || {};
    return {
      name: String(p.name || fallbackName).slice(0, 40),
      nickname: String(p.nickname || '').slice(0, 32),
      avatar: String(p.avatar || fallbackAvatar).slice(0, 8),
      photo: safePhotoForCloud(p.photo),
      color: String(p.color || fallbackColor).slice(0, 20)
    };
  }

  function buildTournamentDoc(tournament, pinHash, ownerUid, existingCreatedAt) {
    const now = Date.now();
    return {
      name: String(tournament.name || 'WHO IS BEST BIGHEAD').slice(0, 80),
      season: String(tournament.season || 'Temporada 1').slice(0, 40),
      pinHash,
      ownerUid,
      players: {
        p1: buildPlayerDoc(tournament.players.p1, 'Diego', 'DI', '#C8323F'),
        p2: buildPlayerDoc(tournament.players.p2, 'Álvaro', 'AL', '#3B9AD9')
      },
      referee: buildPlayerDoc(tournament.referee, 'Árbitro', 'AR', '#C9A24B'),
      scoring: buildScoringDoc(tournament.scoring),
      nextChallenge: sanitizeNextChallenge(tournament.nextChallenge),
      createdAt: Number.isInteger(existingCreatedAt) ? existingCreatedAt : now,
      updatedAt: now,
      updatedBy: String(ownerUid).slice(0, 80)
    };
  }

  function buildChallengeDoc(ch) {
    return {
      id: String(ch.id).slice(0, 80),
      name: String(ch.name || 'Prueba').slice(0, 80),
      category: ['fisico', 'deportes', 'motor_gaming', 'mesa', 'intelectual', 'azar'].includes(ch.category) ? ch.category : 'deportes',
      icon: String(ch.icon || '🏆').slice(0, 16),
      metricType: ['time_lower', 'time_higher', 'score_higher', 'score_lower', 'match', 'winner_only'].includes(ch.metricType) ? ch.metricType : 'winner_only',
      unit: String(ch.unit || '').slice(0, 24),
      multiplier: Number(ch.multiplier) === 2 ? 2 : 1,
      rules: String(ch.rules || '').slice(0, 400),
      bonusHint: String(ch.bonusHint || '').slice(0, 240),
      handicap: String(ch.handicap || '').slice(0, 160),
      isCustom: Boolean(ch.isCustom),
      updatedAt: Date.now()
    };
  }

  function buildResultDoc(res) {
    const now = Date.now();
    return {
      id: String(res.id).slice(0, 80),
      challengeId: String(res.challengeId || '').slice(0, 80),
      playedAt: String(res.playedAt || new Date().toISOString().slice(0, 10)).slice(0, 32),
      p1Value: String(res.p1Value || '').slice(0, 40),
      p2Value: String(res.p2Value || '').slice(0, 40),
      winner: ['p1', 'p2', 'draw'].includes(res.winner) ? res.winner : 'draw',
      bonusTo: ['none', 'p1', 'p2', 'both'].includes(res.bonusTo) ? res.bonusTo : 'none',
      bonusReason: String(res.bonusReason || '').slice(0, 200),
      notes: String(res.notes || '').slice(0, 500),
      loggedBy: ['p1', 'p2', 'ref'].includes(res.loggedBy) ? res.loggedBy : 'ref',
      confirmedByRival: Boolean(res.confirmedByRival),
      isRematch: Boolean(res.isRematch),
      allInBy: ['none', 'p1', 'p2', 'both'].includes(res.allInBy) ? res.allInBy : 'none',
      evidenceUrl: String(res.evidenceUrl || '').slice(0, 300),
      refereeStatus: ['none', 'verified', 'disputed'].includes(res.refereeStatus) ? res.refereeStatus : 'none',
      refereeNote: String(res.refereeNote || '').slice(0, 200),
      createdAt: Number.isInteger(res.createdAt) ? res.createdAt : now,
      updatedAt: now
    };
  }

  async function createRoom(rawRoomId, pin, localState) {
    const roomId = sanitizeRoomId(rawRoomId);
    if (roomId.length < 3) throw new Error('El código de sala debe tener al menos 3 caracteres.');
    if (!String(pin || '').trim() || String(pin).trim().length < 4) {
      throw new Error('El PIN debe tener al menos 4 caracteres.');
    }

    updateStatus('connecting', 'Creando sala...');
    try {
      const { sdk: loaded, db, uid } = await ensureFirebaseInitialized();
      const { fsMod } = loaded;
      const pinHash = await sha256Hex(String(pin).trim());
      const now = Date.now();

      const tRef = fsMod.doc(db, 'tournaments', roomId);
      const mRef = fsMod.doc(db, 'tournaments', roomId, 'members', uid);

      const batch = fsMod.writeBatch(db);
      batch.set(tRef, buildTournamentDoc(localState.tournament, pinHash, uid, now));
      batch.set(mRef, { uid, role: 'owner', pinHash, joinedAt: now });
      await batch.commit();

      // Upload initial challenges & results in chunks safely
      const writeChunk = fsMod.writeBatch(db);
      (localState.challenges || []).forEach((ch) => {
        writeChunk.set(fsMod.doc(db, 'tournaments', roomId, 'challenges', ch.id), buildChallengeDoc(ch));
      });
      (localState.results || []).forEach((res) => {
        writeChunk.set(fsMod.doc(db, 'tournaments', roomId, 'results', res.id), buildResultDoc(res));
      });
      await writeChunk.commit();

      saveRoomSession(roomId, pinHash);
      startListeners(roomId);
      return { roomId, pinHash };
    } catch (err) {
      updateStatus('error', err.message || 'Error al crear sala');
      throw err;
    }
  }

  async function joinRoom(rawRoomId, pin, existingPinHash) {
    const roomId = sanitizeRoomId(rawRoomId);
    if (roomId.length < 3) throw new Error('Código de sala no válido.');
    const pinHash = existingPinHash || await sha256Hex(String(pin || '').trim());
    if (!existingPinHash && (!pin || String(pin).trim().length < 4)) {
      throw new Error('Introduce el PIN de la sala (mínimo 4 caracteres).');
    }

    updateStatus('connecting', 'Conectando...');
    try {
      const { sdk: loaded, db, uid } = await ensureFirebaseInitialized();
      const { fsMod } = loaded;
      const mRef = fsMod.doc(db, 'tournaments', roomId, 'members', uid);

      let alreadyMember = false;
      try {
        const snap = await fsMod.getDoc(mRef);
        alreadyMember = snap.exists();
      } catch (_) {
        alreadyMember = false;
      }

      if (!alreadyMember) {
        try {
          await fsMod.setDoc(mRef, {
            uid,
            role: 'member',
            pinHash,
            joinedAt: Date.now()
          });
        } catch (err) {
          if (err && (err.code === 'permission-denied' || String(err.message).includes('permission'))) {
            throw new Error('PIN incorrecto o la sala no existe.');
          }
          throw err;
        }
      }

      saveRoomSession(roomId, pinHash);
      startListeners(roomId);
      return { roomId, pinHash };
    } catch (err) {
      updateStatus('error', err.message || 'No se pudo conectar');
      throw err;
    }
  }

  async function autoReconnect() {
    const cfg = getStoredConfig();
    const session = getStoredRoom();
    if (!cfg || !session || !session.roomId || !session.pinHash) return false;
    try {
      await joinRoom(session.roomId, null, session.pinHash);
      return true;
    } catch (_) {
      return false;
    }
  }

  async function syncTournamentMeta(tournament) {
    if (state.status !== 'connected' || !state.roomId || !fbDb) return;
    const { fsMod } = sdk;
    const tRef = fsMod.doc(fbDb, 'tournaments', state.roomId);
    try {
      await fsMod.updateDoc(tRef, {
        name: String(tournament.name || 'WHO IS BEST BIGHEAD').slice(0, 80),
        season: String(tournament.season || 'Temporada 1').slice(0, 40),
        players: {
          p1: buildPlayerDoc(tournament.players.p1, 'Diego', 'DI', '#C8323F'),
          p2: buildPlayerDoc(tournament.players.p2, 'Álvaro', 'AL', '#3B9AD9')
        },
        referee: buildPlayerDoc(tournament.referee, 'Árbitro', 'AR', '#C9A24B'),
        scoring: buildScoringDoc(tournament.scoring),
        nextChallenge: sanitizeNextChallenge(tournament.nextChallenge),
        updatedAt: Date.now(),
        updatedBy: String(state.uid || '').slice(0, 80)
      });
    } catch (err) {
      updateStatus('error', 'No se pudo sincronizar el torneo');
      throw err;
    }
  }

  async function syncChallenge(ch) {
    if (state.status !== 'connected' || !state.roomId || !fbDb) return;
    const { fsMod } = sdk;
    await fsMod.setDoc(fsMod.doc(fbDb, 'tournaments', state.roomId, 'challenges', ch.id), buildChallengeDoc(ch));
  }

  async function syncAllChallengesBatch(challenges) {
    if (state.status !== 'connected' || !state.roomId || !fbDb) {
      throw new Error('Conéctate primero a una sala de Firebase.');
    }
    const { fsMod } = sdk;
    const list = Array.isArray(challenges) ? challenges : [];
    const chunkSize = 400;
    for (let i = 0; i < list.length; i += chunkSize) {
      const batch = fsMod.writeBatch(fbDb);
      list.slice(i, i + chunkSize).forEach((ch) => {
        batch.set(fsMod.doc(fbDb, 'tournaments', state.roomId, 'challenges', ch.id), buildChallengeDoc(ch));
      });
      await batch.commit();
    }
    return list.length;
  }

  async function deleteChallengeCloud(challengeId) {
    if (state.status !== 'connected' || !state.roomId || !fbDb) return;
    const { fsMod } = sdk;
    await fsMod.deleteDoc(fsMod.doc(fbDb, 'tournaments', state.roomId, 'challenges', challengeId));
  }

  async function syncResult(res) {
    if (state.status !== 'connected' || !state.roomId || !fbDb) return;
    const { fsMod } = sdk;
    await fsMod.setDoc(fsMod.doc(fbDb, 'tournaments', state.roomId, 'results', res.id), buildResultDoc(res));
  }

  async function deleteResultCloud(resultId) {
    if (state.status !== 'connected' || !state.roomId || !fbDb) return;
    const { fsMod } = sdk;
    await fsMod.deleteDoc(fsMod.doc(fbDb, 'tournaments', state.roomId, 'results', resultId));
  }

  function buildInviteUrl(roomId) {
    const cleanRoom = sanitizeRoomId(roomId || state.roomId || '');
    const url = new URL(window.location.href);
    url.search = cleanRoom ? `?room=${encodeURIComponent(cleanRoom)}` : '';
    url.hash = '';
    // If Firebase config came from localStorage (not hardcoded file), embed it in URL hash
    if (!window.OVERALL_FIREBASE_CONFIG) {
      const cfg = getStoredConfig();
      if (cfg) {
        try {
          const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(cfg))));
          url.hash = `cfg=${encodeURIComponent(encoded)}`;
        } catch (_) {}
      }
    }
    return url.toString();
  }

  function readInviteFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const room = sanitizeRoomId(params.get('room') || '');
    let embeddedCfg = null;
    if (window.location.hash && window.location.hash.includes('cfg=')) {
      const match = window.location.hash.match(/cfg=([^&]+)/);
      if (match && match[1]) {
        try {
          const decoded = decodeURIComponent(escape(atob(decodeURIComponent(match[1]))));
          const parsed = JSON.parse(decoded);
          if (parsed && parsed.apiKey && parsed.projectId) {
            embeddedCfg = parsed;
            saveConfig(parsed);
          }
        } catch (_) {}
      }
    }
    return { room, embeddedCfg };
  }

  window.OverallApp.FirebaseSync = {
    setHandlers,
    getStatus,
    getStoredConfig,
    saveConfig,
    clearConfig,
    getStoredRoom,
    clearRoomSession,
    parseFirebaseConfigInput,
    sanitizeRoomId,
    sha256Hex,
    createRoom,
    joinRoom,
    autoReconnect,
    disconnect,
    syncTournamentMeta,
    syncChallenge,
    syncAllChallengesBatch,
    deleteChallengeCloud,
    syncResult,
    deleteResultCloud,
    buildInviteUrl,
    readInviteFromUrl
  };
})();
