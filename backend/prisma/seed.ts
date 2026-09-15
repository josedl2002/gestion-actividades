import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

function generatePassword(): string {
  const length = 16;
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  const randomBytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    password += chars[randomBytes[i] % chars.length];
  }
  // Ensure at least one uppercase, one lowercase, one digit
  if (!/[A-Z]/.test(password)) password = 'A' + password.slice(1);
  if (!/[a-z]/.test(password)) password = password.slice(0, 1) + 'a' + password.slice(2);
  if (!/\d/.test(password)) password = password.slice(0, 2) + '3' + password.slice(3);
  return password;
}

async function main() {
  const adminEmail = 'admin@sistema.com';
  const existing = await prisma.usuarios.findUnique({ where: { email: adminEmail } });
  if (existing) {
    console.log(`Usuario admin ya existe: ${adminEmail}`);
    return;
  }

  const adminPassword = generatePassword();
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  const admin = await prisma.usuarios.create({
    data: {
      nombre: 'Admin',
      apellido: 'Sistema',
      email: adminEmail,
      password_hash: passwordHash,
      rol: 'ADMINISTRADOR',
    },
  });
  console.log(`✅ Usuario admin creado: ${adminEmail} / ${adminPassword} (ID: ${admin.id})`);

  const encargadoEmail = 'encargado@sistema.com';
  const encargadoPassword = generatePassword();
  const encargadoHash = await bcrypt.hash(encargadoPassword, 12);
  const encargado = await prisma.usuarios.create({
    data: {
      nombre: 'Carlos',
      apellido: 'Gerente',
      email: encargadoEmail,
      password_hash: encargadoHash,
      rol: 'ENCARGADO',
    },
  });
  console.log(`✅ Usuario encargado creado: ${encargadoEmail} / ${encargadoPassword} (ID: ${encargado.id})`);

  const trabajadorEmail = 'trabajador@sistema.com';
  const trabajadorPassword = generatePassword();
  const trabajadorHash = await bcrypt.hash(trabajadorPassword, 12);
  const trabajadorUser = await prisma.usuarios.create({
    data: {
      nombre: 'María',
      apellido: 'Operaria',
      email: trabajadorEmail,
      password_hash: trabajadorHash,
      rol: 'TRABAJADOR',
    },
  });
  console.log(`✅ Usuario trabajador creado: ${trabajadorEmail} / ${trabajadorPassword} (ID: ${trabajadorUser.id})`);

  const trabajador = await prisma.trabajadores.create({
    data: {
      usuario_id: trabajadorUser.id,
      nombre: trabajadorUser.nombre,
      apellido: trabajadorUser.apellido,
      email: trabajadorUser.email,
    },
  });
  console.log(`✅ Registro en tabla trabajadores creado (ID: ${trabajador.id})`);

  console.log('\n📋 Resumen de credenciales (guárdalas de forma segura):');
  console.log(`  ADMINISTRADOR: ${adminEmail} / ${adminPassword}`);
  console.log(`  ENCARGADO:     ${encargadoEmail} / ${encargadoPassword}`);
  console.log(`  TRABAJADOR:    ${trabajadorEmail} / ${trabajadorPassword}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
