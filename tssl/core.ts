// TypeScript Shader Language (TSSL) core contracts.
// These types describe shader intent; build/shaders/tssl/tssl-compiler.mjs
// lowers JSON descriptors that mirror these contracts to WGSL/HLSL.

export namespace TSSL {
  export type f32 = number;
  export type i32 = number;
  export type u32 = number;
  export type bool = boolean;

  export type PiF32 = f32 & { readonly __phase: unique symbol };
  export type PiVec2 = { x: PiF32; y: PiF32; phase: f32 };
  export type PiVec3 = { x: PiF32; y: PiF32; z: PiF32; phase: f32; entropy: f32 };
  export type PiVec4 = { x: PiF32; y: PiF32; z: PiF32; w: PiF32; phase: f32; entropy: f32; coherence: f32 };

  export interface Vec2 { x: f32; y: f32 }
  export interface Vec3 { x: f32; y: f32; z: f32 }
  export interface Vec4 { x: f32; y: f32; z: f32; w: f32 }
  export type Mat4x4 = [Vec4, Vec4, Vec4, Vec4];

  export interface MayanDigit {
    bar: u32;
    dot: u32;
    shell: bool;
  }

  export interface MayanNumber {
    digits: MayanDigit[];
    vigesimalPlace: u32;
    piPhase: f32;
  }

  export type ShaderStage = "vertex" | "fragment" | "compute";
  export type BufferAccess = "read" | "read_write";
  export type ScalarType = "f32" | "i32" | "u32";
  export type VectorType = "vec2<f32>" | "vec3<f32>" | "vec4<f32>";
  export type GpuType = ScalarType | VectorType;

  export interface BufferBinding {
    type: GpuType;
    binding?: u32;
    access?: BufferAccess;
  }

  export interface ShaderDescriptor {
    stage: ShaderStage;
    phase: f32;
    workgroup?: [u32, u32, u32];
    uniforms?: Record<string, GpuType>;
    inputs?: Record<string, BufferBinding>;
    outputs?: Record<string, BufferBinding>;
    kernel: string;
  }

  export interface ProgramDescriptor {
    language: "tssl";
    version: string;
    targetBackends: Array<"wgpu" | "webgl2" | "d3d11" | "d3d12">;
    shaders: Record<string, ShaderDescriptor>;
  }
}

export class PiMath {
  static readonly PI: TSSL.f32 = Math.PI;
  static readonly TZOLKIN: TSSL.f32 = 260;
  static readonly HAAB: TSSL.f32 = 365;
  static readonly LONG_COUNT: TSSL.f32 = 1872000;

  static phaseToAngle(phase: TSSL.f32): TSSL.f32 {
    return phase * PiMath.PI * 2;
  }

  static phaseToBinary(phase: TSSL.f32, bits: TSSL.u32): TSSL.u32 {
    let result = 0;
    let seed = Math.floor(phase * 1000);
    for (let index = 0; index < bits; index++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      result = (result << 1) | (seed & 1);
    }
    return result >>> 0;
  }
}
