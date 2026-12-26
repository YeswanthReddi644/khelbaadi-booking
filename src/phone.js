
// Indian mobile numbers. booking-rules.md section 4.
// Customers type the same number in many ways; we always store 10 digits.

/** Returns the 10-digit mobile number, or null if invalid. */
export function normalisePhone(raw) {
  if (typeof raw !== 'string') return null;

  // Step 1: Remove spaces and hyphens.
  let phone = raw.replace(/[ -]/g, '');

  // Step 2: Remove the country code or leading zero.
  if (phone.startsWith('+91')) {
    phone = phone.slice(3);
  } else if (phone.length === 12 && phone.startsWith('91')) {
    phone = phone.slice(2);
  } else if (phone.length === 11 && phone.startsWith('0')) {
    phone = phone.slice(1);
  }

  // Step 3: Validate the remaining 10-digit number.
  return /^[6-9]\d{9}$/.test(phone) ? phone : null;
}
