import postgres from "postgres";
const url = process.env.DATABASE_URL;
if (!url) throw new Error("Missing DATABASE_URL");
const sql = postgres(url, { max: 1 });
try {
  const rows = await sql`
    SELECT category, SUM(amount) AS total, COUNT(*)::int AS n
    FROM expenses WHERE status = 'approved' GROUP BY category ORDER BY category`;
  await sql`DELETE FROM expense_summary`;
  for (const r of rows) {
    await sql`INSERT INTO expense_summary (category, approved_total, approved_count, computed_at)
      VALUES (${r.category}, ${r.total}, ${r.n}, now())`;
  }
  console.log(`summarize: ${rows.length} categories written`);
  for (const r of rows) console.log(`  ${r.category}: $${r.total} across ${r.n} approved expenses`);
} finally {
  await sql.end();
}
