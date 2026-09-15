# Guía de Estudio: Stack Tecnológico Completo

## Guía para Aprender las Tecnologías del Proyecto "Gestión de Actividades"

Esta guía está diseñada para desarrolladores que quieren aprender a usar el stack tecnológico completo de este proyecto. Cada sección incluye:
- **Qué es** y para qué sirve
- **Conceptos fundamentales** explicados de forma sencilla
- **Código real del proyecto** como ejemplo
- **Ejercicios prácticos** para practicar

---

# Índice

1. [TypeScript](#1-typescript)
2. [React](#2-react)
3. [Node.js + NestJS](#3-nodejs--nestjs)
4. [Prisma + PostgreSQL](#4-prisma--postgresql)
5. [React Native + Expo](#5-react-native--expo)
6. [React Query](#6-react-query)
7. [Axios (HTTP Client)](#7-axios-http-client)
8. [Socket.IO (Tiempo Real)](#8-socketio-tiempo-real)
9. [Patrones Avanzados](#9-patrones-avanzados)
10. [Ejercicios Prácticos](#10-ejercicios-prácticos)

---

# 1. TypeScript

## 1.1 ¿Qué es TypeScript?

TypeScript es un lenguaje de programación que añade **tipos estáticos** a JavaScript. Esto significa que puedes definir qué tipo de dato espera cada variable, función o parámetro.

**¿Por qué usarlo?**
- Detecta errores **antes** de ejecutar el código
- Facilita el trabajo en equipo (el código se documenta solo)
- El editor te da autocompletado inteligente
- Refactorizar es más seguro

## 1.2 Tipos Básicos

```typescript
// Variables con tipos
let nombre: string = "Juan";        // Texto
let edad: number = 25;              // Número
let activo: boolean = true;         // Verdadero/Falso
let datos: null = null;             // Nulo

// Arrays
let numeros: number[] = [1, 2, 3];
let nombres: string[] = ["Ana", "Luis"];

// Objetos (interfaces)
interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: string;
}

let usuario: Usuario = {
  id: 1,
  nombre: "Juan",
  email: "juan@test.com",
  rol: "ADMINISTRADOR"
};
```

## 1.3 Interfaces

Las interfaces definen la **estructura** de un objeto. Son como un "plano" que describe qué propiedades debe tener un objeto.

```typescript
// Definición de interfaz
interface Actividad {
  id: number;
  titulo: string;
  descripcion?: string;      // El ? significa "opcional"
  estado: 'PENDIENTE' | 'EN_PROCESO' | 'COMPLETADA' | 'CANCELADA';
  fecha_inicio: string;
  fecha_fin?: string;
}

// Uso de la interfaz
function mostrarActividad(actividad: Actividad) {
  console.log(`${actividad.titulo} - ${actividad.estado}`);
}

// Esto funciona
mostrarActividad({
  id: 1,
  titulo: "Reparación",
  estado: "PENDIENTE",
  fecha_inicio: "2024-01-15"
});

// Esto DA ERROR porque falta 'titulo' (requerido)
mostrarActividad({
  id: 1,
  estado: "PENDIENTE",
  fecha_inicio: "2024-01-15"
});
```

## 1.4 Tipos de Unión (Union Types)

Permiten que una variable acepte **múltiples tipos**.

```typescript
// Unión de strings literales
type EstadoActividad = 'PENDIENTE' | 'EN_PROCESO' | 'COMPLETADA' | 'CANCELADA';

// Unión de tipos
type Resultado = string | number;

// Ejemplo real del proyecto: Eventos de Socket.IO
interface ResultChangedEvent {
  activityId: number;
  action: 'created' | 'updated' | 'deleted';  // Solo puede ser uno de estos tres
}
```

## 1.5 Generics (Tipos Genéricos)

Los generics permiten crear componentes reutilizables que funcionan con **cualquier tipo**.

```typescript
// Sin generics: tendríamos que crear una función para cada tipo
// Con generics: una sola función funciona para todo

interface PaginatedResponse<T> {
  data: T[];           // T puede ser cualquier tipo
  total: number;
  page: number;
  totalPages: number;
}

// Uso con diferentes tipos
type UsuariosResponse = PaginatedResponse<Usuario>;
type ActividadesResponse = PaginatedResponse<Actividad>;

// Función genérica
function obtenerPrimero<T>(items: T[]): T | undefined {
  return items[0];
}

let primero = obtenerPrimero([1, 2, 3]);        // number
let primerNombre = obtenerPrimero(["Ana", "Luis"]); // string
```

## 1.6 Utility Types

TypeScript tiene tipos auxiliares que transforman interfaces existentes.

```typescript
interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  rol: string;
}

// Pick: Selecciona solo algunas propiedades
type UsuarioBasico = Pick<Usuario, 'id' | 'nombre' | 'email'>;
// Resultado: { id: number; nombre: string; email: string }

// Omit: Excluye propiedades
type UsuarioSinPassword = Omit<Usuario, 'password'>;

// Partial: Todas las propiedades son opcionales
type UpdateUsuario = Partial<Usuario>;
// Resultado: { id?: number; nombre?: string; ... }

// Record: Crea un objeto con claves y valores tipados
type Configuracion = Record<string, string>;
```

## 1.7 `as const`

La palabra clave `as const` convierte un objeto en **inmutable** y tipado con valores literales.

```typescript
// Sin as const: los colores son tipo 'string'
const colores = {
  primario: '#312E81',
  error: '#EF4444'
};

// Con as const: los colores son exactamente '#312E81' y '#EF4444'
const COLORES = {
  primario: '#312E81',
  error: '#EF4444'
} as const;

// Esto da error con as const (no se puede modificar)
COLORES.primario = '#000000';  // Error!

// Ejemplo real del proyecto
export const ESTADO_CONFIG = {
  PENDIENTE: { label: 'Pendiente', color: '#F59E0B', icon: 'clock' as const },
  EN_PROCESO: { label: 'En Proceso', color: '#3B82F6', icon: 'activity' as const },
} as const;
```

---

# 2. React

## 2.1 ¿Qué es React?

React es una librería JavaScript para construir **interfaces de usuario** basadas en componentes. Cada parte de la pantalla es un componente que puede reutilizarse.

**Conceptos clave:**
- **Componentes:** Funciones que retornan JSX (HTML-like)
- **Props:** Datos que se pasan de padre a hijo
- **Estado (State):** Datos internos del componente que cambian
- **JSX:** Sintaxis que parece HTML pero es JavaScript

## 2.2 Componentes y Props

```tsx
// Componente simple
function Saludo() {
  return <h1>Hola, Mundo</h1>;
}

// Componente con props (datos de entrada)
interface SaludoProps {
  nombre: string;
  edad: number;
}

function Saludo({ nombre, edad }: SaludoProps) {
  return (
    <div>
      <h1>Hola, {nombre}</h1>
      <p>Tienes {edad} años</p>
    </div>
  );
}

// Uso del componente
<Saludo nombre="Juan" edad={25} />
```

## 2.3 Estado con useState

`useState` permite que un componente **recuerde** datos entre renderizados.

```tsx
import { useState } from 'react';

function Contador() {
  // useState retorna [valorActual, funcionParaCambiar]
  const [contador, setContador] = useState(0);  // 0 es el valor inicial

  return (
    <div>
      <p>Has hecho clic {contador} veces</p>
      <button onClick={() => setContador(contador + 1)}>
        Aumentar
      </button>
      <button onClick={() => setContador(contador - 1)}>
        Disminuir
      </button>
    </div>
  );
}
```

## 2.4 Efectos con useEffect

`useEffect` ejecuta código **después** del renderizado. Se usa para:
- Llamadas a APIs
- Suscripciones a eventos
- Actualizar el título del documento

```tsx
import { useState, useEffect } from 'react';

function ListaUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);

  // Se ejecuta una vez al montar el componente
  useEffect(() => {
    async function cargarUsuarios() {
      const response = await fetch('/api/usuarios');
      const data = await response.json();
      setUsuarios(data);
      setCargando(false);
    }
    cargarUsuarios();
  }, []);  // El array vacío [] significa "ejecutar solo una vez"

  // Se ejecuta cada vez que 'usuarioId' cambia
  useEffect(() => {
    fetch(`/api/usuarios/${usuarioId}`)
      .then(res => res.json())
      .then(data => setUsuario(data));
  }, [usuarioId]);  // Dependencia: se re-ejecuta cuando cambia

  if (cargando) return <p>Cargando...</p>;
  return <ul>{usuarios.map(u => <li key={u.id}>{u.nombre}</li>)}</ul>;
}
```

## 2.5 useCallback y useMemo

`useCallback` y `useMemo` son hooks de **optimización** que evitan recálculos innecesarios.

```tsx
import { useCallback, useMemo } from 'react';

function ListaActividades({ actividades, onSeleccionar }) {
  // useCallback: memoriza la función (evita crear una nueva en cada render)
  const handleClick = useCallback((id: number) => {
    onSeleccionar(id);
  }, [onSeleccionar]);  // Solo se recrea si onSeleccionar cambia

  // useMemo: memoriza un valor calculado
  const actividadesFiltradas = useMemo(() => {
    return actividades.filter(a => a.estado === 'PENDIENTE');
  }, [actividades]);  // Solo se recalcula si actividades cambia

  return (
    <ul>
      {actividadesFiltradas.map(a => (
        <li key={a.id} onClick={() => handleClick(a.id)}>
          {a.titulo}
        </li>
      ))}
    </ul>
  );
}
```

## 2.6 Context (useContext)

Context permite compartir datos **entre componentes** sin pasar props manualmente en cada nivel.

```tsx
import { createContext, useContext, useState } from 'react';

// 1. Crear el contexto
interface AuthContextType {
  user: Usuario | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

// 2. Crear el Provider (proveedor de datos)
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    setUser(response.data.user);
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// 3. Crear un hook para usar el contexto
function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
}

// 4. Usar en cualquier componente
function BotonLogout() {
  const { logout } = useAuth();
  return <button onClick={logout}>Cerrar Sesión</button>;
}
```

---

# 3. Node.js + NestJS

## 3.1 ¿Qué es NestJS?

NestJS es un framework para crear **aplicaciones del lado del servidor** (backends) en Node.js. Usa TypeScript y tiene una arquitectura similar a Angular.

**Conceptos clave:**
- **Módulos:** Organizan el código en unidades
- **Controllers:** Definen las rutas (endpoints) HTTP
- **Services:** Contienen la lógica de negocio
- **Guards:** Protegen rutas (autenticación)
- **DTOs:** Validan los datos de entrada

## 3.2 Estructura de un Módulo

```typescript
// backend/src/actividades/actividades.module.ts
import { Module } from '@nestjs/common';
import { ActividadesController } from './actividades.controller';
import { ActividadesService } from './actividades.service';

@Module({
  imports: [],                    // Otros módulos que necesita
  controllers: [ActividadesController],  // Rutas HTTP
  providers: [ActividadesService],       // Lógica de negocio
  exports: [ActividadesService],         // Disponible para otros módulos
})
export class ActividadesModule {}
```

## 3.3 Controllers (Rutas HTTP)

Los controllers definen **qué rutas** existen y qué hacen.

```typescript
// backend/src/actividades/actividades.controller.ts
import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ActividadesService } from './actividades.service';

@Controller('actividades')  // Todas las rutas empiezan con /actividades
export class ActividadesController {
  constructor(private readonly service: ActividadesService) {}

  // GET /actividades
  @Get()
  findAll(@Query('page') page?: number) {
    return this.service.findAll(page);
  }

  // GET /actividades/123
  @Get(':id')
  findOne(@Param('id') id: number) {
    return this.service.findOne(id);
  }

  // POST /actividades
  @Post()
  create(@Body() dto: CreateActividadDto) {
    return this.service.create(dto);
  }
}
```

## 3.4 Services (Lógica de Negocio)

Los services contienen toda la **lógica** de la aplicación.

```typescript
// backend/src/actividades/actividades.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ActividadesService {
  constructor(private prisma: PrismaService) {}

  async findAll(page: number = 1) {
    const limit = 50;
    const skip = (page - 1) * limit;

    // Prisma: consulta a la base de datos
    const [actividades, total] = await Promise.all([
      this.prisma.actividades.findMany({
        where: { activo: true },
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.actividades.count({ where: { activo: true } }),
    ]);

    return {
      data: actividades,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(id) },
    });
    if (!actividad) throw new NotFoundException('Actividad no encontrada');
    return actividad;
  }

  async create(dto: CreateActividadDto) {
    return this.prisma.actividades.create({
      data: {
        titulo: dto.titulo,
        descripcion: dto.descripcion,
        fecha_inicio: new Date(dto.fecha_inicio),
      },
    });
  }
}
```

## 3.5 Guards (Protección de Rutas)

Los guards verifican si el usuario tiene **permiso** para acceder a una ruta.

```typescript
// backend/src/auth/jwt-auth.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  // Verifica que el token JWT sea válido
}

// backend/src/common/guards/roles.guard.ts
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Lee los roles requeridos del decorador @Roles
    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) return true;  // Si no hay @Roles, permitir

    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.includes(user.rol);
  }
}

// Uso en el controller
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('usuarios')
export class UsuariosController {
  @Post()
  @Roles('ADMINISTRADOR')  // Solo admins pueden crear usuarios
  create(@Body() dto: CreateUsuarioDto) { ... }
}
```

## 3.6 DTOs (Validación de Datos)

Los DTOs (Data Transfer Objects) definen y **validan** la estructura de los datos de entrada.

```typescript
// backend/src/actividades/dto/actividad.dto.ts
import { IsString, IsOptional, IsDateString, MaxLength, IsIn } from 'class-validator';

export class CreateActividadDto {
  @IsString()
  @MaxLength(200)
  titulo: string;  // Requerido, máx 200 caracteres

  @IsOptional()
  @IsString()
  descripcion?: string;  // Opcional

  @IsDateString()
  fecha_inicio: string;  // Debe ser fecha válida
}

export class UpdateEstadoDto {
  @IsIn(['PENDIENTE', 'EN_PROCESO', 'COMPLETADA', 'CANCELADA'])
  estado: string;  // Solo puede ser uno de estos valores

  @IsOptional()
  @IsString()
  motivo?: string;
}
```

---

# 4. Prisma + PostgreSQL

## 4.1 ¿Qué es Prisma?

Prisma es un **ORM** (Object-Relational Mapping) que permite interactuar con la base de datos usando TypeScript en lugar de SQL directo.

**Ventajas:**
- Consultas tipadas (el editor te dice si hay errores)
- Migraciones automáticas
- Relaciones fáciles de manejar
- No necesitas escribir SQL

## 4.2 Schema (Modelo de Datos)

El schema define la **estructura** de la base de datos.

```prisma
// backend/prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model usuarios {
  id            BigInt    @id @default(autoincrement())
  nombre        String    @db.VarChar(100)
  email         String    @unique @db.VarChar(150)
  password_hash String    @db.VarChar(255)
  rol           String    @db.VarChar(20)
  activo        Boolean   @default(true)
  created_at    DateTime  @default(now())

  // Relaciones
  actividades        ActividadTrabajador[]
  actividades_encargado Actividad[]          @relation("Encargado")
}

model actividades {
  id           BigInt    @id @default(autoincrement())
  titulo       String    @db.VarChar(200)
  descripcion  String?
  estado       String    @default("PENDIENTE") @db.VarChar(20)
  encargado_id BigInt
  activo       Boolean   @default(true)

  // Relaciones
  encargado         Usuario              @relation("Encargado", fields: [encargado_id], references: [id])
  actividad_trabajador ActividadTrabajador[]
}
```

## 4.3 Consultas con Prisma

```typescript
// Buscar uno
const usuario = await prisma.usuarios.findUnique({
  where: { email: 'juan@test.com' },
});

// Buscar muchos con filtros
const actividades = await prisma.actividades.findMany({
  where: {
    activo: true,
    estado: 'PENDIENTE',
    encargado_id: BigInt(1),
  },
  include: {
    encargado: true,  // Incluir relación
  },
  orderBy: { created_at: 'desc' },
  skip: 0,
  take: 10,
});

// Crear
const nuevaActividad = await prisma.actividades.create({
  data: {
    titulo: 'Nueva tarea',
    encargado_id: BigInt(1),
  },
});

// Actualizar
await prisma.actividades.update({
  where: { id: BigInt(1) },
  data: { estado: 'EN_PROCESO' },
});

// Eliminar (soft delete)
await prisma.actividades.update({
  where: { id: BigInt(1) },
  data: { activo: false },
});
```

## 4.4 Transacciones

Las transacciones agrupan múltiples operaciones que deben completarse **todas** o **ninguna**.

```typescript
// Asignar múltiples trabajadores (transacción)
const resultado = await prisma.$transaction(async (tx) => {
  const asignaciones = [];

  for (const trabajadorId of trabajadorIds) {
    const asignacion = await tx.actividad_trabajador.create({
      data: {
        actividad_id: BigInt(actividadId),
        trabajador_id: BigInt(trabajadorId),
      },
    });
    asignaciones.push(asignacion);
  }

  return asignaciones;
  // Si algo falla, todas las operaciones se deshacen
});
```

---

# 5. React Native + Expo

## 5.1 ¿Qué es React Native?

React Native permite crear **aplicaciones móviles** (iOS y Android) usando React. En lugar de renderizar HTML, renderiza componentes nativos reales.

**Componentes básicos:**
| React Native | Equivalente HTML |
|-------------|------------------|
| `<View>` | `<div>` |
| `<Text>` | `<p>`, `<h1>`, `<span>` |
| `<ScrollView>` | `<div style="overflow: scroll">` |
| `<TextInput>` | `<input>` |
| `<TouchableOpacity>` | `<button>` |
| `<Image>` | `<img>` |

## 5.2 StyleSheet

En React Native no se usa CSS. Se usa `StyleSheet.create()` que es similar pero limitado.

```tsx
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../lib/constants';

function MiComponente() {
  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Hola</Text>
      <Text style={styles.subtitulo}>Mundo</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,                    // Ocupa todo el espacio disponible
    justifyContent: 'center',  // Centra verticalmente
    alignItems: 'center',      // Centra horizontalmente
    backgroundColor: COLORS.background,
    padding: 16,
  },
  titulo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  subtitulo: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
});
```

## 5.3 Platform.OS

Permite ejecutar código diferente según la plataforma.

```tsx
import { Platform } from 'react-native';

function MiComponente() {
  return (
    <View>
      {Platform.OS === 'ios' && <Text>Solo iOS</Text>}
      {Platform.OS === 'android' && <Text>Solo Android</Text>}
      {Platform.OS === 'web' && <div>Solo Web</div>}
    </View>
  );
}
```

## 5.4 Archivos Platform-Specific

React Native permite tener versiones diferentes del mismo componente para cada plataforma.

```
src/screens/
├── BoardScreen.tsx        ← Se usa en iOS/Android
├── BoardScreen.web.tsx    ← Se usa en navegador
```

El bundler automáticamente selecciona el archivo correcto según la plataforma.

## 5.5 Navegación con React Navigation

```tsx
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="Detalle" component={DetalleScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator>
      <Tab.Screen name="Board" component={BoardScreen} />
      <Tab.Screen name="Usuarios" component={UsersScreen} />
    </Tab.Navigator>
  );
}
```

---

# 6. React Query

## 6.1 ¿Qué es React Query?

React Query es una librería para gestionar el **estado del servidor** (datos que vienen de una API). Resuelve problemas como:
- Caché de datos
- Loading y error states
- Re-fetch automático
- Actualizaciones optimistas

## 6.2 useQuery (Consultas)

`useQuery` se usa para **obtener** datos del servidor.

```tsx
import { useQuery } from '@tanstack/react-query';
import { actividadesApi } from '../api/actividades';

function ListaActividades() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['actividades'],         // Identificador único de la query
    queryFn: () => actividadesApi.list().then(r => r.data),
    staleTime: 30000,                  // 30 segundos antes de considerar obsoleto
  });

  if (isLoading) return <p>Cargando...</p>;
  if (error) return <p>Error al cargar</p>;

  return (
    <ul>
      {data.data.map(actividad => (
        <li key={actividad.id}>{actividad.titulo}</li>
      ))}
    </ul>
  );
}
```

## 6.3 useMutation (Modificaciones)

`useMutation` se usa para **crear, actualizar o eliminar** datos.

```tsx
import { useMutation, useQueryClient } from '@tanstack/react-query';

function CrearActividad() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (nuevaActividad) => actividadesApi.create(nuevaActividad),
    onSuccess: () => {
      // Invalidar la query de lista para que se refresque
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
    },
  });

  return (
    <button
      onClick={() => mutation.mutate({ titulo: 'Nueva tarea' })}
      disabled={mutation.isPending}
    >
      {mutation.isPending ? 'Creando...' : 'Crear Actividad'}
    </button>
  );
}
```

## 6.4 Optimistic Updates (Actualizaciones Optimistas)

Las optimistic updates **actualizan la UI antes** de que el servidor responda, mejorando la percepción de velocidad.

```tsx
const estadoMutation = useMutation({
  mutationFn: ({ id, estado }) => actividadesApi.updateEstado(id, estado),

  // 1. Actualizar caché ANTES de la petición
  onMutate: async ({ id, estado }) => {
    await queryClient.cancelQueries({ queryKey: ['actividades'] });

    // Guardar snapshot para rollback
    const previous = queryClient.getQueryData(['actividades']);

    // Actualizar caché optimísticamente
    queryClient.setQueryData(['actividades'], (old: any) => ({
      ...old,
      data: old.data.map(a => a.id === id ? { ...a, estado } : a),
    }));

    return { previous };  // Pasar al onError para rollback
  },

  // 2. Si hay error, deshacer el cambio
  onError: (_err, _vars, context) => {
    queryClient.setQueryData(['actividades'], context.previous);
  },

  // 3. Siempre refrescar para sincronizar con el servidor
  onSettled: () => {
    queryClient.invalidateQueries({ queryKey: ['actividades'] });
  },
});
```

---

# 7. Axios (HTTP Client)

## 7.1 ¿Qué es Axios?

Axios es un cliente HTTP para JavaScript. Permite hacer peticiones GET, POST, PUT, PATCH, DELETE a APIs.

## 7.2 Instancia Configurada

```typescript
// mobile/src/api/client.ts
import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://localhost:3000',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,  // 15 segundos de timeout
});
```

## 7.3 Interceptors

Los interceptors son "middleware" que se ejecutan **antes** de cada petición o **después** de cada respuesta.

```typescript
// REQUEST INTERCEPTOR: Agregar token a cada petición
api.interceptors.request.use(async (config) => {
  const token = await storage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// RESPONSE INTERCEPTOR: Manejar errores 401
api.interceptors.response.use(
  (response) => response,  // Respuestas exitosas pasan directo
  async (error) => {
    if (error.response?.status === 401) {
      // Token expirado o inválido
      await storage.deleteItem('token');
      emitLogout();  // Cerrar sesión automáticamente
    }
    return Promise.reject(error);
  },
);
```

## 7.4 Uso en la Aplicación

```typescript
// mobile/src/api/actividades.ts
export const actividadesApi = {
  list: (filters?) => api.get('/actividades', { params: filters }),
  getOne: (id) => api.get(`/actividades/${id}`),
  create: (data) => api.post('/actividades', data),
  update: (id, data) => api.patch(`/actividades/${id}`, data),
  delete: (id) => api.delete(`/actividades/${id}`),
};
```

---

# 8. Socket.IO (Tiempo Real)

## 8.1 ¿Qué es Socket.IO?

Socket.IO permite **comunicación en tiempo real** entre el servidor y el cliente. A diferencia de HTTP (petición-respuesta), Socket.IO mantiene una conexión abierta.

**Casos de uso:**
- Chat en tiempo real
- Notificaciones push
- Actualizaciones de estado en vivo
- Juegos multijugador

## 8.2 Servidor (NestJS Gateway)

```typescript
// backend/src/events/activities.gateway.ts
@WebSocketGateway({ cors: { origin: '*' } })
export class ActivitiesGateway {
  @WebSocketServer()
  server: Server;

  // Emitir evento cuando se crea una actividad
  activityCreated(activity: any) {
    this.server.emit('activity:created', activity);
  }

  // Emitir evento cuando cambia el estado
  activityStateChanged(data: { activityId: number; estado: string }) {
    this.server.emit('activity:stateChanged', data);
  }
}
```

## 8.3 Cliente (React Native)

```typescript
// mobile/src/lib/socket.ts
import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export async function connectSocket() {
  const token = await storage.getItem('token');
  socket = io('http://localhost:3000', {
    auth: { token },  // Enviar token para autenticación
  });
}

export async function onActivityCreated(callback) {
  (await getSocket()).on('activity:created', callback);
}
```

## 8.4 Manejo de Eventos en React

```typescript
// mobile/src/hooks/useSocket.ts
useEffect(() => {
  if (!token) return;
  connectSocket();

  const handleActivityCreated = (data) => {
    // Actualizar caché de React Query
    queryClient.setQueryData(['actividades'], (old) => ({
      ...old,
      data: [data, ...old.data],
    }));
    // Mostrar notificación
    toast.info(`Nueva actividad: ${data.titulo}`);
  };

  onActivityCreated(handleActivityCreated);

  return () => {
    removeAllListeners();
    disconnectSocket();
  };
}, [token]);
```

---

# 9. Patrones Avanzados

## 9.1 Custom Hooks

Los custom hooks permiten **reutilizar lógica** entre componentes.

```tsx
// Hook personalizado para debounce
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// Uso
function Buscador() {
  const [busqueda, setBusqueda] = useState('');
  const busquedaDebounced = useDebounce(busqueda, 300);

  // La API se llama 300ms después de que el usuario deja de escribir
  useEffect(() => {
    if (busquedaDebounced) {
      buscarActividades(busquedaDebounced);
    }
  }, [busquedaDebounced]);
}
```

## 9.2 Event Emitter (Desacoplamiento)

Un event emitter permite que diferentes partes de la app se comuniquen sin dependencias directas.

```typescript
// mobile/src/lib/events.ts
type Callback = () => void;
let callbacks: Callback[] = [];

export function onLogout(callback: Callback): () => void {
  callbacks.push(callback);
  return () => {
    callbacks = callbacks.filter(cb => cb !== callback);
  };
}

export function emitLogout() {
  callbacks.forEach(cb => cb());
}

// Axios interceptor (no React) puede llamar emitLogout()
// AuthContext (React) escucha con onLogout()
```

## 9.3 Storage Adaptativo

```typescript
// mobile/src/lib/storage.ts
const webStorage = {
  getItem: async (key) => localStorage.getItem(key),
  setItem: async (key, value) => localStorage.setItem(key, value),
};

const nativeStorage = {
  getItem: async (key) => SecureStore.getItemAsync(key),
  setItem: async (key, value) => SecureStore.setItemAsync(key, value),
};

export const storage = Platform.OS === 'web' ? webStorage : nativeStorage;
```

## 9.4 Error Boundary

Un Error Boundary captura errores de renderizado y muestra un fallback en lugar de crashear la app.

```tsx
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View>
          <Text>Algo salió mal</Text>
          <Button title="Reintentar" onPress={() => this.setState({ hasError: false })} />
        </View>
      );
    }
    return this.props.children;
  }
}
```

---

# 10. Ejercicios Prácticos

## Ejercicio 1: Crear un Componente Simple (React)

**Objetivo:** Crear un componente que muestre una tarjeta de actividad.

**Pasos:**
1. Crear archivo `TarjetaActividad.tsx`
2. Definir interface `Props` con `titulo`, `estado`, `fecha`
3. Usar `View` y `Text` con `StyleSheet`
4. Exportar el componente

## Ejercicio 2: Hook Personalizado (React)

**Objetivo:** Crear un hook `useLocalStorage` que guarde datos en localStorage.

**Pasos:**
1. Crear función `useLocalStorage(key, initialValue)`
2. Usar `useState` con initializer function
3. Usar `useEffect` para sincronizar con localStorage
4. Retornar `[value, setValue]`

## Ejercicio 3: Endpoint CRUD (NestJS)

**Objetivo:** Crear un endpoint para gestionar "notas".

**Pasos:**
1. Crear DTO `CreateNotaDto` con `titulo` y `contenido`
2. Crear servicio con `findAll()`, `create()`, `delete()`
3. Crear controller con rutas GET, POST, DELETE
4. Probar con curl o Postman

## Ejercicio 4: Optimistic Update (React Query)

**Objetivo:** Implementar optimistic update para marcar una tarea como completada.

**Pasos:**
1. Crear `useMutation` con `mutationFn`
2. Implementar `onMutate` para actualizar caché
3. Implementar `onError` para rollback
4. Implementar `onSettled` para refrescar

## Ejercicio 5: Evento Socket.IO

**Objetivo:** Crear un sistema de notificaciones en tiempo real.

**Pasos:**
1. En el servidor: emitir evento `notification:new`
2. En el cliente: escuchar con `socket.on('notification:new')`
3. Actualizar estado de React con la notificación
4. Mostrar toast con el mensaje

---

# Referencia Rápida

## Comandos Útiles

```bash
# Backend
npm run start:dev      # Iniciar en desarrollo
npm run build          # Compilar
npx prisma studio      # GUI de base de datos
npx prisma migrate dev # Crear migración

# Frontend
npx expo start         # Iniciar Expo
npx expo start --web   # Abrir en navegador
npx tsc --noEmit       # Verificar tipos
```

## Convenciones de Código

| Qué | Cómo |
|-----|------|
| Nombre de archivos | `kebab-case` (actividades.service.ts) |
| Nombre de componentes | `PascalCase` (BoardScreen.tsx) |
| Variables | `camelCase` (actividadesActivas) |
| Constantes | `UPPER_SNAKE_CASE` (COLORS, API_URL) |
| Interfaces | `PascalCase` sin prefijo (Actividad, Usuario) |

## Orden de Renderizado de Componentes

```
1. Componente se monta
2. useState inicializa estado
3. useEffect se ejecuta (si tiene [] o dependencias)
4. JSX se renderiza
5. Cuando el estado cambia → se vuelve a renderizar
6. Cuando el componente se desmonta → useEffect retorna cleanup
```

---

*Documento generado para el proyecto "Gestión de Actividades"*
*Para cualquier duda, consultar la documentación oficial de cada tecnología.*
