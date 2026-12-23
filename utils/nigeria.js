/** Nigeria's 36 states and the Federal Capital Territory, for address forms. */
export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi',
  'Edo', 'Ekiti', 'Enugu', 'FCT Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara',
  'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
];

/** The state in our list that a phone's address lookup names, such as "Lagos State" or "Federal Capital Territory". */
export const matchState = (region) => {
  const text = String(region || '').toLowerCase().replace(/\bstate\b/, '').trim();
  if (!text) return '';
  if (text.includes('federal capital') || text.includes('abuja')) return 'FCT Abuja';
  return NIGERIAN_STATES.find((s) => s.toLowerCase() === text) || '';
};

/**
 * One line the farmer can read and a map can find: "12 Allen Avenue, Ikeja, Lagos State. Landmark: opposite the bank".
 * The landmark comes last, so the part before it still works for map lookups.
 */
export const joinAddress = ({ street, town, state, landmark }) => {
  const place = [street, town, state && (state === 'FCT Abuja' ? 'Abuja, FCT' : `${state} State`)]
    .map((p) => String(p || '').trim())
    .filter(Boolean)
    .join(', ');
  const note = String(landmark || '').trim();
  return note ? `${place}. Landmark: ${note}` : place;
};

/** The part of the address a map can look up, without the landmark. */
export const mapAddress = (fields) => joinAddress({ ...fields, landmark: '' });
