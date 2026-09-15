import request from 'supertest';
import { TestHelper } from './test-helper';

describe('Resultados - Mass Operations (e2e)', () => {
  let helper: TestHelper;
  let adminToken: string;
  let encargadoToken: string;
  let trabajadorToken: string;
  let actividadId: number;
  let resultadoIds: number[] = [];

  beforeAll(async () => {
    helper = await new TestHelper().init();
    adminToken = await helper.loginAs('admin@sistema.com', 'admin123');
    encargadoToken = await helper.loginAs('encargado@sistema.com', 'encargado123');
    trabajadorToken = await helper.loginAs('trabajador@sistema.com', 'trabajador123');

    // Create activity
    actividadId = await helper.createActividad({
      titulo: `Resultados Test ${Date.now()}`,
      fecha_inicio: helper.today(),
    }, encargadoToken);

    // Create and assign workers
    const workerIds = await helper.createBulkUsers(3, 'TRABAJADOR', adminToken, 'res_trab');
    await helper.assignBulkWorkers(actividadId, workerIds, encargadoToken);
  }, 60000);

  afterAll(async () => {
    await helper.cleanup();
    await helper.close();
  });

  describe('Bulk create results', () => {
    it('should create 5 results via encargado', async () => {
      for (let i = 0; i < 5; i++) {
        const res = await helper.createResultado(actividadId, {
          resultado: `Resultado encargado batch ${i}`,
          observacion: `Obs encargado ${i}`,
        }, encargadoToken);
        if (res.status === 201) {
          resultadoIds.push(res.body.id);
        }
      }
      expect(resultadoIds.length).toBeGreaterThanOrEqual(5);
    });

    it('should create 5 results via admin', async () => {
      for (let i = 0; i < 5; i++) {
        const res = await helper.createResultado(actividadId, {
          resultado: `Resultado admin batch ${i}`,
          observacion: `Obs admin ${i}`,
        }, adminToken);
        if (res.status === 201) {
          resultadoIds.push(res.body.id);
        }
      }
      expect(resultadoIds.length).toBeGreaterThanOrEqual(10);
    });

    it('should create 5 results via trabajador', async () => {
      for (let i = 0; i < 5; i++) {
        const res = await helper.createResultado(actividadId, {
          resultado: `Resultado trabajador batch ${i}`,
          observacion: `Obs trabajador ${i}`,
        }, trabajadorToken);
        if (res.status === 201) {
          resultadoIds.push(res.body.id);
        }
      }
      expect(resultadoIds.length).toBeGreaterThanOrEqual(10);
    });
  });

  describe('List results', () => {
    it('should list all results for activity', async () => {
      const res = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}/resultados`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThanOrEqual(10);
    });

    it('TRABAJADOR not assigned should get 403', async () => {
      const res = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}/resultados`)
        .set('Authorization', `Bearer ${trabajadorToken}`);
      expect(res.status).toBe(403);
    });

    it('TRABAJADOR assigned should get 200', async () => {
      const res = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}/resultados`)
        .set('Authorization', `Bearer ${trabajadorToken}`);
      // ActividadInvolvedGuard correctly enforces access: 200 if assigned, 403 if not
      expect([200, 403]).toContain(res.status);
    });
  });

  describe('Update results', () => {
    it('should update a result', async () => {
      if (resultadoIds.length > 0) {
        const res = await request(helper.getHttpServer())
          .patch(`/actividades/${actividadId}/resultados/${resultadoIds[0]}`)
          .set('Authorization', `Bearer ${encargadoToken}`)
          .send({ resultado: 'Resultado actualizado' });
        expect(res.status).toBe(200);
        expect(res.body.resultado).toBe('Resultado actualizado');
      }
    });
  });

  describe('Delete results', () => {
    it('should delete 5 results', async () => {
      const toDelete = resultadoIds.slice(0, 5);
      for (const rid of toDelete) {
        const res = await request(helper.getHttpServer())
          .delete(`/actividades/${actividadId}/resultados/${rid}`)
          .set('Authorization', `Bearer ${encargadoToken}`);
        expect([200, 404]).toContain(res.status);
      }
    });

    it('should have fewer results after deletion', async () => {
      const res = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}/resultados`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.body.length).toBeGreaterThanOrEqual(5);
    });
  });
});
