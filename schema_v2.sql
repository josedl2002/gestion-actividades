-- =========================================================
-- PASO 1: CREACIÓN DE TABLAS (sin foreign keys ni checks)
-- =========================================================

-- ---------------------------------------------------------
-- TABLA: usuarios
-- ---------------------------------------------------------
CREATE TABLE usuarios (
    id BIGSERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(20) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- TABLA: trabajadores
-- ---------------------------------------------------------
CREATE TABLE trabajadores (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    email VARCHAR(150),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- TABLA: actividades
-- ---------------------------------------------------------
CREATE TABLE actividades (
    id BIGSERIAL PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    descripcion TEXT,
    ubicacion VARCHAR(255),
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE,
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
    encargado_id BIGINT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- TABLA: actividad_trabajador
-- ---------------------------------------------------------
CREATE TABLE actividad_trabajador (
    id BIGSERIAL PRIMARY KEY,
    actividad_id BIGINT NOT NULL,
    trabajador_id BIGINT NOT NULL,
    asignado_por BIGINT NOT NULL,
    fecha_asignacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- TABLA: resultados
-- ---------------------------------------------------------
CREATE TABLE resultados (
    id BIGSERIAL PRIMARY KEY,
    actividad_id BIGINT NOT NULL,
    resultado TEXT NOT NULL,
    observacion TEXT,
    registrado_por BIGINT NOT NULL,
    fecha_resultado TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- TABLA: imagenes
-- ---------------------------------------------------------
CREATE TABLE imagenes (
    id BIGSERIAL PRIMARY KEY,
    actividad_id BIGINT NOT NULL,
    nombre_archivo VARCHAR(255) NOT NULL,
    ruta VARCHAR(500) NOT NULL,
    descripcion TEXT,
    subido_por BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- TABLA: historial_actividad
-- ---------------------------------------------------------
CREATE TABLE historial_actividad (
    id BIGSERIAL PRIMARY KEY,
    actividad_id BIGINT NOT NULL,
    usuario_id BIGINT NOT NULL,
    estado_anterior VARCHAR(20) NOT NULL,
    estado_nuevo VARCHAR(20) NOT NULL,
    motivo TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- =========================================================
-- PASO 2: CONSTRAINTS UNIQUE
-- =========================================================

ALTER TABLE usuarios
    ADD CONSTRAINT uq_usuarios_email UNIQUE (email);

ALTER TABLE trabajadores
    ADD CONSTRAINT uq_trabajadores_usuario_id UNIQUE (usuario_id);

ALTER TABLE trabajadores
    ADD CONSTRAINT uq_trabajadores_email UNIQUE (email);

ALTER TABLE actividad_trabajador
    ADD CONSTRAINT uq_actividad_trabajador UNIQUE (actividad_id, trabajador_id);


-- =========================================================
-- PASO 3: CONSTRAINTS CHECK
-- =========================================================

ALTER TABLE usuarios
    ADD CONSTRAINT chk_usuario_rol
    CHECK (rol IN ('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'));

ALTER TABLE actividades
    ADD CONSTRAINT chk_actividad_estado
    CHECK (estado IN ('PENDIENTE', 'EN_PROCESO', 'COMPLETADA', 'CANCELADA'));

ALTER TABLE actividades
    ADD CONSTRAINT chk_actividad_fechas
    CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio);


-- =========================================================
-- PASO 4: FOREIGN KEYS
-- =========================================================

ALTER TABLE trabajadores
    ADD CONSTRAINT fk_trabajador_usuario
    FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id)
    ON DELETE CASCADE;

ALTER TABLE actividades
    ADD CONSTRAINT fk_actividad_encargado
    FOREIGN KEY (encargado_id)
    REFERENCES usuarios(id)
    ON DELETE RESTRICT;

ALTER TABLE actividad_trabajador
    ADD CONSTRAINT fk_actividad_trabajador_actividad
    FOREIGN KEY (actividad_id)
    REFERENCES actividades(id)
    ON DELETE CASCADE;

ALTER TABLE actividad_trabajador
    ADD CONSTRAINT fk_actividad_trabajador_trabajador
    FOREIGN KEY (trabajador_id)
    REFERENCES trabajadores(id)
    ON DELETE CASCADE;

ALTER TABLE actividad_trabajador
    ADD CONSTRAINT fk_actividad_trabajador_asignado_por
    FOREIGN KEY (asignado_por)
    REFERENCES usuarios(id)
    ON DELETE RESTRICT;

ALTER TABLE resultados
    ADD CONSTRAINT fk_resultado_actividad
    FOREIGN KEY (actividad_id)
    REFERENCES actividades(id)
    ON DELETE CASCADE;

ALTER TABLE resultados
    ADD CONSTRAINT fk_resultado_usuario
    FOREIGN KEY (registrado_por)
    REFERENCES usuarios(id)
    ON DELETE RESTRICT;

ALTER TABLE imagenes
    ADD CONSTRAINT fk_imagen_actividad
    FOREIGN KEY (actividad_id)
    REFERENCES actividades(id)
    ON DELETE CASCADE;

ALTER TABLE imagenes
    ADD CONSTRAINT fk_imagen_usuario
    FOREIGN KEY (subido_por)
    REFERENCES usuarios(id)
    ON DELETE RESTRICT;

ALTER TABLE historial_actividad
    ADD CONSTRAINT fk_historial_actividad
    FOREIGN KEY (actividad_id)
    REFERENCES actividades(id)
    ON DELETE CASCADE;

ALTER TABLE historial_actividad
    ADD CONSTRAINT fk_historial_usuario
    FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id)
    ON DELETE RESTRICT;


-- =========================================================
-- PASO 5: ÍNDICES
-- =========================================================

CREATE INDEX idx_usuarios_rol
    ON usuarios(rol);

CREATE INDEX idx_actividades_encargado
    ON actividades(encargado_id);

CREATE INDEX idx_actividad_trabajador_actividad
    ON actividad_trabajador(actividad_id);

CREATE INDEX idx_actividad_trabajador_trabajador
    ON actividad_trabajador(trabajador_id);

CREATE INDEX idx_resultados_actividad
    ON resultados(actividad_id);

CREATE INDEX idx_imagenes_actividad
    ON imagenes(actividad_id);

CREATE INDEX idx_actividades_estado
    ON actividades(estado);

CREATE INDEX idx_actividades_fecha_inicio
    ON actividades(fecha_inicio);

CREATE INDEX idx_historial_actividad
    ON historial_actividad(actividad_id);
