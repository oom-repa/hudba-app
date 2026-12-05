-- Uživatelé žijí v neon_auth (Neon Auth); tady jen jejich id jako text.
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE songs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  artist text NOT NULL DEFAULT '',
  key text NOT NULL DEFAULT '',
  capo integer NOT NULL DEFAULT 0,
  tempo integer,
  body_chordpro text NOT NULL DEFAULT '',
  created_by text NOT NULL,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_songs (
  user_id text NOT NULL,
  song_id uuid NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, song_id)
);

CREATE TABLE playlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE playlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id uuid NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
  song_id uuid NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  position integer NOT NULL
);

CREATE TABLE song_notes (
  user_id text NOT NULL,
  song_id uuid NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  note text NOT NULL DEFAULT '',
  PRIMARY KEY (user_id, song_id)
);

-- Live session: řádek čte Neon Realtime (proto primární klíč a žádné RLS).
CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  playlist_id uuid NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
  leader_id text NOT NULL,
  current_song_id uuid REFERENCES songs(id),
  scroll_position real NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
