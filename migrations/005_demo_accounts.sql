-- Demo účty (lib/demo-account.ts): které user_id z Neon Auth patří kterému demo účtu.
-- Zapisuje se při přihlášení demo účtu; podle toho „Přegenerovat demo data“ ví, co smazat.
CREATE TABLE demo_accounts (
  email text PRIMARY KEY,
  user_id text NOT NULL,
  role text NOT NULL,
  last_login_at timestamptz NOT NULL DEFAULT now()
);
