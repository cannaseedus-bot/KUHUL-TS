# Build Your Own KUHUL Compute Driver

KUHUL is hardware-independent. Bring the driver your hardware needs — a native executable in C++,
Rust, C# or Zig; a Node.js addon; a shared library; a persistent local compute service; a WASM
module; or a remote compute endpoint. KUHUL provides the language, phase semantics, state model and
compatibility contracts; you own memory management, scheduling, kernel optimization and hardware
strategy.

## Integration transports

| Method | Example |
|---|---|
| STDIN/STDOUT | Portable native worker — stays alive, retains allocated buffers, processes successive dispatches |
| Node.js native addon | In-process integration |
| Shared library | Direct native API bindings |
| Local socket / HTTP | Persistent compute service, remote GPU server |
| WASM | Portable sandboxed computation |

## Lifecycle

1. `discover` — report real devices
2. `capabilities` — declare supported operations/types/kernels
3. Bind into PhaseRunner via the compute-driver contract (drivers are clients of PhaseRunner/StateBridge, not replacements)
4. Per batch: `allocate` → `upload` → `compile` → `dispatch` → `synchronize` → `download` → `verify` → `Accumulate` (StateBridge τ-state)
5. `release` + `receipt`

## Example: limited-GPU strategy (driver-owned)

Buffer pooling and reuse · chunked tensor processing · sparse operations · quantized formats ·
CPU/GPU-hybrid execution · streaming accumulation. The runtime communicates limits, failures and
results — it does not prescribe strategy.

## Example batch flow (`compute.batch`)

```
[Yax driver]  discover_capabilities → Ch'en capabilities
[Yax workload + capabilities]  resolve_batch_plan → Ch'en batches
[K'ayab' batch_execution]  dispatch_next → verify → Accumulate → Ch'en tau_state
[Kumk'u]
[Sek release_resources] → Ch'en execution_receipt
```

## Getting started

1. Copy `drivers/community-cpu/driver.manifest.json`, adjust id/capabilities.
2. Implement the applicable `DRIVER-CONTRACT.md` methods.
3. Run `DRIVER-ACCEPTANCE.md` certification; status applies per (version, backend, operation, representation, environment).