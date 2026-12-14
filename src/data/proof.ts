import type { CollectionEntry } from 'astro:content';

// Which case-study project types count as proof for each solution package.
// Replaces the old capability-module overlap, which matched all 12 cases
// to every package ("12 proof cases" on every card).
const PROOF_TYPES: Record<string, readonly string[]> = {
  'Mission-Critical Telemetry': ['Mission-Critical Telemetry'],
  'Industrial IoT & Gateways': ['IoT Gateway & Infrastructure'],
  'Smart Product Turnkey': ['Turnkey Ecosystem', 'Custom Hardware Board'],
  'Edge AI & Vision': ['Edge AI Platform'],
};

// Named cross-references from the solution pages' own "Proof it works" copy.
const EXTRA: Record<string, readonly string[]> = {
  'Industrial IoT & Gateways': ['lg-smart-laundry-iot'],
  'Edge AI & Vision': ['kmitl-edge-ai-agri-board'],
};

export function proofCasesFor(packageType: string, cases: CollectionEntry<'case-studies'>[]) {
  const types = PROOF_TYPES[packageType] ?? [];
  const extra = EXTRA[packageType] ?? [];
  return cases.filter((c) => types.includes(c.data.projectType) || extra.includes(c.slug));
}
