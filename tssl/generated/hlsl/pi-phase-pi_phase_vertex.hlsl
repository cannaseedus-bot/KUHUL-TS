// Generated HLSL from TSSL shader: pi_phase_vertex
// π-phase: 0.351
struct VSInput {
  float3 position : POSITION;
  float3 normal : NORMAL;
  float2 uv : TEXCOORD0;
  float4 color : COLOR;
  uint phase_data : TEXCOORD1;
};

struct VSOutput {
  float4 position : SV_POSITION;
  float2 uv : TEXCOORD0;
  float4 color : COLOR0;
  float phase : TEXCOORD1;
};

cbuffer Params : register(b0) {
  float phase;
};

VSOutput VSMain(VSInput input) {
  VSOutput outp;
auto angle = phase * 6.283185307179586;
auto pos = input.position;
pos.z = pos.z + sin(angle + pos.x) * 0.05;
outp.position = float4(pos, 1.0);
outp.uv = input.uv;
outp.color = float4(0.5 + 0.5 * sin(angle), 0.25, 0.75, 1.0);
outp.phase = phase;
  return outp;
}
