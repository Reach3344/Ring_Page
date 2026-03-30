import {
  getUserScopedLocalStorageItem,
  removeUserScopedLocalStorageItem,
  setUserScopedLocalStorageItem,
} from './userStorage';

export const RELATIONSHIP_DAYS_STORAGE_KEY = 'relationship_days_together';
export const RELATIONSHIP_ESTABLISHED_AT_STORAGE_KEY = 'relationship_established_at';
export const RELATIONSHIP_DAYS_UPDATED_EVENT = 'bondkeeper:relationship-days-updated';

function padDatePart(value: number) {
  return String(value).padStart(2, '0');
}

export function normalizeRelationshipDate(value: unknown): string | null {
  if (!value) return null;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return `${value.getFullYear()}-${padDatePart(value.getMonth() + 1)}-${padDatePart(value.getDate())}`;
  }

  const rawValue = String(value).trim();
  if (!rawValue) return null;

  const dateMatch = rawValue.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (dateMatch) {
    return `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
  }

  const parsedDate = new Date(rawValue);
  if (Number.isNaN(parsedDate.getTime())) return null;

  return `${parsedDate.getFullYear()}-${padDatePart(parsedDate.getMonth() + 1)}-${padDatePart(parsedDate.getDate())}`;
}

export function calculateRelationshipDays(value: unknown, now = new Date()) {
  const normalizedDate = normalizeRelationshipDate(value);
  if (!normalizedDate) return 0;

  const [year, month, day] = normalizedDate.split('-').map(Number);
  const startDate = new Date(year, month - 1, day);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today.getTime() - startDate.getTime();

  return diffMs > 0 ? Math.floor(diffMs / (1000 * 60 * 60 * 24)) : 0;
}

export function formatRelationshipDaysLabel(value: unknown) {
  const daysTogether = calculateRelationshipDays(value);
  return `${daysTogether} day${daysTogether === 1 ? '' : 's'} together`;
}

export function readPersistedRelationshipDays() {
  try {
    const rawValue = getUserScopedLocalStorageItem(RELATIONSHIP_DAYS_STORAGE_KEY);
    const parsedValue = Number(rawValue);
    return Number.isFinite(parsedValue) && parsedValue >= 0 ? Math.floor(parsedValue) : 0;
  } catch {
    return 0;
  }
}

export function readPersistedRelationshipEstablishedAt() {
  try {
    return normalizeRelationshipDate(getUserScopedLocalStorageItem(RELATIONSHIP_ESTABLISHED_AT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function persistRelationshipProgress(days: number, establishedAt?: unknown) {
  const normalizedDays = Number.isFinite(days) && days >= 0 ? Math.floor(days) : 0;
  const normalizedEstablishedAt = normalizeRelationshipDate(establishedAt);

  setUserScopedLocalStorageItem(RELATIONSHIP_DAYS_STORAGE_KEY, String(normalizedDays));
  if (normalizedEstablishedAt) {
    setUserScopedLocalStorageItem(RELATIONSHIP_ESTABLISHED_AT_STORAGE_KEY, normalizedEstablishedAt);
  } else {
    removeUserScopedLocalStorageItem(RELATIONSHIP_ESTABLISHED_AT_STORAGE_KEY);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(RELATIONSHIP_DAYS_UPDATED_EVENT));
  }
}
