import {
  pgTable,
  serial,
  varchar,
  integer,
  boolean,
  real,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const players = pgTable(
  "players",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    nameKey: varchar("name_key", { length: 120 }).notNull().unique(),
    grade: integer("grade").notNull().default(1),
    avatarId: varchar("avatar_id", { length: 24 }).notNull().default("boy_1"),
    shirtStyle: varchar("shirt_style", { length: 24 }).notNull().default("uniform"),
    shirtColor: varchar("shirt_color", { length: 16 }).notNull().default("#EF4444"),
    hairColor: varchar("hair_color", { length: 16 }).notNull().default("#1E293B"),
    skinColor: varchar("skin_color", { length: 16 }).notNull().default("#F4C4A0"),
    pantsColor: varchar("pants_color", { length: 16 }).notNull().default("#1D4ED8"),
    avatarConfigured: boolean("avatar_configured").notNull().default(false),
    currentLevel: integer("current_level").notNull().default(1),
    highestUnlockedLevel: integer("highest_unlocked_level").notNull().default(1),
    coins: integer("coins").notNull().default(0),
    stars: integer("stars").notNull().default(0),
    collectedBonusCoins: jsonb("collected_bonus_coins")
      .$type<string[]>()
      .notNull()
      .default([]),
    lastX: real("last_x").notNull().default(0),
    lastY: real("last_y").notNull().default(0),
    lastZ: real("last_z").notNull().default(16),
    soundMuted: boolean("sound_muted").notNull().default(false),
    musicMuted: boolean("music_muted").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("players_name_key_idx").on(table.nameKey),
    index("players_updated_at_idx").on(table.updatedAt),
  ]
);

export const missionProgress = pgTable(
  "mission_progress",
  {
    id: serial("id").primaryKey(),
    playerId: integer("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    level: integer("level").notNull(),
    missionIndex: integer("mission_index").notNull(),
    completed: boolean("completed").notNull().default(false),
    starsEarned: integer("stars_earned").notNull().default(0),
    coinsEarned: integer("coins_earned").notNull().default(0),
    attempts: integer("attempts").notNull().default(0),
    bestCorrectFirstTry: boolean("best_correct_first_try").notNull().default(false),
    completedAt: timestamp("completed_at"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("mission_progress_unique_idx").on(
      table.playerId,
      table.level,
      table.missionIndex
    ),
    index("mission_progress_player_level_idx").on(table.playerId, table.level),
  ]
);

export type PlayerRow = typeof players.$inferSelect;
export type NewPlayerRow = typeof players.$inferInsert;
export type MissionProgressRow = typeof missionProgress.$inferSelect;
