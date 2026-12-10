#version 300 es
// Generated TSSL: pi_phase_fragment; fragment
precision highp float;
precision highp int;
uniform float phase;
in vec2 out_uv;
in vec4 out_color;
in float out_phase;
#define in_uv out_uv
#define in_color out_color
#define in_phase out_phase
layout(location=0) out vec4 fragment_color;
void main() {
float glow = 0.5 + 0.5 * sin(in_phase * 6.283185307179586);
fragment_color = vec4(in_color.rgb * glow, in_color.a); return;
}
