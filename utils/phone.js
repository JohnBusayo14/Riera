export const PHONE_EXAMPLE = '0803 123 4567';
export const PHONE_ERROR = `Enter a Nigerian phone number, like ${PHONE_EXAMPLE}.`;

/** 0803 123 4567 or +234 803 123 4567, with or without spaces. */
export const isNigerianPhone = (value) => /^(0|\+?234)\d{10}$/.test(String(value || '').replace(/[\s()-]/g, ''));
