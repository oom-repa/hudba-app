-- Kapela jako sdílený prostor: členové, společný repertoár (písničky s band_id) a playlisty (band_id).
-- Osobní poznámky zůstávají osobní (song_notes podle user_id).
CREATE TABLE bands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  invite_code text NOT NULL UNIQUE,  -- pozvánka odkazem /bands/invite/<kód>
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE band_members (
  band_id uuid NOT NULL REFERENCES bands(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  name text NOT NULL DEFAULT '',     -- jméno pro seznam členů (uživatelé žijí v neon_auth)
  role text NOT NULL DEFAULT 'member', -- owner | member
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (band_id, user_id)
);
CREATE INDEX band_members_user_idx ON band_members (user_id);

-- Playlist kapely mohou upravovat všichni členové; osobní playlist má band_id NULL.
ALTER TABLE playlists ADD COLUMN band_id uuid REFERENCES bands(id) ON DELETE CASCADE;
-- Písnička z repertoáru kapely: vidí a upravují ji členové (is_public = false).
ALTER TABLE songs ADD COLUMN band_id uuid REFERENCES bands(id) ON DELETE SET NULL;
