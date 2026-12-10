# TSSL Lowering

TSSL compiles supported typed kernel representations (e.g. `tssl/examples/triangle-score.tssl.json`,
`pi-phase.tssl.json`) into backend kernels: WGSL / HLSL / GLSL (see `tssl/generated/`), with a PEG
parser (`tssl-shader.peg`), lowering manifest and GLSL lowering pass. CPU reference kernels exist in
KNUMATIC (`src/lib/compute/triangleScoreCpu.js`). Rule JSONL `ValueExpr` nodes are NOT yet
auto-lowered to TSSL — that specific compiler binding is open research: supported operations must be
enumerated in the TSSL lowering manifest and certified through the driver acceptance suite.