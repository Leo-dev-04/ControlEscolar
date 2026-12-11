# Documentación del Sistema de Control Escolar

El **Sistema de Control Escolar** es una plataforma web integral diseñada para la gestión académica, asistencia, conducta y seguimiento de alumnos, orientada a instituciones de nivel primaria. 

El sistema está diseñado con una arquitectura cliente-servidor (Frontend en React y Backend en Node.js/Express) e implementa un sistema de control de acceso basado en roles (Director y Maestro).

---

## 🏗️ Arquitectura y Tecnologías

### Frontend (`/client`)
- **Framework**: React 18 con Vite.
- **Enrutamiento**: React Router DOM (v6).
- **Estilos**: Tailwind CSS + CSS puro para ciertos componentes (ej. Login).
- **Peticiones HTTP**: Axios con interceptores para manejar tokens JWT de forma automática.
- **Estado Global**: React Context (ej. `AuthContext` para mantener la sesión del usuario).

### Backend (`/server`)
- **Entorno**: Node.js con Express.
- **Base de Datos**: MySQL (usando `mysql2` con soporte para promesas).
- **Autenticación**: JSON Web Tokens (JWT) y encriptación de contraseñas con `bcryptjs`.
- **Seguridad**: `express-rate-limit` para prevenir ataques de fuerza bruta y `express-validator` para validar las entradas del usuario.
- **Tareas Programadas**: `node-cron` para la generación automática de reportes.

---

## 👥 Roles de Usuario

El sistema divide las responsabilidades en dos roles principales:

1. **Director (Administrador)**
   - Acceso total al sistema.
   - Puede crear, editar y eliminar usuarios (maestros), alumnos y grupos.
   - Puede ver la información y métricas de **toda la escuela**.
   - Acceso exclusivo a los módulos de: *Usuarios*, *Grupos* y *Rezago*.

2. **Maestro**
   - Acceso limitado a los **grupos que tiene asignados**.
   - Puede tomar asistencia, asignar/calificar tareas, y registrar el color de conducta de sus alumnos.
   - No puede eliminar alumnos ni grupos, ni acceder al panel de administración de usuarios.

---

## 🧩 Módulos y Funcionalidades Principales

### 1. Dashboard (Inicio)
- Muestra un resumen del día y la semana.
- Métricas rápidas: Total de alumnos, asistencia del día, alumnos con conducta roja en el día, entregas de tareas en la semana, y los últimos reportes generados.
- Si entra un maestro, solo ve las estadísticas de sus grupos; si entra el director, ve el panorama general de la escuela.

### 2. Gestión de Alumnos y Grupos
- **Grupos**: Permite organizar a los alumnos por grado y sección (ej. "1° A"). Los grupos son asignados a los maestros.
- **Alumnos**: Registro de información personal, datos del tutor (nombre, email, teléfono) y generación automática de un **Token QR** único por cada alumno.

### 3. Asistencia Diaria
- Permite registrar la asistencia por grupo en una fecha específica.
- Estados posibles: `Presente`, `Falta`, `Retardo`.
- Permite agregar observaciones específicas para cada alumno en ese día.

### 4. Tareas
- El maestro puede crear tareas especificando título, descripción y fechas de asignación y entrega.
- Registro individualizado de si cada alumno entregó o no la tarea, junto con observaciones opcionales.

### 5. Conducta (Semáforo)
- Sistema basado en colores para registrar el comportamiento diario:
  - 🟢 **Verde**: Buen comportamiento.
  - 🟡 **Amarillo**: Precaución / Llamado de atención.
  - 🔴 **Rojo**: Mal comportamiento.
- Incluye observaciones detalladas si el alumno recibe un color amarillo o rojo.

### 6. Sistema de Reportes Semanales
- **Generación Automática (Cron Job)**: El sistema cuenta con una tarea en segundo plano (`/server/cron/auto-reportes.js`) que se ejecuta todos los viernes a las 18:00 hrs.
- Consolida toda la información de la semana (asistencias, tareas entregadas vs asignadas, semáforo de conducta y observaciones).
- El sistema puede generar los reportes a demanda (manualmente desde la interfaz) o de forma automática.

### 7. Reporte Público (Consulta para Padres)
- Los padres de familia pueden consultar el rendimiento de sus hijos mediante un enlace público basado en el **Token QR** del alumno (`/reporte/:qrToken`).
- Este endpoint no requiere autenticación y muestra un resumen de la semana actual y un historial de las últimas 4 semanas.

### 8. Módulo de Rezago (Solo Director)
- Analiza los datos de los reportes semanales para identificar automáticamente alumnos en riesgo.
- **Criterios de rezago**:
  - Asistencia menor al 40%.
  - Tareas entregadas menor al 30%.
  - Conducta roja en más del 30% de los días.
- Permite al director focalizar esfuerzos en los alumnos que necesitan mayor atención.

---

## 📁 Estructura del Código

### Backend (`/server`)
- `server.js`: Punto de entrada principal. Configura Express, middlewares globales (CORS, body parser, rate limiters) y monta las rutas.
- `/config/`: Configuraciones de la Base de Datos (`database.js`), validación de variables de entorno (`env.validator.js`) y constantes globales de la app (`constants.js`).
- `/controllers/`: Lógica de negocio de la API. Aquí se procesan las peticiones (`req`) y se envían las respuestas (`res`). Ejemplo: `alumnos.controller.js`, `auth.controller.js`.
- `/middlewares/`:
  - `auth.middleware.js`: Verifica tokens JWT y restringe acceso por roles.
  - `errorHandler.middleware.js`: Captura y estandariza errores que ocurren en la aplicación.
  - `rateLimiter.middleware.js`: Limita la cantidad de peticiones para evitar spam.
  - `validation.middleware.js`: Intercepta y devuelve errores si el body de la petición no cumple con las reglas.
- `/models/`: Contiene la capa de abstracción de datos para entidades complejas, principalmente `Alumno.model.js` (para consultas paginadas y filtros).
- `/routes/`: Define los endpoints HTTP de la API y vincula validadores, middlewares de seguridad y controladores.
- `/services/`: Lógica pesada o compartida que no pertenece directamente a un controlador (ej. generación del consolidado semanal en `reportes.service.js`).
- `/utils/`: Utilidades generales como el estandarizador de respuestas (`apiResponse.js`), validadores (`validators.js`) y el sistema de logs con Winston (`logger.js`).
- `/cron/`: Contiene los scripts que se ejecutan automáticamente por tiempo.

### Frontend (`/client/src`)
- `main.jsx` & `App.jsx`: Puntos de entrada. Definen el enrutador principal y envuelven la app con el `AuthProvider`.
- `/components/`: Componentes reutilizables de UI (Layout principal, Navbar, Sidebar, Modales, `ProtectedRoute` para rutas privadas).
- `/pages/`: Las vistas principales de la aplicación (`Login.jsx`, `Home.jsx`, `Alumnos.jsx`, `AsistenciaDiaria.jsx`, etc.).
- `/context/`: Contiene `AuthContext.jsx`, que gestiona el estado del usuario logueado en la memoria de la aplicación de React y persiste la sesión usando `localStorage`.
- `/services/`: Archivos para comunicarse con el Backend. `api.js` configura Axios para inyectar automáticamente el Token JWT en cada petición.

---

## ⚙️ Flujo de Datos Típico (Ejemplo: Registrar Asistencia)

1. El Maestro entra a la vista `/asistencia` y selecciona uno de sus grupos y una fecha.
2. React envía una petición `GET` a través de Axios (inyectando su Token de sesión).
3. Express recibe la petición. `auth.middleware.js` valida el Token y confirma que el usuario es maestro.
4. El controlador (`asistencias.controller.js`) usa la base de datos para recuperar la lista de alumnos del grupo.
5. El servidor responde con un JSON estándar generado por `ApiResponse.js`.
6. El Maestro llena la lista y le da a Guardar.
7. Se envía un `POST` al servidor con el array de asistencias.
8. El controlador inicia una **Transacción en MySQL** (para evitar guardar datos a medias si algo falla), elimina cualquier asistencia previa para ese día, inserta las nuevas y hace *commit*.

---

## 🔑 Consideraciones de Seguridad
- **Cifrado de contraseñas**: Todas las contraseñas están hasheadas en base de datos.
- **JWT**: Las sesiones expiran y el cliente maneja los redireccionamientos si el token caduca.
- **Inyección SQL**: El backend usa sentencias preparadas de `mysql2` (`?`) para evitar cualquier ataque de inyección SQL.
- **Rate Limiting**: Existen límites para evitar ataques de fuerza bruta en el Login (`/api/auth/login`).
