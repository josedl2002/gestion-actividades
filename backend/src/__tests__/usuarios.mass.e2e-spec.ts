import request from 'supertest';
import { TestHelper } from './test-helper';

describe('Usuarios - Mass Operations (e2e)', () => {
  let helper: TestHelper;
  let adminToken: string;

  beforeAll(async () => {
    helper = await new TestHelper().init();
    adminToken = await helper.loginAs('admin@sistema.com', 'admin123');
  }, 30000);

  afterAll(async () => {
    await helper.cleanup();
    await helper.close();
  });

  describe('Bulk create users (20 total)', () => {
    let adminIds: number[];
    let encargadoIds: number[];
    let trabajadorIds: number[];

    it('should create 4 ADMINISTRADOR users', async () => {
      adminIds = await helper.createBulkUsers(4, 'ADMINISTRADOR', adminToken, 'bulk_admin');
      expect(adminIds.length).toBe(4);
    });

    it('should create 5 ENCARGADO users', async () => {
      encargadoIds = await helper.createBulkUsers(5, 'ENCARGADO', adminToken, 'bulk_enc');
      expect(encargadoIds.length).toBe(5);
    });

    it('should create 11 TRABAJADOR users', async () => {
      trabajadorIds = await helper.createBulkUsers(11, 'TRABAJADOR', adminToken, 'bulk_trab');
      expect(trabajadorIds.length).toBe(11);
    });

    it('should verify total users = 20 created', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios?limit=100')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(20);
    });
  });

  describe('Pagination', () => {
    it('should return paginated results (page 1)', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeLessThanOrEqual(10);
      expect(res.body.total).toBeDefined();
      expect(res.body.page).toBe(1);
    });

    it('should return different results on page 2', async () => {
      const res1 = await request(helper.getHttpServer())
        .get('/usuarios?page=1&limit=5')
        .set('Authorization', `Bearer ${adminToken}`);
      const res2 = await request(helper.getHttpServer())
        .get('/usuarios?page=2&limit=5')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res1.status).toBe(200);
      expect(res2.status).toBe(200);
      const ids1 = res1.body.data.map((u: any) => u.id);
      const ids2 = res2.body.data.map((u: any) => u.id);
      const intersection = ids1.filter((id: number) => ids2.includes(id));
      expect(intersection.length).toBe(0);
    });

    it('should return empty page beyond total', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios?page=999&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(0);
    });
  });

  describe('Search and filter', () => {
    it('should search users by name or email', async () => {
      const searchRes = await request(helper.getHttpServer())
        .get('/usuarios?search=admin')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should filter users by role', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios?rol=ENCARGADO&limit=100')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      res.body.data.forEach((u: any) => expect(u.rol).toBe('ENCARGADO'));
    });
  });

  describe('Update users in batch', () => {
    it('should update multiple users sequentially', async () => {
      const users = await request(helper.getHttpServer())
        .get('/usuarios?search=bulk_enc&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);
      const encargados = users.body.data;

      for (const enc of encargados.slice(0, 3)) {
        const res = await request(helper.getHttpServer())
          .patch(`/usuarios/${enc.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ nombre: `Updated_${enc.id}` });
        expect(res.status).toBe(200);
        expect(res.body.nombre).toBe(`Updated_${enc.id}`);
      }
    });
  });

  describe('Deactivate and reactivate users', () => {
    it('should deactivate 5 users', async () => {
      const users = await request(helper.getHttpServer())
        .get('/usuarios?search=bulk_trab&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);
      const trabajadores = users.body.data;

      for (const t of trabajadores.slice(0, 5)) {
        const res = await request(helper.getHttpServer())
          .patch(`/usuarios/${t.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ activo: false });
        expect(res.status).toBe(200);
      }
    });

    it('should still list inactive users', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios?limit=100')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      const inactivos = res.body.data.filter((u: any) => u.activo === false);
      expect(inactivos.length).toBeGreaterThanOrEqual(5);
    });

    it('should reactivate 2 users', async () => {
      const users = await request(helper.getHttpServer())
        .get('/usuarios?limit=100')
        .set('Authorization', `Bearer ${adminToken}`);
      const inactivos = users.body.data.filter((u: any) => u.activo === false);

      for (const u of inactivos.slice(0, 2)) {
        const res = await request(helper.getHttpServer())
          .patch(`/usuarios/${u.id}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ activo: true });
        expect(res.status).toBe(200);
      }
    });
  });

  describe('Error cases', () => {
    it('should reject duplicate email', async () => {
      const existing = await request(helper.getHttpServer())
        .get('/usuarios?limit=1')
        .set('Authorization', `Bearer ${adminToken}`);
      const email = existing.body.data[0].email;

      const res = await request(helper.getHttpServer())
        .post('/usuarios')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          nombre: 'Duplicate',
          apellido: 'User',
          email,
          password: 'TestPassword1',
          rol: 'TRABAJADOR',
        });
      expect(res.status).toBe(409);
    });

    it('should reject weak password', async () => {
      const res = await request(helper.getHttpServer())
        .post('/usuarios')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          nombre: 'Weak',
          apellido: 'Pass',
          email: helper.randomEmail('weak'),
          password: '123',
          rol: 'TRABAJADOR',
        });
      expect(res.status).toBe(400);
    });

    it('should reject invalid role', async () => {
      const res = await request(helper.getHttpServer())
        .post('/usuarios')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          nombre: 'Bad',
          apellido: 'Role',
          email: helper.randomEmail('badrole'),
          password: 'TestPassword1',
          rol: 'INVALID_ROLE',
        });
      expect(res.status).toBe(400);
    });
  });
});
