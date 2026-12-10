#version 300 es
// Generated TSSL: pi_phase_vertex; vertex
precision highp float;
precision highp int;
uniform float phase;
layout(location=0) in vec3 in_position;
layout(location=1) in vec3 in_normal;
layout(location=2) in vec2 in_uv;
layout(location=3) in vec4 in_color;
layout(location=4) in uint in_phase_data;
out vec2 out_uv;
out vec4 out_color;
out float out_phase;
void main() {
float angle = phase * 6.283185307179586;
vec3 pos = in_position;
pos.z = pos.z + sin(angle + pos.x) * 0.05;
gl_Position = vec4(pos, 1.0);
out_uv = in_uv;
out_color = vec4(0.5 + 0.5 * sin(angle), 0.25, 0.75, 1.0);
out_phase = phase;
}
