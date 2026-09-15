import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { PrismaService } from '../prisma/prisma.service';

export interface TestUser {
  id: number;
  email: string;
  password: string;
  token: string;
  rol: string;
}

export class TestHelper {
  app: INestApplication<App>;
  prisma: PrismaService;
  private createdUserIds: number[] = [];
  private createdActividadIds: number[] = [];
  private tokenCache: Map<string, string> = new Map();

  async init() {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    this.app = moduleFixture.createNestApplication();
    this.prisma = moduleFixture.get(PrismaService);
    this.app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await this.app.init();
    return this;
  }

  async close() {
    await this.app.close();
  }

  getHttpServer() {
    return this.app.getHttpServer();
  }

  // ==================== AUTH ====================

  async loginAs(email: string, password: string): Promise<string> {
    const key = `${email}:${password}`;
    if (this.tokenCache.has(key)) return this.tokenCache.get(key)!;
    const res = await request(this.app.getHttpServer())
      .post('/auth/login')
      .send({ email, password });
    const token = res.body.access_token;
    this.tokenCache.set(key, token);
    return token;
  }

  async loginAndGetUser(email: string, password: string): Promise<TestUser> {
    const res = await request(this.app.getHttpServer())
      .post('/auth/login')
      .send({ email, password });
    return {
      id: res.body.user.id,
      email,
      password,
      token: res.body.access_token,
      rol: res.body.user.rol,
    };
  }

  // ==================== USERS ====================

  async createUser(data: {
    nombre: string;
    apellido: string;
    email: string;
    password: string;
    rol: 'ADMINISTRADOR' | 'ENCARGADO' | 'TRABAJADOR';
  }, adminToken: string): Promise<number> {
    const res = await request(this.app.getHttpServer())
      .post('/usuarios')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(data);
    if (res.status === 201 || res.status === 200) {
      this.createdUserIds.push(res.body.id);
      return res.body.id;
    }
    throw new Error(`Failed to create user: ${res.status} ${JSON.stringify(res.body)}`);
  }

  async createBulkUsers(
    count: number,
    rol: 'ADMINISTRADOR' | 'ENCARGADO' | 'TRABAJADOR',
    adminToken: string,
    prefix: string = 'test'
  ): Promise<number[]> {
    const ids: number[] = [];
    for (let i = 0; i < count; i++) {
      const id = await this.createUser({
        nombre: `${prefix}_${rol}_${i}`,
        apellido: `Apellido${i}`,
        email: `${prefix}_${rol}_${i}_test_${Date.now()}@test.com`,
        password: 'TestPassword1',
        rol,
      }, adminToken);
      ids.push(id);
    }
    return ids;
  }

  // ==================== ACTIVIDADES ====================

  async createActividad(data: {
    titulo: string;
    descripcion?: string;
    ubicacion?: string;
    fecha_inicio: string;
    fecha_fin?: string;
  }, token: string): Promise<number> {
    const res = await request(this.app.getHttpServer())
      .post('/actividades')
      .set('Authorization', `Bearer ${token}`)
      .send(data);
    if (res.status === 201 || res.status === 200) {
      this.createdActividadIds.push(res.body.id);
      return res.body.id;
    }
    throw new Error(`Failed to create actividad: ${res.status} ${JSON.stringify(res.body)}`);
  }

  async createBulkActividades(
    count: number,
    token: string,
    options?: { estado?: string; ubicacion?: string }
  ): Promise<number[]> {
    const ids: number[] = [];
    for (let i = 0; i < count; i++) {
      const id = await this.createActividad({
        titulo: `Actividad masiva ${i} - ${Date.now()}`,
        descripcion: `Descripción de prueba ${i}`,
        ubicacion: options?.ubicacion || `Ubicación ${i % 5}`,
        fecha_inicio: new Date().toISOString().split('T')[0],
      }, token);
      ids.push(id);

      if (options?.estado && options.estado !== 'PENDIENTE') {
        await this.changeEstado(id, 'PENDIENTE', 'EN_PROCESO', token);
        if (options.estado === 'COMPLETADA' || options.estado === 'CANCELADA') {
          await this.changeEstado(id, 'EN_PROCESO', options.estado as any, token);
        }
      }
    }
    return ids;
  }

  async changeEstado(
    actividadId: number,
    fromEstado: string,
    toEstado: string,
    token: string,
    motivo?: string
  ) {
    const res = await request(this.app.getHttpServer())
      .patch(`/actividades/${actividadId}/estado`)
      .set('Authorization', `Bearer ${token}`)
      .send({ estado: toEstado, motivo: motivo || `Cambio de ${fromEstado} a ${toEstado}` });
    return res;
  }

  // ==================== ASIGNACIONES ====================

  async assignWorker(actividadId: number, trabajadorId: number, token: string) {
    const res = await request(this.app.getHttpServer())
      .post(`/actividades/${actividadId}/trabajadores`)
      .set('Authorization', `Bearer ${token}`)
      .send({ trabajador_id: trabajadorId });
    return res;
  }

  async assignBulkWorkers(actividadId: number, trabajadorIds: number[], token: string) {
    const res = await request(this.app.getHttpServer())
      .post(`/actividades/${actividadId}/trabajadores`)
      .set('Authorization', `Bearer ${token}`)
      .send({ trabajador_ids: trabajadorIds });
    return res;
  }

  async removeWorker(actividadId: number, trabajadorId: number, token: string) {
    const res = await request(this.app.getHttpServer())
      .delete(`/actividades/${actividadId}/trabajadores/${trabajadorId}`)
      .set('Authorization', `Bearer ${token}`);
    return res;
  }

  // ==================== RESULTADOS ====================

  async createResultado(actividadId: number, data: { resultado: string; observacion?: string }, token: string) {
    const res = await request(this.app.getHttpServer())
      .post(`/actividades/${actividadId}/resultados`)
      .set('Authorization', `Bearer ${token}`)
      .send(data);
    return res;
  }

  // ==================== HISTORIAL ====================

  async getHistorial(actividadId: number, token: string) {
    const res = await request(this.app.getHttpServer())
      .get(`/actividades/${actividadId}/historial`)
      .set('Authorization', `Bearer ${token}`);
    return res;
  }

  // ==================== CLEANUP ====================

  async cleanup() {
    // Clean up in reverse order of dependencies
    if (this.createdActividadIds.length > 0) {
      await this.prisma.actividad_trabajador.deleteMany({
        where: { actividad_id: { in: this.createdActividadIds.map(id => BigInt(id)) } },
      }).catch(() => {});
      await this.prisma.resultados.deleteMany({
        where: { actividad_id: { in: this.createdActividadIds.map(id => BigInt(id)) } },
      }).catch(() => {});
      await this.prisma.historial_actividad.deleteMany({
        where: { actividad_id: { in: this.createdActividadIds.map(id => BigInt(id)) } },
      }).catch(() => {});
      await this.prisma.imagenes.deleteMany({
        where: { actividad_id: { in: this.createdActividadIds.map(id => BigInt(id)) } },
      }).catch(() => {});
      await this.prisma.actividades.deleteMany({
        where: { id: { in: this.createdActividadIds.map(id => BigInt(id)) } },
      }).catch(() => {});
    }
    if (this.createdUserIds.length > 0) {
      const bigintIds = this.createdUserIds.map(id => BigInt(id));
      const trabajadores = await this.prisma.trabajadores.findMany({
        where: { usuario_id: { in: bigintIds } },
        select: { id: true },
      }).catch(() => []);
      if (trabajadores.length > 0) {
        await this.prisma.actividad_trabajador.deleteMany({
          where: { trabajador_id: { in: trabajadores.map(t => t.id) } },
        }).catch(() => {});
      }
      await this.prisma.trabajadores.deleteMany({
        where: { usuario_id: { in: bigintIds } },
      }).catch(() => {});
      await this.prisma.usuarios.deleteMany({
        where: { id: { in: bigintIds } },
      }).catch(() => {});
    }
    this.createdUserIds = [];
    this.createdActividadIds = [];
  }

  // ==================== HELPERS ====================

  randomEmail(prefix: string = 'test') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}@test.com`;
  }

  today() {
    return new Date().toISOString().split('T')[0];
  }
}
