// The four things ELG is hired to do, written from the buyer's side.
// `pose` picks which layer of the 3D unit the page opens on.
export interface Solution {
  slug: string;
  name: string;
  term: string;
  need: string;
  headline: string;
  summary: string;
  audience: string;
  signs: string[];
  get: { title: string; text: string }[];
  cases: string[];
  pose: 'sensors' | 'linux' | 'radio' | 'screen' | 'whole';
}

export const SOLUTIONS: Solution[] = [
  {
    slug: 'mission-critical-telemetry',
    name: 'Live machine telemetry',
    term: 'Mission-critical telemetry',
    need: 'See moving machines live',
    headline: 'See every machine live, while it is still moving.',
    summary:
      'A complete telemetry chain: capture hardware on the machine, firmware that keeps time, links that hold in crowded radio, and a dashboard your team can act on.',
    audience: "For race series, fleets and remote sites that can't lose data.",
    signs: [
      'You learn what went wrong after the run, not during it.',
      'Officials, engineers or operators need evidence they can act on right away.',
      'The data drops exactly when it matters: heat, vibration, crowds, bad signal.',
    ],
    get: [
      { title: 'A rugged capture unit', text: 'Boards, enclosures and wiring specified for vibration, heat and electrical noise. Reads CAN-Bus, GPS and your own sensors.' },
      { title: 'Firmware that keeps time', text: 'Deterministic sampling, so signals from different sources line up when you compare them.' },
      { title: 'A link for crowded places', text: 'Trackside-to-cloud connectivity designed for race-day radio, with local buffering when the link drops.' },
      { title: 'A live dashboard', text: 'Per-machine traces, a live map and an automatic log the moment a limit is breached.' },
    ],
    cases: ['isuzu-motorsport-telemetry', 'toyota-racing-telemetry', 'pt-racing-emission-telemetry', 's63-motorsport-telemetry'],
    pose: 'screen',
  },
  {
    slug: 'industrial-iot-gateways',
    name: 'Remote site monitoring',
    term: 'Industrial IoT and gateways',
    need: 'Watch remote sites',
    headline: 'Know what every site is doing without driving there.',
    summary:
      'Field gateways that speak the languages your equipment already uses, keep recording through outages, and put every site in one view.',
    audience: 'For teams running remote sites, or mixed equipment that has to report in.',
    signs: [
      'Finding out about a fault means someone has to travel to it.',
      'Each brand of equipment has its own screen, or none at all.',
      'Connectivity on site comes and goes, and records go with it.',
    ],
    get: [
      { title: 'One gateway, many protocols', text: 'Modbus, MDB, CAN-Bus, serial and cellular, brought together in one control cabinet.' },
      { title: 'Records that survive outages', text: 'Local processing with store-and-forward: the gateway keeps logging and catches up when the link returns.' },
      { title: 'One view of every site', text: 'A cloud pipeline and dashboard for usage, production, environment and device status.' },
      { title: 'Remote troubleshooting', text: 'Check and control devices first, and send a technician only when the site needs one.' },
    ],
    cases: ['lng-solar-farm-monitoring', 'lg-smart-laundry-iot'],
    pose: 'radio',
  },
  {
    slug: 'smart-product-turnkey',
    name: 'Connected product development',
    term: 'Smart product turnkey',
    need: 'Turn an idea into a product',
    headline: 'From product idea to something people can buy.',
    summary:
      'One partner from schematic to shelf: hardware, firmware, app, prototypes and manufacturing handoff, with pilot runs from 5 units.',
    audience: 'For founders and OEMs taking a connected product from idea to shelf.',
    signs: [
      'You have the idea, but no hardware team.',
      'A prototype works on the bench and nobody knows how to manufacture it.',
      'Factories want volumes you are not ready to commit to.',
    ],
    get: [
      { title: 'Hardware designed for manufacture', text: 'Schematic, PCB and enclosure planned for the production panel from the start.' },
      { title: 'Firmware and app together', text: 'Device code and the screen people use, built by the same team.' },
      { title: 'A pilot from 5 units', text: 'Real units to test with real users before you commit to a production run.' },
      { title: 'Handoff to production', text: 'Prototype confirmation, manufacturing files, QA support and marketplace-ready branding.' },
    ],
    cases: ['bee-sync-zigbee-gateway', 'tera-tail-light-control-board', 'smart-home-automation', 'burapha-education-board'],
    pose: 'whole',
  },
  {
    slug: 'edge-ai-vision',
    name: 'AI on the device',
    term: 'Edge AI and vision',
    need: 'Run AI in the field',
    headline: 'AI that decides on site, without waiting for the cloud.',
    summary:
      'Custom boards that run your model where the work happens: outdoors, on the move, or anywhere the connection cannot be trusted.',
    audience: 'For teams who need decisions in the field, without waiting on the cloud.',
    signs: [
      'The model works in the lab, but the field has no reliable connection.',
      'Sending every image or reading to the cloud is too slow or too costly.',
      'Off-the-shelf boards miss the sensors, power or form factor you need.',
    ],
    get: [
      { title: 'A board built around the model', text: 'Custom embedded Linux hardware with the compute, inputs and power the job needs.' },
      { title: 'Deployment you can repeat', text: 'A pipeline that gets new model versions onto devices in the field.' },
      { title: 'Sensors and actuators wired in', text: 'Cameras, environmental sensors and outputs handled on the same board.' },
      { title: 'Fleet management', text: 'Cloud integration so you can see and manage every device from one place.' },
    ],
    cases: ['kmitl-edge-ai-agri-board', 'cooler-master-rc-streaming'],
    pose: 'linux',
  },
];
export const solutionFor = (caseSlug: string) => SOLUTIONS.find((s) => s.cases.includes(caseSlug))!;
