import { isDatabaseConfigured, pool } from "./index";

export type DatabaseErrorCode =
  | "DB_NOT_CONFIGURED"
  | "DB_UNREACHABLE"
  | "DB_SCHEMA_FAILED";

/** A database problem we can explain to the user instead of a generic 500. */
export class DatabaseUnavailableError extends Error {
  readonly code: DatabaseErrorCode;

  constructor(code: DatabaseErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = "DatabaseUnavailableError";
    this.code = code;
    if (cause !== undefined) {
      (this as Error & { cause?: unknown }).cause = cause;
    }
  }
}

/**
 * Idempotent schema creation. On a fresh database (for example a new Vercel /
 * Neon / Supabase instance where `drizzle-kit push` was never run) the player
 * tables did not exist, which made every login throw `relation "players" does
 * not exist`. Creating them on first use keeps login working everywhere.
 */
const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS players (
    id serial PRIMARY KEY,
    name varchar(100) NOT NULL,
    name_key varchar(120) NOT NULL,
    grade integer NOT NULL DEFAULT 1,
    avatar_id varchar(24) NOT NULL DEFAULT 'boy_1',
    shirt_style varchar(24) NOT NULL DEFAULT 'uniform',
    shirt_color varchar(16) NOT NULL DEFAULT '#EF4444',
    hair_color varchar(16) NOT NULL DEFAULT '#1E293B',
    skin_color varchar(16) NOT NULL DEFAULT '#F4C4A0',
    pants_color varchar(16) NOT NULL DEFAULT '#1D4ED8',
    avatar_configured boolean NOT NULL DEFAULT false,
    current_level integer NOT NULL DEFAULT 1,
    highest_unlocked_level integer NOT NULL DEFAULT 1,
    coins integer NOT NULL DEFAULT 0,
    stars integer NOT NULL DEFAULT 0,
    collected_bonus_coins jsonb NOT NULL DEFAULT '[]'::jsonb,
    last_x real NOT NULL DEFAULT 0,
    last_y real NOT NULL DEFAULT 0,
    last_z real NOT NULL DEFAULT 16,
    sound_muted boolean NOT NULL DEFAULT false,
    music_muted boolean NOT NULL DEFAULT false,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS players_name_key_idx ON players (name_key)`,
  `CREATE INDEX IF NOT EXISTS players_updated_at_idx ON players (updated_at)`,
  `CREATE TABLE IF NOT EXISTS mission_progress (
    id serial PRIMARY KEY,
    player_id integer NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    level integer NOT NULL,
    mission_index integer NOT NULL,
    completed boolean NOT NULL DEFAULT false,
    stars_earned integer NOT NULL DEFAULT 0,
    coins_earned integer NOT NULL DEFAULT 0,
    attempts integer NOT NULL DEFAULT 0,
    best_correct_first_try boolean NOT NULL DEFAULT false,
    completed_at timestamp,
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS mission_progress_unique_idx ON mission_progress (player_id, level, mission_index)`,
  `CREATE INDEX IF NOT EXISTS mission_progress_player_level_idx ON mission_progress (player_id, level)`,
];

const globalForBootstrap = globalThis as typeof globalThis & {
  __sppDbReady?: Promise<void>;
};

function reasonOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

function wrapConnectionError(err: unknown): DatabaseUnavailableError {
  const reason = reasonOf(err);
  return new DatabaseUnavailableError(
    "DB_UNREACHABLE",
    `Database tidak dapat dihubungi atau menolak permintaan: ${reason}`,
    err
  );
}

async function initialise(): Promise<void> {
  if (!isDatabaseConfigured) {
    throw new DatabaseUnavailableError(
      "DB_NOT_CONFIGURED",
      "DATABASE_URL belum diatur di server ini"
    );
  }

  const client = await pool.connect().catch((err: unknown) => {
    throw wrapConnectionError(err);
  });

  try {
    for (const statement of SCHEMA_STATEMENTS) {
      await client.query(statement).catch((err: unknown) => {
        throw new DatabaseUnavailableError(
          "DB_SCHEMA_FAILED",
          `Skema database gagal disiapkan: ${reasonOf(err)}`,
          err
        );
      });
    }
  } finally {
    client.release();
  }
}

/**
 * Call once at the start of every player API route. Resolves quickly after the
 * first successful call in this process. A failure clears the cache so the next
 * request retries (useful while a database is waking up).
 */
export function ensureDatabaseReady(): Promise<void> {
  if (!globalForBootstrap.__sppDbReady) {
    globalForBootstrap.__sppDbReady = initialise().catch((err: unknown) => {
      globalForBootstrap.__sppDbReady = undefined;
      const wrapped =
        err instanceof DatabaseUnavailableError ? err : wrapConnectionError(err);
      // Always log the real cause so it is visible in server / Vercel logs.
      console.error(
        `[db] ensureDatabaseReady gagal (${wrapped.code}):`,
        wrapped.message,
        err
      );
      throw wrapped;
    });
  }
  return globalForBootstrap.__sppDbReady;
}
