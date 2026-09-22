const DEV_API_URL = 'http://localhost:3000';

/**
 * URL base de la API.
 * - Dev/local: EXPO_PUBLIC_API_URL o fallback http://localhost:3000
 * - Vercel: EXPO_PUBLIC_API_URL=https://<backend>.vercel.app/api
 */
export const API_URL: string =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL) || DEV_API_URL;
