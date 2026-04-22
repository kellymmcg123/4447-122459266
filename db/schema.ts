import { integer, sqliteTable, text, real } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  email:        text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  displayName:  text('display_name').notNull(),
  createdAt:    text('created_at').notNull(),
});

export const categories = sqliteTable('categories', {
  id:    integer('id').primaryKey({ autoIncrement: true }),
  name:  text('name').notNull(),
  color: text('color').notNull(),   
  icon:  text('icon').notNull(),    
});

export const trips = sqliteTable('trips', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  userId:      integer('user_id').notNull(),
  name:        text('name').notNull(),
  destination: text('destination').notNull(),
  startDate:   text('start_date').notNull(), 
  endDate:     text('end_date').notNull(),
  notes:       text('notes'),
  createdAt:   text('created_at').notNull(),
});

export const activities = sqliteTable('activities', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  tripId:      integer('trip_id').notNull(),
  categoryId:  integer('category_id').notNull(),
  title:       text('title').notNull(),
  startTime:   text('start_time').notNull(),  
  endTime:     text('end_time').notNull(),    
  count:       integer('count').notNull().default(1),
  notes:       text('notes'),
  completed:   integer('completed').notNull().default(0), 
  createdAt:   text('created_at').notNull(),
});

export const targets = sqliteTable('targets', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  tripId:      integer('trip_id').notNull(),
  categoryId:  integer('category_id'), 
  period:      text('period').notNull(), 
  metric:      text('metric').notNull(), 
  targetValue: real('target_value').notNull(),
  createdAt:   text('created_at').notNull(),
});