# KUHUL Compute Drivers — Architecture

KUHUL is a hardware-independent computational runtime: the language engine (Key Grammar), phase
execution (PhaseRunner), typed continuity (StateBridge) and lowering (TSSL / SCXQ2) are maintained
here; hardware execution is provided by **compute drivers** that you bring, build or configure.

## Stack position

```
Key Grammar (JSONML · Rule JSONL · AST · typed expressions)
PhaseRunner · StateBridge · GraphIR · SCXQ2 VM
        ↓ compute driver contract (this document)
Compute drivers: CPU · Native executables · Native addons · Shared libraries
                 Vulkan · WebGPU · D3D11 · OpenCL · WebGL2 · Metal · ROCm · CUDA
                 FPGA · WASM · Remote compute · Custom compilers
```

`@kuhul/ts` defines **how the parts communicate** — capabilities, buffers, dispatch,
synchronization, failures and receipts. It does not require a GPU vendor, native language, OS or
compute API, and it does not own your hardware strategy.

## Existing seeds this contract reconciles

| Existing | Role in driver architecture |
|---|---|
| `core/compute-bridge` (`ComputeBridge`) | The routing interface compute drivers implement |
| `HybridComputeBridge` | Lane routing: WebGPU/WebGL2/OpenCL/D3D11 lanes + **binary executable lanes** (`binaryDir`) for atomizer/mesh/linear_fold/micronaut workers — native-executable drivers already exist architecturally |
| TSSL (`tssl/`) | Type/kernel lowering: typed expressions → WGSL/HLSL/GLSL kernels (triangle-score, pi-phase generated) |
| SCXQ2 VM | Binary execution representation (256-opcode space) |

## The contract, in one line

**A driver declares its capabilities; the runtime dispatches only what was declared; every declared
capability is certified through reproducible acceptance; results arrive typed with provenance.**

See: `DRIVER-CONTRACT.md` (interface) · `BUILD-YOUR-OWN-DRIVER.md` (manifest + lifecycle) ·
`DRIVER-ACCEPTANCE.md` (certification suite) · `NATIVE-EXECUTABLES.md` · `BUFFER-MANAGEMENT.md` ·
`TSSL-LOWERING.md` · `SCXQ2-VM.md` · `LANGUAGE-SERVICES.md` (planned extensions).