# Proyecto Final DevOps — Lista de Tareas (ITLA)

Aplicación web de lista de tareas con **Node.js/Express**, persistencia en **SQLite**, pruebas unitarias y de integración con **Jest**, análisis estático con **ESLint**, contenedor **Docker** publicado en **GitHub Container Registry (`ghcr.io`)**, despliegue de frontend estático en **GitHub Pages**, y observabilidad básica mediante logs JSON, métricas y alertas.

## Arquitectura del proyecto

| Componente | Archivo(s) | Descripción |
|---|---|---|
| API Backend | `src/app.js`, `src/server.js` | API REST de tareas, validación y apagado elegante |
| Base de datos | `src/db.js` | Persistencia en SQLite (`better-sqlite3`) con soporte WAL |
| Monitoreo y alertas | `src/monitoring.js`, `scripts/monitor.js` | Logs JSON estructurados, `/metrics`, `/alerts` y script de chequeo |
| Frontend web | `public/index.html` | Interfaz HTML/CSS/JS con filtros y barra de estado en vivo |
| Pruebas automatizadas | `tests/*.test.js` | Pruebas unitarias y de integración (Jest + Supertest, umbral ≥ 80%) |
| Análisis estático | `eslint.config.js` | Reglas ESLint sobre `src/`, `tests/` y `scripts/` |
| Contenedor | `Dockerfile`, `docker-compose.yml` | Imagen `node:22-slim` con usuario no-root, volumen y `HEALTHCHECK` |
| Pipeline CI/CD | `.github/workflows/ci.yml` | `lint` → `test` → `docker` (GHCR) + `deploy-pages` |

## Endpoints disponibles

- `GET /health` — Estado de salud del servicio y conexión SQLite (`200` o `503`).
- `GET /metrics` — Métricas en JSON (`solicitudes`, `errores`, `tasaError`, `tareas`, `estadoDb`, `alertasActivas`).
- `GET /alerts` — Estado de alertas activas (`DB_NO_DISPONIBLE`, `ERRORES_HTTP_5XX`, `TASA_ERROR_ALTA`).
- `GET /api/tareas` — Lista todas las tareas almacenadas en SQLite.
- `POST /api/tareas` — Crea una tarea (`{ "titulo": "..." }`, máximo 200 caracteres).
- `PATCH /api/tareas/:id` — Alterna el estado `completada` de una tarea.
- `DELETE /api/tareas/:id` — Elimina una tarea por su ID.

## Inicio rápido

```bash
npm install
npm run lint      # Análisis estático con ESLint
npm test          # Pruebas unitarias e integración + cobertura (>= 80%)
npm start         # Inicia en http://localhost:3000
```

Con Docker Compose:
```bash
docker compose up --build -d
npm run monitor   # Verifica /health, /metrics y /alerts
```

## Documentación completa

- [Guía de instalación](docs/INSTALACION.md)
- [Documentación del pipeline CI/CD](docs/PIPELINE.md)
- [Manual de operaciones y monitoreo](docs/MANUAL_OPERACIONES.md)
- [Guía de presentación, lecciones aprendidas y desafíos](docs/PRESENTACION_Y_LECCIONES.md)
