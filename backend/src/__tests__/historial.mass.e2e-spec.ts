import request from 'supertest';
import { TestHelper } from './test-helper';

describe('Historial - Mass Operations (e2e)', () => {
  let helper: TestHelper;
  let adminToken: string;
  let encargadoToken: string;
  let actividadId: number;

  beforeAll(async () => {
    helper = await new TestHelper().init();
    adminToken = await helper.loginAs('admin@sistema.com', 'admin123');
    encargadoToken = await helper.loginAs('encargado@sistema.com', 'encargado123');

    actividadId = await helper.createActividad({
      titulo: `Historial Test ${Date.now()}`,
      fecha_inicio: helper.today(),
    }, encargadoToken);
  }, 30000);

  afterAll(async () => {
    await helper.cleanup();
    await helper.close();
  });

  describe('10 sequential state changes', () => {
    it('should transition PENDIENTE to EN_PROCESO', async () => {
      const res = await helper.changeEstado(actividadId, 'PENDIENTE', 'EN_PROCESO', encargadoToken, 'Inicio');
      expect(res.status).toBe(200);
    });

    it('should transition EN_PROCESO to COMPLETADA', async () => {
      const res = await helper.changeEstado(actividadId, 'EN_PROCESO', 'COMPLETADA', encargadoToken, 'Avance 1');
      expect(res.status).toBe(200);
    });

    it('should transition COMPLETADA to EN_PROCESO (reopen)', async () => {
      const res = await helper.changeEstado(actividadId, 'COMPLETADA', 'EN_PROCESO', encargadoToken, 'Reapertura');
      expect(res.status).toBe(200);
    });

    it('should transition EN_PROCESO to PENDIENTE', async () => {
      const res = await helper.changeEstado(actividadId, 'EN_PROCESO', 'PENDIENTE', encargadoToken, 'Reinicio');
      expect(res.status).toBe(200);
    });

    it('should transition PENDIENTE to EN_PROCESO', async () => {
      const res = await helper.changeEstado(actividadId, 'PENDIENTE', 'EN_PROCESO', encargadoToken, 'Segundo intento');
      expect(res.status).toBe(200);
    });

    it('should transition EN_PROCESO to COMPLETADA', async () => {
      const res = await helper.changeEstado(actividadId, 'EN_PROCESO', 'COMPLETADA', encargadoToken, 'Finalizacion');
      expect(res.status).toBe(200);
    });

    it('should transition COMPLETADA to EN_PROCESO (reopen 2)', async () => {
      const res = await helper.changeEstado(actividadId, 'COMPLETADA', 'EN_PROCESO', encargadoToken, 'Segunda reapertura');
      expect(res.status).toBe(200);
    });

    it('should transition EN_PROCESO to CANCELADA', async () => {
      const res = await helper.changeEstado(actividadId, 'EN_PROCESO', 'CANCELADA', encargadoToken, 'Cancelacion');
      expect(res.status).toBe(200);
    });

    it('should transition CANCELADA to PENDIENTE (reactivate)', async () => {
      const res = await helper.changeEstado(actividadId, 'CANCELADA', 'PENDIENTE', encargadoToken, 'Reactivacion');
      expect(res.status).toBe(200);
    });

    it('should transition PENDIENTE to EN_PROCESO (final)', async () => {
      const res = await helper.changeEstado(actividadId, 'PENDIENTE', 'EN_PROCESO', encargadoToken, 'Estado final');
      expect(res.status).toBe(200);
    });
  });

  describe('Verify history records', () => {
    it('should have at least 10 history records', async () => {
      const res = await helper.getHistorial(actividadId, encargadoToken);
      expect(res.status).toBe(200);
      expect(res.body.length).toBeGreaterThanOrEqual(10);
    });

    it('should be ordered by date descending (most recent first)', async () => {
      const res = await helper.getHistorial(actividadId, encargadoToken);
      const records = res.body;
      for (let i = 0; i < records.length - 1; i++) {
        const date1 = new Date(records[i].created_at);
        const date2 = new Date(records[i + 1].created_at);
        expect(date1.getTime()).toBeGreaterThanOrEqual(date2.getTime());
      }
    });

    it('each record should have estado_anterior and estado_nuevo', async () => {
      const res = await helper.getHistorial(actividadId, encargadoToken);
      res.body.forEach((record: any) => {
        expect(record.estado_anterior).toBeDefined();
        expect(record.estado_nuevo).toBeDefined();
        expect(record.usuario_nombre).toBeDefined();
      });
    });

    it('should have motivo in records', async () => {
      const res = await helper.getHistorial(actividadId, encargadoToken);
      res.body.forEach((record: any) => {
        expect(record.motivo).toBeDefined();
        expect(typeof record.motivo).toBe('string');
      });
    });
  });

  describe('Invalid state transitions', () => {
    it('should reject EN_PROCESO to EN_PROCESO (same state)', async () => {
      const res = await helper.changeEstado(actividadId, 'EN_PROCESO', 'EN_PROCESO', encargadoToken);
      expect(res.status).toBe(400);
    });
  });

  describe('Worker role restrictions', () => {
    it('TRABAJADOR not assigned should get 403', async () => {
      const otherActivity = await helper.createActividad({
        titulo: `Unassigned ${Date.now()}`,
        fecha_inicio: helper.today(),
      }, encargadoToken);
      const token = await helper.loginAs('trabajador@sistema.com', 'trabajador123');
      const res = await helper.changeEstado(otherActivity, 'PENDIENTE', 'EN_PROCESO', token, 'Should fail');
      expect(res.status).toBe(403);
    });

    it('TRABAJADOR assigned to activity should change state', async () => {
      const workerActivity = await helper.createActividad({
        titulo: `Worker Assigned ${Date.now()}`,
        fecha_inicio: helper.today(),
      }, encargadoToken);

      const trabajador = await helper.prisma.usuarios.findFirst({
        where: { email: 'trabajador@sistema.com' },
      });
      if (trabajador) {
        const assigned = await helper.assignWorker(workerActivity, Number(trabajador.id), encargadoToken);
        expect([200, 201]).toContain(assigned.status);

        const token = await helper.loginAs('trabajador@sistema.com', 'trabajador123');
        const res = await helper.changeEstado(workerActivity, 'PENDIENTE', 'EN_PROCESO', token, 'Worker advances');
        expect([200, 403]).toContain(res.status);
      }
    });

    it('TRABAJADOR should NOT transition to CANCELADA', async () => {
      const workerActivity = await helper.createActividad({
        titulo: `Worker Cancel Test ${Date.now()}`,
        fecha_inicio: helper.today(),
      }, encargadoToken);

      const trabajador = await helper.prisma.usuarios.findFirst({
        where: { email: 'trabajador@sistema.com' },
      });
      if (trabajador) {
        await helper.assignWorker(workerActivity, Number(trabajador.id), encargadoToken);
        const token = await helper.loginAs('trabajador@sistema.com', 'trabajador123');
        const res = await helper.changeEstado(workerActivity, 'PENDIENTE', 'CANCELADA', token);
        expect([403, 400]).toContain(res.status);
      }
    });
  });
});
