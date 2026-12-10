// Generated HLSL from TSSL shader: pi_phase_compute
// π-phase: 0.401
cbuffer Params : register(b0) {
  float phase;
  uint tick;
  uint resolution;
};

StructuredBuffer<float> input_values : register(t0);
RWStructuredBuffer<float> phase_values : register(u0);
RWStructuredBuffer<uint> binary_maps : register(u1);
RWStructuredBuffer<float> entropy_values : register(u2);

[numthreads(256, 1, 1)]
void CSMain(uint3 global_id : SV_DispatchThreadID,
            uint3 local_id : SV_GroupThreadID,
            uint3 workgroup_id : SV_GroupID) {
auto idx = global_id.x;
if (idx >= resolution) { return; }
auto phase_offset = (float)(idx) / (float)(resolution);
auto current_phase = phase + phase_offset;
auto angle = current_phase * 6.283185307179586;
auto pi_digit = (uint)(current_phase * 1000.0) % 10u;
phase_values[idx] = input_values[idx] + sin(angle) * 0.001;
binary_maps[idx] = (pi_digit & 1u) | (((uint)(tick) & 255u) << 8u);
entropy_values[idx] = abs(sin(angle * 0.5));
}
