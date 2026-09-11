import axios from 'axios';
import { Platform } from 'react-native';
import { storage } from '../lib/storage';
import { emitLogout } from '../lib/events';

export function getBaseUrl() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `http://${window.location.hostname}:3000`;
  }
  return 'http://localhost:3000';
}

const API_BASE = getBaseUrl();

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  const token = await storage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isHandling401 = false;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 && !isHandling401) {
      isHandling401 = true;
      await storage.deleteItem('token');
      await storage.deleteItem('user');
      emitLogout();
      setTimeout(() => { isHandling401 = false; }, 1000);
    }
    return Promise.reject(error);
  },
);
