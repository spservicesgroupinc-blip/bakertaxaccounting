export interface ServiceOffering {
  id: string;
  number: string;
  name: string;
  durationMinutes: number;
  shortDescription: string;
  detailDescription: string;
  highlights: string[];
}

export interface HeroSlide {
  id: string;
  image: string;
  imageAlt: string;
  kicker: string;
  headlineLine1: string;
  headlineLine2Prefix: string;
  headlineAccentWord: string;
  headlineLine2Suffix?: string;
  pitch: string;
}

export const BOOKING_URL: string = (import.meta.env?.VITE_BOOKING_URL as string | undefined) || '';

export const BUSINESS = {
  name: 'Baker Bookkeeping & Tax',
  shortName: 'Baker Bookkeeping & Tax',
  owner: 'Julia Baker',
  ownerTitle: 'Accountant',
  tagline: 'Financial clarity. Peace of mind.',
  experienceSummary: 'Over 25 years of hands-on tax preparation, bookkeeping, and accounting experience.',
  phonePrimary: '(260) 920-0120',
  phonePrimaryHref: 'tel:+12609200120',
  phoneSecondary: '(260) 309-8129',
  phoneSecondaryHref: 'tel:+12603098129',
  email: 'bakerbookkeepingandtax@gmail.com',
  emailHref: 'mailto:bakerbookkeepingandtax@gmail.com',
  addressShort: 'Northeast Indiana (By Appointment)',
  addressStreet: 'Northeast Indiana Office (By Appointment Only)',
  addressCityState: 'Fort Wayne & 260 Service Area, IN',
  addressFull: 'Baker Bookkeeping & Tax, Northeast Indiana (Fort Wayne & 260 Area, IN)',
  directionsQuery: 'Fort Wayne, IN',
  hoursSummary: 'Phone: Mon–Fri, 8:00 AM – 5:00 PM ET',
  appointmentsNote: 'Day & evening appointments available (9:00 AM – 7:00 PM ET)',
  timezone: 'America/Indiana/Indianapolis',
  timezoneAbbr: 'ET',
  // Regional service area center (Northeast Indiana / 260 area code)
  coordinates: {
    lat: 41.0793,
    lng: -85.1394,
  },
  defaultMapZoom: 11,
  accent: {
    primary: '#1B3B6F',
    primaryHover: '#142D56',
    darkAccent: '#D4A853',
    darkAccentHover: '#E0B866',
  },
} as const;

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'tax-clarity',
    image: '/src/assets/images/hero_tax_consultation_1798634113316.jpg',
    imageAlt: 'Sunlit walnut accounting desk with organized financial ledgers and morning light',
    kicker: 'Northeast Indiana Tax & Accounting',
    headlineLine1: 'Financial clarity.',
    headlineLine2Prefix: 'Peace of ',
    headlineAccentWord: 'mind.',
    pitch:
      'Personal and business tax preparation, electronic filing, and bookkeeping tailored to your needs. Work directly with Julia Baker with flexible day and evening appointments.',
  },
  {
    id: 'evening-bookkeeping',
    image: '/src/assets/images/hero_bookkeeping_desk_1798634114159.jpg',
    imageAlt: 'Warm evening consultation table with brass desk lamp and neatly bound client ledgers',
    kicker: 'Day and Evening Appointments',
    headlineLine1: 'Organized books,',
    headlineLine2Prefix: 'built for ',
    headlineAccentWord: 'confidence.',
    pitch:
      'Keep your financial records clear and tax-ready all year without leaving your day unattended. Schedule a focused in-person visit or phone consultation that fits your calendar.',
  },
];

// 3 core editorial service pillars displayed in the About & Services section
export const EDITORIAL_SERVICES: ServiceOffering[] = [
  {
    id: 'tax-preparation',
    number: '01.',
    name: 'Tax Preparation & E-Filing',
    durationMinutes: 60,
    shortDescription: 'Personal and business tax return preparation with electronic filing.',
    detailDescription:
      'Careful federal and state return preparation for individuals, families, and small businesses, paired with direct electronic filing so you know every detail was reviewed thoroughly.',
    highlights: ['Individual & family returns', 'Small-business filings', 'Electronic filing & status check'],
  },
  {
    id: 'bookkeeping',
    number: '02.',
    name: 'Bookkeeping',
    durationMinutes: 45,
    shortDescription: 'Keep your monthly financial records accurate, balanced, and organized.',
    detailDescription:
      'Dependable ongoing bookkeeping that reconciles accounts, tracks expenses cleanly, and keeps your small-business records orderly long before tax season arrives.',
    highlights: ['Monthly reconciliations', 'Expense & ledger organization', 'Tax-ready year-end summaries'],
  },
  {
    id: 'accounting',
    number: '03.',
    name: 'Accounting Support',
    durationMinutes: 45,
    shortDescription: 'Personalized year-round guidance for your financial and business needs.',
    detailDescription:
      'One-on-one accounting support from Julia Baker to help you plan quarterly obligations, understand your numbers in plain English, and stay ahead of deadlines.',
    highlights: ['Small-to-medium business guidance', 'Quarterly check-ins', 'Direct answers without jargon'],
  },
];

// 4 bookable scheduler services (including a focused 15-min introductory call)
export const SCHEDULER_SERVICES: Array<{
  id: string;
  name: string;
  durationMinutes: number;
  description: string;
}> = [
  {
    id: 'tax-preparation',
    name: 'Tax Preparation & Electronic Filing',
    durationMinutes: 60,
    description: 'Full personal or business tax return review, preparation, and e-filing.',
  },
  {
    id: 'bookkeeping',
    name: 'Bookkeeping Consultation',
    durationMinutes: 45,
    description: 'Review monthly records, reconciliations, and ongoing bookkeeping setup.',
  },
  {
    id: 'accounting',
    name: 'Accounting Support Session',
    durationMinutes: 45,
    description: 'Personalized accounting planning and financial review with Julia Baker.',
  },
  {
    id: 'intro-call',
    name: 'Quick Introductory Call',
    durationMinutes: 15,
    description: 'Brief conversation to discuss your tax or bookkeeping needs and next steps.',
  },
];
