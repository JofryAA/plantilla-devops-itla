const fs = require('fs');
const os = require('os');
const path = require('path');
const { crearBaseDatos } = require('../src/db');

describe('Capa de datos SQLite (unidad)', () => {
  let db;

  beforeEach(() => {
    db = crearBaseDatos(':memory:');
  });

  afterEach(() => {
    db.cerrar();
  });

  test('crea, lista, alterna y elimina tareas correctamente', () => {
    expect(db.verificarSalud()).toBe(true);
    expect(db.listarTareas()).toEqual([]);

    const creada = db.crearTarea('Configurar SQLite');
    expect(creada).toMatchObject({ id: 1, titulo: 'Configurar SQLite', completada: false });
    expect(db.contarTareas()).toEqual({ total: 1, completadas: 0, pendientes: 1 });

    const alternada = db.alternarTarea(1);
    expect(alternada.completada).toBe(true);
    expect(db.contarTareas()).toEqual({ total: 1, completadas: 1, pendientes: 0 });

    expect(db.alternarTarea(999)).toBeNull();
    expect(db.eliminarTarea(1)).toBe(true);
    expect(db.eliminarTarea(1)).toBe(false);
    expect(db.listarTareas()).toEqual([]);
  });

  test('persiste datos en disco al reabrir la base de datos', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'itla-sqlite-'));
    const archivoDb = path.join(dir, 'tareas.db');

    const db1 = crearBaseDatos(archivoDb);
    db1.crearTarea('Persistir en disco');
    db1.cerrar();

    const db2 = crearBaseDatos(archivoDb);
    const tareas = db2.listarTareas();
    expect(tareas).toHaveLength(1);
    expect(tareas[0].titulo).toBe('Persistir en disco');
    db2.cerrar();

    fs.rmSync(dir, { recursive: true, force: true });
  });
});
