-- Zpětná vazba z appky (tlačítko „Zpětná vazba“ a otázka po dohrání). Kopie jde i jako issue
-- do soukromého repa se zpětnou vazbou (lib/feedback.ts), sem se ukládá vždy.
CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL,                -- chyba | napad | dojem
  message text NOT NULL DEFAULT '',
  rating text,                       -- up | down (odpověď na otázku), jinak NULL
  who text NOT NULL DEFAULT '',      -- nepovinné „Kdo jste“
  od text NOT NULL DEFAULT '',       -- z odkazu ?od=jmeno (cookie)
  url text NOT NULL DEFAULT '',
  version text NOT NULL DEFAULT '',
  user_id text,
  user_email text,
  role text NOT NULL DEFAULT '',
  user_agent text NOT NULL DEFAULT '',
  viewport text NOT NULL DEFAULT '',
  last_error text NOT NULL DEFAULT '',
  context jsonb NOT NULL DEFAULT '{}',
  github_issue_url text
);
