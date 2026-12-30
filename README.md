# WHO IS BEST BIGHEAD

Aplicación web progresiva (**PWA**) de estilo deportivo editorial (UFC / F1) para llevar una competición 1v1 en tiempo real (**Diego vs Álvaro**) con **Árbitro Oficial** y **100 disciplinas** repartidas en 6 categorías.

- **Demo / App en vivo:** https://whoisbestbighead.netlify.app
- **Guía técnica completa para editar y contribuir:** [GUIA_DESARROLLADOR.md](GUIA_DESARROLLADOR.md)

## Características principales
- **Portada UFC Face-Off 4:3** con marcador en vivo, barra de pulso, balance `V-E-V` y módulo central del **Árbitro Oficial**.
- **100 pruebas oficiales en 6 categorías** (`Físico y Combate`, `Deportes y Precisión`, `Motor y Gaming`, `Mesa y Estrategia`, `Reto Intelectual`, `Azar y Temple`) + **18 Pruebas Reina (`x2`)**.
- **Mecánicas competitivas:** Comodín **All-In (Doble o Nada)**, **Cinturón Lineal** con historial de defensas, **Turno de Draft**, **Hándicap pactado**, **Desafíos Programados** con cuenta atrás y **Evidencias**.
- **Estadísticas y exportables:** Gráfico **Radar SVG** de 6 ejes, telemetría de puntos acumulados, fichas **H2H / Récords Personales (PRs)** y generador de **Cartelera PNG (`1080×1350`)**.
- **Zero-build:** HTML5, CSS3 y Vanilla JS (`window.OverallApp`) con **Firebase Auth (anónimo) + Cloud Firestore** vía ESM CDN.

## Inicio rápido en local
1. Clona o descarga el repositorio.
2. Abre `public/index.html` (o usa Live Server / `npx serve public`).
3. En **Ajustes → Datos y Respaldo**, pulsa **Cargar demo (8 duelos)** para probar todas las gráficas, fichas y pósters sin tocar ninguna sala real.

> **Importante antes de hacer cambios:** lee [GUIA_DESARROLLADOR.md](GUIA_DESARROLLADOR.md) para respetar las reglas estrictas de `firestore.rules`, incrementar `CACHE_NAME` en `public/sw.js` y regenerar `public/avatars-data.js` si sustituyes imágenes.
