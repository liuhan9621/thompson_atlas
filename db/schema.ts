import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// One immutable proposal per revision. Approval never rewrites the preceding proof record.
export const proposals = sqliteTable("proposals", {
  id: text("id").primaryKey(),
  entry: text("entry").notNull(),
  base: text("base").notNull(),
  payload: text("payload").notNull(),
  submitter: text("submitter").notNull(),
  submitted: integer("submitted").notNull(),
  status: text("status").notNull().default("pending"),
  reviewer: text("reviewer"),
  decision: integer("decision"),
  reason: text("reason"),
}, (t) => [
  index("by_entry").on(t.entry, t.status, t.decision),
  index("by_submitter").on(t.submitter, t.submitted),
]);
export const editors = sqliteTable("editors", {
  email: text("email").primaryKey(),
  granted: integer("granted").notNull(),
});
