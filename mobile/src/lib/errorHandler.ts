type ErrorSeverity = 'error' | 'warning' | 'info' | 'success';

interface ParsedError {
  message: string;
  severity: ErrorSeverity;
  statusCode?: number;
}

const HTTP_MESSAGES: Record<number, { message: string; severity: ErrorSeverity }> = {
  400: { message: 'Solicitud inválida', severity: 'warning' },
  401: { message: 'Sesión expirada. Inicia sesión nuevamente', severity: 'error' },
  403: { message: 'No tienes permisos para esta acción', severity: 'error' },
  404: { message: 'Recurso no encontrado', severity: 'warning' },
  409: { message: 'Conflicto con un recurso existente', severity: 'warning' },
  422: { message: 'Datos inválidos', severity: 'warning' },
  429: { message: 'Demasiadas solicitudes. Intenta más tarde', severity: 'warning' },
  500: { message: 'Error del servidor', severity: 'error' },
  503: { message: 'Servicio no disponible', severity: 'error' },
};

export function extractError(err: any): ParsedError {
  if (!err) {
    return { message: 'Error desconocido', severity: 'error' };
  }

  const status = err.response?.status || err.status;
  const data = err.response?.data;

  if (status === 401) {
    if (data?.message) {
      const msg = Array.isArray(data.message) ? data.message[0] : data.message;
      return { message: msg, severity: 'warning', statusCode: 401 };
    }
    return { ...HTTP_MESSAGES[401], statusCode: 401 };
  }

  if (data?.message) {
    const msg = Array.isArray(data.message) ? data.message[0] : data.message;
    if (status === 403 && msg.includes('estado terminal')) {
      return {
        message: 'Esta actividad está cerrada. Reábrela para editarla.',
        severity: 'warning',
        statusCode: 403,
      };
    }
    return {
      message: msg,
      severity: status >= 500 ? 'error' : 'warning',
      statusCode: status,
    };
  }

  if (status && HTTP_MESSAGES[status]) {
    return { ...HTTP_MESSAGES[status], statusCode: status };
  }

  if (err.message) {
    if (err.message.includes('Network Error') || err.message.includes('ECONNREFUSED')) {
      return { message: 'No hay conexión con el servidor', severity: 'error' };
    }
    if (err.message.includes('timeout')) {
      return { message: 'Tiempo de espera agotado', severity: 'error' };
    }
    return { message: err.message, severity: 'error' };
  }

  return { message: 'Ocurrió un error inesperado', severity: 'error' };
}

export function extractSuccess(message: string): ParsedError {
  return { message, severity: 'success' };
}
