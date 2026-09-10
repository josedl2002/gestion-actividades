export interface User {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  rol: 'ADMINISTRADOR' | 'ENCARGADO' | 'TRABAJADOR';
  activo: boolean;
  created_at: string;
  updated_at: string;
  trabajador_id?: number | null;
}

export interface Trabajador {
  id: number;
  nombre: string;
  apellido: string;
  email: string | null;
  activo: boolean;
}

export interface Actividad {
  id: number;
  titulo: string;
  descripcion: string | null;
  ubicacion: string | null;
  fecha_inicio: string;
  fecha_fin: string | null;
  estado: 'PENDIENTE' | 'EN_PROCESO' | 'COMPLETADA' | 'CANCELADA';
  encargado_id: number;
  created_at: string;
  updated_at: string;
  encargado: Pick<User, 'id' | 'nombre' | 'apellido' | 'email'>;
  trabajadores: (Trabajador & { asignado_por: number; asignado_por_nombre: string; fecha_asignacion: string })[];
}

export interface ActividadDetail extends Actividad {
  resultados: Resultado[];
  imagenes: Imagen[];
}

export interface Resultado {
  id: number;
  actividad_id: number;
  resultado: string;
  observacion: string | null;
  registrado_por: number;
  registrado_por_nombre: string;
  fecha_resultado: string;
  created_at: string;
  updated_at: string;
}

export interface Imagen {
  id: number;
  actividad_id: number;
  nombre_archivo: string;
  ruta: string;
  descripcion: string | null;
  subido_por: number;
  subido_por_nombre: string;
  created_at: string;
}

export interface HistorialEntry {
  id: number;
  actividad_id: number;
  usuario_id: number;
  usuario_nombre: string;
  estado_anterior: string;
  estado_nuevo: string;
  motivo: string | null;
  created_at: string;
}

export interface Comentario {
  id: number;
  actividad_id: number;
  usuario_id: number;
  usuario_nombre: string;
  contenido: string;
  created_at: string;
}

export interface LoginResponse {
  access_token: string;
  user: User;
}

export type EstadoActividad = Actividad['estado'];
