import request from 'supertest';
import { TestHelper } from './test-helper';

describe('Auth - Mass Operations (e2e)', () => {
  let helper: TestHelper;

  beforeAll(async () => {
    helper = await new TestHelper().init();
  }, 30000);

  afterAll(async () => {
    await helper.close();
  });

  describe('Login with each role', () => {
    it('should login as ADMINISTRADOR', async () => {
      const res = await request(helper.getHttpServer())
        .post('/auth/login')
        .send({ email: 'admin@sistema.com', password: 'admin123' });
      expect(res.status).toBe(200);
      expect(res.body.access_token).toBeDefined();
      expect(res.body.user.rol).toBe('ADMINISTRADOR');
    });

    it('should login as ENCARGADO', async () => {
      const res = await request(helper.getHttpServer())
        .post('/auth/login')
        .send({ email: 'encargado@sistema.com', password: 'encargado123' });
      expect(res.status).toBe(200);
      expect(res.body.access_token).toBeDefined();
      expect(res.body.user.rol).toBe('ENCARGADO');
    });

    it('should login as TRABAJADOR', async () => {
      const res = await request(helper.getHttpServer())
        .post('/auth/login')
        .send({ email: 'trabajador@sistema.com', password: 'trabajador123' });
      expect(res.status).toBe(200);
      expect(res.body.access_token).toBeDefined();
      expect(res.body.user.rol).toBe('TRABAJADOR');
    });
  });

  describe('Login error cases', () => {
    it('should reject non-existent email', async () => {
      const res = await request(helper.getHttpServer())
        .post('/auth/login')
        .send({ email: 'nonexistent@test.com', password: 'AnyPassword1' });
      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Credenciales inválidas');
    });

    it('should reject wrong password', async () => {
      const res = await request(helper.getHttpServer())
        .post('/auth/login')
        .send({ email: 'admin@sistema.com', password: 'WrongPassword123' });
      expect(res.status).toBe(401);
      expect(res.body.message).toBe('Credenciales inválidas');
    });

    it('should reject empty body', async () => {
      const res = await request(helper.getHttpServer())
        .post('/auth/login')
        .send({});
      expect(res.status).toBe(400);
    });

    it('should reject invalid email format', async () => {
      const res = await request(helper.getHttpServer())
        .post('/auth/login')
        .send({ email: 'not-an-email', password: 'Password1' });
      expect(res.status).toBe(400);
    });
  });

  describe('Token validation', () => {
    let adminToken: string;

    beforeAll(async () => {
      adminToken = await helper.loginAs('admin@sistema.com', 'admin123');
    });

    it('should reject request without token', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios');
      expect(res.status).toBe(401);
    });

    it('should reject request with invalid token', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios')
        .set('Authorization', 'Bearer invalidtoken123');
      expect(res.status).toBe(401);
    });

    it('should accept valid token', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
    });
  });

  describe('Role-based access control', () => {
    let adminToken: string;
    let encargadoToken: string;
    let trabajadorToken: string;

    beforeAll(async () => {
      adminToken = await helper.loginAs('admin@sistema.com', 'admin123');
      encargadoToken = await helper.loginAs('encargado@sistema.com', 'encargado123');
      trabajadorToken = await helper.loginAs('trabajador@sistema.com', 'trabajador123');
    });

    it('ADMIN should access GET /usuarios', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
    });

    it('ENCARGADO should access GET /usuarios', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios')
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.status).toBe(200);
    });

    it('TRABAJADOR should NOT access GET /usuarios', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios')
        .set('Authorization', `Bearer ${trabajadorToken}`);
      expect(res.status).toBe(403);
    });

    it('ADMIN should access POST /usuarios', async () => {
      const res = await request(helper.getHttpServer())
        .post('/usuarios')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          nombre: 'Test',
          apellido: 'User',
          email: helper.randomEmail('admin_create'),
          password: 'TestPassword1',
          rol: 'TRABAJADOR',
        });
      expect(res.status).toBe(201);
    });

    it('ENCARGADO should NOT access POST /usuarios', async () => {
      const res = await request(helper.getHttpServer())
        .post('/usuarios')
        .set('Authorization', `Bearer ${encargadoToken}`)
        .send({
          nombre: 'Test',
          apellido: 'User',
          email: helper.randomEmail('enc_create'),
          password: 'TestPassword1',
          rol: 'TRABAJADOR',
        });
      expect(res.status).toBe(403);
    });

    it('TRABAJADOR should access GET /actividades', async () => {
      const res = await request(helper.getHttpServer())
        .get('/actividades')
        .set('Authorization', `Bearer ${trabajadorToken}`);
      expect(res.status).toBe(200);
    });

    it('TRABAJADOR should NOT create activities', async () => {
      const res = await request(helper.getHttpServer())
        .post('/actividades')
        .set('Authorization', `Bearer ${trabajadorToken}`)
        .send({
          titulo: 'Test Activity',
          fecha_inicio: helper.today(),
        });
      expect(res.status).toBe(403);
    });
  });
});
