import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateGLSL } from './glsl-lowering.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_SOURCE_DIR = path.join(ROOT, "tssl", "examples");
const DEFAULT_WGSL_DIR = path.join(ROOT, "tssl", "generated", "wgsl");
const DEFAULT_HLSL_DIR = path.join(ROOT, "tssl", "generated", "hlsl");
const DEFAULT_MANIFEST = path.join(ROOT, "tssl", "generated", "manifest.json");

const WGSL_TYPES = new Map([
  ["f32", "f32"], ["i32", "i32"], ["u32", "u32"],
  ["vec2<f32>", "vec2<f32>"], ["vec3<f32>", "vec3<f32>"], ["vec4<f32>", "vec4<f32>"]
]);
const HLSL_TYPES = new Map([
  ["f32", "float"], ["i32", "int"], ["u32", "uint"],
  ["vec2<f32>", "float2"], ["vec3<f32>", "float3"], ["vec4<f32>", "float4"]
]);

function parseArgs(argv) {
  const args = {
    sourceDir: DEFAULT_SOURCE_DIR,
    wgslDir: DEFAULT_WGSL_DIR,
    hlslDir: DEFAULT_HLSL_DIR,
    glslDir: path.join(ROOT, 'tssl', 'generated', 'glsl'),
    manifest: DEFAULT_MANIFEST,
    only: null
  };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === "--source-dir") args.sourceDir = path.resolve(argv[++index]);
    else if (arg === "--wgsl-dir") args.wgslDir = path.resolve(argv[++index]);
    else if (arg === "--hlsl-dir") args.hlslDir = path.resolve(argv[++index]);
    else if (arg === "--glsl-dir") args.glslDir = path.resolve(argv[++index]);
    else if (arg === "--manifest") args.manifest = path.resolve(argv[++index]);
    else if (arg === "--only") args.only = argv[++index];
    else if (arg === "--help" || arg === "-h") {
      console.log("usage: node tssl/tssl-compiler.mjs [--source-dir DIR] [--only NAME.tssl.json]");
      process.exit(0);
    }
  }
  return args;
}

function listInputs(sourceDir, only) {
  if (only) return [path.resolve(sourceDir, only)];
  return fs.readdirSync(sourceDir)
    .filter(name => name.endsWith(".tssl.json"))
    .sort((a, b) => a.localeCompare(b))
    .map(name => path.join(sourceDir, name));
}

function wgslType(type) {
  return WGSL_TYPES.get(type) || type || "f32";
}

function hlslType(type) {
  return HLSL_TYPES.get(type) || type || "float";
}

function wgslUniforms(uniforms = {}) {
  const entries = Object.entries(uniforms);
  if (entries.length === 0) return "";
  return `struct Params {\n${entries.map(([name, type]) => `  ${name}: ${wgslType(type)},`).join("\n")}\n}\n@group(0) @binding(0) var<uniform> params: Params;\n\n`;
}

function hlslUniforms(uniforms = {}) {
  const entries = Object.entries(uniforms);
  if (entries.length === 0) return "";
  return `cbuffer Params : register(b0) {\n${entries.map(([name, type]) => `  ${hlslType(type)} ${name};`).join("\n")}\n};\n\n`;
}

function wgslBuffers(shader) {
  const lines = [];
  let binding = Object.keys(shader.uniforms || {}).length > 0 ? 1 : 0;
  for (const [name, def] of Object.entries(shader.inputs || {})) {
    lines.push(`@group(0) @binding(${binding++}) var<storage, read> ${name}: array<${wgslType(def.type)}>;`);
  }
  for (const [name, def] of Object.entries(shader.outputs || {})) {
    lines.push(`@group(0) @binding(${binding++}) var<storage, ${def.access || "read_write"}> ${name}: array<${wgslType(def.type)}>;`);
  }
  return lines.length ? `${lines.join("\n")}\n\n` : "";
}

function hlslBuffers(shader) {
  const lines = [];
  let srv = 0;
  let uav = 0;
  for (const [name, def] of Object.entries(shader.inputs || {})) {
    lines.push(`StructuredBuffer<${hlslType(def.type)}> ${name} : register(t${srv++});`);
  }
  for (const [name, def] of Object.entries(shader.outputs || {})) {
    lines.push(`RWStructuredBuffer<${hlslType(def.type)}> ${name} : register(u${uav++});`);
  }
  return lines.length ? `${lines.join("\n")}\n\n` : "";
}

function wgslIoStructs() {
  return `struct VertexInput {\n  @location(0) position: vec3<f32>,\n  @location(1) normal: vec3<f32>,\n  @location(2) uv: vec2<f32>,\n  @location(3) color: vec4<f32>,\n  @location(4) phase_data: u32,\n};\n\nstruct VertexOutput {\n  @builtin(position) position: vec4<f32>,\n  @location(0) uv: vec2<f32>,\n  @location(1) color: vec4<f32>,\n  @location(2) phase: f32,\n};\n\n`;
}

function generateWGSL(name, shader) {
  const header = `// Generated WGSL from TSSL shader: ${name}\n// π-phase: ${shader.phase ?? 0.351}\n`;
  if (shader.stage === "compute") {
    const wg = shader.workgroup || [1, 1, 1];
    return `${header}${wgslUniforms(shader.uniforms)}${wgslBuffers(shader)}@compute @workgroup_size(${wg[0]}, ${wg[1]}, ${wg[2]})\nfn cs_main(@builtin(global_invocation_id) global_id: vec3<u32>,\n           @builtin(local_invocation_id) local_id: vec3<u32>,\n           @builtin(workgroup_id) workgroup_id: vec3<u32>) {\n${shader.kernel || ""}\n}\n`;
  }
  if (shader.stage === "vertex") {
    return `${header}${wgslIoStructs()}${wgslUniforms(shader.uniforms)}@vertex\nfn vs_main(in: VertexInput) -> VertexOutput {\n  var out: VertexOutput;\n${shader.kernel || "  out.position = vec4<f32>(in.position, 1.0);"}\n  return out;\n}\n`;
  }
  if (shader.stage === "fragment") {
    return `${header}${wgslIoStructs()}${wgslUniforms(shader.uniforms)}@fragment\nfn fs_main(in: VertexOutput) -> @location(0) vec4<f32> {\n${shader.kernel || "  return in.color;"}\n}\n`;
  }
  throw new Error(`Unsupported TSSL shader stage: ${shader.stage}`);
}

function translateHLSLBody(body) {
  return (body || "")
    .replace(/\b(?:let|var)\s+([A-Za-z_]\w*)\s*:\s*(f32|u32|i32)\s*=/g, (_, name, type) => `${hlslType(type)} ${name} =`)
    .replace(/\blet\s+([A-Za-z_]\w*)\s*=/g, "auto $1 =")
    .replace(/\bvar\s+([A-Za-z_]\w*)\s*=/g, "auto $1 =")
    .replace(/\bf32\(/g, "(float)(")
    .replace(/\bu32\(/g, "(uint)(")
    .replace(/\bi32\(/g, "(int)(")
    .replace(/\bparams\./g, "")
    .replace(/vec([234])<f32>\(/g, "float$1(")
    .replace(/\.rgb\b/g, ".rgb")
    .replace(/\.a\b/g, ".a");
}

function hlslIoStructs() {
  return `struct VSInput {\n  float3 position : POSITION;\n  float3 normal : NORMAL;\n  float2 uv : TEXCOORD0;\n  float4 color : COLOR;\n  uint phase_data : TEXCOORD1;\n};\n\nstruct VSOutput {\n  float4 position : SV_POSITION;\n  float2 uv : TEXCOORD0;\n  float4 color : COLOR0;\n  float phase : TEXCOORD1;\n};\n\n`;
}

function generateHLSL(name, shader) {
  const header = `// Generated HLSL from TSSL shader: ${name}\n// π-phase: ${shader.phase ?? 0.351}\n`;
  if (shader.stage === "compute") {
    const wg = shader.workgroup || [1, 1, 1];
    return `${header}${hlslUniforms(shader.uniforms)}${hlslBuffers(shader)}[numthreads(${wg[0]}, ${wg[1]}, ${wg[2]})]\nvoid CSMain(uint3 global_id : SV_DispatchThreadID,\n            uint3 local_id : SV_GroupThreadID,\n            uint3 workgroup_id : SV_GroupID) {\n${translateHLSLBody(shader.kernel)}\n}\n`;
  }
  if (shader.stage === "vertex") {
    return `${header}${hlslIoStructs()}${hlslUniforms(shader.uniforms)}VSOutput VSMain(VSInput input) {\n  VSOutput outp;\n${translateHLSLBody(shader.kernel).replace(/\bin\./g, "input.").replace(/\bout\./g, "outp.")}\n  return outp;\n}\n`;
  }
  if (shader.stage === "fragment") {
    return `${header}${hlslIoStructs()}${hlslUniforms(shader.uniforms)}float4 PSMain(VSOutput input) : SV_TARGET {\n${translateHLSLBody(shader.kernel).replace(/\bin\./g, "input.")}\n}\n`;
  }
  throw new Error(`Unsupported TSSL shader stage: ${shader.stage}`);
}

function compileDocument(inputFile, args) {
  const doc = JSON.parse(fs.readFileSync(inputFile, "utf8"));
  if (doc.language !== "tssl") throw new Error(`Expected language=tssl in ${inputFile}`);
  const fileBase = path.basename(inputFile, ".tssl.json");
  const results = [];
  for (const [name, shader] of Object.entries(doc.shaders || {})) {
    const outputBase = `${fileBase}-${name}`;
    const wgslPath = path.join(args.wgslDir, `${outputBase}.wgsl`);
    const hlslPath = path.join(args.hlslDir, `${outputBase}.hlsl`);
    const glslPath = path.join(args.glslDir, `${outputBase}.${shader.stage === 'vertex' ? 'vert' : 'frag'}`);
    fs.writeFileSync(wgslPath, generateWGSL(name, shader));
    fs.writeFileSync(hlslPath, generateHLSL(name, shader));
    if (doc.targetBackends.includes('webgl2')) fs.writeFileSync(glslPath, generateGLSL(name, shader));
    results.push({
      source: path.relative(ROOT, inputFile).replaceAll("\\", "/"),
      shader: name,
      stage: shader.stage,
      phase: shader.phase ?? null,
      wgsl: path.relative(ROOT, wgslPath).replaceAll("\\", "/"),
      hlsl: path.relative(ROOT, hlslPath).replaceAll("\\", "/"),
      glsl: doc.targetBackends.includes('webgl2') ? path.relative(ROOT, glslPath).replaceAll('\\', '/') : null,
      status: "ok"
    });
  }
  return results;
}

export function compileTSSLShaders(options = {}) {
  const args = { ...parseArgs([]), ...options };
  fs.mkdirSync(args.wgslDir, { recursive: true });
  fs.mkdirSync(args.hlslDir, { recursive: true });
  fs.mkdirSync(args.glslDir, { recursive: true });
  fs.mkdirSync(path.dirname(args.manifest), { recursive: true });
  const shaders = [];
  for (const inputFile of listInputs(args.sourceDir, args.only)) {
    try {
      shaders.push(...compileDocument(inputFile, args));
    } catch (error) {
      shaders.push({
        source: path.relative(ROOT, inputFile).replaceAll("\\", "/"),
        status: "error",
        error: String(error.message || error)
      });
    }
  }
  const manifest = {
    kind: "kuhul.tssl.lowering-manifest.v1",
    source_dir: path.relative(ROOT, args.sourceDir).replaceAll("\\", "/"),
    wgsl_dir: path.relative(ROOT, args.wgslDir).replaceAll("\\", "/"),
    hlsl_dir: path.relative(ROOT, args.hlslDir).replaceAll("\\", "/"),
    shaders
  };
  fs.writeFileSync(args.manifest, JSON.stringify(manifest, null, 2));
  return manifest;
}

if (import.meta.url === `file:///${process.argv[1]?.replaceAll("\\", "/")}`) {
  const manifest = compileTSSLShaders(parseArgs(process.argv.slice(2)));
  console.log(JSON.stringify(manifest, null, 2));
  process.exit(manifest.shaders.every(shader => shader.status === "ok") ? 0 : 1);
}
