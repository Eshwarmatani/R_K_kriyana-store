import mongoose from 'mongoose';

// Accepts 03001234567, 0300-1234567, +923001234567, 923001234567
export const PK_MOBILE_REGEX = /^(?:\+92|92|0)?3[0-9]{9}$/;

export const normalizePkPhone = (phone = '') => {
  const digits = String(phone).replace(/[\s\-()]/g, '');
  if (digits.startsWith('+92')) return `0${digits.slice(3)}`;
  if (digits.startsWith('92')) return `0${digits.slice(2)}`;
  return digits;
};

export const isValidPkPhone = (phone = '') => {
  const cleaned = String(phone).replace(/[\s\-()]/g, '');
  return PK_MOBILE_REGEX.test(cleaned);
};

export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const slugify = (text = '') =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

export const ORDER_STATUS_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['dispatched', 'cancelled'],
  dispatched: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

export const canTransitionOrderStatus = (currentStatus, nextStatus) => {
  if (currentStatus === nextStatus) return true;
  const allowed = ORDER_STATUS_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
};

export const generateDocNumber = (prefix = 'DOC') => {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}-${y}${m}${d}-${rand}`;
};

export const escapeRegex = (value = '') =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
