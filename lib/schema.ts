import { boolean, integer, jsonb, pgTable, primaryKey, real, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Zrcadlí migrations/*.sql – tabulky se zakládají migracemi, ne Drizzlem.

export const songs = pgTable("songs", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  artist: text("artist").notNull().default(""),
  key: text("key").notNull().default(""),
  capo: integer("capo").notNull().default(0),
  tempo: integer("tempo"),
  bodyChordpro: text("body_chordpro").notNull().default(""),
  createdBy: text("created_by").notNull(),
  isPublic: boolean("is_public").notNull().default(true),
  /** Repertoár kapely (migrations/004_bands.sql): vidí a upravují ji členové. */
  bandId: uuid("band_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userSongs = pgTable(
  "user_songs",
  {
    userId: text("user_id").notNull(),
    songId: uuid("song_id").notNull(),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.songId] })],
);

export const playlists = pgTable("playlists", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  /** Playlist kapely: upravují ho všichni členové. NULL = osobní playlist. */
  bandId: uuid("band_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const playlistItems = pgTable("playlist_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  playlistId: uuid("playlist_id").notNull(),
  songId: uuid("song_id").notNull(),
  position: integer("position").notNull(),
});

export const songNotes = pgTable(
  "song_notes",
  {
    userId: text("user_id").notNull(),
    songId: uuid("song_id").notNull(),
    note: text("note").notNull().default(""),
  },
  (t) => [primaryKey({ columns: [t.userId, t.songId] })],
);

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  playlistId: uuid("playlist_id").notNull(),
  leaderId: text("leader_id").notNull(),
  currentSongId: uuid("current_song_id"),
  scrollPosition: real("scroll_position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Song = typeof songs.$inferSelect;

/** Kapela jako sdílený prostor (migrations/004_bands.sql). */
export const bands = pgTable("bands", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  inviteCode: text("invite_code").notNull().unique(),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bandMembers = pgTable(
  "band_members",
  {
    bandId: uuid("band_id").notNull(),
    userId: text("user_id").notNull(),
    name: text("name").notNull().default(""),
    role: text("role").notNull().default("member"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.bandId, t.userId] })],
);

/** Uživatel už dostal ukázková data (lib/demo-data.ts). */
export const demoSeeded = pgTable("demo_seeded", {
  userId: text("user_id").primaryKey(),
  seededAt: timestamp("seeded_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Demo účty a jejich user_id v Neon Auth (migrations/005_demo_accounts.sql). */
export const demoAccounts = pgTable("demo_accounts", {
  email: text("email").primaryKey(),
  userId: text("user_id").notNull(),
  role: text("role").notNull(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Zpětná vazba z appky (migrations/003_feedback.sql, lib/feedback.ts). */
export const feedback = pgTable("feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  kind: text("kind").notNull(),
  message: text("message").notNull().default(""),
  rating: text("rating"),
  who: text("who").notNull().default(""),
  od: text("od").notNull().default(""),
  url: text("url").notNull().default(""),
  version: text("version").notNull().default(""),
  userId: text("user_id"),
  userEmail: text("user_email"),
  role: text("role").notNull().default(""),
  userAgent: text("user_agent").notNull().default(""),
  viewport: text("viewport").notNull().default(""),
  lastError: text("last_error").notNull().default(""),
  context: jsonb("context").$type<Record<string, string | number | boolean>>().notNull().default({}),
  githubIssueUrl: text("github_issue_url"),
});
