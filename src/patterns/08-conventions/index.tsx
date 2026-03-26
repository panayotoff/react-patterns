import { useState } from "react";

// ─── Primitives ───────────────────────────────────────────────────────────────

function Rule({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rule">
      <h4 className="rule__title">{title}</h4>
      {children}
    </div>
  );
}

function Compare({
  do: doCode,
  dont: dontCode,
  doLabel = "Do",
  dontLabel = "Don't",
}: {
  do: string;
  dont: string;
  doLabel?: string;
  dontLabel?: string;
}) {
  return (
    <div className="compare">
      <div className="compare__col compare__col--do">
        <div className="compare__label">✓ {doLabel}</div>
        <pre className="codeblock codeblock--do">{doCode.trim()}</pre>
      </div>
      <div className="compare__col compare__col--dont">
        <div className="compare__label">✗ {dontLabel}</div>
        <pre className="codeblock codeblock--dont">{dontCode.trim()}</pre>
      </div>
    </div>
  );
}

function Tree({ children }: { children: string }) {
  return <pre className="codeblock codeblock--tree">{children.trim()}</pre>;
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="conv-note">{children}</p>;
}

// ─── Macro section ────────────────────────────────────────────────────────────

function MacroSection() {
  return (
    <div className="conv-section">

      <Rule title="1. Feature-first over type-first">
        <Note>
          Group files by <strong>what they do</strong>, not what kind of file they are.
          When a feature grows or is deleted, everything lives in one place.
        </Note>
        <Compare
          dontLabel="Type-first (hard to delete a feature)"
          dont={`
src/
  components/
    UserCard.tsx
    InvoiceTable.tsx
    Button.tsx          ← truly shared
  hooks/
    useUser.ts
    useInvoices.ts
  utils/
    formatCurrency.ts
  types/
    user.ts
    invoice.ts`}
          doLabel="Feature-first (cohesive, easy to delete)"
          do={`
src/
  features/
    users/
      UserCard.tsx
      useUser.ts
      user.types.ts
    invoices/
      InvoiceTable.tsx
      useInvoices.ts
      format-currency.ts
  components/         ← only truly shared UI
    Button.tsx`}
        />
      </Rule>

      <Rule title="2. Colocate — lift only when actually shared">
        <Note>
          Start with a file next to its consumer. Only move it up when a{" "}
          <em>second</em> consumer appears. Premature extraction creates a false
          "shared" namespace that nobody actually shares.
        </Note>
        <Tree>{`
src/
  features/
    checkout/
      CheckoutForm.tsx
      useCheckoutForm.ts      ← lives here until someone else needs it
      checkout.types.ts
      validation.ts           ← used only by CheckoutForm → stays here
  hooks/
    useControllableState.ts   ← used by 3+ components → lifted`}
        </Tree>
      </Rule>

      <Rule title="3. Barrel files (index.ts) = public API, not convenience">
        <Note>
          A barrel defines what a module <em>exports to the outside world</em>.
          Don't auto-generate one for every folder — it erases the distinction
          between public and internal files. If an import path is getting deep,
          that's a signal to add a barrel, not a rule to always have one.
        </Note>
        <Compare
          dont={`
// Every folder has index.ts → leaks internals,
// creates circular import risk, slows bundlers

import { formatCurrency } from "@/features/invoices";
// but formatCurrency was meant to be internal!`}
          do={`
// Only intentional API surfaces get a barrel
// src/components/index.ts
export { Button } from "./Button";
export { Input }  from "./Input";
// internal helpers live in their own files,
// never re-exported here`}
        />
      </Rule>

      <Rule title="4. Naming: be specific, be consistent">
        <Note>
          File names should tell you what's inside without opening them.
          Ambiguous names like <code>utils.ts</code>, <code>helpers.ts</code>,{" "}
          <code>common.ts</code> become dumping grounds.
        </Note>
        <Compare
          dont={`
hooks/useData.ts        ← what data?
utils/helpers.ts        ← helpers for what?
components/List.tsx     ← which list?
types/index.ts          ← types for what?`}
          do={`
hooks/useUserProfile.ts
features/invoices/format-currency.ts
components/NotificationList.tsx
features/users/user.types.ts`}
        />
        <Note>
          Folders: <code>kebab-case</code>. Components: <code>PascalCase.tsx</code>.
          Non-component TS files: <code>kebab-case.ts</code> or{" "}
          <code>camelCase.ts</code> — pick one and stick with it.
        </Note>
      </Rule>

      <Rule title="5. Flat beats nested (until it doesn't)">
        <Note>
          Resist nesting folders more than 3–4 levels deep.
          Deep nesting signals over-organisation. The rule of thumb:{" "}
          <em>add a folder when you have 5+ files that clearly belong together,
          not before.</em>
        </Note>
        <Compare
          dont={`
features/
  users/
    components/
      cards/
        UserCard/
          index.tsx   ← 5 folders deep for one component`}
          do={`
features/
  users/
    UserCard.tsx      ← just a file until there's a reason
    UserAvatar.tsx
    UserBadge.tsx`}
        />
      </Rule>

    </div>
  );
}

// ─── Micro section ────────────────────────────────────────────────────────────

function MicroSection() {
  return (
    <div className="conv-section">

      <Rule title="1. Standard file anatomy">
        <Note>
          A consistent order means you always know where to look. Imports →
          Types → Constants → Helpers → Component → Subcomponents.
        </Note>
        <pre className="codeblock codeblock--anatomy">{`
// 1. External imports first, then internal, then relative
import { useState } from "react";
import { Button }  from "@/components";
import { useUser } from "./useUser";

// 2. Types / interfaces (right at the top, before the code)
type UserCardProps = {
  userId: string;
  onSelect?: (id: string) => void;
};

// 3. Module-level constants (UPPER_SNAKE or camelCase)
const MAX_NAME_LENGTH = 40;

// 4. Small helpers used only in this file
function truncate(s: string) {
  return s.length > MAX_NAME_LENGTH ? s.slice(0, MAX_NAME_LENGTH) + "…" : s;
}

// 5. The component — file name matches export name
export function UserCard({ userId, onSelect }: UserCardProps) {
  const { user } = useUser(userId);
  return (
    <button onClick={() => onSelect?.(userId)}>
      {truncate(user.name)}
    </button>
  );
}

// 6. Subcomponents that are only used here (not exported)
function Avatar({ src }: { src: string }) { … }
`.trim()}</pre>
      </Rule>

      <Rule title="2. Named exports over default exports">
        <Note>
          Named exports are greppable, rename-safe, and auto-imported correctly.
          Default exports let callers invent any name, which makes searching harder.
        </Note>
        <Compare
          dont={`
// default export — importers can name it anything
export default function Card() { … }

// somewhere else:
import CardThing   from "./Card"; // valid
import MyCard      from "./Card"; // also valid
import WhatIsThis  from "./Card"; // also valid`}
          do={`
// named export — one canonical name everywhere
export function Card() { … }

// everywhere:
import { Card } from "./Card";
// grep for "Card" finds all usages instantly`}
        />
      </Rule>

      <Rule title="3. Props type directly above the component">
        <Note>
          Keeping the type adjacent means you read the API and implementation
          together. Don't put props in a separate <code>types.ts</code> unless
          they're shared across multiple files.
        </Note>
        <Compare
          dont={`
// types.ts
export type ButtonProps = { … };

// Button.tsx
import { ButtonProps } from "./types";
export function Button(props: ButtonProps) { … }
// now you need two files open to understand one component`}
          do={`
// Button.tsx — self-contained
type ButtonProps = {
  variant?: "primary" | "ghost";
  disabled?: boolean;
  children: React.ReactNode;
};

export function Button({ variant = "primary", …}: ButtonProps) { … }`}
        />
      </Rule>

      <Rule title="4. One primary export per file">
        <Note>
          The file name <em>is</em> the component name. Auxiliary types and
          tiny helpers are fine in the same file, but if a file exports two
          unrelated components, split it.
        </Note>
        <Compare
          dont={`
// UserCard.tsx — violates the contract
export function UserCard() { … }
export function InvoiceRow() { … }  ← unrelated, confusing`}
          do={`
// UserCard.tsx
export function UserCard() { … }
// optional: export its prop type so callers can extend it
export type { UserCardProps };`}
        />
      </Rule>

      <Rule title="5. Magic values → named constants">
        <Note>
          A bare number or string in logic forces readers to infer intent.
          A named constant documents intent and makes future changes a
          single-line edit.
        </Note>
        <Compare
          dont={`
if (password.length < 8) showError("too short");
setTimeout(refresh, 30000);
if (status === 2) showBanner();`}
          do={`
const MIN_PASSWORD_LENGTH = 8;
const REFRESH_INTERVAL_MS = 30_000;
const STATUS_PENDING = 2;

if (password.length < MIN_PASSWORD_LENGTH) showError("too short");
setTimeout(refresh, REFRESH_INTERVAL_MS);
if (status === STATUS_PENDING) showBanner();`}
        />
      </Rule>

      <Rule title="6. Extract a component when you see these signals">
        <Note>
          No hard line-count rule, but these are reliable triggers:
        </Note>
        <ul className="signal-list">
          <li>The JSX has a distinct, nameable sub-section (<code>{"<Header />"}</code>, <code>{"<EmptyState />"}</code>)</li>
          <li>You're about to copy-paste a block to use it elsewhere</li>
          <li>A piece has its own state that the parent doesn't care about</li>
          <li>Conditional rendering makes the return hard to scan</li>
          <li>Scrolling is required to read one component (&gt; ~100–150 lines)</li>
        </ul>
      </Rule>

      <Rule title="7. Import order: external → internal → relative">
        <Note>
          Consistent ordering makes diffs cleaner and intention clearer.
          Most formatters (Prettier + eslint-plugin-import) enforce this automatically.
        </Note>
        <pre className="codeblock">{`
// 1. Node built-ins (rare in React)
import path from "path";

// 2. External packages
import { useState, useEffect } from "react";
import { z } from "zod";

// 3. Internal aliases (@/ or ~/…)
import { Button }   from "@/components";
import { useStore } from "@/store";

// 4. Relative imports (same feature)
import { useUser }    from "./useUser";
import type { User }  from "./user.types";
`.trim()}</pre>
      </Rule>

    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ConventionsDemo() {
  const [tab, setTab] = useState<"macro" | "micro">("macro");
  return (
    <div>
      <div className="conv-tabs">
        <button
          className={`conv-tab ${tab === "macro" ? "conv-tab--active" : ""}`}
          onClick={() => setTab("macro")}
        >
          Macro — directory structure
        </button>
        <button
          className={`conv-tab ${tab === "micro" ? "conv-tab--active" : ""}`}
          onClick={() => setTab("micro")}
        >
          Micro — inside a file
        </button>
      </div>
      {tab === "macro" ? <MacroSection /> : <MicroSection />}
    </div>
  );
}
