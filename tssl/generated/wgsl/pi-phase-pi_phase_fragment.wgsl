// Generated WGSL from TSSL shader: pi_phase_fragment
// π-phase: 0.501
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

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4<f32> {
let glow = 0.5 + 0.5 * sin(in.phase * 6.283185307179586);
return vec4<f32>(in.color.rgb * glow, in.color.a);
}
