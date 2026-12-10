const types = { f32: 'float', u32: 'uint', i32: 'int', 'vec2<f32>': 'vec2', 'vec3<f32>': 'vec3', 'vec4<f32>': 'vec4' };
function type(value) { if (!types[value]) throw new Error(`Unsupported GLSL type ${value}`); return types[value]; }

// Bounded descriptor subset, not a general WGSL parser. Unknown declarations fail closed.
function translate(source, shader) {
  const inferred = new Map();
  let body = source.replace(/\b(?:let|var)\s+(\w+)\s*:\s*(vec[234]<f32>|f32|u32|i32)\s*=/g, (_, name, kind) => `${type(kind)} ${name} =`);
  body = body.replace(/\b(?:let|var)\s+(\w+)\s*=\s*([^;]+);/g, (_, name, expression) => {
    const kind = /^(?:global_id\.|u32\()/.test(expression) ? 'uint' : /^in\.position$/.test(expression) ? 'vec3' : /^(?:f32\(|params\.phase\b|0\.5)/.test(expression) ? 'float' : inferred.get(expression.match(/^\w+/)?.[0]);
    if (!kind) throw new Error(`GLSL requires an explicit type for ${name}`);
    inferred.set(name, kind);
    return `${kind} ${name} = ${expression};`;
  });
  body = body.replace(/\bparams\./g, '').replace(/\bf32\(/g, 'float(').replace(/\bu32\(/g, 'uint(').replace(/\bi32\(/g, 'int(').replace(/vec([234])<f32>\(/g, 'vec$1(');
  if (shader.stage === 'compute') {
    for (const name of Object.keys(shader.inputs || {})) body = body.replace(new RegExp(`\\b${name}\\[([^\\]]+)\\]`, 'g'), `read_${name}(uint($1))`);
    for (const [name, def] of Object.entries(shader.outputs || {})) {
      if (!['f32', 'u32', 'i32'].includes(def.type)) throw new Error('GLSL compute supports scalar output rows only');
      body = body.replace(new RegExp(`\\b${name}\\[(row|idx)\\]\\s*=\\s*([^;]+);`, 'g'), (_, index, expression) => `out_${name} = ${def.type === 'u32' ? 'uvec4' : def.type === 'i32' ? 'ivec4' : 'vec4'}(${expression}, 0, 0, 1);`);
      if (new RegExp(`\\b${name}\\[`).test(body)) throw new Error('GLSL compute only supports one output per invocation');
    }
    body = body.replace(/\bglobal_id\.x\b/g, 'tssl_row');
    if (/\b(global_id|local_id|workgroup_id)\b/.test(body)) throw new Error('Unsupported compute invocation geometry');
  } else {
    body = body.replace(/\bin\./g, 'in_').replace(/\bout\.position\b/g, 'gl_Position').replace(/\bout\./g, 'out_');
    if (shader.stage === 'fragment') body = body.replace(/return\s+([^;]+);/g, 'fragment_color = $1; return;');
  }
  return body;
}

export function generateGLSL(name, shader) {
  const header = `#version 300 es\n// Generated TSSL: ${name}; ${shader.stage === 'compute' ? 'fragment compute emulation' : shader.stage}\nprecision highp float;\nprecision highp int;\n`;
  const uniforms = Object.entries(shader.uniforms || {}).map(([name, kind]) => `uniform ${type(kind)} ${name};`).join('\n');
  let bindings = '', setup = '';
  if (shader.stage === 'compute') {
    bindings = 'uniform uint tssl_output_width;\n';
    for (const [name, def] of Object.entries(shader.inputs || {})) {
      if (def.type !== 'f32') throw new Error('GLSL compute input supports f32 only');
      bindings += `uniform highp sampler2D tex_${name};\nfloat read_${name}(uint i) { uint w = uint(textureSize(tex_${name}, 0).x); return texelFetch(tex_${name}, ivec2(int(i % w), int(i / w)), 0).r; }\n`;
    }
    Object.entries(shader.outputs || {}).forEach(([name, def], index) => { bindings += `layout(location=${index}) out ${def.type === 'u32' ? 'uvec4' : def.type === 'i32' ? 'ivec4' : 'vec4'} out_${name};\n`; });
    setup = 'uint tssl_row = uint(gl_FragCoord.y) * tssl_output_width + uint(gl_FragCoord.x);\n';
  } else if (shader.stage === 'vertex') {
    bindings = 'layout(location=0) in vec3 in_position;\nlayout(location=1) in vec3 in_normal;\nlayout(location=2) in vec2 in_uv;\nlayout(location=3) in vec4 in_color;\nlayout(location=4) in uint in_phase_data;\nout vec2 out_uv;\nout vec4 out_color;\nout float out_phase;\n';
  } else if (shader.stage === 'fragment') {
    bindings = 'in vec2 out_uv;\nin vec4 out_color;\nin float out_phase;\n#define in_uv out_uv\n#define in_color out_color\n#define in_phase out_phase\nlayout(location=0) out vec4 fragment_color;\n';
  } else throw new Error('Unsupported GLSL stage');
  return `${header}${uniforms}\n${bindings}void main() {\n${setup}${translate(shader.kernel, shader)}\n}\n`;
}
