// Generated HLSL from TSSL shader: pi_phase_fragment
// π-phase: 0.501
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

float4 PSMain(VSOutput input) : SV_TARGET {
auto glow = 0.5 + 0.5 * sin(input.phase * 6.283185307179586);
return float4(input.color.rgb * glow, input.color.a);
}
