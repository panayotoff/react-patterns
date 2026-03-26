# React Patterns & Architecture

A living reference app covering 18 React patterns and architectural concepts — from component composition primitives to senior-level system design. Every pattern has an interactive demo and inline source comments explaining the trade-offs.

**Live:** https://panayotoff.github.io/react-patterns/

## Running

```bash
npm install
npm run dev
```

## Patterns

### Component Composition

| # | Pattern | What it solves |
|---|---------|----------------|
| 01 | **Headless Component** | Separate logic from markup. Export a hook; callers own the DOM entirely. Used by Radix, Headless UI, React Aria. |
| 02 | **Compound Components** | Multi-part UI with shared implicit state (Tabs, Accordion, Select). Parent holds state in context; children consume it. |
| 03 | **Container / Presentational** | Split data-fetching from rendering. Presentational component is a pure function of props — easy to test and story. |
| 04 | **Custom Hook Extraction** | Pull stateful logic into a hook. Multiple UIs share the same behavior. The modern successor to Container/Presentational. |
| 05 | **asChild / Slot** | Merge component styles and props onto the caller's element. No wrapper node in the DOM. Used for polymorphic components. |
| 06 | **Render Props** | Component injects internal state via a function-as-child. Still the right tool when the component must physically wrap what it observes. |
| 07 | **Named Slots** | Fixed layout with pluggable regions passed as props (`header={}`, `footer={}`). Omitting a slot hides that region. |

### Conventions & Architecture

| # | Pattern | What it solves |
|---|---------|----------------|
| 08 | **Code Conventions** | Macro: feature-first directories, colocation, barrel files. Micro: file anatomy, named exports, props above component. |
| 09 | **Data Fetching** | `createApiProxy` → adapter functions → `useApi()` → query hooks. Full layered architecture with a mock proxy demo. |
| 10 | **Error Handling** | Typed `AsyncState<T>` discriminated union. `ErrorBoundary` class component. `ErrorBoundary` must wrap `Suspense`, not vice versa. |
| 11 | **Provider Composition** | `composeProviders` flattens nested provider trees. Context splitting keeps display and dispatch consumers independent. |
| 12 | **Component Architecture** | State colocation, children as render escape hatch, decomposition signals. The fastest render is the one that never happens. |
| 13 | **State Management** | `useReducer` for coordinated multi-field transitions. Never store derived values. `useRef` for values that shouldn't trigger renders. |

### System-Level Thinking

| # | Pattern | What it solves |
|---|---------|----------------|
| 14 | **State Architecture** | Seven state categories: Local, Shared, Server, URL, Form, Derived, Persistent. Each has a canonical home and a clear boundary. |
| 15 | **Boundaries** | Module boundaries (public API via `index.ts`). Data boundaries (adapter layer, exhaustive enum mapping). Layer dependency rules. |
| 16 | **Performance as Architecture** | Re-render architecture beats memo. Bundle splitting strategy. Memoisation checklist (when useMemo/useCallback actually help). |
| 17 | **System Design** | Unidirectional data flow, optimistic updates, feature-first modularity, CSR vs SSR trade-offs, interview framework. |
| 18 | **Decision Frameworks** | Four interactive yes/no trees: which hook, should I abstract, which component API, where does async logic live. |

## Data Fetching Architecture

Pattern 09 reflects the layered architecture from a production monorepo:

```
createApiProxy({ basePath })
    ↓  handles URL construction, auth header, ApiProxyError on non-2xx
adapter functions  (proxy, ...args) → DomainType
    ↓  raw API shapes decoded here — snake_case → camelCase, strings → enums/Dates
useApi()
    ↓  binds proxy to adapters via partial application — returns plain Api object
useUsers(api) / useUser(api, id)
    ↓  query hooks receive api as a parameter (explicit dep, testable without context)
Component
```

Key decisions:
- **Query hooks take `api` as a parameter** — not from context internally. Explicit dependency, testable by passing a mock.
- **Exhaustive `Record<ApiEnum, DomainEnum>`** mapping — TypeScript errors if the API adds a new status value.
- **Key factory scoped with package name** — prevents cache collisions in a monorepo sharing one `QueryClient`.

## Decision Trees (pattern 18)

Four interactive frameworks for the most common React decisions:

- **Which hook?** → `useState` · `useReducer` · `useRef` · `useMemo` · `useCallback` · `useContext` · `useEffect`
- **Should I abstract?** → inline · custom hook · component · utility · context
- **Component API** → props · named slots · compound · headless · render props · asChild
- **Async placement** → `useQuery` · `useMutation` · `useEffect` · event handler · derived

## Stack

- React 19, TypeScript, Vite
- `@tanstack/react-query` v5 (pattern 09)
- No other runtime dependencies — all patterns are implemented from scratch
