# 📚 Documentación del Sistema de Control Escolar

El **Sistema de Control Escolar** es una plataforma web integral diseñada para la gestión académica, asistencia, tareas, conducta y seguimiento de alumnos en escuelas de nivel primaria.

Está construido con una arquitectura **cliente-servidor** desacoplada (Frontend en React + Vite, Backend en Node.js + Express, Base de Datos compatible con MySQL) e implementa control de acceso basado en roles (**Director** y **Maestro**).

---

## 🏗️ Arquitectura y Tecnologías

### Frontend (`/client`)
- **Framework**: React 18 con Vite 5.
- **Enrutamiento**: React Router DOM v6 (`client/src/App.jsx`).
- **Estilos**: Tailwind CSS + CSS personalizado.
- **Peticiones HTTP**: Axios (`client/src/services/api.js`) con interceptores para adjuntar el token JWT y manejar expiración de sesión.
- **Estado Global**: React Context (`AuthContext`) con persistencia en `localStorage`.
- **Soporte SPA**: Configurado con [client/vercel.json](file:///c:/Users/LeoGonz15/Desktop/Sistema%20de%20Control%20Escolar/client/vercel.json) y [client/public/_redirects](file:///c:/Users/LeoGonz15/Desktop/Sistema%20de%20Control%20Escolar/client/public/_redirects) para evitar errores 404 al recargar rutas.

### Backend (`/server`)
- **Entorno**: Node.js + Express (`server/server.js`).
- **Base de Datos**: MySQL / TiDB Cloud mediante `mysql2` (pool de conexiones con soporte opcional SSL/TLS vía `DB_SSL=true`).
- **Autenticación y Seguridad**:
  - `jsonwebtoken` (JWT) + `bcryptjs` para contraseñas.
  - `express-rate-limit` (protección contra fuerza bruta; configurado con `trust proxy` para proxies inversos como Render/Railway).
  - `express-validator` para validación de entradas.
  - CORS restrictivo configurable por `FRONTEND_URL` (acepta múltiples orígenes separados por coma).
- **Logging**: `winston` (`server/utils/logger.js`), escribiendo en consola (`stdout/stderr`) y en archivos dentro de `server/logs/`.
- **Tareas Programadas**: `node-cron` (`server/cron/auto-reportes.js`).

---

## 👥 Roles y Permisos

| Rol | Alcance | Módulos accesibles |
| :--- | :--- | :--- |
| **Director** | Toda la escuela | Inicio, Alumnos, Asistencia, Tareas, Conducta, Reportes, **Usuarios**, **Grupos**, **Rezago** |
| **Maestro** | Solo sus grupos asignados | Inicio, Alumnos (de sus grupos), Asistencia, Tareas, Conducta, Reportes |
| **Público (Padres)** | Sin login (vía Token QR) | Consulta de reporte semanal del alumno (`/reporte/:qrToken`) |

### Usuarios iniciales (script `init.sql`)
| Email | Contraseña | Rol |
| :--- | :--- | :--- |
| `admin@escuela.com` | `Admin@123` | `director` |
| `maestro@escuela.com` | `Admin@123` | `maestro` |

> **Recomendación**: Cambiar estas contraseñas en producción inmediatamente después del primer acceso.

---

## 🧩 Módulos y Vistas del Sistema

1. **Inicio / Dashboard (`/`, `Home.jsx`)**: Métricas del día y de la semana (total de alumnos, asistencias, alertas de conducta roja, entregas de tareas y reportes recientes).
2. **Alumnos (`/alumnos`, `Alumnos.jsx`)**: Alta, edición y baja lógica de alumnos con datos del tutor y generación de **Token QR** único.
3. **Grupos (`/grupos`, `Grupos.jsx` — Solo Director)**: Gestión de grados/secciones y asignación de maestros.
4. **Usuarios (`/usuarios`, `Usuarios.jsx` — Solo Director)**: Administración de cuentas de directores y maestros.
5. **Asistencia Diaria (`/asistencia`, `AsistenciaDiaria.jsx`)**: Registro diario por grupo (`presente`, `falta`, `retardo`) con observaciones y transacciones SQL.
6. **Tareas (`/tareas`, `Tareas.jsx`)**: Creación de tareas por grupo y registro de entregas por alumno.
7. **Conducta (`/conducta`, `Conducta.jsx`)**: Semáforo diario (`verde`, `amarillo`, `rojo`) con observaciones.
8. **Reportes Semanales (`/reportes`, `Reportes.jsx`)**: Generación manual o automática (viernes 18:00 vía cron) del consolidado semanal.
9. **Rezago (`/rezago`, `Rezago.jsx` — Solo Director)**: Detección y seguimiento de alumnos en riesgo académico/conductual (niveles `bajo`, `medio`, `alto`).
10. **Reporte Público (`/reporte/:qrToken`, `ReportePublico.jsx`)**: Vista pública para padres/tutores accesible mediante código QR.

---

## 🗄️ Base de Datos (`control_escolar_db`)

Definida en `server/database/init.sql` e inicializable con `npm run init-db` dentro de `server/`:

- `usuarios`: Cuentas de directores y maestros.
- `grupos`: Grupos escolares vinculados a un `maestro_id`.
- `alumnos`: Datos del alumno, tutor y `qr_token` único.
- `asistencias`: Registro diario por alumno (`uk_alumno_fecha`).
- `tareas`: Tareas asignadas por grupo.
- `entregas_tareas`: Estado de entrega por alumno y tarea (`uk_tarea_alumno`).
- `conducta`: Semáforo diario por alumno (`uk_alumno_fecha`).
- `reportes_semanales`: Consolidado semanal por alumno y grupo (`uk_grupo_alumno_semana`).
- `rezago`: Alumnos marcados en riesgo (`bajo`, `medio`, `alto`).
- `reportes_publicos_log`: Auditoría de accesos a reportes públicos por QR.

---

## 📡 Endpoints Principales de la API (`/api`)

| Prefijo / Ruta | Archivo de rutas | Acceso |
| :--- | :--- | :--- |
| `GET /` | `server.js` | Público (info básica de la API) |
| `GET /api/health` | `server.js` | Público (estado del servidor) |
| `GET /api/test-db` | `server.js` | Público (prueba de conexión a BD) |
| `/api/auth` | `auth.routes.js` | Público (`/login`) y JWT (`/me`, `/refresh`, `/change-password`) |
| `/api/usuarios` | `usuarios.routes.js` | Director |
| `/api/grupos` | `grupos.routes.js` | Autenticado / Director según operación |
| `/api/alumnos` | `alumnos.routes.js` | Autenticado (Director / Maestro) |
| `/api/asistencias` | `asistencias.routes.js` | Autenticado (Director / Maestro) |
| `/api/tareas` | `tareas.routes.js` | Autenticado (Director / Maestro) |
| `/api/conducta` | `conducta.routes.js` | Autenticado (Director / Maestro) |
| `/api/reportes` | `reportes.routes.js` | Autenticado (Director / Maestro) |
| `/api/rezago` | `rezago.routes.js` | Director |
| `/api/reporte` | `reporte-publico.routes.js` | Público (consulta por `qrToken`) |
| `/api/dashboard` | `dashboard.routes.js` | Autenticado |

---

## 📁 Estructura del Proyecto

```text
Sistema de Control Escolar/
├── client/                     # Frontend React + Vite
│   ├── public/
│   │   └── _redirects          # Regla SPA para Netlify / Cloudflare Pages
│   ├── src/
│   │   ├── components/         # Layout, Navbar, ProtectedRoute, modales
│   │   ├── context/            # AuthContext
│   │   ├── pages/              # Vistas principales (Home, Alumnos, Rezago, etc.)
│   │   ├── services/           # Cliente Axios (api.js)
│   │   ├── App.jsx             # Definición de rutas
│   │   └── main.jsx
│   ├── .env.production
│   ├── package.json
│   ├── vercel.json             # Regla SPA para Vercel
│   └── vite.config.js
│
├── server/                     # Backend Node.js + Express
│   ├── config/                 # database.js, env.validator.js, constants.js
│   ├── controllers/            # Controladores por módulo
│   ├── cron/                   # auto-reportes.js
│   ├── database/               # init.sql, init-db.js
│   ├── middlewares/            # auth, rateLimiter, errorHandler, validation
│   ├── models/                 # Alumno.model.js
│   ├── routes/                 # Definición de endpoints
│   ├── services/               # Lógica de negocio (reportes, usuarios)
│   ├── utils/                  # logger.js, apiResponse.js, validators.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── DOCUMENTACION.md
└── README.md
```

---

## 💻 Instalación y Ejecución en Local

1. **Base de datos**: Inicia MySQL local y configura `server/.env` tomando como base `server/.env.example`.
2. **Backend**:
   ```bash
   cd server
   npm install
   npm run init-db
   npm run dev
   ```
3. **Frontend** (en otra terminal):
   ```bash
   cd client
   npm install
   npm run dev
   ```
   Por defecto el frontend corre en `http://localhost:5173` y el backend en `http://localhost:3000`.

---

## ☁️ Despliegue en Producción (Arquitectura Actual)

El sistema está preparado para operar en tres servicios gratuitos independientes:

| Capa | Servicio | Configuración clave |
| :--- | :--- | :--- |
| **Frontend** | **Vercel** | URL: `https://control-escolar-ecru.vercel.app` · Root Directory: `client` · Build: `npm run build` · Output: `dist` · Variable: `VITE_API_URL=https://controlescolar-03t4.onrender.com/api` |
| **Backend** | **Render** | Root Directory: `server` · Build: `npm install` · Start: `npm start` · URL: `https://controlescolar-03t4.onrender.com` |
| **Base de Datos** | **TiDB Cloud Starter** | Compatible con MySQL (puerto `4000`, requiere `DB_SSL=true`) |

### Variables de Entorno en Backend (Producción)
- `NODE_ENV=production`
- `DB_HOST`, `DB_PORT` (`4000`), `DB_USER`, `DB_PASSWORD`, `DB_NAME` (`control_escolar_db`)
- `DB_SSL=true`
- `JWT_SECRET` (mínimo 32 caracteres)
- `FRONTEND_URL` (URL exacta del frontend en Vercel, para habilitar CORS)

> **Nota sobre el plan gratuito de Render**: El servicio web se suspende tras 15 minutos sin tráfico; la primera petición después de un periodo de inactividad puede tardar entre 30 y 50 segundos en responder.
