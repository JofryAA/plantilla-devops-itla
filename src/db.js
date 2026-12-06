const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

/**
 * Inicializa la conexión SQLite y crea la tabla de tareas si no existe.
 * @param {string} [dbPath] Ruta al archivo SQLite o ':memory:' para pruebas.
 */
function crearBaseDatos(dbPath) {
  const ruta = dbPath || process.env.DB_PATH || path.join(__dirname, '..', 'data', 'tareas.db');

  if (ruta !== ':memory:') {
    fs.mkdirSync(path.dirname(ruta), { recursive: true });
  }

  const db = new Database(ruta);
  if (ruta !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS tareas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      completada INTEGER NOT NULL DEFAULT 0,
      creada_en TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const stmtListar = db.prepare('SELECT id, titulo, completada, creada_en FROM tareas ORDER BY id ASC');
  const stmtObtener = db.prepare('SELECT id, titulo, completada, creada_en FROM tareas WHERE id = ?');
  const stmtCrear = db.prepare('INSERT INTO tareas (titulo, completada) VALUES (?, 0)');
  const stmtActualizarEstado = db.prepare('UPDATE tareas SET completada = ? WHERE id = ?');
  const stmtEliminar = db.prepare('DELETE FROM tareas WHERE id = ?');
  const stmtContar = db.prepare(`
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN completada = 1 THEN 1 ELSE 0 END), 0) AS completadas
    FROM tareas
  `);
  const stmtSalud = db.prepare('SELECT 1 AS ok');

  function formatearTarea(fila) {
    if (!fila) return null;
    return {
      id: fila.id,
      titulo: fila.titulo,
      completada: Boolean(fila.completada),
      creadaEn: fila.creada_en
    };
  }

  return {
    listarTareas() {
      return stmtListar.all().map(formatearTarea);
    },

    crearTarea(titulo) {
      const info = stmtCrear.run(titulo);
      return formatearTarea(stmtObtener.get(info.lastInsertRowid));
    },

    alternarTarea(id) {
      const actual = stmtObtener.get(id);
      if (!actual) return null;
      const nuevoEstado = actual.completada ? 0 : 1;
      stmtActualizarEstado.run(nuevoEstado, id);
      return formatearTarea(stmtObtener.get(id));
    },

    eliminarTarea(id) {
      const info = stmtEliminar.run(id);
      return info.changes > 0;
    },

    contarTareas() {
      const fila = stmtContar.get();
      return {
        total: fila.total,
        completadas: fila.completadas,
        pendientes: fila.total - fila.completadas
      };
    },

    verificarSalud() {
      try {
        const res = stmtSalud.get();
        return Boolean(res && res.ok === 1);
      } catch {
        return false;
      }
    },

    cerrar() {
      db.close();
    }
  };
}

module.exports = { crearBaseDatos };
