import request from 'supertest';
import { TestHelper } from './test-helper';

describe('Actividades - Mass Operations (e2e)', () => {
  let helper: TestHelper;
  let adminToken: string;
  let encargadoToken: string;
  let trabajadorToken: string;
  let actividadIds: number[] = [];
  const TIMEOUT = 60000;

  beforeAll(async () => {
    helper = await new TestHelper().init();
    adminToken = await helper.loginAs('admin@sistema.com', 'admin123');
    encargadoToken = await helper.loginAs('encargado@sistema.com', 'encargado123');
    trabajadorToken = await helper.loginAs('trabajador@sistema.com', 'trabajador123');
  }, 30000);

  afterAll(async () => {
    await helper.cleanup();
    await helper.close();
  });

  describe('Bulk create 30 activities', () => {
    it('should create 10 PENDIENTE activities', async () => {
      for (let i = 0; i < 10; i++) {
        const id = await helper.createActividad({
          titulo: `Pendiente ${i} - ${Date.now()}`,
          ubicacion: `Ubicación ${i % 5}`,
          fecha_inicio: helper.today(),
        }, encargadoToken);
        actividadIds.push(id);
      }
      expect(actividadIds.length).toBe(10);
    }, TIMEOUT);

    it('should create 10 EN_PROCESO activities', async () => {
      for (let i = 0; i < 10; i++) {
        const id = await helper.createActividad({
          titulo: `EnProceso ${i} - ${Date.now()}`,
          ubicacion: `Ubicación ${i % 5}`,
          fecha_inicio: helper.today(),
        }, encargadoToken);
        await helper.changeEstado(id, 'PENDIENTE', 'EN_PROCESO', encargadoToken, `Paso ${i}`);
        actividadIds.push(id);
      }
      expect(actividadIds.length).toBe(20);
    }, TIMEOUT);

    it('should create 10 COMPLETADA activities', async () => {
      for (let i = 0; i < 10; i++) {
        const id = await helper.createActividad({
          titulo: `Completada ${i} - ${Date.now()}`,
          ubicacion: `Ubicación ${i % 5}`,
          fecha_inicio: helper.today(),
        }, encargadoToken);
        await helper.changeEstado(id, 'PENDIENTE', 'EN_PROCESO', encargadoToken, 'Avance');
        await helper.changeEstado(id, 'EN_PROCESO', 'COMPLETADA', encargadoToken, 'Finalizado');
        actividadIds.push(id);
      }
      expect(actividadIds.length).toBe(30);
    }, TIMEOUT);
  });

  describe('Filter by state', () => {
    it('should filter PENDIENTE activities', async () => {
      const res = await request(helper.getHttpServer())
        .get('/actividades?estado=PENDIENTE&limit=100')
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.status).toBe(200);
      res.body.data.forEach((a: any) => expect(a.estado).toBe('PENDIENTE'));
    });

    it('should filter EN_PROCESO activities', async () => {
      const res = await request(helper.getHttpServer())
        .get('/actividades?estado=EN_PROCESO&limit=100')
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.status).toBe(200);
      res.body.data.forEach((a: any) => expect(a.estado).toBe('EN_PROCESO'));
    });

    it('should filter COMPLETADA activities', async () => {
      const res = await request(helper.getHttpServer())
        .get('/actividades?estado=COMPLETADA&limit=100')
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.status).toBe(200);
      res.body.data.forEach((a: any) => expect(a.estado).toBe('COMPLETADA'));
    });
  });

  describe('Filter by location', () => {
    it('should filter by ubicacion', async () => {
      const res = await request(helper.getHttpServer())
        .get('/actividades?ubicacion=Ubicación 0&limit=100')
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.status).toBe(200);
      res.body.data.forEach((a: any) => expect(a.ubicacion).toBe('Ubicación 0'));
    });
  });

  describe('Pagination', () => {
    it('should paginate with limit=10', async () => {
      const res = await request(helper.getHttpServer())
        .get('/actividades?page=1&limit=10')
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeLessThanOrEqual(10);
      expect(res.body.total).toBeGreaterThanOrEqual(30);
      expect(res.body.page).toBe(1);
    });

    it('should return unique results across pages', async () => {
      const res1 = await request(helper.getHttpServer())
        .get('/actividades?page=1&limit=10')
        .set('Authorization', `Bearer ${encargadoToken}`);
      const res2 = await request(helper.getHttpServer())
        .get('/actividades?page=2&limit=10')
        .set('Authorization', `Bearer ${encargadoToken}`);
      const ids1 = res1.body.data.map((a: any) => a.id);
      const ids2 = res2.body.data.map((a: any) => a.id);
      const intersection = ids1.filter((id: number) => ids2.includes(id));
      expect(intersection.length).toBe(0);
    });
  });

  describe('Bulk state transitions', () => {
    it('should change 5 PENDIENTE to EN_PROCESO', async () => {
      const pendientes = await request(helper.getHttpServer())
        .get('/actividades?estado=PENDIENTE&limit=5')
        .set('Authorization', `Bearer ${encargadoToken}`);

      for (const act of pendientes.body.data) {
        const res = await helper.changeEstado(act.id, 'PENDIENTE', 'EN_PROCESO', encargadoToken);
        expect(res.status).toBe(200);
      }
    }, TIMEOUT);

    it('should reject same-state transition', async () => {
      const enProceso = await request(helper.getHttpServer())
        .get('/actividades?estado=EN_PROCESO&limit=1')
        .set('Authorization', `Bearer ${encargadoToken}`);
      if (enProceso.body.data.length > 0) {
        const res = await helper.changeEstado(
          enProceso.body.data[0].id,
          'EN_PROCESO', 'EN_PROCESO',
          encargadoToken
        );
        expect(res.status).toBe(400);
      }
    });
  });

  describe('Statistics', () => {
    it('should return correct estadisticas', async () => {
      const res = await request(helper.getHttpServer())
        .get('/actividades/estadisticas')
        .set('Authorization', `Bearer ${encargadoToken}`);
      expect(res.status).toBe(200);
      const stats = res.body;
      expect(typeof stats.total).toBe('number');
      expect(typeof stats.pendientes).toBe('number');
      expect(typeof stats.enProceso).toBe('number');
      expect(typeof stats.completadas).toBe('number');
      expect(typeof stats.canceladas).toBe('number');
      expect(stats.total).toBeGreaterThan(0);
    });
  });

  describe('Delete activities', () => {
    it('should soft-delete 3 activities', async () => {
      const toDelete = actividadIds.slice(0, 3);
      for (const id of toDelete) {
        const res = await request(helper.getHttpServer())
          .delete(`/actividades/${id}`)
          .set('Authorization', `Bearer ${encargadoToken}`);
        expect(res.status).toBe(200);
      }
    });

    it('should not appear in listing after soft delete', async () => {
      const res = await request(helper.getHttpServer())
        .get('/actividades?limit=100')
        .set('Authorization', `Bearer ${encargadoToken}`);
      const deletedIds = actividadIds.slice(0, 3);
      const found = res.body.data.filter((a: any) => deletedIds.includes(a.id));
      expect(found.length).toBe(0);
    });

    it('TRABAJADOR should NOT delete activity', async () => {
      const remaining = await request(helper.getHttpServer())
        .get('/actividades?limit=1')
        .set('Authorization', `Bearer ${encargadoToken}`);
      if (remaining.body.data.length > 0) {
        const res = await request(helper.getHttpServer())
          .delete(`/actividades/${remaining.body.data[0].id}`)
          .set('Authorization', `Bearer ${trabajadorToken}`);
        expect(res.status).toBe(403);
      }
    });
  });

  describe('Terminal state blocks editing', () => {
    let terminalActId: number;

    it('should create activity and complete it', async () => {
      terminalActId = await helper.createActividad({
        titulo: `Terminal Edit Test ${Date.now()}`,
        fecha_inicio: helper.today(),
      }, encargadoToken);
      await helper.changeEstado(terminalActId, 'PENDIENTE', 'EN_PROCESO', encargadoToken);
      await helper.changeEstado(terminalActId, 'EN_PROCESO', 'COMPLETADA', encargadoToken);
    });

    it('should reject PATCH on COMPLETADA activity', async () => {
      const res = await request(helper.getHttpServer())
        .patch(`/actividades/${terminalActId}`)
        .set('Authorization', `Bearer ${encargadoToken}`)
        .send({ titulo: 'Should not update' });
      expect(res.status).toBe(403);
      expect(res.body.message).toContain('No se puede editar una actividad en estado terminal');
    });

    it('should allow state change (reopen) on COMPLETADA', async () => {
      const res = await helper.changeEstado(terminalActId, 'COMPLETADA', 'EN_PROCESO', encargadoToken, 'Reopening');
      expect(res.status).toBe(200);
    });

    it('should allow PATCH after reopening', async () => {
      const res = await request(helper.getHttpServer())
        .patch(`/actividades/${terminalActId}`)
        .set('Authorization', `Bearer ${encargadoToken}`)
        .send({ titulo: 'Updated after reopen' });
      expect(res.status).toBe(200);
      expect(res.body.titulo).toBe('Updated after reopen');
    });

    it('should reject PATCH on CANCELADA activity', async () => {
      await helper.changeEstado(terminalActId, 'EN_PROCESO', 'CANCELADA', encargadoToken, 'Cancel');
      const res = await request(helper.getHttpServer())
        .patch(`/actividades/${terminalActId}`)
        .set('Authorization', `Bearer ${encargadoToken}`)
        .send({ titulo: 'Should not update' });
      expect(res.status).toBe(403);
    });

    it('should allow state change from CANCELADA', async () => {
      const res = await helper.changeEstado(terminalActId, 'CANCELADA', 'PENDIENTE', encargadoToken, 'Reopen from cancel');
      expect(res.status).toBe(200);
    });

    it('should allow PATCH after reopening from CANCELADA', async () => {
      const res = await request(helper.getHttpServer())
        .patch(`/actividades/${terminalActId}`)
        .set('Authorization', `Bearer ${encargadoToken}`)
        .send({ titulo: 'Reopened from cancel' });
      expect(res.status).toBe(200);
    });
  });
});
