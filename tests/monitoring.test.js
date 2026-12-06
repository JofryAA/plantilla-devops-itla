const { crearMonitor } = require('../src/monitoring');

describe('Módulo de monitoreo y alertas (unidad)', () => {
  test('cuenta solicitudes y no dispara alertas sin errores', () => {
    const monitor = crearMonitor({ umbralErrores: 1, umbralTasaError: 0.2 });
    monitor.registrarSolicitud('GET', '/health', 200, 3);
    monitor.registrarSolicitud('POST', '/api/tareas', 201, 5);

    const metricas = monitor.obtenerMetricas({ total: 1, completadas: 0, pendientes: 1 }, true);
    expect(metricas).toMatchObject({
      solicitudes: 2,
      errores: 0,
      tasaError: 0,
      tareas: 1,
      estadoDb: 'ok',
      alertasActivas: 0
    });
  });

  test('dispara alerta ERRORES_HTTP_5XX y TASA_ERROR_ALTA ante fallos 500', () => {
    const monitor = crearMonitor({ umbralErrores: 1, umbralTasaError: 0.2 });
    for (let i = 0; i < 4; i++) {
      monitor.registrarSolicitud('GET', '/api/tareas', 200, 2);
    }
    monitor.registrarSolicitud('GET', '/api/fallo', 500, 10);
    monitor.registrarSolicitud('GET', '/api/fallo', 503, 12);

    const alertas = monitor.evaluarAlertas(true);
    const ids = alertas.map(a => a.id);
    expect(ids).toContain('ERRORES_HTTP_5XX');
    expect(ids).toContain('TASA_ERROR_ALTA');
    expect(monitor.obtenerUltimosErrores()).toHaveLength(2);
  });

  test('dispara alerta DB_NO_DISPONIBLE cuando la base de datos falla', () => {
    const monitor = crearMonitor();
    const alertas = monitor.evaluarAlertas(false);
    expect(alertas).toHaveLength(1);
    expect(alertas[0]).toMatchObject({ id: 'DB_NO_DISPONIBLE', severidad: 'critica' });
  });
});
