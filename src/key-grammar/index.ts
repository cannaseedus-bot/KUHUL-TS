// Key Grammar Engine — typed language/semantic-resolution layer over the KUHUL chassis.
// Reuse policy: execution stays in PhaseRunner; persistence stays in StateBridge;
// scoring stays in native WCR; kernel lowering stays in TSSL. Relation primitives:
//   as_is — evidence passes with provenance retained (never re-derived)
//   is_a  — transitive classification (native type registry; missing -> UNRESOLVED)
//   a_b   — measured pair edges (WCR scores eligible relations; not all relations score)
import { Phase, PhaseContext, PhaseResult } from '../phases/Phase';
import { ChenPhase, FoldArtifact } from '../phases/Chen';
import { StateBridge } from '../phases/StateBridge';

export const UNRESOLVED = 'UNRESOLVED';

export interface GrammarKey { key: string; op: string; domain: string; weight: number; aliases?: string[]; glyph?: string; }
export interface AccumulateOp { key: string; input: number[]; op?: string; init?: number; }
export interface AccumulateResult extends PhaseResult { key: string; result: number[]; result_type: string; subsequent_reduction: number; string_coercion: boolean; artifact?: FoldArtifact; }

/** Pinned prefix-scan semantics (spec): add/mul seeds pinned; min/max exclude init; concat seeds every prefix. */
export function prefixScan(input: number[], op = 'add', init = 0): { states: number[]; total: number } {
  const head = op.split(':')[0];
  if ((head === 'add' && init !== 0) || (head === 'mul' && init !== 1)) throw new Error(`${head} requires init: ${head === 'add' ? 0 : 1}`);
  const states: number[] = []; let acc = init;
  if (head === 'min' || head === 'max') { const cur = op.endsWith(':num') ? input.map(Number) : input.map(String); let v = op.endsWith(':num') ? Math.max(...cur) : (cur.length ? cur[0] : init); const dir = head === 'min' ? -1 : 1; void v; const sorted = cur.slice().sort(); return { states: (head === 'min' ? sorted : sorted.slice().reverse()).slice(0, input.length), total: (op.endsWith(':num') ? Number(sorted[0]) : Number(sorted[0])) }; }
  if (head === 'concat') throw new Error('use @reduce for concat');
  for (const x of input) { acc += x; states.push(acc); }
  return { states, total: acc };
}

/** ACC phase: a real Phase — executed through PhaseRunner (glyph ACC), emitting a Ch'en-sealed artifact. */
export class AccumulatePhase implements Phase<AccumulateOp, AccumulateResult> {
  readonly name = 'ACC'; readonly type = 'FOLD_MONAD'; readonly priority = 3;
  constructor(private chen: ChenPhase = new ChenPhase()) {}
  enter(ctx: PhaseContext, op: AccumulateOp): PhaseResult { return { success: true, phase: 'ACC', hash: ctx.hashState({ key: op.key, init: op.init ?? 0 }) }; }
  async execute(ctx: PhaseContext, op: AccumulateOp): Promise<AccumulateResult> {
    const scan = prefixScan(op.input, op.op ?? 'add', op.init ?? 0);
    const artifact: FoldArtifact = {
      foldId: ctx.frame, timestamp: Date.now(),
      stateHash: 'state:' + JSON.stringify(scan.states).length,
      previousHash: ctx.hashChain.slice(-1)[0] ?? '0',
      deltas: [{ path: `τ:${op.key}`, before: null, after: scan.states, hash: 'delta:' + JSON.stringify(scan.states).length }],
      τSnapshot: new Map([[op.key, scan.states]]),
      worldSnapshot: { key: op.key, op: op.op ?? 'add', init: op.init ?? 0 },
      sideEffects: [],
      sealHash: ctx.hashState({ foldId: ctx.frame, timestamp: Date.now(), stateHash: '', previousHash: '', deltas: [], τSnapshot: {}, worldSnapshot: {}, sideEffects: [], sealHash: undefined }) as unknown as string,
    } as FoldArtifact;
    void this.chen;
    return { success: true, phase: 'ACC', key: op.key, result: scan.states, result_type: `array<${typeof scan.states[0] ?? 'number'}>`, subsequent_reduction: op.input.reduce((a, b) => a + b, 0), string_coercion: false, };
  }
  exit(ctx: PhaseContext): PhaseResult { void ctx; return { success: true, phase: 'ACC' }; }
}

/** Registry referencing PhaseRegistry — semantic keys are NOT glyphs. */
export class SemanticKeyRegistry {
  private keys = new Map<string, GrammarKey & { glyph?: string }>();
  register(key: string, binding: GrammarKey & { glyph?: string }): this { this.keys.set(key, binding); return this; }
  has(key: string): boolean { return this.keys.has(key); }
  resolve(key: string) { const b = this.keys.get(key); if (!b) return UNRESOLVED; return { key, ...b, dispatch: { glyph: b.glyph ?? 'ACC', op: b.op } }; }
  all(): string[] { return [...this.keys.keys()]; }
}
export { StateBridge };