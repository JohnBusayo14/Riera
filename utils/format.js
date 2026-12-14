/** Formatting shared by every screen, so money and dates always read the same. */

/** The app's one currency. Change it here and every amount and price field follows. */
export const CURRENCY = '₦';

/** ₦1,240.50 - comma-grouped, two decimals. */
export const money = (value) => {
  const n = Number(value) || 0;
  const [whole, cents] = Math.abs(n).toFixed(2).split('.');
  return `${n < 0 ? '-' : ''}${CURRENCY}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`;
};

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** ₦1,240 for tight spots. Kobo show only when there are any. */
export const moneyShort = (value) => money(value).replace(/\.00$/, '');

/** An amount that may not have loaded. Never shows zero for money we could not read. */
export const moneyOrBlank = (value) => (value == null ? `${CURRENCY} –` : money(value));

/** 13 Dec 2026 */
export const shortDate = (value) => {
  const d = toDate(value);
  return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : '';
};

/** 14:05 */
export const clock = (value) => {
  const d = toDate(value);
  return d ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '';
};

/** 13 Dec, 14:05 */
export const dateTime = (value) => {
  const d = toDate(value);
  return d ? `${d.getDate()} ${MONTHS[d.getMonth()]}, ${clock(d)}` : '';
};

/** Just now / 12 min ago / 3 h ago / Yesterday / 13 Dec 2026 */
export const timeAgo = (value) => {
  const d = toDate(value);
  if (!d) return '';
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 24 * 60) return `${Math.floor(mins / 60)} h ago`;
  if (mins < 48 * 60) return 'Yesterday';
  return shortDate(d);
};

/** Short, speakable order reference taken from the end of the id. */
export const orderRef = (id) => (id ? `#${String(id).slice(-6).toUpperCase()}` : '');

/** The API mixes camelCase and PascalCase. Reads either. */
export const pick = (obj, key) => {
  if (!obj) return undefined;
  if (obj[key] !== undefined) return obj[key];
  return obj[key.charAt(0).toUpperCase() + key.slice(1)];
};
