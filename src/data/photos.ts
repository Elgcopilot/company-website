import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/work/**/*.jpg', { eager: true });

// Captions double as alt text. They describe what the photo shows.
const CAPTIONS: Record<string, string[]> = {
  'isuzu-motorsport-telemetry': [
    'Live telemetry on a trackside screen beside the pit lane',
    'The race dashboard: position, track map, speed and tyre data for one car',
    'Drivers watching live data between sessions',
    'The director view, tracing every channel across the session',
    'Race control set up inside the circuit building',
    'An engineer configuring the unit from inside the car',
    'Checking the installation from the driver seat',
    'Dyno runs compared during testing',
    'The in-car display during a night check',
  ],
  'toyota-racing-telemetry': [
    'Race cars in the paddock on event day',
    'A Toyota race car waiting beside the service tent',
    'Telemetry wiring routed through a stripped race cabin',
    'Mission control: time-aligned channels for one car',
    'ELG engineers monitoring sessions trackside',
    'Several cars monitored side by side on one laptop',
    'Fitting the acquisition unit behind the seats',
    'Working with the crew under the bonnet',
  ],
  'pt-racing-emission-telemetry': [
    'ELG engineers and race staff reviewing data in the garage',
    'The black-smoke detector mounted on a race truck',
    'Finished detector units ready for a race weekend',
    'Units on the bench before wiring and testing',
    'Live acceleration for one truck, seen by officials',
    'The unit wired into the vehicle floor',
    'Race trucks lined up before the start',
    'Telemetry overlaid on the live race broadcast',
  ],
  's63-motorsport-telemetry': [
    'The race car in the garage before a session',
    'The full field and crews at Chang International Circuit',
    'Installing the dashboard electronics at night',
    'Checking live data beside the car between sessions',
    'Engineers wiring the car in the garage',
  ],
  'lg-smart-laundry-iot': [
    'A 3D view of the store with device control and camera feeds',
    'Commissioning machines in a new branch',
    'The store view running on a wall display',
    'Zone management for one branch',
    'On site with the client during fit-out',
    'The control cabinet during installation',
  ],
  'lng-solar-farm-monitoring': [
    'The LNG site: storage tank and vaporisers',
    'A field cabinet on the gas site',
    'Weather and irradiance sensors on the solar array',
    'PLC input modules wired and labelled',
    'The finished gateway cabinet',
    'The solar farm',
    'Status of every powerhouse at a glance',
    'The electrical single-line view',
  ],
  'kmitl-edge-ai-agri-board': [
    'The custom embedded Linux board, component side',
    'The reverse side with the cellular module and SIM',
    'The board on show at a research exhibition',
    'The board layout in the design tool',
  ],
  'bee-sync-zigbee-gateway': [
    'The dongle running in an industrial mini PC',
    'The retail product and its packaging',
    'The production panel: eight boards at a time',
    'Close-up of the finished dongle',
    'The product listed on Amazon and Shopee',
  ],
  'smart-home-automation': [
    'An indoor camera, part of the same dashboard',
    'The phone dashboard: air quality, temperature and humidity',
    'Room-by-room lighting control',
    'A leak sensor under the air conditioner',
    'A small wireless sensor on a cabinet door',
  ],
  'tera-tail-light-control-board': [
    'The light bar lit on the finished car',
    'The tail-light assembly on the bench',
    'The control board with its automotive connectors',
    'Fitting the assembly to the car',
  ],
  'burapha-education-board': [
    'Introducing the board to students',
    'Students working through a lab with an instructor',
    'A hands-on session with boards on every bench',
    'Bringing up embedded Linux on the lab bench',
    'The education board, powered and connected',
    'The board driving its display',
  ],
  'cooler-master-rc-streaming': [
    'Driving the RC car from the rig at a university event',
    'The camera car on the marked course',
    'A visitor drives by live video alone',
    'The indoor track used for testing',
    'The custom boards made for the car',
    'The board layout, with the client logo in copper',
  ],
};
// Object position for tall or off-centre leads when cropped wide.
const FOCUS: Record<string, string> = {
  's63-motorsport-telemetry': '50% 62%',
  'kmitl-edge-ai-agri-board': '50% 40%',
  'smart-home-automation': '50% 30%',
};

export interface Photo { image: ImageMetadata; caption: string; }

export function photosFor(slug: string): Photo[] {
  return (CAPTIONS[slug] ?? []).map((caption, i) => {
    const key = `../assets/work/${slug}/${String(i + 1).padStart(2, '0')}.jpg`;
    const file = files[key];
    if (!file) throw new Error(`Missing photo ${key}`);
    return { image: file.default, caption };
  });
}
export const leadFor = (slug: string) => photosFor(slug)[0];
export const focusFor = (slug: string) => FOCUS[slug] ?? '50% 50%';
