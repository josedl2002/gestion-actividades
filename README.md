# Gestión de Actividades

Sistema de gestión de actividades estilo Kanban para equipos de trabajo. Permite crear, asignar y dar seguimiento a actividades con evidencia fotográfica y resultados.

## Stack Tecnológico

### Backend
| Tecnología | Versión | Propósito |
|---|---|---|
| NestJS | 12.x | Framework Node.js |
| Prisma | 5.22 | ORM |
| PostgreSQL | — | Base de datos |
| Socket.IO | 4.8 | WebSocket (tiempo real) |
| Passport + JWT | — | Autenticación |
| Helmet | 8.x | Headers de seguridad |
| Multer | 2.x | Subida de archivos |

### Frontend
| Tecnología | Versión | Propósito |
|---|---|---|
| Expo | ~52 | Framework React Native |
| React Navigation | 7.x | Navegación |
| TanStack React Query | 5.x | Estado del servidor |
| Axios | 1.7 | HTTP client |
| Socket.IO Client | — | WebSocket |

## Estructura del Proyecto

```
gestion-de-actividades/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # Esquema de BD
│   │   └── seed.ts                # Datos iniciales
│   ├── src/
│   │   ├── auth/                  # Login, JWT, guards
│   │   ├── usuarios/              # CRUD de usuarios
│   │   ├── actividades/           # CRUD de actividades
│   │   ├── asignaciones/          # Asignación de trabajadores
│   │   ├── resultados/            # Registro de resultados
│   │   ├── imagenes/              # Subida de evidencia
│   │   ├── historial/             # Historial de cambios
│   │   ├── events/                # WebSocket gateway
│   │   ├── common/                # Guards, filtros, decoradores
│   │   ├── prisma/                # Servicio Prisma
│   │   └── main.ts                # Bootstrap
│   ├── uploads/                   # Archivos subidos
│   ├── .env                       # Variables de entorno
│   └── package.json
├── mobile/
│   ├── src/
│   │   ├── api/                   # Capa HTTP (axios)
│   │   ├── screens/               # Pantallas (.web.tsx para web)
│   │   ├── components/            # Componentes compartidos
│   │   │   └── web/               # Componentes solo web
│   │   ├── context/               # AuthContext
│   │   ├── hooks/                 # Custom hooks
│   │   ├── lib/                   # Utilidades, estilos, constantes
│   │   ├── navigation/            # Navegación (.web.tsx para web)
│   │   └── types/                 # Definiciones TypeScript
│   └── package.json
└── README.md
```

## Requisitos Previos

- **Node.js** >= 18
- **PostgreSQL** >= 14
- **Expo CLI** (para desarrollo móvil)
- **npm** o **yarn**

## Instalación

### 1. Base de datos

```bash
# Crear la base de datos
createdb gestion_actividades
```

### 2. Backend

```bash
cd backend

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales de PostgreSQL

# Generar cliente Prisma
npx prisma generate

# Ejecutar migraciones
npx prisma migrate dev

# Poblar base de datos con datos iniciales
npm run db:seed

# Iniciar servidor
npm run start:dev
```

El backend estará disponible en `http://localhost:3000`.

### 3. Frontend

```bash
cd mobile

# Instalar dependencias
npm install

# Iniciar en web
npx expo start --web

# O iniciar en móvil (requiere Expo Go o emulador)
npx expo start
```

En web, la app estará en `http://localhost:8081`.

## Variables de Entorno

Archivo `backend/.env`:

| Variable | Descripción | Ejemplo |
|---|---|---|
| `DATABASE_URL` | URL de conexión a PostgreSQL | `postgresql://user:pass@localhost:5432/db` |
| `JWT_SECRET` | Secreto para firmar tokens JWT | *(cadena aleatoria de 32+ caracteres)* |
| `JWT_EXPIRATION` | Tiempo de expiración del token | `24h` |
| `PORT` | Puerto del servidor | `3000` |
| `CORS_ORIGINS` | Orígenes permitidos (separados por coma) | `http://localhost:3000,http://localhost:8081` |

## Base de Datos

### Modelos

```
usuarios ──< actividades          (encargado)
usuarios ──< imagenes            (subido_por)
usuarios ──< resultados          (registrado_por)
usuarios ──< historial_actividad (usuario_id)
usuarios ──< actividad_trabajador (asignado_por)
usuarios ──? trabajadores        (1:1, usuario_id)

actividades ──< actividad_trabajador
actividades ──< imagenes
actividades ──< resultados
actividades ──< historial_actividad

trabajadores ──< actividad_trabajador
```

### Tabla usuarios

| Campo | Tipo | Descripción |
|---|---|---|
| id | BigInt PK | Identificador único |
| nombre | VARCHAR(100) | Nombre |
| apellido | VARCHAR(100) | Apellido |
| email | VARCHAR UNIQUE | Correo electrónico |
| password_hash | VARCHAR(255) | Hash bcrypt de contraseña |
| rol | VARCHAR(20) | ADMINISTRADOR, ENCARGADO, TRABAJADOR |
| activo | Boolean | Soft delete |

### Tabla actividades

| Campo | Tipo | Descripción |
|---|---|---|
| id | BigInt PK | Identificador único |
| titulo | VARCHAR(200) | Título de la actividad |
| descripcion | TEXT | Descripción (opcional) |
| ubicacion | VARCHAR(255) | Ubicación (opcional) |
| fecha_inicio | Timestamp | Fecha de inicio |
| fecha_fin | Timestamp | Fecha fin (opcional) |
| estado | VARCHAR(20) | PENDIENTE, EN_PROCESO, COMPLETADA, CANCELADA |
| encargado_id | BigInt FK | Usuario encargado |
| activo | Boolean | Soft delete |

## Roles y Permisos

| Acción | ADMINISTRADOR | ENCARGADO | TRABAJADOR |
|---|---|---|---|
| Gestionar usuarios | CRUD completo | Solo lectura | No |
| Crear actividades | Sí | Sí (propias) | No |
| Editar actividades | Todas | Solo propias | No |
| Cambiar estado | Cualquier transición | Transiciones válidas | Solo avance |
| Eliminar actividades | Sí | Solo propias | No |
| Asignar trabajadores | Sí | Sí (propias) | No |
| Subir evidencia | Sí | Sí | Sí |
| Registrar resultados | Sí | Sí | Sí |
| Ver historial | Sí | Sí | Sí |

### Transiciones de estado

**ADMINISTRADOR / ENCARGADO:**
```
PENDIENTE ↔ EN_PROCESO ↔ COMPLETADA
PENDIENTE ↔ CANCELADA
EN_PROCESO ↔ CANCELADA
```

**TRABAJADOR:**
```
PENDIENTE → EN_PROCESO → COMPLETADA
```

Una actividad en estado **COMPLETADA** no puede cambiar de estado.

## API REST

Todas las rutas requieren `Authorization: Bearer <token>` excepto `POST /auth/login`.

### Autenticación

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/auth/login` | Iniciar sesión |

### Usuarios

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| GET | `/usuarios` | ADMIN, ENCARGADO | Listar usuarios (paginado) |
| GET | `/usuarios/:id` | ADMIN | Obtener usuario |
| POST | `/usuarios` | ADMIN | Crear usuario |
| PATCH | `/usuarios/:id` | ADMIN | Actualizar usuario |
| DELETE | `/usuarios/:id` | ADMIN | Desactivar usuario |

### Actividades

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| GET | `/actividades` | Todos | Listar actividades (filtrado por rol) |
| GET | `/actividades/estadisticas` | Todos | Conteo por estado |
| GET | `/actividades/:id` | Todos | Obtener actividad con detalle |
| POST | `/actividades` | ADMIN, ENCARGADO | Crear actividad |
| PATCH | `/actividades/:id` | ADMIN, ENCARGADO | Actualizar actividad |
| PATCH | `/actividades/:id/estado` | Todos | Cambiar estado |
| DELETE | `/actividades/:id` | ADMIN, ENCARGADO | Eliminar actividad |

### Trabajadores

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| POST | `/actividades/:id/trabajadores` | ADMIN, ENCARGADO | Asignar trabajador(es) |
| DELETE | `/actividades/:id/trabajadores/:trabajadorId` | ADMIN, ENCARGADO | Desasignar trabajador |

### Resultados

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| GET | `/actividades/:id/resultados` | Todos | Listar resultados |
| GET | `/actividades/:id/resultados/:resultadoId` | Todos | Obtener resultado |
| POST | `/actividades/:id/resultados` | Todos | Registrar resultado |
| PATCH | `/actividades/:id/resultados/:resultadoId` | Todos | Actualizar (autor/admin) |
| DELETE | `/actividades/:id/resultados/:resultadoId` | Todos | Eliminar (autor/admin) |

### Imágenes

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| GET | `/actividades/:id/imagenes` | Todos | Listar imágenes |
| POST | `/actividades/:id/imagenes` | Todos | Subir imagen (multipart) |
| PATCH | `/imagenes/:id` | Todos | Actualizar descripción |
| DELETE | `/imagenes/:id` | Todos | Eliminar imagen |

### Historial

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| GET | `/actividades/:id/historial` | Todos | Historial de cambios de estado |

**Total: 25 endpoints**

## WebSocket

El gateway de WebSocket está en `/socket.io/` y requiere JWT válido en el handshake.

| Evento | Datos | Emitido cuando |
|---|---|---|
| `activity:created` | Actividad completa | Se crea una actividad |
| `activity:updated` | Actividad completa | Se actualiza una actividad |
| `activity:stateChanged` | `{ activityId, estado, usuario, motivo }` | Cambia el estado |
| `activity:deleted` | `{ activityId }` | Se elimina una actividad |
| `result:changed` | `{ activityId, action }` | CRUD de resultados |
| `worker:changed` | `{ activityId, action, workerName }` | Asignación/desasignación |
| `image:changed` | `{ activityId, action }` | Subida/eliminación de imagen |

## Seguridad

| Medida | Implementación |
|---|---|
| **Headers HTTP** | Helmet (CSP, X-Frame-Options, HSTS, etc.) |
| **Rate limiting** | 10 intentos de login por 15 minutos |
| **CORS** | Orígenes configurables via env |
| **Autenticación** | JWT Bearer Token (24h expiración) |
| **Autenticación WebSocket** | JWT verificado en handshake |
| **Passwords** | Bcrypt con 10 rounds de salt |
| **Validación de entrada** | class-validator (whitelist + forbidNonWhitelisted) |
| **Soft delete** | Usuarios y actividades (no se borran físicamente) |
| **Ownership checks** | ENCARGADO solo ve/edita sus actividades |
| **Transiciones de estado** | Máquina de estados validada por rol |
| **Subida de archivos** | MIME validation, extensión forzada por tipo real, 10MB max |
| **Errores internos** | Mensajes genéricos al cliente, logs en servidor |

## Producción

```bash
# Backend
cd backend
npm run build
npm run start:prod

# Frontend (build web)
cd mobile
npx expo export --platform web
```

## Swagger

La documentación interactiva de la API está disponible en:

```
http://localhost:3000/api
```

## Licencia

Proyecto privado.
