# SCXQ2 VM

The virtual machine executes SCXQ2 IR — a 256-opcode space (control flow, stack, arithmetic,
bitwise, tensor, geometric, memory, compare, glyphs KUHUL phases, cognitive, quantum,
storage/compression) — see [OPCODES.md](../OPCODES.md). Compile targets: WGSL/HLSL/OpenCL C/GLSL/WASM.
Fold structure: π-bindings (immutable) + τ-WorldState + Sek operations. Compute drivers dispatch
admitted folds through the driver contract; the VM defines the binary execution representation.