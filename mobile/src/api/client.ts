import axios from 'axios';
import { storage } from '../lib/storage';
import { emitLogout } from '../lib/events';
import { API_URL } from '../config/api';

export function getBaseUrl() {
  return API_URL;
}

export const api = axios.create({
  baseURL: API_URL,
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
