// Generated WGSL from TSSL shader: score_triangle
// π-phase: 3
struct Params {
  n_rows: u32,
  dim: u32,
  alpha: f32,
  beta: f32,
  gamma: f32,
  pad0: f32,
  pad1: f32,
  pad2: f32,
}
@group(0) @binding(0) var<uniform> params: Params;

@group(0) @binding(1) var<storage, read> q_triangle: array<f32>;
@group(0) @binding(2) var<storage, read> patterns: array<f32>;
@group(0) @binding(3) var<storage, read> categories: array<f32>;
@group(0) @binding(4) var<storage, read> templates: array<f32>;
@group(0) @binding(5) var<storage, read> priors: array<f32>;
@group(0) @binding(6) var<storage, read_write> phase_scores: array<f32>;

@compute @workgroup_size(256, 1, 1)
fn cs_main(@builtin(global_invocation_id) global_id: vec3<u32>,
           @builtin(local_invocation_id) local_id: vec3<u32>,
           @builtin(workgroup_id) workgroup_id: vec3<u32>) {
let row: u32 = global_id.x;
if (row >= params.n_rows) { return; }
var p: f32 = 0.0;
var c: f32 = 0.0;
var t: f32 = 0.0;
let base: u32 = row * params.dim;
for (var d: u32 = 0u; d < params.dim; d++) {
  p += q_triangle[d] * patterns[base + d];
  c += q_triangle[params.dim + d] * categories[base + d];
  t += q_triangle[2u * params.dim + d] * templates[base + d];
}
phase_scores[row] = (params.alpha * p + params.beta * c + params.gamma * t) * priors[row];
}
