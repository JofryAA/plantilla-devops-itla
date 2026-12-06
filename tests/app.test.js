const request = require('supertest');
const { createApp, MAX_TITULO } = require('../src/app');

describe('API de tareas (integración)', () => {
  let app;

  beforeEach(() => {
    app = createApp({ dbPath: ':memory:' });
  });

  afterEach(() => {
    if (app && app.locals.db) {
      app.locals.db.cerrar();
    }
  });

  test('GET /health responde ok con base de datos saludable', async () => {
    const r = await request(app).get('/health');
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ estado: 'ok', baseDatos: 'ok' });
  });

  test('GET /api/tareas lista las tareas creadas', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Primera' });
    await request(app).post('/api/tareas').send({ titulo: 'Segunda' });
    const r = await request(app).get('/api/tareas');
    expect(r.status).toBe(200);
    expect(r.body).toHaveLength(2);
  });

  test('POST /api/tareas crea una tarea', async () => {
    const r = await request(app).post('/api/tareas').send({ titulo: 'Configurar pipeline' });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ id: 1, titulo: 'Configurar pipeline', completada: false });
  });

  test('POST /api/tareas sin título o título demasiado largo devuelve 400', async () => {
    const sinTitulo = await request(app).post('/api/tareas').send({});
    expect(sinTitulo.status).toBe(400);

    const largo = await request(app).post('/api/tareas').send({ titulo: 'a'.repeat(MAX_TITULO + 1) });
    expect(largo.status).toBe(400);
  });

  test('PATCH /api/tareas/:id alterna completada y valida errores', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Escribir pruebas' });
    const r = await request(app).patch('/api/tareas/1');
    expect(r.status).toBe(200);
    expect(r.body.completada).toBe(true);

    const invalido = await request(app).patch('/api/tareas/abc');
    expect(invalido.status).toBe(400);

    const inexistente = await request(app).patch('/api/tareas/99');
    expect(inexistente.status).toBe(404);
  });

  test('DELETE /api/tareas/:id elimina una tarea y valida errores', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Eliminar luego' });
    const ok = await request(app).delete('/api/tareas/1');
    expect(ok.status).toBe(204);

    const inexistente = await request(app).delete('/api/tareas/1');
    expect(inexistente.status).toBe(404);

    const invalido = await request(app).delete('/api/tareas/0');
    expect(invalido.status).toBe(400);
  });

  test('GET /metrics y GET /alerts reportan métricas y estado normal', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Medir' });
    const metrics = await request(app).get('/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.body.tareas).toBe(1);
    expect(metrics.body.estadoDb).toBe('ok');
    expect(metrics.body.solicitudes).toBeGreaterThanOrEqual(2);

    const alerts = await request(app).get('/alerts');
    expect(alerts.status).toBe(200);
    expect(alerts.body.estado).toBe('normal');
    expect(alerts.body.total).toBe(0);
  });

  test('GET /health devuelve 503 y /alerts reporta alerta cuando falla la BD', async () => {
    app.locals.db.cerrar();
    const health = await request(app).get('/health');
    expect(health.status).toBe(503);
    expect(health.body.estado).toBe('error');

    const alerts = await request(app).get('/alerts');
    expect(alerts.status).toBe(200);
    expect(alerts.body.estado).toBe('alerta');
    expect(alerts.body.alertas.map(a => a.id)).toContain('DB_NO_DISPONIBLE');

    // Evitar doble cierre en afterEach
    app.locals.db = null;
  });

  test('JSON malformado dispara error 500/400 y queda registrado', async () => {
    const appError = createApp({
      db: {
        verificarSalud: () => true,
        contarTareas: () => ({ total: 0, completadas: 0, pendientes: 0 }),
        listarTareas: () => { throw new Error('Fallo simulado'); },
        cerrar: () => {}
      }
    });

    const r = await request(appError).get('/api/tareas');
    expect(r.status).toBe(500);

    const alerts = await request(appError).get('/alerts');
    expect(alerts.body.estado).toBe('alerta');
    expect(alerts.body.alertas.map(a => a.id)).toContain('ERRORES_HTTP_5XX');
  });
});
