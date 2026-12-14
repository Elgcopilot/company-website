import { COMPANY } from './company';

export const ORG_ID = `${COMPANY.domain}/#organization`;

/** BreadcrumbList JSON-LD from [name, path] pairs (Home is added first). */
export function breadcrumbs(items: [string, string][]) {
  const all: [string, string][] = [['Home', '/'], ...items];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: all.map(([name, path], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: new URL(path, COMPANY.domain).href,
    })),
  };
}

/** Keep a <title> near 60 characters: add the suffix only when it fits. */
export function fitTitle(main: string, suffix = ' — ELG') {
  return main.length + suffix.length <= 62 ? `${main}${suffix}` : main;
}

/** Trim a meta description to about 160 characters on a word boundary. */
export function fitDescription(text: string, max = 160) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:—-]$/, '')}…`;
}
