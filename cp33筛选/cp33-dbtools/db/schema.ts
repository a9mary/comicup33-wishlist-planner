import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

export const lists = sqliteTable('shared_lists', {
  room: text('room').primaryKey(),
  owner: text('owner').notNull(),
  revision: integer('revision').notNull(),
  contents: text('contents').notNull(),
  expires: integer('expires').notNull()
}, t => [index('shared_lists_expiry').on(t.expires)]);
