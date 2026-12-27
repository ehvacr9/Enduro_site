-- Optional for riders who joined before the upgrade. No identity or account data.
ALTER TABLE beta_room ADD COLUMN kit TEXT;
ALTER TABLE beta_room_extra ADD COLUMN kit TEXT;
