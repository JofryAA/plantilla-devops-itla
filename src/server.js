const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const app = createApp();
const server = app.listen(PORT, () => {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    nivel: 'info',
    mensaje: `Servidor escuchando en http://localhost:${PORT}`
  }));
});

function apagar(senal) {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    nivel: 'info',
    mensaje: `Señal ${senal} recibida, cerrando servidor...`
  }));
  server.close(() => {
    if (app.locals.db) {
      app.locals.db.cerrar();
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => apagar('SIGINT'));
process.on('SIGTERM', () => apagar('SIGTERM'));
