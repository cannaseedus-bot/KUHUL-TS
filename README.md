# @kuhul/ts — KUHUL π runtime for TypeScript

**Deterministic phase execution, fold-to-fold typed state, a 256-opcode virtual machine, and multi-backend compute (CPU / D3D11 / WebGL2 / WebGPU / OpenCL / Hybrid).**

[![npm](https://img.shields.io/npm/v/@kuhul/ts.svg)](https://www.npmjs.com/package/@kuhul/ts)

`@kuhul/ts` is the **computational chassis** of the KUHUL stack. It executes KUHUL's six phases
(Pop · Wo · Yax · Sek · Ch'en · Xul) in pinned algebraic order, hands typed state between folds
through a hash-chained StateBridge, and lowers admitted operations to SCXQ2 IR across hardware
backends. It does **not** define the language that drives it — the language contracts (Rule JSONL
parser/compiler/generator EBNFs) and the Bot pipeline live in the
[KNUMATIC repository](https://github.com/cannaseedus-bot/KNUMATIC).

## Quick start

```bash
npm install       # deps: chalk, commander
npm test          # kernel + phase tests
npm run example   # kernel example
```

## What the package contains

| Component | Module | Purpose |
|---|---|---|
| Phase system | `dist/phases/` | KUHUL π phases as monadic computations: Pop, Wo, Yax, Sek, Ch'en, Xul (each with enter/execute/exit) |
| PhaseRunner | `dist/phases/PhaseRunner.js` | Deterministic glyph sequencer — execution order pinned algebraically: SEK → Wo → Ch'en → Yax → Pop → Xul. `executeGlyph(glyph, args)`, `executeSequence(GlyphCall[])`, hash chain + frame stats |
| PhaseRegistry | `dist/phases/index.js` | Singleton registration — the binding point for semantic keys that dispatch to glyphs |
| StateBridge | `dist/phases/StateBridge.js` | **Fold N → N+1 state handoff**: τ-binding persistence (`Map<string, any[]>`), hash-chain continuity verification, artifact `sealHash` verification, world snapshots, `replayFromFold` / `getWorldAtFold` / `exportState` / `importState` |
| Ch'en (collapse) | `dist/phases/Chen.js` | Collapses computation into a sealed `FoldArtifact { foldId, timestamp, stateHash, previousHash, deltas[], τSnapshot, worldSnapshot, sealHash }` and emits `StateDelta[]` |
| Kernel / GraphIR | `dist/kernel`, `dist/graph_ir` | Kernel execution model and graph intermediate representation |
| SCXQ2 IR + VM | `dist/scxq2`, [OPCODES.md](OPCODES.md) | 256-opcode instruction set (control, stack, arithmetic, tensor, geometric, memory, compare, glyphs, cognitive, quantum, storage/compression) compiled to WGSL / HLSL / OpenCL / GLSL / WASM |
| Compute lanes | `dist/compute/` | D3D11, WebGL2, WebGPU, OpenCL, vector shaders, HybridComputeBridge, BinaryLane |
| **Key Grammar Engine** | `dist/key-grammar/index.js` | The language/semantic-resolution layer over the chassis (see below) |

> π never knows about GPU APIs. π produces SCXQ2 IR only; backend compilers lower it per lane.

## Fold lifecycle — how state actually moves

```
Fold N
  [Sek]    operations run on ctx.π / ctx.τ / ctx.world
  [Ch'en]  collapse → FoldArtifact {
             foldId, timestamp, stateHash, previousHash, deltas[], τSnapshot, worldSnapshot, sealHash }
           sealHash = ctx.hashState({ ...artifact fields..., sealHash: undefined })
  [StateBridge.transferState(artifact, ctx)]
           verifies artifact hash + chain continuity
           restores τSnapshot into next ctx.τ, appends to τPersistence history
           pushes stateHash onto the hash chain
Fold N+1
  [Wo]     continues with the transferred typed state
```

State is hash-chained and replayable: `replayFromFold(n)` restores world + τ at fold n with the
chain truncated to that point; `exportState()/importState()` round-trips the bridge to cold storage.

## Key Grammar Engine (new)

The language/semantic-resolution layer that connects **keyed rules** to this compute chassis —
replacing ELIZA's string memory with typed accumulators over the StateBridge.

```js
import { KeyGrammarAccumulator, SemanticKeyRegistry } from '@kuhul/ts/key-grammar/index.js';

const acc = new KeyGrammarAccumulator({});
const r = await acc.accumulate('accumulate', [1, 2, 3, 4], 'add', 0);
// r.result                → [1, 3, 6, 10]      typed intermediate states (never stringified)
// r.result_type           → 'array<number>'
// r.subsequent_reduction  → 20                 Reduce add 0 folded over the accumulated states
// r.string_coercion       → false

acc.restore('accumulate');                          // as_is: addressable recall across folds
await acc.verifyReplayEquivalence('accumulate');    // export/import round-trip + replay equivalence
```

Relation primitives drive classification composition:

- `as_is` — evidence consumed with provenance retained (never re-derived)
- `is_a` — transitive classification; missing coverage resolves **UNRESOLVED** (never false/zero)
- `a_b` — measured pair edges (`player a_b opponent_resource`, `teammate a_b efficiency_delta`)

Classification projections (e.g. HERO-PROFILE) compose these semantics above the WINNER-style
evidence graph; downstream consumers (Underdog, Crazy Meter, GameSim) remain research-only until
validated. `market_dependency = false; prediction_authority = false;`

## Relationship to the rest of KUHUL

- **Rule JSONL / JSONML** (Match · Context · Control · Transform · Knowledge layers; parser,
  compiler, generator EBNFs) — defined and CI-verified in the KNUMATIC repo; `@kuhul/ts` consumes
  the contracts and must not develop a conflicting copy (digest-pinned distribution intended).
- **KUHUL Daemon Bot / Micronaut workbench** — public clients. The Daemon stays the communication
  pipeline: `resolve_mode → KeyGrammar.resolve → verify_authority → PhaseRunner.execute → verify → receipt`.
  Models and agents are clients, not runtimes.
- **Workspace pipeline** — `temp/workspace` is the development tree; GitHub is the sync boundary;
  the main installation consumes validated revisions via fetch / fast-forward / reviewed rebase.

## Status

- PhaseRunner, StateBridge (τ-persistence, replay, hash chains), Ch'en fold artifacts: implemented;
  Key Grammar accumulator acceptance (`accumulate → [1,3,6,10] → 20`, no coercion, replay-equivalent) executed.
- Compute lanes: implemented;hardware-execution readiness per lane is not yet verified.
- 256-opcode space: specified in OPCODES.md; per-opcode implementation completeness is not asserted.
- Knowledge-collection runtime bindings and hosted CI/CL distribution: open gates, tracked in the
  KNUMATIC receipts ledger.

## ESM note

`dist` files are ESM with explicit `.js` import specifiers; `package.json` currently lacks a
`"type": "module"` field, so Node reparses with a performance warning. Loading via `file://`
imports is verified working; adding `"type": "module"` is planned with the next packaging pass.
---

## Build Your Own KUHUL Compute Driver

KUHUL is a hardware-independent computational runtime. The `@kuhul/ts` package provides phase
execution, semantic key resolution, typed state accumulation, computational graph representation and
backend integration infrastructure.

KUHUL does not require a specific GPU vendor, native programming language, operating system or
compute API.

Developers may integrate their own computational backends using native executables, shared
libraries, Node.js native addons, WebAssembly modules, local services or remote compute endpoints.

### Driver responsibilities

A compute driver declares its supported operations, numerical formats, kernel representations,
device capabilities and resource limits. It implements the applicable compute interfaces and returns
typed results with execution receipts.

Drivers may implement their own memory management, scheduling, kernel optimization, quantization,
batching and hardware-specific execution strategies.

### Language and execution separation

KUHUL Key Grammar resolves computational expressions independently of the underlying hardware.

TSSL provides lowering for supported kernel representations. SCXQ2 provides binary execution
infrastructure. PhaseRunner manages phase execution, while StateBridge maintains typed
computational continuity across folds.

Custom drivers may consume these representations or provide compatible lowering adapters.

### Compatibility and verification

Drivers are not required to implement every KUHUL operation. Unsupported operations must be
explicitly reported rather than silently approximated.

A driver becomes verified for a particular capability through reproducible acceptance tests against
reference computations. Verification applies to the tested driver version, backend, operation,
numerical representation and execution environment.

The KUHUL project maintains computational contracts and reference implementations. Hardware-specific
integrations may be developed and maintained independently by the community.

**Build the driver your hardware needs. KUHUL provides the language and computational infrastructure
that connects it to the wider runtime.** See [docs/](docs/) — the compute driver SDK.
