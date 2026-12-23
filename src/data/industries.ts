export interface Industry { slug: string; title: string; headline: string; intro: string; solution: string; }

// `title` must match the `industry` field of the case studies.
export const INDUSTRIES: Industry[] = [
  {
    slug: 'automotive-motorsport', title: 'Automotive & Motorsport',
    headline: 'Live data from every car to race control.',
    intro: 'High vibration, high heat and sub-second decisions. Our systems run across professional race weekends with ISUZU and PT Maxnitron Racing Series, and the same discipline serves automotive testing, fleet sensing and regulatory telemetry.',
    solution: 'mission-critical-telemetry',
  },
  {
    slug: 'industrial-iot-energy', title: 'Industrial IoT & Energy',
    headline: 'Gas, solar and site conditions in one view.',
    intro: 'Outdoor exposure, long cable runs, intermittent links and safety-critical gas data. A gateway-to-dashboard system keeps LNG and solar farm operations visible and manageable from anywhere.',
    solution: 'industrial-iot-gateways',
  },
  {
    slug: 'enterprise-commercial-iot', title: 'Enterprise & Commercial IoT',
    headline: 'Every machine in every branch, on one screen.',
    intro: 'Laundromat chains, retail device fleets and commercial appliances. Custom controllers, sensors and role-based cloud platforms keep every branch visible to the people who run it.',
    solution: 'industrial-iot-gateways',
  },
  {
    slug: 'smart-agriculture-ai', title: 'Smart Agriculture & AI',
    headline: 'Decisions made in the field, on a custom board.',
    intro: 'Embedded Linux platforms for agricultural sensing, actuation and on-device AI, built for outdoor sites where connectivity cannot be assumed.',
    solution: 'edge-ai-vision',
  },
  {
    slug: 'smart-buildings-infrastructure', title: 'Smart Buildings & Infrastructure',
    headline: 'Lighting, climate, leaks and cameras in one app.',
    intro: 'Whole-home and building automation that brings mixed device protocols behind one interface that a family or a facility team can use.',
    solution: 'smart-product-turnkey',
  },
  {
    slug: 'education-research', title: 'Education & Research',
    headline: 'Real embedded hardware for the lab bench.',
    intro: 'Durable, documented embedded Linux boards with manuals and training, developed in collaboration with Burapha University and KMITL.',
    solution: 'smart-product-turnkey',
  },
  {
    slug: 'entertainment-events', title: 'Entertainment & Events',
    headline: 'Live demos that work in front of an audience.',
    intro: 'Low-latency streaming, interactive rigs and show-floor installations, engineered for events that only get one take.',
    solution: 'edge-ai-vision',
  },
];
