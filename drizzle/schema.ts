import { sql } from "drizzle-orm";
import { index, int, json, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";
import { RECORD_TYPES, type FarmRecordData } from "../shared/farmRecords";

/** Core user table backing the Manus OAuth flow. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Workbook-aligned operational rows, scoped to the Manus user who created them. */
export const farmRecords = mysqlTable(
  "farm_records",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerId: int("ownerId").notNull().references(() => users.id, { onDelete: "cascade" }),
    recordType: mysqlEnum("recordType", RECORD_TYPES).notNull(),
    batchId: varchar("batchId", { length: 80 }),
    batchUniqueId: varchar("batchUniqueId", { length: 80 }).generatedAlwaysAs(
      sql`CASE WHEN \`recordType\` = 'batch' THEN \`batchId\` ELSE NULL END`,
    ),
    recordDate: varchar("recordDate", { length: 10 }),
    data: json("data").$type<FarmRecordData>().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("farm_records_owner_type_idx").on(table.ownerId, table.recordType),
    index("farm_records_owner_batch_idx").on(table.ownerId, table.batchId),
    uniqueIndex("farm_records_unique_batch_idx").on(table.ownerId, table.batchUniqueId),
  ],
);

export type FarmRecordRow = typeof farmRecords.$inferSelect;
