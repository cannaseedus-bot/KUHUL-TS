#version 300 es
// Generated TSSL: pi_phase_compute; fragment compute emulation
precision highp float;
precision highp int;
uniform float phase;
uniform uint tick;
uniform uint resolution;
uniform uint tssl_output_width;
uniform highp sampler2D tex_input_values;
float read_input_values(uint i) { uint w = uint(textureSize(tex_input_values, 0).x); return texelFetch(tex_input_values, ivec2(int(i % w), int(i / w)), 0).r; }
layout(location=0) out vec4 out_phase_values;
layout(location=1) out uvec4 out_binary_maps;
layout(location=2) out vec4 out_entropy_values;
void main() {
uint tssl_row = uint(gl_FragCoord.y) * tssl_output_width + uint(gl_FragCoord.x);
uint idx = tssl_row;
if (idx >= resolution) { return; }
float phase_offset = float(idx) / float(resolution);
float current_phase = phase + phase_offset;
float angle = current_phase * 6.283185307179586;
uint pi_digit = uint(current_phase * 1000.0) % 10u;
out_phase_values = vec4(read_input_values(uint(idx)) + sin(angle) * 0.001, 0, 0, 1);
out_binary_maps = uvec4((pi_digit & 1u) | ((uint(tick) & 255u) << 8u), 0, 0, 1);
out_entropy_values = vec4(abs(sin(angle * 0.5)), 0, 0, 1);
}
