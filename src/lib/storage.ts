import * as SecureStore from 'expo-secure-store';

interface KeyValueStore {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  delete(key: string): void;
  clearAll(): void;
}

let mmkv: KeyValueStore | null = null;
try {
  // MMKV is a native module. In environments without it (e.g. Expo Go) we
  // gracefully fall back to an in-memory cache; SQLite remains the source of truth.
  const mmkvModule = require('react-native-mmkv') as {
    createMMKV?: (config?: { id?: string }) => KeyValueStore;
  };
  if (typeof mmkvModule.createMMKV === 'function') {
    mmkv = mmkvModule.createMMKV({ id: 'nebula-cache' });
  }
} catch {
  mmkv = null;
}

const memory = new Map<string, string>();

export const cache = {
  get(key: string): string | null {
    try {
      if (mmkv) return mmkv.getString(key) ?? null;
    } catch {
      // ignore native failures
    }
    return memory.get(key) ?? null;
  },
  set(key: string, value: string): void {
    try {
      if (mmkv) {
        mmkv.set(key, value);
        return;
      }
    } catch {
      // ignore native failures
    }
    memory.set(key, value);
  },
  delete(key: string): void {
    try {
      if (mmkv) {
        mmkv.delete(key);
        return;
      }
    } catch {
      // ignore native failures
    }
    memory.delete(key);
  },
  clear(): void {
    try {
      if (mmkv) {
        mmkv.clearAll();
        return;
      }
    } catch {
      // ignore native failures
    }
    memory.clear();
  },
  isPersistent(): boolean {
    return mmkv !== null;
  },
};

const KEY_PREFIX = 'nebula.ai.key.';

function secureKey(provider: string): string {
  return `${KEY_PREFIX}${provider}`;
}

export async function saveApiKey(provider: string, key: string): Promise<void> {
  const trimmed = key.trim();
  if (!trimmed) {
    await deleteApiKey(provider);
    return;
  }
  await SecureStore.setItemAsync(secureKey(provider), trimmed, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function readApiKey(provider: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(secureKey(provider));
  } catch {
    return null;
  }
}

export async function deleteApiKey(provider: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(secureKey(provider));
  } catch {
    // ignore
  }
}

export async function hasApiKey(provider: string): Promise<boolean> {
  const value = await readApiKey(provider);
  return Boolean(value && value.length > 4);
}

export function keyHint(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 4) return '••••';
  return `•••• ${trimmed.slice(-4)}`;
}
