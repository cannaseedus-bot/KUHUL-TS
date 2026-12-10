# SCXQ2 Reconciliation — IR / Binary / VM (CFPC-SCXQ2-DATA-IR)

SCXQ2 is **backend-independent computational representation** (LLVM/MLIR-counterpart), not a
numerical file format. NPY stores arrays; SCXQ2 describes computation. NPY/GGUF/SafeTensors are
optional **data sources** once a typed buffer is resolved — the IR is storage-agnostic.

## Three distinct contracts (shared namespace)

1. **SCXQ2 IR** — instructions, types, constants, functions, globals, π-hashes
   (`dist/scxq2/` — SCXQ2Builder.buildFold(π-bindings, τ-worldState, operations))
2. **SCXQ2 Binary** — serialized instruction/data streams (encode/decode/ratio/stream opcodes 0xF8+; GGUF/DDS-compatible containers)
3. **SCXQ2 VM** — interpretation/execution of supported instructions (256-opcode space, OPCODES.md)

A dense/sparse tensor serialization format may be added as a **data contract** without conflating
storage with execution.

## Documented drift vs current runtime (reconciliation status)

| Original spec statement | Reconciliation |
|---|---|
| `phases/` + `compute/` marked legacy | **Current runtime uses them** — PhaseRunner/StateBridge/lanes are the implemented chassis (populated, not phased out) |
| Only Pop externally callable | Public dispatch = `executeGlyph/executeSequence`; internal phase dispatch is registry-internal — public/internal split acknowledged |
| Backend compiler interface | Aligns with TSSL (`tssl/` lowering) + Compute Driver SDK (`docs/DRIVER-CONTRACT.md`) |
| π-hash example non-cryptographic (32-bit rolling) | Contract requires cryptographic digest — upgrade to SHA-256-based π-hash in the Ch'en/StateBridge seal path (open item) |
| "Identical results across hardware" | Requires numerical equivalence + precision tolerance contracts via the driver certification suite (per-environment tuples) |
| Recovery by repeating Pop | Requires idempotency + committed-state verification (checkpoint/replay primitives exist: replayFromFold/export/import) |

## Verification status (this inventory)

- Tensor opcodes: **DECLARED** (specification + instruction listing; per-opcode execution completeness not asserted)
- IR builder: **IMPLEMENTED** (SCXQ2_IR.d.ts, buildFold example)
- Binary serialization: **DECLARED** (opcodes 0xF8-0xFF; no round-trip test run yet)
- VM execution: **DECLARED** (opcodes + lanes; hardware readiness unverified)
- NPY interop: **not established** (optional future data-source binding via typed buffers)