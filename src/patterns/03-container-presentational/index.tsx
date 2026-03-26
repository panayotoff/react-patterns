/**
 * CONTAINER / PRESENTATIONAL PATTERN
 *
 * Split data-fetching/business-logic ("container") from rendering ("presentational").
 * The presentational component is a pure function of its props — easy to test and preview.
 *
 * Note: this predates hooks. Today you'd usually extract a custom hook instead.
 * The pattern is still valuable when the data-fetching logic is complex enough to
 * warrant its own component boundary (e.g., Suspense, error boundaries).
 *
 * When to use:
 *   ✓ You want to render the same UI with different data sources (API, mock, cache)
 *   ✓ You need an error/suspense boundary between fetching and rendering
 *   ✓ Storybook stories — import the presentational component and pass static props
 *
 * When NOT to use:
 *   ✗ Simple pages — a custom hook inside one component is cleaner
 *   ✗ When it forces you to thread many props through layers just to satisfy the split
 *   ✗ As a rule for *every* component — apply where the boundary earns its weight
 */

import { useState, useEffect } from "react";

// ─── Presentational — a pure function of props, no fetching ──────────────────

type User = { name: string; role: string; avatar: string };

function UserCard({ user, loading }: { user: User | null; loading: boolean }) {
  if (loading)
    return <div className="user-card user-card--loading">Loading…</div>;
  if (!user) return <div className="user-card">No user found.</div>;
  return (
    <div className="user-card">
      <div className="user-avatar">{user.avatar}</div>
      <div>
        <strong>{user.name}</strong>
        <div style={{ fontSize: 13, color: "#666" }}>{user.role}</div>
      </div>
    </div>
  );
}

// ─── Container — owns fetching and state, renders the presentational component ─

const MOCK_USERS: Record<string, User> = {
  "1": { name: "Alice", role: "Engineer", avatar: "👩‍💻" },
  "2": { name: "Bob", role: "Designer", avatar: "🧑‍🎨" },
  "3": { name: "Carol", role: "PM", avatar: "👩‍💼" },
};

function UserCardContainer({ userId }: { userId: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    // Simulate network delay
    const t = setTimeout(() => {
      setUser(MOCK_USERS[userId] ?? null);
      setLoading(false);
    }, 600);
    return () => clearTimeout(t);
  }, [userId]);

  // Hands off to the presentational component
  return <UserCard user={user} loading={loading} />;
}

// ─── Demo ─────────────────────────────────────────────────────────────────────

export function ContainerPresentationalDemo() {
  const [userId, setUserId] = useState("1");
  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {Object.keys(MOCK_USERS).map((id) => (
          <button
            key={id}
            className={`btn ${userId === id ? "btn--active" : ""}`}
            onClick={() => setUserId(id)}
          >
            User {id}
          </button>
        ))}
      </div>

      <div className="demo-grid">
        <div className="demo-box">
          <h4>Container (live fetch)</h4>
          <UserCardContainer userId={userId} />
        </div>
        <div className="demo-box">
          <h4>Presentational (static props)</h4>
          <UserCard
            user={{ name: "Static Alice", role: "Always there", avatar: "🌟" }}
            loading={false}
          />
        </div>
      </div>
    </div>
  );
}
