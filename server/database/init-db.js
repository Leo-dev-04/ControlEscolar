const mysql = require('mysql2');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const databaseName = process.env.DB_NAME || 'control_escolar_db';
if (!/^[A-Za-z0-9_]+$/.test(databaseName)) {
  console.error('❌ DB_NAME contiene caracteres no válidos');
  process.exit(1);
}

// Crear conexión directa a MySQL (sin especificar base de datos)
const connection = mysql.createConnection({
  host: process.env.DB_HOST || '127.0.0.1',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  multipleStatements: true,
  charset: 'utf8mb4',
  ...(process.env.DB_SSL === 'true' && {
    ssl: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false'
    }
  })
});

connection.connect((err) => {
  if (err) {
    console.error('❌ Error conectando a MySQL:', err.message);
    process.exit(1);
  }

  console.log('✅ Conectado a MySQL');
  
  // Leer el archivo SQL
  const sqlFilePath = path.join(__dirname, 'init.sql');
  
  fs.readFile(sqlFilePath, 'utf8', (err, data) => {
    if (err) {
      console.error('❌ Error leyendo archivo init.sql:', err.message);
      connection.end();
      process.exit(1);
    }

    console.log('📄 Ejecutando script SQL de inicialización...');
      
      const sql = data.replace(/control_escolar_db/g, databaseName);
      connection.query(sql, (err, results) => {
        if (err) {
          console.error('❌ Error ejecutando SQL:', err.message);
          connection.end();
          process.exit(1);
        }

        console.log('✅ Base de datos inicializada correctamente');
        console.log('📊 Tablas creadas:');
        console.log('   - usuarios');
        console.log('   - grupos');
        console.log('   - alumnos');
        console.log('   - asistencias');
        console.log('   - tareas');
        console.log('   - entregas_tareas');
        console.log('   - conducta');
        console.log('   - reportes_semanales');
        console.log('   - rezago');
        console.log('   - reportes_publicos_log');
        console.log('');
        console.log('👤 Usuario de prueba:');
        console.log('   Email: admin@escuela.com');
        console.log('   Contraseña: Admin@123');
        console.log('   Rol: director');
        console.log('');
        console.log('👤 Usuario maestro de prueba:');
        console.log('   Email: maestro@escuela.com');
        console.log('   Contraseña: Admin@123');
        console.log('   Rol: maestro');
        
        connection.end();
        process.exit(0);
      });
    });
});
