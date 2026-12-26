import { sqliteTable, text, integer, index, primaryKey } from 'drizzle-orm/sqlite-core';

export const lists = sqliteTable('shared_lists', {
  room: text('room').primaryKey(),
  owner: text('owner').notNull(),
  revision: integer('revision').notNull(),
  contents: text('contents').notNull(),
  expires: integer('expires').notNull()
}, t => [index('shared_lists_expiry').on(t.expires)]);

// Counters never contain a visitor ID, a wish, a search term or a room number.
export const daily = sqliteTable('daily_totals', {
  day: text('day').primaryKey(),
  opens: integer('opens').notNull().default(0),
  browsers: integer('browsers').notNull().default(0),
  newBrowsers: integer('new_browsers').notNull().default(0),
  smallScreens: integer('small_screens').notNull().default(0),
  wishes: integer('wishlist_opens').notNull().default(0),
  routes: integer('route_opens').notNull().default(0),
  maps: integer('map_opens').notNull().default(0)
});

export const presence = sqliteTable('room_presence', {
  token: text('token').primaryKey(),
  room: text('room').notNull(),
  expiry: integer('expiry').notNull()
}, t => [index('presence_expiry').on(t.expiry), index('presence_room').on(t.room)]);

export const archives = sqliteTable('personal_archives', {
  token: text('token').primaryKey(),
  revision: integer('revision').notNull(),
  contents: text('contents').notNull(),
  items: integer('items').notNull(),
  created: text('created').notNull(),
  active: text('active').notNull(),
  saved: integer('saved').notNull()
});
export const snapshots = sqliteTable('archive_history', {
  token: text('token').notNull(),
  revision: integer('revision').notNull(),
  contents: text('contents').notNull(),
  items: integer('items').notNull(),
  day: text('day').notNull(),
  saved: integer('saved').notNull(),
  major: integer('major').notNull()
}, t=>[primaryKey({columns:[t.token,t.revision]})]);
export const archiveErrors = sqliteTable('archive_errors', {
  day: text('day').primaryKey(),
  failures: integer('failures').notNull()
});
