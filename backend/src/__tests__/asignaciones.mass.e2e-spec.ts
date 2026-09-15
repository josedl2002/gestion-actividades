import request from 'supertest';
import { TestHelper } from './test-helper';

describe('Asignaciones - Mass Operations (e2e)', () => {
  let helper: TestHelper;
  let adminToken: string;
  let encargadoToken: string;
  let trabajadorToken: string;
  let actividadId: number;
  let trabajadorIds: number[] = [];

  beforeAll(async () => {
    helper = await new TestHelper().init();
    adminToken = await helper.loginAs('admin@sistema.com', 'admin123');
    encargadoToken = await helper.loginAs('encargado@sistema.com', 'encargado123');
    trabajadorToken = await helper.loginAs('trabajador@sistema.com', 'trabajador123');

    actividadId = await helper.createActividad({
      titulo: `Asignaciones Test ${Date.now()}`,
      fecha_inicio: helper.today(),
    }, encargadoToken);

    trabajadorIds = await helper.createBulkUsers(10, 'TRABAJADOR', adminToken, 'asig_trab');
  }, 60000);

  afterAll(async () => {
    await helper.cleanup();
    await helper.close();
  });

  describe('Bulk assign 10 workers', () => {
    it('should assign workers at once via bulk endpoint', async () => {
      const res = await helper.assignBulkWorkers(actividadId, trabajadorIds, encargadoToken);
      expect([200, 201]).toContain(res.status);
      expect(res.body.summary.assigned).toBeGreaterThanOrEqual(1);
      expect(res.body.summary.errors).toBe(0);
    });

    it('should show assigned workers in activity detail', async () => {
      const res = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.status).toBe(200);
      expect(res.body.trabajadores.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Duplicate assignment handling', () => {
    it('should not create duplicate assignments', async () => {
      const before = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      const countBefore = before.body.trabajadores.length;

      await helper.assignBulkWorkers(actividadId, trabajadorIds.slice(0, 3), encargadoToken);

      const after = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(after.body.trabajadores.length).toBe(countBefore);
    });
  });

  describe('Single assignment', () => {
    it('should add a single worker via trabajador_id', async () => {
      const extraId = await helper.createUser({
        nombre: 'Extra',
        apellido: 'Worker',
        email: helper.randomEmail('extra'),
        password: 'TestPassword1',
        rol: 'TRABAJADOR',
      }, adminToken);

      const res = await helper.assignWorker(actividadId, extraId, encargadoToken);
      expect([200, 201]).toContain(res.status);
    });
  });

  describe('Remove workers', () => {
    it('should have fewer workers after removal', async () => {
      const before = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      const countBefore = before.body.trabajadores.length;
      const assignedTrabajadorIds = before.body.trabajadores.map((t: any) => t.id).slice(0, 3);

      for (const tid of assignedTrabajadorIds) {
        await helper.removeWorker(actividadId, tid, encargadoToken);
      }

      const after = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(after.body.trabajadores.length).toBeLessThan(countBefore);
    });
  });

  describe('Access control', () => {
    it('TRABAJADOR should NOT assign workers', async () => {
      const res = await helper.assignWorker(actividadId, trabajadorIds[0], trabajadorToken);
      expect(res.status).toBe(403);
    });

    it('TRABAJADOR should NOT remove workers', async () => {
      const detail = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      if (detail.body.trabajadores.length > 0) {
        const res = await helper.removeWorker(actividadId, detail.body.trabajadores[0].id, trabajadorToken);
        expect(res.status).toBe(403);
      }
    });
  });

  describe('Remove all workers', () => {
    it('should remove all remaining workers', async () => {
      const remaining = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      for (const t of remaining.body.trabajadores) {
        const res = await helper.removeWorker(actividadId, t.id, encargadoToken);
        expect(res.status).toBe(200);
      }
    });

    it('should have 0 workers', async () => {
      const res = await request(helper.getHttpServer())
        .get(`/actividades/${actividadId}`)
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.body.trabajadores.length).toBe(0);
    });
  });
});
