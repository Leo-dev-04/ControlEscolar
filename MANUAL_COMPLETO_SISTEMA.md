# 📘 Documento Integral: Qué Hace y Qué Puede Hacer el Sistema de Control Escolar

Este documento describe **de forma completa y exacta** todas las funcionalidades, reglas de negocio, permisos, automatizaciones, medidas de seguridad y capacidades técnicas del **Sistema de Control Escolar**.

---

## 1. Propósito General
Plataforma web responsiva (funciona en **PC, laptop, tablet y celular**) diseñada para la gestión diaria y seguimiento académico, conductual y de asistencia en escuelas primarias, conectando en un solo flujo a **Directores**, **Maestros** y **Padres de Familia / Tutores**.

---

## 2. Roles y Control de Acceso

| Rol | Cómo accede | Qué puede hacer | Qué tiene restringido |
| :--- | :--- | :--- | :--- |
| **Director** | Correo + contraseña (`/login`) | Ver métricas de **toda la escuela**, administrar usuarios, crear/editar/eliminar grupos, gestionar alumnos, regenerar códigos QR, generar y eliminar reportes, consultar el módulo de **Rezago**, y supervisar en **solo lectura** asistencias, tareas y conducta. | No modifica directamente asistencias, tareas ni conducta diaria (modo supervisión). |
| **Maestro** | Correo + contraseña (`/login`) | Ver métricas y alumnos **únicamente de sus grupos asignados**; registrar asistencia diaria, crear tareas y marcar entregas, registrar el semáforo de conducta con observaciones, dar de alta/editar alumnos de sus grupos, y generar/enviar reportes semanales por WhatsApp. | No ve grupos de otros maestros, no puede eliminar alumnos ni reportes, y no accede a *Grupos*, *Usuarios* ni *Rezago*. |
| **Padre / Tutor** | Enlace público o código QR (`/reporte/:qrToken`), **sin contraseña** | Consultar en su celular el reporte semanal actualizado de su hijo/a y el historial de semanas anteriores. | No puede ver información de otros alumnos ni acceder al panel escolar. |

---

## 3. Todo lo que Hace el Sistema por Módulo

### 3.1 Autenticación, Sesión y Perfil
- **Inicio de sesión seguro** (`/login`) con correo y contraseña verificada con `bcryptjs` y generación de token **JWT** (expiración configurable, por defecto `24h`).
- **Protección contra fuerza bruta**: máximo **5 intentos de login cada 15 minutos** por IP (`loginLimiter`).
- **Cambio de contraseña** desde el menú lateral (*Cambiar contraseña*) validando la contraseña actual.
- **Cierre de sesión automático**: si el token expira o es inválido (`401`), el sistema limpia la sesión local y redirige automáticamente a `/login`.

### 3.2 Inicio / Dashboard (`/`)
- Saludo personalizado según la hora del día y fecha actual.
- **4 tarjetas de resumen en tiempo real** (filtradas automáticamente según si es Director o Maestro):
  1. **Alumnos activos**: total en la escuela o en los grupos del docente.
  2. **Asistencia de hoy**: presentes, faltas y retardos registrados en la fecha actual (o aviso `"Sin registrar hoy"`).
  3. **Tareas de la semana**: entregas realizadas frente al total registrado de lunes a viernes.
  4. **Reportes generados**: total acumulado y fecha de la última generación.
- **Alertas de conducta roja del día**: lista automática de alumnos con semáforo rojo en el día actual (con grupo y observación).
- **Accesos directos** a todos los módulos permitidos para el rol conectado.

### 3.3 Asistencia Diaria (`/asistencia`)
- Selección de **grupo** y **fecha** (por defecto el día actual).
- Precarga automática de la lista de alumnos del grupo; si ya había asistencia guardada para esa fecha, la muestra para poder consultarla o corregirla.
- **Cambio rápido con un clic** por alumno entre tres estados:
  - `Presente`
  - `Retardo`
  - `Falta`
- **Guardado atómico con transacción SQL**: reemplaza de forma segura los registros del grupo/fecha sin dejar datos a medias si ocurre un fallo.
- *Director*: vista de supervisión en solo lectura. *Maestro*: registro y actualización.

### 3.4 Tareas y Seguimiento de Entregas (`/tareas`)
- **Creación de tareas** por grupo con título (3–200 caracteres), descripción opcional y fecha de entrega.
- **Pase de lista de entregas** en el mismo flujo: marca alumno por alumno si entregó o quedó pendiente.
- **Historial de tareas del grupo**: muestra tarjetas ordenadas de la más reciente a la más antigua (paginadas de 5 en 5 con opción para ver más), indicando barra de progreso y conteo exacto (`entregaron / total`).
- *Director*: vista de supervisión en solo lectura. *Maestro*: creación y registro.

### 3.5 Semáforo de Conducta (`/conducta`)
- Selección de **grupo** y **fecha**.
- Evaluación diaria por alumno mediante semáforo de 3 colores:
  - 🟢 **Verde** (*Excelente*)
  - 🟡 **Amarillo** (*Regular*)
  - 🔴 **Rojo** (*Necesita mejorar*)
- **Notas / Observaciones individuales**: modal rápido por alumno para anotar detalles de comportamiento del día.
- Guardado transaccional por grupo y fecha.
- *Director*: vista de supervisión en solo lectura. *Maestro*: registro y actualización.

### 3.6 Gestión de Alumnos y Códigos QR (`/alumnos`)
- **Alta, edición y baja lógica** (`activo = FALSE`, conservando historial) de alumnos.
- **Campos y validaciones**:
  - Nombre y apellidos obligatorios.
  - Fecha de nacimiento y grupo asignado.
  - Datos del tutor: nombre, correo electrónico (validado) y teléfono (exactamente **10 dígitos**).
  - **CURP** opcional con validación de formato oficial mexicano (18 caracteres).
- **Organización visual automática**: agrupa a los alumnos por **Escuela** (pestañas) y por **Grado / Sección** (acordeones desplegables) con conteo de alumnos.
- **Buscador instantáneo** por nombre, apellidos o grado/grupo.
- **Código QR único por alumno**:
  - Al crear un alumno, se genera automáticamente un `qr_token` criptográfico único de 64 caracteres hexadecimales.
  - **Modal de QR**: muestra el código QR listo para escanear o imprimir, botón para **copiar enlace**, botón para **compartir por WhatsApp** directamente al teléfono del tutor, y botón para **regenerar QR** (solo Director, invalidando el enlace anterior por seguridad).

### 3.7 Reportes Semanales y Envío por WhatsApp (`/reportes`)
- **Generación bajo demanda**: consolida para un grupo toda la semana actual (lunes a viernes):
  - Días presentes, faltas y retardos.
  - Total de tareas asignadas y entregas realizadas.
  - Conteo de días en verde, amarillo y rojo, más todas las observaciones de conducta concatenadas.
  - Si ya existe reporte de esa semana para el alumno, **lo actualiza** sin duplicarlo.
- **Generación automática programada (`node-cron`)**: configurada para ejecutarse cada **viernes a las 18:00 hrs (hora CDMX)**.
- **Historial de reportes** con resumen visual de conducta (*Excelente*, *Buena*, *Regular*, *Necesita mejorar*) y eliminación de reportes (solo Director).
- **Envío directo por WhatsApp**: arma automáticamente un mensaje formateado con los resultados de la semana del alumno y el enlace directo a su reporte QR, abriendo `wa.me/52<telefono>` con el número del tutor.

### 3.8 Reporte Público para Padres (`/reporte/:qrToken`)
- Página pública optimizada para celulares, sin necesidad de cuenta ni contraseña:
  - **Encabezado tipo credencial** con el nombre de la escuela, iniciales, nombre completo, grado/grupo y rango de la semana.
  - **Banner de resumen en lenguaje sencillo** (*"¡Muy buena semana!"*, *"Semana regular"* o *"Semana con puntos por atender"*).
  - **Tarjetas visuales** de Asistencia (*"Asistió X de Y días"*), Tareas (*"Entregó X de Y tareas"*) y Semáforo de Conducta (*Bien*, *Atención*, *Reporte* con días).
  - **Observaciones del maestro** (o mensaje de tranquilidad si no hubo observaciones negativas).
  - **Historial de semanas anteriores** (últimos reportes guardados con sus notas).
  - Botón de **Reintentar** en caso de falla de conexión.

### 3.9 Detección de Rezago (`/rezago` — Solo Director)
- Analiza automáticamente los reportes semanales de la última semana generada aplicando tres umbrales:
  1. **Rezago en asistencia**: asistencia menor al **40%**.
  2. **Rezago en tareas**: entregas menores al **30%**.
  3. **Rezago en conducta**: días en rojo mayores al **30%**.
- Clasifica a los alumnos detectados según la cantidad de indicadores afectados:
  - **Riesgo Bajo** (1 indicador)
  - **Riesgo Medio** (2 indicadores)
  - **Riesgo Alto** (2 o más en alerta / 3 indicadores, ordenados primero)
- Muestra tarjetas de conteo por indicador, alerta destacada de riesgo alto y **buscador** por nombre de alumno o grupo.

### 3.10 Gestión de Grupos (`/grupos` — Solo Director)
- Pestañas por escuela (*Gabino Barreda* y *Luis Donaldo Colosio*) con contador de grupos.
- Alta, edición y desactivación de grupos:
  - **Grado**: 1° a 6°.
  - **Sección**: A, B, C o D.
  - **Ciclo escolar** (por defecto `2026-2027`).
  - **Maestro asignado** (lista de maestros activos, o `-- Sin asignar --`).
- **Prevención de duplicados**: impide crear dos grupos activos con la misma escuela, grado y sección.
- Muestra en cada tarjeta el docente asignado y el total de alumnos activos.

### 3.11 Gestión de Usuarios (`/usuarios` — Solo Director)
- Lista de usuarios con buscador y filtro, mostrando nombre, correo, rol y estado (activo/inactivo).
- **Alta y edición** de Directores y Maestros con **generador automático de contraseñas temporales**.
- **Asignación múltiple de grupos**: permite marcar qué grupos pertenecen a cada maestro directamente desde su modal.
- **Desactivación** (soft delete) y **eliminación permanente** de usuarios.

---

## 4. Seguridad, Confiabilidad y Arquitectura

- **Base de datos (`control_escolar_db`)**: 10 tablas relacionales (`usuarios`, `grupos`, `alumnos`, `asistencias`, `tareas`, `entregas_tareas`, `conducta`, `reportes_semanales`, `rezago`, `reportes_publicos_log`) con llaves foráneas e índices optimizados.
- **Seguridad API**:
  - Consultas parametrizadas (`?`) con `mysql2` para prevenir inyección SQL.
  - Validación de esquemas y tipos en cada petición con `express-validator`.
  - Límite general de **100 peticiones cada 15 minutos** por IP en `/api/`.
  - `CORS` restrictivo hacia la URL autorizada del frontend (`FRONTEND_URL`).
  - `HTTPS` en frontend y backend + conexión cifrada **TLS 1.2** hacia la base de datos (`DB_SSL=true`).
- **Logs y monitoreo**: registro estructurado con `winston` en consola y archivos (`error.log`, `combined.log`), además de endpoints públicos `/api/health` y `/api/test-db`.
- **Infraestructura actual (100% gratuita)**:
  - **Frontend**: React 18 + Vite + Tailwind CSS en **Vercel** (`https://control-escolar-ecru.vercel.app`).
  - **Backend**: Node.js + Express en **Render** (`https://controlescolar-03t4.onrender.com`).
  - **Base de datos**: **TiDB Cloud Starter** (compatible con MySQL 8.0).

---

## 5. Alcance y Limitaciones Actuales (Transparencia Operativa)
- **Requiere conexión a internet**: no cuenta con almacenamiento offline ni sincronización diferida en navegador.
- **Reposo en plan gratuito de Render**: tras 15 minutos sin tráfico, la primera petición puede tardar ~15–50 segundos en despertar; mientras el servidor esté en reposo, el cron automático de los viernes no se ejecutará (se puede generar el reporte manualmente con un clic desde `/reportes`).
- **Envío de reportes**: el envío hacia padres implementado en la interfaz es mediante **enlace/QR** y **WhatsApp Web/móvil** (no hay envío automático de correos SMTP activo desde el backend actualmente).
- **Escuelas configuradas en UI**: el selector de escuelas en `/grupos` tiene definidas *Gabino Barreda* y *Luis Donaldo Colosio*.
