# Bug log

| # | Complaint(s) | Symptom (what people saw) | Root cause (file, function, why it was wrong) | Fix | Test that proves it |
|---|---|---|---|---|---|
| 1 | C2 | Vijay Nagar's 23:00 Saturday slot was missing. | `src/slots.js`, `openHours()`: late closing hours were not correctly applied when generating slots. | Updated opening-hour logic to use venue late-closing configuration and applicable days. | `test/slots.test.js`: "VN-C1 on a Saturday also has the late 23:00 slot" |
| 2 | C3 | A Thursday 5 PM booking was charged ₹800 instead of ₹1,400. | `src/pricing.js`: peak pricing started at the wrong hour. | Corrected peak pricing to start at 17:00. | `test/pricing.test.js`: peak-hour pricing test |
| 3 | C5 | Indian mobile numbers with the +91 country code were rejected. | `src/phone.js`, `normalisePhone()`: country-code prefixes were not correctly normalized. | Added normalization for +91, 91 and leading 0 formats before validating the 10-digit number. | `test/holds.test.js`: "one phone number may hold at most 2 slots at a time, however it is written"; `test/my-rules.test.js`: "a 12-digit phone number starting with 91 is accepted" |
| 4 | — | Special-date surcharge could be missed. | `src/pricing.js`: special dates are objects, but the check treated them as plain date strings. | Compare each special-date object's `date` field with the requested date. | `test/pricing.test.js`: special-date pricing test |
| 5 | — | Slot notice validation could vary with the machine's local timezone. | `src/slots.js`, `slotStartMs()`: local JavaScript date construction was used instead of the IST helper. | Use `istMs()` to calculate slot start time consistently in IST. | `test/holds.test.js`: minimum booking notice test |
| 6 | — | Expired holds could continue appearing as held in the slot grid. | `src/slots.js`, `gridFor()`: active holds were queried without checking their expiry time. | Exclude active holds whose expiry time has passed. | `test/holds.test.js`: "when a hold expires, the slot is free again" |
| 7 | — | Concurrent booking requests could attempt to reserve the same slot. | `src/holds.js`, `createHold()`: hold creation needed transaction-level serialization to avoid race conditions. | Use SQLite `BEGIN IMMEDIATE` transactions and commit or roll back the operation. | `test/holds.test.js`: "twenty people press Hold on the same slot at the same moment: exactly one wins" |
| 8 | — | The database did not independently prevent duplicate confirmed bookings for one slot. | Database schema lacked a unique constraint/index on confirmed booking slot IDs. | Added a unique index on `bookings(slot_id)` in migration 002. | `test/holds.test.js`: concurrent booking test |
| 9 | — | Prices displayed in rupees could be incorrect when converting paise. | `public/format.js`, `formatRupees()`: paise were not converted and formatted correctly. | Divide paise into rupees and remaining paise, then format using the Indian number format. | `test/format.test.js`: rupee formatting tests |

## The migration I added

**File:** `db/migrations/002_prevent_double_booking.sql`

**What it creates:** A unique index named `bookings_one_per_slot` on the `bookings(slot_id)` column.

**Why it is needed:** A JavaScript check alone cannot guarantee that two concurrent requests will not both pass the availability check before either inserts a booking. The database-level unique index provides the final protection against duplicate confirmed bookings.

## Replay results

- **Self-check day 2026-11-28:** `fingerprint 43ce276db1`
- **Proof day 2026-12-05:** `fingerprint c81cc53bd3`

## One thing I learned

I learned that fixing a booking engine requires more than correcting the visible problem. I need to understand the business rules, handle edge cases such as timezones and expired holds, and use database transactions and constraints to protect data during concurrent requests. Automated tests and replay testing help verify that fixes work without breaking existing functionality.