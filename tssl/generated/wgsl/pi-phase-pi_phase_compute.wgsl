// Generated WGSL from TSSL shader: pi_phase_compute
// π-phase: 0.401
struct Params {
  phase: f32,
  tick: u32,
  resolution: u32,
}
@group(0) @binding(0) var<uniform> params: Params;

@group(0) @binding(1) var<storage, read> input_values: array<f32>;
@group(0) @binding(2) var<storage, read_write> phase_values: array<f32>;
@group(0) @binding(3) var<storage, read_write> binary_maps: array<u32>;
@group(0) @binding(4) var<storage, read_write> entropy_values: array<f32>;

@compute @workgroup_size(256, 1, 1)
fn cs_main(@builtin(global_invocation_id) global_id: vec3<u32>,
           @builtin(local_invocation_id) local_id: vec3<u32>,
           @builtin(workgroup_id) workgroup_id: vec3<u32>) {
let idx = global_id.x;
if (idx >= params.resolution) { return; }
let phase_offset = f32(idx) / f32(params.resolution);
let current_phase = params.phase + phase_offset;
let angle = current_phase * 6.283185307179586;
let pi_digit = u32(current_phase * 1000.0) % 10u;
phase_values[idx] = input_values[idx] + sin(angle) * 0.001;
binary_maps[idx] = (pi_digit & 1u) | ((u32(params.tick) & 255u) << 8u);
entropy_values[idx] = abs(sin(angle * 0.5));
}
