# Static Jury Demo

This branch provides a deterministic jury-facing fallback that does not depend on the live two-laptop runtime.

## What it shows

- Laptop 1 detection and diagnosis evidence
- NATS JetStream cross-laptop handoff identifiers
- Laptop 2 Phase 3 debate contract output
- RL advisory safety invariant
- Laptop 2 Phase 4 Shadow/Sandbox verification evidence
- Business Impact Engine projected financial impact
- Full event lineage and repository evidence map

## Truthfulness

The landing page is explicitly labeled `STATIC_CAPTURED_EVIDENCE`. It aggregates captured outputs from validated runs plus repository-defined engine contract outputs. It does not claim live execution.

## Run

From the repository root:

```powershell
cd ui
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open the local URL printed by Vite. The root route `/` is the static jury dashboard. The previous integrated live UI remains available at `/live`.

## Key files

- `ui/client/src/data/juryStaticData.ts`
- `ui/client/src/pages/JuryDemo.tsx`
- `ui/client/src/App.tsx`
