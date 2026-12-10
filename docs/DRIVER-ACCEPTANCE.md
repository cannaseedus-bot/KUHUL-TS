# KUHUL Driver Certification Suite (v0.1 proposal)

Every community driver runs the same acceptance suite. Statuses: `DECLARED`/`AVAILABLE`/`VERIFIED`/
`UNSUPPORTED`/`UNRESOLVED` — never silently approximated, never auto-trusted.

| Test | Requirement |
|---|---|
| Discovery | Reports actual capabilities |
| Buffer lifecycle | Allocation and release correct; release idempotent |
| Bounds | Invalid dispatches rejected |
| Numerical equivalence | Agrees with reference computation within declared tolerance |
| Typed results | Shape and numerical type preserved |
| Accumulation | Results survive fold transitions (StateBridge) |
| Failure handling | Errors reported without fabricating results |
| Resource exhaustion | Insufficient memory handled safely |
| Synchronization | Completed results returned |
| Provenance | Driver, backend, kernel identified in receipts |
| Replay | Declares and verifies supported replay semantics |

## Compatibility matrix (initial)

| Operation | CPU reference | WebGPU | WebGL2 | OpenCL | D3D11 | Binary native |
|---|---|---|---|---|---|---|
| add/mul/reduce | VERIFIED (reference) | DECLARED | DECLARED | DECLARED | DECLARED | DECLARED |
| triangle_score (W·C·R) | VERIFIED | DECLARED | DECLARED | DECLARED | DECLARED | DECLARED |
| tensor ops (TENSOR_*) | UNSUPPORTED | DECLARED | DECLARED | DECLARED | DECLARED | UNSUPPORTED |
| matmul | DECLARED | DECLARED | DECLARED | DECLARED | DECLARED | DECLARED |

(DECLARED rows = implementation presence per lane code; each must graduate to VERIFIED through this
suite against the CPU reference within declared tolerance. Hardware equivalence is an open gate.)