import { useState } from "react";
import { HeadlessDemo } from "./patterns/01-headless";
import { CompoundDemo } from "./patterns/02-compound";
import { ContainerPresentationalDemo } from "./patterns/03-container-presentational";
import { CustomHookDemo } from "./patterns/04-custom-hook";
import { AsChildDemo } from "./patterns/05-as-child";
import { RenderPropsDemo } from "./patterns/06-render-props";
import { SlotsDemo } from "./patterns/07-slots";
import { ConventionsDemo } from "./patterns/08-conventions";
import { DataFetchingDemo } from "./patterns/09-data-fetching";
import { ErrorHandlingDemo } from "./patterns/10-error-handling";
import { ProviderCompositionDemo } from "./patterns/11-provider-composition";
import { ComponentArchitectureDemo } from "./patterns/12-component-architecture";
import { StateManagementDemo } from "./patterns/13-state-management";
import { StateArchitectureDemo } from "./patterns/14-state-architecture";
import { BoundariesDemo } from "./patterns/15-boundaries";
import { PerformanceDemo } from "./patterns/16-performance";
import { SystemDesignDemo } from "./patterns/17-system-design";
import { DecisionFrameworksDemo } from "./patterns/18-decision-frameworks";
import "./App.css";

type Pattern = {
  id: string;
  title: string;
  subtitle: string;
  tldr: string;
  demo: React.ReactNode;
};

const PATTERNS: Pattern[] = [
  {
    id: "headless",
    title: "Headless Component",
    subtitle: "Logic without markup",
    tldr: "Export a hook. Callers bring their own DOM. Used by Radix, Headless UI, React Aria.",
    demo: <HeadlessDemo />,
  },
  {
    id: "compound",
    title: "Compound Components",
    subtitle: "Shared state via context",
    tldr: "Parent owns state; named children consume it via context. Great for Tabs, Accordion, Select.",
    demo: <CompoundDemo />,
  },
  {
    id: "container",
    title: "Container / Presentational",
    subtitle: "Fetch vs. render split",
    tldr: "One component fetches, one renders. Presentational component is a pure function of props.",
    demo: <ContainerPresentationalDemo />,
  },
  {
    id: "custom-hook",
    title: "Custom Hook Extraction",
    subtitle: "Reusable stateful logic",
    tldr: "Pull logic into a hook; multiple UIs share it. The modern successor to Container/Presentational.",
    demo: <CustomHookDemo />,
  },
  {
    id: "as-child",
    title: "asChild / Slot",
    subtitle: "Element type delegation",
    tldr: "Merge component styles and props onto the caller's element. No wrapper node in the DOM.",
    demo: <AsChildDemo />,
  },
  {
    id: "render-props",
    title: "Render Props",
    subtitle: "State injected via function",
    tldr: "Component calls a function-as-child with its internal state. Still unique when wrapping is needed.",
    demo: <RenderPropsDemo />,
  },
  {
    id: "slots",
    title: "Named Slots",
    subtitle: "Pluggable layout regions",
    tldr: "Pass named ReactNodes as props. The host controls layout; callers fill the regions.",
    demo: <SlotsDemo />,
  },
  {
    id: "conventions",
    title: "Code Conventions",
    subtitle: "Macro & micro organisation",
    tldr: "Feature-first directories, colocation, named exports, consistent file anatomy — the rules that compound over time.",
    demo: <ConventionsDemo />,
  },
  {
    id: "data-fetching",
    title: "Data Fetching",
    subtitle: "React Query + ApiProxy + Adapter",
    tldr: "createApiProxy handles transport. Adapters decode raw → domain. useApi() binds them. Query hooks own keys and staleTime.",
    demo: <DataFetchingDemo />,
  },
  {
    id: "error-handling",
    title: "Error Handling",
    subtitle: "Typed async state + boundaries",
    tldr: "Model async status as a discriminated union. Wrap risky subtrees in ErrorBoundary. ErrorBoundary must wrap Suspense — not the other way around.",
    demo: <ErrorHandlingDemo />,
  },
  {
    id: "provider-composition",
    title: "Provider Composition",
    subtitle: "Flatten providers, split contexts",
    tldr: "composeProviders flattens nested provider trees. Split value/dispatch into separate contexts so display and action components re-render independently.",
    demo: <ProviderCompositionDemo />,
  },
  {
    id: "component-architecture",
    title: "Component Architecture",
    subtitle: "Colocation, escape hatches, decomposition",
    tldr: "Keep state as close to its consumer as possible. Pass children as JSX props to shield expensive subtrees from parent re-renders — no memo required.",
    demo: <ComponentArchitectureDemo />,
  },
  {
    id: "state-management",
    title: "State Management",
    subtitle: "useReducer, derived state, useRef",
    tldr: "useReducer for coordinated multi-field transitions. Never store computable values. useRef for values needed in callbacks that shouldn't trigger renders.",
    demo: <StateManagementDemo />,
  },
  {
    id: "state-architecture",
    title: "State Architecture",
    subtitle: "7 categories of state",
    tldr: "Every piece of state belongs to one of seven categories: Local, Shared, Server, URL, Form, Derived, or Persistent. Putting state in the wrong category is the root cause of most state bugs.",
    demo: <StateArchitectureDemo />,
  },
  {
    id: "boundaries",
    title: "Boundaries",
    subtitle: "Module, data, rendering, layer",
    tldr: "A boundary is a contract. Module boundaries define public APIs. Data boundaries keep raw API shapes out of domain code. Rendering boundaries limit blast radius.",
    demo: <BoundariesDemo />,
  },
  {
    id: "performance",
    title: "Performance as Architecture",
    subtitle: "Re-renders, bundles, memoisation",
    tldr: "Most React performance issues are state design issues in disguise. Fix architecture first. The fastest render is the one that never happens.",
    demo: <PerformanceDemo />,
  },
  {
    id: "system-design",
    title: "System Design",
    subtitle: "Data flow, scalability, trade-offs",
    tldr: "Frontend system design: trace data from server to pixel, categorise all state, define module boundaries, name trade-offs explicitly.",
    demo: <SystemDesignDemo />,
  },
  {
    id: "decision-frameworks",
    title: "Decision Frameworks",
    subtitle: "Interactive trees for common choices",
    tldr: "Answer yes/no questions to reach the right tool for the job: which hook, whether to abstract, which component API pattern, and where async logic belongs.",
    demo: <DecisionFrameworksDemo />,
  },
];

export default function App() {
  const [activeId, setActiveId] = useState(PATTERNS[0].id);
  const active = PATTERNS.find((p) => p.id === activeId)!;

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar__title">React Patterns</div>
        <nav>
          {PATTERNS.map((p, i) => (
            <button
              key={p.id}
              className={`sidebar__item ${activeId === p.id ? "sidebar__item--active" : ""}`}
              onClick={() => setActiveId(p.id)}
            >
              <span className="sidebar__num">{String(i + 1).padStart(2, "0")}</span>
              <span className="sidebar__label">{p.title}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="main">
        <header className="pattern-header">
          <div>
            <h1 className="pattern-title">{active.title}</h1>
            <p className="pattern-subtitle">{active.subtitle}</p>
          </div>
        </header>

        <div className="tldr">
          <strong>tl;dr</strong> — {active.tldr}
        </div>

        <section className="demo-section">
          <h3 className="section-label">Interactive Demo</h3>
          {active.demo}
        </section>

        <section className="code-section">
          <h3 className="section-label">Source</h3>
          <p className="hint">
            Open{" "}
            <code>
              src/patterns/{String(PATTERNS.indexOf(active) + 1).padStart(2, "0")}-{active.id}/index.tsx
            </code>{" "}
            — the file has inline comments explaining when to use, when not to
            use, and how the pattern works.
          </p>
        </section>
      </main>
    </div>
  );
}
