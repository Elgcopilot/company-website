/**
 * Facts for the privacy notice. The live build refuses to run while this is a
 * draft or a fact is missing: a lawyer checks the text, the owner fills these in.
 */
export const PRIVACY = {
  draft: true,
  /** e.g. '24 months'. How long enquiries that do not become a project are kept. */
  retention: null as string | null,
  /** The mailbox exists; the owner still has to confirm someone reads it. */
  contact: 'privacy@embeddedlinuxgroup.com',
  updated: '31 December 2026',
};
