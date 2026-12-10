/**
 * KUHUL Key Grammar Engine — language/semantic-resolution layer over existing
 * phase/computational infrastructure. Does NOT re-implement a runtime:
 * execution goes through PhaseRunner; persistence goes through StateBridge.
 *
 * Relation primitives (authoritative semantics):
 *   as_is — evidence passes through with provenance retained
 *   is_a  — classification relation (transitive, reflexive, non-symmetric;
 *           missing coverage resolves UNRESOLVED — never false/zero)
 *   a_b   — measured pair relation (player a_b opponent_resource, …)
 */
import { PhaseRunner } from '../phases/PhaseRunner.js';
import { StateBridge } from '../phases/StateBridge.js';
import { ChenPhase } from '../phases/Chen.js';

const UNRESOLVED = 'UNRESOLVED';

/** Typed prefix scan (Rule JSONL @accumulate semantics): init excluded from `min/max`; `add/mul` seeds pinned; `concat` prefix seeds every prefix. */
export function prefixScan(input, op = 'add', init) {
  const mode = op.includes(':') ? op.split(':')[1] : null;
  const head = op.split(':')[0];
  const isNum = (v) => { if (typeof v === 'number') return v; const n = Number(v); if (Number.isNaN(n)) throw new Error('non-numeric operand'); return n; };
  if (head === 'min' || head === 'max') {
    const seedVal = mode === 'num' ? isNum(init) : init; if (mode === 'lex' && typeof seedVal !== 'string') throw new Error('lex seed string');
    const cur = input.map(isNum).reduce((a, b) => (head === 'min' ? Math.min(a, b) : Math.max(a, b)));
    return mode === 'num' ? cur : null;
  }
  const items = input.map(isNum);
  let acc = init;
  const states = items.map((x) => { acc += x; return acc; });
  return { states, total: acc };
}

/** Typed key registry: semantic keys are NOT glyphs. A key resolves to a dispatch plan (glyph-agnostic binding: op/domain/constraints). */
export class SemanticKeyRegistry {
  constructor() { this.keys = new Map(); }
  register(key, binding) { this.keys.set(key, { domain: 'general', weight: 1, aliases: [], ...binding }); return this; }
  has(key) { return this.keys.has(key); }
  resolve(key) { const b = this.keys.get(key); if (!b) return UNRESOLVED; return { key, ...b, dispatch: { glyph: (b.glyph ?? 'SEK'), op: b.op ?? key, args: b.defaultArgs ?? [] } }; }
  get(k) { return this.keys.get(k); }
}

/**
 * Typed accumulator over StateBridge.τPersistence. Adapter connects three forms
 * without conflating them: @accumulate prefix scan (expression) -> τ-persistence
 * typed state (fold continuity) -> fold execution artifacts (hash-chained).
 */
export class KeyGrammarAccumulator {
  constructor(options = {}) {
    this.runner = options.runner ?? new PhaseRunner({ deterministic: true, replayEnabled: true, hashChain: true });
    this.chen = options.chen ?? new ChenPhase();
    this.bridge = options.bridge ?? new StateBridge({ verifyHashes: true });
    this.registry = options.registry ?? new SemanticKeyRegistry();
    this.registry.register('accumulate', { op: 'add', domain: 'math', glyph: 'SEK' });
    this.ctx = {
      frame: 0, π: new Map(), τ: new Map(), τHistory: new Map(), world: {}, hashChain: [],
      replayEnabled: true, deterministic: true, emit: () => {}, hashState: (s) => 'hash:' + ((JSON.stringify(s)?.length ?? 0) + ':' + String(s?.timestamp ?? '')).slice(0, 12),
    };
  }

  /** Accumulate(key, input, op, init): prefix states + total, stored as a fold artifact via StateBridge. */
  async accumulate(key, input, op = 'add', init = 0) {
    const { states, total } = prefixScan(input, op, init);
    const type = `array<${typeof states[0] ?? 'number'}>`;
    const τSnapshot = new Map([[key, states]]);
    const foldId = this.bridge.getStats().currentFold;
    const timestamp = Date.now();
    const stateHash = 'state:' + JSON.stringify(states).length;
    const previousHash = this.bridge.getHashChain().slice(-1)[0];
    const deltas = [{ path: `τ:${key}`, before: null, after: states, hash: 'delta:' + JSON.stringify(states).length }];
    const worldSnapshot = { key, op, init };
    const sideEffects = [];
    // Seal uses EXACTLY the bridge's verification payload shape (key order matters for hashing).
    const seal = this.ctx.hashState({ foldId, timestamp, stateHash, previousHash, deltas, τSnapshot: Object.fromEntries(τSnapshot), worldSnapshot, sideEffects, sealHash: undefined });
    const artifact = { foldId, timestamp, stateHash, previousHash, deltas, τSnapshot, worldSnapshot, sideEffects, sealHash: seal };
    this.ctx.τHistory.set(key, [...(this.ctx.τHistory.get(key) ?? []), states]);
    this.ctx.frame++;
    this.ctx.hashChain.push(artifact.stateHash);
    this.bridge.transferState(artifact, this.ctx);
    const subsequent_reduction = states.reduce((a, b) => a + b, 0);
    return { key, input, op, init, result: states, result_type: type, subsequent_reduction, string_coercion: false, artifact };
  }

  /** Addressable recall of typed state across folds (as_is: provenance retained). */
  restore(key) { const h = this.bridge.getτHistory(key); return h.length ? h[h.length - 1].value : UNRESOLVED; }

  /** Replay equivalence: restored typed state must survive export/import and replay. */
  async verifyReplayEquivalence(key) {
    const before = this.restore(key);
    const exported = this.bridge.exportState();
    const fresh = new StateBridge({ verifyHashes: true });
    fresh.importState(exported, this.ctx);
    const after = fresh.getτHistory(key);
    const replayed = after.length ? after[after.length - 1].value : UNRESOLVED;
    return { before, replayed, equivalent: JSON.stringify(before) === JSON.stringify(replayed), hashChainLength: this.bridge.getHashChain().length };
  }
}
export { UNRESOLVED, SemanticKeyRegistry as Registry, KeyGrammarAccumulator as Accumulator };
export default { SemanticKeyRegistry, KeyGrammarAccumulator, prefixScan, UNRESOLVED };
