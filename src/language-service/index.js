/**
 * KUHUL Language Service — deterministic query layer over the existing grammar + engine.
 * Reconciled contract (research/proposal authority, baseline 6153a83):
 *  - Partial parsing: structural walk of the pinned Rule JSONL grammar (spec-derived productions;
 *    the authoritative EBNFs stay authoritative — this service only queries shape + context).
 *  - Unified symbols: one query over SemanticKeyRegistry, @star/@set/@get, τ-persistence
 *    (StateBridge), knowledge triples (@is_a), phases, driver manifests. Identity > ranking
 *    (WCR may only rank ambiguous candidates — LS: identity precedence).
 * Consumes KeyGrammarAccumulator/StateBridge when provided; never forks a runtime.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join as _join } from 'node:path';
import { createHash } from 'node:crypto';
const UNRESOLVED = 'UNRESOLVED';

// Pinned node/production table (from the Rule JSONL spec; source of structure — EBNF files remain authoritative)
export const NODE_PRODUCTIONS = {
  '@text': { value: 'string' }, '@get': { var: 'name' }, '@set': { var: 'name', value: 'NodeExpr' },
  '@srai': { redirect: 'NodeSeq' }, '@if': { cond: 'Condition|Branch[]', then: 'NodeSeq', else: 'NodeSeq?' },
  '@elseif': { cond: 'Condition', then: 'NodeSeq', else: 'NodeSeq?' }, '@filter': { input: 'ValueExpr', ops: 'Op[]' },
  '@map': { input: 'ValueExpr', ops: 'Op[]' }, '@reduce': { input: 'ValueExpr', op: 'ReduceOp', init: 'any' },
  '@accumulate': { input: 'ValueExpr', op: 'ReduceOp', init: 'any' }, '@is_a': { subject: 'ValueExpr', object: 'ValueExpr' },
  '@not_is_a': { subject: 'ValueExpr', object: 'ValueExpr' }, '@delete_triple': { subject: 'ValueExpr', pred: 'string', object: 'ValueExpr' },
  '@delete_select': { query: 'PatternQuery' }, '@select': { query: 'PatternQuery', ret: 'string' }, '@uniq': { query: 'PatternQuery', then: 'NodeSeq' },
};
export const OP_VOCABULARY = ['Accumulate', 'Reduce', 'Map', 'Filter', 'Select', 'Fold', 'Compose', 'Verify', 'Collapse'];
const SIGNATURES = { // input types at Sek-op level (type compatibility filter)
  Accumulate: ['array', 'number[]'], Reduce: ['array', 'number[]'], Map: ['array'], Filter: ['array'],
  Select: ['knowledge'], Fold: ['array'], Compose: ['any'], Verify: ['any'], Collapse: ['any'],
};

/** LS-01/02/03: partial parse — grammar position, expected productions, error recovery. */
export function parsePartial(source, position = source?.length ?? 0) {
  const lines = String(source ?? '').split(/\r?\n/);
  const idx = Math.min(Math.max(position, 0), String(source ?? '').length);
  const upTo = String(source ?? '').slice(0, idx);
  const line = upTo.split('\n').length; const char = upTo.length - (upTo.lastIndexOf('\n') + 1);
  const prefix = upTo.slice(-(Math.min(upTo.length, 24)));
  const phaseMatch = upTo.match(/\[\s*(Pop|Wo|Yax|Sek|Ch'en|Xul)\s*([^\]]*)$/i);
  const phase = phaseMatch ? phaseMatch[1] : 'Pop';
  const inSek = /Sek/i.test(upTo.split(/\n/).slice(-1)[0] ?? '') || /Sek\s*$/i.test(upTo);
  let expected = [];
  if (phaseMatch) {
    if (inSek) expected = OP_VOCABULARY.map(op => ({ production: op, sig: { in: SIGNATURES[op] ?? ['any'] } }));
    else expected = Object.keys(NODE_PRODUCTIONS).map(n => ({ production: n, value: NODE_PRODUCTIONS[n] }));
  } else {
    // cursor outside an open phase block: block openers are valid, and node productions
    // are valid at node-sequence/start-of-expression positions once a block exists
    expected = [{ production: '[Pop <phase>]', note: 'phase block opener' }];
    if (/\]\s*$/.test(upTo) || upTo.includes(']')) expected = expected.concat(Object.keys(NODE_PRODUCTIONS).map(n => ({ production: n, value: NODE_PRODUCTIONS[n] })));
    if (upTo.includes('@category') || upTo.trim() === '') expected.push({ production: '@category {…}', note: 'Rule JSONL category' });
  }
  // LS-03 error recovery: identify an unrecognised trailing token and recover nearest productions
  let recoverable = null;
  const unknownM = prefix.match(/([A-Za-z_][\w@.]{2,})$/);
  if (unknownM && !Object.keys(NODE_PRODUCTIONS).some(k => k.startsWith(unknownM[1])) && !OP_VOCABULARY.some(o => o.toUpperCase().startsWith(unknownM[1].toUpperCase()))) {
    const nearest = [...Object.keys(NODE_PRODUCTIONS), ...OP_VOCABULARY].filter(x => x.toLowerCase().includes(unknownM[1].toLowerCase().slice(0, 2))).slice(0, 5);
    recoverable = { token: unknownM[1], recoveredNearest: nearest.length ? nearest : Object.keys(NODE_PRODUCTIONS).slice(0, 5) };
  }
  const at = { line, character: char };
  return { position: at, phase, inSek, prefix, expectedProductions: expected, expectedTokens: expected.map(e => e.production), recoverable, source: String(source ?? '').length ? { lines: lines.length } : { lines: 0 } };
}

/** LS-04/06: unified symbol service — identity-preserving query over existing sources. */
export class SymbolService {
  constructor(providers = {}) { this.providers = providers; this.cache = new Map(); } // LS-06 identity cache
  symbol(id, kind, meta) { // identity precedence: same id -> same cached object
    const k = `${kind}:${id}`;
    if (!this.cache.has(k)) this.cache.set(k, { id, kind, ...meta });
    return this.cache.get(k);
  }
  query(opts = {}) {
    const out = [];
    for (const key of this.providers.registry?.all?.() ?? []) { const s = this.providers.registry.resolve(key); if (s !== UNRESOLVED && (!opts.search || key.includes(opts.search))) out.push(this.symbol(key, 'semantic_key', { type: 'binding', scope: 'registry', provenance: 'SemanticKeyRegistry', dispatch: s.dispatch })); }
    for (const p of this.providers.phases ?? []) out.push(this.symbol(p, 'phase', { scope: 'PhaseRegistry', provenance: 'PhaseRegistry' }));
    for (const [k, v] of Object.entries(this.providers.vars ?? {})) if (!opts.search || k.includes(opts.search)) out.push(this.symbol(k, 'variable', { type: Array.isArray(v) ? 'array' : typeof v, scope: 'session', provenance: '@set/@get', value_kind: Array.isArray(v) ? `array<${typeof v[0] ?? 'mixed'}>` : typeof v, ref: v }));
    for (const [key, hist] of Object.entries(this.providers.tau ?? {})) if (!opts.search || key.includes(opts.search)) out.push(this.symbol(key, 'tau_state', { type: 'array', scope: 'fold-persistence', provenance: 'StateBridge.τPersistence', ref: hist.slice(-1)[0]?.value }));
    for (const t of this.providers.knowledge ?? []) if (t.is_a && (!opts.search || (t.is_a.subject + t.is_a.object).toLowerCase?.().includes(String(opts.search).toLowerCase()))) out.push(this.symbol(`is_a(${t.is_a.subject},${t.is_a.object})`, 'relation', { relation: 'is_a', scope: 'knowledge', provenance: 'triple store' }));
    for (const m of this.providers.drivers ?? []) if (!opts.search || m.id.includes(opts.search)) out.push(this.symbol(m.id, 'compute_driver', { backend: m.backend, certification: m.certification?.status ?? 'DECLARED', scope: 'drivers', provenance: 'driver.manifest.json' }));
    return out; // identity precedence: references, not WCR re-scored substitutes
  }
  /** Optional model assist — may only reorder/filter pre-validated candidates (LS-12). */
  applyModelAssist(candidates, suggestedIds) {
    const allowed = new Set(candidates.map(c => c.id));
    const filtered = (suggestedIds ?? []).filter(id => allowed.has(id)).map(id => candidates.find(c => c.id === id));
    return { candidates: filtered.length ? filtered : candidates, modelFiltered: (suggestedIds ?? []).length - filtered.length };
  }
}

/** LS-05: signature compatibility — reject incompatible operation signatures. */
export function signatureCompatible(opName, valueType) {
  const sig = SIGNATURES[opName]; if (!sig) return false;
  if (valueType === 'array' || valueType === 'number[]') return sig.includes('array') || sig.includes('number[]');
  if (valueType === 'knowledge') return sig.includes('knowledge');
  return sig.includes('any') || sig.includes(valueType);
}

/** Deterministic completion (LS-11): grammar position + symbols + type/scope filters, ranked deterministically (no model). */
export function complete(source, position, symbols, typeContext) {
  const p = parsePartial(source, position);
  let candidates = [];
  for (const e of p.expectedProductions) {
    const sigFor = SIGNATURES[e.production]?.[0];
    if (p.inSek && typeContext && sigFor && !(typeContext === 'knowledge' ? sigFor.includes('knowledge') : (sigFor.includes(typeContext) || sigFor.includes('any') || sigFor.includes('array') && typeContext?.startsWith('array')))) continue;
    candidates.push(typeof e === 'string' ? { id: e, label: e, at: p.position } : { id: e.production, label: e.production, at: p.position, ...(e.sig ? { sig: e.sig } : {}), ...(e.value ? { value: e.value } : {}), ...(e.note ? { note: e.note } : {}) });
  }
  const vars = symbols.query({ search: p.prefix?.trim() ?? '' }).filter(s => s.kind === 'variable' || s.kind === 'semantic_key');
  return { position: p.position, phase: p.phase, candidates: candidates.concat(vars.map(v => ({ id: `var:${v.id}`, label: v.id, symbol: v }))), recoverableError: p.recoverable, sourceLocations: candidates.map(() => ({ ...p.position })), deterministic: true };
}

// ── FCV-02-R1: strict scheme-dispatch resolver repair ────────────────────────
// Constraints: duplicate_registry=false · duplicate_resolver=false ·
// implicit_filesystem_fallback=false · implicit_execution=false · automatic_promotion=false
// Schemes are semantic address spaces: no filesystem probing outside the registered
// binding for each scheme. Unknown schemes resolve UNRESOLVED — never a fallback.

const SCHEME_BINDINGS = {
  'grammar':   { source: 'C:/Users/canna/.knumatic/grammar/gbnf/intent-fixture-v1.gbnf', bindingSource: 'models.ps1 -Grammar route (existing binding — KG-ACCEPTANCE-01)' },
  'pattern':   { source: 'C:/Users/canna/.GML/aiml/generated/managed-operation-candidates.aiml', bindingSource: 'normalized registry identity (kg-native-01)' },
  'relation':  { source: 'C:/Users/canna/.knumatic/grammar/gpu-kernel.gml', bindingSource: 'gpu-kernel graph edges (GML-SCXQ2-01)' },
  'operation': { source: 'C:/Users/canna/.GML/inventory/managed-operation-normalized.json', bindingSource: 'canonical_key registry (CFPC-MANAGED-OPERATION-BINDING)' },
};

export function resolveFirstClassValue(ref, declaredKind, declaredDigest) {
  const m = ref.match(/^([a-z]+):\/\/(.+)$/);
  if (!m) return { status: UNRESOLVED, ref, note: 'unregistered scheme — no filesystem probing' };
  const [, scheme, identity] = m;
  const binding = SCHEME_BINDINGS[scheme];
  if (!binding) return { status: UNRESOLVED, ref, note: `scheme '${scheme}' is not registered — reject without source access (implicit_filesystem_fallback = false)` };
  if (scheme === 'operation') {
    const registry = JSON.parse(readFileSync(binding.source, 'utf8'));
    const op = registry.operations.find(o => o.canonical_key === (identity.startsWith('⟁DRIVER:') ? identity : '⟁DRIVER:' + identity));
    if (!op) return { status: UNRESOLVED, ref, note: 'canonical key not found in authoritative inventory (no alternate-source guessing)' };
    return { status: 'RESOLVED', kind: 'operation', ref, identity: `⟁DRIVER:${identity}`, digest: 'sha256:' + op.binary_digest ?? '', authority: op.authority ?? 'NONE', executable: op.executable ?? false, provenance: op, source: binding };
  }
  const bytes = readFileSync(binding.source);
  const d2 = 'sha256:' + createHash('sha256').update(bytes).digest('hex');
  if (declaredKind && declaredKind !== scheme) return { status: 'TYPE_MISMATCH', ref, declaredKind, resolvedKind: scheme };
  if (declaredDigest && declaredDigest !== d2) return { status: 'DIGEST_MISMATCH', ref, declaredDigest, actual: d2 };
  return { status: 'RESOLVED', kind: scheme, ref, digest: d2, bytes: bytes.length, authority: 'reference_only', executable: false, source: binding };
}

