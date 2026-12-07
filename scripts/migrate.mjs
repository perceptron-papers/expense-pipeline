import postgres from "postgres";
const url = process.env.DATABASE_URL;
if (!url) throw new Error("Missing DATABASE_URL");
const sql = postgres(url, { max: 1 });
try {
  await sql`CREATE TABLE IF NOT EXISTS expenses (
    id serial PRIMARY KEY,
    submitter text NOT NULL,
    category text NOT NULL,
    amount numeric(10,2) NOT NULL,
    note text NOT NULL,
    status text NOT NULL DEFAULT 'pending',
    decided_by text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS expense_summary (
    category text PRIMARY KEY,
    approved_total numeric(12,2) NOT NULL,
    approved_count integer NOT NULL,
    computed_at timestamptz NOT NULL DEFAULT now()
  )`;
  console.log("migrate: expenses and expense_summary tables ready");
} finally {
  await sql.end();
}
