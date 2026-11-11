-- Sales mirror. No customer names or notes are ever stored here.
CREATE TABLE IF NOT EXISTS orders (
  day    TEXT NOT NULL,      -- YYYY-MM-DD, the stall's local date
  id     TEXT NOT NULL,
  q      INTEGER,            -- queue number
  t      INTEGER,            -- order time, ms since epoch
  type   TEXT,               -- grill | shabu
  spice  TEXT,               -- none | low | mid | high | NULL
  price  INTEGER,            -- food price in baht, without sauce
  sauce  INTEGER,            -- cups, 10 baht each
  pay    TEXT,               -- cash | transfer | gov | NULL (unpaid)
  status TEXT,
  PRIMARY KEY (day, id)
);
