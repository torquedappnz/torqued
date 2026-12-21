-- ============================================================
-- TORQUED — Migration 090: NZ fleet coverage (Mercedes, Subaru, Suzuki + top gaps)
-- Audit: NZTA open Motor Vehicle Register (30 Nov 2026), 4.49M light vehicles
-- (passenger + goods, GVM <= 3.5t), tallied by make/model/year and matched the
-- way /api/fleet-prices matches (make + model exact or first-word prefix, year in
-- range, fleet_vehicles + ef_vehicle_aliases). Before this migration 68.6% of the
-- fleet was matched with the right year range; after it, 92.5% (the long tail of
-- classics, rare imports and brand-new EV/PHEV badges is left to the
-- "too specialised for an instant quote" request flow).
--   * 47 new engine families, cloned from the closest existing family (fluids,
--     service schedule and job pricing copied; confidence 1 = not yet checked
--     against that exact engine — tighten with supplier prices as we learn)
--   * 448 new fleet vehicles with the registry spellings NZTA uses for them
--     (LANDCRUISER, CRV, MARKX, C-CLASS, A180 ...) as aliases
--   * name aliases on existing rows (CR-V -> CRV, Land Cruiser/Prado -> LANDCRUISER,
--     Mark X -> MARKX, Mercedes C/E/GLC class spellings)
-- Data-only and idempotent (ON CONFLICT DO NOTHING / NOT EXISTS guards).
-- Not applied to production: Sri runs it.
-- ============================================================

SET search_path TO public;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'MB_M111_M112_20_32', 'Mercedes M111/M112 2.0-3.2L (W202/W203/W210/R170/C208)', manufacturer, 2.4, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 MB 229.5', 6.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'C/E/CLK/SLK petrol 1993-2005. Chain. M112 V6 prone to balance-shaft/crank-sensor issues. 5G-Tronic.'
FROM public.engine_families WHERE family_id = 'MB_M271_18_FORCED' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'MB_M111_M112_20_32', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MB_M271_18_FORCED' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'MB_M111_M112_20_32', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MB_M271_18_FORCED — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MB_M271_18_FORCED' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'MB_M111_M112_20_32', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MB_M271_18_FORCED (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MB_M271_18_FORCED' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'MB_M166_M266_14_20', 'Mercedes M166/M266 1.4-2.0L (A/B-Class W168/W169/W245)', manufacturer, 1.7, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 MB 229.5', 5.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'A-Class 1998-2012, B-Class 2005-2011. Chain. CVT (Autotronic) on A150-A200 W169.'
FROM public.engine_families WHERE family_id = 'MB_M271_18_FORCED' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'MB_M166_M266_14_20', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MB_M271_18_FORCED' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'MB_M166_M266_14_20', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MB_M271_18_FORCED — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MB_M271_18_FORCED' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'MB_M166_M266_14_20', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MB_M271_18_FORCED (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MB_M271_18_FORCED' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'MB_M270_16_20_TURBO', 'Mercedes M270 1.6/2.0L Turbo (A/B/CLA/GLA)', manufacturer, 1.6, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 MB 229.5/229.52', 5.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'A/B/CLA/GLA 180-250 2012-2018 (transverse). Chain. 7G-DCT dual-clutch (wet).'
FROM public.engine_families WHERE family_id = 'MB_M274_20_TURBO' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'MB_M270_16_20_TURBO', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MB_M274_20_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'MB_M270_16_20_TURBO', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MB_M274_20_TURBO — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MB_M274_20_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'MB_M270_16_20_TURBO', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MB_M274_20_TURBO (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MB_M274_20_TURBO' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'MB_M282_13_TURBO', 'Mercedes M282/M260 1.3/2.0L Turbo (A/B/CLA/GLA 2018+)', manufacturer, 1.3, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '0W-30/5W-30 MB 229.5/229.71', 5.3, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'A/B/CLA/GLA 180-250 2018+. Chain. 7G-DCT / 8G-DCT wet clutch. Oil volume not yet verified.'
FROM public.engine_families WHERE family_id = 'MB_M274_20_TURBO' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'MB_M282_13_TURBO', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MB_M274_20_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'MB_M282_13_TURBO', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MB_M274_20_TURBO — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MB_M274_20_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'MB_M282_13_TURBO', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MB_M274_20_TURBO (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MB_M274_20_TURBO' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'MB_M272_M276_35_V6', 'Mercedes M272/M276 3.5L V6 (C/E/ML/SLK/CLS)', manufacturer, 3.5, 6, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 MB 229.5', 7.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'C350/E350/ML350/SLK350/CLS350/GLK350 2005-2016. Chain. M272 2005-2008 balance-shaft wear — check history.'
FROM public.engine_families WHERE family_id = 'MB_M274_20_TURBO' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'MB_M272_M276_35_V6', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MB_M274_20_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'MB_M272_M276_35_V6', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MB_M274_20_TURBO — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MB_M274_20_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'MB_M272_M276_35_V6', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MB_M274_20_TURBO (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MB_M274_20_TURBO' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'MB_OM642_30_V6_DIESEL', 'Mercedes OM642 3.0L V6 CDI/BlueTEC', manufacturer, 3.0, 6, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 MB 229.51', 8.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'ML/GLE/GLS/E/S/Sprinter/Vito/X350d 320-400 CDI. Chain (rear-mounted). 7G/9G-Tronic.'
FROM public.engine_families WHERE family_id = 'MB_OM651_21_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'MB_OM642_30_V6_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MB_OM651_21_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'MB_OM642_30_V6_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MB_OM651_21_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MB_OM651_21_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'MB_OM642_30_V6_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MB_OM651_21_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MB_OM651_21_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'MB_OM611_OM646_22_DIESEL', 'Mercedes OM611/OM612/OM646 2.1-2.7L CDI (older)', manufacturer, 2.2, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 MB 229.51', 7.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'C/E/ML/Sprinter/Vito CDI 1997-2010. Chain. Sprinter 2.7 is 5-cyl OM612.'
FROM public.engine_families WHERE family_id = 'MB_OM651_21_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'MB_OM611_OM646_22_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MB_OM651_21_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'MB_OM611_OM646_22_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MB_OM651_21_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MB_OM651_21_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'MB_OM611_OM646_22_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MB_OM651_21_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MB_OM651_21_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'MB_OM656_30_I6_DIESEL', 'Mercedes OM656 3.0L Inline-6 Diesel', manufacturer, 3.0, 6, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '0W-30 MB 229.52', 6.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'GLE400d/GLS400d/E400d/S400d 2018+. Chain. 9G-Tronic. Oil volume not yet verified.'
FROM public.engine_families WHERE family_id = 'MB_OM654_20_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'MB_OM656_30_I6_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MB_OM654_20_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'MB_OM656_30_I6_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MB_OM654_20_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MB_OM654_20_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'MB_OM656_30_I6_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MB_OM654_20_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MB_OM654_20_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'MB_YS23_23_DIESEL', 'Mercedes/Nissan YS23 2.3L BiTurbo Diesel (X-Class)', manufacturer, 2.3, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 ACEA C3', 6.7, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'X220d/X250d 2018-2020 (Nissan Navara NP300 based). Chain. 6MT / 7G-Tronic.'
FROM public.engine_families WHERE family_id = 'NIS_YD25_25_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'MB_YS23_23_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'NIS_YD25_25_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'MB_YS23_23_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from NIS_YD25_25_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'NIS_YD25_25_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'MB_YS23_23_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from NIS_YD25_25_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'NIS_YD25_25_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'SUB_FB16_16_TURBO', 'Subaru FB16 1.6L Boxer (+DIT turbo) (Levorg/XV/Impreza)', manufacturer, 1.6, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '0W-20 API SN/SP', 4.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Levorg 1.6GT 2014-2020, Impreza/XV 1.6 2011-2016. Chain. Lineartronic CVT.'
FROM public.engine_families WHERE family_id = 'SUB_FB20_20_CHAIN' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'SUB_FB16_16_TURBO', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'SUB_FB20_20_CHAIN' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'SUB_FB16_16_TURBO', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from SUB_FB20_20_CHAIN — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'SUB_FB20_20_CHAIN' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'SUB_FB16_16_TURBO', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from SUB_FB20_20_CHAIN (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'SUB_FB20_20_CHAIN' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'SUB_EJ18_EJ20_BELT', 'Subaru EJ16/EJ18/EJ20 1.6-2.0L Boxer (belt)', manufacturer, 2.0, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SM', 4.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Impreza GC/GD/GE 1992-2007, Legacy BC-BP 1989-2009, Forester SF/SG 1997-2008, Exiga YA 2008-2012. Belt + water pump. 4AT/5MT.'
FROM public.engine_families WHERE family_id = 'SUB_EJ25_25_BOXER_BELT' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'SUB_EJ18_EJ20_BELT', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'SUB_EJ25_25_BOXER_BELT' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'SUB_EJ18_EJ20_BELT', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from SUB_EJ25_25_BOXER_BELT — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'SUB_EJ25_25_BOXER_BELT' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'SUB_EJ18_EJ20_BELT', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from SUB_EJ25_25_BOXER_BELT (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'SUB_EJ25_25_BOXER_BELT' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'SUB_FA24_24_TURBO', 'Subaru FA24 2.4L Boxer Turbo (WRX VB)', manufacturer, 2.4, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '0W-20 API SP', 4.8, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'WRX VB 2021+. Chain. 6MT / Subaru Performance Transmission CVT.'
FROM public.engine_families WHERE family_id = 'SUB_FA20DIT_20_TURBO' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'SUB_FA24_24_TURBO', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'SUB_FA20DIT_20_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'SUB_FA24_24_TURBO', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from SUB_FA20DIT_20_TURBO — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'SUB_FA20DIT_20_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'SUB_FA24_24_TURBO', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from SUB_FA20DIT_20_TURBO (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'SUB_FA20DIT_20_TURBO' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'SUZ_G16_J18_BELT', 'Suzuki G16/J18/H20 1.6-2.0L (Vitara/Baleno/Escudo, belt)', manufacturer, 1.6, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '10W-40 / 5W-30 API SL', 3.8, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Vitara/Sidekick/Escudo 1988-2005, Baleno 1995-2002, Liana 1.6. Belt. 4AT/5MT.'
FROM public.engine_families WHERE family_id = 'SUZ_G13BB_13' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'SUZ_G16_J18_BELT', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'SUZ_G13BB_13' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'SUZ_G16_J18_BELT', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from SUZ_G13BB_13 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'SUZ_G13BB_13' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'SUZ_G16_J18_BELT', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from SUZ_G13BB_13 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'SUZ_G13BB_13' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'SUZ_J20_J24_GV', 'Suzuki J20A/J24B 2.0-2.4L (Grand Vitara/SX4/Kizashi)', manufacturer, 2.4, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SN', 4.4, coolant_spec, 'mid', service_interval_km, service_interval_months, 'Grand Vitara 2005-2017 2.4, SX4 2.0, Kizashi 2.4 2010-2015, Escudo 2.0. Chain. 4AT/5MT/CVT.'
FROM public.engine_families WHERE family_id = 'SUZ_M16A_16' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'SUZ_J20_J24_GV', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'SUZ_M16A_16' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'SUZ_J20_J24_GV', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from SUZ_M16A_16 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'SUZ_M16A_16' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'SUZ_J20_J24_GV', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from SUZ_M16A_16 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'SUZ_M16A_16' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'SUZ_H25A_V6_BELT', 'Suzuki H25A/H27A 2.5-2.7L V6 (Grand Vitara)', manufacturer, 2.5, 6, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SL', 4.7, coolant_spec, 'mid', service_interval_km, service_interval_months, 'Grand Vitara/Escudo V6 1998-2008. Belt + water pump. 4AT.'
FROM public.engine_families WHERE family_id = 'SUZ_G13BB_13' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'SUZ_H25A_V6_BELT', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'SUZ_G13BB_13' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'SUZ_H25A_V6_BELT', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from SUZ_G13BB_13 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'SUZ_G13BB_13' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'SUZ_H25A_V6_BELT', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from SUZ_G13BB_13 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'SUZ_G13BB_13' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'SUZ_M13_M15_CHAIN', 'Suzuki M13A/M15A 1.3-1.5L (Ignis/Aerio/Swift 2004-10)', manufacturer, 1.5, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SN', 3.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Ignis 2000-2008, Aerio/Liana 2001-2008, Swift 2004-2010 1.3/1.5. Chain.'
FROM public.engine_families WHERE family_id = 'SUZ_K12B_12' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'SUZ_M13_M15_CHAIN', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'SUZ_K12B_12' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'SUZ_M13_M15_CHAIN', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from SUZ_K12B_12 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'SUZ_K12B_12' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'SUZ_M13_M15_CHAIN', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from SUZ_K12B_12 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'SUZ_K12B_12' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'SUZ_K10B_10_3CYL', 'Suzuki K10B/K10C 1.0L 3cyl (Celerio/Wagon R+/Alto)', manufacturer, 1.0, 3, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SN', 3.2, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Celerio 2015-2022, Wagon R+ 1998-2006 1.0, Alto 1.0. Chain.'
FROM public.engine_families WHERE family_id = 'SUZ_K12B_12' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'SUZ_K10B_10_3CYL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'SUZ_K12B_12' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'SUZ_K10B_10_3CYL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from SUZ_K12B_12 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'SUZ_K12B_12' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'SUZ_K10B_10_3CYL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from SUZ_K12B_12 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'SUZ_K12B_12' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'TOY_2TRFE_27', 'Toyota 2TR-FE 2.7L', manufacturer, 2.7, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SN', 5.8, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Prado TRJ120/150 2.7, Hilux 2.7 petrol, Regius/HiAce 2.7, Fortuner 2.7. Chain. 4AT/6AT.'
FROM public.engine_families WHERE family_id = 'TOY_2AZFE_24' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'TOY_2TRFE_27', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'TOY_2AZFE_24' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'TOY_2TRFE_27', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from TOY_2AZFE_24 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'TOY_2AZFE_24' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'TOY_2TRFE_27', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from TOY_2AZFE_24 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'TOY_2AZFE_24' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'TOY_3SFE_20_BELT', 'Toyota 3S-FE/3S-GE 2.0L (belt)', manufacturer, 2.0, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SL', 4.2, coolant_spec, 'mid', service_interval_km, service_interval_months, 'Caldina, Ipsum SXM, Altezza, Celica, Corona, MR2, Carina, Camry SV. Belt + water pump.'
FROM public.engine_families WHERE family_id = 'TOY_4AFE_7AFE_16_18' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'TOY_3SFE_20_BELT', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'TOY_4AFE_7AFE_16_18' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'TOY_3SFE_20_BELT', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from TOY_4AFE_7AFE_16_18 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'TOY_4AFE_7AFE_16_18' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'TOY_3SFE_20_BELT', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from TOY_4AFE_7AFE_16_18 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'TOY_4AFE_7AFE_16_18' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'TOY_2AZFXE_24_HYBRID', 'Toyota 2AZ-FXE 2.4L Hybrid', manufacturer, 2.4, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '0W-20 API SN', 4.2, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Sai AZK10, Camry/Estima Hybrid 2006-2012, Alphard hybrid ATH10. Chain. eCVT.'
FROM public.engine_families WHERE family_id = 'TOY_2ZRFXE_18_HYBRID' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'TOY_2AZFXE_24_HYBRID', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'TOY_2ZRFXE_18_HYBRID' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'TOY_2AZFXE_24_HYBRID', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from TOY_2ZRFXE_18_HYBRID — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'TOY_2ZRFXE_18_HYBRID' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'TOY_2AZFXE_24_HYBRID', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from TOY_2ZRFXE_18_HYBRID (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'TOY_2ZRFXE_18_HYBRID' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'TOY_4E5E_13_15_BELT', 'Toyota 4E-FE/5E-FE 1.3-1.5L (belt)', manufacturer, 1.5, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SL', 3.3, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Starlet EP80-91, Corolla/Tercel/Paseo 1.3-1.5 1989-1999. Belt.'
FROM public.engine_families WHERE family_id = 'TOY_4AFE_7AFE_16_18' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'TOY_4E5E_13_15_BELT', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'TOY_4AFE_7AFE_16_18' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'TOY_4E5E_13_15_BELT', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from TOY_4AFE_7AFE_16_18 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'TOY_4AFE_7AFE_16_18' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'TOY_4E5E_13_15_BELT', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from TOY_4AFE_7AFE_16_18 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'TOY_4AFE_7AFE_16_18' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'TOY_1TR_2TR_20_DIESEL', 'Toyota 3B/14B/2L 2.4-2.8L Diesel (Dyna/Townace/Hiace old)', manufacturer, 2.8, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '15W-40 API CF-4', 7.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Dyna/Toyoace/Hiace/Regius 3B/14B/2L 1987-2010. Belt/gear. Truck/van.'
FROM public.engine_families WHERE family_id = 'TOY_2KDFTV_25_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'TOY_1TR_2TR_20_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'TOY_2KDFTV_25_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'TOY_1TR_2TR_20_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from TOY_2KDFTV_25_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'TOY_2KDFTV_25_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'TOY_1TR_2TR_20_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from TOY_2KDFTV_25_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'TOY_2KDFTV_25_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'MIT_4A9_13_15', 'Mitsubishi 4A90/4A91 1.3-1.5L (Colt Z30)', manufacturer, 1.5, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SN', 3.7, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Colt 2003-2013, Colt Plus, Mirage 1.5 2012+. Chain. CVT/5MT.'
FROM public.engine_families WHERE family_id = 'MIT_3A92_3B20_10_12' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'MIT_4A9_13_15', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MIT_3A92_3B20_10_12' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'MIT_4A9_13_15', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MIT_3A92_3B20_10_12 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MIT_3A92_3B20_10_12' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'MIT_4A9_13_15', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MIT_3A92_3B20_10_12 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MIT_3A92_3B20_10_12' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'MIT_4G6_4G9_16_20', 'Mitsubishi 4G63/4G64/4G69 2.0-2.4L (belt)', manufacturer, 2.4, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SL', 4.3, coolant_spec, 'mid', service_interval_km, service_interval_months, 'RVR/Chariot/Delica/L200/L300/Challenger/Airtrek/Outlander 2.0-2.4 1991-2008. Belt + water pump.'
FROM public.engine_families WHERE family_id = 'MIT_4G15_4G18_15_16' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'MIT_4G6_4G9_16_20', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MIT_4G15_4G18_15_16' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'MIT_4G6_4G9_16_20', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MIT_4G15_4G18_15_16 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MIT_4G15_4G18_15_16' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'MIT_4G6_4G9_16_20', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MIT_4G15_4G18_15_16 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MIT_4G15_4G18_15_16' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'HKM_GAMMA_16T_TGDI', 'Hyundai/Kia Gamma 1.6L T-GDi', manufacturer, 1.6, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SN', 3.6, coolant_spec, 'mid', service_interval_km, service_interval_months, 'Kia Cerato GT, Veloster Turbo, Elantra Sport, Venue/Kona 1.6T. Chain. 7DCT.'
FROM public.engine_families WHERE family_id = 'HKM_G4FC_16' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'HKM_GAMMA_16T_TGDI', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'HKM_G4FC_16' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'HKM_GAMMA_16T_TGDI', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from HKM_G4FC_16 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'HKM_G4FC_16' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'HKM_GAMMA_16T_TGDI', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from HKM_G4FC_16 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'HKM_G4FC_16' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'SSY_D20_D22_DIESEL', 'SsangYong D20DTF/D22DTR 2.0-2.2L Diesel', manufacturer, 2.2, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 ACEA C3', 7.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Korando/Actyon/Rexton/Musso/Rhino 2.0-2.2 diesel 2010+. Chain. 6AT/6MT/7AT.'
FROM public.engine_families WHERE family_id = 'HKM_D4HA_20_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'SSY_D20_D22_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'HKM_D4HA_20_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'SSY_D20_D22_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from HKM_D4HA_20_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'HKM_D4HA_20_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'SSY_D20_D22_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from HKM_D4HA_20_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'HKM_D4HA_20_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'SSY_G16_G20_PETROL', 'SsangYong G16/G20 1.6-2.0L Petrol', manufacturer, 2.0, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SN', 4.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Korando 2.0, Tivoli 1.6 2015+. Chain. 6AT.'
FROM public.engine_families WHERE family_id = 'HKM_G4FG_G4NA_CHAIN' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'SSY_G16_G20_PETROL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'HKM_G4FG_G4NA_CHAIN' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'SSY_G16_G20_PETROL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from HKM_G4FG_G4NA_CHAIN — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'HKM_G4FG_G4NA_CHAIN' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'SSY_G16_G20_PETROL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from HKM_G4FG_G4NA_CHAIN (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'HKM_G4FG_G4NA_CHAIN' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'SSY_E23_27_DIESEL', 'SsangYong OM662/D27DT 2.7L Diesel (Mercedes-based)', manufacturer, 2.7, 5, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 MB 229.51', 7.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Rexton 2005-2017, Kyron, Actyon Sport 2.0. Chain.'
FROM public.engine_families WHERE family_id = 'HKM_D4CB_25_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'SSY_E23_27_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'HKM_D4CB_25_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'SSY_E23_27_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from HKM_D4CB_25_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'HKM_D4CB_25_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'SSY_E23_27_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from HKM_D4CB_25_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'HKM_D4CB_25_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'NIS_TD27_27_DIESEL', 'Nissan TD27/TD42/RD28 2.7-4.2L Diesel (Terrano/Safari/Navara/Atlas)', manufacturer, 2.7, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '15W-40 API CF-4', 7.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Terrano R20 2.7TD, Patrol/Safari TD42, Navara D21 TD27, Atlas/Datsun trucks. Belt/gear. Pre-2005.'
FROM public.engine_families WHERE family_id = 'MIT_4D56_25_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'NIS_TD27_27_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MIT_4D56_25_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'NIS_TD27_27_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MIT_4D56_25_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MIT_4D56_25_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'NIS_TD27_27_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MIT_4D56_25_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MIT_4D56_25_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'NIS_RB_20_26_I6', 'Nissan RB20/RB25/RB26 Inline-6 (Skyline/Laurel/Cefiro)', manufacturer, 2.5, 6, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '10W-40 / 5W-40 API SM', 5.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Skyline R32-R34 1989-2002, Laurel, Cefiro, Stagea. Belt + water pump. RB26DETT AWD.'
FROM public.engine_families WHERE family_id = 'TOY_2JZ_30_I6' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'NIS_RB_20_26_I6', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'TOY_2JZ_30_I6' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'NIS_RB_20_26_I6', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from TOY_2JZ_30_I6 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'TOY_2JZ_30_I6' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'NIS_RB_20_26_I6', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from TOY_2JZ_30_I6 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'TOY_2JZ_30_I6' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'ISU_4JG2_31_DIESEL', 'Isuzu 4JG2/4JB1/4JH1 3.0-3.1L Diesel (Bighorn/Rodeo/Wizard)', manufacturer, 3.1, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '15W-40 API CF-4', 6.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Bighorn/Trooper 1981-2002, Holden Rodeo 1998-2008 3.0, Wizard. Belt (4JG2 gear). Pre-2008.'
FROM public.engine_families WHERE family_id = 'ISU_4JJ1_30_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'ISU_4JG2_31_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'ISU_4JJ1_30_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'ISU_4JG2_31_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from ISU_4JJ1_30_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'ISU_4JJ1_30_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'ISU_4JG2_31_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from ISU_4JJ1_30_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'ISU_4JJ1_30_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'FORD_WL_25_DIESEL', 'Ford/Mazda WL/WE 2.5L Diesel (Courier/Ranger)', manufacturer, 2.5, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '15W-40 API CF-4', 7.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Courier PE/PG/PH 1991-2006, Ranger PJ/PK 2.5 TD 2006-2011. Belt + water pump.'
FROM public.engine_families WHERE family_id = 'MIT_4D56_25_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'FORD_WL_25_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'MIT_4D56_25_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'FORD_WL_25_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from MIT_4D56_25_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'MIT_4D56_25_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'FORD_WL_25_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from MIT_4D56_25_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'MIT_4D56_25_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'FORD_V8_46_50', 'Ford Modular 4.6L / Coyote 5.0L V8', manufacturer, 5.0, 8, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-20 Motorcraft WSS-M2C945', 7.6, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Mustang GT 1999-2026, F-150, Explorer, Falcon XR8/Fairlane V8. Chain.'
FROM public.engine_families WHERE family_id = 'GM_ECOTEC3_53_62_V8' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'FORD_V8_46_50', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'GM_ECOTEC3_53_62_V8' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'FORD_V8_46_50', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from GM_ECOTEC3_53_62_V8 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'GM_ECOTEC3_53_62_V8' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'FORD_V8_46_50', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from GM_ECOTEC3_53_62_V8 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'GM_ECOTEC3_53_62_V8' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'HOL_A14NET_14T', 'GM/Holden A14NET 1.4L Turbo (Trax/Astra/Cruze/Barina)', manufacturer, 1.4, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 dexos1 Gen2', 4.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Trax 2013+, Astra PJ/BK 1.4T, Cruze JH 1.4T, Barina RS/Spark. Chain.'
FROM public.engine_families WHERE family_id = 'CHERY_15_TURBO' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'HOL_A14NET_14T', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'CHERY_15_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'HOL_A14NET_14T', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from CHERY_15_TURBO — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'CHERY_15_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'HOL_A14NET_14T', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from CHERY_15_TURBO (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'CHERY_15_TURBO' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'BMW_N13_16_TURBO', 'BMW N13 1.6L Turbo (116i/118i F20/F30 316i)', manufacturer, 1.6, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 BMW LL-04', 4.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, '116i/118i F20 2011-2015, 316i/320i F30 2012-2015. Chain; known timing-chain stretch on early N13.'
FROM public.engine_families WHERE family_id = 'BMW_N20_20_TURBO' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'BMW_N13_16_TURBO', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'BMW_N20_20_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'BMW_N13_16_TURBO', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from BMW_N20_20_TURBO — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'BMW_N20_20_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'BMW_N13_16_TURBO', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from BMW_N20_20_TURBO (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'BMW_N20_20_TURBO' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'BMW_I6_M5X_N5X', 'BMW M50/M52/M54/N52/N53 Inline-6 (3/5/Z/X series)', manufacturer, 2.5, 6, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 BMW LL-01/LL-04', 6.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, '323i/325i/328i/330i/525i/530i/Z3/Z4/X3/X5 3.0 1990-2013. Chain. Cooling system + VANOS/valve-cover weak points.'
FROM public.engine_families WHERE family_id = 'BMW_N46_N43_20' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'BMW_I6_M5X_N5X', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'BMW_N46_N43_20' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'BMW_I6_M5X_N5X', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from BMW_N46_N43_20 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'BMW_N46_N43_20' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'BMW_I6_M5X_N5X', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from BMW_N46_N43_20 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'BMW_N46_N43_20' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'BMW_N54_N55_30_TURBO', 'BMW N54/N55 3.0L Inline-6 Turbo (335i/X5 35i)', manufacturer, 3.0, 6, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 BMW LL-01 / LL-04', 6.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, '335i E9x 2006-2013, 535i, X5 35i, Z4 35i. Chain. HPFP / injector / valve cover gasket issues.'
FROM public.engine_families WHERE family_id = 'BMW_B58_30_TURBO' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'BMW_N54_N55_30_TURBO', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'BMW_B58_30_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'BMW_N54_N55_30_TURBO', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from BMW_B58_30_TURBO — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'BMW_B58_30_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'BMW_N54_N55_30_TURBO', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from BMW_B58_30_TURBO (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'BMW_B58_30_TURBO' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'LR_TD5_25_DIESEL', 'Land Rover Td5 2.5L 5-cyl / 300Tdi / 2.4 Duratorq (Defender/Discovery)', manufacturer, 2.5, 5, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '10W-40 API CF', 7.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Defender 1998-2016, Discovery 1/2/3 diesel. Td5 gear drive / 300Tdi belt / 2.4 Puma chain.'
FROM public.engine_families WHERE family_id = 'LR_224DT_22_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'LR_TD5_25_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'LR_224DT_22_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'LR_TD5_25_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from LR_224DT_22_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'LR_224DT_22_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'LR_TD5_25_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from LR_224DT_22_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'LR_224DT_22_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'GWM_15_TURBO', 'GWM/Haval 1.5L Turbo (Jolion/H2/H6/ORA petrol)', manufacturer, 1.5, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SN', 4.2, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Haval Jolion 2021+, H2 2017-2021, H6 1.5T. Chain. 7DCT/6AT. Oil volume unverified.'
FROM public.engine_families WHERE family_id = 'CHERY_15_TURBO' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'GWM_15_TURBO', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'CHERY_15_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'GWM_15_TURBO', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from CHERY_15_TURBO — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'CHERY_15_TURBO' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'GWM_15_TURBO', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from CHERY_15_TURBO (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'CHERY_15_TURBO' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'FOTON_ISF28_28_DIESEL', 'Foton/Cummins ISF 2.8L Diesel (Tunland/Aumark)', manufacturer, 2.8, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 / 10W-40 API CK-4', 7.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Foton Tunland 2013+. Chain/gear. 5MT/6AT.'
FROM public.engine_families WHERE family_id = 'ISU_4JJ1_30_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'FOTON_ISF28_28_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'ISU_4JJ1_30_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'FOTON_ISF28_28_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from ISU_4JJ1_30_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'ISU_4JJ1_30_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'FOTON_ISF28_28_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from ISU_4JJ1_30_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'ISU_4JJ1_30_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'PSA_TU_EP_14_16', 'PSA TU/EP 1.4-1.6L petrol (206/207/307/C4)', manufacturer, 1.6, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 ACEA C2/A3', 4.25, coolant_spec, segment_tier, service_interval_km, service_interval_months, '206/207/307/C3/C4 1.4-1.6 petrol 1999-2015. Belt (TU) / chain (EP6 THP varies).'
FROM public.engine_families WHERE family_id = 'REN_K4M_16_16V' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'PSA_TU_EP_14_16', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'REN_K4M_16_16V' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'PSA_TU_EP_14_16', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from REN_K4M_16_16V — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'REN_K4M_16_16V' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'PSA_TU_EP_14_16', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from REN_K4M_16_16V (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'REN_K4M_16_16V' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'HON_D_SERIES_13_17_BELT', 'Honda D-series 1.3-1.7L SOHC (Civic/Logo/Stream)', manufacturer, 1.5, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SN', 3.6, coolant_spec, 'econ', service_interval_km, service_interval_months, 'Civic 1979-2005, Logo, Stream 1.7, Jazz 1.3 pre-2002. Belt + water pump.'
FROM public.engine_families WHERE family_id = 'HON_B_SERIES_16_18_20' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'HON_D_SERIES_13_17_BELT', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'HON_B_SERIES_16_18_20' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'HON_D_SERIES_13_17_BELT', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from HON_B_SERIES_16_18_20 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'HON_B_SERIES_16_18_20' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'HON_D_SERIES_13_17_BELT', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from HON_B_SERIES_16_18_20 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'HON_B_SERIES_16_18_20' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'POR_9A1_30_FLAT6', 'Porsche 911 3.0-3.8L Flat-6 (996/997/991)', manufacturer, 3.6, 6, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-40 Porsche A40', 9.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, '911 1998-2026. Chain (IMS bearing on M96/M97 2000-2008 — check history). PDK/Tiptronic/6MT.'
FROM public.engine_families WHERE family_id = 'AUDI_EA839_30_TFSI_V6' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'POR_9A1_30_FLAT6', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'AUDI_EA839_30_TFSI_V6' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'POR_9A1_30_FLAT6', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from AUDI_EA839_30_TFSI_V6 — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'AUDI_EA839_30_TFSI_V6' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'POR_9A1_30_FLAT6', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from AUDI_EA839_30_TFSI_V6 (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'AUDI_EA839_30_TFSI_V6' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'JEEP_VM_30_DIESEL', 'FCA/VM Motori 3.0L V6 Diesel (Grand Cherokee)', manufacturer, 3.0, 6, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 MS-11106', 6.6, coolant_spec, 'luxury', service_interval_km, service_interval_months, 'Grand Cherokee WK2 3.0 CRD 2011-2021. Chain. 8HP.'
FROM public.engine_families WHERE family_id = 'LR_AJ_V6_30_DIESEL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'JEEP_VM_30_DIESEL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'LR_AJ_V6_30_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'JEEP_VM_30_DIESEL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from LR_AJ_V6_30_DIESEL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'LR_AJ_V6_30_DIESEL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'JEEP_VM_30_DIESEL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from LR_AJ_V6_30_DIESEL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'LR_AJ_V6_30_DIESEL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'REN_DCI_20_23_VAN', 'Renault/Nissan M9R/M9T 2.0-2.3L dCi (Trafic/Master/NV400)', manufacturer, 2.3, 4, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 ACEA C3/RN0720', 5.5, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Trafic 2006+, Master 2010+, Opel/Vauxhall Vivaro/Movano. Chain. 6MT/6AT.'
FROM public.engine_families WHERE family_id = 'REN_K9K_15_DCI' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'REN_DCI_20_23_VAN', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'REN_K9K_15_DCI' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'REN_DCI_20_23_VAN', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from REN_K9K_15_DCI — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'REN_K9K_15_DCI' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'REN_DCI_20_23_VAN', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from REN_K9K_15_DCI (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'REN_K9K_15_DCI' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'DAI_HIJET_66_KEI_TRUCK', 'Daihatsu EF/KF 660cc Kei (Hijet/Atrai)', manufacturer, 0.66, 3, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 API SN', 3.0, coolant_spec, segment_tier, service_interval_km, service_interval_months, 'Hijet truck/van 1984+, Atrai. Chain (EF belt on older).'
FROM public.engine_families WHERE family_id = 'DAI_KF_KEI' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'DAI_HIJET_66_KEI_TRUCK', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'DAI_KF_KEI' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'DAI_HIJET_66_KEI_TRUCK', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from DAI_KF_KEI — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'DAI_KF_KEI' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'DAI_HIJET_66_KEI_TRUCK', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from DAI_KF_KEI (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'DAI_KF_KEI' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.engine_families (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, oil_spec, oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
SELECT 'VOLVO_B5_24_5CYL', 'Volvo B5254/B5244 2.4-2.5L 5-cyl (S40/V50/XC70/C30)', manufacturer, 2.4, 5, fuel, timing_type, cambelt_interval_km, cambelt_interval_years, '5W-30 ACEA A5/B5', 5.8, coolant_spec, 'premium', service_interval_km, service_interval_months, 'S60/V70/XC70/S80/S40/V50/C30 1999-2015. Belt (interference) — NOT wet belt.'
FROM public.engine_families WHERE family_id = 'VOLVO_VEA_20_PETROL' ON CONFLICT (family_id) DO NOTHING;
INSERT INTO public.engine_family_fluids (engine_family_id, oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id)
SELECT 'VOLVO_B5_24_5CYL', oil_fluid_id, coolant_fluid_id, trans_fluid_id, brake_fluid_id FROM public.engine_family_fluids WHERE engine_family_id = 'VOLVO_VEA_20_PETROL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.service_schedule (engine_family_id, coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, confidence, notes)
SELECT 'VOLVO_B5_24_5CYL', coolant_capacity_l, trans_capacity_l, oil_interval_km, oil_interval_months, coolant_interval_km, coolant_interval_months, brake_fluid_interval_months, trans_interval_km, aircon_refrigerant, 1, 'Copied from VOLVO_VEA_20_PETROL — volumes not yet verified for this engine' FROM public.service_schedule WHERE engine_family_id = 'VOLVO_VEA_20_PETROL' ON CONFLICT (engine_family_id) DO NOTHING;
INSERT INTO public.ef_parts_data (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
SELECT 'VOLVO_B5_24_5CYL', category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, 1, 'Copied from VOLVO_VEA_20_PETROL (same tier/timing); NZ GST-incl, not yet checked against this engine' FROM public.ef_parts_data WHERE engine_family_id = 'VOLVO_VEA_20_PETROL' ON CONFLICT (engine_family_id, category_id) DO NOTHING;

INSERT INTO public.fleet_vehicles (vehicle_id, make, model, submodel, chassis_code, year_from, year_to, engine_family_id, fuel, body_type, drivetrain, notes) VALUES
  ('MERC_CCLASS_W202_93_00', 'Mercedes-Benz', 'C-Class', 'C180-C240 petrol (W202)', 'W202', 1993, 2000, 'MB_M111_M112_20_32', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_CCLASS_W203_00_07', 'Mercedes-Benz', 'C-Class', 'C180/C200 Kompressor (W203)', 'W203', 2000, 2007, 'MB_M271_18_FORCED', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_CCLASS_W203V6_00_07', 'Mercedes-Benz', 'C-Class', 'C240/C320 V6 (W203)', 'W203V6', 2000, 2007, 'MB_M272_M276_35_V6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_CCLASS_W203D_00_07', 'Mercedes-Benz', 'C-Class', 'C200/C220 CDI (W203)', 'W203D', 2000, 2007, 'MB_OM611_OM646_22_DIESEL', 'diesel', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_CCLASS_W204_07_14', 'Mercedes-Benz', 'C-Class', 'C180/C200/C250 petrol (W204)', 'W204', 2007, 2014, 'MB_M271_18_FORCED', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_CCLASS_W204V6_07_14', 'Mercedes-Benz', 'C-Class', 'C350 V6 (W204)', 'W204V6', 2007, 2014, 'MB_M272_M276_35_V6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_CCLASS_W205_14_21', 'Mercedes-Benz', 'C-Class', 'C180/C200 1.6T (W205)', 'W205', 2014, 2021, 'MB_M270_16_20_TURBO', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_CCLASS_W206_21_NOW', 'Mercedes-Benz', 'C-Class', 'C200 1.5T MHEV (W206)', 'W206', 2021, NULL, 'MB_M274_20_TURBO', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ACLASS_W168_98_04', 'Mercedes-Benz', 'A-Class', 'A140-A200 (W168)', 'W168', 1998, 2004, 'MB_M166_M266_14_20', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ACLASS_W169_04_12', 'Mercedes-Benz', 'A-Class', 'A150-A200 (W169)', 'W169', 2004, 2012, 'MB_M166_M266_14_20', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ACLASS_W176_12_18', 'Mercedes-Benz', 'A-Class', 'A180/A200/A250 1.6-2.0T (W176)', 'W176', 2012, 2018, 'MB_M270_16_20_TURBO', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ACLASS_W177_18_NOW', 'Mercedes-Benz', 'A-Class', 'A180/A200/A250 1.3-2.0T (W177)', 'W177', 2018, NULL, 'MB_M282_13_TURBO', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ACLASS_W176D_12_NOW', 'Mercedes-Benz', 'A-Class', 'A180d/A200d diesel', 'W176D', 2012, NULL, 'MB_OM651_21_DIESEL', 'diesel', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_BCLASS_W245_05_11', 'Mercedes-Benz', 'B-Class', 'B170-B200 (W245)', 'W245', 2005, 2011, 'MB_M166_M266_14_20', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_BCLASS_W246_11_18', 'Mercedes-Benz', 'B-Class', 'B180/B200 1.6T (W246)', 'W246', 2011, 2018, 'MB_M270_16_20_TURBO', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_BCLASS_W246D_11_18', 'Mercedes-Benz', 'B-Class', 'B180d/B200d diesel', 'W246D', 2011, 2018, 'MB_OM651_21_DIESEL', 'diesel', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_CLA_C117_13_19', 'Mercedes-Benz', 'CLA', 'CLA180-CLA250 (C117)', 'C117', 2013, 2019, 'MB_M270_16_20_TURBO', 'petrol', 'coupe', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_CLA_C118_19_NOW', 'Mercedes-Benz', 'CLA', 'CLA180-CLA250 (C118)', 'C118', 2019, NULL, 'MB_M282_13_TURBO', 'petrol', 'coupe', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_GLA_X156_14_20', 'Mercedes-Benz', 'GLA', 'GLA180-GLA250 (X156)', 'X156', 2014, 2020, 'MB_M270_16_20_TURBO', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_GLA_H247_20_NOW', 'Mercedes-Benz', 'GLA', 'GLA180-GLA250 (H247)', 'H247', 2020, NULL, 'MB_M282_13_TURBO', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_GLA_X156D_14_NOW', 'Mercedes-Benz', 'GLA', 'GLA200d/GLA220d diesel', 'X156D', 2014, NULL, 'MB_OM651_21_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ECLASS_W210_95_02', 'Mercedes-Benz', 'E-Class', 'E200-E280 (W210)', 'W210', 1995, 2002, 'MB_M111_M112_20_32', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ECLASS_W211_02_09', 'Mercedes-Benz', 'E-Class', 'E200K/E240/E350 (W211)', 'W211', 2002, 2009, 'MB_M272_M276_35_V6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ECLASS_W211K_02_09', 'Mercedes-Benz', 'E-Class', 'E200K/E250 CGI (W211/W212)', 'W211K', 2002, 2009, 'MB_M271_18_FORCED', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ECLASS_W212_09_16', 'Mercedes-Benz', 'E-Class', 'E350 V6 (W212)', 'W212', 2009, 2016, 'MB_M272_M276_35_V6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ECLASS_W212D_09_16', 'Mercedes-Benz', 'E-Class', 'E350 BlueTEC/CDI V6 (W212)', 'W212D', 2009, 2016, 'MB_OM642_30_V6_DIESEL', 'diesel', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ECLASS_W213_16_NOW', 'Mercedes-Benz', 'E-Class', 'E200/E300 2.0T (W213)', 'W213', 2016, NULL, 'MB_M274_20_TURBO', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ML_W164_99_11', 'Mercedes-Benz', 'ML', 'ML320/ML350 V6 (W163/W164)', 'W164', 1999, 2011, 'MB_M272_M276_35_V6', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_ML_W166D_05_15', 'Mercedes-Benz', 'ML', 'ML250/ML320/ML350 CDI-BlueTEC', 'W166D', 2005, 2015, 'MB_OM642_30_V6_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_GLE_W166_15_19', 'Mercedes-Benz', 'GLE', 'GLE250d/GLE350d (W166)', 'W166', 2015, 2019, 'MB_OM642_30_V6_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_GLE_V167_19_NOW', 'Mercedes-Benz', 'GLE', 'GLE300d/GLE400d (V167)', 'V167', 2019, NULL, 'MB_OM656_30_I6_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_GLS_X166_16_NOW', 'Mercedes-Benz', 'GLS', 'GLS350d/GLS400d (X166/X167)', 'X166', 2016, NULL, 'MB_OM656_30_I6_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_GLS_X167P_16_NOW', 'Mercedes-Benz', 'GLS', 'GLS450/GLS580 petrol', 'X167P', 2016, NULL, 'MB_M256_30_TURBO_MHEV', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_SPRINTER_T1N_96_06', 'Mercedes-Benz', 'Sprinter', '2.1-2.7 CDI (T1N)', 'T1N', 1996, 2006, 'MB_OM611_OM646_22_DIESEL', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_SPRINTER_NCV3_06_NOW', 'Mercedes-Benz', 'Sprinter', '311-319 CDI 4cyl (NCV3)', 'NCV3', 2006, NULL, 'MB_OM651_21_DIESEL', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_SPRINTER_NCV3V6_06_18', 'Mercedes-Benz', 'Sprinter', '316-324 CDI V6', 'NCV3V6', 2006, 2018, 'MB_OM642_30_V6_DIESEL', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_VITO_W638_97_14', 'Mercedes-Benz', 'Vito', '108-115 CDI (W638)', 'W638', 1997, 2014, 'MB_OM611_OM646_22_DIESEL', 'diesel', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_VITO_W447_14_NOW', 'Mercedes-Benz', 'Vito', '111-119 CDI (W447)', 'W447', 2014, NULL, 'MB_OM651_21_DIESEL', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_XCLASS_X470_18_20', 'Mercedes-Benz', 'X-Class', 'X220d/X250d/X350d', 'X470', 2018, 2020, 'MB_YS23_23_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_SLK_R170_97_11', 'Mercedes-Benz', 'SLK', 'SLK230K/SLK200K (R170/R171)', 'R170', 1997, 2011, 'MB_M271_18_FORCED', 'petrol', 'convertible', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_SLK_R171V6_04_16', 'Mercedes-Benz', 'SLK', 'SLK350 V6 (R171/R172)', 'R171V6', 2004, 2016, 'MB_M272_M276_35_V6', 'petrol', 'convertible', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_SLK_R172_11_16', 'Mercedes-Benz', 'SLK', 'SLK200/250 (R172)', 'R172', 2011, 2016, 'MB_M274_20_TURBO', 'petrol', 'convertible', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_CLK_C209_97_09', 'Mercedes-Benz', 'CLK', 'CLK200K-CLK320', 'C209', 1997, 2009, 'MB_M111_M112_20_32', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_IMPREZA_GC_92_00', 'Subaru', 'Impreza', '1.6/1.8/2.0 (GC/GF)', 'GC', 1992, 2000, 'SUB_EJ18_EJ20_BELT', 'petrol', 'sedan', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_IMPREZA_GD_00_07', 'Subaru', 'Impreza', '1.5/2.0 (GD/GG)', 'GD', 2000, 2007, 'SUB_EJ18_EJ20_BELT', 'petrol', 'hatch', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_IMPREZA_GJ_11_16', 'Subaru', 'Impreza', '1.6/2.0 (GP/GJ)', 'GJ', 2011, 2016, 'SUB_FB16_16_TURBO', 'petrol', 'hatch', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_IMPREZA_GT_16_NOW', 'Subaru', 'Impreza', '1.6/2.0 (GK/GT)', 'GT', 2016, NULL, 'SUB_FB20_20_CHAIN', 'petrol', 'hatch', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_LEGACY_BG_89_03', 'Subaru', 'Legacy', '2.0/2.5 (BC/BG/BD/BH)', 'BG', 1989, 2003, 'SUB_EJ18_EJ20_BELT', 'petrol', 'wagon', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_LEGACY_BP_03_09', 'Subaru', 'Legacy', '2.0/2.5 (BL/BP)', 'BP', 2003, 2009, 'SUB_EJ25_25_BOXER_BELT', 'petrol', 'wagon', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_LEGACY_BRD_09_14', 'Subaru', 'Legacy', '2.0 Diesel (BR)', 'BRD', 2009, 2014, 'SUB_EE20_20_DIESEL', 'diesel', 'wagon', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_LEGACY_BN_14_21', 'Subaru', 'Legacy', '2.0/2.5i (BN/BS)', 'BN', 2014, 2021, 'SUB_FB25_25_CHAIN', 'petrol', 'wagon', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_OUTBACK_BH_96_03', 'Subaru', 'Outback', '2.5 (BG/BH)', 'BH', 1996, 2003, 'SUB_EJ25_25_BOXER_BELT', 'petrol', 'wagon', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_OUTBACK_BPH6_03_14', 'Subaru', 'Outback', '3.0/3.6 H6 (BP/BR)', 'BPH6', 2003, 2014, 'SUB_EZ30_EZ36_H6', 'petrol', 'wagon', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_FORESTER_SF_97_02', 'Subaru', 'Forester', '2.0 (SF)', 'SF', 1997, 2002, 'SUB_EJ18_EJ20_BELT', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_FORESTER_SG_02_08', 'Subaru', 'Forester', '2.0/2.5 NA (SG)', 'SG', 2002, 2008, 'SUB_EJ25_25_BOXER_BELT', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_FORESTER_SHD_08_18', 'Subaru', 'Forester', '2.0D diesel (SH)', 'SHD', 2008, 2018, 'SUB_EE20_20_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_FORESTER_SJ20_12_NOW', 'Subaru', 'Forester', '2.0i (SJ) / 2.0 e-Boxer', 'SJ20', 2012, NULL, 'SUB_FB20_20_CHAIN', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_XV_GTH_17_NOW', 'Subaru', 'XV', '2.0i Hybrid / Crosstrek', 'GTH', 2017, NULL, 'SUB_FB20_20_CHAIN', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_CROSSTREK_GU_23_NOW', 'Subaru', 'Crosstrek', '2.0 (GU)', 'GU', 2023, NULL, 'SUB_FB20_20_CHAIN', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_EXIGA_YA_08_12', 'Subaru', 'Exiga', '2.0 (YA4/YA5)', 'YA', 2008, 2012, 'SUB_EJ18_EJ20_BELT', 'petrol', 'wagon', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_EXIGA_YA9_12_18', 'Subaru', 'Exiga', '2.0i (YA9)', 'YA9', 2012, 2018, 'SUB_FB20_20_CHAIN', 'petrol', 'wagon', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_LEVORG_VM4_14_20', 'Subaru', 'Levorg', '1.6GT (VM4)', 'VM4', 2014, 2020, 'SUB_FB16_16_TURBO', 'petrol', 'wagon', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_LEVORG_VM4B_14_20', 'Subaru', 'Levorg', '2.0GT-S (VM4)', 'VM4B', 2014, 2020, 'SUB_FA20DIT_20_TURBO', 'petrol', 'wagon', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_TRIBECA_B9_06_14', 'Subaru', 'Tribeca', '3.0/3.6 H6', 'B9', 2006, 2014, 'SUB_EZ30_EZ36_H6', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_TREZIA_NCP120_10_16', 'Subaru', 'Trezia', '1.3/1.5', 'NCP120', 2010, 2016, 'TOY_1NR_2NR_13_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_WRX_VB_21_NOW', 'Subaru', 'WRX', '2.4T (VB)', 'VB', 2021, NULL, 'SUB_FA24_24_TURBO', 'petrol', 'sedan', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_WRX_GC8_93_07', 'Subaru', 'WRX', '2.0T (GC8/GDA)', 'GC8', 1993, 2007, 'SUB_EJ20_20_TURBO', 'petrol', 'sedan', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUBA_BRZ_ZD8_21_NOW', 'Subaru', 'BRZ', '2.4 (ZD8)', 'ZD8', 2021, NULL, 'SUB_FB25_25_CHAIN', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_SWIFT_SF413_85_04', 'Suzuki', 'Swift', '1.0/1.3 (SA310/SF413)', 'SF413', 1985, 2004, 'SUZ_G13BB_13', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_SWIFT_RS415_04_10', 'Suzuki', 'Swift', '1.3/1.5 (RS413/RS415)', 'RS415', 2004, 2010, 'SUZ_M13_M15_CHAIN', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_SWIFT_ZC83T_17_NOW', 'Suzuki', 'Swift', '1.0 BoosterJet RS (ZC83)', 'ZC83T', 2017, NULL, 'SUZ_K10C_10_TURBO', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_SWIFT_ZD_24_NOW', 'Suzuki', 'Swift', '1.2 3cyl (ZD)', 'ZD', 2024, NULL, 'SUZ_K12B_12', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_VITARA_SE416_88_05', 'Suzuki', 'Vitara', '1.6/2.0 V6 (Sidekick)', 'SE416', 1988, 2005, 'SUZ_G16_J18_BELT', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_VITARA_LYH_22_NOW', 'Suzuki', 'Vitara', '1.4T hybrid', 'LYH', 2022, NULL, 'SUZ_K14_14', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_JIMNY_JA11_86_98', 'Suzuki', 'Jimny', '0.66T/1.0/1.3 (SJ/JA)', 'JA11', 1986, 1998, 'SUZ_G13BB_13', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_GRANDVITAR_HT_98_05', 'Suzuki', 'Grand Vitara', '2.0/2.5 V6 (FT/HT)', 'HT', 1998, 2005, 'SUZ_H25A_V6_BELT', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_GRANDVITAR_JT_05_17', 'Suzuki', 'Grand Vitara', '1.6/2.0/2.4 (JT)', 'JT', 2005, 2017, 'SUZ_J20_J24_GV', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_ESCUDO_TD_90_22', 'Suzuki', 'Escudo', '1.6/2.0/2.4 (YE/TA/TD)', 'TD', 1990, 2022, 'SUZ_J20_J24_GV', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_SX4_RW_06_14', 'Suzuki', 'SX4', '2.0 (RW)', 'RW', 2006, 2014, 'SUZ_J20_J24_GV', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_SX4SCROSS_JY_13_22', 'Suzuki', 'SX4 S-Cross', '1.6 (JY)', 'JY', 2013, 2022, 'SUZ_M16A_16', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_SX4SCROSS_JYT_13_22', 'Suzuki', 'SX4 S-Cross', '1.4T (JY)', 'JYT', 2013, 2022, 'SUZ_K14_14', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_SCROSS_YB_22_NOW', 'Suzuki', 'S-Cross', '1.4T / hybrid (YA/YB)', 'YB', 2022, NULL, 'SUZ_K14_14', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_IGNIS_HV_00_08', 'Suzuki', 'Ignis', '1.3/1.5 (HV)', 'HV', 2000, 2008, 'SUZ_M13_M15_CHAIN', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_BALENO_EG_95_02', 'Suzuki', 'Baleno', '1.3/1.6/1.8 (EG)', 'EG', 1995, 2002, 'SUZ_G16_J18_BELT', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_BALENO_EW_16_23', 'Suzuki', 'Baleno', '1.0T/1.4 (EW)', 'EW', 2016, 2023, 'SUZ_K14_14', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_SPLASH_XB32S_08_15', 'Suzuki', 'Splash', '1.0/1.2', 'XB32S', 2008, 2015, 'SUZ_K12B_12', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_AERIO_RB_01_09', 'Suzuki', 'Aerio', '1.5/1.8', 'RB', 2001, 2009, 'SUZ_M13_M15_CHAIN', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_KIZASHI_FR_10_16', 'Suzuki', 'Kizashi', '2.4', 'FR', 2010, 2016, 'SUZ_J20_J24_GV', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_FRONX_FRO_25_NOW', 'Suzuki', 'Fronx', '1.5 MHEV', 'FRO', 2025, NULL, 'SUZ_K14_14', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_CELERIO_LF_15_22', 'Suzuki', 'Celerio', '1.0', 'LF', 2015, 2022, 'SUZ_K10B_10_3CYL', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_SOLIO_MA15_01_22', 'Suzuki', 'Solio', '1.2 / hybrid', 'MA15', 2001, 2022, 'SUZ_K12B_12', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_ALTO_HA25_81_14', 'Suzuki', 'Alto', '0.66/1.0 (HA/HC)', 'HA25', 1981, 2014, 'SUZ_K6A_F6A_KEI', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_CARRY_DA_87_NOW', 'Suzuki', 'Carry', '0.66 kei truck/van', 'DA', 1987, NULL, 'SUZ_K6A_F6A_KEI', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_APV_GD_05_17', 'Suzuki', 'APV', '1.6 van', 'GD', 2005, 2017, 'SUZ_M16A_16', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_WAGONR_MA_98_06', 'Suzuki', 'Wagon R+', '1.0/1.2', 'MA', 1998, 2006, 'SUZ_K10B_10_3CYL', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SUZU_SAMURAI_SJ413_82_99', 'Suzuki', 'Samurai', '1.3', 'SJ413', 1982, 1999, 'SUZ_G13BB_13', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_LANDCRUISE_TRJ150_09_NOW', 'Toyota', 'Land Cruiser Prado', '2.7 petrol (TRJ120/150)', 'TRJ150', 2009, NULL, 'TOY_2TRFE_27', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_LANDCRUISE_HDJ100_98_07', 'Toyota', 'Land Cruiser 100', '4.2 TD (HDJ100) / 4.7 V8', 'HDJ100', 1998, 2007, 'TOY_1HZ_42_DIESEL_I6', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_BLADE_AZE156_06_12', 'Toyota', 'Blade', '2.4 (AZE156)', 'AZE156', 2006, 2012, 'TOY_2AZFE_24', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_BLADE_GRE156_06_12', 'Toyota', 'Blade', 'Master 3.5 (GRE156)', 'GRE156', 2006, 2012, 'TOY_2GRFE_35_V6', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_CALDINA_ST215_96_02', 'Toyota', 'Caldina', '1.8/2.0 (ST210/ST215)', 'ST215', 1996, 2002, 'TOY_3SFE_20_BELT', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_CALDINA_ZZT241_02_07', 'Toyota', 'Caldina', '1.8/2.0 (ZZT241/AZT241)', 'ZZT241', 2002, 2007, 'TOY_1AZFE_20', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_IST_NCP60_02_07', 'Toyota', 'Ist', '1.3 (NCP60)', 'NCP60', 2002, 2007, 'TOY_2NZFE_13', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_IST_NCP110_07_16', 'Toyota', 'Ist', '1.5 (NCP110)', 'NCP110', 2007, 2016, 'TOY_1NZFE_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_VANGUARD_ACA33_07_13', 'Toyota', 'Vanguard', '2.4/3.5 (ACA33/GSA33)', 'ACA33', 2007, 2013, 'TOY_2AZFE_24', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_RACTIS_NCP100_05_16', 'Toyota', 'Ractis', '1.3/1.5 (NCP100)', 'NCP100', 2005, 2016, 'TOY_1NZFE_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_VELLFIRE_ANH20_08_15', 'Toyota', 'Vellfire', '2.4/3.5 (ANH20/GGH20)', 'ANH20', 2008, 2015, 'TOY_2AZFE_24', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_VELLFIRE_AGH30_15_NOW', 'Toyota', 'Vellfire', '2.5 / 2.5 Hybrid (AGH30)', 'AGH30', 2015, NULL, 'TOY_2ARFE_25', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_STARLET_EP91_89_99', 'Toyota', 'Starlet', '1.3 / 1.3T (EP82/EP91)', 'EP91', 1989, 1999, 'TOY_4E5E_13_15_BELT', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_ALTEZZA_SXE10_98_05', 'Toyota', 'Altezza', '2.0 (SXE10)', 'SXE10', 1998, 2005, 'TOY_3SFE_20_BELT', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_IPSUM_ACM21_96_09', 'Toyota', 'Ipsum', '2.0/2.4 (SXM10/ACM21)', 'ACM21', 1996, 2009, 'TOY_2AZFE_24', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_PREVIA_ACR50_90_19', 'Toyota', 'Previa', '2.4 (ACR30/50)', 'ACR50', 1990, 2019, 'TOY_2AZFE_24', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_SAI_AZK10_09_17', 'Toyota', 'Sai', '2.4 Hybrid (AZK10)', 'AZK10', 2009, 2017, 'TOY_2AZFXE_24_HYBRID', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_REGIUS_KZH_97_20', 'Toyota', 'Regius', '2.0/2.7 petrol, 3.0D', 'KZH', 1997, 2020, 'TOY_2TRFE_27', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_CROWN_GRS180_90_18', 'Toyota', 'Crown', '2.5/3.0 (GRS180/GS)', 'GRS180', 1990, 2018, 'TOY_4GRFSE_25_V6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_CORONA_ST191_83_01', 'Toyota', 'Corona', '1.8/2.0 (ST190/ST210)', 'ST191', 1983, 2001, 'TOY_3SFE_20_BELT', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_CELICA_ZZT231_85_06', 'Toyota', 'Celica', '1.8/2.0 (ST185-ZZT231)', 'ZZT231', 1985, 2006, 'TOY_3SFE_20_BELT', 'petrol', 'coupe', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_MR2_SW20_84_07', 'Toyota', 'MR2', '2.0 (SW20/ZZW30)', 'SW20', 1984, 2007, 'TOY_3SFE_20_BELT', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_ALLEX_NZE121_01_06', 'Toyota', 'Allex', '1.5 (NZE121)', 'NZE121', 2001, 2006, 'TOY_1NZFE_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_ALLION_ZZT240_01_07', 'Toyota', 'Allion', '1.5/1.8/2.0 (NZT240/ZZT240)', 'ZZT240', 2001, 2007, 'TOY_1ZZFE_18', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_ALLION_ZRT260_07_21', 'Toyota', 'Allion', '1.5/1.8/2.0 (NZT260/ZRT260)', 'ZRT260', 2007, 2021, 'TOY_2ZRFE_18', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_SPACIO_ZZE122_96_07', 'Toyota', 'Spacio', '1.5/1.6 (NZE121)', 'ZZE122', 1996, 2007, 'TOY_1ZZFE_18', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_FUNCARGO_NCP20_99_05', 'Toyota', 'Funcargo', '1.3/1.5 (NCP20/21)', 'NCP20', 1999, 2005, 'TOY_1NZFE_15', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_RAUM_NCZ20_97_11', 'Toyota', 'Raum', '1.5 (NCZ20)', 'NCZ20', 1997, 2011, 'TOY_1NZFE_15', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_PLATZ_NCP12_99_05', 'Toyota', 'Platz', '1.0/1.3/1.5 (SCP11/NCP12)', 'NCP12', 1999, 2005, 'TOY_1NZFE_15', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_PASSO_KGC10_04_23', 'Toyota', 'Passo', '1.0/1.3 (KGC10/QNC10)', 'KGC10', 2004, 2023, 'TOY_1KRFE_10', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_ISIS_ANM10_04_17', 'Toyota', 'Isis', '1.8/2.0 (ZGM10/ANM10)', 'ANM10', 2004, 2017, 'TOY_1ZZFE_18', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_BB_NCP35_00_16', 'Toyota', 'bB', '1.3/1.5 (NCP30/35)', 'NCP35', 2000, 2016, 'TOY_1NZFE_15', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_RUSH_J200_06_10', 'Toyota', 'Rush', '1.5 (J200)', 'J200', 2006, 2010, 'TOY_1NZFE_15', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_FORTUNER_GUN156_16_NOW', 'Toyota', 'Fortuner', '2.7 / 2.4D / 2.8D (AN160)', 'GUN156', 2016, NULL, 'TOY_1GDFTV_28_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_CARIB_AE111_88_02', 'Toyota', 'Carib', '1.6 (AE95/AE111)', 'AE111', 1988, 2002, 'TOY_4AFE_7AFE_16_18', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_SPRINTER_AE110_83_00', 'Toyota', 'Sprinter', '1.5/1.6/1.8 (AE100/AE110)', 'AE110', 1983, 2000, 'TOY_4AFE_7AFE_16_18', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_DYNATOYOAC_BU_87_16', 'Toyota', 'Dyna / Toyoace', '2.8/3.0 diesel truck', 'BU', 1987, 2016, 'TOY_1TR_2TR_20_DIESEL', 'diesel', 'ute', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_TOWNACELIT_KR42_84_13', 'Toyota', 'Townace / Liteace', '1.8/2.0 petrol van', 'KR42', 1984, 2013, 'TOY_3SFE_20_BELT', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_GRANVIA_KCH_95_02', 'Toyota', 'Granvia', '3.0D (KZH)', 'KCH', 1995, 2002, 'TOY_1KZTE_30_TDIESEL', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('LEXU_IS300H_AVE30_13_24', 'Lexus', 'IS300h', '2.5 hybrid (AVE30)', 'AVE30', 2013, 2024, 'TOY_2ARFXE_25_HYBRID', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('LEXU_HS250H_ANF10_09_18', 'Lexus', 'HS250h', '2.4 hybrid (ANF10)', 'ANF10', 2009, 2018, 'TOY_2AZFXE_24_HYBRID', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('LEXU_GS450H_GWS191_06_20', 'Lexus', 'GS450h', '3.5 hybrid', 'GWS191', 2006, 2020, 'LEX_2GRFSE_35_D4S', 'hybrid_petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('LEXU_UX250H_MZAH10_19_NOW', 'Lexus', 'UX250h', '2.0 hybrid', 'MZAH10', 2019, NULL, 'TOY_M20AFXS_20_HYBRID', 'hybrid_petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('LEXU_LBX_MAYH10_24_NOW', 'Lexus', 'LBX', '1.5 hybrid', 'MAYH10', 2024, NULL, 'TOY_M15AFXE_15_HYBRID', 'hybrid_petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('DAIH_SIRION_M300_98_18', 'Daihatsu', 'Sirion', '1.0/1.3 (M100/M300)', 'M300', 1998, 2018, 'TOY_1NZFE_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('DAIH_TERIOS_J200_97_16', 'Daihatsu', 'Terios', '1.3/1.5 (J100/J200)', 'J200', 1997, 2016, 'TOY_1NZFE_15', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_INSIGHT_ZE2_99_14', 'Honda', 'Insight', '1.3 IMA Hybrid (ZE2)', 'ZE2', 1999, 2014, 'HON_LDA_IMA_HYBRID', 'hybrid_petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_CRZ_ZF1_10_16', 'Honda', 'CR-Z', '1.5 IMA Hybrid (ZF1)', 'ZF1', 2010, 2016, 'HON_LDA_IMA_HYBRID', 'hybrid_petrol', 'coupe', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_GRACE_GM4_14_20', 'Honda', 'Grace', '1.5 Hybrid (GM4/5)', 'GM4', 2014, 2020, 'HON_LEB_15_IDCD_HYBRID', 'hybrid_petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_SHUTTLE_GP7_11_21', 'Honda', 'Shuttle', '1.5 / Hybrid (GP7/GK8)', 'GP7', 2011, 2021, 'HON_LEB_15_IDCD_HYBRID', 'hybrid_petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_FREED_GB3_08_20', 'Honda', 'Freed', '1.5 / Hybrid (GB3/GB5)', 'GB3', 2008, 2020, 'HON_L13_L15_13_15', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_ZRV_RZ_23_NOW', 'Honda', 'ZR-V', '2.0 (RZ)', 'RZ', 2023, NULL, 'HON_K20_20', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_AIRWAVE_GJ1_05_10', 'Honda', 'Airwave', '1.5 (GJ1/2)', 'GJ1', 2005, 2010, 'HON_L13_L15_13_15', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_EDIX_BE_04_09', 'Honda', 'Edix', '1.7/2.0/2.4 (BE)', 'BE', 2004, 2009, 'HON_K20_20', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_CROSSROAD_RT_07_10', 'Honda', 'Crossroad', '1.8/2.0 (RT)', 'RT', 2007, 2010, 'HON_R18A_18', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_INSPIRE_UC1_98_12', 'Honda', 'Inspire', '2.0/2.5/3.0/3.5 V6 (UC1/CP3)', 'UC1', 1998, 2012, 'HON_J_SERIES_V6', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_ELYSION_RR_04_13', 'Honda', 'Elysion', '2.4/3.0 (RR)', 'RR', 2004, 2013, 'HON_K24_24', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_LOGO_GA3_96_01', 'Honda', 'Logo', '1.3 (GA3)', 'GA3', 1996, 2001, 'HON_L13_L15_13_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_COLT_Z30_02_13', 'Mitsubishi', 'Colt', '1.3/1.5 (Z30)', 'Z30', 2002, 2013, 'MIT_4A9_13_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_COLT_CJ_84_03', 'Mitsubishi', 'Colt', '1.3/1.5/1.6 (CJ/CA)', 'CJ', 1984, 2003, 'MIT_4G15_4G18_15_16', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_L300_SD_80_14', 'Mitsubishi', 'L300', '2.4 petrol / 2.5D van', 'SD', 1980, 2014, 'MIT_4G6_4G9_16_20', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_GALANT_EA_88_13', 'Mitsubishi', 'Galant', '2.0/2.4/2.5 V6 (EA/EC/DJ)', 'EA', 1988, 2013, 'MIT_4G6_4G9_16_20', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_DELICA_PD_91_16', 'Mitsubishi', 'Delica', '2.4/3.0 (PD/PE)', 'PD', 1991, 2016, 'MIT_4G6_4G9_16_20', 'petrol', 'van', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_RVR_N61_91_15', 'Mitsubishi', 'RVR', '1.8/2.0 (N61/N71)', 'N61', 1991, 2015, 'MIT_4G6_4G9_16_20', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_CHALLENGER_K9_96_15', 'Mitsubishi', 'Challenger', '2.5D/3.0 (K9)', 'K9', 1996, 2015, 'MIT_4D56_25_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_L200_K74_79_05', 'Mitsubishi', 'L200', '2.5D (K74/KB4)', 'K74', 1979, 2005, 'MIT_4D56_25_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_GRANDIS_NA4W_03_10', 'Mitsubishi', 'Grandis', '2.4 (NA4W)', 'NA4W', 2003, 2010, 'MIT_4B11_4B12_20_24', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_AIRTREK_CU_01_08', 'Mitsubishi', 'Airtrek', '2.0/2.4 (CU)', 'CU', 2001, 2008, 'MIT_4B11_4B12_20_24', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_DIAMANTE_F31_95_05', 'Mitsubishi', 'Diamante', '3.5 V6 (F31)', 'F31', 1995, 2005, 'MIT_6G72_6G74_V6', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_EXPRESS_EXP_20_22', 'Mitsubishi', 'Express', '2.0D van (Renault/Nissan)', 'EXP', 2020, 2022, 'REN_K9K_15_DCI', 'diesel', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_IX35_LM_10_16', 'Hyundai', 'ix35', '2.0 / 2.4 (LM)', 'LM', 2010, 2016, 'HKM_THETA_II_20_24', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_IX35_LMD_10_16', 'Hyundai', 'ix35', '2.0 CRDi (LM)', 'LMD', 2010, 2016, 'HKM_D4HA_20_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_I20_PB_09_20', 'Hyundai', 'i20', '1.4 (PB)', 'PB', 2009, 2020, 'HKM_KAPPA_12_14', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_I20_BC3_20_NOW', 'Hyundai', 'i20', '1.0T/1.2 (BC3)', 'BC3', 2020, NULL, 'HKM_KAPPA_12_14', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_IMAX_TQ_08_21', 'Hyundai', 'iMax', '2.4 / 2.5 CRDi', 'TQ', 2008, 2021, 'HKM_D4CB_25_DIESEL', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_STARIA_US4_21_NOW', 'Hyundai', 'Staria', '2.2 CRDi', 'US4', 2021, NULL, 'HKM_D4HA_20_DIESEL', 'diesel', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_I40_VF_11_18', 'Hyundai', 'i40', '2.0 / 1.7 CRDi', 'VF', 2011, 2018, 'HKM_THETA_II_20_24', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_VENUE_QX_19_NOW', 'Hyundai', 'Venue', '1.6', 'QX', 2019, NULL, 'HKM_G4FC_16', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_KONA_OS_17_NOW', 'Hyundai', 'Kona', '1.6T', 'OS', 2017, NULL, 'HKM_GAMMA_16T_TGDI', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('KIA_CERATO_YD_04_24', 'Kia', 'Cerato', '1.6/2.0 (TD/YD)', 'YD', 2004, 2024, 'HKM_G4FG_G4NA_CHAIN', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('KIA_SOUL_PS_09_19', 'Kia', 'Soul', '1.6/2.0 (AM/PS)', 'PS', 2009, 2019, 'HKM_G4FC_16', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SSAN_KORANDO_C300_11_23', 'SsangYong', 'Korando', '2.0 petrol (C300)', 'C300', 2011, 2023, 'SSY_G16_G20_PETROL', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SSAN_KORANDO_C200_11_23', 'SsangYong', 'Korando', '2.0/2.2 diesel', 'C200', 2011, 2023, 'SSY_D20_D22_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SSAN_ACTYONSPOR_QJ_06_19', 'SsangYong', 'Actyon Sport', '2.0 diesel ute', 'QJ', 2006, 2019, 'SSY_D20_D22_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('SSAN_TIVOLI_X100_15_24', 'SsangYong', 'Tivoli', '1.6 petrol', 'X100', 2015, 2024, 'SSY_G16_G20_PETROL', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SSAN_REXTON_Y200_05_18', 'SsangYong', 'Rexton', '2.7/2.0/2.2 diesel', 'Y200', 2005, 2018, 'SSY_E23_27_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('SSAN_G4REXTON_Y400_17_24', 'SsangYong', 'G4 Rexton', '2.2 diesel', 'Y400', 2017, 2024, 'SSY_D20_D22_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('SSAN_RHINO_Q200_19_24', 'SsangYong', 'Rhino', '2.2 diesel ute', 'Q200', 2019, 2024, 'SSY_D20_D22_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_TERRANO_R20_86_02', 'Nissan', 'Terrano', '2.7TD / 3.0TD (R20)', 'R20', 1986, 2002, 'NIS_TD27_27_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_SAFARI_Y61_79_07', 'Nissan', 'Safari', '4.2D / 2.8D (Y60/Y61)', 'Y61', 1979, 2007, 'NIS_TD27_27_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_NAVARA_D21_86_97', 'Nissan', 'Navara', '2.5D/2.7D (D21)', 'D21', 1986, 1997, 'NIS_TD27_27_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_NAVARA_D22_97_04', 'Nissan', 'Navara', '2.5D/3.0D (D22)', 'D22', 1997, 2004, 'NIS_ZD30_30_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_DATSUN_D21P_73_02', 'Nissan', 'Datsun', '2.7D pickup / 2.0-2.4 petrol', 'D21P', 1973, 2002, 'NIS_TD27_27_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_ATLAS_F23_83_17', 'Nissan', 'Atlas', '2.7D / 3.0D truck', 'F23', 1983, 2017, 'NIS_TD27_27_DIESEL', 'diesel', 'ute', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_SKYLINE_R33_82_01', 'Nissan', 'Skyline', 'RB20/RB25/RB26 (R32-R34)', 'R33', 1982, 2001, 'NIS_RB_20_26_I6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_SKYLINE_V35_01_NOW', 'Nissan', 'Skyline', 'V35/V36/V37 2.5-3.7 V6', 'V35', 2001, NULL, 'NIS_VQ35DE_35_V6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_FUGA_Y50_04_19', 'Nissan', 'Fuga', '2.5/3.5 V6 (Y50)', 'Y50', 2004, 2019, 'NIS_VQ35DE_35_V6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_PULSAR_N15_82_06', 'Nissan', 'Pulsar', '1.5/1.6/1.8 (N14-N16)', 'N15', 1982, 2006, 'NIS_MR18DE_18', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_PRIMERA_P11_90_08', 'Nissan', 'Primera', '1.8/2.0 (P10-P12)', 'P11', 1990, 2008, 'NIS_SR20_20', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_SERENA_C25_91_NOW', 'Nissan', 'Serena', '2.0 (C24-C27)', 'C25', 1991, NULL, 'NIS_MR20DE_20', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_LAFESTA_B30_04_18', 'Nissan', 'Lafesta', '2.0 (B30)', 'B30', 2004, 2018, 'NIS_MR20DE_20', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_VANETTE_M20_83_NOW', 'Nissan', 'Vanette', '1.8 / NV200 1.6 (C22/M20)', 'M20', 1983, NULL, 'NIS_HR15DE_15', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_NV350_E26_01_NOW', 'Nissan', 'NV350', '2.0/2.5 (E26)', 'E26', 2001, NULL, 'NIS_QR25DE_25', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_NV350_E26D_12_NOW', 'Nissan', 'NV350', '2.5D (E26)', 'E26D', 2012, NULL, 'NIS_YD25_25_DIESEL', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_NV200_M20_09_NOW', 'Nissan', 'NV200', '1.6 (M20)', 'M20', 2009, NULL, 'NIS_HR15DE_15', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_MAXIMA_A33_84_13', 'Nissan', 'Maxima', '3.0/3.5 V6 (A32-A35)', 'A33', 1984, 2013, 'NIS_VQ25_VQ30_V6', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_BLUEBIRD_U13_80_19', 'Nissan', 'Bluebird', '1.8/2.0 (U12-U14, G10)', 'U13', 1980, 2019, 'NIS_SR20_20', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_PATHFINDER_R51_87_NOW', 'Nissan', 'Pathfinder', '2.5D / 3.5 (R51/R52)', 'R51', 1987, NULL, 'NIS_YD25_25_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_PATHFINDER_R52_05_NOW', 'Nissan', 'Pathfinder', '3.5 V6 (R51/R52)', 'R52', 2005, NULL, 'NIS_VQ35DE_35_V6', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_MICRA_K12_92_18', 'Nissan', 'Micra', '1.0/1.2/1.4/1.5 (K11-K13)', 'K12', 1992, 2018, 'NIS_HR15DE_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_CARAVAN_E25_86_25', 'Nissan', 'Caravan', '2.0/2.4/3.0', 'E25', 1986, 2025, 'NIS_QR25DE_25', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_FAIRLADY_Z33_74_21', 'Nissan', 'Fairlady', '350Z/370Z/300ZX', 'Z33', 1974, 2021, 'NIS_VQ35DE_35_V6', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_SILVIA_S15_79_11', 'Nissan', 'Silvia', 'SR20 (S13-S15)', 'S15', 1979, 2011, 'NIS_SR20_20', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_PRESAGE_U31_98_09', 'Nissan', 'Presage', '2.5 (U30/U31)', 'U31', 1998, 2009, 'NIS_QR25DE_25', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_LEAF_ZE0_10_NOW', 'Nissan', 'Leaf', 'BEV (ZE0/AZE0)', 'ZE0', 2010, NULL, 'NIS_LEAF_BEV', 'bev', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_COURIER_PH_91_06', 'Ford', 'Courier', '2.5D / 2.6 petrol (PC-PH)', 'PH', 1991, 2006, 'FORD_WL_25_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_FALCON_BA_88_16', 'Ford', 'Falcon', '3.9/4.0 I6 (EA-AU, BA-FG)', 'BA', 1988, 2016, 'FORD_BARRA_40_I6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_FALCON_XR8_88_16', 'Ford', 'Falcon', 'V8 XR8 / 5.0 (EB-FG)', 'XR8', 1988, 2016, 'FORD_V8_46_50', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_MUSTANG_S197_99_14', 'Ford', 'Mustang', '4.0 V6 / 4.6 V8 / 5.0 V8', 'S197', 1999, 2014, 'FORD_V8_46_50', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_MUSTANG_S550_15_NOW', 'Ford', 'Mustang', '5.0 GT / 2.3 EcoBoost (S550)', 'S550', 2015, NULL, 'FORD_V8_46_50', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_PUMA_JK_20_NOW', 'Ford', 'Puma', '1.0 EcoBoost MHEV', 'JK', 2020, NULL, 'FORD_ECOBOOST_10_3CYL', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_PUMA_EC_98_02', 'Ford', 'Puma', '1.4/1.7 Zetec', 'EC', 1998, 2002, 'FORD_SIGMA_13_14', 'petrol', 'coupe', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_MONDEO_MK4_94_21', 'Ford', 'Mondeo', '1.8/2.0/2.5 (MK1-MK4)', 'MK4', 1994, 2021, 'FORD_ZETEC_20_ZETEC_E', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_ESCAPE_BA_00_16', 'Ford', 'Escape', '2.3/3.0 V6 Duratec', 'BA', 2000, 2016, 'FORD_KUGA_25_DURATEC', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_ECOSPORT_BK_13_20', 'Ford', 'EcoSport', '1.0/1.5', 'BK', 2013, 2020, 'FORD_ECOBOOST_10_3CYL', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_ESCORT_MK5_67_01', 'Ford', 'Escort', '1.3-1.8 (MK3-MK5, Orion)', 'MK5', 1967, 2001, 'FORD_ESCORT_ZETEC_16', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_LASER_KN_81_03', 'Ford', 'Laser', '1.3-1.8 (KC-KN)', 'KN', 1981, 2003, 'MAZ_B6_BP_FS_LEGACY', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_ENDURA_CD_18_20', 'Ford', 'Endura', '2.0D bi-turbo', 'CD', 2018, 2020, 'FORD_YN2S_20_BITURBO', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_FAIRMONT_EF_65_08', 'Ford', 'Fairmont', '3.9/4.0 / V8', 'EF', 1965, 2008, 'FORD_BARRA_40_I6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_F150_F150_85_NOW', 'Ford', 'F150', '4.6/5.0/5.4 V8 (NZ imports)', 'F150', 1985, NULL, 'FORD_V8_46_50', 'petrol', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_EXPLORER_UN_91_10', 'Ford', 'Explorer', '4.0/4.6', 'UN', 1991, 2010, 'FORD_V8_46_50', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'Commodore', '3.8 V6 (VN-VZ)', 'VT', 1988, 2006, 'HOL_ECOTEC_38_V6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_COMMODORE_VTSS_88_06', 'Holden', 'Commodore', '5.0/5.7/6.0 V8 (VN-VZ)', 'VTSS', 1988, 2006, 'HOL_LS_V8', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_COMMODORE_VE_06_17', 'Holden', 'Commodore', '3.0/3.6 V6 (VE/VF)', 'VE', 2006, 2017, 'HOL_ALLOYTEC_36_V6', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_COMMODORE_VEV8_06_17', 'Holden', 'Commodore', '6.0/6.2 V8 (VE/VF)', 'VEV8', 2006, 2017, 'HOL_LS_V8', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_COMMODORE_ZB_18_20', 'Holden', 'Commodore', '2.0T / 3.6 (ZB)', 'ZB', 2018, 2020, 'HOL_ALLOYTEC_36_V6', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_TRAX_TJ_13_NOW', 'Holden', 'Trax', '1.4T / 1.8 (TJ)', 'TJ', 2013, NULL, 'HOL_A14NET_14T', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_ASTRA_AH_95_21', 'Holden', 'Astra', '1.4T/1.6/1.8 (PJ/BK/AH)', 'AH', 1995, 2021, 'HOL_GM_FAMILY1_16_18', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_RODEO_RA_82_12', 'Holden', 'Rodeo', '2.8TD / 3.0TD / 3.5 V6 (TF/RA)', 'RA', 1982, 2012, 'ISU_4JG2_31_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_EQUINOX_EQ_17_21', 'Holden', 'Equinox', '2.0T / 1.5T (EQ)', 'EQ', 2017, 2021, 'HOL_A14NET_14T', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_SPARK_MP_10_20', 'Holden', 'Spark', '1.4 (MP)', 'MP', 2010, 2020, 'HOL_GM_FAMILY1_16_18', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_ACADIA_AC_18_21', 'Holden', 'Acadia', '3.6 V6 (AC)', 'AC', 2018, 2021, 'HOL_ALLOYTEC_36_V6', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_TRAILBLAZE_RG_16_20', 'Holden', 'Trailblazer', '2.8TD (RG)', 'RG', 2016, 2020, 'HOL_LWN_28_DURAMAX', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_CAPTIVA_CG_06_19', 'Holden', 'Captiva', '2.4/2.2D/3.0/3.6 (CG/CF)', 'CG', 2006, 2019, 'HOL_ALLOYTEC_36_V6', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_BARINA_TM_85_19', 'Holden', 'Barina', '1.4/1.6/1.8 (MF-TM)', 'TM', 1985, 2019, 'HOL_GM_FAMILY1_16_18', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_MALIBU_V300_13_16', 'Holden', 'Malibu', '2.4 (V300)', 'V300', 2013, 2016, 'HOL_GM_FAMILY1_16_18', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_MONARO_V2_01_06', 'Holden', 'Monaro', 'CV8 5.7/6.0 V8', 'V2', 2001, 2006, 'HOL_LS_V8', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('CHEV_CAMARO_A1_67_24', 'Chevrolet', 'Camaro', '6.2 V8 SS (NZ imports)', 'A1', 1967, 2024, 'HOL_LS_V8', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('CHEV_CORVETTE_C5_68_24', 'Chevrolet', 'Corvette', '5.7-6.2 V8 LS', 'C5', 1968, 2024, 'HOL_LS_V8', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_1SERIES_E87_04_11', 'BMW', '1 Series', '116i/118i/120i E8x (N45/N46)', 'E87', 2004, 2011, 'BMW_N46_N43_20', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_1SERIES_F20_11_19', 'BMW', '1 Series', '116i/118i/120i F20 (N13/N20/B38)', 'F20', 2011, 2019, 'BMW_N13_16_TURBO', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_1SERIES_F40_19_NOW', 'BMW', '1 Series', '118i/120i F40 (B38/B48)', 'F40', 2019, NULL, 'MINI_B38_15_TURBO', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_2SERIES_F22_14_NOW', 'BMW', '2 Series', '218i/220i (F22/F45/F44)', 'F22', 2014, NULL, 'MINI_B38_15_TURBO', 'petrol', 'coupe', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_3SERIES_E46_87_13', 'BMW', '3 Series', '316i-330i (E36/E46/E90)', 'E46', 1987, 2013, 'BMW_I6_M5X_N5X', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_3SERIES_E90T_06_14', 'BMW', '3 Series', '335i (E90 N54/N55)', 'E90T', 2006, 2014, 'BMW_N54_N55_30_TURBO', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_5SERIES_E60_90_10', 'BMW', '5 Series', '523i-530i (E39/E60)', 'E60', 1990, 2010, 'BMW_I6_M5X_N5X', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_X1_E84_09_15', 'BMW', 'X1', '18i/20i/20d E84', 'E84', 2009, 2015, 'BMW_N20_20_TURBO', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_X1_F48_15_NOW', 'BMW', 'X1', '18i/20i F48', 'F48', 2015, NULL, 'MINI_B38_15_TURBO', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_X2_F39_18_NOW', 'BMW', 'X2', '18i/20i (F39)', 'F39', 2018, NULL, 'BMW_B48_20_TURBO', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_X5_E53_00_06', 'BMW', 'X5', '3.0i/4.4 (E53)', 'E53', 2000, 2006, 'BMW_I6_M5X_N5X', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_X5_E70_06_NOW', 'BMW', 'X5', 'xDrive30d/40d (E70/F15/G05)', 'E70', 2006, NULL, 'BMW_N57_30_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_X7_G07_19_NOW', 'BMW', 'X7', 'xDrive40i/M50d (G07)', 'G07', 2019, NULL, 'BMW_B58_30_TURBO', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_Z3_E367_96_02', 'BMW', 'Z3', '1.9/2.8', 'E36/7', 1996, 2002, 'BMW_I6_M5X_N5X', 'petrol', 'convertible', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_Z4_E85_02_19', 'BMW', 'Z4', '2.5/3.0/2.0T', 'E85', 2002, 2019, 'BMW_I6_M5X_N5X', 'petrol', 'convertible', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_MINI_R56_01_NOW', 'BMW', 'MINI', 'Cooper/One R50-R56/F56', 'R56', 2001, NULL, 'MINI_PRINCE_16', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MINI_HATCH_F56_14_NOW', 'Mini', 'Hatch', 'Cooper/Cooper S F56/F55', 'F56', 2014, NULL, 'MINI_B38_15_TURBO', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MINI_HATCH_R56_01_14', 'Mini', 'Hatch', 'Cooper/Cooper S R50-R56', 'R56', 2001, 2014, 'MINI_PRINCE_16', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('PORS_CAYENNE_9PA_03_NOW', 'Porsche', 'Cayenne', '3.0/3.6/4.8 / 3.0D', '9PA', 2003, NULL, 'AUDI_EA839_30_TFSI_V6', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('PORS_MACAN_95B_14_NOW', 'Porsche', 'Macan', '2.0T / 2.9 V6', '95B', 2014, NULL, 'VW_EA888_20_TSI', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('PORS_911_997_73_NOW', 'Porsche', '911', 'Carrera 3.4-3.8', '997', 1973, NULL, 'POR_9A1_30_FLAT6', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('LAND_DEFENDER_L316_84_16', 'Land Rover', 'Defender', '110/90 2.5Td5 / 2.2 / 2.4 TDCi', 'L316', 1984, 2016, 'LR_TD5_25_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('LAND_DEFENDER_L663_20_NOW', 'Land Rover', 'Defender', '110/90 2.0D/3.0D (L663)', 'L663', 2020, NULL, 'LR_INGENIUM_20_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('LAND_DISCOVERY_LJ_89_04', 'Land Rover', 'Discovery', 'Series 1/2 Td5/300Tdi/V8', 'LJ', 1989, 2004, 'LR_TD5_25_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('LAND_DISCOVERY_L319_04_17', 'Land Rover', 'Discovery', '3/4 2.7/3.0 TDV6', 'L319', 2004, 2017, 'LR_AJ_V6_30_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('LAND_FREELANDER_L314_00_14', 'Land Rover', 'Freelander', '2.0 TD4 / 2.2 TD4 / 2.5 V6', 'L314', 2000, 2014, 'LR_224DT_22_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('LAND_RANGEROVER_L538_11_NOW', 'Land Rover', 'Range Rover', 'Evoque 2.0/2.2D', 'L538', 2011, NULL, 'LR_INGENIUM_20_PETROL', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('JAGU_XF_X250_08_NOW', 'Jaguar', 'XF', '2.2D / 3.0D / 2.0T', 'X250', 2008, NULL, 'LR_224DT_22_DIESEL', 'diesel', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('JAGU_EPACE_X540_18_NOW', 'Jaguar', 'E-Pace', '2.0 P250 / D180', 'X540', 2018, NULL, 'LR_INGENIUM_20_PETROL', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('JEEP_CHEROKEE_KL_74_NOW', 'Jeep', 'Cherokee', '3.2/3.7 V6 (KJ/KK/KL)', 'KL', 1974, NULL, 'JEEP_PENTASTAR_36_V6', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('JEEP_COMPASS_MK_06_NOW', 'Jeep', 'Compass', '2.0/2.4 (MK49/MP)', 'MK', 2006, NULL, 'HKM_THETA_II_20_24', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('JEEP_GRANDCHERO_WK2D_11_21', 'Jeep', 'Grand Cherokee', '3.0D V6 CRD (WK2)', 'WK2D', 2011, 2021, 'JEEP_VM_30_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('JEEP_GRANDCHERO_WK_96_NOW', 'Jeep', 'Grand Cherokee', '3.6/5.7 (WJ/WK/WL)', 'WK', 1996, NULL, 'JEEP_PENTASTAR_36_V6', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('DODG_JOURNEY_JC_08_18', 'Dodge', 'Journey', '2.4 / 3.6 V6', 'JC', 2008, 2018, 'JEEP_PENTASTAR_36_V6', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_VERISA_DC_04_15', 'Mazda', 'Verisa', '1.3/1.5 (DC)', 'DC', 2004, 2015, 'MAZ_ZY_VE_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_CX7_ER_05_12', 'Mazda', 'CX-7', '2.3T / 2.5 (ER)', 'ER', 2005, 2012, 'MAZ_MZR_23_L3', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_FAMILIA_BJ_70_17', 'Mazda', 'Familia', '1.3-1.8 (BG/BH/BJ/BF)', 'BJ', 1970, 2017, 'MAZ_B6_BP_FS_LEGACY', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_BONGO_SK_82_NOW', 'Mazda', 'Bongo', '1.8/2.0/2.2D/2.5D', 'SK', 1982, NULL, 'MAZ_WL_25_TURBODIESEL', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_BONGO_SS_82_NOW', 'Mazda', 'Bongo', '1.8 / 2.0 petrol', 'SS', 1982, NULL, 'MAZ_FS_18_LEGACY', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_MPV_LW_91_16', 'Mazda', 'MPV', '2.3/2.5/3.0 (LW/LY)', 'LW', 1991, 2016, 'MAZ_MZR_23_L3', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_BIANTE_CC_08_18', 'Mazda', 'Biante', '2.0 (CC)', 'CC', 2008, 2018, 'MAZ_MZR_20_LF', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_MX5_NB_89_15', 'Mazda', 'MX-5', '1.6/1.8/2.0 (NA/NB/NC)', 'NB', 1989, 2015, 'MAZ_B6_BP_FS_LEGACY', 'petrol', 'convertible', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_323_BA_77_04', 'Mazda', '323', '1.5-1.8 (BF/BG/BA)', 'BA', 1977, 2004, 'MAZ_B6_BP_FS_LEGACY', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_DEMIO_DW_96_01', 'Mazda', 'Demio', '1.3/1.5 (DW)', 'DW', 1996, 2001, 'MAZ_ZY_VE_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_TRIBUTE_EP_00_08', 'Mazda', 'Tribute', '2.0/3.0', 'EP', 2000, 2008, 'FORD_MONDEO_25_DURATEC_V6', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_EUNOS_EUN_88_06', 'Mazda', 'Eunos', '800/500/Cosmo', 'EUN', 1988, 2006, 'MAZ_KL_30_V6', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_TOUAREG_7L_03_NOW', 'Volkswagen', 'Touareg', '3.0 TDI V6', '7L', 2003, NULL, 'AUDI_30_TDI_V6', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_TOUAREG_7L3_03_18', 'Volkswagen', 'Touareg', '3.6 FSI / 4.2', '7L3', 2003, 2018, 'VW_VR6_32_36', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_BEETLE_5C_97_19', 'Volkswagen', 'Beetle', '1.4TSI / 2.0 / 1.6', '5C', 1997, 2019, 'VW_EA888_18_TSI', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_TRANSPORTE_T6_03_NOW', 'Volkswagen', 'Transporter', 'T5/T6 2.0 TDI', 'T6', 2003, NULL, 'VW_EA288_20_TDI', 'diesel', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_CADDY_2K_04_NOW', 'Volkswagen', 'Caddy', '1.2 TSI / 1.4 TSI', '2K', 2004, NULL, 'VW_EA211_12_TSI', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_CADDY_2KD_04_NOW', 'Volkswagen', 'Caddy', '1.6 / 2.0 TDI', '2KD', 2004, NULL, 'VW_EA189_16_TDI', 'diesel', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_CRAFTER_2E_07_NOW', 'Volkswagen', 'Crafter', '2.0 TDI', '2E', 2007, NULL, 'VW_EA189_20_TDI', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_GOLF_MK3_82_03', 'Volkswagen', 'Golf', 'Mk2/Mk3/Mk4 1.6-2.0 8v/16v', 'MK3', 1982, 2003, 'VW_EA111_16_MPI', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_A3_8L_97_NOW', 'Audi', 'A3', '1.8T / 1.4 TFSI / 2.0', '8L', 1997, NULL, 'VW_EA211_14_TSI', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_A4_B6_95_07', 'Audi', 'A4', '1.8T / 2.0 / 2.4 / 3.0 (B5-B7)', 'B6', 1995, 2007, 'VW_EA113_20_TFSI', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_A6_C7_93_NOW', 'Audi', 'A6', '2.0T / 2.8 / 3.0 TFSI', 'C7', 1993, NULL, 'AUDI_EA839_30_TFSI_V6', 'petrol', 'sedan', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_A6_C7D_04_NOW', 'Audi', 'A6', '3.0 TDI', 'C7D', 2004, NULL, 'AUDI_30_TDI_V6', 'diesel', 'sedan', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_Q7_4M_06_NOW', 'Audi', 'Q7', '3.0 TDI / 3.0 TFSI', '4M', 2006, NULL, 'AUDI_30_TDI_V6', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_A1_8X_10_NOW', 'Audi', 'A1', '1.4 TFSI / 1.0 TFSI', '8X', 2010, NULL, 'VW_EA211_14_TSI', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_Q2_GA_16_NOW', 'Audi', 'Q2', '1.0/1.4/2.0 TFSI', 'GA', 2016, NULL, 'VW_EA211_14_TSI', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_Q8_4M8_18_NOW', 'Audi', 'Q8', '3.0 TFSI/TDI', '4M8', 2018, NULL, 'AUDI_EA839_30_TFSI_V6', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SKOD_KODIAQ_NS_17_NOW', 'Skoda', 'Kodiaq', '1.4/2.0 TSI / 2.0 TDI', 'NS', 2017, NULL, 'VW_EA888_20_TSI', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('SKOD_SUPERB_3V_03_NOW', 'Skoda', 'Superb', '1.8/2.0 TSI / 2.0 TDI', '3V', 2003, NULL, 'VW_EA888_20_TSI', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SKOD_KAROQ_NU_18_NOW', 'Skoda', 'Karoq', '1.5 TSI evo', 'NU', 2018, NULL, 'VW_EA211_15_TSI_EVO', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SKOD_KAMIQ_NW_20_NOW', 'Skoda', 'Kamiq', '1.0/1.5 TSI', 'NW', 2020, NULL, 'VW_EA211_15_TSI_EVO', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('CUPR_FORMENTOR_KM_21_NOW', 'Cupra', 'Formentor', '2.0 TSI 4Drive', 'KM', 2021, NULL, 'VW_EA888_20_TSI', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MG_3_SZP1_14_NOW', 'MG', '3', '1.5', 'SZP1', 2014, NULL, 'MG_SAIC_15_NA', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MG_4_EH32_22_NOW', 'MG', '4', 'EV 51-77kWh', 'EH32', 2022, NULL, 'NIS_LEAF_BEV', 'bev', 'hatch', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('HAVA_H6_B01_17_NOW', 'Haval', 'H6', '2.0T / 1.5T / hybrid', 'B01', 2017, NULL, 'GWM_4N20_20_TURBO', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HAVA_JOLION_JL_21_NOW', 'Haval', 'Jolion', '1.5T / hybrid', 'JL', 2021, NULL, 'GWM_15_TURBO', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HAVA_H2_H2_16_21', 'Haval', 'H2', '1.5T', 'H2', 2016, 2021, 'GWM_15_TURBO', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('GWM_CANNON_P01_20_NOW', 'GWM', 'Cannon', '2.0D / 2.0T', 'P01', 2020, NULL, 'GWM_GW4D20_20_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('GWM_ORA_R1_22_NOW', 'GWM', 'Ora', 'BEV 48kWh', 'R1', 2022, NULL, 'NIS_LEAF_BEV', 'bev', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('GREA_V240STEED_V240_09_21', 'Great Wall', 'V240/Steed', '2.4P / 2.0D', 'V240', 2009, 2021, 'GWM_GW4D20_20_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('LDV_G10_SV81_15_NOW', 'LDV', 'G10', '1.9/2.0D / 2.0 petrol', 'SV81', 2015, NULL, 'LDV_MAXUS_DIESEL', 'diesel', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('LDV_V80_V80_12_NOW', 'LDV', 'V80', '2.5D', 'V80', 2012, NULL, 'LDV_MAXUS_DIESEL', 'diesel', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('LDV_DELIVER9_EV90_21_NOW', 'LDV', 'Deliver 9', '2.0D', 'EV90', 2021, NULL, 'LDV_MAXUS_DIESEL', 'diesel', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('FOTO_TUNLAND_P201_12_NOW', 'Foton', 'Tunland', '2.8D Cummins', 'P201', 2012, NULL, 'FOTON_ISF28_28_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('OMOD_C5_T19_24_NOW', 'Omoda', 'C5', '1.5T', 'T19', 2024, NULL, 'CHERY_15_TURBO', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('PEUG_307_T5_01_08', 'Peugeot', '307', '1.6/2.0', 'T5', 2001, 2008, 'PSA_TU_EP_14_16', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('PEUG_207_WA_06_13', 'Peugeot', '207', '1.4/1.6', 'WA', 2006, 2013, 'PSA_TU_EP_14_16', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('PEUG_206_2_98_09', 'Peugeot', '206', '1.4/1.6', '2', 1998, 2009, 'PSA_TU_EP_14_16', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('CITR_C4_B7_04_NOW', 'Citroen', 'C4', '1.6 / 1.2 PureTech', 'B7', 2004, NULL, 'PSA_TU_EP_14_16', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_SONATA_NF_96_18', 'Hyundai', 'Sonata', '2.0/2.4/3.3', 'NF', 1996, 2018, 'HKM_THETA_II_20_24', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('KIA_RIO_JB_00_11', 'Kia', 'Rio', '1.4/1.6 (DC/JB)', 'JB', 2000, 2011, 'HKM_ALPHA_14_16_BELT', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('ISUZ_BIGHORN_UBS_81_02', 'Isuzu', 'Bighorn', '3.1D / 3.0D (UBS)', 'UBS', 1981, 2002, 'ISU_4JG2_31_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_HILUX_LN106_83_97', 'Toyota', 'Hilux', '2.4/2.8/3.0 D, 2.0-3.0 petrol (LN/RN/YN)', 'LN106', 1983, 1997, 'TOY_1TR_2TR_20_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_COROLLA_AE101_83_99', 'Toyota', 'Corolla', '1.3-1.8 (AE80-AE101)', 'AE101', 1983, 1999, 'TOY_4AFE_7AFE_16_18', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_RAV4_SXA10_94_00', 'Toyota', 'RAV4', '2.0 (SXA10/11)', 'SXA10', 1994, 2000, 'TOY_3SFE_20_BELT', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_CAMRY_SXV20_82_00', 'Toyota', 'Camry', '2.2/2.4/3.0 (SV21-SXV20)', 'SXV20', 1982, 2000, 'TOY_3SFE_20_BELT', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_HIACE_H100_82_96', 'Toyota', 'Hiace', '2.4/2.8/3.0 D, 2.0-2.7 petrol (H100)', 'H100', 1982, 1996, 'TOY_1TR_2TR_20_DIESEL', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('TOYO_ALPHARD_ANH10_02_08', 'Toyota', 'Alphard', '2.4 / 3.0 V6 (ANH10)', 'ANH10', 2002, 2008, 'TOY_2AZFE_24', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_CIVIC_EK_79_05', 'Honda', 'Civic', '1.3-1.7 SOHC (EF-EU)', 'EK', 1979, 2005, 'HON_D_SERIES_13_17_BELT', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_CIVIC_FD_05_NOW', 'Honda', 'Civic', '1.8 R18A/2.0 K20 (FD/FK/FB)', 'FD', 2005, NULL, 'HON_R18A_18', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_CIVIC_FC_16_NOW', 'Honda', 'Civic', '1.5T (FC)', 'FC', 2016, NULL, 'HON_L15B_15T', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_JAZZ_GE_93_NOW', 'Honda', 'Jazz', '1.3/1.5 (GD/GE/GK)', 'GE', 1993, NULL, 'HON_L13_L15_13_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_STREAM_RN_00_14', 'Honda', 'Stream', '1.7/2.0 (RN)', 'RN', 2000, 2014, 'HON_K20_20', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_OUTLANDER_CU_02_06', 'Mitsubishi', 'Outlander', '2.4 (CU 4G69)', 'CU', 2002, 2006, 'MIT_4G6_4G9_16_20', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_LANCER_CS_76_18', 'Mitsubishi', 'Lancer', '1.5-2.0 4G (CK/CS/CY)', 'CS', 1976, 2018, 'MIT_4G15_4G18_15_16', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_PAJERO_V20_82_96', 'Mitsubishi', 'Pajero', '2.5D/2.8D/3.0 V6 (L040/V20)', 'V20', 1982, 1996, 'MIT_4D56_25_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_CRV_RD1_95_97', 'Honda', 'CR-V', '2.0 (RD1) 1995-97', 'RD1', 1995, 1997, 'HON_B_SERIES_16_18_20', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_CRV_RS_22_NOW', 'Honda', 'CR-V', '1.5T / 2.0 e:HEV (RS)', 'RS', 2022, NULL, 'HON_L15B_15T', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_ODYSSEY_RB_94_23', 'Honda', 'Odyssey', '2.4 (RB/RC/RL)', 'RB', 1994, 2023, 'HON_K24_24', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_ACCORD_CP_80_16', 'Honda', 'Accord', '2.0/2.4 (CL/CM/CP/CR)', 'CP', 1980, 2016, 'HON_K24_24', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_INTEGRA_DC_85_08', 'Honda', 'Integra', '1.8/2.0 (DC/DB/DA)', 'DC', 1985, 2008, 'HON_B_SERIES_16_18_20', 'petrol', 'coupe', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_CITY_GM_82_19', 'Honda', 'City', '1.3/1.5 (GM/GA/GD)', 'GM', 1982, 2019, 'HON_L13_L15_13_15', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_PRELUDE_BB_79_01', 'Honda', 'Prelude', '2.0/2.2/2.3', 'BB', 1979, 2001, 'HON_F_SERIES_20_22_23', 'petrol', 'coupe', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOND_STEPWGN_RK_96_22', 'Honda', 'Stepwgn', '2.0 (RF/RG/RK)', 'RK', 1996, 2022, 'HON_K20_20', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_NOTE_E12_04_NOW', 'Nissan', 'Note', '1.2 e-Power / 1.5 (E11/E12/E13)', 'E12', 2004, NULL, 'NIS_HR15DE_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_CUBE_Z11_98_20', 'Nissan', 'Cube', '1.5 (Z10/Z11/Z12)', 'Z11', 1998, 2020, 'NIS_HR15DE_15', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_JUKE_F15_10_25', 'Nissan', 'Juke', '1.5/1.6 (F15/F16)', 'F15', 2010, 2025, 'NIS_HR15DE_15', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_LATIO_N17_05_17', 'Nissan', 'Latio', '1.2/1.5', 'N17', 2005, 2017, 'NIS_HR15DE_15', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_AD_Y12_94_23', 'Nissan', 'AD', '1.5 (Y12)', 'Y12', 1994, 2023, 'NIS_HR15DE_15', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_KICKS_P15_20_25', 'Nissan', 'Kicks', '1.2 e-Power', 'P15', 2020, 2025, 'NIS_HR15DE_15', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_MISTRAL_R20M_94_99', 'Nissan', 'Mistral', '2.7TD (R20)', 'R20M', 1994, 1999, 'NIS_TD27_27_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('NISS_ENV200_ENV200_14_22', 'Nissan', 'e-NV200', 'BEV', 'E-NV200', 2014, 2022, 'NIS_LEAF_BEV', 'bev', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('LAND_RANGEROVER_L322_72_NOW', 'Land Rover', 'Range Rover', '3.0D V6 / 4.4 V8 TDV8 / 5.0', 'L322', 1972, NULL, 'LR_AJ_V6_30_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('GREA_GWMCANNON_P01_20_24', 'Great Wall', 'GWM Cannon', '2.0D', 'P01', 2020, 2024, 'GWM_GW4D20_20_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('JEEP_WRANGLER_JK_85_NOW', 'Jeep', 'Wrangler', '3.6 V6 / 2.0T / 2.8 CRD', 'JK', 1985, NULL, 'JEEP_PENTASTAR_36_V6', 'petrol', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('JEEP_RENEGADE_BU_15_NOW', 'Jeep', 'Renegade', '1.4T / 2.4', 'BU', 2015, NULL, 'FIAT_MULTIAIR_14T', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('LEXU_NX_AGZ10_14_NOW', 'Lexus', 'NX', 'NX200t/300h/350h/450h+', 'AGZ10', 2014, NULL, 'TOY_A25AFXS_25_HYBRID', 'hybrid_petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('LEXU_RX_AL10_05_NOW', 'Lexus', 'RX', 'RX350/RX450h/RX500h', 'AL10', 2005, NULL, 'TOY_2GRFE_35_V6', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('LEXU_LS460_USF40_06_17', 'Lexus', 'LS460', '4.6 V8 / LS600h', 'USF40', 2006, 2017, 'LEX_2URGSE_50_V8', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('LEXU_LX_J300_08_NOW', 'Lexus', 'LX', '3.3D / 4.6 / 5.7', 'J300', 2008, NULL, 'TOY_F33AFTV_33_V6_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_PASSAT_B7_77_NOW', 'Volkswagen', 'Passat', '1.8T / 2.0 TSI / 2.0 TDI / 3.6 V6', 'B7', 1977, NULL, 'VW_EA888_20_TSI', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_EOS_1F_06_14', 'Volkswagen', 'Eos', '2.0 TFSI / 3.2 V6', '1F', 2006, 2014, 'VW_EA113_20_TFSI', 'petrol', 'convertible', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_TOURAN_1T_03_22', 'Volkswagen', 'Touran', '1.4 TSI / 2.0 TDI', '1T', 2003, 2022, 'VW_EA111_14_TSI', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_JETTA_1K_05_NOW', 'Volkswagen', 'Jetta', '1.4TSI / 2.0 FSI', '1K', 2005, NULL, 'VW_EA111_14_TSI', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLK_AMAROK_2H3_17_NOW', 'Volkswagen', 'Amarok', '3.0 TDI V6 (2H)', '2H3', 2017, NULL, 'VW_30_TDI_V6_AMAROK', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('SKOD_FABIA_5J_00_22', 'Skoda', 'Fabia', '1.2 TSI / 1.4 / 1.6', '5J', 2000, 2022, 'VW_EA211_12_TSI', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('SKOD_SCALA_NW1_19_NOW', 'Skoda', 'Scala', '1.0/1.5 TSI', 'NW1', 2019, NULL, 'VW_EA211_15_TSI_EVO', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_TT_8N_99_NOW', 'Audi', 'TT', '1.8T / 2.0 TFSI / 3.2 V6', '8N', 1999, NULL, 'VW_EA113_20_TFSI', 'petrol', 'coupe', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_S4_B8_94_NOW', 'Audi', 'S4', '3.0 TFSI / 4.2', 'B8', 1994, NULL, 'AUDI_EA839_30_TFSI_V6', 'petrol', 'sedan', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_A5_8T_07_NOW', 'Audi', 'A5', '2.0 TFSI / 3.0 TFSI', '8T', 2007, NULL, 'AUDI_EA888_18_MULTITRONIC', 'petrol', 'coupe', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('AUDI_A7_4G_10_22', 'Audi', 'A7', '3.0 TFSI/TDI', '4G', 2010, 2022, 'AUDI_30_TDI_V6', 'diesel', 'sedan', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_3SERIES_F30D_99_NOW', 'BMW', '3 Series', '320d/318d (E46/E90/F30/G20)', 'F30D', 1999, NULL, 'BMW_B47_20_DIESEL', 'diesel', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_X3_E83_04_NOW', 'BMW', 'X3', '2.0/3.0 (E83/F25/G01)', 'E83', 2004, NULL, 'BMW_B48_20_TURBO', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_X4_F26_14_24', 'BMW', 'X4', 'xDrive20d/30i', 'F26', 2014, 2024, 'BMW_B47_20_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_X6_E71_07_NOW', 'BMW', 'X6', 'xDrive30d/40i', 'E71', 2007, NULL, 'BMW_N57_30_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_4SERIES_F32_13_NOW', 'BMW', '4 Series', '420i/430i', 'F32', 2013, NULL, 'BMW_B48_20_TURBO', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_5SERIES_G30_77_NOW', 'BMW', '5 Series', '520d/530d/530i/M5', 'G30', 1977, NULL, 'BMW_B47_20_DIESEL', 'diesel', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_135I_E82_07_21', 'BMW', '135i', 'N54/N55 3.0T', 'E82', 2007, 2021, 'BMW_N54_N55_30_TURBO', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_M3_E46_86_NOW', 'BMW', 'M3', 'S54/S65/S55', 'E46', 1986, NULL, 'BMW_B58_30_TURBO', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_528I_E39_77_16', 'BMW', '528i', '2.8/2.0T/3.0', 'E39', 1977, 2016, 'BMW_I6_M5X_N5X', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('BMW_318TI_E36C_94_05', 'BMW', '318ti', '1.8/1.9 (E36 compact)', 'E36C', 1994, 2005, 'BMW_N46_N43_20', 'petrol', 'hatch', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_MAZDA2_DY_02_07', 'Mazda', 'Mazda2', '1.5 (DY)', 'DY', 2002, 2007, 'MAZ_ZY_VE_15', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_PREMACY_CP_99_10', 'Mazda', 'Premacy', '1.8/2.0 (CP)', 'CP', 1999, 2010, 'MAZ_FS_18_LEGACY', 'petrol', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_CX9_TB_07_NOW', 'Mazda', 'CX-9', '3.7 V6 / 2.5T (TB/TC)', 'TB', 2007, NULL, 'MAZ_KL_30_V6', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_B2500_UN_96_06', 'Mazda', 'B2500', '2.5D (UN)', 'UN', 1996, 2006, 'MAZ_WL_25_TURBODIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_CX80_KL_24_NOW', 'Mazda', 'CX-80', '3.3 turbo diesel / PHEV', 'KL', 2024, NULL, 'MAZ_CX60_33_INLINE6_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MAZD_E2000_SR_84_11', 'Mazda', 'E2000', '2.0 / 2.2D van', 'SR', 1984, 2011, 'MAZ_FS_18_LEGACY', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_ELANTRA_MD_00_NOW', 'Hyundai', 'Elantra', '1.8/2.0 (XD/HD/MD/AD)', 'MD', 2000, NULL, 'HKM_BETA_20_BELT', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_ACCENT_RB_94_20', 'Hyundai', 'Accent', '1.4/1.6 (LC/MC/RB/HC)', 'RB', 1994, 2020, 'HKM_ALPHA_14_16_BELT', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_SANTAFE_CM_00_12', 'Hyundai', 'Santa Fe', '2.2D CRDi (SM/CM)', 'CM', 2000, 2012, 'HKM_D4HA_20_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_PALISADE_LX2_20_NOW', 'Hyundai', 'Palisade', '2.2D / 3.8 V6', 'LX2', 2020, NULL, 'HKM_D4HA_20_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_VELOSTER_FS_11_21', 'Hyundai', 'Veloster', '1.6 / 1.6T', 'FS', 2011, 2021, 'HKM_G4FC_16', 'petrol', 'coupe', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_TERRACAN_HP_02_07', 'Hyundai', 'Terracan', '2.9 CRDi / 3.5 V6', 'HP', 2002, 2007, 'HKM_D4CB_25_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('HYUN_TB_TB_02_11', 'Hyundai', 'TB', 'Getz 1.3/1.4/1.6', 'TB', 2002, 2011, 'HKM_ALPHA_14_16_BELT', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('KIA_CARNIVAL_VQ_00_NOW', 'Kia', 'Carnival', '2.5 V6 / 2.9D / 2.2D', 'VQ', 2000, NULL, 'HKM_D4HA_20_DIESEL', 'diesel', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('KIA_SORENTO_BL_03_NOW', 'Kia', 'Sorento', '2.2D / 2.4 / 3.3 V6', 'BL', 2003, NULL, 'HKM_D4HA_20_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('KIA_OPTIMA_TF_01_20', 'Kia', 'Optima', '2.4 / 2.0T', 'TF', 2001, 2020, 'HKM_THETA_II_20_24', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('KIA_TASMAN_TK_25_NOW', 'Kia', 'Tasman', '2.2D', 'TK', 2025, NULL, 'HKM_D4HA_20_DIESEL', 'diesel', 'ute', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('KIA_PICANTO_BA_05_16', 'Kia', 'Picanto', '1.0/1.2', 'BA', 2005, 2016, 'HKM_KAPPA_12_14', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_TRANSIT_VM_68_NOW', 'Ford', 'Transit', '2.0 EcoBlue / 2.2 / 2.4 TDCi', 'VM', 1968, NULL, 'FORD_ECOBLUE_20_DIESEL', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_FESTIVA_WB_90_15', 'Ford', 'Festiva', '1.3 (WA/WB/WD)', 'WB', 1990, 2015, 'FORD_SIGMA_13_14', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('FORD_ECONOVAN_SR_81_07', 'Ford', 'Econovan', '1.8/2.0/2.2D van', 'SR', 1981, 2007, 'MAZ_FS_18_LEGACY', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_CRUZE_JH_02_20', 'Holden', 'Cruze', '1.4T/1.8/1.6 (JG/JH)', 'JH', 2002, 2020, 'HOL_GM_FAMILY1_16_18', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_EPICA_EP_07_12', 'Holden', 'Epica', '2.0/2.5 (EP)', 'EP', 2007, 2012, 'HOL_GM_FAMILY1_16_18', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_ADVENTRA_VY_03_07', 'Holden', 'Adventra', '5.7 LS1 / 3.6', 'VY', 2003, 2007, 'HOL_LS_V8', 'petrol', 'wagon', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_VECTRA_ZC_95_07', 'Holden', 'Vectra', '2.2/3.2', 'ZC', 1995, 2007, 'HOL_ALLOYTEC_36_V6', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('HOLD_VIVA_JF_05_10', 'Holden', 'Viva', '1.8', 'JF', 2005, 2010, 'HOL_GM_FAMILY1_16_18', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_380_DB_05_08', 'Mitsubishi', '380', '3.8 V6 (DB)', 'DB', 2005, 2008, 'MIT_6G72_6G74_V6', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('MITS_MIRAGE_A03_12_20', 'Mitsubishi', 'Mirage', '1.2/1.5', 'A03', 2012, 2020, 'MIT_3A92_3B20_10_12', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('RENA_TRAFIC_X82_90_NOW', 'Renault', 'Trafic', '1.6/2.0 dCi', 'X82', 1990, NULL, 'REN_DCI_20_23_VAN', 'diesel', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('RENA_MASTER_X62_96_NOW', 'Renault', 'Master', '2.3 dCi', 'X62', 1996, NULL, 'REN_DCI_20_23_VAN', 'diesel', 'van', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('RENA_CAPTUR_J87_14_NOW', 'Renault', 'Captur', '0.9/1.2 TCe', 'J87', 2014, NULL, 'REN_TCE_09_13_TURBO', 'petrol', 'suv', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('DAIH_HIJET_S200_84_NOW', 'Daihatsu', 'Hijet', '0.66 kei truck/van', 'S200', 1984, NULL, 'DAI_HIJET_66_KEI_TRUCK', 'petrol', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLV_V40_M_97_19', 'Volvo', 'V40', '1.6/2.0 / T4/T5 / D2', 'M', 1997, 2019, 'VOLVO_VEA_20_PETROL', 'petrol', 'hatch', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLV_S60_FS_00_18', 'Volvo', 'S60', '1.6T / 2.4 / T5', 'FS', 2000, 2018, 'VOLVO_B5_24_5CYL', 'petrol', 'sedan', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLV_V50_MW_04_12', 'Volvo', 'V50', '2.4/2.5', 'MW', 2004, 2012, 'VOLVO_B5_24_5CYL', 'petrol', 'wagon', 'fwd', 'Added 090 from NZTA fleet gap audit'),
  ('VOLV_XC90_C_03_NOW', 'Volvo', 'XC90', 'D5/T6/T5', 'C', 2003, NULL, 'VOLVO_VEA_20_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_GLB_X247_20_NOW', 'Mercedes-Benz', 'GLB', '1.3/2.0 turbo', 'X247', 2020, NULL, 'MB_M282_13_TURBO', 'petrol', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_GCLASS_W463_90_NOW', 'Mercedes-Benz', 'G-Class', 'G350d/G450d / petrol', 'W463', 1990, NULL, 'MB_OM656_30_I6_DIESEL', 'diesel', 'suv', '4wd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_CLS_C219_05_22', 'Mercedes-Benz', 'CLS', 'CLS350/CLS500', 'C219', 2005, 2022, 'MB_M272_M276_35_V6', 'petrol', 'coupe', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_MCLASS_W164_06_16', 'Mercedes-Benz', 'M-Class', 'ML350 BlueTEC', 'W164', 2006, 2016, 'MB_OM642_30_V6_DIESEL', 'diesel', 'suv', 'awd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_C63_W204AMG_07_21', 'Mercedes-Benz', 'C63', 'AMG 6.2 V8', 'W204AMG', 2007, 2021, 'MB_M256_30_TURBO_MHEV', 'petrol', 'sedan', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('MERC_V350_W639_04_15', 'Mercedes-Benz', 'V350', 'Viano/V-Class V6', 'W639', 2004, 2015, 'MB_OM642_30_V6_DIESEL', 'diesel', 'van', 'rwd', 'Added 090 from NZTA fleet gap audit'),
  ('KIA_EV3_EV_25_NOW', 'Kia', 'EV3', 'BEV (all variants)', 'EV', 2025, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('KIA_EV5_EV_24_NOW', 'Kia', 'EV5', 'BEV (all variants)', 'EV', 2024, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('VOLK_ID4_EV_21_NOW', 'Volkswagen', 'ID.4', 'BEV (all variants)', 'EV', 2021, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('POLE_POLESTAR2_EV_21_NOW', 'Polestar', 'Polestar 2', 'BEV (all variants)', 'EV', 2021, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('BMW_I_EV_13_NOW', 'BMW', 'i', 'BEV (all variants)', 'EV', 2013, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('TOYO_BZ4X_EV_22_NOW', 'Toyota', 'bZ4X', 'BEV (all variants)', 'EV', 2022, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('AUDI_ETRON_EV_19_NOW', 'Audi', 'e-tron', 'BEV (all variants)', 'EV', 2019, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('MERC_EQA_EV_21_NOW', 'Mercedes-Benz', 'EQA', 'BEV (all variants)', 'EV', 2021, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('SKOD_ENYAQ_EV_21_NOW', 'Skoda', 'Enyaq', 'BEV (all variants)', 'EV', 2021, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('TESL_MODELS_EV_12_NOW', 'Tesla', 'Model S', 'BEV (all variants)', 'EV', 2012, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('ZEEK_7X_EV_25_NOW', 'Zeekr', '7X', 'BEV (all variants)', 'EV', 2025, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('GEEL_EX5_EV_25_NOW', 'Geely', 'EX5', 'BEV (all variants)', 'EV', 2025, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('DONG_BOX_EV_25_NOW', 'Dongfeng', 'Box', 'BEV (all variants)', 'EV', 2025, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('LDV_EDELIVER3_EV_21_NOW', 'LDV', 'eDeliver 3', 'BEV (all variants)', 'EV', 2021, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)'),
  ('BMW_I3_EV_13_NOW', 'BMW', 'i3', 'BEV (all variants)', 'EV', 2013, NULL, 'HKM_EV_BEV', 'bev', 'suv', 'fwd', 'Added 090: BEV service basics (brake fluid, cabin filter, tyres, coolant)')
ON CONFLICT (vehicle_id) DO NOTHING;

-- registry spellings (NZTA model strings) for the new vehicles
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT x.vid, x.mk, x.alias, x.sub, x.yf, x.yt, 'name_alias_090' FROM (VALUES
  ('MERC_CCLASS_W202_93_00', 'Mercedes-Benz', 'C', 'C180-C240 petrol (W202)', 1993, 2000),
  ('MERC_CCLASS_W202_93_00', 'Mercedes-Benz', 'C-CLASS', 'C180-C240 petrol (W202)', 1993, 2000),
  ('MERC_CCLASS_W202_93_00', 'Mercedes-Benz', 'C180', 'C180-C240 petrol (W202)', 1993, 2000),
  ('MERC_CCLASS_W202_93_00', 'Mercedes-Benz', 'C200', 'C180-C240 petrol (W202)', 1993, 2000),
  ('MERC_CCLASS_W202_93_00', 'Mercedes-Benz', 'C220', 'C180-C240 petrol (W202)', 1993, 2000),
  ('MERC_CCLASS_W202_93_00', 'Mercedes-Benz', 'C230', 'C180-C240 petrol (W202)', 1993, 2000),
  ('MERC_CCLASS_W202_93_00', 'Mercedes-Benz', 'C240', 'C180-C240 petrol (W202)', 1993, 2000),
  ('MERC_CCLASS_W202_93_00', 'Mercedes-Benz', 'C280', 'C180-C240 petrol (W202)', 1993, 2000),
  ('MERC_CCLASS_W203_00_07', 'Mercedes-Benz', 'C', 'C180/C200 Kompressor (W203)', 2000, 2007),
  ('MERC_CCLASS_W203_00_07', 'Mercedes-Benz', 'C-CLASS', 'C180/C200 Kompressor (W203)', 2000, 2007),
  ('MERC_CCLASS_W203_00_07', 'Mercedes-Benz', 'C180', 'C180/C200 Kompressor (W203)', 2000, 2007),
  ('MERC_CCLASS_W203_00_07', 'Mercedes-Benz', 'C200', 'C180/C200 Kompressor (W203)', 2000, 2007),
  ('MERC_CCLASS_W203_00_07', 'Mercedes-Benz', 'C230', 'C180/C200 Kompressor (W203)', 2000, 2007),
  ('MERC_CCLASS_W203_00_07', 'Mercedes-Benz', 'C200 KOMPRESSOR', 'C180/C200 Kompressor (W203)', 2000, 2007),
  ('MERC_CCLASS_W203V6_00_07', 'Mercedes-Benz', 'C', 'C240/C320 V6 (W203)', 2000, 2007),
  ('MERC_CCLASS_W203V6_00_07', 'Mercedes-Benz', 'C-CLASS', 'C240/C320 V6 (W203)', 2000, 2007),
  ('MERC_CCLASS_W203V6_00_07', 'Mercedes-Benz', 'C240', 'C240/C320 V6 (W203)', 2000, 2007),
  ('MERC_CCLASS_W203V6_00_07', 'Mercedes-Benz', 'C320', 'C240/C320 V6 (W203)', 2000, 2007),
  ('MERC_CCLASS_W203V6_00_07', 'Mercedes-Benz', 'C350', 'C240/C320 V6 (W203)', 2000, 2007),
  ('MERC_CCLASS_W203D_00_07', 'Mercedes-Benz', 'C', 'C200/C220 CDI (W203)', 2000, 2007),
  ('MERC_CCLASS_W203D_00_07', 'Mercedes-Benz', 'C-CLASS', 'C200/C220 CDI (W203)', 2000, 2007),
  ('MERC_CCLASS_W203D_00_07', 'Mercedes-Benz', 'C200', 'C200/C220 CDI (W203)', 2000, 2007),
  ('MERC_CCLASS_W203D_00_07', 'Mercedes-Benz', 'C220', 'C200/C220 CDI (W203)', 2000, 2007),
  ('MERC_CCLASS_W204_07_14', 'Mercedes-Benz', 'C', 'C180/C200/C250 petrol (W204)', 2007, 2014),
  ('MERC_CCLASS_W204_07_14', 'Mercedes-Benz', 'C-CLASS', 'C180/C200/C250 petrol (W204)', 2007, 2014),
  ('MERC_CCLASS_W204_07_14', 'Mercedes-Benz', 'C180', 'C180/C200/C250 petrol (W204)', 2007, 2014),
  ('MERC_CCLASS_W204_07_14', 'Mercedes-Benz', 'C200', 'C180/C200/C250 petrol (W204)', 2007, 2014),
  ('MERC_CCLASS_W204_07_14', 'Mercedes-Benz', 'C250', 'C180/C200/C250 petrol (W204)', 2007, 2014),
  ('MERC_CCLASS_W204_07_14', 'Mercedes-Benz', 'C180 KOMPRESSOR', 'C180/C200/C250 petrol (W204)', 2007, 2014),
  ('MERC_CCLASS_W204V6_07_14', 'Mercedes-Benz', 'C', 'C350 V6 (W204)', 2007, 2014),
  ('MERC_CCLASS_W204V6_07_14', 'Mercedes-Benz', 'C-CLASS', 'C350 V6 (W204)', 2007, 2014),
  ('MERC_CCLASS_W204V6_07_14', 'Mercedes-Benz', 'C350', 'C350 V6 (W204)', 2007, 2014),
  ('MERC_CCLASS_W204V6_07_14', 'Mercedes-Benz', 'C300', 'C350 V6 (W204)', 2007, 2014),
  ('MERC_CCLASS_W205_14_21', 'Mercedes-Benz', 'C', 'C180/C200 1.6T (W205)', 2014, 2021),
  ('MERC_CCLASS_W205_14_21', 'Mercedes-Benz', 'C-CLASS', 'C180/C200 1.6T (W205)', 2014, 2021),
  ('MERC_CCLASS_W205_14_21', 'Mercedes-Benz', 'C180', 'C180/C200 1.6T (W205)', 2014, 2021),
  ('MERC_CCLASS_W205_14_21', 'Mercedes-Benz', 'C200', 'C180/C200 1.6T (W205)', 2014, 2021),
  ('MERC_CCLASS_W205_14_21', 'Mercedes-Benz', 'C250', 'C180/C200 1.6T (W205)', 2014, 2021),
  ('MERC_CCLASS_W206_21_NOW', 'Mercedes-Benz', 'C', 'C200 1.5T MHEV (W206)', 2021, NULL),
  ('MERC_CCLASS_W206_21_NOW', 'Mercedes-Benz', 'C-CLASS', 'C200 1.5T MHEV (W206)', 2021, NULL),
  ('MERC_CCLASS_W206_21_NOW', 'Mercedes-Benz', 'C200', 'C200 1.5T MHEV (W206)', 2021, NULL),
  ('MERC_CCLASS_W206_21_NOW', 'Mercedes-Benz', 'C300', 'C200 1.5T MHEV (W206)', 2021, NULL),
  ('MERC_ACLASS_W168_98_04', 'Mercedes-Benz', 'A', 'A140-A200 (W168)', 1998, 2004),
  ('MERC_ACLASS_W168_98_04', 'Mercedes-Benz', 'A-CLASS', 'A140-A200 (W168)', 1998, 2004),
  ('MERC_ACLASS_W168_98_04', 'Mercedes-Benz', 'A140', 'A140-A200 (W168)', 1998, 2004),
  ('MERC_ACLASS_W168_98_04', 'Mercedes-Benz', 'A160', 'A140-A200 (W168)', 1998, 2004),
  ('MERC_ACLASS_W168_98_04', 'Mercedes-Benz', 'A190', 'A140-A200 (W168)', 1998, 2004),
  ('MERC_ACLASS_W168_98_04', 'Mercedes-Benz', 'A200', 'A140-A200 (W168)', 1998, 2004),
  ('MERC_ACLASS_W169_04_12', 'Mercedes-Benz', 'A', 'A150-A200 (W169)', 2004, 2012),
  ('MERC_ACLASS_W169_04_12', 'Mercedes-Benz', 'A-CLASS', 'A150-A200 (W169)', 2004, 2012),
  ('MERC_ACLASS_W169_04_12', 'Mercedes-Benz', 'A150', 'A150-A200 (W169)', 2004, 2012),
  ('MERC_ACLASS_W169_04_12', 'Mercedes-Benz', 'A170', 'A150-A200 (W169)', 2004, 2012),
  ('MERC_ACLASS_W169_04_12', 'Mercedes-Benz', 'A180', 'A150-A200 (W169)', 2004, 2012),
  ('MERC_ACLASS_W169_04_12', 'Mercedes-Benz', 'A200', 'A150-A200 (W169)', 2004, 2012),
  ('MERC_ACLASS_W176_12_18', 'Mercedes-Benz', 'A', 'A180/A200/A250 1.6-2.0T (W176)', 2012, 2018),
  ('MERC_ACLASS_W176_12_18', 'Mercedes-Benz', 'A-CLASS', 'A180/A200/A250 1.6-2.0T (W176)', 2012, 2018),
  ('MERC_ACLASS_W176_12_18', 'Mercedes-Benz', 'A180', 'A180/A200/A250 1.6-2.0T (W176)', 2012, 2018),
  ('MERC_ACLASS_W176_12_18', 'Mercedes-Benz', 'A200', 'A180/A200/A250 1.6-2.0T (W176)', 2012, 2018),
  ('MERC_ACLASS_W176_12_18', 'Mercedes-Benz', 'A250', 'A180/A200/A250 1.6-2.0T (W176)', 2012, 2018),
  ('MERC_ACLASS_W176_12_18', 'Mercedes-Benz', 'A45 AMG', 'A180/A200/A250 1.6-2.0T (W176)', 2012, 2018),
  ('MERC_ACLASS_W177_18_NOW', 'Mercedes-Benz', 'A', 'A180/A200/A250 1.3-2.0T (W177)', 2018, NULL),
  ('MERC_ACLASS_W177_18_NOW', 'Mercedes-Benz', 'A-CLASS', 'A180/A200/A250 1.3-2.0T (W177)', 2018, NULL),
  ('MERC_ACLASS_W177_18_NOW', 'Mercedes-Benz', 'A180', 'A180/A200/A250 1.3-2.0T (W177)', 2018, NULL),
  ('MERC_ACLASS_W177_18_NOW', 'Mercedes-Benz', 'A200', 'A180/A200/A250 1.3-2.0T (W177)', 2018, NULL),
  ('MERC_ACLASS_W177_18_NOW', 'Mercedes-Benz', 'A250', 'A180/A200/A250 1.3-2.0T (W177)', 2018, NULL),
  ('MERC_ACLASS_W177_18_NOW', 'Mercedes-Benz', 'A35 AMG', 'A180/A200/A250 1.3-2.0T (W177)', 2018, NULL),
  ('MERC_ACLASS_W176D_12_NOW', 'Mercedes-Benz', 'A', 'A180d/A200d diesel', 2012, NULL),
  ('MERC_ACLASS_W176D_12_NOW', 'Mercedes-Benz', 'A-CLASS', 'A180d/A200d diesel', 2012, NULL),
  ('MERC_ACLASS_W176D_12_NOW', 'Mercedes-Benz', 'A180', 'A180d/A200d diesel', 2012, NULL),
  ('MERC_ACLASS_W176D_12_NOW', 'Mercedes-Benz', 'A200', 'A180d/A200d diesel', 2012, NULL),
  ('MERC_ACLASS_W176D_12_NOW', 'Mercedes-Benz', 'A220', 'A180d/A200d diesel', 2012, NULL),
  ('MERC_BCLASS_W245_05_11', 'Mercedes-Benz', 'B', 'B170-B200 (W245)', 2005, 2011),
  ('MERC_BCLASS_W245_05_11', 'Mercedes-Benz', 'B-CLASS', 'B170-B200 (W245)', 2005, 2011),
  ('MERC_BCLASS_W245_05_11', 'Mercedes-Benz', 'B170', 'B170-B200 (W245)', 2005, 2011),
  ('MERC_BCLASS_W245_05_11', 'Mercedes-Benz', 'B180', 'B170-B200 (W245)', 2005, 2011),
  ('MERC_BCLASS_W245_05_11', 'Mercedes-Benz', 'B200', 'B170-B200 (W245)', 2005, 2011),
  ('MERC_BCLASS_W246_11_18', 'Mercedes-Benz', 'B', 'B180/B200 1.6T (W246)', 2011, 2018),
  ('MERC_BCLASS_W246_11_18', 'Mercedes-Benz', 'B-CLASS', 'B180/B200 1.6T (W246)', 2011, 2018),
  ('MERC_BCLASS_W246_11_18', 'Mercedes-Benz', 'B180', 'B180/B200 1.6T (W246)', 2011, 2018),
  ('MERC_BCLASS_W246_11_18', 'Mercedes-Benz', 'B200', 'B180/B200 1.6T (W246)', 2011, 2018),
  ('MERC_BCLASS_W246_11_18', 'Mercedes-Benz', 'B250', 'B180/B200 1.6T (W246)', 2011, 2018),
  ('MERC_BCLASS_W246D_11_18', 'Mercedes-Benz', 'B', 'B180d/B200d diesel', 2011, 2018),
  ('MERC_BCLASS_W246D_11_18', 'Mercedes-Benz', 'B-CLASS', 'B180d/B200d diesel', 2011, 2018),
  ('MERC_BCLASS_W246D_11_18', 'Mercedes-Benz', 'B180', 'B180d/B200d diesel', 2011, 2018),
  ('MERC_BCLASS_W246D_11_18', 'Mercedes-Benz', 'B200', 'B180d/B200d diesel', 2011, 2018),
  ('MERC_CLA_C117_13_19', 'Mercedes-Benz', 'CLA-CLASS', 'CLA180-CLA250 (C117)', 2013, 2019),
  ('MERC_CLA_C117_13_19', 'Mercedes-Benz', 'CLA180', 'CLA180-CLA250 (C117)', 2013, 2019),
  ('MERC_CLA_C117_13_19', 'Mercedes-Benz', 'CLA200', 'CLA180-CLA250 (C117)', 2013, 2019),
  ('MERC_CLA_C117_13_19', 'Mercedes-Benz', 'CLA250', 'CLA180-CLA250 (C117)', 2013, 2019),
  ('MERC_CLA_C117_13_19', 'Mercedes-Benz', 'CLA45 AMG', 'CLA180-CLA250 (C117)', 2013, 2019),
  ('MERC_CLA_C118_19_NOW', 'Mercedes-Benz', 'CLA-CLASS', 'CLA180-CLA250 (C118)', 2019, NULL),
  ('MERC_CLA_C118_19_NOW', 'Mercedes-Benz', 'CLA180', 'CLA180-CLA250 (C118)', 2019, NULL),
  ('MERC_CLA_C118_19_NOW', 'Mercedes-Benz', 'CLA200', 'CLA180-CLA250 (C118)', 2019, NULL),
  ('MERC_CLA_C118_19_NOW', 'Mercedes-Benz', 'CLA250', 'CLA180-CLA250 (C118)', 2019, NULL),
  ('MERC_GLA_X156_14_20', 'Mercedes-Benz', 'GLA-CLASS', 'GLA180-GLA250 (X156)', 2014, 2020),
  ('MERC_GLA_X156_14_20', 'Mercedes-Benz', 'GLA180', 'GLA180-GLA250 (X156)', 2014, 2020),
  ('MERC_GLA_X156_14_20', 'Mercedes-Benz', 'GLA200', 'GLA180-GLA250 (X156)', 2014, 2020),
  ('MERC_GLA_X156_14_20', 'Mercedes-Benz', 'GLA250', 'GLA180-GLA250 (X156)', 2014, 2020),
  ('MERC_GLA_X156_14_20', 'Mercedes-Benz', 'GLA45 AMG', 'GLA180-GLA250 (X156)', 2014, 2020),
  ('MERC_GLA_H247_20_NOW', 'Mercedes-Benz', 'GLA-CLASS', 'GLA180-GLA250 (H247)', 2020, NULL),
  ('MERC_GLA_H247_20_NOW', 'Mercedes-Benz', 'GLA180', 'GLA180-GLA250 (H247)', 2020, NULL),
  ('MERC_GLA_H247_20_NOW', 'Mercedes-Benz', 'GLA200', 'GLA180-GLA250 (H247)', 2020, NULL),
  ('MERC_GLA_H247_20_NOW', 'Mercedes-Benz', 'GLA250', 'GLA180-GLA250 (H247)', 2020, NULL),
  ('MERC_GLA_X156D_14_NOW', 'Mercedes-Benz', 'GLA-CLASS', 'GLA200d/GLA220d diesel', 2014, NULL),
  ('MERC_GLA_X156D_14_NOW', 'Mercedes-Benz', 'GLA200', 'GLA200d/GLA220d diesel', 2014, NULL),
  ('MERC_GLA_X156D_14_NOW', 'Mercedes-Benz', 'GLA220', 'GLA200d/GLA220d diesel', 2014, NULL),
  ('MERC_ECLASS_W210_95_02', 'Mercedes-Benz', 'E', 'E200-E280 (W210)', 1995, 2002),
  ('MERC_ECLASS_W210_95_02', 'Mercedes-Benz', 'E-CLASS', 'E200-E280 (W210)', 1995, 2002),
  ('MERC_ECLASS_W210_95_02', 'Mercedes-Benz', 'E200', 'E200-E280 (W210)', 1995, 2002),
  ('MERC_ECLASS_W210_95_02', 'Mercedes-Benz', 'E240', 'E200-E280 (W210)', 1995, 2002),
  ('MERC_ECLASS_W210_95_02', 'Mercedes-Benz', 'E280', 'E200-E280 (W210)', 1995, 2002),
  ('MERC_ECLASS_W210_95_02', 'Mercedes-Benz', 'E320', 'E200-E280 (W210)', 1995, 2002),
  ('MERC_ECLASS_W211_02_09', 'Mercedes-Benz', 'E', 'E200K/E240/E350 (W211)', 2002, 2009),
  ('MERC_ECLASS_W211_02_09', 'Mercedes-Benz', 'E-CLASS', 'E200K/E240/E350 (W211)', 2002, 2009),
  ('MERC_ECLASS_W211_02_09', 'Mercedes-Benz', 'E240', 'E200K/E240/E350 (W211)', 2002, 2009),
  ('MERC_ECLASS_W211_02_09', 'Mercedes-Benz', 'E280', 'E200K/E240/E350 (W211)', 2002, 2009),
  ('MERC_ECLASS_W211_02_09', 'Mercedes-Benz', 'E320', 'E200K/E240/E350 (W211)', 2002, 2009),
  ('MERC_ECLASS_W211_02_09', 'Mercedes-Benz', 'E350', 'E200K/E240/E350 (W211)', 2002, 2009),
  ('MERC_ECLASS_W211K_02_09', 'Mercedes-Benz', 'E', 'E200K/E250 CGI (W211/W212)', 2002, 2009),
  ('MERC_ECLASS_W211K_02_09', 'Mercedes-Benz', 'E-CLASS', 'E200K/E250 CGI (W211/W212)', 2002, 2009),
  ('MERC_ECLASS_W211K_02_09', 'Mercedes-Benz', 'E200', 'E200K/E250 CGI (W211/W212)', 2002, 2009),
  ('MERC_ECLASS_W211K_02_09', 'Mercedes-Benz', 'E180', 'E200K/E250 CGI (W211/W212)', 2002, 2009),
  ('MERC_ECLASS_W212_09_16', 'Mercedes-Benz', 'E', 'E350 V6 (W212)', 2009, 2016),
  ('MERC_ECLASS_W212_09_16', 'Mercedes-Benz', 'E-CLASS', 'E350 V6 (W212)', 2009, 2016),
  ('MERC_ECLASS_W212_09_16', 'Mercedes-Benz', 'E350', 'E350 V6 (W212)', 2009, 2016),
  ('MERC_ECLASS_W212_09_16', 'Mercedes-Benz', 'E300', 'E350 V6 (W212)', 2009, 2016),
  ('MERC_ECLASS_W212D_09_16', 'Mercedes-Benz', 'E', 'E350 BlueTEC/CDI V6 (W212)', 2009, 2016),
  ('MERC_ECLASS_W212D_09_16', 'Mercedes-Benz', 'E-CLASS', 'E350 BlueTEC/CDI V6 (W212)', 2009, 2016),
  ('MERC_ECLASS_W212D_09_16', 'Mercedes-Benz', 'E350', 'E350 BlueTEC/CDI V6 (W212)', 2009, 2016),
  ('MERC_ECLASS_W212D_09_16', 'Mercedes-Benz', 'E300', 'E350 BlueTEC/CDI V6 (W212)', 2009, 2016),
  ('MERC_ECLASS_W213_16_NOW', 'Mercedes-Benz', 'E', 'E200/E300 2.0T (W213)', 2016, NULL),
  ('MERC_ECLASS_W213_16_NOW', 'Mercedes-Benz', 'E-CLASS', 'E200/E300 2.0T (W213)', 2016, NULL),
  ('MERC_ECLASS_W213_16_NOW', 'Mercedes-Benz', 'E200', 'E200/E300 2.0T (W213)', 2016, NULL),
  ('MERC_ECLASS_W213_16_NOW', 'Mercedes-Benz', 'E300', 'E200/E300 2.0T (W213)', 2016, NULL),
  ('MERC_ECLASS_W213_16_NOW', 'Mercedes-Benz', 'E250', 'E200/E300 2.0T (W213)', 2016, NULL),
  ('MERC_ML_W164_99_11', 'Mercedes-Benz', 'ML-CLASS', 'ML320/ML350 V6 (W163/W164)', 1999, 2011),
  ('MERC_ML_W164_99_11', 'Mercedes-Benz', 'ML320', 'ML320/ML350 V6 (W163/W164)', 1999, 2011),
  ('MERC_ML_W164_99_11', 'Mercedes-Benz', 'ML350', 'ML320/ML350 V6 (W163/W164)', 1999, 2011),
  ('MERC_ML_W164_99_11', 'Mercedes-Benz', 'ML500', 'ML320/ML350 V6 (W163/W164)', 1999, 2011),
  ('MERC_ML_W166D_05_15', 'Mercedes-Benz', 'ML-CLASS', 'ML250/ML320/ML350 CDI-BlueTEC', 2005, 2015),
  ('MERC_ML_W166D_05_15', 'Mercedes-Benz', 'ML250', 'ML250/ML320/ML350 CDI-BlueTEC', 2005, 2015),
  ('MERC_ML_W166D_05_15', 'Mercedes-Benz', 'ML300', 'ML250/ML320/ML350 CDI-BlueTEC', 2005, 2015),
  ('MERC_ML_W166D_05_15', 'Mercedes-Benz', 'ML320', 'ML250/ML320/ML350 CDI-BlueTEC', 2005, 2015),
  ('MERC_ML_W166D_05_15', 'Mercedes-Benz', 'ML350', 'ML250/ML320/ML350 CDI-BlueTEC', 2005, 2015),
  ('MERC_GLE_W166_15_19', 'Mercedes-Benz', 'GLE-CLASS', 'GLE250d/GLE350d (W166)', 2015, 2019),
  ('MERC_GLE_W166_15_19', 'Mercedes-Benz', 'GLE250', 'GLE250d/GLE350d (W166)', 2015, 2019),
  ('MERC_GLE_W166_15_19', 'Mercedes-Benz', 'GLE350', 'GLE250d/GLE350d (W166)', 2015, 2019),
  ('MERC_GLE_W166_15_19', 'Mercedes-Benz', 'GLE63', 'GLE250d/GLE350d (W166)', 2015, 2019),
  ('MERC_GLE_V167_19_NOW', 'Mercedes-Benz', 'GLE-CLASS', 'GLE300d/GLE400d (V167)', 2019, NULL),
  ('MERC_GLE_V167_19_NOW', 'Mercedes-Benz', 'GLE300', 'GLE300d/GLE400d (V167)', 2019, NULL),
  ('MERC_GLE_V167_19_NOW', 'Mercedes-Benz', 'GLE350', 'GLE300d/GLE400d (V167)', 2019, NULL),
  ('MERC_GLE_V167_19_NOW', 'Mercedes-Benz', 'GLE400', 'GLE300d/GLE400d (V167)', 2019, NULL),
  ('MERC_GLS_X166_16_NOW', 'Mercedes-Benz', 'GLS-CLASS', 'GLS350d/GLS400d (X166/X167)', 2016, NULL),
  ('MERC_GLS_X166_16_NOW', 'Mercedes-Benz', 'GLS350', 'GLS350d/GLS400d (X166/X167)', 2016, NULL),
  ('MERC_GLS_X166_16_NOW', 'Mercedes-Benz', 'GLS400', 'GLS350d/GLS400d (X166/X167)', 2016, NULL),
  ('MERC_GLS_X167P_16_NOW', 'Mercedes-Benz', 'GLS-CLASS', 'GLS450/GLS580 petrol', 2016, NULL),
  ('MERC_GLS_X167P_16_NOW', 'Mercedes-Benz', 'GLS450', 'GLS450/GLS580 petrol', 2016, NULL),
  ('MERC_GLS_X167P_16_NOW', 'Mercedes-Benz', 'GLS500', 'GLS450/GLS580 petrol', 2016, NULL),
  ('MERC_SPRINTER_T1N_96_06', 'Mercedes-Benz', 'SPRINTER', '2.1-2.7 CDI (T1N)', 1996, 2006),
  ('MERC_SPRINTER_T1N_96_06', 'Mercedes-Benz', '311', '2.1-2.7 CDI (T1N)', 1996, 2006),
  ('MERC_SPRINTER_T1N_96_06', 'Mercedes-Benz', '313', '2.1-2.7 CDI (T1N)', 1996, 2006),
  ('MERC_SPRINTER_T1N_96_06', 'Mercedes-Benz', '316', '2.1-2.7 CDI (T1N)', 1996, 2006),
  ('MERC_SPRINTER_NCV3_06_NOW', 'Mercedes-Benz', 'SPRINTER', '311-319 CDI 4cyl (NCV3)', 2006, NULL),
  ('MERC_SPRINTER_NCV3_06_NOW', 'Mercedes-Benz', '313', '311-319 CDI 4cyl (NCV3)', 2006, NULL),
  ('MERC_SPRINTER_NCV3_06_NOW', 'Mercedes-Benz', '316', '311-319 CDI 4cyl (NCV3)', 2006, NULL),
  ('MERC_SPRINTER_NCV3_06_NOW', 'Mercedes-Benz', '319', '311-319 CDI 4cyl (NCV3)', 2006, NULL),
  ('MERC_SPRINTER_NCV3V6_06_18', 'Mercedes-Benz', 'SPRINTER', '316-324 CDI V6', 2006, 2018),
  ('MERC_SPRINTER_NCV3V6_06_18', 'Mercedes-Benz', '319', '316-324 CDI V6', 2006, 2018),
  ('MERC_SPRINTER_NCV3V6_06_18', 'Mercedes-Benz', '324', '316-324 CDI V6', 2006, 2018),
  ('MERC_VITO_W638_97_14', 'Mercedes-Benz', 'VITO', '108-115 CDI (W638)', 1997, 2014),
  ('MERC_VITO_W638_97_14', 'Mercedes-Benz', '110', '108-115 CDI (W638)', 1997, 2014),
  ('MERC_VITO_W638_97_14', 'Mercedes-Benz', '111', '108-115 CDI (W638)', 1997, 2014),
  ('MERC_VITO_W638_97_14', 'Mercedes-Benz', '115', '108-115 CDI (W638)', 1997, 2014),
  ('MERC_VITO_W447_14_NOW', 'Mercedes-Benz', 'VITO', '111-119 CDI (W447)', 2014, NULL),
  ('MERC_VITO_W447_14_NOW', 'Mercedes-Benz', '111', '111-119 CDI (W447)', 2014, NULL),
  ('MERC_VITO_W447_14_NOW', 'Mercedes-Benz', '114', '111-119 CDI (W447)', 2014, NULL),
  ('MERC_VITO_W447_14_NOW', 'Mercedes-Benz', '116', '111-119 CDI (W447)', 2014, NULL),
  ('MERC_VITO_W447_14_NOW', 'Mercedes-Benz', '119', '111-119 CDI (W447)', 2014, NULL),
  ('MERC_XCLASS_X470_18_20', 'Mercedes-Benz', 'X-CLASS', 'X220d/X250d/X350d', 2018, 2020),
  ('MERC_XCLASS_X470_18_20', 'Mercedes-Benz', 'X220', 'X220d/X250d/X350d', 2018, 2020),
  ('MERC_XCLASS_X470_18_20', 'Mercedes-Benz', 'X250', 'X220d/X250d/X350d', 2018, 2020),
  ('MERC_XCLASS_X470_18_20', 'Mercedes-Benz', 'X350', 'X220d/X250d/X350d', 2018, 2020),
  ('MERC_SLK_R170_97_11', 'Mercedes-Benz', 'SLK-CLASS', 'SLK230K/SLK200K (R170/R171)', 1997, 2011),
  ('MERC_SLK_R170_97_11', 'Mercedes-Benz', 'SLK200', 'SLK230K/SLK200K (R170/R171)', 1997, 2011),
  ('MERC_SLK_R170_97_11', 'Mercedes-Benz', 'SLK230', 'SLK230K/SLK200K (R170/R171)', 1997, 2011),
  ('MERC_SLK_R170_97_11', 'Mercedes-Benz', 'SLK280', 'SLK230K/SLK200K (R170/R171)', 1997, 2011),
  ('MERC_SLK_R171V6_04_16', 'Mercedes-Benz', 'SLK-CLASS', 'SLK350 V6 (R171/R172)', 2004, 2016),
  ('MERC_SLK_R171V6_04_16', 'Mercedes-Benz', 'SLK300', 'SLK350 V6 (R171/R172)', 2004, 2016),
  ('MERC_SLK_R171V6_04_16', 'Mercedes-Benz', 'SLK350', 'SLK350 V6 (R171/R172)', 2004, 2016),
  ('MERC_SLK_R172_11_16', 'Mercedes-Benz', 'SLK-CLASS', 'SLK200/250 (R172)', 2011, 2016),
  ('MERC_SLK_R172_11_16', 'Mercedes-Benz', 'SLK200', 'SLK200/250 (R172)', 2011, 2016),
  ('MERC_SLK_R172_11_16', 'Mercedes-Benz', 'SLK250', 'SLK200/250 (R172)', 2011, 2016),
  ('MERC_CLK_C209_97_09', 'Mercedes-Benz', 'CLK-CLASS', 'CLK200K-CLK320', 1997, 2009),
  ('MERC_CLK_C209_97_09', 'Mercedes-Benz', 'CLK200', 'CLK200K-CLK320', 1997, 2009),
  ('MERC_CLK_C209_97_09', 'Mercedes-Benz', 'CLK240', 'CLK200K-CLK320', 1997, 2009),
  ('MERC_CLK_C209_97_09', 'Mercedes-Benz', 'CLK320', 'CLK200K-CLK320', 1997, 2009),
  ('SUBA_IMPREZA_GC_92_00', 'Subaru', 'IMPREZA', '1.6/1.8/2.0 (GC/GF)', 1992, 2000),
  ('SUBA_IMPREZA_GC_92_00', 'Subaru', 'IMPREZA SPORT', '1.6/1.8/2.0 (GC/GF)', 1992, 2000),
  ('SUBA_IMPREZA_GD_00_07', 'Subaru', 'IMPREZA', '1.5/2.0 (GD/GG)', 2000, 2007),
  ('SUBA_IMPREZA_GD_00_07', 'Subaru', 'IMPREZA SPORT', '1.5/2.0 (GD/GG)', 2000, 2007),
  ('SUBA_IMPREZA_GJ_11_16', 'Subaru', 'IMPREZA', '1.6/2.0 (GP/GJ)', 2011, 2016),
  ('SUBA_IMPREZA_GJ_11_16', 'Subaru', 'IMPREZA SPORT', '1.6/2.0 (GP/GJ)', 2011, 2016),
  ('SUBA_IMPREZA_GT_16_NOW', 'Subaru', 'IMPREZA', '1.6/2.0 (GK/GT)', 2016, NULL),
  ('SUBA_IMPREZA_GT_16_NOW', 'Subaru', 'IMPREZA SPORT', '1.6/2.0 (GK/GT)', 2016, NULL),
  ('SUBA_LEGACY_BG_89_03', 'Subaru', 'LEGACY', '2.0/2.5 (BC/BG/BD/BH)', 1989, 2003),
  ('SUBA_LEGACY_BG_89_03', 'Subaru', 'LEGACY B4', '2.0/2.5 (BC/BG/BD/BH)', 1989, 2003),
  ('SUBA_LEGACY_BG_89_03', 'Subaru', 'LEGACY TOURING WAGON', '2.0/2.5 (BC/BG/BD/BH)', 1989, 2003),
  ('SUBA_LEGACY_BG_89_03', 'Subaru', 'LIBERTY', '2.0/2.5 (BC/BG/BD/BH)', 1989, 2003),
  ('SUBA_LEGACY_BP_03_09', 'Subaru', 'LEGACY', '2.0/2.5 (BL/BP)', 2003, 2009),
  ('SUBA_LEGACY_BP_03_09', 'Subaru', 'LEGACY B4', '2.0/2.5 (BL/BP)', 2003, 2009),
  ('SUBA_LEGACY_BP_03_09', 'Subaru', 'LEGACY TOURING WAGON', '2.0/2.5 (BL/BP)', 2003, 2009),
  ('SUBA_LEGACY_BP_03_09', 'Subaru', 'LIBERTY', '2.0/2.5 (BL/BP)', 2003, 2009),
  ('SUBA_LEGACY_BRD_09_14', 'Subaru', 'LEGACY', '2.0 Diesel (BR)', 2009, 2014),
  ('SUBA_LEGACY_BRD_09_14', 'Subaru', 'LEGACY B4', '2.0 Diesel (BR)', 2009, 2014),
  ('SUBA_LEGACY_BN_14_21', 'Subaru', 'LEGACY', '2.0/2.5i (BN/BS)', 2014, 2021),
  ('SUBA_LEGACY_BN_14_21', 'Subaru', 'LEGACY B4', '2.0/2.5i (BN/BS)', 2014, 2021),
  ('SUBA_OUTBACK_BH_96_03', 'Subaru', 'OUTBACK', '2.5 (BG/BH)', 1996, 2003),
  ('SUBA_OUTBACK_BH_96_03', 'Subaru', 'LEGACY OUTBACK', '2.5 (BG/BH)', 1996, 2003),
  ('SUBA_OUTBACK_BPH6_03_14', 'Subaru', 'OUTBACK', '3.0/3.6 H6 (BP/BR)', 2003, 2014),
  ('SUBA_FORESTER_SF_97_02', 'Subaru', 'FORESTER', '2.0 (SF)', 1997, 2002),
  ('SUBA_FORESTER_SG_02_08', 'Subaru', 'FORESTER', '2.0/2.5 NA (SG)', 2002, 2008),
  ('SUBA_FORESTER_SHD_08_18', 'Subaru', 'FORESTER', '2.0D diesel (SH)', 2008, 2018),
  ('SUBA_FORESTER_SJ20_12_NOW', 'Subaru', 'FORESTER', '2.0i (SJ) / 2.0 e-Boxer', 2012, NULL),
  ('SUBA_XV_GTH_17_NOW', 'Subaru', 'XV', '2.0i Hybrid / Crosstrek', 2017, NULL),
  ('SUBA_XV_GTH_17_NOW', 'Subaru', 'CROSSTREK', '2.0i Hybrid / Crosstrek', 2017, NULL),
  ('SUBA_CROSSTREK_GU_23_NOW', 'Subaru', 'CROSSTREK', '2.0 (GU)', 2023, NULL),
  ('SUBA_EXIGA_YA_08_12', 'Subaru', 'EXIGA', '2.0 (YA4/YA5)', 2008, 2012),
  ('SUBA_EXIGA_YA9_12_18', 'Subaru', 'EXIGA', '2.0i (YA9)', 2012, 2018),
  ('SUBA_LEVORG_VM4_14_20', 'Subaru', 'LEVORG', '1.6GT (VM4)', 2014, 2020),
  ('SUBA_LEVORG_VM4B_14_20', 'Subaru', 'LEVORG', '2.0GT-S (VM4)', 2014, 2020),
  ('SUBA_TRIBECA_B9_06_14', 'Subaru', 'TRIBECA', '3.0/3.6 H6', 2006, 2014),
  ('SUBA_TREZIA_NCP120_10_16', 'Subaru', 'TREZIA', '1.3/1.5', 2010, 2016),
  ('SUBA_WRX_VB_21_NOW', 'Subaru', 'WRX', '2.4T (VB)', 2021, NULL),
  ('SUBA_WRX_VB_21_NOW', 'Subaru', 'WRX STI', '2.4T (VB)', 2021, NULL),
  ('SUBA_WRX_GC8_93_07', 'Subaru', 'WRX', '2.0T (GC8/GDA)', 1993, 2007),
  ('SUBA_WRX_GC8_93_07', 'Subaru', 'IMPREZA WRX', '2.0T (GC8/GDA)', 1993, 2007),
  ('SUBA_WRX_GC8_93_07', 'Subaru', 'WRX STI', '2.0T (GC8/GDA)', 1993, 2007),
  ('SUBA_BRZ_ZD8_21_NOW', 'Subaru', 'BRZ', '2.4 (ZD8)', 2021, NULL),
  ('SUZU_SWIFT_SF413_85_04', 'Suzuki', 'SWIFT', '1.0/1.3 (SA310/SF413)', 1985, 2004),
  ('SUZU_SWIFT_SF413_85_04', 'Suzuki', 'SWIFT GTI', '1.0/1.3 (SA310/SF413)', 1985, 2004),
  ('SUZU_SWIFT_SF413_85_04', 'Suzuki', 'CULTUS', '1.0/1.3 (SA310/SF413)', 1985, 2004),
  ('SUZU_SWIFT_SF413_85_04', 'Suzuki', 'SWIFT SPORT', '1.0/1.3 (SA310/SF413)', 1985, 2004),
  ('SUZU_SWIFT_RS415_04_10', 'Suzuki', 'SWIFT', '1.3/1.5 (RS413/RS415)', 2004, 2010),
  ('SUZU_SWIFT_ZC83T_17_NOW', 'Suzuki', 'SWIFT', '1.0 BoosterJet RS (ZC83)', 2017, NULL),
  ('SUZU_SWIFT_ZD_24_NOW', 'Suzuki', 'SWIFT', '1.2 3cyl (ZD)', 2024, NULL),
  ('SUZU_VITARA_SE416_88_05', 'Suzuki', 'VITARA', '1.6/2.0 V6 (Sidekick)', 1988, 2005),
  ('SUZU_VITARA_SE416_88_05', 'Suzuki', 'ESCUDO', '1.6/2.0 V6 (Sidekick)', 1988, 2005),
  ('SUZU_VITARA_SE416_88_05', 'Suzuki', 'SIDEKICK', '1.6/2.0 V6 (Sidekick)', 1988, 2005),
  ('SUZU_VITARA_LYH_22_NOW', 'Suzuki', 'VITARA', '1.4T hybrid', 2022, NULL),
  ('SUZU_JIMNY_JA11_86_98', 'Suzuki', 'JIMNY', '0.66T/1.0/1.3 (SJ/JA)', 1986, 1998),
  ('SUZU_JIMNY_JA11_86_98', 'Suzuki', 'JIMNY SIERRA', '0.66T/1.0/1.3 (SJ/JA)', 1986, 1998),
  ('SUZU_GRANDVITAR_HT_98_05', 'Suzuki', 'GRAND VITARA', '2.0/2.5 V6 (FT/HT)', 1998, 2005),
  ('SUZU_GRANDVITAR_HT_98_05', 'Suzuki', 'ESCUDO', '2.0/2.5 V6 (FT/HT)', 1998, 2005),
  ('SUZU_GRANDVITAR_HT_98_05', 'Suzuki', 'GRAND ESCUDO', '2.0/2.5 V6 (FT/HT)', 1998, 2005),
  ('SUZU_GRANDVITAR_JT_05_17', 'Suzuki', 'GRAND VITARA', '1.6/2.0/2.4 (JT)', 2005, 2017),
  ('SUZU_GRANDVITAR_JT_05_17', 'Suzuki', 'ESCUDO', '1.6/2.0/2.4 (JT)', 2005, 2017),
  ('SUZU_GRANDVITAR_JT_05_17', 'Suzuki', 'GRAND ESCUDO', '1.6/2.0/2.4 (JT)', 2005, 2017),
  ('SUZU_ESCUDO_TD_90_22', 'Suzuki', 'ESCUDO', '1.6/2.0/2.4 (YE/TA/TD)', 1990, 2022),
  ('SUZU_SX4_RW_06_14', 'Suzuki', 'SX4', '2.0 (RW)', 2006, 2014),
  ('SUZU_SX4SCROSS_JY_13_22', 'Suzuki', 'SX4 S-CROSS', '1.6 (JY)', 2013, 2022),
  ('SUZU_SX4SCROSS_JY_13_22', 'Suzuki', 'S-CROSS', '1.6 (JY)', 2013, 2022),
  ('SUZU_SX4SCROSS_JY_13_22', 'Suzuki', 'SX4', '1.6 (JY)', 2013, 2022),
  ('SUZU_SX4SCROSS_JYT_13_22', 'Suzuki', 'SX4 S-CROSS', '1.4T (JY)', 2013, 2022),
  ('SUZU_SX4SCROSS_JYT_13_22', 'Suzuki', 'S-CROSS', '1.4T (JY)', 2013, 2022),
  ('SUZU_SCROSS_YB_22_NOW', 'Suzuki', 'S-CROSS', '1.4T / hybrid (YA/YB)', 2022, NULL),
  ('SUZU_IGNIS_HV_00_08', 'Suzuki', 'IGNIS', '1.3/1.5 (HV)', 2000, 2008),
  ('SUZU_BALENO_EG_95_02', 'Suzuki', 'BALENO', '1.3/1.6/1.8 (EG)', 1995, 2002),
  ('SUZU_BALENO_EW_16_23', 'Suzuki', 'BALENO', '1.0T/1.4 (EW)', 2016, 2023),
  ('SUZU_SPLASH_XB32S_08_15', 'Suzuki', 'SPLASH', '1.0/1.2', 2008, 2015),
  ('SUZU_AERIO_RB_01_09', 'Suzuki', 'AERIO', '1.5/1.8', 2001, 2009),
  ('SUZU_AERIO_RB_01_09', 'Suzuki', 'LIANA', '1.5/1.8', 2001, 2009),
  ('SUZU_KIZASHI_FR_10_16', 'Suzuki', 'KIZASHI', '2.4', 2010, 2016),
  ('SUZU_FRONX_FRO_25_NOW', 'Suzuki', 'FRONX', '1.5 MHEV', 2025, NULL),
  ('SUZU_CELERIO_LF_15_22', 'Suzuki', 'CELERIO', '1.0', 2015, 2022),
  ('SUZU_CELERIO_LF_15_22', 'Suzuki', 'ALTO', '1.0', 2015, 2022),
  ('SUZU_SOLIO_MA15_01_22', 'Suzuki', 'SOLIO', '1.2 / hybrid', 2001, 2022),
  ('SUZU_SOLIO_MA15_01_22', 'Suzuki', 'SOLIO BANDIT', '1.2 / hybrid', 2001, 2022),
  ('SUZU_ALTO_HA25_81_14', 'Suzuki', 'ALTO', '0.66/1.0 (HA/HC)', 1981, 2014),
  ('SUZU_ALTO_HA25_81_14', 'Suzuki', 'ALTO LAPIN', '0.66/1.0 (HA/HC)', 1981, 2014),
  ('SUZU_CARRY_DA_87_NOW', 'Suzuki', 'CARRY', '0.66 kei truck/van', 1987, NULL),
  ('SUZU_CARRY_DA_87_NOW', 'Suzuki', 'EVERY', '0.66 kei truck/van', 1987, NULL),
  ('SUZU_APV_GD_05_17', 'Suzuki', 'APV', '1.6 van', 2005, 2017),
  ('SUZU_WAGONR_MA_98_06', 'Suzuki', 'WAGON R+', '1.0/1.2', 1998, 2006),
  ('SUZU_WAGONR_MA_98_06', 'Suzuki', 'WAGON R', '1.0/1.2', 1998, 2006),
  ('SUZU_SAMURAI_SJ413_82_99', 'Suzuki', 'SAMURAI', '1.3', 1982, 1999),
  ('SUZU_SAMURAI_SJ413_82_99', 'Suzuki', 'JIMNY', '1.3', 1982, 1999),
  ('TOYO_LANDCRUISE_TRJ150_09_NOW', 'Toyota', 'LANDCRUISER', '2.7 petrol (TRJ120/150)', 2009, NULL),
  ('TOYO_LANDCRUISE_TRJ150_09_NOW', 'Toyota', 'PRADO', '2.7 petrol (TRJ120/150)', 2009, NULL),
  ('TOYO_LANDCRUISE_HDJ100_98_07', 'Toyota', 'LANDCRUISER', '4.2 TD (HDJ100) / 4.7 V8', 1998, 2007),
  ('TOYO_BLADE_AZE156_06_12', 'Toyota', 'BLADE', '2.4 (AZE156)', 2006, 2012),
  ('TOYO_BLADE_GRE156_06_12', 'Toyota', 'BLADE', 'Master 3.5 (GRE156)', 2006, 2012),
  ('TOYO_CALDINA_ST215_96_02', 'Toyota', 'CALDINA', '1.8/2.0 (ST210/ST215)', 1996, 2002),
  ('TOYO_CALDINA_ZZT241_02_07', 'Toyota', 'CALDINA', '1.8/2.0 (ZZT241/AZT241)', 2002, 2007),
  ('TOYO_IST_NCP60_02_07', 'Toyota', 'IST', '1.3 (NCP60)', 2002, 2007),
  ('TOYO_IST_NCP110_07_16', 'Toyota', 'IST', '1.5 (NCP110)', 2007, 2016),
  ('TOYO_VANGUARD_ACA33_07_13', 'Toyota', 'VANGUARD', '2.4/3.5 (ACA33/GSA33)', 2007, 2013),
  ('TOYO_RACTIS_NCP100_05_16', 'Toyota', 'RACTIS', '1.3/1.5 (NCP100)', 2005, 2016),
  ('TOYO_VELLFIRE_ANH20_08_15', 'Toyota', 'VELLFIRE', '2.4/3.5 (ANH20/GGH20)', 2008, 2015),
  ('TOYO_VELLFIRE_ANH20_08_15', 'Toyota', 'ALPHARD', '2.4/3.5 (ANH20/GGH20)', 2008, 2015),
  ('TOYO_VELLFIRE_AGH30_15_NOW', 'Toyota', 'VELLFIRE', '2.5 / 2.5 Hybrid (AGH30)', 2015, NULL),
  ('TOYO_VELLFIRE_AGH30_15_NOW', 'Toyota', 'ALPHARD', '2.5 / 2.5 Hybrid (AGH30)', 2015, NULL),
  ('TOYO_STARLET_EP91_89_99', 'Toyota', 'STARLET', '1.3 / 1.3T (EP82/EP91)', 1989, 1999),
  ('TOYO_ALTEZZA_SXE10_98_05', 'Toyota', 'ALTEZZA', '2.0 (SXE10)', 1998, 2005),
  ('TOYO_IPSUM_ACM21_96_09', 'Toyota', 'IPSUM', '2.0/2.4 (SXM10/ACM21)', 1996, 2009),
  ('TOYO_PREVIA_ACR50_90_19', 'Toyota', 'PREVIA', '2.4 (ACR30/50)', 1990, 2019),
  ('TOYO_PREVIA_ACR50_90_19', 'Toyota', 'ESTIMA', '2.4 (ACR30/50)', 1990, 2019),
  ('TOYO_PREVIA_ACR50_90_19', 'Toyota', 'TARAGO', '2.4 (ACR30/50)', 1990, 2019),
  ('TOYO_SAI_AZK10_09_17', 'Toyota', 'SAI', '2.4 Hybrid (AZK10)', 2009, 2017),
  ('TOYO_REGIUS_KZH_97_20', 'Toyota', 'REGIUS', '2.0/2.7 petrol, 3.0D', 1997, 2020),
  ('TOYO_REGIUS_KZH_97_20', 'Toyota', 'REGIUSACE', '2.0/2.7 petrol, 3.0D', 1997, 2020),
  ('TOYO_REGIUS_KZH_97_20', 'Toyota', 'HIACE', '2.0/2.7 petrol, 3.0D', 1997, 2020),
  ('TOYO_CROWN_GRS180_90_18', 'Toyota', 'CROWN', '2.5/3.0 (GRS180/GS)', 1990, 2018),
  ('TOYO_CROWN_GRS180_90_18', 'Toyota', 'MAJESTA', '2.5/3.0 (GRS180/GS)', 1990, 2018),
  ('TOYO_CROWN_GRS180_90_18', 'Toyota', 'CROWN ATHLETE', '2.5/3.0 (GRS180/GS)', 1990, 2018),
  ('TOYO_CORONA_ST191_83_01', 'Toyota', 'CORONA', '1.8/2.0 (ST190/ST210)', 1983, 2001),
  ('TOYO_CORONA_ST191_83_01', 'Toyota', 'CARINA', '1.8/2.0 (ST190/ST210)', 1983, 2001),
  ('TOYO_CORONA_ST191_83_01', 'Toyota', 'PREMIO', '1.8/2.0 (ST190/ST210)', 1983, 2001),
  ('TOYO_CELICA_ZZT231_85_06', 'Toyota', 'CELICA', '1.8/2.0 (ST185-ZZT231)', 1985, 2006),
  ('TOYO_MR2_SW20_84_07', 'Toyota', 'MR2', '2.0 (SW20/ZZW30)', 1984, 2007),
  ('TOYO_MR2_SW20_84_07', 'Toyota', 'MR-S', '2.0 (SW20/ZZW30)', 1984, 2007),
  ('TOYO_ALLEX_NZE121_01_06', 'Toyota', 'ALLEX', '1.5 (NZE121)', 2001, 2006),
  ('TOYO_ALLEX_NZE121_01_06', 'Toyota', 'RUNX', '1.5 (NZE121)', 2001, 2006),
  ('TOYO_ALLION_ZZT240_01_07', 'Toyota', 'ALLION', '1.5/1.8/2.0 (NZT240/ZZT240)', 2001, 2007),
  ('TOYO_ALLION_ZZT240_01_07', 'Toyota', 'PREMIO', '1.5/1.8/2.0 (NZT240/ZZT240)', 2001, 2007),
  ('TOYO_ALLION_ZRT260_07_21', 'Toyota', 'ALLION', '1.5/1.8/2.0 (NZT260/ZRT260)', 2007, 2021),
  ('TOYO_ALLION_ZRT260_07_21', 'Toyota', 'PREMIO', '1.5/1.8/2.0 (NZT260/ZRT260)', 2007, 2021),
  ('TOYO_SPACIO_ZZE122_96_07', 'Toyota', 'SPACIO', '1.5/1.6 (NZE121)', 1996, 2007),
  ('TOYO_FUNCARGO_NCP20_99_05', 'Toyota', 'FUNCARGO', '1.3/1.5 (NCP20/21)', 1999, 2005),
  ('TOYO_RAUM_NCZ20_97_11', 'Toyota', 'RAUM', '1.5 (NCZ20)', 1997, 2011),
  ('TOYO_PLATZ_NCP12_99_05', 'Toyota', 'PLATZ', '1.0/1.3/1.5 (SCP11/NCP12)', 1999, 2005),
  ('TOYO_PASSO_KGC10_04_23', 'Toyota', 'PASSO', '1.0/1.3 (KGC10/QNC10)', 2004, 2023),
  ('TOYO_PASSO_KGC10_04_23', 'Toyota', 'BOON', '1.0/1.3 (KGC10/QNC10)', 2004, 2023),
  ('TOYO_ISIS_ANM10_04_17', 'Toyota', 'ISIS', '1.8/2.0 (ZGM10/ANM10)', 2004, 2017),
  ('TOYO_BB_NCP35_00_16', 'Toyota', 'BB', '1.3/1.5 (NCP30/35)', 2000, 2016),
  ('TOYO_RUSH_J200_06_10', 'Toyota', 'RUSH', '1.5 (J200)', 2006, 2010),
  ('TOYO_FORTUNER_GUN156_16_NOW', 'Toyota', 'FORTUNER', '2.7 / 2.4D / 2.8D (AN160)', 2016, NULL),
  ('TOYO_CARIB_AE111_88_02', 'Toyota', 'CARIB', '1.6 (AE95/AE111)', 1988, 2002),
  ('TOYO_CARIB_AE111_88_02', 'Toyota', 'SPRINTER', '1.6 (AE95/AE111)', 1988, 2002),
  ('TOYO_CARIB_AE111_88_02', 'Toyota', 'SPRINTER CARIB', '1.6 (AE95/AE111)', 1988, 2002),
  ('TOYO_SPRINTER_AE110_83_00', 'Toyota', 'SPRINTER', '1.5/1.6/1.8 (AE100/AE110)', 1983, 2000),
  ('TOYO_DYNATOYOAC_BU_87_16', 'Toyota', 'DYNA', '2.8/3.0 diesel truck', 1987, 2016),
  ('TOYO_DYNATOYOAC_BU_87_16', 'Toyota', 'TOYOACE', '2.8/3.0 diesel truck', 1987, 2016),
  ('TOYO_DYNATOYOAC_BU_87_16', 'Toyota', 'TOYOACE G15', '2.8/3.0 diesel truck', 1987, 2016),
  ('TOYO_TOWNACELIT_KR42_84_13', 'Toyota', 'TOWNACE', '1.8/2.0 petrol van', 1984, 2013),
  ('TOYO_TOWNACELIT_KR42_84_13', 'Toyota', 'LITEACE', '1.8/2.0 petrol van', 1984, 2013),
  ('TOYO_GRANVIA_KCH_95_02', 'Toyota', 'GRANVIA', '3.0D (KZH)', 1995, 2002),
  ('LEXU_IS300H_AVE30_13_24', 'Lexus', 'IS300H', '2.5 hybrid (AVE30)', 2013, 2024),
  ('LEXU_IS300H_AVE30_13_24', 'Lexus', 'IS', '2.5 hybrid (AVE30)', 2013, 2024),
  ('LEXU_HS250H_ANF10_09_18', 'Lexus', 'HS250H', '2.4 hybrid (ANF10)', 2009, 2018),
  ('LEXU_GS450H_GWS191_06_20', 'Lexus', 'GS450H', '3.5 hybrid', 2006, 2020),
  ('LEXU_GS450H_GWS191_06_20', 'Lexus', 'GS', '3.5 hybrid', 2006, 2020),
  ('LEXU_UX250H_MZAH10_19_NOW', 'Lexus', 'UX250H', '2.0 hybrid', 2019, NULL),
  ('LEXU_UX250H_MZAH10_19_NOW', 'Lexus', 'UX', '2.0 hybrid', 2019, NULL),
  ('LEXU_LBX_MAYH10_24_NOW', 'Lexus', 'LBX', '1.5 hybrid', 2024, NULL),
  ('DAIH_SIRION_M300_98_18', 'Daihatsu', 'SIRION', '1.0/1.3 (M100/M300)', 1998, 2018),
  ('DAIH_SIRION_M300_98_18', 'Daihatsu', 'STORIA', '1.0/1.3 (M100/M300)', 1998, 2018),
  ('DAIH_SIRION_M300_98_18', 'Daihatsu', 'CHARADE', '1.0/1.3 (M100/M300)', 1998, 2018),
  ('DAIH_TERIOS_J200_97_16', 'Daihatsu', 'TERIOS', '1.3/1.5 (J100/J200)', 1997, 2016),
  ('HOND_INSIGHT_ZE2_99_14', 'Honda', 'INSIGHT', '1.3 IMA Hybrid (ZE2)', 1999, 2014),
  ('HOND_CRZ_ZF1_10_16', 'Honda', 'CR-Z', '1.5 IMA Hybrid (ZF1)', 2010, 2016),
  ('HOND_CRZ_ZF1_10_16', 'Honda', 'CRZ', '1.5 IMA Hybrid (ZF1)', 2010, 2016),
  ('HOND_GRACE_GM4_14_20', 'Honda', 'GRACE', '1.5 Hybrid (GM4/5)', 2014, 2020),
  ('HOND_SHUTTLE_GP7_11_21', 'Honda', 'SHUTTLE', '1.5 / Hybrid (GP7/GK8)', 2011, 2021),
  ('HOND_FREED_GB3_08_20', 'Honda', 'FREED', '1.5 / Hybrid (GB3/GB5)', 2008, 2020),
  ('HOND_ZRV_RZ_23_NOW', 'Honda', 'ZRV', '2.0 (RZ)', 2023, NULL),
  ('HOND_ZRV_RZ_23_NOW', 'Honda', 'ZR-V', '2.0 (RZ)', 2023, NULL),
  ('HOND_AIRWAVE_GJ1_05_10', 'Honda', 'AIRWAVE', '1.5 (GJ1/2)', 2005, 2010),
  ('HOND_EDIX_BE_04_09', 'Honda', 'EDIX', '1.7/2.0/2.4 (BE)', 2004, 2009),
  ('HOND_CROSSROAD_RT_07_10', 'Honda', 'CROSSROAD', '1.8/2.0 (RT)', 2007, 2010),
  ('HOND_INSPIRE_UC1_98_12', 'Honda', 'INSPIRE', '2.0/2.5/3.0/3.5 V6 (UC1/CP3)', 1998, 2012),
  ('HOND_INSPIRE_UC1_98_12', 'Honda', 'SABER', '2.0/2.5/3.0/3.5 V6 (UC1/CP3)', 1998, 2012),
  ('HOND_INSPIRE_UC1_98_12', 'Honda', 'ACCORD INSPIRE', '2.0/2.5/3.0/3.5 V6 (UC1/CP3)', 1998, 2012),
  ('HOND_ELYSION_RR_04_13', 'Honda', 'ELYSION', '2.4/3.0 (RR)', 2004, 2013),
  ('HOND_LOGO_GA3_96_01', 'Honda', 'LOGO', '1.3 (GA3)', 1996, 2001),
  ('MITS_COLT_Z30_02_13', 'Mitsubishi', 'COLT', '1.3/1.5 (Z30)', 2002, 2013),
  ('MITS_COLT_Z30_02_13', 'Mitsubishi', 'COLT PLUS', '1.3/1.5 (Z30)', 2002, 2013),
  ('MITS_COLT_CJ_84_03', 'Mitsubishi', 'COLT', '1.3/1.5/1.6 (CJ/CA)', 1984, 2003),
  ('MITS_COLT_CJ_84_03', 'Mitsubishi', 'LANCER', '1.3/1.5/1.6 (CJ/CA)', 1984, 2003),
  ('MITS_COLT_CJ_84_03', 'Mitsubishi', 'MIRAGE', '1.3/1.5/1.6 (CJ/CA)', 1984, 2003),
  ('MITS_L300_SD_80_14', 'Mitsubishi', 'L300', '2.4 petrol / 2.5D van', 1980, 2014),
  ('MITS_L300_SD_80_14', 'Mitsubishi', 'EXPRESS DELICA', '2.4 petrol / 2.5D van', 1980, 2014),
  ('MITS_GALANT_EA_88_13', 'Mitsubishi', 'GALANT', '2.0/2.4/2.5 V6 (EA/EC/DJ)', 1988, 2013),
  ('MITS_GALANT_EA_88_13', 'Mitsubishi', 'FORTIS', '2.0/2.4/2.5 V6 (EA/EC/DJ)', 1988, 2013),
  ('MITS_GALANT_EA_88_13', 'Mitsubishi', 'LEGNUM', '2.0/2.4/2.5 V6 (EA/EC/DJ)', 1988, 2013),
  ('MITS_GALANT_EA_88_13', 'Mitsubishi', 'ASPIRE', '2.0/2.4/2.5 V6 (EA/EC/DJ)', 1988, 2013),
  ('MITS_DELICA_PD_91_16', 'Mitsubishi', 'DELICA', '2.4/3.0 (PD/PE)', 1991, 2016),
  ('MITS_DELICA_PD_91_16', 'Mitsubishi', 'DELICA D5', '2.4/3.0 (PD/PE)', 1991, 2016),
  ('MITS_DELICA_PD_91_16', 'Mitsubishi', 'DELICA SPACE GEAR', '2.4/3.0 (PD/PE)', 1991, 2016),
  ('MITS_RVR_N61_91_15', 'Mitsubishi', 'RVR', '1.8/2.0 (N61/N71)', 1991, 2015),
  ('MITS_RVR_N61_91_15', 'Mitsubishi', 'CHARIOT', '1.8/2.0 (N61/N71)', 1991, 2015),
  ('MITS_RVR_N61_91_15', 'Mitsubishi', 'SPACE WAGON', '1.8/2.0 (N61/N71)', 1991, 2015),
  ('MITS_CHALLENGER_K9_96_15', 'Mitsubishi', 'CHALLENGER', '2.5D/3.0 (K9)', 1996, 2015),
  ('MITS_CHALLENGER_K9_96_15', 'Mitsubishi', 'PAJERO SPORT', '2.5D/3.0 (K9)', 1996, 2015),
  ('MITS_L200_K74_79_05', 'Mitsubishi', 'L200', '2.5D (K74/KB4)', 1979, 2005),
  ('MITS_L200_K74_79_05', 'Mitsubishi', 'STRADA', '2.5D (K74/KB4)', 1979, 2005),
  ('MITS_GRANDIS_NA4W_03_10', 'Mitsubishi', 'GRANDIS', '2.4 (NA4W)', 2003, 2010),
  ('MITS_AIRTREK_CU_01_08', 'Mitsubishi', 'AIRTREK', '2.0/2.4 (CU)', 2001, 2008),
  ('MITS_DIAMANTE_F31_95_05', 'Mitsubishi', 'DIAMANTE', '3.5 V6 (F31)', 1995, 2005),
  ('MITS_DIAMANTE_F31_95_05', 'Mitsubishi', 'MAGNA', '3.5 V6 (F31)', 1995, 2005),
  ('MITS_DIAMANTE_F31_95_05', 'Mitsubishi', 'VERADA', '3.5 V6 (F31)', 1995, 2005),
  ('MITS_EXPRESS_EXP_20_22', 'Mitsubishi', 'EXPRESS', '2.0D van (Renault/Nissan)', 2020, 2022),
  ('HYUN_IX35_LM_10_16', 'Hyundai', 'IX35', '2.0 / 2.4 (LM)', 2010, 2016),
  ('HYUN_IX35_LMD_10_16', 'Hyundai', 'IX35', '2.0 CRDi (LM)', 2010, 2016),
  ('HYUN_I20_PB_09_20', 'Hyundai', 'I20', '1.4 (PB)', 2009, 2020),
  ('HYUN_I20_BC3_20_NOW', 'Hyundai', 'I20', '1.0T/1.2 (BC3)', 2020, NULL),
  ('HYUN_IMAX_TQ_08_21', 'Hyundai', 'IMAX', '2.4 / 2.5 CRDi', 2008, 2021),
  ('HYUN_IMAX_TQ_08_21', 'Hyundai', 'H1', '2.4 / 2.5 CRDi', 2008, 2021),
  ('HYUN_IMAX_TQ_08_21', 'Hyundai', 'ILOAD', '2.4 / 2.5 CRDi', 2008, 2021),
  ('HYUN_IMAX_TQ_08_21', 'Hyundai', 'H-1', '2.4 / 2.5 CRDi', 2008, 2021),
  ('HYUN_STARIA_US4_21_NOW', 'Hyundai', 'STARIA', '2.2 CRDi', 2021, NULL),
  ('HYUN_STARIA_US4_21_NOW', 'Hyundai', 'STARIA LOAD', '2.2 CRDi', 2021, NULL),
  ('HYUN_I40_VF_11_18', 'Hyundai', 'I40', '2.0 / 1.7 CRDi', 2011, 2018),
  ('HYUN_I40_VF_11_18', 'Hyundai', 'I45', '2.0 / 1.7 CRDi', 2011, 2018),
  ('HYUN_I40_VF_11_18', 'Hyundai', 'SONATA', '2.0 / 1.7 CRDi', 2011, 2018),
  ('HYUN_VENUE_QX_19_NOW', 'Hyundai', 'VENUE', '1.6', 2019, NULL),
  ('HYUN_KONA_OS_17_NOW', 'Hyundai', 'KONA', '1.6T', 2017, NULL),
  ('KIA_CERATO_YD_04_24', 'Kia', 'CERATO', '1.6/2.0 (TD/YD)', 2004, 2024),
  ('KIA_CERATO_YD_04_24', 'Kia', 'FORTE', '1.6/2.0 (TD/YD)', 2004, 2024),
  ('KIA_CERATO_YD_04_24', 'Kia', 'K3', '1.6/2.0 (TD/YD)', 2004, 2024),
  ('KIA_SOUL_PS_09_19', 'Kia', 'SOUL', '1.6/2.0 (AM/PS)', 2009, 2019),
  ('SSAN_KORANDO_C300_11_23', 'SsangYong', 'KORANDO', '2.0 petrol (C300)', 2011, 2023),
  ('SSAN_KORANDO_C200_11_23', 'SsangYong', 'KORANDO', '2.0/2.2 diesel', 2011, 2023),
  ('SSAN_ACTYONSPOR_QJ_06_19', 'SsangYong', 'ACTYON SPORT', '2.0 diesel ute', 2006, 2019),
  ('SSAN_ACTYONSPOR_QJ_06_19', 'SsangYong', 'ACTYON', '2.0 diesel ute', 2006, 2019),
  ('SSAN_ACTYONSPOR_QJ_06_19', 'SsangYong', 'MUSSO', '2.0 diesel ute', 2006, 2019),
  ('SSAN_TIVOLI_X100_15_24', 'SsangYong', 'TIVOLI', '1.6 petrol', 2015, 2024),
  ('SSAN_TIVOLI_X100_15_24', 'SsangYong', 'TIVOLI XLV', '1.6 petrol', 2015, 2024),
  ('SSAN_REXTON_Y200_05_18', 'SsangYong', 'REXTON', '2.7/2.0/2.2 diesel', 2005, 2018),
  ('SSAN_REXTON_Y200_05_18', 'SsangYong', 'KYRON', '2.7/2.0/2.2 diesel', 2005, 2018),
  ('SSAN_G4REXTON_Y400_17_24', 'SsangYong', 'G4 REXTON', '2.2 diesel', 2017, 2024),
  ('SSAN_G4REXTON_Y400_17_24', 'SsangYong', 'REXTON', '2.2 diesel', 2017, 2024),
  ('SSAN_RHINO_Q200_19_24', 'SsangYong', 'RHINO', '2.2 diesel ute', 2019, 2024),
  ('SSAN_RHINO_Q200_19_24', 'SsangYong', 'MUSSO', '2.2 diesel ute', 2019, 2024),
  ('SSAN_RHINO_Q200_19_24', 'SsangYong', 'RHINO GRAND', '2.2 diesel ute', 2019, 2024),
  ('NISS_TERRANO_R20_86_02', 'Nissan', 'TERRANO', '2.7TD / 3.0TD (R20)', 1986, 2002),
  ('NISS_TERRANO_R20_86_02', 'Nissan', 'PATHFINDER', '2.7TD / 3.0TD (R20)', 1986, 2002),
  ('NISS_SAFARI_Y61_79_07', 'Nissan', 'SAFARI', '4.2D / 2.8D (Y60/Y61)', 1979, 2007),
  ('NISS_SAFARI_Y61_79_07', 'Nissan', 'PATROL', '4.2D / 2.8D (Y60/Y61)', 1979, 2007),
  ('NISS_NAVARA_D21_86_97', 'Nissan', 'NAVARA', '2.5D/2.7D (D21)', 1986, 1997),
  ('NISS_NAVARA_D21_86_97', 'Nissan', 'DATSUN', '2.5D/2.7D (D21)', 1986, 1997),
  ('NISS_NAVARA_D22_97_04', 'Nissan', 'NAVARA', '2.5D/3.0D (D22)', 1997, 2004),
  ('NISS_DATSUN_D21P_73_02', 'Nissan', 'DATSUN', '2.7D pickup / 2.0-2.4 petrol', 1973, 2002),
  ('NISS_DATSUN_D21P_73_02', 'Nissan', 'DATSUN PICKUP', '2.7D pickup / 2.0-2.4 petrol', 1973, 2002),
  ('NISS_DATSUN_D21P_73_02', 'Nissan', 'DATSUN 1500', '2.7D pickup / 2.0-2.4 petrol', 1973, 2002),
  ('NISS_DATSUN_D21P_73_02', 'Nissan', 'DATSUN 1600', '2.7D pickup / 2.0-2.4 petrol', 1973, 2002),
  ('NISS_ATLAS_F23_83_17', 'Nissan', 'ATLAS', '2.7D / 3.0D truck', 1983, 2017),
  ('NISS_ATLAS_F23_83_17', 'Nissan', 'CABSTAR', '2.7D / 3.0D truck', 1983, 2017),
  ('NISS_ATLAS_F23_83_17', 'Nissan', 'HOMER', '2.7D / 3.0D truck', 1983, 2017),
  ('NISS_SKYLINE_R33_82_01', 'Nissan', 'SKYLINE', 'RB20/RB25/RB26 (R32-R34)', 1982, 2001),
  ('NISS_SKYLINE_R33_82_01', 'Nissan', 'SKYLINE GTR', 'RB20/RB25/RB26 (R32-R34)', 1982, 2001),
  ('NISS_SKYLINE_R33_82_01', 'Nissan', 'SKYLINE GT-R', 'RB20/RB25/RB26 (R32-R34)', 1982, 2001),
  ('NISS_SKYLINE_R33_82_01', 'Nissan', 'STAGEA', 'RB20/RB25/RB26 (R32-R34)', 1982, 2001),
  ('NISS_SKYLINE_R33_82_01', 'Nissan', 'LAUREL', 'RB20/RB25/RB26 (R32-R34)', 1982, 2001),
  ('NISS_SKYLINE_R33_82_01', 'Nissan', 'CEFIRO', 'RB20/RB25/RB26 (R32-R34)', 1982, 2001),
  ('NISS_SKYLINE_V35_01_NOW', 'Nissan', 'SKYLINE', 'V35/V36/V37 2.5-3.7 V6', 2001, NULL),
  ('NISS_SKYLINE_V35_01_NOW', 'Nissan', 'STAGEA', 'V35/V36/V37 2.5-3.7 V6', 2001, NULL),
  ('NISS_SKYLINE_V35_01_NOW', 'Nissan', 'FUGA', 'V35/V36/V37 2.5-3.7 V6', 2001, NULL),
  ('NISS_FUGA_Y50_04_19', 'Nissan', 'FUGA', '2.5/3.5 V6 (Y50)', 2004, 2019),
  ('NISS_FUGA_Y50_04_19', 'Nissan', 'CEDRIC', '2.5/3.5 V6 (Y50)', 2004, 2019),
  ('NISS_FUGA_Y50_04_19', 'Nissan', 'GLORIA', '2.5/3.5 V6 (Y50)', 2004, 2019),
  ('NISS_PULSAR_N15_82_06', 'Nissan', 'PULSAR', '1.5/1.6/1.8 (N14-N16)', 1982, 2006),
  ('NISS_PULSAR_N15_82_06', 'Nissan', 'LUCINO', '1.5/1.6/1.8 (N14-N16)', 1982, 2006),
  ('NISS_PULSAR_N15_82_06', 'Nissan', 'SENTRA', '1.5/1.6/1.8 (N14-N16)', 1982, 2006),
  ('NISS_PULSAR_N15_82_06', 'Nissan', 'SUNNY', '1.5/1.6/1.8 (N14-N16)', 1982, 2006),
  ('NISS_PULSAR_N15_82_06', 'Nissan', 'AD', '1.5/1.6/1.8 (N14-N16)', 1982, 2006),
  ('NISS_PRIMERA_P11_90_08', 'Nissan', 'PRIMERA', '1.8/2.0 (P10-P12)', 1990, 2008),
  ('NISS_PRIMERA_P11_90_08', 'Nissan', 'AVENIR', '1.8/2.0 (P10-P12)', 1990, 2008),
  ('NISS_PRIMERA_P11_90_08', 'Nissan', 'WINGROAD', '1.8/2.0 (P10-P12)', 1990, 2008),
  ('NISS_SERENA_C25_91_NOW', 'Nissan', 'SERENA', '2.0 (C24-C27)', 1991, NULL),
  ('NISS_LAFESTA_B30_04_18', 'Nissan', 'LAFESTA', '2.0 (B30)', 2004, 2018),
  ('NISS_VANETTE_M20_83_NOW', 'Nissan', 'VANETTE', '1.8 / NV200 1.6 (C22/M20)', 1983, NULL),
  ('NISS_VANETTE_M20_83_NOW', 'Nissan', 'NV200', '1.8 / NV200 1.6 (C22/M20)', 1983, NULL),
  ('NISS_VANETTE_M20_83_NOW', 'Nissan', 'CARAVAN', '1.8 / NV200 1.6 (C22/M20)', 1983, NULL),
  ('NISS_VANETTE_M20_83_NOW', 'Nissan', 'LARGO', '1.8 / NV200 1.6 (C22/M20)', 1983, NULL),
  ('NISS_NV350_E26_01_NOW', 'Nissan', 'NV350', '2.0/2.5 (E26)', 2001, NULL),
  ('NISS_NV350_E26_01_NOW', 'Nissan', 'CARAVAN', '2.0/2.5 (E26)', 2001, NULL),
  ('NISS_NV350_E26_01_NOW', 'Nissan', 'URVAN', '2.0/2.5 (E26)', 2001, NULL),
  ('NISS_NV350_E26_01_NOW', 'Nissan', 'NV350 CARAVAN', '2.0/2.5 (E26)', 2001, NULL),
  ('NISS_NV350_E26D_12_NOW', 'Nissan', 'NV350', '2.5D (E26)', 2012, NULL),
  ('NISS_NV350_E26D_12_NOW', 'Nissan', 'CARAVAN', '2.5D (E26)', 2012, NULL),
  ('NISS_NV350_E26D_12_NOW', 'Nissan', 'URVAN', '2.5D (E26)', 2012, NULL),
  ('NISS_NV200_M20_09_NOW', 'Nissan', 'NV200', '1.6 (M20)', 2009, NULL),
  ('NISS_MAXIMA_A33_84_13', 'Nissan', 'MAXIMA', '3.0/3.5 V6 (A32-A35)', 1984, 2013),
  ('NISS_MAXIMA_A33_84_13', 'Nissan', 'CEFIRO', '3.0/3.5 V6 (A32-A35)', 1984, 2013),
  ('NISS_MAXIMA_A33_84_13', 'Nissan', 'TEANA', '3.0/3.5 V6 (A32-A35)', 1984, 2013),
  ('NISS_MAXIMA_A33_84_13', 'Nissan', 'CEDRIC', '3.0/3.5 V6 (A32-A35)', 1984, 2013),
  ('NISS_BLUEBIRD_U13_80_19', 'Nissan', 'BLUEBIRD', '1.8/2.0 (U12-U14, G10)', 1980, 2019),
  ('NISS_BLUEBIRD_U13_80_19', 'Nissan', 'SYLPHY', '1.8/2.0 (U12-U14, G10)', 1980, 2019),
  ('NISS_BLUEBIRD_U13_80_19', 'Nissan', 'BLUEBIRD SYLPHY', '1.8/2.0 (U12-U14, G10)', 1980, 2019),
  ('NISS_PATHFINDER_R51_87_NOW', 'Nissan', 'PATHFINDER', '2.5D / 3.5 (R51/R52)', 1987, NULL),
  ('NISS_PATHFINDER_R52_05_NOW', 'Nissan', 'PATHFINDER', '3.5 V6 (R51/R52)', 2005, NULL),
  ('NISS_MICRA_K12_92_18', 'Nissan', 'MICRA', '1.0/1.2/1.4/1.5 (K11-K13)', 1992, 2018),
  ('NISS_MICRA_K12_92_18', 'Nissan', 'MARCH', '1.0/1.2/1.4/1.5 (K11-K13)', 1992, 2018),
  ('NISS_CARAVAN_E25_86_25', 'Nissan', 'CARAVAN', '2.0/2.4/3.0', 1986, 2025),
  ('NISS_FAIRLADY_Z33_74_21', 'Nissan', 'FAIRLADY', '350Z/370Z/300ZX', 1974, 2021),
  ('NISS_FAIRLADY_Z33_74_21', 'Nissan', 'FAIRLADY Z', '350Z/370Z/300ZX', 1974, 2021),
  ('NISS_FAIRLADY_Z33_74_21', 'Nissan', '350Z', '350Z/370Z/300ZX', 1974, 2021),
  ('NISS_FAIRLADY_Z33_74_21', 'Nissan', '370Z', '350Z/370Z/300ZX', 1974, 2021),
  ('NISS_FAIRLADY_Z33_74_21', 'Nissan', '300ZX', '350Z/370Z/300ZX', 1974, 2021),
  ('NISS_FAIRLADY_Z33_74_21', 'Nissan', 'Z', '350Z/370Z/300ZX', 1974, 2021),
  ('NISS_SILVIA_S15_79_11', 'Nissan', 'SILVIA', 'SR20 (S13-S15)', 1979, 2011),
  ('NISS_SILVIA_S15_79_11', 'Nissan', '180SX', 'SR20 (S13-S15)', 1979, 2011),
  ('NISS_SILVIA_S15_79_11', 'Nissan', '200SX', 'SR20 (S13-S15)', 1979, 2011),
  ('NISS_SILVIA_S15_79_11', 'Nissan', '240SX', 'SR20 (S13-S15)', 1979, 2011),
  ('NISS_PRESAGE_U31_98_09', 'Nissan', 'PRESAGE', '2.5 (U30/U31)', 1998, 2009),
  ('NISS_PRESAGE_U31_98_09', 'Nissan', 'BASSARA', '2.5 (U30/U31)', 1998, 2009),
  ('NISS_PRESAGE_U31_98_09', 'Nissan', 'LIBERTY', '2.5 (U30/U31)', 1998, 2009),
  ('NISS_LEAF_ZE0_10_NOW', 'Nissan', 'LEAF', 'BEV (ZE0/AZE0)', 2010, NULL),
  ('FORD_COURIER_PH_91_06', 'Ford', 'COURIER', '2.5D / 2.6 petrol (PC-PH)', 1991, 2006),
  ('FORD_COURIER_PH_91_06', 'Ford', 'RANGER', '2.5D / 2.6 petrol (PC-PH)', 1991, 2006),
  ('FORD_FALCON_BA_88_16', 'Ford', 'FALCON', '3.9/4.0 I6 (EA-AU, BA-FG)', 1988, 2016),
  ('FORD_FALCON_BA_88_16', 'Ford', 'FAIRMONT', '3.9/4.0 I6 (EA-AU, BA-FG)', 1988, 2016),
  ('FORD_FALCON_BA_88_16', 'Ford', 'FAIRLANE', '3.9/4.0 I6 (EA-AU, BA-FG)', 1988, 2016),
  ('FORD_FALCON_BA_88_16', 'Ford', 'TERRITORY', '3.9/4.0 I6 (EA-AU, BA-FG)', 1988, 2016),
  ('FORD_FALCON_BA_88_16', 'Ford', 'LTD', '3.9/4.0 I6 (EA-AU, BA-FG)', 1988, 2016),
  ('FORD_FALCON_XR8_88_16', 'Ford', 'FALCON', 'V8 XR8 / 5.0 (EB-FG)', 1988, 2016),
  ('FORD_FALCON_XR8_88_16', 'Ford', 'FAIRMONT', 'V8 XR8 / 5.0 (EB-FG)', 1988, 2016),
  ('FORD_FALCON_XR8_88_16', 'Ford', 'FAIRLANE', 'V8 XR8 / 5.0 (EB-FG)', 1988, 2016),
  ('FORD_MUSTANG_S197_99_14', 'Ford', 'MUSTANG', '4.0 V6 / 4.6 V8 / 5.0 V8', 1999, 2014),
  ('FORD_MUSTANG_S550_15_NOW', 'Ford', 'MUSTANG', '5.0 GT / 2.3 EcoBoost (S550)', 2015, NULL),
  ('FORD_PUMA_JK_20_NOW', 'Ford', 'PUMA', '1.0 EcoBoost MHEV', 2020, NULL),
  ('FORD_PUMA_EC_98_02', 'Ford', 'PUMA', '1.4/1.7 Zetec', 1998, 2002),
  ('FORD_MONDEO_MK4_94_21', 'Ford', 'MONDEO', '1.8/2.0/2.5 (MK1-MK4)', 1994, 2021),
  ('FORD_ESCAPE_BA_00_16', 'Ford', 'ESCAPE', '2.3/3.0 V6 Duratec', 2000, 2016),
  ('FORD_ESCAPE_BA_00_16', 'Ford', 'MAVERICK', '2.3/3.0 V6 Duratec', 2000, 2016),
  ('FORD_ECOSPORT_BK_13_20', 'Ford', 'ECOSPORT', '1.0/1.5', 2013, 2020),
  ('FORD_ESCORT_MK5_67_01', 'Ford', 'ESCORT', '1.3-1.8 (MK3-MK5, Orion)', 1967, 2001),
  ('FORD_LASER_KN_81_03', 'Ford', 'LASER', '1.3-1.8 (KC-KN)', 1981, 2003),
  ('FORD_LASER_KN_81_03', 'Ford', 'TX3', '1.3-1.8 (KC-KN)', 1981, 2003),
  ('FORD_ENDURA_CD_18_20', 'Ford', 'ENDURA', '2.0D bi-turbo', 2018, 2020),
  ('FORD_FAIRMONT_EF_65_08', 'Ford', 'FAIRMONT', '3.9/4.0 / V8', 1965, 2008),
  ('FORD_FAIRMONT_EF_65_08', 'Ford', 'FAIRLANE', '3.9/4.0 / V8', 1965, 2008),
  ('FORD_FAIRMONT_EF_65_08', 'Ford', 'LTD', '3.9/4.0 / V8', 1965, 2008),
  ('FORD_F150_F150_85_NOW', 'Ford', 'F150', '4.6/5.0/5.4 V8 (NZ imports)', 1985, NULL),
  ('FORD_F150_F150_85_NOW', 'Ford', 'F-150', '4.6/5.0/5.4 V8 (NZ imports)', 1985, NULL),
  ('FORD_EXPLORER_UN_91_10', 'Ford', 'EXPLORER', '4.0/4.6', 1991, 2010),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'COMMODORE', '3.8 V6 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'VT COMMODORE', '3.8 V6 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'VS COMMODORE', '3.8 V6 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'VX COMMODORE', '3.8 V6 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'VY COMMODORE', '3.8 V6 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'VZ COMMODORE', '3.8 V6 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'UTE', '3.8 V6 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'BERLINA', '3.8 V6 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'CALAIS', '3.8 V6 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'STATESMAN', '3.8 V6 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VT_88_06', 'Holden', 'CREWMAN', '3.8 V6 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VTSS_88_06', 'Holden', 'COMMODORE', '5.0/5.7/6.0 V8 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VTSS_88_06', 'Holden', 'VT COMMODORE', '5.0/5.7/6.0 V8 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VTSS_88_06', 'Holden', 'VX COMMODORE', '5.0/5.7/6.0 V8 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VTSS_88_06', 'Holden', 'VY COMMODORE', '5.0/5.7/6.0 V8 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VTSS_88_06', 'Holden', 'UTE', '5.0/5.7/6.0 V8 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VTSS_88_06', 'Holden', 'BERLINA', '5.0/5.7/6.0 V8 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VTSS_88_06', 'Holden', 'CALAIS', '5.0/5.7/6.0 V8 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VTSS_88_06', 'Holden', 'MONARO', '5.0/5.7/6.0 V8 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VTSS_88_06', 'Holden', 'HSV', '5.0/5.7/6.0 V8 (VN-VZ)', 1988, 2006),
  ('HOLD_COMMODORE_VE_06_17', 'Holden', 'COMMODORE', '3.0/3.6 V6 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_VE_06_17', 'Holden', 'UTE', '3.0/3.6 V6 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_VE_06_17', 'Holden', 'BERLINA', '3.0/3.6 V6 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_VE_06_17', 'Holden', 'CALAIS', '3.0/3.6 V6 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_VE_06_17', 'Holden', 'CALAIS V', '3.0/3.6 V6 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_VE_06_17', 'Holden', 'STATESMAN', '3.0/3.6 V6 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_VE_06_17', 'Holden', 'CAPRICE', '3.0/3.6 V6 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_VEV8_06_17', 'Holden', 'COMMODORE', '6.0/6.2 V8 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_VEV8_06_17', 'Holden', 'UTE', '6.0/6.2 V8 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_VEV8_06_17', 'Holden', 'HSV', '6.0/6.2 V8 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_VEV8_06_17', 'Holden', 'CLUBSPORT', '6.0/6.2 V8 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_VEV8_06_17', 'Holden', 'MALOO', '6.0/6.2 V8 (VE/VF)', 2006, 2017),
  ('HOLD_COMMODORE_ZB_18_20', 'Holden', 'COMMODORE', '2.0T / 3.6 (ZB)', 2018, 2020),
  ('HOLD_TRAX_TJ_13_NOW', 'Holden', 'TRAX', '1.4T / 1.8 (TJ)', 2013, NULL),
  ('HOLD_ASTRA_AH_95_21', 'Holden', 'ASTRA', '1.4T/1.6/1.8 (PJ/BK/AH)', 1995, 2021),
  ('HOLD_RODEO_RA_82_12', 'Holden', 'RODEO', '2.8TD / 3.0TD / 3.5 V6 (TF/RA)', 1982, 2012),
  ('HOLD_RODEO_RA_82_12', 'Holden', 'RODEO 4X2', '2.8TD / 3.0TD / 3.5 V6 (TF/RA)', 1982, 2012),
  ('HOLD_RODEO_RA_82_12', 'Holden', 'RODEO 4X4', '2.8TD / 3.0TD / 3.5 V6 (TF/RA)', 1982, 2012),
  ('HOLD_EQUINOX_EQ_17_21', 'Holden', 'EQUINOX', '2.0T / 1.5T (EQ)', 2017, 2021),
  ('HOLD_SPARK_MP_10_20', 'Holden', 'SPARK', '1.4 (MP)', 2010, 2020),
  ('HOLD_SPARK_MP_10_20', 'Holden', 'BARINA SPARK', '1.4 (MP)', 2010, 2020),
  ('HOLD_ACADIA_AC_18_21', 'Holden', 'ACADIA', '3.6 V6 (AC)', 2018, 2021),
  ('HOLD_TRAILBLAZE_RG_16_20', 'Holden', 'TRAILBLAZER', '2.8TD (RG)', 2016, 2020),
  ('HOLD_CAPTIVA_CG_06_19', 'Holden', 'CAPTIVA', '2.4/2.2D/3.0/3.6 (CG/CF)', 2006, 2019),
  ('HOLD_BARINA_TM_85_19', 'Holden', 'BARINA', '1.4/1.6/1.8 (MF-TM)', 1985, 2019),
  ('HOLD_MALIBU_V300_13_16', 'Holden', 'MALIBU', '2.4 (V300)', 2013, 2016),
  ('HOLD_MONARO_V2_01_06', 'Holden', 'MONARO', 'CV8 5.7/6.0 V8', 2001, 2006),
  ('CHEV_CAMARO_A1_67_24', 'Chevrolet', 'CAMARO', '6.2 V8 SS (NZ imports)', 1967, 2024),
  ('CHEV_CORVETTE_C5_68_24', 'Chevrolet', 'CORVETTE', '5.7-6.2 V8 LS', 1968, 2024),
  ('BMW_1SERIES_E87_04_11', 'BMW', '116I', '116i/118i/120i E8x (N45/N46)', 2004, 2011),
  ('BMW_1SERIES_E87_04_11', 'BMW', '118I', '116i/118i/120i E8x (N45/N46)', 2004, 2011),
  ('BMW_1SERIES_E87_04_11', 'BMW', '120I', '116i/118i/120i E8x (N45/N46)', 2004, 2011),
  ('BMW_1SERIES_E87_04_11', 'BMW', '1 SERIES', '116i/118i/120i E8x (N45/N46)', 2004, 2011),
  ('BMW_1SERIES_E87_04_11', 'BMW', '130I', '116i/118i/120i E8x (N45/N46)', 2004, 2011),
  ('BMW_1SERIES_F20_11_19', 'BMW', '116I', '116i/118i/120i F20 (N13/N20/B38)', 2011, 2019),
  ('BMW_1SERIES_F20_11_19', 'BMW', '118I', '116i/118i/120i F20 (N13/N20/B38)', 2011, 2019),
  ('BMW_1SERIES_F20_11_19', 'BMW', '120I', '116i/118i/120i F20 (N13/N20/B38)', 2011, 2019),
  ('BMW_1SERIES_F20_11_19', 'BMW', '125I', '116i/118i/120i F20 (N13/N20/B38)', 2011, 2019),
  ('BMW_1SERIES_F20_11_19', 'BMW', '1 SERIES', '116i/118i/120i F20 (N13/N20/B38)', 2011, 2019),
  ('BMW_1SERIES_F40_19_NOW', 'BMW', '118I', '118i/120i F40 (B38/B48)', 2019, NULL),
  ('BMW_1SERIES_F40_19_NOW', 'BMW', '120I', '118i/120i F40 (B38/B48)', 2019, NULL),
  ('BMW_1SERIES_F40_19_NOW', 'BMW', '1 SERIES', '118i/120i F40 (B38/B48)', 2019, NULL),
  ('BMW_2SERIES_F22_14_NOW', 'BMW', '2 SERIES', '218i/220i (F22/F45/F44)', 2014, NULL),
  ('BMW_2SERIES_F22_14_NOW', 'BMW', '218I', '218i/220i (F22/F45/F44)', 2014, NULL),
  ('BMW_2SERIES_F22_14_NOW', 'BMW', '220I', '218i/220i (F22/F45/F44)', 2014, NULL),
  ('BMW_3SERIES_E46_87_13', 'BMW', '318I', '316i-330i (E36/E46/E90)', 1987, 2013),
  ('BMW_3SERIES_E46_87_13', 'BMW', '320I', '316i-330i (E36/E46/E90)', 1987, 2013),
  ('BMW_3SERIES_E46_87_13', 'BMW', '323I', '316i-330i (E36/E46/E90)', 1987, 2013),
  ('BMW_3SERIES_E46_87_13', 'BMW', '325I', '316i-330i (E36/E46/E90)', 1987, 2013),
  ('BMW_3SERIES_E46_87_13', 'BMW', '328I', '316i-330i (E36/E46/E90)', 1987, 2013),
  ('BMW_3SERIES_E46_87_13', 'BMW', '330I', '316i-330i (E36/E46/E90)', 1987, 2013),
  ('BMW_3SERIES_E46_87_13', 'BMW', '3 SERIES', '316i-330i (E36/E46/E90)', 1987, 2013),
  ('BMW_3SERIES_E90T_06_14', 'BMW', '335I', '335i (E90 N54/N55)', 2006, 2014),
  ('BMW_3SERIES_E90T_06_14', 'BMW', '3 SERIES', '335i (E90 N54/N55)', 2006, 2014),
  ('BMW_5SERIES_E60_90_10', 'BMW', '525I', '523i-530i (E39/E60)', 1990, 2010),
  ('BMW_5SERIES_E60_90_10', 'BMW', '530I', '523i-530i (E39/E60)', 1990, 2010),
  ('BMW_5SERIES_E60_90_10', 'BMW', '523I', '523i-530i (E39/E60)', 1990, 2010),
  ('BMW_5SERIES_E60_90_10', 'BMW', '5 SERIES', '523i-530i (E39/E60)', 1990, 2010),
  ('BMW_X1_E84_09_15', 'BMW', 'X1', '18i/20i/20d E84', 2009, 2015),
  ('BMW_X1_E84_09_15', 'BMW', 'X1 SDRIVE18I', '18i/20i/20d E84', 2009, 2015),
  ('BMW_X1_F48_15_NOW', 'BMW', 'X1', '18i/20i F48', 2015, NULL),
  ('BMW_X2_F39_18_NOW', 'BMW', 'X2', '18i/20i (F39)', 2018, NULL),
  ('BMW_X5_E53_00_06', 'BMW', 'X5', '3.0i/4.4 (E53)', 2000, 2006),
  ('BMW_X5_E70_06_NOW', 'BMW', 'X5', 'xDrive30d/40d (E70/F15/G05)', 2006, NULL),
  ('BMW_X7_G07_19_NOW', 'BMW', 'X7', 'xDrive40i/M50d (G07)', 2019, NULL),
  ('BMW_Z3_E367_96_02', 'BMW', 'Z3', '1.9/2.8', 1996, 2002),
  ('BMW_Z4_E85_02_19', 'BMW', 'Z4', '2.5/3.0/2.0T', 2002, 2019),
  ('BMW_MINI_R56_01_NOW', 'BMW', 'MINI', 'Cooper/One R50-R56/F56', 2001, NULL),
  ('MINI_HATCH_F56_14_NOW', 'Mini', 'HATCH', 'Cooper/Cooper S F56/F55', 2014, NULL),
  ('MINI_HATCH_F56_14_NOW', 'Mini', 'COUNTRYMAN', 'Cooper/Cooper S F56/F55', 2014, NULL),
  ('MINI_HATCH_F56_14_NOW', 'Mini', 'CLUBMAN', 'Cooper/Cooper S F56/F55', 2014, NULL),
  ('MINI_HATCH_F56_14_NOW', 'Mini', 'COOPER', 'Cooper/Cooper S F56/F55', 2014, NULL),
  ('MINI_HATCH_F56_14_NOW', 'Mini', 'COOPER S', 'Cooper/Cooper S F56/F55', 2014, NULL),
  ('MINI_HATCH_R56_01_14', 'Mini', 'HATCH', 'Cooper/Cooper S R50-R56', 2001, 2014),
  ('MINI_HATCH_R56_01_14', 'Mini', 'COOPER', 'Cooper/Cooper S R50-R56', 2001, 2014),
  ('MINI_HATCH_R56_01_14', 'Mini', 'COOPER S', 'Cooper/Cooper S R50-R56', 2001, 2014),
  ('MINI_HATCH_R56_01_14', 'Mini', 'ONE', 'Cooper/Cooper S R50-R56', 2001, 2014),
  ('PORS_CAYENNE_9PA_03_NOW', 'Porsche', 'CAYENNE', '3.0/3.6/4.8 / 3.0D', 2003, NULL),
  ('PORS_MACAN_95B_14_NOW', 'Porsche', 'MACAN', '2.0T / 2.9 V6', 2014, NULL),
  ('PORS_911_997_73_NOW', 'Porsche', '911', 'Carrera 3.4-3.8', 1973, NULL),
  ('PORS_911_997_73_NOW', 'Porsche', 'CARRERA', 'Carrera 3.4-3.8', 1973, NULL),
  ('LAND_DEFENDER_L316_84_16', 'Land Rover', 'DEFENDER', '110/90 2.5Td5 / 2.2 / 2.4 TDCi', 1984, 2016),
  ('LAND_DEFENDER_L663_20_NOW', 'Land Rover', 'DEFENDER', '110/90 2.0D/3.0D (L663)', 2020, NULL),
  ('LAND_DISCOVERY_LJ_89_04', 'Land Rover', 'DISCOVERY', 'Series 1/2 Td5/300Tdi/V8', 1989, 2004),
  ('LAND_DISCOVERY_L319_04_17', 'Land Rover', 'DISCOVERY', '3/4 2.7/3.0 TDV6', 2004, 2017),
  ('LAND_FREELANDER_L314_00_14', 'Land Rover', 'FREELANDER', '2.0 TD4 / 2.2 TD4 / 2.5 V6', 2000, 2014),
  ('LAND_FREELANDER_L314_00_14', 'Land Rover', 'FREELANDER 2', '2.0 TD4 / 2.2 TD4 / 2.5 V6', 2000, 2014),
  ('LAND_RANGEROVER_L538_11_NOW', 'Land Rover', 'RANGE ROVER', 'Evoque 2.0/2.2D', 2011, NULL),
  ('LAND_RANGEROVER_L538_11_NOW', 'Land Rover', 'EVOQUE', 'Evoque 2.0/2.2D', 2011, NULL),
  ('LAND_RANGEROVER_L538_11_NOW', 'Land Rover', 'RANGE ROVER EVOQUE', 'Evoque 2.0/2.2D', 2011, NULL),
  ('LAND_RANGEROVER_L538_11_NOW', 'Land Rover', 'SPORT', 'Evoque 2.0/2.2D', 2011, NULL),
  ('JAGU_XF_X250_08_NOW', 'Jaguar', 'XF', '2.2D / 3.0D / 2.0T', 2008, NULL),
  ('JAGU_EPACE_X540_18_NOW', 'Jaguar', 'E-PACE', '2.0 P250 / D180', 2018, NULL),
  ('JEEP_CHEROKEE_KL_74_NOW', 'Jeep', 'CHEROKEE', '3.2/3.7 V6 (KJ/KK/KL)', 1974, NULL),
  ('JEEP_COMPASS_MK_06_NOW', 'Jeep', 'COMPASS', '2.0/2.4 (MK49/MP)', 2006, NULL),
  ('JEEP_GRANDCHERO_WK2D_11_21', 'Jeep', 'GRAND CHEROKEE', '3.0D V6 CRD (WK2)', 2011, 2021),
  ('JEEP_GRANDCHERO_WK_96_NOW', 'Jeep', 'GRAND CHEROKEE', '3.6/5.7 (WJ/WK/WL)', 1996, NULL),
  ('DODG_JOURNEY_JC_08_18', 'Dodge', 'JOURNEY', '2.4 / 3.6 V6', 2008, 2018),
  ('MAZD_VERISA_DC_04_15', 'Mazda', 'VERISA', '1.3/1.5 (DC)', 2004, 2015),
  ('MAZD_CX7_ER_05_12', 'Mazda', 'CX-7', '2.3T / 2.5 (ER)', 2005, 2012),
  ('MAZD_CX7_ER_05_12', 'Mazda', 'CX7', '2.3T / 2.5 (ER)', 2005, 2012),
  ('MAZD_FAMILIA_BJ_70_17', 'Mazda', 'FAMILIA', '1.3-1.8 (BG/BH/BJ/BF)', 1970, 2017),
  ('MAZD_FAMILIA_BJ_70_17', 'Mazda', 'ASTINA', '1.3-1.8 (BG/BH/BJ/BF)', 1970, 2017),
  ('MAZD_FAMILIA_BJ_70_17', 'Mazda', '323', '1.3-1.8 (BG/BH/BJ/BF)', 1970, 2017),
  ('MAZD_BONGO_SK_82_NOW', 'Mazda', 'BONGO', '1.8/2.0/2.2D/2.5D', 1982, NULL),
  ('MAZD_BONGO_SK_82_NOW', 'Mazda', 'BONGO BRAWNY', '1.8/2.0/2.2D/2.5D', 1982, NULL),
  ('MAZD_BONGO_SK_82_NOW', 'Mazda', 'BONGO FRIENDEE', '1.8/2.0/2.2D/2.5D', 1982, NULL),
  ('MAZD_BONGO_SS_82_NOW', 'Mazda', 'BONGO', '1.8 / 2.0 petrol', 1982, NULL),
  ('MAZD_BONGO_SS_82_NOW', 'Mazda', 'BONGO BRAWNY', '1.8 / 2.0 petrol', 1982, NULL),
  ('MAZD_MPV_LW_91_16', 'Mazda', 'MPV', '2.3/2.5/3.0 (LW/LY)', 1991, 2016),
  ('MAZD_BIANTE_CC_08_18', 'Mazda', 'BIANTE', '2.0 (CC)', 2008, 2018),
  ('MAZD_MX5_NB_89_15', 'Mazda', 'ROADSTER', '1.6/1.8/2.0 (NA/NB/NC)', 1989, 2015),
  ('MAZD_MX5_NB_89_15', 'Mazda', 'EUNOS', '1.6/1.8/2.0 (NA/NB/NC)', 1989, 2015),
  ('MAZD_MX5_NB_89_15', 'Mazda', 'EUNOS ROADSTER', '1.6/1.8/2.0 (NA/NB/NC)', 1989, 2015),
  ('MAZD_MX5_NB_89_15', 'Mazda', 'MX5', '1.6/1.8/2.0 (NA/NB/NC)', 1989, 2015),
  ('MAZD_MX5_NB_89_15', 'Mazda', 'MX-5', '1.6/1.8/2.0 (NA/NB/NC)', 1989, 2015),
  ('MAZD_323_BA_77_04', 'Mazda', '323', '1.5-1.8 (BF/BG/BA)', 1977, 2004),
  ('MAZD_DEMIO_DW_96_01', 'Mazda', 'DEMIO', '1.3/1.5 (DW)', 1996, 2001),
  ('MAZD_TRIBUTE_EP_00_08', 'Mazda', 'TRIBUTE', '2.0/3.0', 2000, 2008),
  ('MAZD_EUNOS_EUN_88_06', 'Mazda', 'EUNOS', '800/500/Cosmo', 1988, 2006),
  ('VOLK_TOUAREG_7L_03_NOW', 'Volkswagen', 'TOUAREG', '3.0 TDI V6', 2003, NULL),
  ('VOLK_TOUAREG_7L3_03_18', 'Volkswagen', 'TOUAREG', '3.6 FSI / 4.2', 2003, 2018),
  ('VOLK_BEETLE_5C_97_19', 'Volkswagen', 'BEETLE', '1.4TSI / 2.0 / 1.6', 1997, 2019),
  ('VOLK_BEETLE_5C_97_19', 'Volkswagen', 'NEW BEETLE', '1.4TSI / 2.0 / 1.6', 1997, 2019),
  ('VOLK_TRANSPORTE_T6_03_NOW', 'Volkswagen', 'T6', 'T5/T6 2.0 TDI', 2003, NULL),
  ('VOLK_TRANSPORTE_T6_03_NOW', 'Volkswagen', 'T5', 'T5/T6 2.0 TDI', 2003, NULL),
  ('VOLK_TRANSPORTE_T6_03_NOW', 'Volkswagen', 'TRANSPORTER', 'T5/T6 2.0 TDI', 2003, NULL),
  ('VOLK_TRANSPORTE_T6_03_NOW', 'Volkswagen', 'CARAVELLE', 'T5/T6 2.0 TDI', 2003, NULL),
  ('VOLK_TRANSPORTE_T6_03_NOW', 'Volkswagen', 'MULTIVAN', 'T5/T6 2.0 TDI', 2003, NULL),
  ('VOLK_TRANSPORTE_T6_03_NOW', 'Volkswagen', 'T6.1', 'T5/T6 2.0 TDI', 2003, NULL),
  ('VOLK_CADDY_2K_04_NOW', 'Volkswagen', 'CADDY', '1.2 TSI / 1.4 TSI', 2004, NULL),
  ('VOLK_CADDY_2KD_04_NOW', 'Volkswagen', 'CADDY', '1.6 / 2.0 TDI', 2004, NULL),
  ('VOLK_CRAFTER_2E_07_NOW', 'Volkswagen', 'CRAFTER', '2.0 TDI', 2007, NULL),
  ('VOLK_GOLF_MK3_82_03', 'Volkswagen', 'GOLF', 'Mk2/Mk3/Mk4 1.6-2.0 8v/16v', 1982, 2003),
  ('VOLK_GOLF_MK3_82_03', 'Volkswagen', 'GTI', 'Mk2/Mk3/Mk4 1.6-2.0 8v/16v', 1982, 2003),
  ('VOLK_GOLF_MK3_82_03', 'Volkswagen', 'GOLF GTI', 'Mk2/Mk3/Mk4 1.6-2.0 8v/16v', 1982, 2003),
  ('VOLK_GOLF_MK3_82_03', 'Volkswagen', 'JETTA', 'Mk2/Mk3/Mk4 1.6-2.0 8v/16v', 1982, 2003),
  ('VOLK_GOLF_MK3_82_03', 'Volkswagen', 'VENTO', 'Mk2/Mk3/Mk4 1.6-2.0 8v/16v', 1982, 2003),
  ('AUDI_A3_8L_97_NOW', 'Audi', 'A3', '1.8T / 1.4 TFSI / 2.0', 1997, NULL),
  ('AUDI_A3_8L_97_NOW', 'Audi', 'A3 SPORTBACK', '1.8T / 1.4 TFSI / 2.0', 1997, NULL),
  ('AUDI_A3_8L_97_NOW', 'Audi', 'S3', '1.8T / 1.4 TFSI / 2.0', 1997, NULL),
  ('AUDI_A4_B6_95_07', 'Audi', 'A4', '1.8T / 2.0 / 2.4 / 3.0 (B5-B7)', 1995, 2007),
  ('AUDI_A4_B6_95_07', 'Audi', 'A4 AVANT', '1.8T / 2.0 / 2.4 / 3.0 (B5-B7)', 1995, 2007),
  ('AUDI_A4_B6_95_07', 'Audi', 'S4', '1.8T / 2.0 / 2.4 / 3.0 (B5-B7)', 1995, 2007),
  ('AUDI_A6_C7_93_NOW', 'Audi', 'A6', '2.0T / 2.8 / 3.0 TFSI', 1993, NULL),
  ('AUDI_A6_C7_93_NOW', 'Audi', 'A6 AVANT', '2.0T / 2.8 / 3.0 TFSI', 1993, NULL),
  ('AUDI_A6_C7_93_NOW', 'Audi', 'ALLROAD', '2.0T / 2.8 / 3.0 TFSI', 1993, NULL),
  ('AUDI_A6_C7D_04_NOW', 'Audi', 'A6', '3.0 TDI', 2004, NULL),
  ('AUDI_A6_C7D_04_NOW', 'Audi', 'A6 AVANT', '3.0 TDI', 2004, NULL),
  ('AUDI_Q7_4M_06_NOW', 'Audi', 'Q7', '3.0 TDI / 3.0 TFSI', 2006, NULL),
  ('AUDI_A1_8X_10_NOW', 'Audi', 'A1', '1.4 TFSI / 1.0 TFSI', 2010, NULL),
  ('AUDI_A1_8X_10_NOW', 'Audi', 'A1 SPORTBACK', '1.4 TFSI / 1.0 TFSI', 2010, NULL),
  ('AUDI_Q2_GA_16_NOW', 'Audi', 'Q2', '1.0/1.4/2.0 TFSI', 2016, NULL),
  ('AUDI_Q8_4M8_18_NOW', 'Audi', 'Q8', '3.0 TFSI/TDI', 2018, NULL),
  ('AUDI_Q8_4M8_18_NOW', 'Audi', 'RS Q8', '3.0 TFSI/TDI', 2018, NULL),
  ('AUDI_Q8_4M8_18_NOW', 'Audi', 'SQ8', '3.0 TFSI/TDI', 2018, NULL),
  ('SKOD_KODIAQ_NS_17_NOW', 'Skoda', 'KODIAQ', '1.4/2.0 TSI / 2.0 TDI', 2017, NULL),
  ('SKOD_SUPERB_3V_03_NOW', 'Skoda', 'SUPERB', '1.8/2.0 TSI / 2.0 TDI', 2003, NULL),
  ('SKOD_KAROQ_NU_18_NOW', 'Skoda', 'KAROQ', '1.5 TSI evo', 2018, NULL),
  ('SKOD_KAMIQ_NW_20_NOW', 'Skoda', 'KAMIQ', '1.0/1.5 TSI', 2020, NULL),
  ('CUPR_FORMENTOR_KM_21_NOW', 'Cupra', 'FORMENTOR', '2.0 TSI 4Drive', 2021, NULL),
  ('MG_3_SZP1_14_NOW', 'MG', '3', '1.5', 2014, NULL),
  ('MG_3_SZP1_14_NOW', 'MG', 'MG3', '1.5', 2014, NULL),
  ('MG_4_EH32_22_NOW', 'MG', '4', 'EV 51-77kWh', 2022, NULL),
  ('MG_4_EH32_22_NOW', 'MG', 'MG4', 'EV 51-77kWh', 2022, NULL),
  ('HAVA_H6_B01_17_NOW', 'Haval', 'H6', '2.0T / 1.5T / hybrid', 2017, NULL),
  ('HAVA_JOLION_JL_21_NOW', 'Haval', 'JOLION', '1.5T / hybrid', 2021, NULL),
  ('HAVA_H2_H2_16_21', 'Haval', 'H2', '1.5T', 2016, 2021),
  ('GWM_CANNON_P01_20_NOW', 'GWM', 'GWM CANNON', '2.0D / 2.0T', 2020, NULL),
  ('GWM_CANNON_P01_20_NOW', 'GWM', 'CANNON', '2.0D / 2.0T', 2020, NULL),
  ('GWM_ORA_R1_22_NOW', 'GWM', 'ORA', 'BEV 48kWh', 2022, NULL),
  ('GREA_V240STEED_V240_09_21', 'Great Wall', 'V240', '2.4P / 2.0D', 2009, 2021),
  ('GREA_V240STEED_V240_09_21', 'Great Wall', 'STEED', '2.4P / 2.0D', 2009, 2021),
  ('GREA_V240STEED_V240_09_21', 'Great Wall', 'V200', '2.4P / 2.0D', 2009, 2021),
  ('LDV_G10_SV81_15_NOW', 'LDV', 'G10', '1.9/2.0D / 2.0 petrol', 2015, NULL),
  ('LDV_V80_V80_12_NOW', 'LDV', 'V80', '2.5D', 2012, NULL),
  ('LDV_DELIVER9_EV90_21_NOW', 'LDV', 'DELIVER 9', '2.0D', 2021, NULL),
  ('FOTO_TUNLAND_P201_12_NOW', 'Foton', 'TUNLAND', '2.8D Cummins', 2012, NULL),
  ('OMOD_C5_T19_24_NOW', 'Omoda', 'C5', '1.5T', 2024, NULL),
  ('PEUG_307_T5_01_08', 'Peugeot', '307', '1.6/2.0', 2001, 2008),
  ('PEUG_207_WA_06_13', 'Peugeot', '207', '1.4/1.6', 2006, 2013),
  ('PEUG_206_2_98_09', 'Peugeot', '206', '1.4/1.6', 1998, 2009),
  ('CITR_C4_B7_04_NOW', 'Citroen', 'C4', '1.6 / 1.2 PureTech', 2004, NULL),
  ('HYUN_SONATA_NF_96_18', 'Hyundai', 'SONATA', '2.0/2.4/3.3', 1996, 2018),
  ('HYUN_SONATA_NF_96_18', 'Hyundai', 'I45', '2.0/2.4/3.3', 1996, 2018),
  ('KIA_RIO_JB_00_11', 'Kia', 'RIO', '1.4/1.6 (DC/JB)', 2000, 2011),
  ('ISUZ_BIGHORN_UBS_81_02', 'Isuzu', 'BIGHORN', '3.1D / 3.0D (UBS)', 1981, 2002),
  ('ISUZ_BIGHORN_UBS_81_02', 'Isuzu', 'TROOPER', '3.1D / 3.0D (UBS)', 1981, 2002),
  ('TOYO_HILUX_LN106_83_97', 'Toyota', 'HILUX', '2.4/2.8/3.0 D, 2.0-3.0 petrol (LN/RN/YN)', 1983, 1997),
  ('TOYO_HILUX_LN106_83_97', 'Toyota', 'HILUX SURF', '2.4/2.8/3.0 D, 2.0-3.0 petrol (LN/RN/YN)', 1983, 1997),
  ('TOYO_HILUX_LN106_83_97', 'Toyota', '4RUNNER', '2.4/2.8/3.0 D, 2.0-3.0 petrol (LN/RN/YN)', 1983, 1997),
  ('TOYO_COROLLA_AE101_83_99', 'Toyota', 'COROLLA', '1.3-1.8 (AE80-AE101)', 1983, 1999),
  ('TOYO_COROLLA_AE101_83_99', 'Toyota', 'COROLLA FIELDER', '1.3-1.8 (AE80-AE101)', 1983, 1999),
  ('TOYO_COROLLA_AE101_83_99', 'Toyota', 'SPRINTER', '1.3-1.8 (AE80-AE101)', 1983, 1999),
  ('TOYO_COROLLA_AE101_83_99', 'Toyota', 'LEVIN', '1.3-1.8 (AE80-AE101)', 1983, 1999),
  ('TOYO_RAV4_SXA10_94_00', 'Toyota', 'RAV4', '2.0 (SXA10/11)', 1994, 2000),
  ('TOYO_RAV4_SXA10_94_00', 'Toyota', 'RAV 4', '2.0 (SXA10/11)', 1994, 2000),
  ('TOYO_CAMRY_SXV20_82_00', 'Toyota', 'CAMRY', '2.2/2.4/3.0 (SV21-SXV20)', 1982, 2000),
  ('TOYO_CAMRY_SXV20_82_00', 'Toyota', 'VISTA', '2.2/2.4/3.0 (SV21-SXV20)', 1982, 2000),
  ('TOYO_CAMRY_SXV20_82_00', 'Toyota', 'SCEPTER', '2.2/2.4/3.0 (SV21-SXV20)', 1982, 2000),
  ('TOYO_HIACE_H100_82_96', 'Toyota', 'HIACE', '2.4/2.8/3.0 D, 2.0-2.7 petrol (H100)', 1982, 1996),
  ('TOYO_HIACE_H100_82_96', 'Toyota', 'HIACE REGIUS', '2.4/2.8/3.0 D, 2.0-2.7 petrol (H100)', 1982, 1996),
  ('TOYO_ALPHARD_ANH10_02_08', 'Toyota', 'ALPHARD', '2.4 / 3.0 V6 (ANH10)', 2002, 2008),
  ('HOND_CIVIC_EK_79_05', 'Honda', 'CIVIC', '1.3-1.7 SOHC (EF-EU)', 1979, 2005),
  ('HOND_CIVIC_EK_79_05', 'Honda', 'CIVIC FERIO', '1.3-1.7 SOHC (EF-EU)', 1979, 2005),
  ('HOND_CIVIC_EK_79_05', 'Honda', 'CIVIC VTI', '1.3-1.7 SOHC (EF-EU)', 1979, 2005),
  ('HOND_CIVIC_FD_05_NOW', 'Honda', 'CIVIC', '1.8 R18A/2.0 K20 (FD/FK/FB)', 2005, NULL),
  ('HOND_CIVIC_FC_16_NOW', 'Honda', 'CIVIC', '1.5T (FC)', 2016, NULL),
  ('HOND_JAZZ_GE_93_NOW', 'Honda', 'JAZZ', '1.3/1.5 (GD/GE/GK)', 1993, NULL),
  ('HOND_JAZZ_GE_93_NOW', 'Honda', 'FIT', '1.3/1.5 (GD/GE/GK)', 1993, NULL),
  ('HOND_JAZZ_GE_93_NOW', 'Honda', 'LOGO', '1.3/1.5 (GD/GE/GK)', 1993, NULL),
  ('HOND_STREAM_RN_00_14', 'Honda', 'STREAM', '1.7/2.0 (RN)', 2000, 2014),
  ('MITS_OUTLANDER_CU_02_06', 'Mitsubishi', 'OUTLANDER', '2.4 (CU 4G69)', 2002, 2006),
  ('MITS_LANCER_CS_76_18', 'Mitsubishi', 'LANCER', '1.5-2.0 4G (CK/CS/CY)', 1976, 2018),
  ('MITS_LANCER_CS_76_18', 'Mitsubishi', 'LANCER EVOLUTION', '1.5-2.0 4G (CK/CS/CY)', 1976, 2018),
  ('MITS_LANCER_CS_76_18', 'Mitsubishi', 'MIRAGE', '1.5-2.0 4G (CK/CS/CY)', 1976, 2018),
  ('MITS_PAJERO_V20_82_96', 'Mitsubishi', 'PAJERO', '2.5D/2.8D/3.0 V6 (L040/V20)', 1982, 1996),
  ('MITS_PAJERO_V20_82_96', 'Mitsubishi', 'MONTERO', '2.5D/2.8D/3.0 V6 (L040/V20)', 1982, 1996),
  ('HOND_CRV_RD1_95_97', 'Honda', 'CRV', '2.0 (RD1) 1995-97', 1995, 1997),
  ('HOND_CRV_RD1_95_97', 'Honda', 'CR-V', '2.0 (RD1) 1995-97', 1995, 1997),
  ('HOND_CRV_RS_22_NOW', 'Honda', 'CRV', '1.5T / 2.0 e:HEV (RS)', 2022, NULL),
  ('HOND_CRV_RS_22_NOW', 'Honda', 'CR-V', '1.5T / 2.0 e:HEV (RS)', 2022, NULL),
  ('HOND_ODYSSEY_RB_94_23', 'Honda', 'ODYSSEY', '2.4 (RB/RC/RL)', 1994, 2023),
  ('HOND_ODYSSEY_RB_94_23', 'Honda', 'ODYSSEY ABSOLUTE', '2.4 (RB/RC/RL)', 1994, 2023),
  ('HOND_ACCORD_CP_80_16', 'Honda', 'ACCORD', '2.0/2.4 (CL/CM/CP/CR)', 1980, 2016),
  ('HOND_ACCORD_CP_80_16', 'Honda', 'ACCORD EURO', '2.0/2.4 (CL/CM/CP/CR)', 1980, 2016),
  ('HOND_ACCORD_CP_80_16', 'Honda', 'ACCORD HYBRID', '2.0/2.4 (CL/CM/CP/CR)', 1980, 2016),
  ('HOND_INTEGRA_DC_85_08', 'Honda', 'INTEGRA', '1.8/2.0 (DC/DB/DA)', 1985, 2008),
  ('HOND_CITY_GM_82_19', 'Honda', 'CITY', '1.3/1.5 (GM/GA/GD)', 1982, 2019),
  ('HOND_PRELUDE_BB_79_01', 'Honda', 'PRELUDE', '2.0/2.2/2.3', 1979, 2001),
  ('HOND_STEPWGN_RK_96_22', 'Honda', 'STEPWGN', '2.0 (RF/RG/RK)', 1996, 2022),
  ('HOND_STEPWGN_RK_96_22', 'Honda', 'STEP WGN', '2.0 (RF/RG/RK)', 1996, 2022),
  ('NISS_NOTE_E12_04_NOW', 'Nissan', 'NOTE', '1.2 e-Power / 1.5 (E11/E12/E13)', 2004, NULL),
  ('NISS_NOTE_E12_04_NOW', 'Nissan', 'KICKS', '1.2 e-Power / 1.5 (E11/E12/E13)', 2004, NULL),
  ('NISS_NOTE_E12_04_NOW', 'Nissan', 'E-POWER', '1.2 e-Power / 1.5 (E11/E12/E13)', 2004, NULL),
  ('NISS_CUBE_Z11_98_20', 'Nissan', 'CUBE', '1.5 (Z10/Z11/Z12)', 1998, 2020),
  ('NISS_CUBE_Z11_98_20', 'Nissan', 'CUBIC', '1.5 (Z10/Z11/Z12)', 1998, 2020),
  ('NISS_JUKE_F15_10_25', 'Nissan', 'JUKE', '1.5/1.6 (F15/F16)', 2010, 2025),
  ('NISS_LATIO_N17_05_17', 'Nissan', 'LATIO', '1.2/1.5', 2005, 2017),
  ('NISS_LATIO_N17_05_17', 'Nissan', 'TIIDA', '1.2/1.5', 2005, 2017),
  ('NISS_AD_Y12_94_23', 'Nissan', 'AD', '1.5 (Y12)', 1994, 2023),
  ('NISS_AD_Y12_94_23', 'Nissan', 'AD EXPERT', '1.5 (Y12)', 1994, 2023),
  ('NISS_AD_Y12_94_23', 'Nissan', 'AD WAGON', '1.5 (Y12)', 1994, 2023),
  ('NISS_KICKS_P15_20_25', 'Nissan', 'KICKS', '1.2 e-Power', 2020, 2025),
  ('NISS_MISTRAL_R20M_94_99', 'Nissan', 'MISTRAL', '2.7TD (R20)', 1994, 1999),
  ('NISS_ENV200_ENV200_14_22', 'Nissan', 'E-NV200', 'BEV', 2014, 2022),
  ('LAND_RANGEROVER_L322_72_NOW', 'Land Rover', 'RANGE ROVER', '3.0D V6 / 4.4 V8 TDV8 / 5.0', 1972, NULL),
  ('LAND_RANGEROVER_L322_72_NOW', 'Land Rover', 'RANGE ROVER SPORT', '3.0D V6 / 4.4 V8 TDV8 / 5.0', 1972, NULL),
  ('LAND_RANGEROVER_L322_72_NOW', 'Land Rover', 'SPORT', '3.0D V6 / 4.4 V8 TDV8 / 5.0', 1972, NULL),
  ('LAND_RANGEROVER_L322_72_NOW', 'Land Rover', 'VOGUE', '3.0D V6 / 4.4 V8 TDV8 / 5.0', 1972, NULL),
  ('GREA_GWMCANNON_P01_20_24', 'Great Wall', 'GWM CANNON', '2.0D', 2020, 2024),
  ('GREA_GWMCANNON_P01_20_24', 'Great Wall', 'CANNON', '2.0D', 2020, 2024),
  ('JEEP_WRANGLER_JK_85_NOW', 'Jeep', 'WRANGLER', '3.6 V6 / 2.0T / 2.8 CRD', 1985, NULL),
  ('JEEP_RENEGADE_BU_15_NOW', 'Jeep', 'RENEGADE', '1.4T / 2.4', 2015, NULL),
  ('LEXU_NX_AGZ10_14_NOW', 'Lexus', 'NX', 'NX200t/300h/350h/450h+', 2014, NULL),
  ('LEXU_NX_AGZ10_14_NOW', 'Lexus', 'NX300H', 'NX200t/300h/350h/450h+', 2014, NULL),
  ('LEXU_NX_AGZ10_14_NOW', 'Lexus', 'NX200T', 'NX200t/300h/350h/450h+', 2014, NULL),
  ('LEXU_NX_AGZ10_14_NOW', 'Lexus', 'NX350H', 'NX200t/300h/350h/450h+', 2014, NULL),
  ('LEXU_RX_AL10_05_NOW', 'Lexus', 'RX', 'RX350/RX450h/RX500h', 2005, NULL),
  ('LEXU_RX_AL10_05_NOW', 'Lexus', 'RX350', 'RX350/RX450h/RX500h', 2005, NULL),
  ('LEXU_RX_AL10_05_NOW', 'Lexus', 'RX450H', 'RX350/RX450h/RX500h', 2005, NULL),
  ('LEXU_RX_AL10_05_NOW', 'Lexus', 'RX350H', 'RX350/RX450h/RX500h', 2005, NULL),
  ('LEXU_RX_AL10_05_NOW', 'Lexus', 'RX500H', 'RX350/RX450h/RX500h', 2005, NULL),
  ('LEXU_LS460_USF40_06_17', 'Lexus', 'LS460', '4.6 V8 / LS600h', 2006, 2017),
  ('LEXU_LS460_USF40_06_17', 'Lexus', 'LS600H', '4.6 V8 / LS600h', 2006, 2017),
  ('LEXU_LS460_USF40_06_17', 'Lexus', 'LS', '4.6 V8 / LS600h', 2006, 2017),
  ('LEXU_LX_J300_08_NOW', 'Lexus', 'LX', '3.3D / 4.6 / 5.7', 2008, NULL),
  ('LEXU_LX_J300_08_NOW', 'Lexus', 'LX500D', '3.3D / 4.6 / 5.7', 2008, NULL),
  ('LEXU_LX_J300_08_NOW', 'Lexus', 'LX570', '3.3D / 4.6 / 5.7', 2008, NULL),
  ('VOLK_PASSAT_B7_77_NOW', 'Volkswagen', 'PASSAT', '1.8T / 2.0 TSI / 2.0 TDI / 3.6 V6', 1977, NULL),
  ('VOLK_EOS_1F_06_14', 'Volkswagen', 'EOS', '2.0 TFSI / 3.2 V6', 2006, 2014),
  ('VOLK_TOURAN_1T_03_22', 'Volkswagen', 'TOURAN', '1.4 TSI / 2.0 TDI', 2003, 2022),
  ('VOLK_JETTA_1K_05_NOW', 'Volkswagen', 'JETTA', '1.4TSI / 2.0 FSI', 2005, NULL),
  ('VOLK_AMAROK_2H3_17_NOW', 'Volkswagen', 'AMAROK', '3.0 TDI V6 (2H)', 2017, NULL),
  ('SKOD_FABIA_5J_00_22', 'Skoda', 'FABIA', '1.2 TSI / 1.4 / 1.6', 2000, 2022),
  ('SKOD_SCALA_NW1_19_NOW', 'Skoda', 'SCALA', '1.0/1.5 TSI', 2019, NULL),
  ('AUDI_TT_8N_99_NOW', 'Audi', 'TT', '1.8T / 2.0 TFSI / 3.2 V6', 1999, NULL),
  ('AUDI_S4_B8_94_NOW', 'Audi', 'S4', '3.0 TFSI / 4.2', 1994, NULL),
  ('AUDI_S4_B8_94_NOW', 'Audi', 'S5', '3.0 TFSI / 4.2', 1994, NULL),
  ('AUDI_S4_B8_94_NOW', 'Audi', 'RS4', '3.0 TFSI / 4.2', 1994, NULL),
  ('AUDI_S4_B8_94_NOW', 'Audi', 'RS6', '3.0 TFSI / 4.2', 1994, NULL),
  ('AUDI_S4_B8_94_NOW', 'Audi', 'RS5', '3.0 TFSI / 4.2', 1994, NULL),
  ('AUDI_S4_B8_94_NOW', 'Audi', 'A7', '3.0 TFSI / 4.2', 1994, NULL),
  ('AUDI_S4_B8_94_NOW', 'Audi', 'S6', '3.0 TFSI / 4.2', 1994, NULL),
  ('AUDI_A5_8T_07_NOW', 'Audi', 'A5', '2.0 TFSI / 3.0 TFSI', 2007, NULL),
  ('AUDI_A5_8T_07_NOW', 'Audi', 'S5', '2.0 TFSI / 3.0 TFSI', 2007, NULL),
  ('AUDI_A5_8T_07_NOW', 'Audi', 'A5 SPORTBACK', '2.0 TFSI / 3.0 TFSI', 2007, NULL),
  ('AUDI_A7_4G_10_22', 'Audi', 'A7', '3.0 TFSI/TDI', 2010, 2022),
  ('BMW_3SERIES_F30D_99_NOW', 'BMW', '320D', '320d/318d (E46/E90/F30/G20)', 1999, NULL),
  ('BMW_3SERIES_F30D_99_NOW', 'BMW', '318D', '320d/318d (E46/E90/F30/G20)', 1999, NULL),
  ('BMW_3SERIES_F30D_99_NOW', 'BMW', '330D', '320d/318d (E46/E90/F30/G20)', 1999, NULL),
  ('BMW_3SERIES_F30D_99_NOW', 'BMW', '3 SERIES', '320d/318d (E46/E90/F30/G20)', 1999, NULL),
  ('BMW_X3_E83_04_NOW', 'BMW', 'X3', '2.0/3.0 (E83/F25/G01)', 2004, NULL),
  ('BMW_X4_F26_14_24', 'BMW', 'X4', 'xDrive20d/30i', 2014, 2024),
  ('BMW_X6_E71_07_NOW', 'BMW', 'X6', 'xDrive30d/40i', 2007, NULL),
  ('BMW_4SERIES_F32_13_NOW', 'BMW', '4 SERIES', '420i/430i', 2013, NULL),
  ('BMW_5SERIES_G30_77_NOW', 'BMW', '5 SERIES', '520d/530d/530i/M5', 1977, NULL),
  ('BMW_5SERIES_G30_77_NOW', 'BMW', '520D', '520d/530d/530i/M5', 1977, NULL),
  ('BMW_5SERIES_G30_77_NOW', 'BMW', '528I', '520d/530d/530i/M5', 1977, NULL),
  ('BMW_5SERIES_G30_77_NOW', 'BMW', '523I', '520d/530d/530i/M5', 1977, NULL),
  ('BMW_5SERIES_G30_77_NOW', 'BMW', '540I', '520d/530d/530i/M5', 1977, NULL),
  ('BMW_5SERIES_G30_77_NOW', 'BMW', '530D', '520d/530d/530i/M5', 1977, NULL),
  ('BMW_135I_E82_07_21', 'BMW', '135I', 'N54/N55 3.0T', 2007, 2021),
  ('BMW_135I_E82_07_21', 'BMW', 'M135I', 'N54/N55 3.0T', 2007, 2021),
  ('BMW_135I_E82_07_21', 'BMW', 'M140I', 'N54/N55 3.0T', 2007, 2021),
  ('BMW_M3_E46_86_NOW', 'BMW', 'M3', 'S54/S65/S55', 1986, NULL),
  ('BMW_M3_E46_86_NOW', 'BMW', 'M4', 'S54/S65/S55', 1986, NULL),
  ('BMW_M3_E46_86_NOW', 'BMW', 'M2', 'S54/S65/S55', 1986, NULL),
  ('BMW_528I_E39_77_16', 'BMW', '528I', '2.8/2.0T/3.0', 1977, 2016),
  ('BMW_528I_E39_77_16', 'BMW', '535I', '2.8/2.0T/3.0', 1977, 2016),
  ('BMW_528I_E39_77_16', 'BMW', '540I', '2.8/2.0T/3.0', 1977, 2016),
  ('BMW_318TI_E36C_94_05', 'BMW', '318TI', '1.8/1.9 (E36 compact)', 1994, 2005),
  ('BMW_318TI_E36C_94_05', 'BMW', '316TI', '1.8/1.9 (E36 compact)', 1994, 2005),
  ('BMW_318TI_E36C_94_05', 'BMW', '316I', '1.8/1.9 (E36 compact)', 1994, 2005),
  ('MAZD_MAZDA2_DY_02_07', 'Mazda', 'MAZDA2', '1.5 (DY)', 2002, 2007),
  ('MAZD_MAZDA2_DY_02_07', 'Mazda', 'DEMIO', '1.5 (DY)', 2002, 2007),
  ('MAZD_MAZDA2_DY_02_07', 'Mazda', '2', '1.5 (DY)', 2002, 2007),
  ('MAZD_PREMACY_CP_99_10', 'Mazda', 'PREMACY', '1.8/2.0 (CP)', 1999, 2010),
  ('MAZD_CX9_TB_07_NOW', 'Mazda', 'CX-9', '3.7 V6 / 2.5T (TB/TC)', 2007, NULL),
  ('MAZD_CX9_TB_07_NOW', 'Mazda', 'CX9', '3.7 V6 / 2.5T (TB/TC)', 2007, NULL),
  ('MAZD_B2500_UN_96_06', 'Mazda', 'B2500', '2.5D (UN)', 1996, 2006),
  ('MAZD_B2500_UN_96_06', 'Mazda', 'B2600', '2.5D (UN)', 1996, 2006),
  ('MAZD_B2500_UN_96_06', 'Mazda', 'BRAVO', '2.5D (UN)', 1996, 2006),
  ('MAZD_CX80_KL_24_NOW', 'Mazda', 'CX-80', '3.3 turbo diesel / PHEV', 2024, NULL),
  ('MAZD_CX80_KL_24_NOW', 'Mazda', 'CX80', '3.3 turbo diesel / PHEV', 2024, NULL),
  ('MAZD_E2000_SR_84_11', 'Mazda', 'E2000', '2.0 / 2.2D van', 1984, 2011),
  ('MAZD_E2000_SR_84_11', 'Mazda', 'E2200', '2.0 / 2.2D van', 1984, 2011),
  ('MAZD_E2000_SR_84_11', 'Mazda', 'E1800', '2.0 / 2.2D van', 1984, 2011),
  ('MAZD_E2000_SR_84_11', 'Mazda', 'TITAN', '2.0 / 2.2D van', 1984, 2011),
  ('HYUN_ELANTRA_MD_00_NOW', 'Hyundai', 'ELANTRA', '1.8/2.0 (XD/HD/MD/AD)', 2000, NULL),
  ('HYUN_ELANTRA_MD_00_NOW', 'Hyundai', 'LANTRA', '1.8/2.0 (XD/HD/MD/AD)', 2000, NULL),
  ('HYUN_ACCENT_RB_94_20', 'Hyundai', 'ACCENT', '1.4/1.6 (LC/MC/RB/HC)', 1994, 2020),
  ('HYUN_ACCENT_RB_94_20', 'Hyundai', 'EXCEL', '1.4/1.6 (LC/MC/RB/HC)', 1994, 2020),
  ('HYUN_SANTAFE_CM_00_12', 'Hyundai', 'SANTA FE', '2.2D CRDi (SM/CM)', 2000, 2012),
  ('HYUN_PALISADE_LX2_20_NOW', 'Hyundai', 'PALISADE', '2.2D / 3.8 V6', 2020, NULL),
  ('HYUN_VELOSTER_FS_11_21', 'Hyundai', 'VELOSTER', '1.6 / 1.6T', 2011, 2021),
  ('HYUN_TERRACAN_HP_02_07', 'Hyundai', 'TERRACAN', '2.9 CRDi / 3.5 V6', 2002, 2007),
  ('HYUN_TB_TB_02_11', 'Hyundai', 'TB', 'Getz 1.3/1.4/1.6', 2002, 2011),
  ('HYUN_TB_TB_02_11', 'Hyundai', 'GETZ', 'Getz 1.3/1.4/1.6', 2002, 2011),
  ('KIA_CARNIVAL_VQ_00_NOW', 'Kia', 'CARNIVAL', '2.5 V6 / 2.9D / 2.2D', 2000, NULL),
  ('KIA_SORENTO_BL_03_NOW', 'Kia', 'SORENTO', '2.2D / 2.4 / 3.3 V6', 2003, NULL),
  ('KIA_OPTIMA_TF_01_20', 'Kia', 'OPTIMA', '2.4 / 2.0T', 2001, 2020),
  ('KIA_TASMAN_TK_25_NOW', 'Kia', 'TASMAN', '2.2D', 2025, NULL),
  ('KIA_PICANTO_BA_05_16', 'Kia', 'PICANTO', '1.0/1.2', 2005, 2016),
  ('FORD_TRANSIT_VM_68_NOW', 'Ford', 'TRANSIT', '2.0 EcoBlue / 2.2 / 2.4 TDCi', 1968, NULL),
  ('FORD_TRANSIT_VM_68_NOW', 'Ford', 'TRANSIT CUSTOM', '2.0 EcoBlue / 2.2 / 2.4 TDCi', 1968, NULL),
  ('FORD_FESTIVA_WB_90_15', 'Ford', 'FESTIVA', '1.3 (WA/WB/WD)', 1990, 2015),
  ('FORD_ECONOVAN_SR_81_07', 'Ford', 'ECONOVAN', '1.8/2.0/2.2D van', 1981, 2007),
  ('HOLD_CRUZE_JH_02_20', 'Holden', 'CRUZE', '1.4T/1.8/1.6 (JG/JH)', 2002, 2020),
  ('HOLD_EPICA_EP_07_12', 'Holden', 'EPICA', '2.0/2.5 (EP)', 2007, 2012),
  ('HOLD_ADVENTRA_VY_03_07', 'Holden', 'ADVENTRA', '5.7 LS1 / 3.6', 2003, 2007),
  ('HOLD_VECTRA_ZC_95_07', 'Holden', 'VECTRA', '2.2/3.2', 1995, 2007),
  ('HOLD_VIVA_JF_05_10', 'Holden', 'VIVA', '1.8', 2005, 2010),
  ('MITS_380_DB_05_08', 'Mitsubishi', '380', '3.8 V6 (DB)', 2005, 2008),
  ('MITS_MIRAGE_A03_12_20', 'Mitsubishi', 'MIRAGE', '1.2/1.5', 2012, 2020),
  ('RENA_TRAFIC_X82_90_NOW', 'Renault', 'TRAFIC', '1.6/2.0 dCi', 1990, NULL),
  ('RENA_MASTER_X62_96_NOW', 'Renault', 'MASTER', '2.3 dCi', 1996, NULL),
  ('RENA_CAPTUR_J87_14_NOW', 'Renault', 'CAPTUR', '0.9/1.2 TCe', 2014, NULL),
  ('DAIH_HIJET_S200_84_NOW', 'Daihatsu', 'HIJET', '0.66 kei truck/van', 1984, NULL),
  ('DAIH_HIJET_S200_84_NOW', 'Daihatsu', 'ATRAI', '0.66 kei truck/van', 1984, NULL),
  ('VOLV_V40_M_97_19', 'Volvo', 'V40', '1.6/2.0 / T4/T5 / D2', 1997, 2019),
  ('VOLV_S60_FS_00_18', 'Volvo', 'S60', '1.6T / 2.4 / T5', 2000, 2018),
  ('VOLV_S60_FS_00_18', 'Volvo', 'V60', '1.6T / 2.4 / T5', 2000, 2018),
  ('VOLV_V50_MW_04_12', 'Volvo', 'V50', '2.4/2.5', 2004, 2012),
  ('VOLV_V50_MW_04_12', 'Volvo', 'S40', '2.4/2.5', 2004, 2012),
  ('VOLV_V50_MW_04_12', 'Volvo', 'C30', '2.4/2.5', 2004, 2012),
  ('VOLV_V50_MW_04_12', 'Volvo', 'V70', '2.4/2.5', 2004, 2012),
  ('VOLV_V50_MW_04_12', 'Volvo', 'XC70', '2.4/2.5', 2004, 2012),
  ('VOLV_V50_MW_04_12', 'Volvo', 'XC90', '2.4/2.5', 2004, 2012),
  ('VOLV_XC90_C_03_NOW', 'Volvo', 'XC90', 'D5/T6/T5', 2003, NULL),
  ('MERC_GLB_X247_20_NOW', 'Mercedes-Benz', 'GLB', '1.3/2.0 turbo', 2020, NULL),
  ('MERC_GLB_X247_20_NOW', 'Mercedes-Benz', 'GLB-CLASS', '1.3/2.0 turbo', 2020, NULL),
  ('MERC_GCLASS_W463_90_NOW', 'Mercedes-Benz', 'G-CLASS', 'G350d/G450d / petrol', 1990, NULL),
  ('MERC_GCLASS_W463_90_NOW', 'Mercedes-Benz', 'G350', 'G350d/G450d / petrol', 1990, NULL),
  ('MERC_GCLASS_W463_90_NOW', 'Mercedes-Benz', 'G63', 'G350d/G450d / petrol', 1990, NULL),
  ('MERC_CLS_C219_05_22', 'Mercedes-Benz', 'CLS', 'CLS350/CLS500', 2005, 2022),
  ('MERC_MCLASS_W164_06_16', 'Mercedes-Benz', 'M-CLASS', 'ML350 BlueTEC', 2006, 2016),
  ('MERC_MCLASS_W164_06_16', 'Mercedes-Benz', 'ML', 'ML350 BlueTEC', 2006, 2016),
  ('MERC_C63_W204AMG_07_21', 'Mercedes-Benz', 'C63', 'AMG 6.2 V8', 2007, 2021),
  ('MERC_C63_W204AMG_07_21', 'Mercedes-Benz', 'E63', 'AMG 6.2 V8', 2007, 2021),
  ('MERC_V350_W639_04_15', 'Mercedes-Benz', 'V350', 'Viano/V-Class V6', 2004, 2015),
  ('MERC_V350_W639_04_15', 'Mercedes-Benz', 'VIANO', 'Viano/V-Class V6', 2004, 2015),
  ('MERC_V350_W639_04_15', 'Mercedes-Benz', 'V-CLASS', 'Viano/V-Class V6', 2004, 2015),
  ('MERC_V350_W639_04_15', 'Mercedes-Benz', 'V250', 'Viano/V-Class V6', 2004, 2015),
  ('KIA_EV3_EV_25_NOW', 'Kia', 'EV3', 'BEV (all variants)', 2025, NULL),
  ('KIA_EV3_EV_25_NOW', 'Kia', 'EV3', 'BEV (all variants)', 2025, NULL),
  ('KIA_EV3_EV_25_NOW', 'Kia', 'EV3', 'BEV (all variants)', 2025, NULL),
  ('KIA_EV5_EV_24_NOW', 'Kia', 'EV5', 'BEV (all variants)', 2024, NULL),
  ('KIA_EV5_EV_24_NOW', 'Kia', 'EV5', 'BEV (all variants)', 2024, NULL),
  ('KIA_EV5_EV_24_NOW', 'Kia', 'EV5', 'BEV (all variants)', 2024, NULL),
  ('VOLK_ID4_EV_21_NOW', 'Volkswagen', 'ID.4', 'BEV (all variants)', 2021, NULL),
  ('VOLK_ID4_EV_21_NOW', 'Volkswagen', 'ID.4', 'BEV (all variants)', 2021, NULL),
  ('VOLK_ID4_EV_21_NOW', 'Volkswagen', 'ID.4', 'BEV (all variants)', 2021, NULL),
  ('POLE_POLESTAR2_EV_21_NOW', 'Polestar', 'POLESTAR 2', 'BEV (all variants)', 2021, NULL),
  ('POLE_POLESTAR2_EV_21_NOW', 'Polestar', 'POLESTAR 2', 'BEV (all variants)', 2021, NULL),
  ('POLE_POLESTAR2_EV_21_NOW', 'Polestar', 'POLESTAR 2', 'BEV (all variants)', 2021, NULL),
  ('BMW_I_EV_13_NOW', 'BMW', 'I', 'BEV (all variants)', 2013, NULL),
  ('BMW_I_EV_13_NOW', 'BMW', 'I', 'BEV (all variants)', 2013, NULL),
  ('BMW_I_EV_13_NOW', 'BMW', 'I', 'BEV (all variants)', 2013, NULL),
  ('TOYO_BZ4X_EV_22_NOW', 'Toyota', 'BZ4X', 'BEV (all variants)', 2022, NULL),
  ('TOYO_BZ4X_EV_22_NOW', 'Toyota', 'BZ4X', 'BEV (all variants)', 2022, NULL),
  ('TOYO_BZ4X_EV_22_NOW', 'Toyota', 'BZ4X', 'BEV (all variants)', 2022, NULL),
  ('AUDI_ETRON_EV_19_NOW', 'Audi', 'E-TRON', 'BEV (all variants)', 2019, NULL),
  ('AUDI_ETRON_EV_19_NOW', 'Audi', 'E-TRON', 'BEV (all variants)', 2019, NULL),
  ('AUDI_ETRON_EV_19_NOW', 'Audi', 'E-TRON', 'BEV (all variants)', 2019, NULL),
  ('MERC_EQA_EV_21_NOW', 'Mercedes-Benz', 'EQA', 'BEV (all variants)', 2021, NULL),
  ('MERC_EQA_EV_21_NOW', 'Mercedes-Benz', 'EQA', 'BEV (all variants)', 2021, NULL),
  ('MERC_EQA_EV_21_NOW', 'Mercedes-Benz', 'EQA', 'BEV (all variants)', 2021, NULL),
  ('SKOD_ENYAQ_EV_21_NOW', 'Skoda', 'ENYAQ', 'BEV (all variants)', 2021, NULL),
  ('SKOD_ENYAQ_EV_21_NOW', 'Skoda', 'ENYAQ', 'BEV (all variants)', 2021, NULL),
  ('SKOD_ENYAQ_EV_21_NOW', 'Skoda', 'ENYAQ', 'BEV (all variants)', 2021, NULL),
  ('TESL_MODELS_EV_12_NOW', 'Tesla', 'MODEL S', 'BEV (all variants)', 2012, NULL),
  ('TESL_MODELS_EV_12_NOW', 'Tesla', 'MODEL S', 'BEV (all variants)', 2012, NULL),
  ('TESL_MODELS_EV_12_NOW', 'Tesla', 'MODEL S', 'BEV (all variants)', 2012, NULL),
  ('ZEEK_7X_EV_25_NOW', 'Zeekr', '7X', 'BEV (all variants)', 2025, NULL),
  ('ZEEK_7X_EV_25_NOW', 'Zeekr', '7X', 'BEV (all variants)', 2025, NULL),
  ('ZEEK_7X_EV_25_NOW', 'Zeekr', '7X', 'BEV (all variants)', 2025, NULL),
  ('GEEL_EX5_EV_25_NOW', 'Geely', 'EX5', 'BEV (all variants)', 2025, NULL),
  ('GEEL_EX5_EV_25_NOW', 'Geely', 'EX5', 'BEV (all variants)', 2025, NULL),
  ('GEEL_EX5_EV_25_NOW', 'Geely', 'EX5', 'BEV (all variants)', 2025, NULL),
  ('DONG_BOX_EV_25_NOW', 'Dongfeng', 'BOX', 'BEV (all variants)', 2025, NULL),
  ('DONG_BOX_EV_25_NOW', 'Dongfeng', 'BOX', 'BEV (all variants)', 2025, NULL),
  ('DONG_BOX_EV_25_NOW', 'Dongfeng', 'BOX', 'BEV (all variants)', 2025, NULL),
  ('LDV_EDELIVER3_EV_21_NOW', 'LDV', 'EDELIVER 3', 'BEV (all variants)', 2021, NULL),
  ('LDV_EDELIVER3_EV_21_NOW', 'LDV', 'EDELIVER 3', 'BEV (all variants)', 2021, NULL),
  ('LDV_EDELIVER3_EV_21_NOW', 'LDV', 'EDELIVER 3', 'BEV (all variants)', 2021, NULL),
  ('BMW_I3_EV_13_NOW', 'BMW', 'I3', 'BEV (all variants)', 2013, NULL),
  ('BMW_I3_EV_13_NOW', 'BMW', 'I3', 'BEV (all variants)', 2013, NULL),
  ('BMW_I3_EV_13_NOW', 'BMW', 'I3', 'BEV (all variants)', 2013, NULL)
) AS x(vid, mk, alias, sub, yf, yt)
WHERE EXISTS (SELECT 1 FROM public.fleet_vehicles f WHERE f.vehicle_id = x.vid)
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases a WHERE a.vehicle_id = x.vid AND lower(a.alias_model) = lower(x.alias));

INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'C', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Mercedes-Benz' AND (fv.model ILIKE 'C200' OR fv.model ILIKE 'C250' OR fv.model ILIKE 'C200 CDI' OR fv.model ILIKE 'C220d' OR fv.model ILIKE 'C43 AMG')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('C'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'C-CLASS', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Mercedes-Benz' AND (fv.model ILIKE 'C200' OR fv.model ILIKE 'C250' OR fv.model ILIKE 'C200 CDI' OR fv.model ILIKE 'C220d' OR fv.model ILIKE 'C43 AMG')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('C-CLASS'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'C180', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Mercedes-Benz' AND (fv.model ILIKE 'C200' OR fv.model ILIKE 'C250' OR fv.model ILIKE 'C200 CDI' OR fv.model ILIKE 'C220d' OR fv.model ILIKE 'C43 AMG')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('C180'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'C250', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Mercedes-Benz' AND (fv.model ILIKE 'C200' OR fv.model ILIKE 'C250' OR fv.model ILIKE 'C200 CDI' OR fv.model ILIKE 'C220d' OR fv.model ILIKE 'C43 AMG')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('C250'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'E', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Mercedes-Benz' AND (fv.model ILIKE 'E200' OR fv.model ILIKE 'E250 CDI' OR fv.model ILIKE 'E220d' OR fv.model ILIKE 'E450')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('E'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'E-CLASS', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Mercedes-Benz' AND (fv.model ILIKE 'E200' OR fv.model ILIKE 'E250 CDI' OR fv.model ILIKE 'E220d' OR fv.model ILIKE 'E450')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('E-CLASS'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'E350', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Mercedes-Benz' AND (fv.model ILIKE 'E200' OR fv.model ILIKE 'E250 CDI' OR fv.model ILIKE 'E220d' OR fv.model ILIKE 'E450')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('E350'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'GLC', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Mercedes-Benz' AND (fv.model ILIKE 'GLC200' OR fv.model ILIKE 'GLC220d' OR fv.model ILIKE 'GLC250D')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('GLC'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'GLC-CLASS', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Mercedes-Benz' AND (fv.model ILIKE 'GLC200' OR fv.model ILIKE 'GLC220d' OR fv.model ILIKE 'GLC250D')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('GLC-CLASS'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'GLC300', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Mercedes-Benz' AND (fv.model ILIKE 'GLC200' OR fv.model ILIKE 'GLC220d' OR fv.model ILIKE 'GLC250D')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('GLC300'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'LANDCRUISER', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Toyota' AND (fv.model ILIKE 'Land Cruiser%' OR fv.model ILIKE 'Prado')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('LANDCRUISER'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'MARKX', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Toyota' AND (fv.model ILIKE 'Mark X')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('MARKX'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'CRV', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Honda' AND (fv.model ILIKE 'CR-V')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('CRV'));
INSERT INTO public.ef_vehicle_aliases (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
SELECT fv.vehicle_id, fv.make, 'CRV', COALESCE(fv.submodel, ''), fv.year_from, fv.year_to, 'name_alias_090'
FROM public.fleet_vehicles fv WHERE fv.make = 'Honda' AND (fv.model ILIKE 'CR-V')
  AND NOT EXISTS (SELECT 1 FROM public.ef_vehicle_aliases x WHERE x.vehicle_id = fv.vehicle_id AND lower(x.alias_model) = lower('CRV'));
