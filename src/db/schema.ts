import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const products = sqliteTable('products', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  code: text('code').unique().notNull(),
  name: text('name').notNull(),
  unit: text('unit').notNull(),
  basePrice: real('base_price').notNull(),
});

export const customers = sqliteTable('customers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  phone: text('phone'),
  note: text('note'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const transactions = sqliteTable('transactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  customerId: integer('customer_id').references(() => customers.id).notNull(),
  date: text('date').notNull(),
  type: text('type', { enum: ['DEBT', 'PAYMENT'] }).notNull(),
  productId: integer('product_id').references(() => products.id),
  quantity: real('quantity'),
  unitPrice: real('unit_price'),
  totalAmount: real('total_amount').notNull(),
  note: text('note'),
});
