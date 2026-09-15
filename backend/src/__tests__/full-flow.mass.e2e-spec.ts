import request from 'supertest';
import { TestHelper } from './test-helper';

describe('Full Flow - Mass E2E (e2e)', () => {
  let helper: TestHelper;
  let adminToken: string;
  let encargadoToken: string;
  let trabajador1Token: string;

  beforeAll(async () => {
    helper = await new TestHelper().init();
    adminToken = await helper.loginAs('admin@sistema.com', 'admin123');
    encargadoToken = await helper.loginAs('encargado@sistema.com', 'encargado123');
    trabajador1Token = await helper.loginAs('trabajador@sistema.com', 'trabajador123');
  }, 30000);

  afterAll(async () => {
    await helper.cleanup();
    await helper.close();
  });

  describe('Complete activity lifecycle', () => {
    let actividadId: number;
    let workerIds: number[] = [];

    it('Step 1: Admin creates 3 workers', async () => {
      workerIds = await helper.createBulkUsers(3, 'TRABAJADOR', adminToken, 'flow_trab');
      expect(workerIds.length).toBe(3);
    });

    it('Step 2: Encargado creates activity', async () => {
      actividadId = await helper.createActividad({
        titulo: 'Actividad de flujo completo',
        descripcion: 'Test de flujo completo E2E',
        ubicacion: 'Planta Principal',
        fecha_inicio: helper.today(),
      }, encargadoToken);
      expect(actividadId).toBeDefined();
    });

    it('Step 3: Encargado assigns 3 workers', async () => {
      const res = await helper.assignBulkWorkers(actividadId, workerIds, encargadoToken);
      expect([200, 201]).toContain(res.status);
      expect(res.body.summary.assigned).toBeGreaterThanOrEqual(1);
    });

    it('Step 4: Encargado changes PENDIENTE to EN_PROCESO', async () => {
      const res = await helper.changeEstado(actividadId, 'PENDIENTE', 'EN_PROCESO', encargadoToken, 'Inicio trabajo');
      expect(res.status).toBe(200);
    });

    it('Step 5: Encargado registers result', async () => {
      const res = await helper.createResultado(actividadId, {
        resultado: 'Instalacion completada',
        observacion: 'Se instalaron 10 componentes',
      }, encargadoToken);
      expect([201, 200]).toContain(res.status);
    });

    it('Step 6: Encargado changes EN_PROCESO to COMPLETADA', async () => {
      const res = await helper.changeEstado(actividadId, 'EN_PROCESO', 'COMPLETADA', encargadoToken, 'Finalizacion');
      expect(res.status).toBe(200);
    });

    it('Step 7: Encargado verifies activity is COMPLETADA', async () => {
      const res = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.status).toBe(200);
      expect(res.body.estado).toBe('COMPLETADA');
    });

    it('Step 8: Encargado verifies historial', async () => {
      const res = await helper.getHistorial(actividadId, encargadoToken);
      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThanOrEqual(2);
      expect(res.body[0].estado_nuevo).toBe('COMPLETADA');
    });

    it('Step 9: Encargado verifies estadisticas', async () => {
      const res = await request(helper.getHttpServer())
        .get('/actividades/estadisticas')
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.status).toBe(200);
      expect(res.body.completadas).toBeGreaterThanOrEqual(1);
    });

    it('Step 10: Encargado reopens activity', async () => {
      const res = await helper.changeEstado(actividadId, 'COMPLETADA', 'EN_PROCESO', encargadoToken, 'Reapertura por revision');
      expect(res.status).toBe(200);
    });

    it('Step 11: Verify final state', async () => {
      const res = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.body.estado).toBe('EN_PROCESO');

      const hist = await helper.getHistorial(actividadId, encargadoToken);
      expect(hist.body.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Multi-activity parallel flow', () => {
    it('should handle 5 activities in parallel', async () => {
      const activityIds: number[] = [];

      for (let i = 0; i < 5; i++) {
        const id = await helper.createActividad({
          titulo: `Parallel Activity ${i} - ${Date.now()}`,
          ubicacion: `Location ${i}`,
          fecha_inicio: helper.today(),
        }, encargadoToken);
        activityIds.push(id);
      }

      for (const id of activityIds) {
        const res = await helper.changeEstado(id, 'PENDIENTE', 'EN_PROCESO', encargadoToken);
        expect(res.status).toBe(200);
      }

      for (const id of activityIds.slice(0, 3)) {
        const res = await helper.changeEstado(id, 'EN_PROCESO', 'COMPLETADA', encargadoToken);
        expect(res.status).toBe(200);
      }

      const cancelRes = await helper.changeEstado(activityIds[3], 'EN_PROCESO', 'CANCELADA', encargadoToken);
      expect(cancelRes.status).toBe(200);

      const stats = await request(helper.getHttpServer())
        .get('/actividades/estadisticas')
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(stats.status).toBe(200);
      expect(stats.body.completadas).toBeGreaterThanOrEqual(3);
      expect(stats.body.canceladas).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Cross-role permission verification', () => {
    it('ADMIN can do everything', async () => {
      const id = await helper.createActividad({
        titulo: `Admin Activity ${Date.now()}`,
        fecha_inicio: helper.today(),
      }, adminToken);
      const res = await helper.changeEstado(id, 'PENDIENTE', 'EN_PROCESO', adminToken);
      expect(res.status).toBe(200);
    });

    it('ENCARGADO can manage own activities', async () => {
      const id = await helper.createActividad({
        titulo: `Encargado Activity ${Date.now()}`,
        fecha_inicio: helper.today(),
      }, encargadoToken);
      const res = await helper.changeEstado(id, 'PENDIENTE', 'EN_PROCESO', encargadoToken);
      expect(res.status).toBe(200);
    });

    it('TRABAJADOR cannot create activities', async () => {
      const res = await request(helper.getHttpServer())
        .post('/actividades')
        .set('Authorization', `Bearer ${trabajador1Token}`)
        .send({ titulo: 'Should fail', fecha_inicio: helper.today() });
      expect(res.status).toBe(403);
    });

    it('TRABAJADOR cannot manage users', async () => {
      const res = await request(helper.getHttpServer())
        .get('/usuarios')
        .set('Authorization', `Bearer ${trabajador1Token}`);
      expect(res.status).toBe(403);
    });
  });
});
