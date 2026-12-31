/**
 * Facts for the privacy notice. The live build refuses to run while this is a
 * draft or a fact is missing. ELG's lawyer passed the text on 31 December 2026; set
 * draft back to true when the text changes, until it has been checked again.
 */
export const PRIVACY = {
  draft: false,
  /** How long enquiries that do not become a project are kept, in English and Thai. */
  retention: { en: '24 months', th: '24 เดือน' } as { en: string; th: string } | null,
  /** The mailbox exists; the owner still has to confirm someone reads it. */
  contact: 'privacy@embeddedlinuxgroup.com',
  updated: '31 December 2026',
};
