/**
 * Facts for the privacy notice. The live build refuses to run while a fact is
 * missing, or while this is a draft that the owner has not agreed to show.
 * No lawyer has checked the text yet. When one has, set draft to false; set it
 * back to true whenever the text changes, until it has been checked again.
 */
export const PRIVACY = {
  draft: true,
  /** On 31 December 2026 the owner chose to show the notice live, marked as a draft. */
  showDraftLive: true,
  /** How long enquiries that do not become a project are kept, in English and Thai. */
  retention: { en: '24 months', th: '24 เดือน' } as { en: string; th: string } | null,
  /** The mailbox exists; the owner still has to confirm someone reads it. */
  contact: 'privacy@embeddedlinuxgroup.com',
  updated: '31 December 2026',
};
