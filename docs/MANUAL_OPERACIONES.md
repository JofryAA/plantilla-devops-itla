# Manual de Operaciones y Monitoreo

## 1. Verificación de salud y estado

| Endpoint | Uso | Respuesta esperada |
|---|---|---|
| `GET /health` | Sonda de vida (Docker `HEALTHCHECK`) | `200 OK` `{ "estado": "ok", "baseDatos": "ok" }` |
| `GET /metrics` | Métricas operativas en tiempo real | `solicitudes`, `errores`, `tasaError`, `tareas`, `segundosActivo`, `estadoDb`, `alertasActivas` |
| `GET /alerts` | Evaluación de alertas activas | `{ "estado": "normal" \| "alerta", "total": N, "alertas": [...] }` |

## 2. Logs centralizados (JSON estructurado)

La aplicación emite logs en formato JSON por salida estándar (`stdout`), listos para ser recolectados por Docker o agregadores de logs:

```json
{"timestamp":"2026-12-05T12:00:00.000Z","nivel":"info","metodo":"GET","ruta":"/api/tareas","estado":200,"ms":4}
```

Para inspeccionar logs en Docker:
```bash
docker logs -f tareas-devops-itla
```

## 3. Reglas de alertas configuradas

El módulo `src/monitoring.js` evalúa tres alertas automáticas:
1. **`DB_NO_DISPONIBLE` (severidad: `critica`):** Se activa cuando `SELECT 1` falla en SQLite (`GET /health` responde `503`).
2. **`ERRORES_HTTP_5XX` (severidad: `alta`):** Se activa cuando `errores >= 1` (cualquier respuesta HTTP 5xx). Además, se registra un log con `"nivel": "alert"`.
3. **`TASA_ERROR_ALTA` (severidad: `media`):** Se activa cuando hay al menos 5 solicitudes y la tasa de error supera el `20%`.

### Script de monitoreo automatizado
```bash
APP_URL=http://localhost:3000 npm run monitor
```
El script `scripts/monitor.js` consulta `/health`, `/metrics` y `/alerts`, imprime un resumen JSON y termina con código de salida `1` si hay alguna alerta activa o el servicio no responde (útil para cronjobs o checks externos).

## 4. Respaldo y recuperación de SQLite

La base de datos reside en `/app/data/tareas.db` dentro del volumen Docker `tareas_data`.
- **Respaldo:**
  ```bash
  docker cp tareas-devops-itla:/app/data/tareas.db ./backup-tareas-$(date +%F).db
  ```
- **Rollback de versión:**
  Si una nueva versión falla, desplegar el tag anterior desde `ghcr.io`:
  ```bash
  docker pull ghcr.io/jofryaa/plantilla-devops-itla:sha-<commit_anterior>
  ```
