// Pre-priced jobs, read from /api/fleet-prices the way the customer's booking screen reads them,
// so the workshop's quote and the customer's price are the same figure.
import { SERVICES } from '../constants';

export interface JobLine { label: string; amount: number }
/** `needs`: an add-on, offered once one of these jobs is picked. */
export interface PricedJob { id: string; name: string; total: number; lines: JobLine[]; needs?: string[] }

/** The parts, labour and fee behind one job's price. */
export function serviceBreakdown(id: string, fp: any): JobLine[] {
  if (!fp) return [];
  const lines: JobLine[] = [];
  const isConsumableService = id === 'oil' || id === 'full' || id === 'transmission';
  if (isConsumableService && fp.filterCostHigh !== undefined) {
    lines.push({ label: `${id === 'transmission' ? 'Transmission fluid' : 'Engine oil'}${fp.fluidCapacityL ? ` (${fp.fluidCapacityL}L)` : ''}`, amount: fp.fluidCostHigh });
    if (fp.gearOilCostHigh > 0) {
      lines.push({ label: `${fp.gearOilType || 'Final drive gear oil'}${fp.gearOilCapacityL ? ` (${fp.gearOilCapacityL}L)` : ''}`, amount: fp.gearOilCostHigh });
    }
    lines.push({ label: fp.filterName || 'Filter', amount: fp.filterCostHigh });
    if (fp.labourLow > 0) lines.push({ label: `Labour${fp.labourHours ? ` (${fp.labourHours} ${Number(fp.labourHours) === 1 ? 'hr' : 'hrs'})` : ''}`, amount: fp.labourLow });
    if (fp.feeAmount > 0) lines.push({ label: fp.feeType === 'shop' ? 'Shop fee' : 'Freight', amount: fp.feeAmount });
    return lines;
  }
  const isFluid = id === 'transmission' || id === 'brake_fluid' || id === 'coolant_flush';
  if (isFluid && fp.fluidType) {
    lines.push({ label: `Fluid (${fp.fluidType}${fp.fluidCapacityL ? ` · ${fp.fluidCapacityL}L` : ''})`, amount: fp.fluidCostHigh ?? fp.partsHigh });
  } else if (fp.partsLow > 0) {
    lines.push({ label: 'Parts', amount: fp.partsHigh });
  }
  if (fp.labourLow > 0) lines.push({ label: `Labour${fp.labourHours ? ` (${fp.labourHours} ${Number(fp.labourHours) === 1 ? 'hr' : 'hrs'})` : ''}`, amount: fp.labourLow });
  if (fp.shopFee > 0) lines.push({ label: 'Shop fee', amount: fp.shopFee });
  else if (fp.feeAmount > 0) lines.push({ label: fp.feeType === 'shop' ? 'Shop fee' : 'Freight', amount: fp.feeAmount });
  if ((id === 'brake_fluid' || id === 'coolant_flush') && fp.sundries > 0) lines.push({ label: 'Sundries', amount: fp.sundries });
  return lines;
}

const EV_JOBS = new Set(['wof', 'brakes_front_pads', 'brakes_front_rotors', 'brakes_rear_pads', 'brakes_rear_rotors', 'diag_inspection', 'cabin_filter', 'brake_fluid', 'ppi']);

/** The jobs this car has a set price for, offered under the same rules customers see. */
export function pricedJobs(data: any, isEV = false): PricedJob[] {
  const prices = data?.prices || {};
  const drive = data?.timingDrive;
  const jobs: PricedJob[] = SERVICES.flatMap(service => {
    const { id } = service;
    const fp = prices[id];
    const total = Number(fp?.high);
    if (!(total > 0) || id === 'thermostat_housing') return [];
    if (id === 'water_pump' && !data.waterPumpInDB) return [];
    if (id === 'differential' && !data.differentialApplicable) return [];
    if (id === 'timing_chain_full' && drive !== 'chain') return [];
    if (id === 'timing' && drive === 'chain' && prices.timing_chain_full) return [];
    if (isEV && !EV_JOBS.has(id)) return [];
    const name = id !== 'timing' ? service.name : drive === 'belt' ? 'Cambelt' : drive === 'chain' ? 'Timing Chain' : drive === 'na' ? 'Timing Service' : service.name;
    const lines = serviceBreakdown(id, fp);
    // Only show a breakdown that adds up to the price.
    const adds = Math.abs(lines.reduce((t, l) => t + (Number(l.amount) || 0), 0) - total) < 0.005;
    return [{ id, name, total, lines: adds ? lines : [] }];
  });
  // The recommended water pump done with the cambelt or chain, at the price customers are offered it.
  const pump = data?.waterPump, timing = ['timing', 'timing_chain_full'];
  if (data?.waterPumpRecommended && pump?.high > 0 && jobs.some(j => timing.includes(j.id))) {
    jobs.push({ id: 'water_pump_addon', name: 'Water Pump & Thermostat Housing', total: pump.high, needs: timing,
      lines: [{ label: 'Parts', amount: pump.partsHigh }, { label: 'Coolant', amount: pump.coolantHigh }, { label: 'Labour', amount: pump.labourExtra }] });
  }
  return jobs;
}
