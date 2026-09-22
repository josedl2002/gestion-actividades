/**
 * Configuración transversal de la aplicación NestJS.
 *
 * Compartida entre el entrypoint clásico (main.ts, para desarrollo local
 * con app.listen) y el entrypoint serverless de Vercel (api/index.ts).
 *
 * Aquí viven solo las configuraciones que deben existir en AMBOS entornos:
 * 1. CORS
 * 2. Helmet (headers de seguridad)
 * 3. Rate limiting (login + general)
 * 4. ValidationPipe global (DTOs)
 * 5. Filtro global de excepciones
 *
 * NO incluye: app.listen(), Swagger ni archivos estáticos /uploads
 * (esos son responsabilidad de main.ts en desarrollo).
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

export function configureApp(app: INestApplication): void {
  const isProduction = process.env.NODE_ENV === 'production';

  const allowedOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
    : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8081'];

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  if (isProduction) {
    app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'blob:', 'cross-origin:', 'https://*.supabase.co'],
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

  const loginRateLimit = isProduction ? 10 : 200;
  app.use('/auth/login', rateLimit({
    windowMs: 15 * 60 * 1000,
    max: loginRateLimit,
    message: { statusCode: 429, message: ['Demasiados intentos. Intenta de nuevo en 15 minutos.'] },
  }));

  if (isProduction) {
    app.use(rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 100,
      message: { statusCode: 429, message: ['Demasiadas peticiones. Intenta de nuevo más tarde.'] },
      standardHeaders: true,
      legacyHeaders: false,
    }));
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());
}
