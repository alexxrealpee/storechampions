// Conexión a MySQL de Hostinger. Datos en variables de entorno:
// DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
import mysql from 'mysql2/promise';

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 5,
});

// Crea la tabla si no existe. Las imágenes NO se guardan aquí:
// solo sus URLs de img.linnk.pro, dentro del JSON del producto.
export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS productos (
      id VARCHAR(80) NOT NULL PRIMARY KEY,
      datos LONGTEXT NOT NULL,
      activo TINYINT(1) NOT NULL DEFAULT 1,
      orden INT NOT NULL DEFAULT 0,
      creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      KEY idx_activo_orden (activo, orden)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  // Clientes y administradores. La contraseña se guarda cifrada (scrypt), nunca en texto plano.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(190) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      rol VARCHAR(10) NOT NULL DEFAULT 'cliente',
      nombre VARCHAR(120) NOT NULL DEFAULT '',
      telefono VARCHAR(30) NOT NULL DEFAULT '',
      ciudad VARCHAR(80) NOT NULL DEFAULT '',
      direccion VARCHAR(255) NOT NULL DEFAULT '',
      creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  // Pedidos hechos por clientes con sesión iniciada
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pedidos (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      codigo VARCHAR(40) NOT NULL,
      usuario_id INT UNSIGNED NOT NULL,
      datos LONGTEXT NOT NULL,
      total INT NOT NULL DEFAULT 0,
      creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_usuario_codigo (usuario_id, codigo),
      KEY idx_usuario (usuario_id, creado_en)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  // Pedidos de clientes sin cuenta (invitados): usuario_id puede ser NULL
  try {
    const [cols] = await pool.query("SHOW COLUMNS FROM pedidos LIKE 'usuario_id'");
    if (cols?.[0]?.Null === 'NO') await pool.query('ALTER TABLE pedidos MODIFY usuario_id INT UNSIGNED NULL');
  } catch (e) {
    console.warn('[db] no se pudo permitir pedidos de invitados:', e.message);
  }
  // Ajustes de la tienda editables desde el panel (ej. la foto principal de la portada)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ajustes (
      clave VARCHAR(60) NOT NULL PRIMARY KEY,
      valor TEXT NOT NULL,
      actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  // Imágenes externas ya re-subidas a img.linnk.pro (evita duplicarlas al repetir una migración)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS imagenes_migradas (
      origen_hash CHAR(64) NOT NULL PRIMARY KEY,
      origen TEXT NOT NULL,
      url VARCHAR(1000) NOT NULL,
      creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}

export function rowToProduct(row) {
  const data = typeof row.datos === 'string' ? JSON.parse(row.datos) : row.datos;
  return { ...data, id: row.id };
}
