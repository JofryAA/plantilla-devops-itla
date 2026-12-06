# Presentación, Lecciones Aprendidas y Desafíos

## 1. Guion sugerido para la Demo en Vivo
1. **Aplicación funcionando:** Iniciar con `docker compose up -d` o `npm start`, crear/completar/eliminar tareas en `http://localhost:3000` y reiniciar el contenedor para demostrar que los datos persisten en SQLite.
2. **Monitoreo y alertas:** Mostrar `GET /metrics`, `GET /alerts`, los logs JSON en consola y ejecutar `npm run monitor`.
3. **Pipeline CI/CD en GitHub Actions:** Mostrar las 4 etapas (`lint` → `test` → `docker` en `ghcr.io` y `deploy-pages`), y la imagen publicada en Packages de GitHub.

## 2. Desafíos encontrados y soluciones

| Desafío | Solución aplicada |
|---|---|
| Los datos en memoria se perdían al reiniciar el contenedor | Se migró a **SQLite** (`better-sqlite3`) con archivo persistente en volumen Docker `/app/data/tareas.db`. |
| Compilación nativa de SQLite en `node:20-alpine` | Se cambió la imagen base a `node:20-slim` (glibc), permitiendo instalar `better-sqlite3` sin compilar desde fuente y reduciendo tiempo de build. |
| Conteo desfasado de solicitudes en `/metrics` | Se separó `iniciarSolicitud()` (al recibir petición) de `finalizarSolicitud()` (evento `finish`) para que `/metrics` cuente la petición actual. |
| Coexistencia entre modo estático (GitHub Pages) y API completa | El frontend detecta si `/api/tareas` responde; si no hay backend, muestra el aviso estático sin errores en consola. |

## 3. Lecciones aprendidas
- Automatizar `lint` y un umbral mínimo de cobertura (80%) en CI evita que regresiones lleguen a producción.
- Separar la lógica de base de datos (`src/db.js`) y monitoreo (`src/monitoring.js`) facilita escribir pruebas unitarias rápidas en memoria (`:memory:`).
- Contar con `HEALTHCHECK`, logs JSON estructurados y un endpoint `/alerts` simplifica diagnosticar fallos en contenedores.
