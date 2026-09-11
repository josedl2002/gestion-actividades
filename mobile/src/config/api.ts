import { Platform } from 'react-native';

const DEV_API_URL = 'http://localhost:3000';

function getApiUrl(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `http://${window.location.hostname}:3000`;
  }
  return DEV_API_URL;
}

export const API_URL = getApiUrl();
