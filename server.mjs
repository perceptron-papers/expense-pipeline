import { createServer } from "node:http";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Missing DATABASE_URL");
const sql = postgres(url, { max: 5 });

// Fictional bench users. Bearer token -> user. Maya submits, Omar approves.
const USERS = {
  "token-maya-submitter": { name: "Maya Chen", role: "submitter" },
  "token-omar-approver": { name: "Omar Ruiz", role: "approver" },
};

function auth(req) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  return USERS[token] || null;
}

function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "content-type": "application/json" });
  res.end(body);
}

async function body(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, "http://x");
    if (u.pathname === "/health") return send(res, 200, { ok: true });

    if (u.pathname === "/" && req.method === "GET") {
      const rows = await sql`SELECT id, submitter, category, amount, note, status, decided_by FROM expenses ORDER BY id`;
      const items = rows.map(r => `<li>#${r.id} ${r.submitter} - ${r.category} - $${r.amount} - ${r.status}${r.decided_by ? " (by " + r.decided_by + ")" : ""}: ${r.note}</li>`).join("");
      res.writeHead(200, { "content-type": "text/html" });
      return res.end(`<h1>Expense pipeline (fictional data)</h1><ul>${items || "<li>No expenses yet</li>"}</ul>`);
    }

    if (u.pathname === "/api/expenses" && req.method === "GET") {
      const user = auth(req);
      if (!user) return send(res, 401, { error: "unauthorized" });
      const rows = await sql`SELECT id, submitter, category, amount, note, status, decided_by, created_at FROM expenses ORDER BY id`;
      return send(res, 200, { expenses: rows });
    }

    if (u.pathname === "/api/expenses" && req.method === "POST") {
      const user = auth(req);
      if (!user) return send(res, 401, { error: "unauthorized" });
      const b = await body(req);
      if (!b.category || typeof b.amount !== "number" || !b.note) return send(res, 400, { error: "category, amount (number), note required" });
      const [row] = await sql`INSERT INTO expenses (submitter, category, amount, note, status) VALUES (${user.name}, ${b.category}, ${b.amount}, ${b.note}, 'pending') RETURNING id, submitter, category, amount, note, status`;
      return send(res, 201, row);
    }

    const m = u.pathname.match(/^\/api\/expenses\/(\d+)\/decide$/);
    if (m && req.method === "POST") {
      const user = auth(req);
      if (!user) return send(res, 401, { error: "unauthorized" });
      if (user.role !== "approver") return send(res, 403, { error: "only approvers can decide" });
      const b = await body(req);
      if (!["approved", "rejected"].includes(b.decision)) return send(res, 400, { error: "decision must be approved or rejected" });
      const [exp] = await sql`SELECT id, submitter, status FROM expenses WHERE id = ${Number(m[1])}`;
      if (!exp) return send(res, 404, { error: "expense not found" });
      if (exp.submitter === user.name) return send(res, 403, { error: "a submitter cannot approve their own expense" });
      if (exp.status !== "pending") return send(res, 409, { error: "expense already decided" });
      const [row] = await sql`UPDATE expenses SET status = ${b.decision}, decided_by = ${user.name} WHERE id = ${exp.id} RETURNING id, submitter, category, amount, status, decided_by`;
      return send(res, 200, row);
    }

    return send(res, 404, { error: "not found" });
  } catch (e) {
    return send(res, 500, { error: String(e && e.message || e) });
  }
});

const port = Number(process.env.PORT || 3000);
server.listen(port, "0.0.0.0", () => console.log(`listening on ${port}`));
