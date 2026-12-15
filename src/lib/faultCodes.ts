// Standard (SAE J2012) meanings for common fault codes. The AI never interprets a code from
// memory: if it isn't listed here we say it needs looking up for that make.
const CYL = (n: number) => `Cylinder ${n} misfire detected`;
export const FAULT_CODES: Record<string, string> = {
  P0010: 'Intake camshaft position actuator circuit (bank 1)', P0011: 'Intake camshaft timing over-advanced (bank 1)', P0012: 'Intake camshaft timing over-retarded (bank 1)',
  P0014: 'Exhaust camshaft timing over-advanced (bank 1)', P0016: 'Crankshaft and camshaft position don’t line up (bank 1, sensor A)', P0017: 'Crankshaft and camshaft position don’t line up (bank 1, sensor B)',
  P0030: 'Oxygen sensor heater circuit (bank 1, sensor 1)', P0087: 'Fuel rail pressure too low', P0088: 'Fuel rail pressure too high', P0089: 'Fuel pressure regulator performance',
  P0100: 'Air flow sensor circuit', P0101: 'Air flow sensor range or performance', P0102: 'Air flow sensor signal low', P0103: 'Air flow sensor signal high',
  P0106: 'Manifold pressure sensor range or performance', P0107: 'Manifold pressure sensor signal low', P0108: 'Manifold pressure sensor signal high',
  P0110: 'Intake air temperature sensor circuit', P0113: 'Intake air temperature sensor signal high', P0115: 'Coolant temperature sensor circuit', P0116: 'Coolant temperature sensor range or performance',
  P0117: 'Coolant temperature sensor signal low', P0118: 'Coolant temperature sensor signal high', P0120: 'Throttle or pedal position sensor circuit', P0121: 'Throttle or pedal position sensor range or performance',
  P0122: 'Throttle or pedal position sensor signal low', P0123: 'Throttle or pedal position sensor signal high', P0125: 'Engine not warm enough for fuel control', P0128: 'Coolant below thermostat regulating temperature',
  P0130: 'Oxygen sensor circuit (bank 1, sensor 1)', P0131: 'Oxygen sensor low voltage (bank 1, sensor 1)', P0132: 'Oxygen sensor high voltage (bank 1, sensor 1)', P0133: 'Oxygen sensor slow response (bank 1, sensor 1)',
  P0134: 'Oxygen sensor no activity (bank 1, sensor 1)', P0135: 'Oxygen sensor heater circuit (bank 1, sensor 1)', P0136: 'Oxygen sensor circuit (bank 1, sensor 2)', P0137: 'Oxygen sensor low voltage (bank 1, sensor 2)',
  P0138: 'Oxygen sensor high voltage (bank 1, sensor 2)', P0140: 'Oxygen sensor no activity (bank 1, sensor 2)', P0141: 'Oxygen sensor heater circuit (bank 1, sensor 2)',
  P0171: 'Fuel mixture too lean (bank 1)', P0172: 'Fuel mixture too rich (bank 1)', P0174: 'Fuel mixture too lean (bank 2)', P0175: 'Fuel mixture too rich (bank 2)',
  P0190: 'Fuel rail pressure sensor circuit', P0191: 'Fuel rail pressure sensor range or performance', P0200: 'Injector circuit', P0201: 'Injector circuit, cylinder 1', P0202: 'Injector circuit, cylinder 2', P0203: 'Injector circuit, cylinder 3', P0204: 'Injector circuit, cylinder 4',
  P0217: 'Engine over-temperature condition', P0219: 'Engine over-speed condition', P0234: 'Turbo or supercharger overboost', P0235: 'Boost sensor circuit', P0236: 'Boost sensor range or performance', P0299: 'Turbo or supercharger underboost',
  P0300: 'Random or multiple cylinder misfire detected', P0301: CYL(1), P0302: CYL(2), P0303: CYL(3), P0304: CYL(4), P0305: CYL(5), P0306: CYL(6), P0307: CYL(7), P0308: CYL(8),
  P0325: 'Knock sensor circuit (bank 1)', P0327: 'Knock sensor signal low (bank 1)', P0328: 'Knock sensor signal high (bank 1)', P0335: 'Crankshaft position sensor circuit', P0336: 'Crankshaft position sensor range or performance',
  P0340: 'Camshaft position sensor circuit (bank 1)', P0341: 'Camshaft position sensor range or performance (bank 1)', P0351: 'Ignition coil 1 circuit', P0352: 'Ignition coil 2 circuit', P0353: 'Ignition coil 3 circuit', P0354: 'Ignition coil 4 circuit',
  P0380: 'Glow plug or heater circuit', P0400: 'Exhaust gas recirculation flow', P0401: 'Exhaust gas recirculation flow insufficient', P0402: 'Exhaust gas recirculation flow excessive', P0403: 'Exhaust gas recirculation control circuit',
  P0404: 'Exhaust gas recirculation control range or performance', P0410: 'Secondary air injection system', P0411: 'Secondary air injection flow incorrect', P0420: 'Catalytic converter efficiency below threshold (bank 1)', P0430: 'Catalytic converter efficiency below threshold (bank 2)',
  P0440: 'Fuel vapour (EVAP) system', P0441: 'Fuel vapour (EVAP) purge flow incorrect', P0442: 'Fuel vapour (EVAP) small leak detected', P0443: 'Fuel vapour (EVAP) purge valve circuit', P0446: 'Fuel vapour (EVAP) vent control circuit', P0455: 'Fuel vapour (EVAP) large leak detected', P0456: 'Fuel vapour (EVAP) very small leak detected',
  P0480: 'Cooling fan 1 control circuit', P0500: 'Vehicle speed sensor', P0505: 'Idle control system', P0506: 'Idle speed lower than expected', P0507: 'Idle speed higher than expected', P0520: 'Engine oil pressure sensor or switch circuit', P0521: 'Engine oil pressure sensor range or performance',
  P0522: 'Engine oil pressure sensor signal low', P0524: 'Engine oil pressure too low', P0560: 'System voltage', P0562: 'System voltage low', P0563: 'System voltage high', P0571: 'Brake switch circuit', P0600: 'Serial communication link', P0601: 'Engine computer memory checksum',
  P0605: 'Engine computer memory error', P0606: 'Engine computer processor fault', P0638: 'Throttle actuator control range or performance', P0700: 'Transmission control system has stored a fault', P0705: 'Transmission range (gear position) sensor circuit',
  P0715: 'Transmission input speed sensor circuit', P0720: 'Transmission output speed sensor circuit', P0730: 'Incorrect gear ratio', P0740: 'Torque converter clutch circuit', P0741: 'Torque converter clutch stuck off or performance', P0750: 'Shift solenoid A',
  P2002: 'Diesel particulate filter efficiency below threshold', P2015: 'Intake manifold flap position sensor range or performance (bank 1)', P2096: 'Fuel trim after catalyst too lean (bank 1)', P2097: 'Fuel trim after catalyst too rich (bank 1)',
  P2138: 'Throttle or pedal position sensors don’t agree', P2187: 'Too lean at idle (bank 1)', P2188: 'Too rich at idle (bank 1)', P2263: 'Turbo or supercharger boost performance', P2452: 'Particulate filter pressure sensor circuit', P2453: 'Particulate filter pressure sensor range or performance',
  P2463: 'Particulate filter soot build-up', P2562: 'Turbo boost control position sensor circuit', P2563: 'Turbo boost control position sensor range or performance', P2564: 'Turbo boost control position sensor signal low', P2565: 'Turbo boost control position sensor signal high',
  U0001: 'CAN communication bus', U0100: 'Lost communication with the engine computer', U0101: 'Lost communication with the transmission computer', U0121: 'Lost communication with the ABS module', U0140: 'Lost communication with the body control module', U0155: 'Lost communication with the instrument cluster',
};

/** Some scan tools add two digits for the failure type (P256300): the first five characters are the standard code. */
export function faultCodeMeaning(code: string): string | null {
  return FAULT_CODES[String(code).toUpperCase().slice(0, 5)] || null;
}
