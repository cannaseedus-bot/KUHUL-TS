// Generated HLSL from TSSL shader: score_triangle
// π-phase: 3
cbuffer Params : register(b0) {
  uint n_rows;
  uint dim;
  float alpha;
  float beta;
  float gamma;
  float pad0;
  float pad1;
  float pad2;
};

StructuredBuffer<float> q_triangle : register(t0);
StructuredBuffer<float> patterns : register(t1);
StructuredBuffer<float> categories : register(t2);
StructuredBuffer<float> templates : register(t3);
StructuredBuffer<float> priors : register(t4);
RWStructuredBuffer<float> phase_scores : register(u0);

[numthreads(256, 1, 1)]
void CSMain(uint3 global_id : SV_DispatchThreadID,
            uint3 local_id : SV_GroupThreadID,
            uint3 workgroup_id : SV_GroupID) {
uint row = global_id.x;
if (row >= n_rows) { return; }
float p = 0.0;
float c = 0.0;
float t = 0.0;
uint base = row * dim;
for (uint d = 0u; d < dim; d++) {
  p += q_triangle[d] * patterns[base + d];
  c += q_triangle[dim + d] * categories[base + d];
  t += q_triangle[2u * dim + d] * templates[base + d];
}
phase_scores[row] = (alpha * p + beta * c + gamma * t) * priors[row];
}
