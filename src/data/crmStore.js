import { initialSalesBookings, salesManager } from './salesOperationsData';

export const CRM_STORAGE_KEYS = Object.freeze({
  customers: 'tovoqsoy.operations.customers.v1',
  bookings: 'tovoqsoy.operations.bookings.v1',
  contracts: 'tovoqsoy.operations.contracts.v1',
  payments: 'tovoqsoy.operations.payments.v1',
  debts: 'tovoqsoy.operations.debts.v1',
});

const COLLECTION_CHANGE_EVENT = 'tovoqsoy:crm-collection-change';
const memoryFallback = new Map();
const collectionSchemas = new Map();

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function cloneCollection(value) {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return [];
  }
}

function inferSchema(value) {
  if (Array.isArray(value)) {
    return { type: 'array', item: value.length ? inferSchema(value[0]) : null };
  }
  if (isPlainObject(value)) {
    return {
      type: 'object',
      fields: Object.fromEntries(Object.entries(value).map(([key, fieldValue]) => [key, inferSchema(fieldValue)])),
    };
  }
  if (typeof value === 'number') return { type: 'number' };
  if (typeof value === 'string') return { type: 'string' };
  if (typeof value === 'boolean') return { type: 'boolean' };
  return { type: 'json' };
}

function matchesSchema(value, schema) {
  if (!schema || schema.type === 'json') return true;
  if (schema.type === 'array') {
    return Array.isArray(value)
      && value.every((item) => isPlainObject(item) && (!schema.item || matchesSchema(item, schema.item)));
  }
  if (schema.type === 'object') {
    return isPlainObject(value) && Object.entries(schema.fields).every(([key, fieldSchema]) => (
      Object.hasOwn(value, key) && matchesSchema(value[key], fieldSchema)
    ));
  }
  if (schema.type === 'number') return typeof value === 'number' && Number.isFinite(value);
  return typeof value === schema.type;
}

function readRaw(key) {
  if (memoryFallback.has(key)) return memoryFallback.get(key);
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function notifyCollectionChange(key) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  window.dispatchEvent(new CustomEvent(COLLECTION_CHANGE_EVENT, { detail: { key } }));
}

/**
 * Reads an array collection from localStorage. The fallback also defines the
 * required item schema. Invalid JSON, invalid shapes and unavailable storage
 * return a fresh copy of the fallback instead of breaking the CRM.
 */
export function loadCollection(key, fallback = []) {
  const safeFallback = Array.isArray(fallback) ? fallback : [];
  const schema = inferSchema(safeFallback);
  collectionSchemas.set(key, schema);
  const raw = readRaw(key);
  if (raw === null) return cloneCollection(safeFallback);
  try {
    const parsed = JSON.parse(raw);
    return matchesSchema(parsed, schema) ? parsed : cloneCollection(safeFallback);
  } catch {
    return cloneCollection(safeFallback);
  }
}

/**
 * Validates and saves an array collection. Returns true when localStorage was
 * written; otherwise a session-memory fallback keeps navigation functional and
 * the function returns false. Same-tab subscribers are notified in both cases.
 */
export function saveCollection(key, value) {
  const schema = collectionSchemas.get(key) || inferSchema([]);
  if (!matchesSchema(value, schema)) return false;

  let serialized;
  try {
    serialized = JSON.stringify(value);
    if (typeof serialized !== 'string') return false;
  } catch {
    return false;
  }

  let persisted = false;
  try {
    if (typeof window === 'undefined' || !window.localStorage) throw new Error('Storage unavailable');
    window.localStorage.setItem(key, serialized);
    memoryFallback.delete(key);
    persisted = true;
  } catch {
    memoryFallback.set(key, serialized);
  }
  notifyCollectionChange(key);
  return persisted;
}

/**
 * Subscribes to both cross-tab storage events and same-tab save notifications.
 * The callback should reload the collection with loadCollection.
 */
export function subscribeToCollection(key, callback) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {};
  const handleStorage = (event) => {
    if (event.key !== key && event.key !== null) return;
    if (event.key === null) memoryFallback.clear();
    else memoryFallback.delete(key);
    callback();
  };
  const handleLocalChange = (event) => {
    if (event.detail?.key === key) callback();
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(COLLECTION_CHANGE_EVENT, handleLocalChange);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(COLLECTION_CHANGE_EVENT, handleLocalChange);
  };
}

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function expirationDate() {
  const date = new Date();
  date.setDate(date.getDate() + 3);
  return localDate(date);
}

/**
 * Creates and persists a showroom booking on the shared bookings key.
 * Accepts { apartment, lead }, where apartment.id and lead.name are required;
 * lead.phone and lead.email are optional. Returns the newly created booking.
 */
export function addShowroomBooking({ apartment, lead } = {}) {
  if (!isPlainObject(apartment) || !String(apartment.id || '').trim()) {
    throw new TypeError('Bron uchun xonadon IDsi kerak.');
  }
  if (!isPlainObject(lead) || String(lead.name || '').trim().length < 3) {
    throw new TypeError('Bron uchun mijozning to‘liq ismi kerak.');
  }

  const apartmentId = String(apartment.id).trim();
  const bookings = loadCollection(CRM_STORAGE_KEYS.bookings, initialSalesBookings);
  const today = localDate();
  const duplicate = bookings.find((booking) => (
    booking.apartment === apartmentId
    && booking.status === 'Faol'
    && booking.expiresAt >= today
  ));
  if (duplicate) throw new Error(`${apartmentId} uchun ${duplicate.id} faol broni mavjud.`);

  const nextNumber = Math.max(
    ...bookings.map((booking) => Number(String(booking.id).replace(/\D/g, '')) || 0),
    2608,
  ) + 1;
  const booking = {
    id: `BR-${nextNumber}`,
    customer: String(lead.name).trim(),
    phone: String(lead.phone || '').trim(),
    apartment: apartmentId,
    createdAt: today,
    expiresAt: expirationDate(),
    depositRequired: 25000000,
    depositPaid: 0,
    status: 'Faol',
    manager: salesManager.name,
    note: '3D showroom orqali yaratilgan bron so‘rovi.',
    source: '3D Showroom',
    email: String(lead.email || '').trim(),
  };

  saveCollection(CRM_STORAGE_KEYS.bookings, [booking, ...bookings]);
  return booking;
}
