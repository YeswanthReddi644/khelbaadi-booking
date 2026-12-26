-- A slot can have only one confirmed booking.
CREATE UNIQUE INDEX bookings_one_per_slot
ON bookings (slot_id);