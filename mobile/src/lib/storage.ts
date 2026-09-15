import { Platform } from 'react-native';

interface StorageAdapter {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  deleteItem: (key: string) => Promise<void>;
}

const webStorage: StorageAdapter = {
  getItem: async (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: async (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
  deleteItem: async (key) => {
    try {
      localStorage.removeItem(key);
    } catch {}
  },
};

const getAsyncStorage = () => {
  const mod = require('@react-native-async-storage/async-storage');
  return mod.default || mod;
};

const nativeStorage: StorageAdapter = {
  getItem: async (key) => {
    return getAsyncStorage().getItem(key);
  },
  setItem: async (key, value) => {
    return getAsyncStorage().setItem(key, value);
  },
  deleteItem: async (key) => {
    return getAsyncStorage().removeItem(key);
  },
};

export const storage: StorageAdapter =
  Platform.OS === 'web' ? webStorage : nativeStorage;
