// ELG company facts: the single source for contact details and shared links.
export const COMPANY = {
  name: 'Embedded Linux Group',
  legalName: 'Embedded Linux Group Co., Ltd.',
  shortName: 'ELG',
  street: '141/638 Rama 9 Road, Huai Khwang',
  city: 'Bangkok',
  postalCode: '10310',
  address: '141/638 Rama 9 Road, Huai Khwang, Bangkok 10310, Thailand',
  email: 'elg.info@embeddedlinuxgroup.com',
  /** Where the website forms go. Same address as TO in public/api/enquiry.php. */
  formEmail: 'info@embeddedlinuxgroup.com',
  phone: '+66 82-419-1956',
  phoneHref: 'tel:+66824191956',
  lineId: '@embeddedlinuxgroup',
  lineUrl: 'https://line.me/R/ti/p/@embeddedlinuxgroup',
  hours: 'Monday to Friday, 9:00 to 17:00 (ICT)',
  domain: 'https://www.embeddedlinuxgroup.com',
  positioning:
    'ELG designs and builds complete connected systems, from the circuit board and firmware to embedded Linux, connectivity, cloud and the dashboard, for machines that work in harsh places.',
  socials: [
    { label: 'Facebook', href: 'https://www.facebook.com/embeddedlinuxgroup' },
    { label: 'Instagram', href: 'https://www.instagram.com/embeddedlinuxgroup' },
    { label: 'X', href: 'https://x.com/embeddedlinuxgroup' },
    { label: 'LINE', href: 'https://line.me/R/ti/p/@embeddedlinuxgroup' },
  ],
  calendarUrl:
    'https://calendar.google.com/calendar/appointments/schedules/AcZssZ0ykdY5a2sozv3ORdUVbPhhHaCzABq7AWFojngeJBtFE-3uJU5dSwtmPp0jHjEwv3O2eQzkOWmM?gv=true',
} as const;

export const CTA = {
  book: 'Book a 30-min call',
  bookHref: '/contact#book',
  check: 'Get a free feasibility check',
  checkHref: '/contact#brief',
  line: 'Message us on LINE',
} as const;

export const NAV = [
  { label: 'Projects', href: '/case-studies' },
  { label: 'What we build', href: '/solutions' },
  { label: 'Industries', href: '/industries' },
  { label: 'About', href: '/about' },
] as const;
