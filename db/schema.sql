-- KPI Sales Calculator cloud persistence (Neon Postgres, region aws-ap-southeast-1 / Singapore)
-- Nama tabel takar_sheets dipertahankan agar kompatibel dengan data live yang sudah ada.
CREATE TABLE IF NOT EXISTS takar_sheets (
  id text PRIMARY KEY,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS takar_sheets_updated_at_idx ON takar_sheets (updated_at DESC);
