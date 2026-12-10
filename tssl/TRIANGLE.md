# Triangle scoring

Source: `tssl/examples/triangle-score.tssl.json`.

Regenerate from the repository root:

```sh
node tssl/tssl-compiler.mjs --only triangle-score.tssl.json
node --test tests/tssl-triangle.test.mjs tests/triangle-score.test.mjs
```

Generated WGSL and HLSL live in `tssl/generated/`. The browser runner imports
the generated WGSL with entry point `cs_main`; native HLSL uses `CSMain`.
Uniforms occupy 32 bytes, with three explicit padding floats. Inputs use
WGSL bindings 1–5 / HLSL t0–t4; output uses binding 6 / u0.

The score is `(alpha*p + beta*c + gamma*t)*prior`, where p/c/t are the three
query-to-row dot products. Workgroups contain 256 threads with a row bounds
check. Phase 3 is descriptor metadata, not a host execution permission.

The PEG contract accepts nested binding objects. The current compiler reads
JSON directly; it does not execute the PEG parser. Lowering tests compare
generated artifacts, not native shader compilation. Browser execution checks
results against a CPU reference and reports fallback on failure.

WebGL2 is now a descriptor target (`webgl2`), generating GLSL ES 3.00 into
`tssl/generated/glsl/`. Compute lowering is a bounded fragment-emulation
subset: scalar f32 input textures, row-local scalar outputs, and one-dimensional
invocation indexing. Unsupported constructs fail lowering. The triangle host
uses RGBA32F output and verifies red-channel scores against the CPU reference.
Fallback order is WebGPU → WebGL2 → CPU, preserving failure reasons.
The π-phase descriptor also emits vertex, fragment, and compute-emulation GLSL;
its compute shader needs three appropriately typed framebuffer attachments.
