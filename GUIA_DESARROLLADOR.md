# Guía para Desarrollador / Diseñador — **WHO IS BEST BIGHEAD**

Esta carpeta contiene el código fuente completo, limpio y portable de **WHO IS BEST BIGHEAD**, una aplicación web progresiva (**PWA**) de competición 1v1 en tiempo real (**Diego vs Álvaro**), sin accesos directos personales ni credenciales privadas de hosting.

---

## 1. Arquitectura y stack técnico

- **Zero-build:** no requiere `npm`, bundlers ni paso de compilación. Funciona directamente con **HTML5, CSS3 y Vanilla JavaScript** mediante scripts clásicos `<script defer>` agrupados bajo el espacio de nombres global `window.OverallApp`.
- **Sincronización en tiempo real:** **Firebase Auth (anónimo) + Cloud Firestore**, cargando el **Firebase Modular SDK v11** dinámicamente vía ESM CDN (`gstatic.com`) desde `public/firebase-sync.js`.
- **Offline / Local:** si no hay sala conectada (o se abre sobre `file://`), todo se persiste en `localStorage` para probar UI y lógica al instante.
- **Despliegue en producción:** carpeta estática `public/` alojada en **Netlify** (`manifest.webmanifest` + `sw.js` con estrategia *network-first*).

---

## 2. Mapa de archivos

### Raíz del paquete
| Archivo | Función |
| :--- | :--- |
| `firestore.rules` | Reglas de seguridad de Cloud Firestore (esquema estricto con `hasAll`/`hasOnly`, membresía verificada por hash SHA-256 del PIN, campos inmutables). |
| `firebase.json` | Configuración de Firebase Hosting y rutas de reglas/índices (por si se despliega con Firebase CLI). |
| `firestore.indexes.json` | Índices compuestos de Firestore (actualmente vacío). |
| `GUIA_DESARROLLADOR.md` | Esta guía. |

### Carpeta `public/` (todo lo que se publica en Netlify)
| Archivo | Función |
| :--- | :--- |
| `index.html` | Estructura HTML de las 5 vistas (`General`, `Pruebas`, `Historial`, `Radar`, `Ajustes`) y todos los modales (resultado, crear/editar prueba, ficha H2H/PRs, desafío programado, sorteo, póster PNG, visor de evidencia e invitación). |
| `styles.css` | Sistema visual oscuro editorial (UFC Fight Pass / F1): variables CSS (`:root`), layout responsive (barra inferior móvil / menú lateral escritorio), portada de cuerpo completo y estilos de todos los componentes. |
| `app.js` | Controlador principal, estado reactivo en `localStorage`, migraciones automáticas de estado, renderizado de vistas, eventos y sincronización bidireccional con `FirebaseSync`. |
| `catalog.js` | Categorías (5), catálogo inicial (100 disciplinas con reglas, hándicap, criterios de bonus y peso `x1`/`x2`), configuración por defecto del torneo y 8 resultados demo (`getDemoResults()`). |
| `scoring.js` | Motor de puntuación (`computeResultPoints`), parseo de tiempos/marcas, auto-detección de ganador, clasificación general, desempates, **All-In (Doble o Nada)**, **Cinturón Lineal** con historial de defensas, **Turno de Draft**, insignias y ficha H2H / récords personales (`computeChallengeProfile`). |
| `charts.js` | Gráfico radar SVG por categorías y gráfica SVG de telemetría (evolución acumulada de puntos). |
| `poster.js` | Generador de cartelera compartible PNG (`1080×1350`) en `<canvas>` con 3 plantillas: *General*, *Último duelo* y *Próximo reto*. |
| `avatars-data.js` | Retratos embebidos en base64 (`p1`, `p2`, `hero`) para que la exportación de póster PNG no sufra errores de CORS / *tainted canvas* incluso en local (`file://`). |
| `firebase-sync.js` | Carga dinámica del SDK Firebase v11, autenticación anónima, creación/unión a salas con hash SHA-256 del PIN, listeners `onSnapshot` y sanitización de documentos antes de escribir en Firestore. |
| `firebase-config.js` | Configuración web pública del proyecto Firebase (no contiene secretos de servidor; el acceso a los datos lo protegen `firestore.rules` y el PIN de cada sala). |
| `manifest.webmanifest` | Metadatos de instalación PWA (nombre, colores, orientación e iconos). |
| `sw.js` | Service Worker (*network-first* para el mismo origen; ignora peticiones externas/Firebase). |
| `avatars/` | Imágenes originales: `hero-fight.jpg` (`864×1152`, proporción 3:4 de cuerpo completo), `diego.jpg` y `alvaro.jpg` (`500×500`). |
| `icons/` | Iconos PWA (`icon.svg`, `icon-maskable.svg`, `icon-192.png`, `icon-512.png`). |

---

## 3. Cómo trabajar y probar en local

1. **Abrir sin instalar nada:** doble clic en `public/index.html` (ideal para retocar HTML/CSS/JS en modo local).
2. **Servidor local recomendado** (necesario si quieres probar Service Worker o Firebase SDK):
   - Extensión **Live Server** en VS Code sobre `public/index.html`, o
   - `npx serve public`, o
   - `python -m http.server 8080 --directory public`
3. **Ver la app llena de datos sin tocar producción:** entra en **Ajustes → Datos y Respaldo → Cargar demo (8 duelos)**. Así podrás revisar el marcador, el cinturón lineal, las fichas H2H/PRs, el radar, la telemetría y la exportación PNG.
4. **Si necesitas probar sincronización Firebase:** **no uses la sala de producción**. Crea una sala temporal propia en **Ajustes → Nube en Tiempo Real** (por ejemplo, código `dev-test-tu-nombre` y un PIN propio). Las reglas permiten crear y probar salas independientes sin afectar al torneo real.

---

## 4. Reglas importantes antes de entregar cambios

1. **Compatibilidad con `firestore.rules` (muy importante):**
   - Las reglas usan validadores estrictos (`hasAll` + `hasOnly`).
   - Si añades o renombras **cualquier campo** en `tournament`, `scoring`, `nextChallenge`, `challenges` o `results`, **debes actualizar también `firestore.rules`** (y avisar al propietario para que lo publique en Firebase Console).
   - De igual forma, las fotos pesadas (`evidencePhoto` en base64) se mantienen solo en `localStorage` a propósito para no saturar Firestore; `evidenceUrl` (máx. 300 caracteres) sí se sincroniza.
2. **Actualizar caché del Service Worker (`public/sw.js`):**
   - Cada vez que entregues una nueva versión, incrementa `CACHE_NAME` (por ejemplo, de `'best-bighead-v7'` a `'best-bighead-v7'`).
   - Si creas archivos nuevos en `public/`, añádelos al array `STATIC_ASSETS` en `sw.js`.
3. **Portraits y póster PNG (`public/avatars/` + `public/avatars-data.js`):**
   - Si sustituyes `hero-fight.jpg`, `diego.jpg` o `alvaro.jpg`, recuerda **regenerar `public/avatars-data.js`** con los nuevos base64 para que el generador de pósters PNG (`poster.js`) refleje las imágenes actualizadas y siga funcionando sin errores de CORS.
4. **Mantener la app *zero-build* (o avisar antes):**
   - El propietario despliega arrastrando la carpeta `public/` a Netlify Drop. Si prefieres introducir React/Vite u otro framework, entrega la carpeta compilada (`dist/`) lista para arrastrar y confirma previamente si el propietario podrá seguir manteniéndola fácilmente.

---

## 5. Cómo devolver la entrega

Envía de vuelta:
1. La carpeta **`public/`** actualizada (lista para subir directamente a Netlify).
2. El archivo **`firestore.rules`** **solo si modificaste el esquema de datos**.
3. Una breve nota resumiendo qué archivos tocaste y qué versión de `CACHE_NAME` dejaste en `sw.js`.
