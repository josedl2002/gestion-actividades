import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateUsuarioDto, UpdateUsuarioDto } from '../dto/usuario.dto';

describe('Password Validation (DTO)', () => {
  describe('CreateUsuarioDto', () => {
    it('should reject password shorter than 10 characters', async () => {
      const dto = plainToInstance(CreateUsuarioDto, {
        nombre: 'Test',
        apellido: 'User',
        email: 'test@example.com',
        password: 'Ab1',
        rol: 'TRABAJADOR',
      });
      const errors = await validate(dto);
      const passwordErrors = errors.filter((e) => e.property === 'password');
      expect(passwordErrors.length).toBeGreaterThan(0);
      const messages = passwordErrors.flatMap((e) => Object.values(e.constraints || {}));
      expect(messages).toEqual(expect.arrayContaining([expect.stringContaining('10 caracteres')]));
    });

    it('should reject password without uppercase', async () => {
      const dto = plainToInstance(CreateUsuarioDto, {
        nombre: 'Test',
        apellido: 'User',
        email: 'test@example.com',
        password: 'lowercase123',
        rol: 'TRABAJADOR',
      });
      const errors = await validate(dto);
      const passwordErrors = errors.filter((e) => e.property === 'password');
      expect(passwordErrors.length).toBeGreaterThan(0);
      const messages = passwordErrors.flatMap((e) => Object.values(e.constraints || {}));
      expect(messages).toEqual(expect.arrayContaining([expect.stringContaining('mayúscula')]));
    });

    it('should reject password without numbers', async () => {
      const dto = plainToInstance(CreateUsuarioDto, {
        nombre: 'Test',
        apellido: 'User',
        email: 'test@example.com',
        password: 'NoNumbersHere',
        rol: 'TRABAJADOR',
      });
      const errors = await validate(dto);
      const passwordErrors = errors.filter((e) => e.property === 'password');
      expect(passwordErrors.length).toBeGreaterThan(0);
      const messages = passwordErrors.flatMap((e) => Object.values(e.constraints || {}));
      expect(messages).toEqual(expect.arrayContaining([expect.stringContaining('número')]));
    });

    it('should accept a strong password', async () => {
      const dto = plainToInstance(CreateUsuarioDto, {
        nombre: 'Test',
        apellido: 'User',
        email: 'test@example.com',
        password: 'MyStr0ng!Pass',
        rol: 'TRABAJADOR',
      });
      const errors = await validate(dto);
      const passwordErrors = errors.filter((e) => e.property === 'password');
      expect(passwordErrors.length).toBe(0);
    });
  });

  describe('UpdateUsuarioDto', () => {
    it('should reject weak password on update', async () => {
      const dto = plainToInstance(UpdateUsuarioDto, {
        password: 'weak',
      });
      const errors = await validate(dto);
      const passwordErrors = errors.filter((e) => e.property === 'password');
      expect(passwordErrors.length).toBeGreaterThan(0);
    });

    it('should accept undefined password on update (optional)', async () => {
      const dto = plainToInstance(UpdateUsuarioDto, {
        nombre: 'New Name',
      });
      const errors = await validate(dto);
      const passwordErrors = errors.filter((e) => e.property === 'password');
      expect(passwordErrors.length).toBe(0);
    });
  });
});
