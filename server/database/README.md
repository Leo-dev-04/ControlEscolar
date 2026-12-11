# Inicialización de la Base de Datos

## Problema Actual
La base de desarrollo local configurada como `control_escolar_local` necesita sus tablas y usuarios semilla para permitir el login.

## Solución

### Opción 1: Ejecutar el script de Node.js (Recomendado)

1. Abre una terminal en la carpeta del servidor:
```bash
cd server
```

2. Ejecuta el comando de inicialización:
```bash
npm run init-db
```

Este comando:
- Crea la base de datos indicada por `DB_NAME` si no existe
- Crea todas las tablas necesarias
- Inserta usuarios de prueba
- Configura las relaciones y índices

### Opción 2: Ejecutar el script SQL manualmente en MySQL

Si prefieres ejecutar el SQL directamente:

1. Abre MySQL Workbench o línea de comandos de MySQL
2. Copia y pega el contenido del archivo `database/init.sql`
3. Ejecuta el script

## Usuarios de Prueba Creados

Después de ejecutar la inicialización, podrás acceder con:

### Director/Administrador
- **Email**: `admin@escuela.com`
- **Contraseña**: `Admin@123`
- **Rol**: Director (acceso total)

### Maestro
- **Email**: `maestro@escuela.com`
- **Contraseña**: `Admin@123`
- **Rol**: Maestro (acceso limitado)

## Estructura de Tablas Creadas

El script crea las siguientes tablas:
- `usuarios` - Usuarios del sistema (directores y maestros)
- `grupos` - Grupos de alumnos
- `alumnos` - Registro de alumnos
- `asistencias` - Registro diario de asistencia
- `tareas` - Tareas asignadas por maestros
- `entregas_tareas` - Control de entregas de tareas
- `conducta` - Semáforo de conducta (verde, amarillo, rojo)
- `reportes_semanales` - Reportes consolidados por semana
- `rezago` - Alumnos identificados en riesgo
- `reportes_publicos_log` - Auditoría de acceso a reportes públicos

## Próximos Pasos

1. Ejecuta: `npm run init-db` en la carpeta `/server`
2. Inicia el servidor: `npm run dev`
3. En otra terminal, inicia el cliente: `cd client && npm run dev`
4. Accede a `http://localhost:5173` y prueba login con los usuarios anteriores

## Notas Importantes

- Las contraseñas están hasheadas en la base de datos
- Después de la inicialización, puedes crear más usuarios desde la interfaz admin
- No ejecutes `init-db` si ya tienes datos, ya que eliminará y recreará las tablas (considera hacer backup primero)
