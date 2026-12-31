/**
 * SAMPLE catalogue. No product here exists, and no supplier is named: the
 * figures are typical of each kind of part, so the pages can be judged with
 * realistic content. Replace this file with real products before the section
 * goes live. The pages are built only where SHOW_DRAFTS is on (never live).
 */
import type { Draw, Seg } from '@/scripts/drawing';

export interface Choice { code: string; label: string; set?: Record<string, string>; seg?: [number, Partial<Seg>] }
export interface Option { key: string; label: string; choices: Choice[] }
export type Row = [label: string, value: string];
export interface Product {
  slug: string; pn: string; name: string; cat: 'Sensors' | 'Boards'; type: string; brand: string; line: string;
  /** The figure people compare first: measuring range on a sensor, processor on a board. */
  main: string; second: string;
  io: string[]; supply: [number, number] | null; temp: [number, number]; ip: number; use: string[];
  options: Option[]; specs: [string, Row[]][]; pins: { title: string; head: string[]; rows: string[][] };
  fit: string[]; box: string[]; draw: Draw;
}

const OWN = 'ELG', A = 'Partner brand A', B = 'Partner brand B';
const cable = (key = 'L'): Option => ({ key: 'cable', label: 'Cable length', choices: [2, 5, 10].map((m) => ({ code: `${key}${m}`, label: `${m} m`, set: { 'Cable': `${m} m, oil-resistant PUR` } })) });
const m12 = (rows: string[][]) => ({ title: 'M12 connector, 4-pin, A-coded', head: ['Pin', 'Wire', 'Signal', 'Note'], rows });

export const PRODUCTS: Product[] = [
  {
    slug: 'pressure-transmitter-g14', pn: 'PT20', name: 'Pressure transmitter, G1/4, stainless steel', cat: 'Sensors', type: 'Pressure', brand: OWN,
    line: 'Measures the pressure of oil, water or air in a pipe and sends it as a standard signal.',
    main: '0 to 10, 100 or 400 bar', second: '±0.5% of full scale', io: ['4–20 mA', '0.5–4.5 V'], supply: [8, 32], temp: [-40, 125], ip: 67, use: ['Factory', 'Vehicle', 'Outdoor'],
    options: [
      { key: 'range', label: 'Pressure range', choices: [
        { code: '010', label: '0 to 10 bar', set: { 'Pressure range': '0 to 10 bar, gauge', 'Safe overpressure': '20 bar', 'Burst pressure': '50 bar' } },
        { code: '100', label: '0 to 100 bar', set: { 'Pressure range': '0 to 100 bar, gauge', 'Safe overpressure': '200 bar', 'Burst pressure': '500 bar' } },
        { code: '400', label: '0 to 400 bar', set: { 'Pressure range': '0 to 400 bar, gauge', 'Safe overpressure': '800 bar', 'Burst pressure': '1,600 bar' } }] },
      { key: 'out', label: 'Output', choices: [
        { code: 'A', label: '4–20 mA, 2-wire', set: { 'Output signal': '4–20 mA, 2-wire', 'Load': 'Up to 600 Ω at 24 V', 'Current draw': 'Up to 22 mA' } },
        { code: 'V', label: '0.5–4.5 V, 3-wire', set: { 'Output signal': '0.5–4.5 V, 3-wire', 'Load': '10 kΩ or more', 'Current draw': 'Up to 8 mA' } }] },
      { key: 'thread', label: 'Process thread', choices: [
        { code: 'G', label: 'G1/4 A', set: { 'Process connection': 'G1/4 A, DIN 3852 form E' }, seg: [0, { tag: 'G1/4 A' }] },
        { code: 'N', label: '1/4 NPT', set: { 'Process connection': '1/4-18 NPT' }, seg: [0, { tag: '1/4 NPT', len: 14 }] }] },
    ],
    specs: [
      ['Measurement', [['Measures', 'Gauge pressure'], ['Pressure range', ''], ['Accuracy', '±0.5% of full scale at 25 °C'], ['Total error band', '±1.0% of full scale, −20 to 85 °C'], ['Long-term drift', 'Up to ±0.2% of full scale a year'], ['Response time', '2 ms, 10 to 90%'], ['Safe overpressure', ''], ['Burst pressure', '']]],
      ['Electrical', [['Output signal', ''], ['Load', ''], ['Current draw', ''], ['Reverse polarity', 'Protected to −32 V'], ['Insulation resistance', '100 MΩ or more at 500 V DC'], ['Electrical connection', 'M12, 4-pin, A-coded, male']]],
      ['Mechanical', [['Process connection', ''], ['Tightening torque', '20 to 25 N·m'], ['Wetted parts', 'Stainless steel 316L, FKM seal'], ['Housing', 'Stainless steel 304'], ['Wrench size', '27 mm across flats'], ['Weight', '95 g'], ['Vibration', '20 g, 10 to 2,000 Hz'], ['Shock', '50 g, 11 ms']]],
    ],
    pins: m12([['1', 'Brown', 'Supply +', '8 to 32 V DC'], ['2', 'White', 'Not connected', ''], ['3', 'Blue', 'Signal −, or 0 V', '0 V on the voltage version'], ['4', 'Black', 'Signal out', 'Voltage version only']]),
    fit: ['Compatible with hydraulic oil, engine oil, water, air and nitrogen', 'Check the seal before using it with brake fluid or ammonia', 'Fit a snubber where pumps cause pressure spikes'], box: ['Transmitter', 'FKM sealing ring', 'Calibration record'],
    draw: { kind: 'turned', segs: [{ k: 'thread', len: 12, dia: 13.2, tag: 'G1/4 A', dim: true, hot: true }, { k: 'hex', len: 10, dia: 27, tag: 'Hex 27', dim: true }, { k: 'body', len: 33, dia: 24, tag: 'Ø24', dim: true }, { k: 'thread', len: 13, dia: 12, tag: 'M12 x 1' }] },
  },
  {
    slug: 'pt100-probe-g12', pn: 'TP61', name: 'Pt100 temperature probe, 6 mm sheath', cat: 'Sensors', type: 'Temperature', brand: OWN,
    line: 'A screw-in probe for tanks, pipes and ovens. Choose the length that reaches the middle of the flow.',
    main: '−50 to 400 °C', second: '±0.15 °C at 0 °C', io: ['Pt100', '4–20 mA'], supply: [10, 30], temp: [-40, 85], ip: 65, use: ['Factory', 'Outdoor'],
    options: [
      { key: 'length', label: 'Insertion length', choices: [50, 100, 160].map((l) => ({ code: String(l).padStart(3, '0'), label: `${l} mm`, set: { 'Insertion length': `${l} mm`, 'Weight': `${{ 50: 185, 100: 195, 160: 210 }[l]} g` }, seg: [0, { len: l }] as [number, Partial<Seg>] })) },
      { key: 'class', label: 'Accuracy class', choices: [{ code: 'A', label: 'Class A', set: { 'Accuracy': '±(0.15 + 0.002 × |t|) °C, IEC 60751 class A' } }, { code: 'B', label: 'Class B', set: { 'Accuracy': '±(0.30 + 0.005 × |t|) °C, IEC 60751 class B' } }] },
      { key: 'out', label: 'Output', choices: [{ code: 'R4', label: 'Pt100, 4-wire', set: { 'Output signal': 'Pt100 resistance, 4-wire', 'Measuring current': '1 mA recommended' } }, { code: 'I', label: '4–20 mA in the head', set: { 'Output signal': '4–20 mA, 2-wire, transmitter in the head', 'Measuring current': 'Set by the transmitter' } }] },
    ],
    specs: [
      ['Measurement', [['Measures', 'Temperature of liquid or gas'], ['Measuring range', '−50 to 400 °C at the tip'], ['Accuracy', ''], ['Element', 'Pt100, thin film, 1 element'], ['Response time', '9 s to reach 63%, in water at 0.4 m/s'], ['Minimum immersion', '40 mm']]],
      ['Electrical', [['Output signal', ''], ['Measuring current', ''], ['Insulation resistance', '100 MΩ or more at 500 V DC'], ['Electrical connection', 'Screw terminals in the head, M20 cable entry']]],
      ['Mechanical', [['Insertion length', ''], ['Sheath', '6 mm, stainless steel 316L'], ['Process connection', 'G1/2 A'], ['Head', 'Form B, die-cast aluminium'], ['Pressure rating', '40 bar at 100 °C'], ['Weight', '']]],
    ],
    pins: { title: 'Terminals in the head, Pt100 version', head: ['Terminal', 'Wire', 'Signal', 'Note'], rows: [['1', 'Red', 'Excitation +', ''], ['2', 'Red', 'Sense +', ''], ['3', 'White', 'Sense −', ''], ['4', 'White', 'Excitation −', 'Join 3 and 4 for 3-wire inputs']] },
    fit: ['Reach at least a third of the way into the pipe', 'Use a thermowell if the pipe cannot be drained for service', 'The head stays below 85 °C; add an extension on hot vessels'], box: ['Probe with head', 'M20 cable gland', 'G1/2 sealing ring'],
    draw: { kind: 'turned', segs: [{ k: 'tube', len: 50, dia: 6, tag: 'Ø6', dim: true, hot: true }, { k: 'thread', len: 14, dia: 21, tag: 'G1/2 A', dim: true }, { k: 'hex', len: 10, dia: 27, tag: 'Hex 27' }, { k: 'tube', len: 20, dia: 14 }, { k: 'body', len: 48, dia: 62, tag: 'Head, form B', dim: true }] },
  },
  {
    slug: 'humidity-temperature-rs485', pn: 'HT30', name: 'Humidity and temperature transmitter, wall mount', cat: 'Sensors', type: 'Humidity', brand: A,
    line: 'Reads the air in a store, farm or control room, and shares one RS485 cable with up to 32 units.',
    main: '0 to 100% RH, −40 to 80 °C', second: '±2% RH, ±0.3 °C', io: ['RS485 Modbus', '4–20 mA'], supply: [9, 30], temp: [-40, 80], ip: 65, use: ['Factory', 'Outdoor', 'Building'],
    options: [
      { key: 'out', label: 'Output', choices: [{ code: 'M', label: 'RS485 Modbus RTU', set: { 'Output signal': 'RS485, Modbus RTU, 1,200 to 115,200 baud', 'Current draw': '12 mA at 24 V', 'Update rate': '1 reading a second' } }, { code: '2A', label: 'Two 4–20 mA', set: { 'Output signal': 'Two 4–20 mA loops, humidity and temperature', 'Current draw': 'Up to 45 mA', 'Update rate': '2 readings a second' } }] },
      { key: 'filter', label: 'Sensor filter', choices: [{ code: 'P', label: 'Membrane, dusty air', set: { 'Filter': 'PTFE membrane, 1 µm' } }, { code: 'S', label: 'Sintered steel, wash-down', set: { 'Filter': 'Sintered stainless steel, 20 µm' } }] },
    ],
    specs: [
      ['Measurement', [['Measures', 'Relative humidity and air temperature'], ['Humidity range', '0 to 100% RH, no condensation'], ['Temperature range', '−40 to 80 °C'], ['Humidity accuracy', '±2% RH, 10 to 90% RH at 25 °C'], ['Temperature accuracy', '±0.3 °C, 0 to 60 °C'], ['Dew point', 'Calculated, read over Modbus'], ['Response time', '15 s to reach 63%, moving air'], ['Update rate', '']]],
      ['Electrical', [['Output signal', ''], ['Current draw', ''], ['Units on one cable', 'Up to 32 without a repeater'], ['Surge protection', '1 kV on supply and signal lines'], ['Electrical connection', 'Spring terminals, 0.2 to 1.5 mm²']]],
      ['Mechanical', [['Housing', 'ASA plastic, light grey, UV stable'], ['Filter', ''], ['Mounting', '4 screws, 4.3 mm holes'], ['Cable entry', 'M16 gland, 4 to 8 mm cable'], ['Weight', '160 g']]],
    ],
    pins: { title: 'Terminals, RS485 version', head: ['Terminal', 'Label', 'Signal', 'Note'], rows: [['1', 'V+', 'Supply +', '9 to 30 V DC'], ['2', 'GND', '0 V', 'Join between units'], ['3', 'A', 'RS485 A (D+)', 'Twisted pair'], ['4', 'B', 'RS485 B (D−)', '120 Ω at the last unit']] },
    fit: ['Mount out of direct sun, cable entry facing down', 'Add a radiation shield outdoors', 'Change the filter once a year in dusty air'], box: ['Transmitter', '4 screws and wall plugs', 'M16 cable gland'],
    draw: { kind: 'box', w: 82, h: 80, d: 55, holes: [70, 50, 4.3], r: 4, glands: 1, hot: 'top' },
  },
  {
    slug: 'inductive-sensor-m18', pn: 'IS18', name: 'Inductive proximity sensor, M18, 8 mm', cat: 'Sensors', type: 'Proximity', brand: B,
    line: 'Switches when metal comes within 8 mm. For counting parts, checking position and reading slow gears.',
    main: '8 mm, steel target', second: 'Repeats within 5%', io: ['PNP switch', 'NPN switch'], supply: [10, 30], temp: [-25, 70], ip: 67, use: ['Factory'],
    options: [
      { key: 'out', label: 'Output', choices: [{ code: 'P', label: 'PNP', set: { 'Output type': 'PNP, 3-wire' } }, { code: 'N', label: 'NPN', set: { 'Output type': 'NPN, 3-wire' } }] },
      { key: 'fn', label: 'Contact', choices: [{ code: 'O', label: 'Normally open', set: { 'Contact': 'Normally open' } }, { code: 'C', label: 'Normally closed', set: { 'Contact': 'Normally closed' } }] },
      cable('W'),
    ],
    specs: [
      ['Measurement', [['Detects', 'Metal, without touching it'], ['Rated sensing distance', '8 mm'], ['Assured sensing distance', '0 to 6.4 mm'], ['Standard target', 'Mild steel, 24 × 24 × 1 mm'], ['Correction for other metals', 'Stainless 0.7, brass 0.45, aluminium 0.4'], ['Repeat accuracy', '5% of the sensing distance'], ['Hysteresis', '3 to 15%'], ['Switching frequency', '500 Hz']]],
      ['Electrical', [['Output type', ''], ['Contact', ''], ['Load current', 'Up to 200 mA'], ['Voltage drop', 'Up to 2 V'], ['No-load current', 'Up to 10 mA'], ['Protection', 'Short circuit and reverse polarity'], ['Indicator', 'Yellow light, visible from 4 sides']]],
      ['Mechanical', [['Thread', 'M18 × 1'], ['Mounting', 'Not flush: keep metal 16 mm clear'], ['Housing', 'Nickel-plated brass'], ['Sensing face', 'PBT plastic'], ['Tightening torque', 'Up to 25 N·m'], ['Cable', ''], ['Weight', '110 g with 2 m cable']]],
    ],
    pins: { title: 'Cable, 3 cores', head: ['Core', 'Wire', 'Signal', 'Note'], rows: [['1', 'Brown', 'Supply +', '10 to 30 V DC'], ['2', 'Blue', '0 V', ''], ['3', 'Black', 'Switched output', 'Load to 0 V (PNP) or to + (NPN)']] },
    fit: ['Keep two sensors at least 48 mm apart, side by side', 'Set the gap to 80% of the sensing distance', 'PNP suits most PLC inputs in Thailand and Europe; check yours'], box: ['Sensor with cable', '2 lock nuts', '2 toothed washers'],
    draw: { kind: 'turned', segs: [{ k: 'body', len: 10, dia: 16.5, tag: 'Sensing face', dim: true, hot: true }, { k: 'thread', len: 48, dia: 18, tag: 'M18 x 1', dim: true }, { k: 'body', len: 12, dia: 16 }, { k: 'cable', len: 22, dia: 4.6, tag: 'Cable Ø4.6' }] },
  },
  {
    slug: 'ultrasonic-level-m30', pn: 'UL30', name: 'Ultrasonic level and distance sensor, M30', cat: 'Sensors', type: 'Level and distance', brand: B,
    line: 'Reads the level in an open tank or bin from above, with nothing touching the contents.',
    main: '0.3 to 3 m', second: '±1% of the reading', io: ['4–20 mA', '0–10 V', 'IO-Link'], supply: [12, 30], temp: [-25, 70], ip: 67, use: ['Factory', 'Outdoor'],
    options: [
      { key: 'out', label: 'Output', choices: [{ code: 'I', label: '4–20 mA', set: { 'Output signal': '4–20 mA, rising or falling' } }, { code: 'U', label: '0–10 V', set: { 'Output signal': '0–10 V, rising or falling' } }, { code: 'L', label: 'IO-Link', set: { 'Output signal': 'IO-Link 1.1, COM2, 38.4 kBd' } }] },
      { key: 'face', label: 'Sensing face', choices: [{ code: 'E', label: 'Standard', set: { 'Sensing face': 'Epoxy and glass' } }, { code: 'T', label: 'Chemical-resistant', set: { 'Sensing face': 'PTFE film' } }] },
    ],
    specs: [
      ['Measurement', [['Measures', 'Distance to liquid, grain or a flat surface'], ['Measuring range', '0.3 to 3 m'], ['Blind zone', '0 to 0.3 m'], ['Accuracy', '±1% of the reading, temperature compensated'], ['Resolution', '1 mm'], ['Beam angle', '15° in total'], ['Response time', '150 ms'], ['Sound frequency', '120 kHz']]],
      ['Electrical', [['Output signal', ''], ['Current draw', 'Up to 50 mA'], ['Protection', 'Short circuit and reverse polarity'], ['Setup', 'Teach button, or a wire on pin 2'], ['Electrical connection', 'M12, 4-pin, A-coded, male']]],
      ['Mechanical', [['Thread', 'M30 × 1.5'], ['Housing', 'Nickel-plated brass'], ['Sensing face', ''], ['Tightening torque', 'Up to 40 N·m'], ['Weight', '210 g']]],
    ],
    pins: m12([['1', 'Brown', 'Supply +', '12 to 30 V DC'], ['2', 'White', 'Teach input', 'Join to + for 2 s'], ['3', 'Blue', '0 V', ''], ['4', 'Black', 'Signal out, or IO-Link', '']]),
    fit: ['Keep the full tank level below the 0.3 m blind zone', 'Foam and steam absorb the sound; ask us about radar instead', 'Mount at least 0.4 m from the tank wall'], box: ['Sensor', '2 lock nuts', 'Setup card'],
    draw: { kind: 'turned', segs: [{ k: 'body', len: 9, dia: 28, tag: 'Sensing face', hot: true }, { k: 'thread', len: 62, dia: 30, tag: 'M30 x 1.5', dim: true }, { k: 'body', len: 14, dia: 26 }, { k: 'thread', len: 13, dia: 12, tag: 'M12 x 1' }] },
  },
  {
    slug: 'accelerometer-iepe-100', pn: 'VA10', name: 'Vibration sensor, 100 mV/g, top connector', cat: 'Sensors', type: 'Vibration', brand: A,
    line: 'Bolts to a motor, pump or gearbox and picks up bearing wear before anyone can hear it.',
    main: '±50 g, 0.5 Hz to 10 kHz', second: '±10% sensitivity', io: ['IEPE', '4–20 mA'], supply: [18, 30], temp: [-50, 120], ip: 68, use: ['Factory', 'Outdoor'],
    options: [
      { key: 'out', label: 'Output', choices: [{ code: 'E', label: 'IEPE, raw vibration', set: { 'Output signal': 'IEPE, 100 mV/g', 'Frequency range': '0.5 Hz to 10 kHz (±3 dB)', 'Supply current': '2 to 10 mA constant current' } }, { code: 'I', label: '4–20 mA, overall level', set: { 'Output signal': '4–20 mA for 0 to 25 mm/s RMS', 'Frequency range': '10 Hz to 1 kHz', 'Supply current': 'Loop powered' } }] },
      { key: 'stud', label: 'Mounting stud', choices: [{ code: 'M6', label: 'M6', set: { 'Mounting thread': 'M6 × 1 stud, supplied' } }, { code: 'M8', label: 'M8', set: { 'Mounting thread': 'M8 × 1.25 stud, supplied' } }] },
    ],
    specs: [
      ['Measurement', [['Measures', 'Acceleration in one axis'], ['Measuring range', '±50 g'], ['Frequency range', ''], ['Sensitivity tolerance', '±10% at 25 °C, 100 Hz'], ['Resonance', '25 kHz'], ['Cross-axis sensitivity', 'Under 5%'], ['Noise', '300 µg RMS, 2 Hz to 10 kHz']]],
      ['Electrical', [['Output signal', ''], ['Supply current', ''], ['Bias voltage', '10 to 14 V DC'], ['Settling time', 'Under 2 s'], ['Case isolation', 'Over 100 MΩ'], ['Electrical connection', 'M12, 4-pin, A-coded, male']]],
      ['Mechanical', [['Mounting thread', ''], ['Tightening torque', '4 to 6 N·m'], ['Housing', 'Stainless steel 316L, welded'], ['Wrench size', '22 mm across flats'], ['Shock limit', '5,000 g peak'], ['Weight', '85 g']]],
    ],
    pins: m12([['1', 'Brown', 'Supply and signal +', '18 to 30 V DC'], ['2', 'White', 'Signal −', ''], ['3', 'Blue', 'Not connected', ''], ['4', 'Black', 'Shield', 'Ground at one end only']]),
    fit: ['Mount on clean, flat metal close to the bearing', 'A magnet base lowers the usable frequency to about 2 kHz', 'The IEPE version needs an input that supplies constant current'], box: ['Sensor', 'Mounting stud', 'Calibration record'],
    draw: { kind: 'turned', segs: [{ k: 'thread', len: 7, dia: 8, tag: 'Stud', hot: true }, { k: 'hex', len: 14, dia: 22, tag: 'Hex 22', dim: true }, { k: 'body', len: 26, dia: 20, tag: 'Ø20', dim: true }, { k: 'thread', len: 12, dia: 12, tag: 'M12 x 1' }] },
  },
  {
    slug: 'split-core-current-sensor', pn: 'CT24', name: 'Split-core current sensor, 24 mm opening', cat: 'Sensors', type: 'Current', brand: OWN,
    line: 'Clips around a live cable to measure its current. No cutting, no rewiring, no shutdown.',
    main: '100, 200 or 400 A AC', second: '±1% of the reading', io: ['333 mV AC', '4–20 mA'], supply: [12, 30], temp: [-25, 70], ip: 20, use: ['Factory', 'Building'],
    options: [
      { key: 'range', label: 'Rated current', choices: [100, 200, 400].map((a) => ({ code: String(a), label: `${a} A`, set: { 'Rated current': `${a} A AC`, 'Highest continuous current': `${a * 1.2} A AC` } })) },
      { key: 'out', label: 'Output', choices: [{ code: 'V', label: '333 mV AC, no supply', set: { 'Output signal': '333 mV AC at rated current', 'Power needed': 'None, powered by the cable' } }, { code: 'I', label: '4–20 mA', set: { 'Output signal': '4–20 mA, RMS, 2-wire', 'Power needed': '12 to 30 V DC loop' } }] },
    ],
    specs: [
      ['Measurement', [['Measures', 'AC current, without contact'], ['Rated current', ''], ['Highest continuous current', ''], ['Accuracy', '±1% of the reading, 10 to 120% of rated current'], ['Phase error', 'Under 1°'], ['Frequency', '50 to 400 Hz']]],
      ['Electrical', [['Output signal', ''], ['Power needed', ''], ['Insulation', '600 V AC, category III'], ['Test voltage', '3 kV AC for 1 minute'], ['Electrical connection', 'Twisted pair, 1.5 m, 0.5 mm²']]],
      ['Mechanical', [['Opening', '24 mm'], ['Housing', 'PA66 plastic, UL94 V-0'], ['Core', 'Ferrite, spring latch'], ['Mounting', 'On the cable, with a tie slot'], ['Weight', '190 g']]],
    ],
    pins: { title: 'Lead wires', head: ['Wire', 'Colour', 'Signal', 'Note'], rows: [['1', 'White', 'Signal +', 'Arrow on the case points to the load'], ['2', 'Black', 'Signal −', '']] },
    fit: ['Close it around one conductor only, not the whole cable', 'Keep the two core faces clean so they meet', 'Fit it with the panel made safe by a qualified electrician'], box: ['Sensor with leads', 'Cable tie'],
    draw: { kind: 'box', w: 58, h: 76, d: 34, holes: [0, 0, 0], r: 5, window: 24 },
  },
  {
    slug: 'hall-speed-sensor-m12', pn: 'HS12', name: 'Gear tooth speed sensor, M12, sealed for vehicles', cat: 'Sensors', type: 'Speed', brand: A,
    line: 'Counts gear teeth or wheel bolts, from standstill to 15,000 pulses a second.',
    main: '0 to 15 kHz', second: '0.5 to 2 mm air gap', io: ['NPN switch', 'CAN'], supply: [5, 24], temp: [-40, 150], ip: 68, use: ['Vehicle', 'Factory'],
    options: [
      { key: 'len', label: 'Thread length', choices: [30, 45].map((l) => ({ code: String(l), label: `${l} mm`, set: { 'Thread': `M12 × 1, ${l} mm long`, 'Weight': `${l === 30 ? 38 : 46} g` }, seg: [1, { len: l }] as [number, Partial<Seg>] })) },
      { key: 'out', label: 'Output', choices: [{ code: 'N', label: 'NPN pulse', set: { 'Output signal': 'Open collector, 1 pulse a tooth', 'Current draw': 'Up to 10 mA' } }, { code: 'C', label: 'CAN, speed in rpm', set: { 'Output signal': 'CAN 2.0B, 500 kbit/s, 100 messages a second', 'Current draw': 'Up to 35 mA' } }] },
    ],
    specs: [
      ['Measurement', [['Detects', 'Steel teeth or bolts passing the tip'], ['Frequency range', '0 to 15 kHz'], ['Air gap', '0.5 to 2 mm'], ['Smallest tooth', '2.5 mm wide, 3 mm gap, 3 mm deep'], ['Duty cycle', '50% ±10%']]],
      ['Electrical', [['Output signal', ''], ['Current draw', ''], ['Output load', 'Up to 25 mA'], ['Protection', 'Reverse polarity, load dump to 40 V'], ['Electrical connection', '3-way sealed vehicle connector']]],
      ['Mechanical', [['Thread', ''], ['Housing', 'Stainless steel 303'], ['Tightening torque', 'Up to 10 N·m'], ['Cable', '0.5 m, FEP, 150 °C'], ['Vibration', '50 g, 10 to 2,000 Hz'], ['Weight', '']]],
    ],
    pins: { title: 'Vehicle connector, 3-way', head: ['Pin', 'Wire', 'Signal', 'Note'], rows: [['1', 'Red', 'Supply +', '5 to 24 V DC'], ['2', 'Black', '0 V', ''], ['3', 'White', 'Signal', 'Add a 2.2 kΩ pull-up if the logger has none']] },
    fit: ['Set a 1 mm gap at the closest tooth', 'Keep it away from brake discs above 150 °C', 'Turn the flat on the body to face the direction of travel'], box: ['Sensor', '2 lock nuts', 'Mating connector'],
    draw: { kind: 'turned', segs: [{ k: 'body', len: 5, dia: 10, tag: 'Tip', hot: true }, { k: 'thread', len: 30, dia: 12, tag: 'M12 x 1', dim: true }, { k: 'hex', len: 6, dia: 14, tag: 'Hex 14' }, { k: 'cable', len: 18, dia: 5, tag: 'Cable Ø5' }] },
  },
  {
    slug: 'gnss-imu-can-module', pn: 'GM25', name: 'GNSS and motion module with CAN, 25 Hz', cat: 'Sensors', type: 'Position and motion', brand: OWN,
    line: 'Position, speed, lean and G-force for a car, motorcycle or machine, on one CAN connector.',
    main: '25 Hz position, ±16 g', second: '1.5 m position', io: ['CAN', 'RS232'], supply: [8, 32], temp: [-30, 75], ip: 67, use: ['Vehicle', 'Outdoor'],
    options: [
      { key: 'ant', label: 'Antenna', choices: [{ code: 'I', label: 'Built in', set: { 'Antenna': 'Built in, facing the lid', 'Position accuracy': '2.0 m, open sky' } }, { code: 'X', label: 'External, SMA', set: { 'Antenna': 'External, SMA female, 3 V active', 'Position accuracy': '1.5 m, open sky' } }] },
      { key: 'bus', label: 'Data', choices: [{ code: 'C', label: 'CAN', set: { 'Output signal': 'CAN 2.0B, 125 kbit/s to 1 Mbit/s' } }, { code: 'S', label: 'CAN and RS232', set: { 'Output signal': 'CAN 2.0B, and NMEA over RS232' } }] },
    ],
    specs: [
      ['Measurement', [['Measures', 'Position, speed, heading, acceleration, turn rate'], ['Position update', '25 Hz'], ['Position accuracy', ''], ['Speed accuracy', '0.05 m/s'], ['Satellites', 'GPS, Galileo, GLONASS, BeiDou'], ['First fix', '26 s cold, 2 s warm'], ['Acceleration range', '±16 g, 3 axes'], ['Turn rate range', '±2,000° a second, 3 axes'], ['Motion update', '100 Hz']]],
      ['Electrical', [['Output signal', ''], ['Current draw', '65 mA at 12 V'], ['Antenna', ''], ['Protection', 'Reverse polarity, load dump to 60 V'], ['Bus termination', '120 Ω, switched by command'], ['Electrical connection', 'M12, 5-pin, A-coded, male']]],
      ['Mechanical', [['Housing', 'Glass-filled PA, sealed'], ['Mounting', '4 screws, M4'], ['Vibration', '10 g, 10 to 500 Hz'], ['Weight', '95 g']]],
    ],
    pins: { title: 'M12 connector, 5-pin, A-coded', head: ['Pin', 'Wire', 'Signal', 'Note'], rows: [['1', 'Brown', 'Supply +', '8 to 32 V DC'], ['2', 'White', 'RS232 out', 'Second data option only'], ['3', 'Blue', '0 V', ''], ['4', 'Black', 'CAN high', ''], ['5', 'Grey', 'CAN low', 'Twist with CAN high']] },
    fit: ['Mount flat, lid to the sky, away from carbon panels', 'Note the arrow: it points to the front of the vehicle', 'A CAN database file (DBC) describes every message'], box: ['Module', '4 rubber mounts', 'CAN database file'],
    draw: { kind: 'box', w: 74, h: 54, d: 24, holes: [64, 44, 4.3], r: 5, glands: 1, hot: 'base' },
  },
  {
    slug: 'light-uv-rs485', pn: 'LX15', name: 'Sunlight sensor for solar and farm sites', cat: 'Sensors', type: 'Light', brand: B,
    line: 'Measures how much sun reaches a panel or a crop, to compare with what the site produces.',
    main: '0 to 1,600 W/m²', second: '±5% a day', io: ['RS485 Modbus', '0–10 V'], supply: [9, 30], temp: [-40, 80], ip: 67, use: ['Outdoor'],
    options: [{ key: 'out', label: 'Output', choices: [{ code: 'M', label: 'RS485 Modbus RTU', set: { 'Output signal': 'RS485, Modbus RTU' } }, { code: 'U', label: '0–10 V', set: { 'Output signal': '0–10 V for 0 to 1,600 W/m²' } }] }, cable()],
    specs: [
      ['Measurement', [['Measures', 'Solar irradiance'], ['Measuring range', '0 to 1,600 W/m²'], ['Spectral range', '400 to 1,100 nm'], ['Accuracy', '±5% on the daily total'], ['Angle error', 'Under 5% to 75° from vertical'], ['Response time', 'Under 1 s'], ['Long-term drift', 'Under 2% a year']]],
      ['Electrical', [['Output signal', ''], ['Current draw', '8 mA at 24 V'], ['Surge protection', '2 kV on supply and signal lines'], ['Electrical connection', 'Fixed cable, 4 cores']]],
      ['Mechanical', [['Housing', 'Anodised aluminium, silver'], ['Diffuser', 'PTFE, self-draining'], ['Cable', ''], ['Mounting', '3 levelling screws, bubble level'], ['Weight', '240 g']]],
    ],
    pins: { title: 'Cable, 4 cores', head: ['Core', 'Wire', 'Signal', 'Note'], rows: [['1', 'Brown', 'Supply +', '9 to 30 V DC'], ['2', 'Black', '0 V', ''], ['3', 'Yellow', 'RS485 A, or 0–10 V', ''], ['4', 'Blue', 'RS485 B', 'RS485 version only']] },
    fit: ['Mount in the same plane as the panels, clear of shade', 'Wipe the diffuser when you clean the panels', 'Return for calibration every two years'], box: ['Sensor with cable', 'Mounting plate', 'Calibration record'],
    draw: { kind: 'turned', segs: [{ k: 'body', len: 8, dia: 22, tag: 'Diffuser', hot: true }, { k: 'body', len: 30, dia: 56, tag: 'Ø56', dim: true }, { k: 'body', len: 8, dia: 72, tag: 'Base Ø72', dim: true }, { k: 'cable', len: 16, dia: 6 }] },
  },
  {
    slug: 'linux-gateway-board', pn: 'LG40', name: 'Embedded Linux gateway board, dual Ethernet', cat: 'Boards', type: 'Linux computer', brand: OWN,
    line: 'Runs Linux and your own software next to the machine, and talks to it over CAN and RS485.',
    main: '4 × Cortex-A53, 1.6 GHz', second: '2 or 4 GB RAM', io: ['Ethernet', 'CAN', 'RS485 Modbus', 'USB', 'Wi-Fi'], supply: [9, 36], temp: [-40, 85], ip: 0, use: ['Factory', 'Vehicle', 'Outdoor'],
    options: [
      { key: 'ram', label: 'Memory', choices: [{ code: '2G', label: '2 GB', set: { 'Memory': '2 GB LPDDR4' } }, { code: '4G', label: '4 GB', set: { 'Memory': '4 GB LPDDR4' } }] },
      { key: 'store', label: 'Storage', choices: [{ code: '16', label: '16 GB', set: { 'Storage': '16 GB eMMC, plus microSD' } }, { code: '64', label: '64 GB', set: { 'Storage': '64 GB eMMC, plus microSD' } }] },
      { key: 'radio', label: 'Wireless', choices: [{ code: 'N', label: 'None', set: { 'Wireless': 'None fitted' } }, { code: 'W', label: 'Wi-Fi and Bluetooth', set: { 'Wireless': 'Wi-Fi 5 and Bluetooth 5, 2 U.FL antenna sockets' } }] },
    ],
    specs: [
      ['Processing', [['Processor', '4 × Cortex-A53 at 1.6 GHz, 1 × Cortex-M4 at 400 MHz'], ['Memory', ''], ['Storage', ''], ['Clock', 'Real-time clock with battery holder'], ['Watchdog', 'Hardware, 1 to 128 s']]],
      ['Connections', [['Ethernet', '2 × 1 Gbit/s, RJ45'], ['CAN', '2 × CAN FD, isolated'], ['RS485', '2 × isolated, up to 1 Mbit/s'], ['USB', '2 × USB 2.0 type A, 1 × USB-C for setup'], ['Digital inputs', '4, isolated, 0 to 30 V'], ['Digital outputs', '2, up to 500 mA'], ['Display', 'LVDS, 1,920 × 1,080'], ['Expansion', 'M.2 key B for LTE, 40-pin header'], ['Wireless', '']]],
      ['Software', [['Operating system', 'Yocto Linux, kernel 6.6'], ['Updates', 'Two system copies, returns to the last good one'], ['Languages', 'C, C++, Python, Node.js, containers'], ['Source', 'Board support package with build instructions']]],
      ['Electrical', [['Power use', '3 W idle, 7 W at full load'], ['Protection', 'Reverse polarity, surge to 60 V'], ['Power connector', '2-way screw terminal, 5.08 mm']]],
      ['Mechanical', [['Mounting', '4 holes, 3.2 mm'], ['Cooling', 'No fan, heat spreader fitted'], ['Weight', '118 g']]],
    ],
    pins: { title: 'Field connector J4, 5.08 mm screw terminals', head: ['Pin', 'Label', 'Signal', 'Note'], rows: [['1', 'V+', 'Supply +', '9 to 36 V DC'], ['2', 'GND', '0 V', ''], ['3', 'C1H', 'CAN 1 high', ''], ['4', 'C1L', 'CAN 1 low', ''], ['5', 'A1', 'RS485 1 A', ''], ['6', 'B1', 'RS485 1 B', '120 Ω by jumper JP3']] },
    fit: ['Boots to your application in about 12 s', 'Leave 10 mm above the board for air', 'Remote updates work over Ethernet or LTE'], box: ['Board with heat spreader', 'Screw terminal plugs', 'USB-C setup cable'],
    draw: { kind: 'board', w: 146, h: 102, holes: [4, 4], parts: [{ k: 'hot', x: 12, y: 86, w: 58, h: 14, t: 'Field connector J4' }, { k: 'conn', x: 78, y: 84, w: 17, h: 18, t: 'LAN' }, { k: 'conn', x: 98, y: 84, w: 17, h: 18, t: 'LAN' }, { k: 'conn', x: 119, y: 85, w: 15, h: 17, t: 'USB' }, { k: 'chip', x: 52, y: 32, w: 26, h: 26, t: 'CPU' }, { k: 'chip', x: 84, y: 34, w: 18, h: 13, t: 'RAM' }, { k: 'chip', x: 84, y: 52, w: 18, h: 13, t: 'eMMC' }, { k: 'can', x: 14, y: 30, w: 22, h: 30, t: 'Power' }, { k: 'pins', x: 44, y: 5, w: 62, h: 7 }, { k: 'conn', x: 112, y: 22, w: 26, h: 44, t: 'M.2' }] },
  },
  {
    slug: 'edge-ai-camera-board', pn: 'AI60', name: 'Edge AI board for cameras, 6 TOPS', cat: 'Boards', type: 'AI computer', brand: A,
    line: 'Runs a trained vision model beside the camera, so pictures never need to leave the site.',
    main: '8 cores, 6 TOPS AI unit', second: '4, 8 or 16 GB RAM', io: ['Ethernet', 'USB', 'Wi-Fi', 'I2C and SPI'], supply: [12, 24], temp: [-20, 70], ip: 0, use: ['Factory', 'Outdoor', 'Lab'],
    options: [
      { key: 'ram', label: 'Memory', choices: [4, 8, 16].map((g) => ({ code: `${g}G`, label: `${g} GB`, set: { 'Memory': `${g} GB LPDDR4X` } })) },
      { key: 'cam', label: 'Camera inputs', choices: [{ code: 'C2', label: '2 cameras', set: { 'Camera inputs': '2 × MIPI CSI, 4 lanes each' } }, { code: 'C4', label: '4 cameras', set: { 'Camera inputs': '4 × MIPI CSI, 2 lanes each' } }] },
    ],
    specs: [
      ['Processing', [['Processor', '4 × Cortex-A76 at 2.4 GHz, 4 × Cortex-A55 at 1.8 GHz'], ['AI unit', '6 TOPS, INT8'], ['Typical speed', '30 pictures a second, 640 × 640 object detection'], ['Memory', ''], ['Storage', '32 GB eMMC, M.2 key M for NVMe'], ['Video', 'Decodes 8K at 60 fps, encodes 8K at 30 fps']]],
      ['Connections', [['Camera inputs', ''], ['Ethernet', '2 × 1 Gbit/s, one powers a camera (PoE)'], ['USB', '2 × USB 3.0 type A, 1 × USB-C'], ['Display', 'HDMI 2.1'], ['Header', '40-pin with I2C, SPI, UART, PWM'], ['Wireless', 'M.2 key E for Wi-Fi 6']]],
      ['Software', [['Operating system', 'Debian 12 or Yocto Linux'], ['AI formats', 'ONNX, TensorFlow Lite, PyTorch through a converter'], ['Examples', 'Detection, counting, reading gauges']]],
      ['Electrical', [['Power use', '5 W idle, 18 W at full load'], ['Protection', 'Reverse polarity and over-current'], ['Power connector', '5.5 × 2.1 mm jack, or 2-way terminal']]],
      ['Mechanical', [['Mounting', '4 holes, 3.2 mm'], ['Cooling', 'Heatsink fitted, header for a fan'], ['Weight', '142 g']]],
    ],
    pins: { title: 'Header J1, first 10 of 40 pins', head: ['Pin', 'Label', 'Signal', 'Note'], rows: [['1', '3V3', '3.3 V out', 'Up to 500 mA'], ['2', '5V', '5 V out', 'Up to 1 A'], ['3', 'SDA', 'I2C data', '3.3 V'], ['5', 'SCL', 'I2C clock', '3.3 V'], ['6', 'GND', '0 V', ''], ['8', 'TX', 'UART out', '3.3 V'], ['10', 'RX', 'UART in', '3.3 V']] },
    fit: ['Speed depends on your model: send it and we can test', 'Above 50 °C, add the fan', 'Camera cables up to 300 mm; use Ethernet cameras beyond that'], box: ['Board with heatsink', '24 V power supply', 'microSD card with examples'],
    draw: { kind: 'board', w: 110, h: 90, holes: [4, 4], parts: [{ k: 'hot', x: 8, y: 14, w: 9, h: 26, t: 'CAM 1' }, { k: 'hot', x: 8, y: 46, w: 9, h: 26, t: 'CAM 2' }, { k: 'can', x: 32, y: 24, w: 38, h: 38, t: 'CPU and AI' }, { k: 'chip', x: 76, y: 24, w: 15, h: 16, t: 'RAM' }, { k: 'chip', x: 76, y: 45, w: 15, h: 16, t: 'RAM' }, { k: 'pins', x: 26, y: 5, w: 58, h: 7 }, { k: 'conn', x: 14, y: 74, w: 17, h: 16, t: 'LAN' }, { k: 'conn', x: 34, y: 74, w: 17, h: 16, t: 'LAN' }, { k: 'conn', x: 55, y: 75, w: 15, h: 15, t: 'USB' }, { k: 'conn', x: 74, y: 78, w: 19, h: 12, t: 'HDMI' }] },
  },
  {
    slug: 'motor-control-dev-board', pn: 'MC48', name: 'Development board, Cortex-M7, 480 MHz', cat: 'Boards', type: 'Microcontroller', brand: B,
    line: 'For writing and testing firmware before the custom board arrives. Debugger built in.',
    main: '1 × Cortex-M7, 480 MHz', second: '1 MB RAM, 2 MB flash', io: ['CAN', 'USB', 'Ethernet', 'I2C and SPI'], supply: [5, 12], temp: [0, 60], ip: 0, use: ['Lab'],
    options: [{ key: 'hdr', label: 'Headers', choices: [{ code: 'S', label: 'Soldered', set: { 'Headers': 'Female headers, soldered' } }, { code: 'U', label: 'Loose', set: { 'Headers': 'Supplied loose' } }] }],
    specs: [
      ['Processing', [['Processor', '1 × Cortex-M7 at 480 MHz, with floating point'], ['Memory', '1 MB RAM'], ['Storage', '2 MB flash, 16 MB external flash'], ['Debugger', 'Built in, over USB-C']]],
      ['Connections', [['CAN', '2 × CAN FD, one with transceiver'], ['Ethernet', '1 × 100 Mbit/s, RJ45'], ['USB', '1 × USB-C device or host'], ['Analogue inputs', '16 channels, 16 bit, 3.6 million samples a second'], ['PWM', '12 channels for motor control'], ['Serial', '4 × UART, 3 × SPI, 3 × I2C'], ['Headers', '']]],
      ['Software', [['Operating system', 'FreeRTOS, Zephyr or none'], ['Languages', 'C, C++, Rust'], ['Examples', 'CAN logger, motor drive, Modbus slave']]],
      ['Electrical', [['Logic level', '3.3 V, most pins accept 5 V'], ['Power use', '1.2 W typical'], ['Power connector', 'USB-C, or VIN pin at 5 to 12 V']]],
      ['Mechanical', [['Mounting', '4 holes, 3.2 mm'], ['Weight', '46 g']]],
    ],
    pins: { title: 'CAN terminal J6', head: ['Pin', 'Label', 'Signal', 'Note'], rows: [['1', 'CH', 'CAN high', ''], ['2', 'CL', 'CAN low', ''], ['3', 'GND', '0 V', '120 Ω by solder bridge SB2']] },
    fit: ['Made for the bench, not for installing in a machine', 'All schematics are included, so you can copy the design', 'One USB-C cable gives power, debugging and a serial port'], box: ['Board', 'USB-C cable', 'Pin map card'],
    draw: { kind: 'board', w: 100, h: 66, holes: [4, 4], parts: [{ k: 'pins', x: 14, y: 5, w: 72, h: 7 }, { k: 'pins', x: 14, y: 54, w: 72, h: 7 }, { k: 'chip', x: 42, y: 24, w: 19, h: 19, t: 'MCU' }, { k: 'chip', x: 68, y: 26, w: 10, h: 10 }, { k: 'conn', x: 0, y: 24, w: 10, h: 12, t: '' }, { k: 'conn', x: 84, y: 22, w: 16, h: 18, t: 'LAN' }, { k: 'hot', x: 16, y: 24, w: 18, h: 13, t: 'CAN' }] },
  },
  {
    slug: 'lte-telemetry-board', pn: 'LT12', name: 'LTE telemetry board with GNSS and CAN', cat: 'Boards', type: 'Cellular gateway', brand: OWN,
    line: 'Sends data from a vehicle or a remote site over the mobile network, and stores it when the signal drops.',
    main: '1 × Cortex-M33, LTE Cat 1', second: '32 MB offline storage', io: ['LTE', 'CAN', 'RS485 Modbus', 'I2C and SPI'], supply: [9, 36], temp: [-40, 85], ip: 0, use: ['Vehicle', 'Outdoor', 'Factory'],
    options: [
      { key: 'sim', label: 'SIM', choices: [{ code: 'N', label: 'Nano SIM', set: { 'SIM': 'Nano SIM holder, locking' } }, { code: 'E', label: 'eSIM', set: { 'SIM': 'eSIM soldered, plus nano SIM holder' } }] },
      { key: 'bat', label: 'Backup battery', choices: [{ code: '0', label: 'None', set: { 'Backup': 'None fitted' } }, { code: 'B', label: '1,000 mAh', set: { 'Backup': 'Li-ion 1,000 mAh, about 4 hours, 0 to 45 °C charging' } }] },
    ],
    specs: [
      ['Processing', [['Processor', '1 × Cortex-M33 at 160 MHz'], ['Memory', '786 KB RAM, 2 MB flash'], ['Offline storage', '32 MB, about 7 days at one record a second'], ['Security', 'Secure element for keys, signed updates']]],
      ['Connections', [['Mobile network', 'LTE Cat 1 bis, bands 1, 3, 5, 8, 28, 40, 41'], ['SIM', ''], ['Position', 'GNSS, 10 Hz, 2.5 m'], ['CAN', '2 × CAN FD'], ['RS485', '1 × isolated'], ['Analogue inputs', '4, 0 to 30 V, 12 bit'], ['Digital inputs', '4, 0 to 30 V, one wakes the board'], ['Antennas', '2 × SMA, LTE and GNSS']]],
      ['Software', [['Protocols', 'MQTT, HTTPS, Modbus RTU'], ['Updates', 'Over the air, returns to the last good version'], ['Setup', 'By USB-C or remotely']]],
      ['Electrical', [['Current draw', '85 mA sending, 1.5 mA asleep, at 12 V'], ['Protection', 'Reverse polarity, load dump to 60 V'], ['Backup', ''], ['Power connector', '12-way sealed connector']]],
      ['Mechanical', [['Mounting', '4 holes, 3.2 mm'], ['Weight', '58 g without battery']]],
    ],
    pins: { title: 'Field connector J2, 12-way, first 8 pins', head: ['Pin', 'Label', 'Signal', 'Note'], rows: [['1', 'V+', 'Supply +', '9 to 36 V DC'], ['2', 'GND', '0 V', ''], ['3', 'IGN', 'Ignition input', 'Wakes the board'], ['4', 'C1H', 'CAN 1 high', ''], ['5', 'C1L', 'CAN 1 low', ''], ['6', 'A', 'RS485 A', ''], ['7', 'B', 'RS485 B', ''], ['8', 'AI1', 'Analogue input 1', '0 to 30 V']] },
    fit: ['Check the network covers the site before you order', 'Keep the GNSS antenna in view of the sky', 'Data goes to your own server or to ours'], box: ['Board', 'LTE and GNSS antennas', 'Mating connector with crimps'],
    draw: { kind: 'board', w: 96, h: 72, holes: [4, 4], parts: [{ k: 'hot', x: 12, y: 58, w: 50, h: 14, t: 'Field connector J2' }, { k: 'can', x: 40, y: 16, w: 26, h: 28, t: 'LTE' }, { k: 'chip', x: 18, y: 26, w: 14, h: 14, t: 'MCU' }, { k: 'can', x: 72, y: 24, w: 14, h: 14 }, { k: 'conn', x: 34, y: 0, w: 10, h: 9 }, { k: 'conn', x: 60, y: 0, w: 10, h: 9 }, { k: 'conn', x: 70, y: 56, w: 14, h: 14, t: 'SIM' }] },
  },
  {
    slug: 'analog-input-board-8ch', pn: 'AN08', name: '8-channel input board, 4–20 mA and 0–10 V', cat: 'Boards', type: 'Input and output', brand: OWN,
    line: 'Turns eight ordinary sensor signals into readings any computer can fetch over RS485 or CAN.',
    main: '8 inputs, 16 or 24 bit', second: '±0.1% of full scale', io: ['RS485 Modbus', 'CAN'], supply: [12, 30], temp: [-40, 85], ip: 0, use: ['Factory', 'Building', 'Outdoor'],
    options: [
      { key: 'bits', label: 'Resolution', choices: [{ code: '16', label: '16 bit, fast', set: { 'Resolution': '16 bit', 'Sample rate': '1,000 readings a second, each channel' } }, { code: '24', label: '24 bit, precise', set: { 'Resolution': '24 bit', 'Sample rate': '50 readings a second, each channel' } }] },
      { key: 'bus', label: 'Data', choices: [{ code: 'M', label: 'RS485 Modbus RTU', set: { 'Output signal': 'RS485, Modbus RTU, isolated' } }, { code: 'C', label: 'CAN', set: { 'Output signal': 'CAN 2.0B, up to 1 Mbit/s, isolated' } }] },
    ],
    specs: [
      ['Processing', [['Channels', '8, each set to current or voltage'], ['Input ranges', '4–20 mA, 0–20 mA, 0–10 V, ±10 V'], ['Resolution', ''], ['Sample rate', ''], ['Accuracy', '±0.1% of full scale at 25 °C'], ['Input resistance', '100 Ω for current, 1 MΩ for voltage']]],
      ['Connections', [['Output signal', ''], ['Sensor supply', '24 V, 200 mA in total, short-circuit proof'], ['Address', '1 to 63, by switches'], ['Indicators', 'One light a channel: green in range, red outside']]],
      ['Electrical', [['Power use', '1.8 W without sensors'], ['Isolation', '1.5 kV between field, data and supply'], ['Protection', 'Inputs survive 30 V'], ['Terminals', 'Plug-in, 3.5 mm, 0.2 to 1.5 mm²']]],
      ['Mechanical', [['Mounting', '4 holes, 3.2 mm, or DIN rail clip'], ['Weight', '88 g']]],
    ],
    pins: { title: 'Input connector, repeated for each channel', head: ['Pin', 'Label', 'Signal', 'Note'], rows: [['1', '24V', 'Sensor supply', 'For 2-wire sensors'], ['2', 'IN+', 'Signal +', ''], ['3', 'IN−', 'Signal −', 'Join to GND for 3-wire sensors'], ['4', 'SH', 'Shield', '']] },
    fit: ['Pairs with the pressure and level sensors in this catalog', 'Set each channel by switch, no software needed', 'Up to 63 boards on one CAN or RS485 cable with repeaters'], box: ['Board', 'Plug-in terminals', 'DIN rail clip'],
    draw: { kind: 'board', w: 122, h: 84, holes: [4, 4], parts: [{ k: 'hot', x: 12, y: 0, w: 47, h: 13, t: 'Inputs 1 to 4' }, { k: 'hot', x: 63, y: 0, w: 47, h: 13, t: 'Inputs 5 to 8' }, { k: 'chip', x: 26, y: 32, w: 18, h: 18, t: 'ADC' }, { k: 'chip', x: 62, y: 32, w: 16, h: 16, t: 'MCU' }, { k: 'can', x: 90, y: 30, w: 20, h: 22, t: 'DC' }, { k: 'conn', x: 14, y: 71, w: 34, h: 13, t: 'Data' }, { k: 'conn', x: 84, y: 71, w: 26, h: 13, t: 'Power' }, { k: 'pins', x: 56, y: 74, w: 20, h: 6 }] },
  },
  {
    slug: 'can-interface-usb', pn: 'CU02', name: 'USB to CAN interface board, 2 channels', cat: 'Boards', type: 'Interface', brand: A,
    line: 'Connects a laptop to a vehicle or machine to read, record and send CAN messages.',
    main: '2 × CAN FD, 8 Mbit/s', second: '1 µs time stamps', io: ['CAN', 'USB'], supply: null, temp: [-20, 70], ip: 0, use: ['Vehicle', 'Lab'],
    options: [{ key: 'iso', label: 'Isolation', choices: [{ code: 'S', label: 'None', set: { 'Isolation': 'None: laptop and vehicle share 0 V' } }, { code: 'I', label: 'Isolated', set: { 'Isolation': '2.5 kV between USB and CAN' } }] }],
    specs: [
      ['Processing', [['Channels', '2, independent'], ['Speed', 'CAN 2.0 to 1 Mbit/s, CAN FD to 8 Mbit/s'], ['Time stamps', '1 µs'], ['Throughput', '20,000 messages a second, both channels']]],
      ['Connections', [['Computer', 'USB-C, USB 2.0 high speed'], ['CAN', '2 × DE-9 male'], ['Bus termination', '120 Ω each channel, switched in software']]],
      ['Software', [['Works with', 'Linux SocketCAN, Windows 10 and 11'], ['Languages', 'Python, C, C++'], ['File formats', 'ASC, BLF and CSV recordings, DBC databases']]],
      ['Electrical', [['Power source', 'From USB, up to 250 mA at 5 V'], ['Isolation', ''], ['Protection', 'CAN lines survive ±58 V']]],
      ['Mechanical', [['Mounting', '4 holes, 3.2 mm'], ['Weight', '41 g']]],
    ],
    pins: { title: 'CAN connector, DE-9', head: ['Pin', 'Label', 'Signal', 'Note'], rows: [['2', 'CL', 'CAN low', ''], ['3', 'GND', '0 V', ''], ['7', 'CH', 'CAN high', ''], ['Others', '', 'Not connected', '']] },
    fit: ['Choose isolation when the laptop is on its charger', 'Needs no driver on Linux', 'Listen-only mode reads a vehicle without affecting it'], box: ['Board', 'USB-C cable'],
    draw: { kind: 'board', w: 78, h: 58, holes: [4, 4], parts: [{ k: 'hot', x: 60, y: 8, w: 18, h: 18, t: 'CAN 1' }, { k: 'hot', x: 60, y: 32, w: 18, h: 18, t: 'CAN 2' }, { k: 'conn', x: 0, y: 23, w: 11, h: 11 }, { k: 'chip', x: 26, y: 21, w: 15, h: 15, t: 'MCU' }, { k: 'can', x: 46, y: 14, w: 8, h: 10 }, { k: 'can', x: 46, y: 34, w: 8, h: 10 }] },
  },
];

export const minus = (v: number) => String(v).replace('-', '−');
export const tempText = (p: Product) => `${minus(p.temp[0])} to ${minus(p.temp[1])} °C`;
export const supplyText = (p: Product) => (p.supply ? `${p.supply[0]} to ${p.supply[1]} V DC` : '5 V from USB');
export const ipText = (p: Product) => (p.ip ? `IP${p.ip}` : 'Bare board');
export const partNumber = (p: Pick<Product, 'pn' | 'options'>, pick: number[] = []) => [p.pn, ...p.options.map((o, i) => o.choices[pick[i] ?? 0].code)].join('-');
export const sizeText = (p: Product) => {
  const d = p.draw; if (d.kind === 'board') return `${d.w} × ${d.h} mm`; if (d.kind === 'box') return `${d.w} × ${d.h} × ${d.d} mm`;
  return `Ø${Math.max(...d.segs.map((s) => s.dia))} × ${d.segs.filter((s) => s.k !== 'cable').reduce((a, s) => a + s.len, 0)} mm`;
};

/** The full table for one choice of options. Facts the filters use are written in here, so page and filters cannot disagree. */
export function sheet(p: Product, pick: number[] = []): [string, Row[]][] {
  const set: Record<string, string> = Object.assign({}, ...p.options.map((o, i) => o.choices[pick[i] ?? 0].set ?? {}));
  const add: Record<string, Row[]> = { Electrical: [['Supply voltage', supplyText(p)]], Mechanical: [['Size', sizeText(p)]] };
  const rows: [string, Row[]][] = p.specs.map(([g, r]) => [g, [...(add[g] ?? []), ...r].map(([k, v]) => [k, set[k] ?? v] as Row)]);
  rows.push(['Environment', [['Operating temperature', tempText(p)], ['Storage temperature', `${minus(Math.min(-40, p.temp[0]))} to ${minus(Math.max(85, p.temp[1]))} °C`], ['Protection rating', p.ip ? ipText(p) : 'None: fit it in an enclosure'], ['Suited to', p.use.join(', ')]]]);
  rows.push(['Ordering', [['Brand', p.brand], ['Approvals', 'Sample, none claimed'], ['Minimum order', 'Confirmed in the quote'], ['Lead time', 'Confirmed in the quote']]]);
  return rows;
}
