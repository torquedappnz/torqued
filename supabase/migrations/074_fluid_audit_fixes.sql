-- 074: Fluid audit fixes (Nov 2026) — capacities and per-litre prices checked against
-- manufacturer data and Repco NZ shelf prices (30 Nov 2026).
--
-- Capacities
--  • Ford 3.2 TDCi (P5AT — Ranger PX/Everest/BT-50 3.2): Ford owner's manual
--    "Capacities and Specifications – 3.2L Diesel": engine oil with filter 9.75 L,
--    engine coolant 13.5 L. Was 8.5 L / 10.5 L (oil change under-quoted by 1.25 L).
--  • Mitsubishi 4N15 2.4 (Triton MQ/MR, Pajero Sport QE): 8.4 L with filter
--    (multiple service-data sources). Was 6.4 L.
--
-- Prices (NZD per litre, GST incl.; low ≈ bulk/trade, high ≈ retail small pack)
--  • Manual gearbox oil 75W-90: Repco NZ 20 L $538 (~$27/L), 2.5 L $76 (~$30/L),
--    1 L $42–50. Was $16–30 → $20–40.
--  • DOT 4 brake fluid: Repco NZ 5 L $81 (~$16/L), 1 L $30. Was $12–22 → $16–30.
-- Checked and unchanged (inside range): engine oils 0W-20 / 5W-30 / VW 504-507 / 15W-40 /
-- 10W-40, ATF ($23–26/L retail), CVT ($30/L retail), DSG/DCT ($36–53/L), coolant ($10–18/L).

UPDATE public.engine_families  SET oil_capacity_l = 9.75 WHERE family_id = 'FORD_P5AT_32_TDCI';
UPDATE public.service_schedule SET coolant_capacity_l = 13.5 WHERE engine_family_id = 'FORD_P5AT_32_TDCI';
UPDATE public.engine_families  SET oil_capacity_l = 8.4  WHERE family_id = 'MIT_4N15_24_DIESEL';

UPDATE public.fluid_pricing SET cost_per_litre_low = 20, cost_per_litre_high = 40,
  notes = coalesce(notes || ' | ', '') || 'Nov 2026 audit: Repco NZ 20L ~$27/L, 1L $42-50'
  WHERE fluid_id = 'TRANS_MANUAL_GEAR';
UPDATE public.fluid_pricing SET cost_per_litre_low = 16, cost_per_litre_high = 30,
  notes = coalesce(notes || ' | ', '') || 'Nov 2026 audit: Repco NZ 5L ~$16/L, 1L $30'
  WHERE fluid_id = 'BRAKE_DOT4';
