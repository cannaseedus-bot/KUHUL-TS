// Generated WGSL from TSSL shader: pi_phase_vertex
// π-phase: 0.351
struct VertexInput {
  @location(0) position: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(3) color: vec4<f32>,
  @location(4) phase_data: u32,
};

struct VertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) color: vec4<f32>,
  @location(2) phase: f32,
};

struct Params {
  phase: f32,
}
@group(0) @binding(0) var<uniform> params: Params;

@vertex
fn vs_main(in: VertexInput) -> VertexOutput {
  var out: VertexOutput;
let angle = params.phase * 6.283185307179586;
var pos = in.position;
pos.z = pos.z + sin(angle + pos.x) * 0.05;
out.position = vec4<f32>(pos, 1.0);
out.uv = in.uv;
out.color = vec4<f32>(0.5 + 0.5 * sin(angle), 0.25, 0.75, 1.0);
out.phase = params.phase;
  return out;
}
