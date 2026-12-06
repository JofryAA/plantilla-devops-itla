/**
 * Módulo de observabilidad básica: logs JSON estructurados, métricas y alertas simples.
 */
function crearMonitor({ umbralErrores = 1, umbralTasaError = 0.2 } = {}) {
  const estado = {
    solicitudes: 0,
    errores: 0,
    inicio: Date.now(),
    ultimosErrores: []
  };

  function escribirLog(entrada) {
    if (process.env.NODE_ENV !== 'test') {
      console.log(JSON.stringify({
        timestamp: new Date().toISOString(),
        ...entrada
      }));
    }
  }

  function evaluarAlertas(dbSaludable = true) {
    const alertas = [];

    if (!dbSaludable) {
      alertas.push({
        id: 'DB_NO_DISPONIBLE',
        severidad: 'critica',
        mensaje: 'La base de datos SQLite no responde'
      });
    }

    if (estado.errores >= umbralErrores) {
      alertas.push({
        id: 'ERRORES_HTTP_5XX',
        severidad: 'alta',
        mensaje: `Se detectaron ${estado.errores} errores internos del servidor (5xx)`,
        valor: estado.errores,
        umbral: umbralErrores
      });
    }

    const tasaError = estado.solicitudes > 0 ? estado.errores / estado.solicitudes : 0;
    if (estado.solicitudes >= 5 && tasaError > umbralTasaError) {
      alertas.push({
        id: 'TASA_ERROR_ALTA',
        severidad: 'media',
        mensaje: `Tasa de error elevada: ${(tasaError * 100).toFixed(1)}%`,
        valor: Number(tasaError.toFixed(4)),
        umbral: umbralTasaError
      });
    }

    return alertas;
  }

  function iniciarSolicitud() {
    estado.solicitudes++;
  }

  function finalizarSolicitud(metodo, ruta, codigoEstado, ms) {
    const esError5xx = codigoEstado >= 500;

    if (esError5xx) {
      estado.errores++;
      estado.ultimosErrores.push({
        timestamp: new Date().toISOString(),
        metodo,
        ruta,
        estado: codigoEstado
      });
      if (estado.ultimosErrores.length > 20) {
        estado.ultimosErrores.shift();
      }
    }

    escribirLog({
      nivel: esError5xx ? 'error' : 'info',
      metodo,
      ruta,
      estado: codigoEstado,
      ms
    });

    if (esError5xx) {
      const alertas = evaluarAlertas(true);
      if (alertas.length > 0) {
        escribirLog({
          nivel: 'alert',
          mensaje: 'Alerta activa en el servicio',
          alertas
        });
      }
    }
  }

  function obtenerMetricas(conteoTareas, dbSaludable = true) {
    const tasaError = estado.solicitudes > 0
      ? Number((estado.errores / estado.solicitudes).toFixed(4))
      : 0;
    const alertas = evaluarAlertas(dbSaludable);

    return {
      solicitudes: estado.solicitudes,
      errores: estado.errores,
      tasaError,
      tareas: conteoTareas.total,
      tareasCompletadas: conteoTareas.completadas,
      tareasPendientes: conteoTareas.pendientes,
      segundosActivo: Math.round((Date.now() - estado.inicio) / 1000),
      estadoDb: dbSaludable ? 'ok' : 'error',
      alertasActivas: alertas.length,
      alertas
    };
  }

  function registrarSolicitud(metodo, ruta, codigoEstado, ms) {
    iniciarSolicitud();
    finalizarSolicitud(metodo, ruta, codigoEstado, ms);
  }

  return {
    iniciarSolicitud,
    finalizarSolicitud,
    registrarSolicitud,
    evaluarAlertas,
    obtenerMetricas,
    obtenerUltimosErrores: () => [...estado.ultimosErrores]
  };
}

module.exports = { crearMonitor };
