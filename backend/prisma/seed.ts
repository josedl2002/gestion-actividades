import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = 'admin@sistema.com';
  const existing = await prisma.usuarios.findUnique({ where: { email: adminEmail } });
  if (existing) {
    console.log(`Usuario admin ya existe: ${adminEmail}`);
    return;
  }

  const passwordHash = await bcrypt.hash('admin123', 10);
  const admin = await prisma.usuarios.create({
    data: {
      nombre: 'Admin',
      apellido: 'Sistema',
      email: adminEmail,
      password_hash: passwordHash,
      rol: 'ADMINISTRADOR',
    },
  });
  console.log(`✅ Usuario admin creado: ${adminEmail} / admin123 (ID: ${admin.id})`);

  const encargadoEmail = 'encargado@sistema.com';
  const encargadoHash = await bcrypt.hash('encargado123', 10);
  const encargado = await prisma.usuarios.create({
    data: {
      nombre: 'Carlos',
      apellido: 'Gerente',
      email: encargadoEmail,
      password_hash: encargadoHash,
      rol: 'ENCARGADO',
    },
  });
  console.log(`✅ Usuario encargado creado: ${encargadoEmail} / encargado123 (ID: ${encargado.id})`);

  const trabajadorEmail = 'trabajador@sistema.com';
  const trabajadorHash = await bcrypt.hash('trabajador123', 10);
  const trabajadorUser = await prisma.usuarios.create({
    data: {
      nombre: 'María',
      apellido: 'Operaria',
      email: trabajadorEmail,
      password_hash: trabajadorHash,
      rol: 'TRABAJADOR',
    },
  });
  console.log(`✅ Usuario trabajador creado: ${trabajadorEmail} / trabajador123 (ID: ${trabajadorUser.id})`);

  const trabajador = await prisma.trabajadores.create({
    data: {
      usuario_id: trabajadorUser.id,
      nombre: trabajadorUser.nombre,
      apellido: trabajadorUser.apellido,
      email: trabajadorUser.email,
    },
  });
  console.log(`✅ Registro en tabla trabajadores creado (ID: ${trabajador.id})`);

  console.log('\n📋 Resumen de credenciales:');
  console.log('  ADMINISTRADOR: admin@sistema.com / admin123');
  console.log('  ENCARGADO:     encargado@sistema.com / encargado123');
  console.log('  TRABAJADOR:    trabajador@sistema.com / trabajador123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
