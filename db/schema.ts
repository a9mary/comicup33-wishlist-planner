import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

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
