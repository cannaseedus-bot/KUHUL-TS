# TSSL Shader Folder

`build/shaders/tssl/` contains TypeScript Shader Language contracts and
descriptor sources. TSSL is the TypeScript-facing shader authoring layer; this
folder lowers deterministic `.tssl.json` descriptors to backend shader files.

## Layout

- `core.ts` defines the TSSL type contracts, π-phase vector types, and math
  helpers used by TypeScript code.
- `examples/*.tssl.json` contains declarative shader descriptors that mirror the
  `core.ts` contracts without requiring a TypeScript AST dependency.
- `tssl-compiler.mjs` lowers descriptors to WGSL and HLSL.
- `schemas/tssl-shader.xsd` defines the XML form of the descriptor contract.

## Commands

```bash
node build/shaders/tssl/tssl-compiler.mjs
python build/shaders/validate-wgsl-wgpu.py build/shaders/wgsl/tssl
```

Generated files are written to `build/shaders/wgsl/tssl/` and
`build/shaders/hlsl/tssl/`. The lowering report is
`build/shaders/tssl/tssl-lowering-manifest.json`.

## Current Compiler Boundary

The TSSL compiler currently lowers the descriptor form of TSSL. Decorator-heavy
`.ts` shader classes should be treated as authoring/API code until a TypeScript
AST pass is added.
