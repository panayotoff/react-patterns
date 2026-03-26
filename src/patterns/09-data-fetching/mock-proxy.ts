/**
 * Mock ApiProxy for the demo — intercepts paths and returns fake JSON.
 * In real apps this file doesn't exist; tests inject a similar mock.
 */

import type { ApiProxy } from "./proxy";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// In-memory store so mutations persist within a session
let users = [
  { id: "1", full_name: "Alice",  role: "engineer", avatar_emoji: "👩‍💻", status: "active",   joined_at: "2022-03-01T00:00:00Z" },
  { id: "2", full_name: "Bob",    role: "designer",  avatar_emoji: "🧑‍🎨", status: "active",   joined_at: "2022-07-15T00:00:00Z" },
  { id: "3", full_name: "Carol",  role: "pm",        avatar_emoji: "👩‍💼", status: "invited",  joined_at: "2023-01-20T00:00:00Z" },
  { id: "4", full_name: "Dan",    role: "engineer",  avatar_emoji: "👨‍💻", status: "inactive", joined_at: "2021-11-05T00:00:00Z" },
];

function respond(body: unknown, ms = 400): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

export const mockProxy: ApiProxy = async (path, options) => {
  // GET /api/users
  if (path === "/api/users" && (!options?.method || options.method === "GET")) {
    await delay(500);
    return respond({ data: users });
  }

  // GET /api/users/:id
  const detailMatch = path.match(/^\/api\/users\/(\w+)$/);
  if (detailMatch && (!options?.method || options.method === "GET")) {
    await delay(300);
    const user = users.find((u) => u.id === detailMatch[1]);
    if (!user) return new Response(null, { status: 404 });
    return respond({ data: user });
  }

  // PATCH /api/users/:id
  if (detailMatch && options?.method === "PATCH") {
    await delay(350);
    const patch = JSON.parse(options.body as string);
    users = users.map((u) =>
      u.id === detailMatch[1]
        ? { ...u, full_name: patch.full_name ?? u.full_name, role: patch.role ?? u.role }
        : u
    );
    const updated = users.find((u) => u.id === detailMatch[1])!;
    return respond({ data: updated });
  }

  return new Response(null, { status: 404 });
};
