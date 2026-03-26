/**
 * COMPOUND COMPONENT PATTERN
 *
 * A parent component owns shared state; named children consume it via context.
 * Callers compose the pieces in any order without passing props through layers.
 *
 * When to use:
 *   ✓ Multi-part UI where pieces need shared, implicit state (Tabs, Accordion, Select)
 *   ✓ Callers need layout flexibility — they decide where each piece goes
 *   ✓ You want an expressive, declarative API (<Tabs.Trigger> reads better than tabIndex={0})
 *
 * When NOT to use:
 *   ✗ Simple components where one or two props would do
 *   ✗ When the sub-parts always appear in the same fixed layout — just hardcode it
 *   ✗ Deep nesting across files makes the implicit context dependency hard to trace
 */

import { createContext, useContext, useState } from "react";

// ─── Context shared between all sub-components ───────────────────────────────

type TabsCtx = {
  active: string;
  setActive: (v: string) => void;
};

const TabsContext = createContext<TabsCtx | null>(null);

function useTabs() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("Must be used inside <Tabs>");
  return ctx;
}

// ─── Compound components ──────────────────────────────────────────────────────

function Tabs({
  defaultValue,
  children,
}: {
  defaultValue: string;
  children: React.ReactNode;
}) {
  const [active, setActive] = useState(defaultValue);
  return (
    <TabsContext.Provider value={{ active, setActive }}>
      <div>{children}</div>
    </TabsContext.Provider>
  );
}

Tabs.List = function TabsList({ children }: { children: React.ReactNode }) {
  return <div className="tabs-list">{children}</div>;
};

Tabs.Trigger = function TabsTrigger({
  value,
  children,
}: {
  value: string;
  children: React.ReactNode;
}) {
  const { active, setActive } = useTabs();
  return (
    <button
      className={`tabs-trigger ${active === value ? "tabs-trigger--active" : ""}`}
      onClick={() => setActive(value)}
    >
      {children}
    </button>
  );
};

Tabs.Panel = function TabsPanel({
  value,
  children,
}: {
  value: string;
  children: React.ReactNode;
}) {
  const { active } = useTabs();
  if (active !== value) return null;
  return <div className="tabs-panel">{children}</div>;
};

// ─── Demo ─────────────────────────────────────────────────────────────────────

export function CompoundDemo() {
  return (
    <Tabs defaultValue="apple">
      <Tabs.List>
        <Tabs.Trigger value="apple">Apple</Tabs.Trigger>
        <Tabs.Trigger value="banana">Banana</Tabs.Trigger>
        <Tabs.Trigger value="cherry">Cherry</Tabs.Trigger>
      </Tabs.List>

      <Tabs.Panel value="apple">
        <p className="callout">
          Apples are a great source of fiber. Each piece owns no state — the
          parent <code>&lt;Tabs&gt;</code> does.
        </p>
      </Tabs.Panel>
      <Tabs.Panel value="banana">
        <p className="callout">
          Bananas are rich in potassium. Notice the caller controls the order of
          <code>&lt;Tabs.List&gt;</code> and <code>&lt;Tabs.Panel&gt;</code>.
        </p>
      </Tabs.Panel>
      <Tabs.Panel value="cherry">
        <p className="callout">
          Cherries contain antioxidants. You could add panels after the list, or
          interleave them — the context makes order irrelevant.
        </p>
      </Tabs.Panel>
    </Tabs>
  );
}
