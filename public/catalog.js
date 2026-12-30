(function () {
  window.OverallApp = window.OverallApp || {};

  const CATEGORIES = [
    {
      id: 'fisico',
      name: 'Físico y Combate',
      shortName: 'Físico',
      icon: '🥊',
      color: '#C8323F',
      description: 'Velocidad, resistencia, fuerza y combate.'
    },
    {
      id: 'deportes',
      name: 'Deportes y Precisión',
      shortName: 'Deportes',
      icon: '🎾',
      color: '#3B9AD9',
      description: 'Puntería, raqueta, pulso firme y técnica.'
    },
    {
      id: 'motor_gaming',
      name: 'Motor y Gaming',
      shortName: 'Motor',
      icon: '🏎️',
      color: '#8B6CE8',
      description: 'Vehículos, circuitos, reflejos digitales y duelo en pantalla.'
    },
    {
      id: 'mesa',
      name: 'Mesa y Estrategia',
      shortName: 'Mesa',
      icon: '♟️',
      color: '#C9A24B',
      description: 'Táctica, temple y lectura del rival.'
    },
    {
      id: 'intelectual',
      name: 'Reto Intelectual',
      shortName: 'Intelecto',
      icon: '🧠',
      color: '#229A6D',
      description: 'Cultura general, lógica, memoria, oratoria y criterio.'
    },
    {
      id: 'azar',
      name: 'Azar y Temple',
      shortName: 'Azar',
      icon: '🎲',
      color: '#D97706',
      description: 'Suerte, nervios de acero, intuición y retos cara a cara.'
    }
  ];

  const METRIC_TYPES = [
    { id: 'time_lower', label: 'Tiempo (gana el menor)', placeholder: 'Ej: 12.48 o 21:45', hint: 'Menor tiempo gana' },
    { id: 'time_higher', label: 'Tiempo (gana el mayor)', placeholder: 'Ej: 03:20', hint: 'Más aguante gana' },
    { id: 'score_higher', label: 'Puntuación (gana el mayor)', placeholder: 'Ej: 168', hint: 'Mayor marca gana' },
    { id: 'score_lower', label: 'Puntuación (gana el menor)', placeholder: 'Ej: 52 golpes', hint: 'Menor marca gana' },
    { id: 'match', label: 'Partido / Marcador', placeholder: 'Ej: 3-1 o 6-4, 6-3', hint: 'Introduce marcador' },
    { id: 'winner_only', label: 'Ganador directo / Asaltos', placeholder: 'Ej: Decisión / KO / +1200', hint: 'Elige ganador abajo' }
  ];

  const DEFAULT_CHALLENGES = [
    // =========================================================================
    // FÍSICO Y COMBATE (18 pruebas · 4 Reina x2)
    // =========================================================================
    { id: 'ch_100m', name: '100 Metros Lisos', category: 'fisico', icon: '⚡', metricType: 'time_lower', unit: 's', multiplier: 1, rules: 'Salida simultánea en línea recta medida de 100m. Dos intentos y vale el mejor tiempo.', bonusHint: 'Bajar de 13.00s o sacar más de 0.80s de ventaja.', isCustom: false },
    { id: 'ch_5k', name: 'Carrera 5K', category: 'fisico', icon: '🏃', metricType: 'time_lower', unit: 'mm:ss', multiplier: 2, rules: 'Mismo circuito llano de 5.000m registrado con GPS (Strava/reloj). Prohibido rebufo de bici o atajos.', bonusHint: 'Bajar de 22:00 min o sacar más de 2:00 min de ventaja.', isCustom: false },
    { id: 'ch_boxeo', name: 'Combate de Boxeo', category: 'fisico', icon: '🥊', metricType: 'winner_only', unit: 'asaltos', multiplier: 2, rules: 'Sparring controlado de 3 asaltos de 2 min con guantes 14-16oz, bucal y casco. Puntuación 10-9 con árbitro.', bonusHint: 'Victoria unánime en los 3 asaltos o caída/parada técnica limpia.', isCustom: false },
    { id: 'ch_dominadas', name: 'Dominadas al Fallo', category: 'fisico', icon: '💪', metricType: 'score_higher', unit: 'reps', multiplier: 1, rules: 'Agarre prono estricto: barbilla supera la barra y codos estirados abajo. Un intento sin soltar la barra.', bonusHint: 'Superar las 15 repeticiones estrictas o ganar por +5 reps.', isCustom: false },
    { id: 'ch_plancha', name: 'Plancha Abdominal', category: 'fisico', icon: '🔥', metricType: 'time_higher', unit: 'mm:ss', multiplier: 1, rules: 'Plancha frontal de antebrazos con cuerpo totalmente recto. Cadera alta o caída supone aviso; al segundo para el crono.', bonusHint: 'Aguantar más de 04:00 min sin romper la postura.', isCustom: false },
    { id: 'ch_natacion_100', name: 'Natación 100m Libres', category: 'fisico', icon: '🏊', metricType: 'time_lower', unit: 'mm:ss', multiplier: 1, rules: 'Piscina de 25m o 50m (la misma para ambos). Estilo libre tocando pared en cada viraje.', bonusHint: 'Bajar de 1:30 min o sacar más de 10s al rival.', isCustom: false },
    { id: 'ch_flexiones_1m', name: 'Flexiones en 1 Minuto', category: 'fisico', icon: '💪', metricType: 'score_higher', unit: 'reps', multiplier: 1, rules: 'Pecho toca el suelo (o botella plana) y brazos se extienden arriba. Se permiten pausas en plancha alta dentro del minuto.', bonusHint: 'Superar las 50 flexiones válidas o sacar +12 reps.', isCustom: false },
    { id: 'ch_10k', name: 'Carrera 10K', category: 'fisico', icon: '🏃', metricType: 'time_lower', unit: 'mm:ss', multiplier: 2, rules: '10.000m en recorrido equivalente medido por GPS el mismo día. Evidencia obligatoria de Strava o reloj.', bonusHint: 'Bajar de 48:00 min o sacar más de 4:00 min al rival.', isCustom: false },
    { id: 'ch_salto_largo', name: 'Salto de Longitud en Parado', category: 'fisico', icon: '🦘', metricType: 'score_higher', unit: 'cm', multiplier: 1, rules: 'Pies juntos tras la línea sin carrera previa. Tres intentos; se mide desde la línea hasta el talón más atrasado.', bonusHint: 'Superar los 245 cm o ganar por +20 cm.', isCustom: false },
    { id: 'ch_400m', name: '400 Metros Lisos', category: 'fisico', icon: '⚡', metricType: 'time_lower', unit: 'mm:ss', multiplier: 1, rules: 'Una vuelta completa a pista de atletismo o recta ida y vuelta de 400m medida con exactitud.', bonusHint: 'Bajar de 1:05 min o sacar más de 5 segundos.', isCustom: false },
    { id: 'ch_wall_sit', name: 'Sentadilla en Pared (Wall Sit)', category: 'fisico', icon: '🧱', metricType: 'time_higher', unit: 'mm:ss', multiplier: 1, rules: 'Espalda pegada a la pared y rodillas en ángulo de 90°. Prohibido apoyar las manos en las piernas.', bonusHint: 'Aguantar más de 03:30 min sin temblar ni levantarse.', isCustom: false },
    { id: 'ch_burpees_2m', name: 'Burpees en 2 Minutos', category: 'fisico', icon: '🔥', metricType: 'score_higher', unit: 'reps', multiplier: 1, rules: 'Pecho toca suelo abajo y salto con palmada sobre la cabeza arriba. El árbitro cuenta repeticiones válidas.', bonusHint: 'Completar 38+ burpees estrictos en 2 minutos.', isCustom: false },
    { id: 'ch_comba_1m', name: 'Saltos de Comba en 1 Min', category: 'fisico', icon: '🪢', metricType: 'score_higher', unit: 'saltos', multiplier: 1, rules: 'Saltos simples o dobles continuos durante 60s. Si se traba, se reanuda dentro del cronómetro.', bonusHint: 'Superar los 140 saltos o encadenar 15 dobles (double unders).', isCustom: false },
    { id: 'ch_farmers_walk', name: 'Paseo del Granjero 100m', category: 'fisico', icon: '🏋️', metricType: 'time_lower', unit: 'mm:ss', multiplier: 1, rules: '100m con mancuernas/garrafas de igual peso acordado (ej. 20kg por mano). Soltar el peso implica pausa de 5s.', bonusHint: 'Completar los 100m sin soltar ni una sola vez el peso.', isCustom: false },
    { id: 'ch_grappling', name: 'Grappling / Lucha (No-Gi)', category: 'fisico', icon: '🤼', metricType: 'winner_only', unit: 'asaltos', multiplier: 2, rules: 'Sobre colchoneta o tatami. 2 rondas de 3 min con árbitro; gana quien logre sumisión limpia o mayor control posicional.', bonusHint: 'Conseguir una sumisión clara en menos de 90 segundos.', isCustom: false },
    { id: 'ch_press_banca', name: 'Press de Banca (Peso Corporal)', category: 'fisico', icon: '🏋️', metricType: 'score_higher', unit: 'reps', multiplier: 1, rules: 'Máximas repeticiones seguidas tocando pecho con barra cargada al peso corporal (o 75% acordado). Con spotter.', bonusHint: 'Superar las 15 repeticiones válidas o ganar por +5 reps.', isCustom: false },
    { id: 'ch_remo_1000', name: 'Remo 1000m Ergómetro', category: 'fisico', icon: '🚣', metricType: 'time_lower', unit: 'mm:ss', multiplier: 1, rules: 'Máquina de remo (misma resistencia/damper) hasta completar 1.000m exactos en pantalla.', bonusHint: 'Bajar de 3:35 min o sacar más de 15 segundos.', isCustom: false },
    { id: 'ch_ciclismo_10k', name: 'Cronoescalada / Bici 10K', category: 'fisico', icon: '🚴', metricType: 'time_lower', unit: 'mm:ss', multiplier: 1, rules: 'Mismo recorrido de 10 km en bici (carretera, estática o spinning) sin asistencia eléctrica.', bonusHint: 'Promediar >30 km/h en exterior o sacar más de 1:30 min.', isCustom: false },

    // =========================================================================
    // DEPORTES Y PRECISIÓN (18 pruebas · 3 Reina x2)
    // =========================================================================
    { id: 'ch_tenis', name: 'Partido de Tenis', category: 'deportes', icon: '🎾', metricType: 'match', unit: 'sets', multiplier: 2, rules: 'Al mejor de 3 sets (super tie-break a 10 en el 3º si se acuerda por tiempo). Misma superficie y bolas nuevas.', bonusHint: 'Ganar en 2 sets seguidos sin ceder más de 5 juegos en total.', isCustom: false },
    { id: 'ch_minigolf', name: 'Minigolf 18 Hoyos', category: 'deportes', icon: '⛳', metricType: 'score_lower', unit: 'golpes', multiplier: 1, rules: 'Recorrido completo de 18 hoyos. Límite de 6 golpes por hoyo (anota 7 si no entra). Gana el total más bajo.', bonusHint: 'Hacer al menos un hoyo en uno (hole-in-one).', isCustom: false },
    { id: 'ch_bolos', name: 'Bolos (2 Partidas)', category: 'deportes', icon: '🎳', metricType: 'score_higher', unit: 'pts', multiplier: 1, rules: 'Suma total de 2 partidas seguidas de 10 tiradas en la misma pista, sin barreras.', bonusHint: 'Hacer 3 strikes seguidos (turkey) o superar 160 pts en una partida.', isCustom: false },
    { id: 'ch_dardos', name: 'Dardos 501 / Cricket', category: 'deportes', icon: '🎯', metricType: 'match', unit: 'legs', multiplier: 1, rules: 'Al mejor de 5 legs en modalidad 501 (cierre abierto o doble acordado) o 3 legs de Cricket.', bonusHint: 'Tirada de 100+ puntos o cierre por encima de 60 puntos.', isCustom: false },
    { id: 'ch_pingpong', name: 'Ping-Pong', category: 'deportes', icon: '🏓', metricType: 'match', unit: 'sets', multiplier: 1, rules: 'Al mejor de 5 juegos a 11 puntos (diferencia de 2). Alternancia de saque cada 2 puntos.', bonusHint: 'Ganar 3-0 o endosar un 11-3 o mejor en cualquier set.', isCustom: false },
    { id: 'ch_billar', name: 'Billar Bola 8', category: 'deportes', icon: '🎱', metricType: 'match', unit: 'partidas', multiplier: 1, rules: 'Al mejor de 5 partidas de bola 8 americana. Bola negra anunciando tronera.', bonusHint: 'Meter 4+ bolas seguidas en una sola entrada.', isCustom: false },
    { id: 'ch_penaltis', name: 'Tanda de Penaltis', category: 'deportes', icon: '⚽', metricType: 'score_higher', unit: 'aciertos', multiplier: 1, rules: '10 lanzamientos por jugador desde punto de penalti alternando portería. Muerte súbita si empatan.', bonusHint: 'Parar 3+ penaltis o meter 8+ goles de 10 lanzamientos.', isCustom: false },
    { id: 'ch_padel', name: 'Partido de Pádel (Tie-Break / Set)', category: 'deportes', icon: '🎾', metricType: 'match', unit: 'sets', multiplier: 2, rules: 'Partido 1v1 en pista oficial (cruzado) o con parejas neutrales intercambiadas. Al mejor de 3 sets.', bonusHint: 'Ganar un set por 6-1 o mejor o cerrar con punto de oro clave.', isCustom: false },
    { id: 'ch_triples', name: 'Concurso de Triples', category: 'deportes', icon: '🏀', metricType: 'score_higher', unit: 'pts', multiplier: 1, rules: '25 balones (5 carros de 5 posiciones). El último balón de cada carro vale 2 puntos.', bonusHint: 'Encestar 4+ triples seguidos o superar los 16 puntos totales.', isCustom: false },
    { id: 'ch_tiros_libres', name: 'Tiros Libres Baloncesto', category: 'deportes', icon: '🏀', metricType: 'score_higher', unit: 'aciertos', multiplier: 1, rules: '15 lanzamientos desde línea de tiro libre en dos tandas (8 y 7). Muerte súbita en caso de empate.', bonusHint: 'Clavar 12+ de 15 o meter 7 consecutivos sin fallo.', isCustom: false },
    { id: 'ch_tiro_arco', name: 'Tiro con Arco / Diana Precisión', category: 'deportes', icon: '🏹', metricType: 'score_higher', unit: 'pts', multiplier: 1, rules: '12 flechas o 12 disparos de carabina/aire comprimido en diana homologada a la misma distancia.', bonusHint: 'Clavar 2 centros exactos (X/10) seguidos.', isCustom: false },
    { id: 'ch_petanca', name: 'Petanca / Bochas 1v1', category: 'deportes', icon: '⚪', metricType: 'match', unit: 'pts', multiplier: 1, rules: 'Partida clásica a 13 puntos con 3 bolas metálicas por jugador en pista de tierra o parque.', bonusHint: 'Hacer un tiro limpio (arrimar o despejar bola rival) que sume 3+ pts.', isCustom: false },
    { id: 'ch_badminton', name: 'Partido de Bádminton', category: 'deportes', icon: '🏸', metricType: 'match', unit: 'sets', multiplier: 1, rules: 'Al mejor de 3 sets a 21 puntos (diferencia de 2, tope en 30) con volante oficial.', bonusHint: 'Ganar 2-0 sin que el rival alcance los 14 puntos en ningún set.', isCustom: false },
    { id: 'ch_squash', name: 'Squash / Frontón 1v1', category: 'deportes', icon: '🎾', metricType: 'match', unit: 'sets', multiplier: 2, rules: 'Al mejor de 3 juegos a 11 (squash) o 15 tantos (frontón). Árbitro canta dobles y líneas.', bonusHint: 'Ganar con un margen global de +12 tantos o más.', isCustom: false },
    { id: 'ch_toques_balon', name: 'Toques de Balón sin Caer', category: 'deportes', icon: '⚽', metricType: 'score_higher', unit: 'toques', multiplier: 1, rules: 'Solo pies, muslos y cabeza (sin manos). Tres intentos por jugador; cuenta el mejor registro.', bonusHint: 'Superar los 80 toques seguidos o meter 10 seguidos con la pierna mala.', isCustom: false },
    { id: 'ch_crossbar', name: 'Tiro al Larguero (Crossbar)', category: 'deportes', icon: '🥅', metricType: 'score_higher', unit: 'aciertos', multiplier: 1, rules: '10 disparos desde la frontal del área buscando dar al larguero sin bote previo.', bonusHint: 'Acertar 2 largueros seguidos o 3+ en los 10 disparos.', isCustom: false },
    { id: 'ch_pitch_putt', name: 'Golf Pitch & Putt / Driving Range', category: 'deportes', icon: '🏌️', metricType: 'score_lower', unit: 'golpes', multiplier: 1, rules: '9 hoyos de Pitch & Putt (o concurso de aproximación en cancha de prácticas a 50/75/100m).', bonusHint: 'Hacer un birdie o dejar una bola a menos de 2 metros de bandera.', isCustom: false },
    { id: 'ch_cornhole', name: 'Cornhole / Puntería de Bolsas', category: 'deportes', icon: '🎯', metricType: 'match', unit: 'pts', multiplier: 1, rules: 'A 21 puntos exactos (3 pts dentro del agujero, 1 pt sobre el tablero) desde 7 metros.', bonusHint: 'Meter 3 o 4 bolsas dentro del agujero en la misma ronda.', isCustom: false },

    // =========================================================================
    // MOTOR Y GAMING (18 pruebas · 4 Reina x2)
    // =========================================================================
    { id: 'ch_circuito', name: 'Vuelta Rápida Circuito (Karts/Coche)', category: 'motor_gaming', icon: '🏎️', metricType: 'time_lower', unit: 'mm:ss.ms', multiplier: 2, rules: 'Mismo circuito, mismo kart/coche y sesión consecutiva. Vale la vuelta más rápida válida.', bonusHint: 'Meter más de 1.00s al rival o marcar el mejor tiempo del día en pista.', isCustom: false },
    { id: 'ch_fifa', name: 'Partido de FIFA / EA FC', category: 'motor_gaming', icon: '🎮', metricType: 'match', unit: 'goles', multiplier: 1, rules: 'Ida y vuelta (o partido único 6 min/parte) con equipos de valoración idéntica.', bonusHint: 'Golear por +4 goles o remontar un 0-2 en contra.', isCustom: false },
    { id: 'ch_lucha', name: 'Duelo de Lucha / Arcade', category: 'motor_gaming', icon: '🕹️', metricType: 'match', unit: 'combates', multiplier: 1, rules: 'Tekken, Street Fighter, Mortal Kombat o Smash Bros. Al mejor de 5 combates.', bonusHint: 'Ganar un combate perfecto (Perfect / sin perder stock).', isCustom: false },
    { id: 'ch_rocket', name: 'Rocket League / Mario Kart', category: 'motor_gaming', icon: '🚀', metricType: 'match', unit: 'partidos', multiplier: 1, rules: 'Al mejor de 3 partidos 1v1 en Rocket League (o Grand Prix de 4 circuitos en Mario Kart).', bonusHint: 'Ganar sin ceder ningún partido ni carrera (barrida limpia).', isCustom: false },
    { id: 'ch_simracing', name: 'SimRacing Contrarreloj', category: 'motor_gaming', icon: '🛞', metricType: 'time_lower', unit: 'mm:ss.ms', multiplier: 1, rules: 'Mismo circuito, coche y reglaje fijo en F1/GT7/Assetto. 15 min de sesión cronometrada.', bonusHint: 'Vuelta limpia sin ayudas ni penalización sacando >0.8s.', isCustom: false },
    { id: 'ch_gp_karts', name: 'Gran Premio de Karts (Carrera)', category: 'motor_gaming', icon: '🏁', metricType: 'winner_only', unit: 'posición', multiplier: 2, rules: 'Clasificación de 10 min + carrera completa de 12-15 vueltas. Gana quien cruce antes la bandera a cuadros.', bonusHint: 'Salir detrás y remontar para ganar o hacer Grand Slam (pole + victoria + vuelta rápida).', isCustom: false },
    { id: 'ch_mtb_circuito', name: 'Circuito MTB / Bici de Montaña', category: 'motor_gaming', icon: '🚵', metricType: 'time_lower', unit: 'mm:ss', multiplier: 1, rules: 'Mismo sendero o circuito de tierra cronometrado de 3 a 5 km. Casco obligatorio.', bonusHint: 'Sacar más de 30s al rival sin echar pie a tierra.', isCustom: false },
    { id: 'ch_patinete_slalom', name: 'Slalom en Patinete / Skate', category: 'motor_gaming', icon: '🛴', metricType: 'time_lower', unit: 's', multiplier: 1, rules: 'Circuito de 10 conos separados 2m en suelo plano. Cada cono derribado suma +2 segundos.', bonusHint: 'Completar la pasada limpia sin tocar ningún cono.', isCustom: false },
    { id: 'ch_quad_motoagua', name: 'Carrera en Quad / Moto de Agua / Buggy', category: 'motor_gaming', icon: '🚤', metricType: 'winner_only', unit: 'mangas', multiplier: 2, rules: 'Tanda guiada o circuito cerrado cronometrado en vehículo alternativo (quad, buggy, jet-ski o moto de nieve).', bonusHint: 'Ganar ambas mangas o sacar +3s por vuelta en la crono.', isCustom: false },
    { id: 'ch_parking_precision', name: 'Aparcamiento de Precisión en Coche', category: 'motor_gaming', icon: '🚗', metricType: 'time_lower', unit: 's', multiplier: 1, rules: 'Mismo coche en parking vacío con conos (paralelo + batería). Sin cámara trasera ni sensores; tocar cono suma +10s.', bonusHint: 'Clavar ambos aparcamientos en menos de 45s y sin tocar conos.', isCustom: false },
    { id: 'ch_rally_drift', name: 'Rally / Drift en Simulador', category: 'motor_gaming', icon: '💨', metricType: 'time_lower', unit: 'mm:ss.ms', multiplier: 1, rules: 'Tramo de tierra o nieve en Dirt Rally / WRC / Forza. Tres intentos; vale el mejor tiempo limpio.', bonusHint: 'Terminar el tramo sin golpe fuerte ni resetear el coche.', isCustom: false },
    { id: 'ch_f1_carrera', name: 'Carrera F1 / Gran Turismo (25%)', category: 'motor_gaming', icon: '🏎️', metricType: 'winner_only', unit: 'posición', multiplier: 2, rules: 'Carrera online 1v1 con daños completos, paradas obligatorias y reglaje igualado.', bonusHint: 'Ganar haciendo estrategia distinta de neumáticos o adelantando en la última vuelta.', isCustom: false },
    { id: 'ch_shooter_1v1', name: 'Shooter 1v1 (Aim Map / Gulag)', category: 'motor_gaming', icon: '🎯', metricType: 'match', unit: 'rondas', multiplier: 1, rules: 'Call of Duty, CS2 o Valorant en mapa 1v1 simétrico al mejor de 13 rondas.', bonusHint: 'Ganar 3 rondas seguidas a la cabeza (headshots) o por ventaja de +6 rondas.', isCustom: false },
    { id: 'ch_nba2k', name: 'Partido NBA 2K / NFL Madden', category: 'motor_gaming', icon: '🏀', metricType: 'match', unit: 'pts', multiplier: 1, rules: 'Un partido con cuartos de 5 min y equipos de misma media. Sin reiniciar.', bonusHint: 'Ganar por +15 puntos o meter un buzzer-beater ganador.', isCustom: false },
    { id: 'ch_switch_sports', name: 'Triatlón Nintendo Switch / Wii Sports', category: 'motor_gaming', icon: '🕹️', metricType: 'match', unit: 'pruebas', multiplier: 1, rules: 'Al mejor de 3 deportes aleatorios (ej. Tenis, Bolos y Espada/Chambara) con mando de movimiento.', bonusHint: 'Barrer 3-0 sin ceder ni un solo deporte.', isCustom: false },
    { id: 'ch_tetris_1v1', name: 'Tetris 1v1 / Tetr.io', category: 'motor_gaming', icon: '🧱', metricType: 'match', unit: 'rondas', multiplier: 1, rules: 'Al mejor de 5 rondas en Tetr.io o Tetris Effect con envío de líneas basura.', bonusHint: 'Hacer al menos un Tetris de 4 líneas o T-Spin que liquide la ronda.', isCustom: false },
    { id: 'ch_ritmo', name: 'Duelo de Ritmo (Guitar Hero / Beat Saber)', category: 'motor_gaming', icon: '🎸', metricType: 'score_higher', unit: 'pts', multiplier: 1, rules: 'Misma canción y misma dificultad (Normal o Difícil). Gana la mayor puntuación acumulada.', bonusHint: 'Alcanzar un combo de 100+ notas seguidas o >95% de precisión.', isCustom: false },
    { id: 'ch_clash_royale', name: 'Clash Royale / Brawl Stars Bo5', category: 'motor_gaming', icon: '📱', metricType: 'match', unit: 'partidas', multiplier: 1, rules: 'Amistoso con reglas de torneo (mismo nivel de cartas/personajes) al mejor de 5 partidas.', bonusHint: 'Ganar una partida de 3 coronas o sin perder ninguna torre.', isCustom: false },

    // =========================================================================
    // MESA Y ESTRATEGIA (14 pruebas · 2 Reina x2)
    // =========================================================================
    { id: 'ch_ajedrez', name: 'Ajedrez Rápidas 10+0', category: 'mesa', icon: '♟️', metricType: 'match', unit: 'partidas', multiplier: 2, rules: 'Match al mejor de 3 partidas de 10 min sin incremento (alternando colores). Desempate Armageddon.', bonusHint: 'Jaque mate limpio en menos de 25 jugadas o con dama capturada.', isCustom: false },
    { id: 'ch_mesa_1v1', name: 'Juego de Mesa 1v1 (7 Wonders / Catan)', category: 'mesa', icon: '🎲', metricType: 'match', unit: 'pts', multiplier: 1, rules: '7 Wonders Duel, Catan Duelo, Carcassonne, Hive o Patchwork elegido por turno de Draft.', bonusHint: 'Victoria por condición especial (militar/científica) o +20 pts.', isCustom: false },
    { id: 'ch_poker', name: 'Póker Heads-Up', category: 'mesa', icon: '🃏', metricType: 'winner_only', unit: 'fichas', multiplier: 1, rules: 'Texas Hold’em 1v1 con stack idéntico de 100 ciegas y subida cada 10 min hasta eliminar al rival.', bonusHint: 'Ganar con escalera de color, póker o farol enseñando carta alta.', isCustom: false },
    { id: 'ch_futbolin', name: 'Futbolín 1v1', category: 'mesa', icon: '🥅', metricType: 'match', unit: 'partidas', multiplier: 1, rules: 'Al mejor de 3 partidas a 7 goles. Prohibido hacer molinillo/girar las barras.', bonusHint: 'Endosar un 7-0 o meter gol directo desde el portero.', isCustom: false },
    { id: 'ch_damas', name: 'Damas / Conecta 4', category: 'mesa', icon: '🔴', metricType: 'match', unit: 'partidas', multiplier: 1, rules: 'Al mejor de 5 en Conecta 4 o mejor de 3 en Damas. Alternando primer turno.', bonusHint: 'Ganar todas las partidas del match sin perder ni una.', isCustom: false },
    { id: 'ch_ajedrez_bullet', name: 'Ajedrez Bullet 1+0 (Bo5)', category: 'mesa', icon: '⏱️', metricType: 'match', unit: 'partidas', multiplier: 1, rules: '5 partidas de 1 minuto por jugador sin incremento. Pura velocidad mental y sangre fría.', bonusHint: 'Ganar una partida haciendo jaque mate con menos de 5 segundos en reloj.', isCustom: false },
    { id: 'ch_monopoly_risk', name: 'Monopoly / Risk Clásico', category: 'mesa', icon: '🗺️', metricType: 'winner_only', unit: 'partida', multiplier: 2, rules: 'Partida completa (o límite de 90 min contando patrimonio/territorios totales). Reglas oficiales sin favores.', bonusHint: 'Ganar en menos de 60 min o conquistar 3 continentes/monopolios.', isCustom: false },
    { id: 'ch_blackjack', name: 'Blackjack Duelo de Fichas', category: 'mesa', icon: '🂡', metricType: 'score_higher', unit: 'fichas', multiplier: 1, rules: '15 manos jugando contra banca imparcial (árbitro) con 1000 fichas iniciales cada uno.', bonusHint: 'Sacar 2 Blackjacks naturales o doblar el stack inicial (>2000).', isCustom: false },
    { id: 'ch_cartas_clasicas', name: 'Cartas Clásicas (Mus / Tute / Brisca)', category: 'mesa', icon: '🃏', metricType: 'match', unit: 'juegos', multiplier: 1, rules: 'Al mejor de 3 juegos con baraja española en modalidad 1v1 pactada antes de repartir.', bonusHint: 'Ganar un juego con órdago o más de 40 tantos de ventaja.', isCustom: false },
    { id: 'ch_uno', name: 'UNO Duelo Bo5', category: 'mesa', icon: '🟥', metricType: 'match', unit: 'manos', multiplier: 1, rules: 'Al mejor de 5 manos con reglas oficiales (sin acumular +2/+4 salvo acuerdo previo).', bonusHint: 'Ganar una mano dejando al rival con 7+ cartas en la mano.', isCustom: false },
    { id: 'ch_jenga', name: 'Jenga Extremo Contrarreloj', category: 'mesa', icon: '🧱', metricType: 'match', unit: 'rondas', multiplier: 1, rules: 'Al mejor de 3 torres usando una sola mano y máximo 15s por movimiento. Quien derribe pierde.', bonusHint: 'Sacar una pieza central con la torre por encima del piso 18.', isCustom: false },
    { id: 'ch_hundir_flota', name: 'Hundir la Flota (Battleship)', category: 'mesa', icon: '🚢', metricType: 'match', unit: 'partidas', multiplier: 1, rules: 'Al mejor de 3 partidas con flota estándar de 5 barcos en tablero 10x10.', bonusHint: 'Ganar conservando al menos 3 barcos completamente intactos.', isCustom: false },
    { id: 'ch_domino', name: 'Dominó Clásico a 100 pts', category: 'mesa', icon: '🁣', metricType: 'match', unit: 'pts', multiplier: 1, rules: 'Primero en alcanzar 100 puntos sumando fichas restantes del rival en cada cierre/dominó.', bonusHint: 'Cerrar una ronda haciendo capicúa o dejando +30 pts al rival.', isCustom: false },
    { id: 'ch_air_hockey', name: 'Air Hockey Bo5', category: 'mesa', icon: '🏒', metricType: 'match', unit: 'partidas', multiplier: 1, rules: 'Al mejor de 5 partidas a 7 goles en mesa de salón recreativo.', bonusHint: 'Ganar una partida 7-1 o meter gol de rebote lateral a toda velocidad.', isCustom: false },

    // =========================================================================
    // RETO INTELECTUAL (16 pruebas · 3 Reina x2)
    // =========================================================================
    { id: 'ch_trivial', name: 'Trivial Cultura General', category: 'intelectual', icon: '📚', metricType: 'score_higher', unit: 'aciertos', multiplier: 1, rules: '30 preguntas variadas (historia, ciencia, cine, deporte, geografía) con 15s por respuesta.', bonusHint: 'Acertar 24+ preguntas o encadenar 8 aciertos seguidos.', isCustom: false },
    { id: 'ch_geoguessr', name: 'GeoGuessr 1v1', category: 'intelectual', icon: '🌍', metricType: 'score_higher', unit: 'pts', multiplier: 1, rules: 'Duelo clásico de 5 rondas (2 min por ronda, sin moverse o libre acordado). Mayor puntuación gana.', bonusHint: 'Acertar a menos de 25 km (4900+ pts en una ronda).', isCustom: false },
    { id: 'ch_logica', name: 'Lógica y Memoria (Human Benchmark)', category: 'intelectual', icon: '🧠', metricType: 'score_higher', unit: 'pts', multiplier: 1, rules: 'Test cronometrado común (secuencias, reacción o memoria visual) promediando 3 intentos.', bonusHint: 'Superar el percentil 85 o sacar >25% de diferencia al rival.', isCustom: false },
    { id: 'ch_rubik', name: 'Puzle / Cubo de Rubik', category: 'intelectual', icon: '🧩', metricType: 'time_lower', unit: 'mm:ss', multiplier: 1, rules: 'Misma mezcla (scramble) de cubo 3x3 o puzle de 100 piezas contrarreloj.', bonusHint: 'Completar el reto con >30% menos de tiempo que el rival.', isCustom: false },
    { id: 'ch_cata', name: 'Cata a Ciegas / Reto Cocina', category: 'intelectual', icon: '👨‍🍳', metricType: 'score_higher', unit: 'pts', multiplier: 1, rules: 'Identificar 10 ingredientes a ciegas con antifaz (o plato estrella juzgado por el árbitro).', bonusHint: 'Clavar 8/10 a ciegas o recibir un 9+ de nota del árbitro.', isCustom: false },
    { id: 'ch_psicotecnico', name: 'Examen Psicotécnico / IQ Test', category: 'intelectual', icon: '📊', metricType: 'score_higher', unit: 'aciertos', multiplier: 2, rules: 'Misma batería oficial de 25 preguntas de matrices, analogías y series en 15 min exactos.', bonusHint: 'Acertar 22+ de 25 o terminar 3 minutos antes que el rival.', isCustom: false },
    { id: 'ch_pasapalabra', name: 'Pasapalabra / Rosco 25 Letras', category: 'intelectual', icon: '🔤', metricType: 'score_higher', unit: 'aciertos', multiplier: 1, rules: 'Mismo formato de 25 definiciones de la A a la Z en 150 segundos, leído por el árbitro.', bonusHint: 'Completar 20+ aciertos o terminar sin un solo fallo.', isCustom: false },
    { id: 'ch_mecanografia', name: 'Mecanografía Rápida (WPM)', category: 'intelectual', icon: '⌨️', metricType: 'score_higher', unit: 'WPM', multiplier: 1, rules: 'Test de 60s en Monkeytype/10FastFingers en español. Vale el mejor de 3 intentos con >95% precisión.', bonusHint: 'Superar las 90 palabras por minuto con 98%+ de precisión.', isCustom: false },
    { id: 'ch_calculo_mental', name: 'Cálculo Mental Relámpago', category: 'intelectual', icon: '➗', metricType: 'time_lower', unit: 's', multiplier: 1, rules: '30 operaciones mezcladas (+, -, ×, ÷) sin papel ni calculadora. Cada error suma +5 segundos.', bonusHint: 'Completar las 30 operaciones en menos de 60s sin ningún fallo.', isCustom: false },
    { id: 'ch_idiomas', name: 'Reto de Idiomas / Traducción', category: 'intelectual', icon: '🌐', metricType: 'score_higher', unit: 'pts', multiplier: 1, rules: '20 expresiones idiomáticas o vocabulario avanzado en inglés (o idioma acordado) arbitrado.', bonusHint: 'Clavar 18+ de 20 o sacar +5 aciertos de diferencia.', isCustom: false },
    { id: 'ch_precio_justo', name: 'El Precio Justo / Estimación Fermi', category: 'intelectual', icon: '💶', metricType: 'score_lower', unit: '% error', multiplier: 1, rules: '10 estimaciones numéricas (precios reales, distancias, poblaciones). Gana el menor error porcentual medio.', bonusHint: 'Clavar alguna estimación con menos de un 2% de error.', isCustom: false },
    { id: 'ch_memoria_cartas', name: 'Memoria de Baraja (15 Cartas)', category: 'intelectual', icon: '🃏', metricType: 'score_higher', unit: 'aciertos', multiplier: 1, rules: '60 segundos para memorizar el orden exacto de 15 cartas al azar y recitarlas en voz alta.', bonusHint: 'Recordar 12+ cartas seguidas en su posición exacta.', isCustom: false },
    { id: 'ch_debate', name: 'Debate / Oratoria Improvisada', category: 'intelectual', icon: '🎙️', metricType: 'winner_only', unit: 'veredicto', multiplier: 2, rules: 'Tema polémico aleatorio asignado al momento (posturas por sorteo). 2 min preparación + 3 min debate. Decide el árbitro.', bonusHint: 'Recibir una nota de 9+ sobre 10 en argumentación y temple.', isCustom: false },
    { id: 'ch_foto_urbana', name: 'Reto Fotografía Urbana (20 min)', category: 'intelectual', icon: '📷', metricType: 'winner_only', unit: 'veredicto', multiplier: 1, rules: 'Misma zona y mismo tema creativo (sin editar con IA). El árbitro elige la mejor foto a ciegas.', bonusHint: 'Conseguir unanimidad o premio a la mejor composición.', isCustom: false },
    { id: 'ch_pictionary', name: 'Pictionary / Dibujo a Ciegas', category: 'intelectual', icon: '🎨', metricType: 'score_higher', unit: 'pts', multiplier: 1, rules: '5 conceptos en 45s cada uno dibujando con antifaz o mano no dominante. Puntúa el árbitro.', bonusHint: 'Que el árbitro acierte 4+ dibujos en menos de 15 segundos cada uno.', isCustom: false },
    { id: 'ch_escape_acertijos', name: 'Escape Room / Acertijos Contrarreloj', category: 'intelectual', icon: '🔐', metricType: 'time_lower', unit: 'mm:ss', multiplier: 2, rules: '5 acertijos laterales o sala de escape digital idéntica. Pistas cuestan +2 minutos cada una.', bonusHint: 'Resolver los 5 acertijos sin pedir ni una sola pista.', isCustom: false },

    // =========================================================================
    // AZAR Y TEMPLE (16 pruebas · 2 Reina x2)
    // =========================================================================
    { id: 'ch_ppt', name: 'Piedra, Papel o Tijera (Bo9)', category: 'azar', icon: '✊', metricType: 'match', unit: 'rondas', multiplier: 1, rules: 'Al mejor de 9 rondas al ritmo oficial del árbitro. Si hay coincidencia se repite la mano.', bonusHint: 'Ganar 5-0 o encadenar 4 lecturas seguidas sin fallar.', isCustom: false },
    { id: 'ch_cara_cruz', name: 'Cara o Cruz (Supervivencia 10)', category: 'azar', icon: '🪙', metricType: 'score_higher', unit: 'aciertos', multiplier: 1, rules: '10 lanzamientos de moneda por el árbitro. Cada jugador predice antes de cada lanzamiento.', bonusHint: 'Clavar 8+ aciertos de 10 o racha de 5 seguidos.', isCustom: false },
    { id: 'ch_dados_yahtzee', name: 'Guerra de Dados / Yahtzee Rápido', category: 'azar', icon: '🎲', metricType: 'score_higher', unit: 'pts', multiplier: 1, rules: '5 rondas con 5 dados (máximo 2 relanzamientos por turno) sumando tríos, escaleras y pókers.', bonusHint: 'Sacar un póker (4 iguales) o Yahtzee (5 iguales).', isCustom: false },
    { id: 'ch_carta_alta', name: 'Carta Más Alta (Bo7)', category: 'azar', icon: '🃏', metricType: 'match', unit: 'manos', multiplier: 1, rules: 'Baraja francesa mezclada por el árbitro. Cada uno corta un mazo al azar; al mejor de 7 manos.', bonusHint: 'Sacar As de picas o ganar 4-0 directo.', isCustom: false },
    { id: 'ch_cronometro_ciego', name: 'Cronómetro Ciego a 10.00s', category: 'azar', icon: '⏱️', metricType: 'score_lower', unit: 's error', multiplier: 1, rules: 'Pulsa iniciar y parar intentando clavar exactamente 10.00s sin mirar la pantalla. Suma error de 3 intentos.', bonusHint: 'Clavar un intento con margen de ±0.05s o menos.', isCustom: false },
    { id: 'ch_bottle_flip', name: 'Bottle Flip (Primeros 5)', category: 'azar', icon: '🍾', metricType: 'time_lower', unit: 's', multiplier: 1, rules: 'Misma botella con 1/3 de agua. Gana el primero que logre caer 5 veces de pie.', bonusHint: 'Clavar 3 seguidas sin fallar ni una sola vez.', isCustom: false },
    { id: 'ch_duelo_miradas', name: 'Duelo de Miradas (Sin Parpadear)', category: 'azar', icon: '👁️', metricType: 'time_higher', unit: 's', multiplier: 1, rules: 'Sentados frente a frente a 1 metro sin parpadear ni taparse los ojos. Vigila el árbitro.', bonusHint: 'Superar los 60 segundos sin pestañear.', isCustom: false },
    { id: 'ch_no_te_rias', name: 'No Te Rías Cara a Cara', category: 'azar', icon: '😐', metricType: 'match', unit: 'rondas', multiplier: 1, rules: '3 turnos de 45s intentando hacer reír al rival sin contacto físico. El árbitro sentencia cualquier sonrisa.', bonusHint: 'Aguantar todos los turnos con cara de póker absoluta.', isCustom: false },
    { id: 'ch_adivina_cancion', name: 'Adivina la Canción (3s Intro)', category: 'azar', icon: '🎵', metricType: 'score_higher', unit: 'pts', multiplier: 2, rules: '20 canciones aleatorias elegidas por el árbitro. Suenan 3 segundos: 1 pt artista + 1 pt título.', bonusHint: 'Acertar 5+ canciones en menos del primer segundo.', isCustom: false },
    { id: 'ch_picante', name: 'Reto del Picante (Hot Ones)', category: 'azar', icon: '🌶️', metricType: 'score_higher', unit: 'nivel', multiplier: 2, rules: 'Escalera de 6 salsas/picantes progresivos sin beber leche ni agua durante 3 min tras cada nivel. Controla el árbitro.', bonusHint: 'Superar el nivel máximo (6) sin beber agua en 5 minutos.', isCustom: false },
    { id: 'ch_pulso', name: 'Pulso (Arm Wrestling Bo3)', category: 'azar', icon: '💪', metricType: 'match', unit: 'rondas', multiplier: 1, rules: 'Codos fijos en la mesa, muñecas rectas y mano libre en agarre. Al mejor de 3 con salida del árbitro.', bonusHint: 'Ganar 2-0 en menos de 10 segundos totales.', isCustom: false },
    { id: 'ch_equilibrio', name: 'Equilibrio Pata Coja (Ojos Cerrados)', category: 'azar', icon: '🦩', metricType: 'time_higher', unit: 's', multiplier: 1, rules: 'Pie descalzo o zapatilla plana, ojos cerrados y manos cruzadas al pecho. El crono para al tocar suelo.', bonusHint: 'Superar los 45 segundos sin abrir los ojos ni saltar.', isCustom: false },
    { id: 'ch_moneda_pared', name: 'Moneda a la Pared (Más Cerca)', category: 'azar', icon: '🪙', metricType: 'score_lower', unit: 'cm', multiplier: 1, rules: 'Lanzar una moneda desde 3 metros intentando dejarla lo más pegada posible a la pared sin rebotar lejos. 3 rondas.', bonusHint: 'Dejar la moneda a menos de 2 cm o apoyada en la pared.', isCustom: false },
    { id: 'ch_castillo_cartas', name: 'Castillo de Cartas en 3 Min', category: 'azar', icon: '🏠', metricType: 'score_higher', unit: 'pisos', multiplier: 1, rules: 'Con baraja estándar sobre mesa firme. Gana quien mantenga en pie más pisos pasados 3 minutos.', bonusHint: 'Levantar 4+ pisos completos y que aguanten 10s sin caer.', isCustom: false },
    { id: 'ch_adivinar_peso', name: 'Adivinar Peso Exacto (5 Objetos)', category: 'azar', icon: '⚖️', metricType: 'score_lower', unit: 'g error', multiplier: 1, rules: 'El árbitro trae 5 objetos cotidianos. Cada uno los sostiene 10s y estima su peso en gramos.', bonusHint: 'Clavar algún objeto con un margen de ±10 gramos o menos.', isCustom: false },
    { id: 'ch_perudo', name: 'Mentiroso / Perudo (Dados 1v1)', category: 'azar', icon: '🎲', metricType: 'winner_only', unit: 'dados', multiplier: 1, rules: '5 dados ocultos en cubilete cada uno. Pujas crecientes de cantidad/valor hasta que uno diga «Dudo».', bonusHint: 'Ganar conservando 4 o 5 dados intactos.', isCustom: false }
  ];

  const DEFAULT_TOURNAMENT = {
    name: 'WHO IS BEST BIGHEAD',
    season: 'Temporada 1 · 2026',
    players: {
      p1: { name: 'Diego', nickname: 'ESQUINA ROJA', avatar: 'DI', photo: 'avatars/diego.jpg?v=5', color: '#C8323F' },
      p2: { name: 'Álvaro', nickname: 'ESQUINA AZUL', avatar: 'AL', photo: 'avatars/alvaro.jpg?v=5', color: '#3B9AD9' }
    },
    referee: {
      name: 'Árbitro',
      nickname: 'JUEZ DEL OCTÁGONO',
      avatar: 'AR',
      photo: 'avatars/referee.jpg?v=5',
      color: '#C9A24B'
    },
    scoring: {
      win: 3,
      draw: 1,
      loss: 0,
      bonus: 1,
      allInLimit: 2,
      allInPenalty: 1
    },
    nextChallenge: null
  };

  function getDemoResults() {
    return [
      {
        id: 'demo_1',
        challengeId: 'ch_100m',
        playedAt: '2026-10-03',
        p1Value: '12.64',
        p2Value: '13.18',
        winner: 'p1',
        bonusTo: 'p1',
        bonusReason: 'Sub-13s en el primer sprint oficial.',
        notes: 'Salida explosiva en pista de atletismo municipal.',
        loggedBy: 'p1',
        confirmedByRival: true,
        refereeStatus: 'verified',
        refereeNote: 'Crono comprobado en vídeo.',
        isRematch: false,
        allInBy: 'none',
        evidenceUrl: '',
        evidencePhoto: '',
        createdAt: 1791000000000,
        updatedAt: 1791000000000
      },
      {
        id: 'demo_2',
        challengeId: 'ch_fifa',
        playedAt: '2026-10-08',
        p1Value: '2',
        p2Value: '4',
        winner: 'p2',
        bonusTo: 'p2',
        bonusReason: 'Remontada de un 2-0 en el segundo tiempo.',
        notes: 'Festival de goles en la segunda parte.',
        loggedBy: 'p2',
        confirmedByRival: true,
        refereeStatus: 'none',
        refereeNote: '',
        isRematch: false,
        allInBy: 'none',
        evidenceUrl: '',
        evidencePhoto: '',
        createdAt: 1791432000000,
        updatedAt: 1791432000000
      },
      {
        id: 'demo_3',
        challengeId: 'ch_bolos',
        playedAt: '2026-10-15',
        p1Value: '278',
        p2Value: '278',
        winner: 'draw',
        bonusTo: 'none',
        bonusReason: '',
        notes: 'Empate de infarto en el último frame con pleno.',
        loggedBy: 'p1',
        confirmedByRival: true,
        refereeStatus: 'verified',
        refereeNote: 'Empate oficial certificado.',
        isRematch: false,
        allInBy: 'none',
        evidenceUrl: '',
        evidencePhoto: '',
        createdAt: 1792036800000,
        updatedAt: 1792036800000
      },
      {
        id: 'demo_4',
        challengeId: 'ch_ajedrez',
        playedAt: '2026-10-21',
        p1Value: '1',
        p2Value: '2',
        winner: 'p2',
        bonusTo: 'p2',
        bonusReason: 'Mate en 21 jugadas en la decisiva.',
        notes: 'Match tensísimo decidido con menos de un minuto en reloj.',
        loggedBy: 'p2',
        confirmedByRival: true,
        refereeStatus: 'none',
        refereeNote: '',
        isRematch: false,
        allInBy: 'none',
        evidenceUrl: '',
        evidencePhoto: '',
        createdAt: 1792555200000,
        updatedAt: 1792555200000
      },
      {
        id: 'demo_5',
        challengeId: 'ch_circuito',
        playedAt: '2026-11-02',
        p1Value: '1:04.21',
        p2Value: '1:05.48',
        winner: 'p1',
        bonusTo: 'p1',
        bonusReason: 'Más de 1 segundo por vuelta en karts.',
        notes: 'Tanda de karts al atardecer con pista seca.',
        loggedBy: 'p1',
        confirmedByRival: true,
        refereeStatus: 'verified',
        refereeNote: 'Hoja oficial del circuito validada.',
        isRematch: false,
        allInBy: 'p1',
        evidenceUrl: 'https://www.strava.com/',
        evidencePhoto: '',
        createdAt: 1793592000000,
        updatedAt: 1793592000000
      },
      {
        id: 'demo_6',
        challengeId: 'ch_cronometro_ciego',
        playedAt: '2026-11-11',
        p1Value: '0.18',
        p2Value: '0.04',
        winner: 'p2',
        bonusTo: 'p2',
        bonusReason: 'Clavó 10.04s sin mirar la pantalla.',
        notes: 'Temple de acero frente al cronómetro.',
        loggedBy: 'ref',
        confirmedByRival: true,
        refereeStatus: 'verified',
        refereeNote: 'Validado en directo por el árbitro.',
        isRematch: false,
        allInBy: 'none',
        evidenceUrl: '',
        evidencePhoto: '',
        createdAt: 1794369600000,
        updatedAt: 1794369600000
      },
      {
        id: 'demo_7',
        challengeId: 'ch_trivial',
        playedAt: '2026-11-19',
        p1Value: '23',
        p2Value: '21',
        winner: 'p1',
        bonusTo: 'none',
        bonusReason: '',
        notes: 'Se decidió en las 3 últimas preguntas de ciencia.',
        loggedBy: 'p1',
        confirmedByRival: true,
        refereeStatus: 'none',
        refereeNote: '',
        isRematch: false,
        allInBy: 'none',
        evidenceUrl: '',
        evidencePhoto: '',
        createdAt: 1795060800000,
        updatedAt: 1795060800000
      },
      {
        id: 'demo_8',
        challengeId: 'ch_tenis',
        playedAt: '2026-12-04',
        p1Value: '6-4, 4-6, 10-7',
        p2Value: '4-6, 6-4, 7-10',
        winner: 'p1',
        bonusTo: 'none',
        bonusReason: '',
        notes: 'Partidazo de 2 horas resuelto en el super tie-break.',
        loggedBy: 'p1',
        confirmedByRival: false,
        refereeStatus: 'none',
        refereeNote: '',
        isRematch: false,
        allInBy: 'p2',
        evidenceUrl: '',
        evidencePhoto: '',
        createdAt: 1796356800000,
        updatedAt: 1796356800000
      }
    ];
  }

  function getCategoryMap() {
    const map = {};
    CATEGORIES.forEach((c) => { map[c.id] = c; });
    return map;
  }

  function getMetricMeta(metricType) {
    return METRIC_TYPES.find((m) => m.id === metricType) || METRIC_TYPES[5];
  }

  window.OverallApp.Catalog = {
    CATEGORIES,
    METRIC_TYPES,
    DEFAULT_CHALLENGES,
    DEFAULT_TOURNAMENT,
    getDemoResults,
    getCategoryMap,
    getMetricMeta
  };
})();
