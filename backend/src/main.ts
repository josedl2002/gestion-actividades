/**
 * Punto de entrada de la aplicación backend.
 *
 * Este archivo configura y lanza el servidor NestJS con todas sus
 * funcionalidades de seguridad y configuración global.
 *
 * Configuraciones que aplica (en orden):
 * 1. CORS - Control de qué dominios pueden hacer peticiones al backend
 * 2. Helmet - Headers de seguridad HTTP (solo en producción)
 * 3. Rate Limiting - Límite de peticiones para prevenir abusos
 * 4. ValidationPipe - Validación automática de datos de entrada con class-validator
 * 5. Filtro de excepciones - Manejo centralizado de errores
 * 6. Archivos estáticos - Servir imágenes subidas desde /uploads
 * 7. Swagger - Documentación interactiva de la API (solo en desarrollo)
 *
 * Variables de entorno que usa:
 * - NODE_ENV: "production" o "development" (afecta seguridad y rate limits)
 * - CORS_ORIGINS: Lista de dominios permitidos separados por comas
 * - PORT: Puerto del servidor (default: 3000)
 */
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Request, Response, NextFunction } from 'express';

/**
 * Función principal que inicializa el servidor.
 *
 * Crea la carpeta de uploads si no existe, configura todas las
 * funcionalidades transversales y lanza el servidor HTTP.
 */
async function bootstrap() {
  // Crear carpeta de uploads si no existe (para guardar imágenes subidas)
  const uploadsDir = join(__dirname, '..', 'uploads');
  if (!existsSync(uploadsDir)) {
    mkdirSync(uploadsDir, { recursive: true });
  }

  const isProduction = process.env.NODE_ENV === 'production';

  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Configurar CORS: qué dominios pueden acceder al backend
  // En desarrollo: localhost:3000 (backend), localhost:5173 (Vite), localhost:8081 (Expo Web)
  // En producción: configurar en la variable de entorno CORS_ORIGINS
  const allowedOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
    : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8081'];

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Helmet: headers de seguridad HTTP
  // En producción: activa todas las protecciones
  // En desarrollo: desactiva algunas para facilitar el trabajo con imágenes y WebSocket
  if (isProduction) {
    app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'blob:', 'cross-origin:'],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }));
  } else {
    app.use(helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: false,
      crossOriginOpenerPolicy: false,
    }));
  }

  // Rate Limiting para login: prevenir ataques de fuerza bruta
  // En producción: máximo 10 intentos cada 15 minutos
  // En desarrollo: 200 intentos (para no bloquear tests y desarrollo)
  const loginRateLimit = isProduction ? 10 : 200;
  app.use('/auth/login', rateLimit({
    windowMs: 15 * 60 * 1000, // Ventana de 15 minutos
    max: loginRateLimit,
    message: { statusCode: 429, message: ['Demasiados intentos. Intenta de nuevo en 15 minutos.'] },
  }));

  // Rate Limiting general: máximo 100 peticiones cada 15 minutos (solo producción)
  if (isProduction) {
    app.use(rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 100,
      message: { statusCode: 429, message: ['Demasiadas peticiones. Intenta de nuevo más tarde.'] },
      standardHeaders: true,
      legacyHeaders: false,
    }));
  }

  // ValidationPipe global: valida y transforma automáticamente los DTOs de entrada
  // - whitelist: elimina propiedades no decoradas con @IsString, @IsOptional, etc.
  // - forbidNonWhitelisted: lanza error si hay propiedades no permitidas
  // - transform: convierte los datos al tipo correcto (string → number, etc.)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Filtro global de excepciones: captura todos los errores y los formatea
  app.useGlobalFilters(new AllExceptionsFilter());

  // Middleware para imágenes: agrega headers CORS a las peticiones /uploads
  // Esto permite que el frontend pueda cargar imágenes del backend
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

  // Servir archivos estáticos desde la carpeta uploads/
  app.useStaticAssets(join(__dirname, '..', 'uploads'), { prefix: '/uploads' });

  // Swagger: documentación interactiva de la API (solo en desarrollo)
  // Disponible en http://localhost:3000/api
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

  // Iniciar servidor en el puerto configurado
  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🚀 Backend running on http://localhost:${port}`);
  if (!isProduction) {
    console.log(`📚 Swagger docs at http://localhost:${port}/api`);
  }
}
bootstrap();
