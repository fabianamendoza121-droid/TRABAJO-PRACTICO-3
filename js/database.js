"use strict";

let db;

// ══════════════════════════════
// INICIALIZAR BASE DE DATOS
// ══════════════════════════════
async function inicializarDB() {
  const SQL = await initSqlJs({
    locateFile: file =>
      `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/${file}`
  });

  const guardada = localStorage.getItem("personashop_db");
  if (guardada) {
    const buffer = Uint8Array.from(atob(guardada), c => c.charCodeAt(0));
    db = new SQL.Database(buffer);
    console.log("✅ Base de datos cargada desde localStorage");
  } else {
    db = new SQL.Database();
    crearTablas();
    insertarDatosIniciales();
    guardarDB();
    console.log("✅ Base de datos nueva creada");
  }
}

function guardarDB() {
  const data   = db.export();
  const base64 = btoa(String.fromCharCode(...data));
  localStorage.setItem("personashop_db", base64);
}

// ══════════════════════════════
// CREAR TABLAS
// ══════════════════════════════
function crearTablas() {
  db.run(`
    CREATE TABLE IF NOT EXISTS Categoria (
      idCategoria  INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre       TEXT NOT NULL,
      descripcion  TEXT
    );
    CREATE TABLE IF NOT EXISTS Producto (
      idProducto   INTEGER PRIMARY KEY AUTOINCREMENT,
      Nombre       TEXT NOT NULL,
      Descripcion  TEXT,
      precio       REAL NOT NULL,
      icono        TEXT DEFAULT 'fa-solid fa-box',
      categoria    TEXT DEFAULT 'accesorios',
      idCategoria  INTEGER,
      FOREIGN KEY (idCategoria) REFERENCES Categoria(idCategoria)
    );
    CREATE TABLE IF NOT EXISTS Inventario (
      idInventario INTEGER PRIMARY KEY AUTOINCREMENT,
      stock        INTEGER DEFAULT 0,
      stock_minimo INTEGER DEFAULT 5,
      idProducto   INTEGER UNIQUE,
      FOREIGN KEY (idProducto) REFERENCES Producto(idProducto)
    );
    CREATE TABLE IF NOT EXISTS Cliente (
      idCliente    INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre       TEXT NOT NULL,
      telefono     TEXT,
      email        TEXT
    );
    CREATE TABLE IF NOT EXISTS Pedido (
      idPedido     INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha        TEXT DEFAULT (date('now')),
      estado       TEXT DEFAULT 'pendiente',
      total        REAL,
      idCliente    INTEGER,
      FOREIGN KEY (idCliente) REFERENCES Cliente(idCliente)
    );
    CREATE TABLE IF NOT EXISTS DetallePedido (
      idDetalle    INTEGER PRIMARY KEY AUTOINCREMENT,
      cantidad     INTEGER,
      precio_unit  REAL,
      subtotal     REAL,
      idPedido     INTEGER,
      idProducto   INTEGER,
      FOREIGN KEY (idPedido)    REFERENCES Pedido(idPedido),
      FOREIGN KEY (idProducto)  REFERENCES Producto(idProducto)
    );
    CREATE TABLE IF NOT EXISTS Factura (
      idFactura    INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha        TEXT DEFAULT (date('now')),
      total        REAL,
      idPedido     INTEGER UNIQUE,
      FOREIGN KEY (idPedido) REFERENCES Pedido(idPedido)
    );
    CREATE TABLE IF NOT EXISTS Personalizacion (
      idPersonalizacion INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente      TEXT,
      telefono     TEXT,
      producto     TEXT,
      texto        TEXT,
      cantidad     INTEGER,
      descripcion  TEXT,
      fechaEntrega TEXT,
      fechaEmision TEXT
    );
  `);
}

// ══════════════════════════════
// DATOS INICIALES
// ══════════════════════════════
function insertarDatosIniciales() {
  db.run(`INSERT INTO Categoria (nombre) VALUES ('Bebidas'),('Accesorios'),('Ropa');`);

  const productos = [
    [1, "Taza Personalizada",      "Cerámica de alta calidad, apta para microondas y lavavajillas.", 20000, "fa-solid fa-mug-hot",              "bebidas"],
    [2, "Case Personalizado",      "Funda para celular con diseño único, varios modelos disponibles.", 85000, "fa-solid fa-mobile-screen-button", "accesorios"],
    [3, "Mouse Pad",               "Superficie antideslizante con impresión de alta definición.", 20000, "fa-solid fa-computer-mouse",         "accesorios"],
    [4, "Taza Mágica",             "Imagen que aparece con el calor. Ideal para regalos sorpresa.", 30000, "fa-solid fa-wand-sparkles",         "bebidas"],
    [5, "Bolígrafos Personalizados","Set de bolígrafos con nombre o logo empresarial grabado.", 25000, "fa-solid fa-pen-nib",                "accesorios"],
    [6, "Termo Personalizado",     "Acero inoxidable doble pared. Mantiene temperatura 12 horas.", 65000, "fa-solid fa-bottle-water",          "bebidas"],
    [7, "Remera Personalizada",    "100% algodón. Impresión de alta calidad que no se desvanece.", 90000, "fa-solid fa-shirt",                 "ropa"],
    [8, "Vaso para Café Sublimable","Vaso de vidrio templado con funda neoprene personalizable.", 65000, "fa-solid fa-coffee",                "bebidas"],
  ];

  const stmt = db.prepare(
    `INSERT OR IGNORE INTO Producto
     (idProducto,Nombre,Descripcion,precio,icono,categoria) VALUES (?,?,?,?,?,?)`
  );
  productos.forEach(p => stmt.run(p));
  stmt.free();

  const stmtInv = db.prepare(
    `INSERT OR IGNORE INTO Inventario (stock,stock_minimo,idProducto) VALUES (50,5,?)`
  );
  for (let i = 1; i <= 8; i++) stmtInv.run([i]);
  stmtInv.free();
}

// ══════════════════════════════════════════════
// CRUD PRODUCTOS
// ══════════════════════════════════════════════

function dbObtenerProductos() {
  const res = db.exec(`
    SELECT p.idProducto, p.Nombre, p.Descripcion, p.precio,
           p.icono, p.categoria, i.stock
    FROM Producto p
    JOIN Inventario i ON p.idProducto = i.idProducto
    ORDER BY p.idProducto
  `);
  if (!res.length) return [];
  return res[0].values.map(r => ({
    idProducto: r[0], Nombre: r[1], Descripcion: r[2],
    precio: r[3], icono: r[4], categoria: r[5], stock: r[6]
  }));
}

function dbAgregarProducto(nombre, descripcion, precio, icono, categoria, stock) {
  // ── TRANSACCIÓN: agregar producto + inventario juntos ──
  db.run("BEGIN TRANSACTION");
  try {
    db.run(
      `INSERT INTO Producto (Nombre,Descripcion,precio,icono,categoria) VALUES (?,?,?,?,?)`,
      [nombre, descripcion, precio, icono, categoria]
    );
    const id = db.exec("SELECT last_insert_rowid()")[0].values[0][0];
    db.run(
      `INSERT INTO Inventario (stock,stock_minimo,idProducto) VALUES (?,5,?)`,
      [stock, id]
    );
    db.run("COMMIT");
    guardarDB();
    return id;
  } catch (e) {
    db.run("ROLLBACK");
    console.error("Error al agregar producto:", e.message);
    return null;
  }
}

function dbModificarProducto(id, nombre, descripcion, precio, icono, categoria, stock) {
  // ── TRANSACCIÓN: modificar producto + inventario juntos ──
  db.run("BEGIN TRANSACTION");
  try {
    db.run(
      `UPDATE Producto SET Nombre=?,Descripcion=?,precio=?,icono=?,categoria=? WHERE idProducto=?`,
      [nombre, descripcion, precio, icono, categoria, id]
    );
    db.run(
      `UPDATE Inventario SET stock=? WHERE idProducto=?`,
      [stock, id]
    );
    db.run("COMMIT");
    guardarDB();
  } catch (e) {
    db.run("ROLLBACK");
    console.error("Error al modificar producto:", e.message);
  }
}

function dbEliminarProducto(id) {
  // ── TRANSACCIÓN: eliminar inventario y producto juntos ──
  db.run("BEGIN TRANSACTION");
  try {
    db.run(`DELETE FROM Inventario WHERE idProducto=?`, [id]);
    db.run(`DELETE FROM Producto   WHERE idProducto=?`, [id]);
    db.run("COMMIT");
    guardarDB();
  } catch (e) {
    db.run("ROLLBACK");
    console.error("Error al eliminar producto:", e.message);
  }
}

// ══════════════════════════════════════════════
// CRUD CLIENTES
// ══════════════════════════════════════════════

function dbObtenerClientes() {
  const res = db.exec(`SELECT idCliente,nombre,telefono,email FROM Cliente ORDER BY idCliente`);
  if (!res.length) return [];
  return res[0].values.map(r => ({
    idCliente: r[0], nombre: r[1], telefono: r[2], email: r[3]
  }));
}

function dbAgregarCliente(nombre, telefono, email) {
  db.run(`INSERT INTO Cliente (nombre,telefono,email) VALUES (?,?,?)`, [nombre, telefono, email]);
  guardarDB();
  return db.exec("SELECT last_insert_rowid()")[0].values[0][0];
}

function dbModificarCliente(id, nombre, telefono, email) {
  db.run(
    `UPDATE Cliente SET nombre=?,telefono=?,email=? WHERE idCliente=?`,
    [nombre, telefono, email, id]
  );
  guardarDB();
}

function dbEliminarCliente(id) {
  db.run(`DELETE FROM Cliente WHERE idCliente=?`, [id]);
  guardarDB();
}

// ══════════════════════════════════════════════
// CRUD PEDIDOS — CON TRANSACCIÓN COMPLETA
// ══════════════════════════════════════════════

function dbObtenerPedidos() {
  const res = db.exec(`
    SELECT p.idPedido, p.fecha, p.estado, p.total, c.nombre AS cliente
    FROM Pedido p
    LEFT JOIN Cliente c ON p.idCliente = c.idCliente
    ORDER BY p.idPedido DESC
  `);
  if (!res.length) return [];
  return res[0].values.map(r => ({
    idPedido: r[0], fecha: r[1], estado: r[2], total: r[3], cliente: r[4]
  }));
}

function dbGuardarPedido(idCliente, total, productosCarrito) {
  // ══════════════════════════════════════════════
  // TRANSACCIÓN: todas las operaciones del pedido
  // se confirman juntas (COMMIT) o se cancelan
  // todas (ROLLBACK) si algo falla.
  // ══════════════════════════════════════════════
  db.run("BEGIN TRANSACTION");

  try {
    // 1. Validar stock de cada producto antes de hacer nada
    for (const item of productosCarrito) {
      const res = db.exec(
        `SELECT stock FROM Inventario WHERE idProducto=?`,
        [item.id]
      );
      if (!res.length) continue;
      const stockActual = res[0].values[0][0];

      if (stockActual < item.quantity) {
        // Stock insuficiente → ROLLBACK, no se guarda nada
        db.run("ROLLBACK");
        return {
          error: true,
          mensaje: `Stock insuficiente para "${item.name}". Disponible: ${stockActual}`
        };
      }
    }

    // 2. Insertar el pedido
    db.run(
      `INSERT INTO Pedido (estado, total, idCliente) VALUES ('pendiente', ?, ?)`,
      [total, idCliente]
    );
    const idPedido = db.exec("SELECT last_insert_rowid()")[0].values[0][0];

    // 3. Insertar detalles y descontar stock por cada producto
    for (const item of productosCarrito) {
      const subtotal = item.price * item.quantity;

      db.run(
        `INSERT INTO DetallePedido
         (cantidad, precio_unit, subtotal, idPedido, idProducto)
         VALUES (?, ?, ?, ?, ?)`,
        [item.quantity, item.price, subtotal, idPedido, item.id]
      );

      // Descontar stock del inventario
      db.run(
        `UPDATE Inventario SET stock = stock - ? WHERE idProducto = ?`,
        [item.quantity, item.id]
      );
    }

    // 4. Generar factura automáticamente
    db.run(
      `INSERT INTO Factura (total, idPedido) VALUES (?, ?)`,
      [total, idPedido]
    );

    // Todo salió bien → CONFIRMAR todos los cambios
    db.run("COMMIT");
    guardarDB();
    return { error: false, idPedido };

  } catch (e) {
    // Algo falló → CANCELAR todos los cambios
    db.run("ROLLBACK");
    return {
      error: true,
      mensaje: "Error al procesar el pedido: " + e.message
    };
  }
}

function dbModificarEstadoPedido(id, estado) {
  db.run(`UPDATE Pedido SET estado=? WHERE idPedido=?`, [estado, id]);
  guardarDB();
}

function dbEliminarPedido(id) {
  // ── TRANSACCIÓN: eliminar detalles, factura y pedido juntos ──
  db.run("BEGIN TRANSACTION");
  try {
    db.run(`DELETE FROM DetallePedido WHERE idPedido=?`, [id]);
    db.run(`DELETE FROM Factura       WHERE idPedido=?`, [id]);
    db.run(`DELETE FROM Pedido        WHERE idPedido=?`, [id]);
    db.run("COMMIT");
    guardarDB();
  } catch (e) {
    db.run("ROLLBACK");
    console.error("Error al eliminar pedido:", e.message);
  }
}

// ══════════════════════════════════════════════
// GUARDAR PERSONALIZACIÓN
// ══════════════════════════════════════════════

function dbGuardarPersonalizacion(datos) {
  db.run(
    `INSERT INTO Personalizacion
     (cliente,telefono,producto,texto,cantidad,descripcion,fechaEntrega,fechaEmision)
     VALUES (?,?,?,?,?,?,?,?)`,
    [datos.cliente, datos.telefono, datos.producto, datos.texto,
     datos.cantidad, datos.descripcion, datos.fechaEntrega, datos.fechaEmision]
  );
  guardarDB();
}

// ══════════════════════════════════════════════
// VERIFICAR STOCK BAJO (para alertas visuales)
// ══════════════════════════════════════════════

function dbVerificarStockBajo() {
  const productos = dbObtenerProductos();
  return {
    sinStock:  productos.filter(p => p.stock === 0),
    stockBajo: productos.filter(p => p.stock > 0 && p.stock <= 5)
  };
}