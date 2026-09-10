-- Historial de cambios de estado
CREATE TABLE IF NOT EXISTS historial_actividad (
  id SERIAL PRIMARY KEY,
  actividad_id BIGINT NOT NULL REFERENCES actividades(id),
  usuario_id BIGINT NOT NULL REFERENCES usuarios(id),
  estado_anterior VARCHAR(20) NOT NULL,
  estado_nuevo VARCHAR(20) NOT NULL,
  motivo TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Comentarios en actividades
CREATE TABLE IF NOT EXISTS comentarios (
  id SERIAL PRIMARY KEY,
  actividad_id BIGINT NOT NULL REFERENCES actividades(id),
  usuario_id BIGINT NOT NULL REFERENCES usuarios(id),
  contenido TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_historial_actividad_id ON historial_actividad(actividad_id);
CREATE INDEX idx_comentarios_actividad_id ON comentarios(actividad_id);
