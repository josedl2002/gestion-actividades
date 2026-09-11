-- CreateTable
CREATE TABLE "actividad_trabajador" (
    "id" BIGSERIAL NOT NULL,
    "actividad_id" BIGINT NOT NULL,
    "trabajador_id" BIGINT NOT NULL,
    "asignado_por" BIGINT NOT NULL,
    "fecha_asignacion" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "actividad_trabajador_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actividades" (
    "id" BIGSERIAL NOT NULL,
    "titulo" VARCHAR(200) NOT NULL,
    "descripcion" TEXT,
    "ubicacion" VARCHAR(255),
    "fecha_inicio" DATE NOT NULL,
    "fecha_fin" DATE,
    "estado" VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "encargado_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "actividades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "imagenes" (
    "id" BIGSERIAL NOT NULL,
    "actividad_id" BIGINT NOT NULL,
    "nombre_archivo" VARCHAR(255) NOT NULL,
    "ruta" VARCHAR(500) NOT NULL,
    "descripcion" TEXT,
    "subido_por" BIGINT NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "imagenes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resultados" (
    "id" BIGSERIAL NOT NULL,
    "actividad_id" BIGINT NOT NULL,
    "resultado" TEXT NOT NULL,
    "observacion" TEXT,
    "registrado_por" BIGINT NOT NULL,
    "fecha_resultado" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resultados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trabajadores" (
    "id" BIGSERIAL NOT NULL,
    "usuario_id" BIGINT NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "apellido" VARCHAR(100) NOT NULL,
    "email" VARCHAR(150),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "trabajadores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" BIGSERIAL NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "apellido" VARCHAR(100) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "rol" VARCHAR(20) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historial_actividad" (
    "id" BIGSERIAL NOT NULL,
    "actividad_id" BIGINT NOT NULL,
    "usuario_id" BIGINT NOT NULL,
    "estado_anterior" VARCHAR(20) NOT NULL,
    "estado_nuevo" VARCHAR(20) NOT NULL,
    "motivo" TEXT,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historial_actividad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comentarios" (
    "id" BIGSERIAL NOT NULL,
    "actividad_id" BIGINT NOT NULL,
    "usuario_id" BIGINT NOT NULL,
    "contenido" TEXT NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comentarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_actividad_trabajador_actividad" ON "actividad_trabajador"("actividad_id");

-- CreateIndex
CREATE INDEX "idx_actividad_trabajador_trabajador" ON "actividad_trabajador"("trabajador_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_actividad_trabajador" ON "actividad_trabajador"("actividad_id", "trabajador_id");

-- CreateIndex
CREATE INDEX "idx_actividades_encargado" ON "actividades"("encargado_id");

-- CreateIndex
CREATE INDEX "idx_actividades_estado" ON "actividades"("estado");

-- CreateIndex
CREATE INDEX "idx_actividades_fecha_inicio" ON "actividades"("fecha_inicio");

-- CreateIndex
CREATE INDEX "idx_imagenes_actividad" ON "imagenes"("actividad_id");

-- CreateIndex
CREATE INDEX "idx_resultados_actividad" ON "resultados"("actividad_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_trabajadores_usuario_id" ON "trabajadores"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_trabajadores_email" ON "trabajadores"("email");

-- CreateIndex
CREATE UNIQUE INDEX "uq_usuarios_email" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "idx_usuarios_rol" ON "usuarios"("rol");

-- CreateIndex
CREATE INDEX "idx_historial_actividad" ON "historial_actividad"("actividad_id");

-- CreateIndex
CREATE INDEX "idx_comentarios_actividad" ON "comentarios"("actividad_id");

-- AddForeignKey
ALTER TABLE "actividad_trabajador" ADD CONSTRAINT "fk_actividad_trabajador_actividad" FOREIGN KEY ("actividad_id") REFERENCES "actividades"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "actividad_trabajador" ADD CONSTRAINT "fk_actividad_trabajador_asignado_por" FOREIGN KEY ("asignado_por") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "actividad_trabajador" ADD CONSTRAINT "fk_actividad_trabajador_trabajador" FOREIGN KEY ("trabajador_id") REFERENCES "trabajadores"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "actividades" ADD CONSTRAINT "fk_actividad_encargado" FOREIGN KEY ("encargado_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "imagenes" ADD CONSTRAINT "fk_imagen_actividad" FOREIGN KEY ("actividad_id") REFERENCES "actividades"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "imagenes" ADD CONSTRAINT "fk_imagen_usuario" FOREIGN KEY ("subido_por") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "resultados" ADD CONSTRAINT "fk_resultado_actividad" FOREIGN KEY ("actividad_id") REFERENCES "actividades"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "resultados" ADD CONSTRAINT "fk_resultado_usuario" FOREIGN KEY ("registrado_por") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "trabajadores" ADD CONSTRAINT "fk_trabajador_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "historial_actividad" ADD CONSTRAINT "historial_actividad_actividad_id_fkey" FOREIGN KEY ("actividad_id") REFERENCES "actividades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historial_actividad" ADD CONSTRAINT "historial_actividad_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_actividad_id_fkey" FOREIGN KEY ("actividad_id") REFERENCES "actividades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comentarios" ADD CONSTRAINT "comentarios_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
