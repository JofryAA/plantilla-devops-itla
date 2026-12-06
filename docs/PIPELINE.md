# Documentación del Pipeline CI/CD

El flujo de integración y despliegue continuo está definido en `.github/workflows/ci.yml` y se ejecuta automáticamente en cada `push` o `pull_request` hacia la rama `main`.

## Diagrama de etapas

```
[lint (ESLint)] ──▶ [test (Jest + Cobertura >= 80%)] ──┬──▶ [docker (Build + Push a ghcr.io)]
                                                        └──▶ [deploy-pages (GitHub Pages)]
```

## Descripción de cada etapa (Job)

### 1. `lint` — Análisis estático (ESLint)
- **Herramienta:** ESLint (`eslint.config.js`).
- **Alcance:** Archivos en `src/`, `tests/` y `scripts/`.
- **Propósito:** Detectar errores de sintaxis, variables no usadas (`no-unused-vars`), variables no declaradas (`no-undef`), uso de `var` y comparaciones inseguras (`eqeqeq`) antes de ejecutar pruebas.

### 2. `test` — Pruebas automatizadas y cobertura (Jest)
- **Dependencia:** `needs: lint`.
- **Herramienta:** Jest + Supertest (`npm test`).
- **Tipos de pruebas:**
  - **Unitarias:** `tests/db.test.js` (capa SQLite en memoria y disco) y `tests/monitoring.test.js` (métricas y reglas de alerta).
  - **Integración:** `tests/app.test.js` (endpoints HTTP `/health`, `/metrics`, `/alerts`, `/api/tareas` y manejo de errores).
- **Umbral mínimo:** 80% en `statements`, `branches`, `functions` y `lines` (configurado en `package.json`). Si la cobertura cae por debajo del 80%, el pipeline falla.

### 3. `docker` — Construcción y publicación en GHCR
- **Dependencia:** `needs: test`.
- **Acciones:**
  - En `pull_request`: construye la imagen Docker para validar que el `Dockerfile` compila sin errores, sin publicarla.
  - En `push` a `main`: inicia sesión en `ghcr.io` usando `GITHUB_TOKEN`, etiqueta la imagen con `latest` y `sha-<commit>`, y la publica en **GitHub Container Registry**.

### 4. `deploy-pages` — Despliegue a GitHub Pages
- **Dependencia:** `needs: test`.
- **Condición:** Solo en `push` a `main`.
- **Acción:** Empaqueta la carpeta `public/` y la despliega en GitHub Pages como demo estática accesible públicamente.

## Permisos requeridos
En `.github/workflows/ci.yml` se declaran permisos mínimos:
- `contents: read` (clonar repositorio)
- `packages: write` (publicar imagen en `ghcr.io`)
- `pages: write` e `id-token: write` (desplegar en GitHub Pages)
