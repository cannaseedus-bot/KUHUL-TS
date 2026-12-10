# KUHUL Compute Driver Contract v0.1 (proposal)

A compute driver is any executable, addon, library, service or WASM module that satisfies this
contract. KUHUL does not care about the language or hardware used to build it.

## Capability contracts (not assumptions)

| Capability | Purpose | Notes |
|---|---|---|
| `discover` | Detect available devices/runtimes | May find zero devices — report honestly |
| `capabilities` | List supported operations, types, kernel formats | Declared ≠ verified (see certification) |
| `allocate` / `release` | Buffer lifecycle | Idempotent release required |
| `upload` / `download` | Typed data transfer | CPU drivers may execute against host memory (no meaningful upload) |
| `compile` | Prepare supported kernels | TSSL-generated WGSL/HLSL/GLSL or driver-native kernels |
| `dispatch` | Execute a workload | Returns a job/execution identity |
| `synchronize` | Await completion | Must return completed results or a precise failure |
| `verify` | Validate execution results | Shape + numerical type; reference agreement |
| `receipt` | Execution evidence | Driver id, backend, kernel, input digest, tolerance, timestamp |

## Driver manifest (illustrative)

```jsonl
{"@compute_driver":{"id":"community.d3d11","version":"1.0.0","backend":"D3D11.1",
 "transport":"stdio","executable":"./bin/compute-driver.exe",
 "capabilities":["buffer_allocate","buffer_upload","kernel_dispatch","synchronize","buffer_download","buffer_release"],
 "types":["f32","i32","u32"],"kernel_formats":["HLSL"],"operations":["add","mul","reduce","triangle_score"],
 "limits":"discover_at_runtime","fallback":"explicit","authority":"registered_capabilities"}}
```

- `limits: discover_at_runtime` — the DRIVER owns memory strategy (pooling, chunking, streaming,
  quantization, hybrid execution). KUHUL prescribes communication, not implementation.
- `fallback: explicit` — a driver never silently approximates; unsupported operations are reported.
- `authority: registered_capabilities` — dispatch beyond declared capabilities is rejected.

## Reference manifest

`drivers/community-cpu/driver.manifest.json` — a CPU reference driver declaration (kernel: native
WCR/triangle-score evaluation; no device buffers; upload/download = host memory).

## Status vocabulary

| Status | Meaning |
|---|---|
| `DECLARED` | Listed in the manifest |
| `AVAILABLE` | Runtime confirmed reachable |
| `VERIFIED` | Certified via DRIVER-ACCEPTANCE against reference computation |
| `UNSUPPORTED` | Explicitly not implemented |
| `UNRESOLVED` | Not yet interrogated — never treated as zero/false |

Certification applies to (driver version, backend, operation, numerical representation, execution
environment) tuples. `automatic_driver_trust = false`.