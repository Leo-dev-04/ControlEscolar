-- Configurar opciones de seguridad
SET FOREIGN_KEY_CHECKS = 0;
SET UNIQUE_CHECKS = 0;

-- Crear base de datos si no existe
CREATE DATABASE IF NOT EXISTS control_escolar_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE control_escolar_db;

-- Restaurar opciones de seguridad
SET FOREIGN_KEY_CHECKS = 1;
SET UNIQUE_CHECKS = 1;

-- Tabla de Usuarios (Directores y Maestros)
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  rol ENUM('director', 'maestro') NOT NULL DEFAULT 'maestro',
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_rol (rol)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de Grupos
CREATE TABLE IF NOT EXISTS grupos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(50) NOT NULL,
  escuela VARCHAR(100) NOT NULL DEFAULT 'Gabino Barreda',
  grado INT NOT NULL DEFAULT 1,
  seccion VARCHAR(10) NOT NULL DEFAULT 'A',
  ciclo_escolar VARCHAR(20) DEFAULT '2026-2027',
  descripcion VARCHAR(255),
  maestro_id INT NULL,
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (maestro_id) REFERENCES usuarios(id) ON DELETE SET NULL,
  INDEX idx_escuela (escuela),
  INDEX idx_maestro (maestro_id),
  INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de Alumnos
CREATE TABLE IF NOT EXISTS alumnos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  apellido_paterno VARCHAR(50),
  apellido_materno VARCHAR(50),
  email VARCHAR(100),
  matricula VARCHAR(50) UNIQUE,
  fecha_nacimiento DATE,
  grupo_id INT NOT NULL,
  tutor_nombre VARCHAR(100),
  tutor_email VARCHAR(100),
  tutor_telefono VARCHAR(20),
  qr_token VARCHAR(255) UNIQUE NOT NULL,
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
  INDEX idx_grupo (grupo_id),
  INDEX idx_matricula (matricula),
  INDEX idx_qr_token (qr_token),
  INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de Asistencias
CREATE TABLE IF NOT EXISTS asistencias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alumno_id INT NOT NULL,
  grupo_id INT NOT NULL,
  fecha DATE NOT NULL,
  estado ENUM('presente', 'falta', 'retardo') NOT NULL,
  observaciones TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (alumno_id) REFERENCES alumnos(id) ON DELETE CASCADE,
  FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
  UNIQUE KEY uk_alumno_fecha (alumno_id, fecha),
  INDEX idx_grupo_fecha (grupo_id, fecha),
  INDEX idx_fecha (fecha)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de Tareas
CREATE TABLE IF NOT EXISTS tareas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  grupo_id INT NOT NULL,
  titulo VARCHAR(255) NOT NULL,
  descripcion TEXT,
  fecha_asignacion DATE NOT NULL,
  fecha_entrega DATE NOT NULL,
  creado_por INT NOT NULL,
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
  FOREIGN KEY (creado_por) REFERENCES usuarios(id),
  INDEX idx_grupo (grupo_id),
  INDEX idx_fecha_entrega (fecha_entrega),
  INDEX idx_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de Entregas de Tareas
CREATE TABLE IF NOT EXISTS entregas_tareas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tarea_id INT NOT NULL,
  alumno_id INT NOT NULL,
  entregado BOOLEAN DEFAULT FALSE,
  fecha_entrega DATETIME,
  observaciones TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tarea_id) REFERENCES tareas(id) ON DELETE CASCADE,
  FOREIGN KEY (alumno_id) REFERENCES alumnos(id) ON DELETE CASCADE,
  UNIQUE KEY uk_tarea_alumno (tarea_id, alumno_id),
  INDEX idx_entregado (entregado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de Conducta (Semáforo)
CREATE TABLE IF NOT EXISTS conducta (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alumno_id INT NOT NULL,
  grupo_id INT NOT NULL,
  fecha DATE NOT NULL,
  color ENUM('verde', 'amarillo', 'rojo') NOT NULL,
  observaciones TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (alumno_id) REFERENCES alumnos(id) ON DELETE CASCADE,
  FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
  UNIQUE KEY uk_alumno_fecha (alumno_id, fecha),
  INDEX idx_grupo_fecha (grupo_id, fecha),
  INDEX idx_fecha (fecha),
  INDEX idx_color (color)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de Reportes Semanales
CREATE TABLE IF NOT EXISTS reportes_semanales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  grupo_id INT NOT NULL,
  alumno_id INT NOT NULL,
  semana_inicio DATE NOT NULL,
  semana_fin DATE NOT NULL,
  asistencia_presente INT DEFAULT 0,
  asistencia_falta INT DEFAULT 0,
  asistencia_retardo INT DEFAULT 0,
  tareas_asignadas INT DEFAULT 0,
  tareas_entregadas INT DEFAULT 0,
  conducta_verde INT DEFAULT 0,
  conducta_amarillo INT DEFAULT 0,
  conducta_rojo INT DEFAULT 0,
  observaciones TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
  FOREIGN KEY (alumno_id) REFERENCES alumnos(id) ON DELETE CASCADE,
  UNIQUE KEY uk_grupo_alumno_semana (grupo_id, alumno_id, semana_inicio),
  INDEX idx_semana (semana_inicio, semana_fin)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de Rezago (Alumnos en Riesgo)
CREATE TABLE IF NOT EXISTS rezago (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alumno_id INT NOT NULL,
  grupo_id INT NOT NULL,
  razon_rezago VARCHAR(255) NOT NULL,
  nivel_riesgo ENUM('bajo', 'medio', 'alto') NOT NULL,
  creado_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (alumno_id) REFERENCES alumnos(id) ON DELETE CASCADE,
  FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
  INDEX idx_grupo (grupo_id),
  INDEX idx_nivel_riesgo (nivel_riesgo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de Historial de Reportes Públicos (para auditoría)
CREATE TABLE IF NOT EXISTS reportes_publicos_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  qr_token VARCHAR(255) NOT NULL,
  alumno_id INT,
  ip_address VARCHAR(45),
  user_agent TEXT,
  accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (alumno_id) REFERENCES alumnos(id) ON DELETE SET NULL,
  INDEX idx_qr_token (qr_token),
  INDEX idx_accessed_at (accessed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertar un usuario administrador de prueba (contraseña: Admin@123)
-- La contraseña debe ser hasheada. Este es un hash bcrypt de "Admin@123":
INSERT IGNORE INTO usuarios (nombre, email, password, rol, activo) 
VALUES 
  ('Administrador', 'admin@escuela.com', '$2a$10$DFeFeb4I7U.cDhR9k4UMnuhfb9kBDHaJO40mTXdZgSKp.Fms5hFxK', 'director', TRUE),
  ('Maestro Demo', 'maestro@escuela.com', '$2a$10$DFeFeb4I7U.cDhR9k4UMnuhfb9kBDHaJO40mTXdZgSKp.Fms5hFxK', 'maestro', TRUE);
