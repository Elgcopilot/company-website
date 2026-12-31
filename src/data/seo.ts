import { COMPANY } from './company';

export const url = (path: string) => (path === '/' ? COMPANY.domain : COMPANY.domain + path);
export const ORG_ID = `${COMPANY.domain}/#organization`;

export const organization = {
  '@type': ['Organization', 'ProfessionalService'],
  '@id': ORG_ID,
  name: COMPANY.name,
  legalName: COMPANY.legalName,
  alternateName: COMPANY.shortName,
  url: COMPANY.domain,
  logo: `${COMPANY.domain}/images/brand/elg-logo-dark-pill.png`,
  image: `${COMPANY.domain}/og-silver.jpg`,
  description: COMPANY.positioning,
  email: COMPANY.email,
  telephone: COMPANY.phone,
  address: { '@type': 'PostalAddress', streetAddress: COMPANY.street, addressLocality: COMPANY.city, postalCode: COMPANY.postalCode, addressCountry: 'TH' },
  openingHours: 'Mo-Fr 09:00-17:00',
  areaServed: 'TH',
  knowsAbout: ['Embedded Linux', 'Yocto', 'RTOS firmware', 'IoT gateways', 'Real-time telemetry', 'Edge AI', 'Custom PCB design', 'Industrial dashboards'],
  sameAs: COMPANY.socials.map((s) => s.href),
};

export const breadcrumbs = (items: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'] as [string, string], ...items].map(([name, path], i) => ({
    '@type': 'ListItem', position: i + 1, name, item: url(path),
  })),
});

export const faqPage = (items: { q: string; a: string }[]) => ({
  '@type': 'FAQPage',
  mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

/** Trim to a meta-description length on a word boundary. */
export function describe(text: string, max = 158) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.]$/, '') + '…';
}
