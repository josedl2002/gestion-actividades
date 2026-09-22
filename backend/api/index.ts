/**
 * Entrypoint serverless para Vercel.
 *
 * Reutiliza AppModule sin app.listen(). La instancia Nest + el handler
 * de serverless-express se cachean a nivel de módulo y se reutilizan
 * entre invocaciones (warm lambdas).
 *
 * Las rutas de Vercel llegan como /api/auth/login...; se hace strip del
 * prefijo /api para que coincidan con las rutas de Nest (/auth/login...).
 *
 * No monta Swagger ni estáticos /uploads (en producción las imágenes
 * viven en Supabase Storage).
 */
import { NestFactory } from '@nestjs/core';
import serverlessExpress from '@vendia/serverless-express';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';

type Handler = (event: unknown, context: unknown) => Promise<unknown>;

let cachedHandler: Handler | undefined;

async function bootstrap(): Promise<Handler> {
  const app = await NestFactory.create(AppModule, {
    logger: process.env.NODE_ENV === 'production' ? ['error', 'warn'] : undefined,
  });

  configureApp(app);
  await app.init();

  return serverlessExpress({
    app: app.getHttpAdapter().getInstance(),
  }) as unknown as Handler;
}

export const handler = async (event: any, context: any) => {
  if (!cachedHandler) {
    cachedHandler = await bootstrap();
  }

  // Vercel reescribe /api/* a esta función conservando el path original.
  // Nest registra rutas sin prefijo /api → lo quitamos aquí.
  if (event && typeof event.path === 'string' && event.path.startsWith('/api')) {
    event.path = event.path.slice('/api'.length) || '/';
  }

  return cachedHandler(event, context);
};
