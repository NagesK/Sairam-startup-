CREATE TABLE IF NOT EXISTS startup_rejection_reasons (
  startup_id UUID PRIMARY KEY REFERENCES startups(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  rejected_by UUID,
  rejected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
