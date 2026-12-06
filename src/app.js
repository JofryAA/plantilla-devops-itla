// Aplicación web de lista de tareas con persistencia SQLite, métricas JSON y alertas.
const express = require('express');
const path = require('path');
const { crearBaseDatos } = require('./db');
const { crearMonitor } = require('./monitoring');

const MAX_TITULO = 200;

function validarId(parametro) {
  const id = Number(parametro);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

function createApp(opciones = {}) {
  const app = express();
  const dbPath = opciones.dbPath || (process.env.NODE_ENV === 'test' ? ':memory:' : undefined);
  const db = opciones.db || crearBaseDatos(dbPath);
  const monitor = opciones.monitor || crearMonitor();

  app.locals.db = db;
  app.locals.monitor = monitor;

  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // Registro (log) JSON estructurado de cada solicitud: base para el monitoreo y alertas.
  app.use((req, res, next) => {
    monitor.iniciarSolicitud();
    const t0 = Date.now();
    res.on('finish', () => {
      monitor.finalizarSolicitud(req.method, req.path, res.statusCode, Date.now() - t0);
    });
    next();
  });

  app.get('/health', (req, res) => {
    const dbOk = db.verificarSalud();
    if (!dbOk) {
      return res.status(503).json({ estado: 'error', baseDatos: 'error' });
    }
    res.json({ estado: 'ok', baseDatos: 'ok' });
  });

  app.get('/metrics', (req, res) => {
    const dbOk = db.verificarSalud();
    const conteo = dbOk ? db.contarTareas() : { total: 0, completadas: 0, pendientes: 0 };
    res.json(monitor.obtenerMetricas(conteo, dbOk));
  });

  app.get('/alerts', (req, res) => {
    const dbOk = db.verificarSalud();
    const alertas = monitor.evaluarAlertas(dbOk);
    res.json({
      estado: alertas.length > 0 ? 'alerta' : 'normal',
      total: alertas.length,
      alertas,
      ultimosErrores: monitor.obtenerUltimosErrores()
    });
  });

  app.get('/api/tareas', (req, res) => {
    res.json(db.listarTareas());
  });

  app.post('/api/tareas', (req, res) => {
    const titulo = (req.body && typeof req.body.titulo === 'string') ? req.body.titulo.trim() : '';
    if (!titulo) {
      return res.status(400).json({ error: 'El título es obligatorio' });
    }
    if (titulo.length > MAX_TITULO) {
      return res.status(400).json({ error: `El título no puede superar ${MAX_TITULO} caracteres` });
    }
    const tarea = db.crearTarea(titulo);
    res.status(201).json(tarea);
  });

  app.patch('/api/tareas/:id', (req, res) => {
    const id = validarId(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID de tarea inválido' });

    const tarea = db.alternarTarea(id);
    if (!tarea) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.json(tarea);
  });

  app.delete('/api/tareas/:id', (req, res) => {
    const id = validarId(req.params.id);
    if (!id) return res.status(400).json({ error: 'ID de tarea inválido' });

    const eliminada = db.eliminarTarea(id);
    if (!eliminada) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.status(204).end();
  });

  // Manejador global de errores para capturar fallos inesperados y alimentar métricas/alertas.
  app.use((err, req, res, _next) => {
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

module.exports = { createApp, validarId, MAX_TITULO };
