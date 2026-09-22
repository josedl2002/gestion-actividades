/**
 * Punto de entrada de la aplicación backend (desarrollo / servidor Node clásico).
 *
 * Configuraciones transversales (CORS, Helmet, rate-limit, ValidationPipe,
 * filtro de excepciones) viven en configureApp() y se comparten con el
 * entrypoint serverless de Vercel (api/index.ts).
 *
 * Esta función añade solo lo propio de un servidor con listen():
 * - Archivos estáticos /uploads (evidencias locales en dev; en prod van a Supabase Storage)
 * - Swagger (solo desarrollo)
 * - app.listen(PORT)
 *
 * Variables de entorno que usa:
 * - NODE_ENV: "production" o "development" (afecta seguridad y rate limits)
 * - CORS_ORIGINS: Lista de dominios permitidos separados por comas
 * - PORT: Puerto del servidor (default: 3000)
 */
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { Request, Response, NextFunction } from 'express';

async function bootstrap() {
  const uploadsDir = join(__dirname, '..', 'uploads');
  if (!existsSync(uploadsDir)) {
    mkdirSync(uploadsDir, { recursive: true });
  }

  const isProduction = process.env.NODE_ENV === 'production';

  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // CORS, Helmet, rate-limit, ValidationPipe y filtro global
  configureApp(app);

  const allowedOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
    : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8081'];

  // Middleware para imágenes: agrega headers CORS a las peticiones /uploads
  app.use('/uploads', (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  });

  // Servir archivos estáticos desde la carpeta uploads/ (solo dev local)
  app.useStaticAssets(join(__dirname, '..', 'uploads'), { prefix: '/uploads' });

  // Swagger: documentación interactiva de la API (solo desarrollo)
  // Nunca se monta con NODE_ENV=production (Vercel tampoco lo incluye en api/index.ts)
  if (!isProduction) {
    const config = new DocumentBuilder()
      .setTitle('API Gestión de Actividades')
      .setDescription('Sistema de gestión de actividades estilo Jira')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api', app, document);
  }

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🚀 Backend running on http://localhost:${port}`);
  if (!isProduction) {
    console.log(`📚 Swagger docs at http://localhost:${port}/api`);
  }
}
bootstrap();
