/**
 * Filtro global de excepciones.
 *
 * Cuando cualquier parte de la aplicación lanza un error (NotFoundException,
 * ForbiddenException, o cualquier otro), NestJS pasa por este filtro ANTES
 * de enviar la respuesta al frontend.
 *
 * ¿Qué hace?
 * 1. Captura TODOS los errores (no solo HttpException)
 * 2. Formatea la respuesta con statusCode, message y timestamp
 * 3. Para errores 500+ (errores del servidor), oculta detalles internos
 *    y muestra solo "Error interno del servidor" (por seguridad)
 * 4. Para errores 4xx (errores del cliente), muestra el mensaje específico
 *
 * ¿Por qué existe?
 * - Sin esto, NestJS envía errores con formato inconsistente
 * - Los errores 500 podrían filtrar información sensible del servidor
 * - El frontend necesita un formato predecible para manejar errores
 *
 * Formato de respuesta:
 * ```json
 * {
 *   "statusCode": 400,
 *   "message": ["La contraseña debe tener al menos 10 caracteres"],
 *   "timestamp": "2026-09-18T10:00:00.000Z"
 * }
 * ```
 *
 * @see https://docs.nestjs.com/exception-filters
 */
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch() // Captura TODAS las excepciones, no solo HttpException
export class AllExceptionsFilter implements ExceptionFilter {
  /**
   * Procesa la excepción y genera una respuesta formateada.
   *
   * @param exception - La excepción lanzada (puede ser HttpException u otro tipo)
   * @param host - Contexto de ejecución con acceso a la petición y respuesta HTTP
   */
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR; // Default: 500
    let message = 'Error interno del servidor';

    // Si es una HttpException, extraer el código de estado y mensaje
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exResponse = exception.getResponse();
      // El mensaje puede venir como string o como objeto { message: [...] }
      message =
        typeof exResponse === 'string'
          ? exResponse
          : (exResponse as any).message || exception.message;
    }

    // Para errores del servidor (500+), ocultar detalles por seguridad
    // y registrar el error en logs para debugging
    if (status >= 500) {
      console.error('[ERROR]', exception);
      message = 'Error interno del servidor';
    }

    // Enviar respuesta formateada al frontend
    response.status(status).json({
      statusCode: status,
      message: Array.isArray(message) ? message : [message], // Siempre enviar como array
      timestamp: new Date().toISOString(),
    });
  }
}
