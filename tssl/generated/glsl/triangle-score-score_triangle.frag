#version 300 es
// Generated TSSL: score_triangle; fragment compute emulation
precision highp float;
precision highp int;
uniform uint n_rows;
uniform uint dim;
uniform float alpha;
uniform float beta;
uniform float gamma;
uniform float pad0;
uniform float pad1;
uniform float pad2;
uniform uint tssl_output_width;
uniform highp sampler2D tex_q_triangle;
float read_q_triangle(uint i) { uint w = uint(textureSize(tex_q_triangle, 0).x); return texelFetch(tex_q_triangle, ivec2(int(i % w), int(i / w)), 0).r; }
uniform highp sampler2D tex_patterns;
float read_patterns(uint i) { uint w = uint(textureSize(tex_patterns, 0).x); return texelFetch(tex_patterns, ivec2(int(i % w), int(i / w)), 0).r; }
uniform highp sampler2D tex_categories;
float read_categories(uint i) { uint w = uint(textureSize(tex_categories, 0).x); return texelFetch(tex_categories, ivec2(int(i % w), int(i / w)), 0).r; }
uniform highp sampler2D tex_templates;
float read_templates(uint i) { uint w = uint(textureSize(tex_templates, 0).x); return texelFetch(tex_templates, ivec2(int(i % w), int(i / w)), 0).r; }
uniform highp sampler2D tex_priors;
float read_priors(uint i) { uint w = uint(textureSize(tex_priors, 0).x); return texelFetch(tex_priors, ivec2(int(i % w), int(i / w)), 0).r; }
layout(location=0) out vec4 out_phase_scores;
void main() {
uint tssl_row = uint(gl_FragCoord.y) * tssl_output_width + uint(gl_FragCoord.x);
uint row = tssl_row;
if (row >= n_rows) { return; }
float p = 0.0;
float c = 0.0;
float t = 0.0;
uint base = row * dim;
for (uint d = 0u; d < dim; d++) {
  p += read_q_triangle(uint(d)) * read_patterns(uint(base + d));
  c += read_q_triangle(uint(dim + d)) * read_categories(uint(base + d));
  t += read_q_triangle(uint(2u * dim + d)) * read_templates(uint(base + d));
}
out_phase_scores = vec4((alpha * p + beta * c + gamma * t) * read_priors(uint(row)), 0, 0, 1);
}
