/**
 * Script de monitoreo y verificación de alertas.
 * Consulta /health, /metrics y /alerts y devuelve código de salida 1 si hay fallos o alertas activas.
 */
const BASE_URL = process.env.APP_URL || 'http://localhost:3000';

async function verificar() {
  const [resSalud, resMetricas, resAlertas] = await Promise.all([
    fetch(`${BASE_URL}/health`),
    fetch(`${BASE_URL}/metrics`),
    fetch(`${BASE_URL}/alerts`)
  ]);

  const salud = await resSalud.json();
  const metricas = await resMetricas.json();
  const alertas = await resAlertas.json();

  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    nivel: alertas.total > 0 || !resSalud.ok ? 'alert' : 'info',
    url: BASE_URL,
    salud,
    metricas: {
      solicitudes: metricas.solicitudes,
      errores: metricas.errores,
      tareas: metricas.tareas,
      estadoDb: metricas.estadoDb
    },
    alertasActivas: alertas.total,
    alertas: alertas.alertas
  }));

  if (!resSalud.ok || alertas.total > 0) {
    process.exit(1);
  }
}

verificar().catch((err) => {
  console.error(JSON.stringify({
    timestamp: new Date().toISOString(),
    nivel: 'error',
    mensaje: 'No se pudo conectar con el servicio',
    detalle: err.message
  }));
  process.exit(1);
});
