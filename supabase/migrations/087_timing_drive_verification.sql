-- Belt or chain, second pass: every engine family and car mapping checked against
-- parts catalogues and service documents. Sources per change are in
-- docs/timing-drive-verification.md. Safe to run more than once.
--
-- The site names a belt or chain only when every engine listed for that car and
-- year agrees. So where one generation was sold with both, the missing engine is
-- added here and the site shows "Cambelt / Timing Chain" instead of guessing.

begin;

-- 1. Engine label that was wrong: Ford Kuga 2.5T is belt driven.
update public.engine_families set timing_type = 'belt'
 where family_id = 'FORD_KUGA_25_DURATEC';

-- 2. Engines that were missing altogether. Each copies a close relative for price
--    tier and general parts. Oil grade and belt interval are left blank because
--    they have not been checked.
insert into public.engine_families
  (family_id, common_name, manufacturer, displacement_l, cylinders, fuel, timing_type,
   oil_capacity_l, coolant_spec, segment_tier, service_interval_km, service_interval_months, notes)
select v.family_id, v.common_name, f.manufacturer, v.displacement_l, f.cylinders, f.fuel, v.timing_type,
       f.oil_capacity_l, f.coolant_spec, f.segment_tier, f.service_interval_km, f.service_interval_months, v.notes
  from (values
    ('SUZ_G13BB_13',           'SUZ_M16A_16',           'Suzuki G13BB 1.3L',                1.3, 'belt',  'Jimny 1.3 1998-2005.'),
    ('SUB_FA20DIT_20_TURBO',   'SUB_EJ20_20_TURBO',     'Subaru FA20DIT 2.0L Turbo (chain)', 2.0, 'chain', 'WRX 2014-2021 (not STI).'),
    ('LR_224DT_22_DIESEL',     'LR_INGENIUM_20_DIESEL', 'Land Rover 2.2L Diesel (224DT)',    2.2, 'belt',  'Range Rover Evoque 2.2 TD4/SD4 2011-2015.')
  ) as v(family_id, copy_from, common_name, displacement_l, timing_type, notes)
  join public.engine_families f on f.family_id = v.copy_from
on conflict (family_id) do nothing;

insert into public.ef_parts_data
  (engine_family_id, category_id, total_job_low, total_job_high, hours_low, hours_high, source_anchor, confidence, notes)
select v.family_id, p.category_id, p.total_job_low, p.total_job_high, p.hours_low, p.hours_high,
       p.source_anchor, p.confidence, p.notes
  from (values
    ('SUZ_G13BB_13', 'SUZ_M16A_16'),
    ('SUB_FA20DIT_20_TURBO', 'SUB_EJ20_20_TURBO'),
    ('LR_224DT_22_DIESEL', 'LR_INGENIUM_20_DIESEL')
  ) as v(family_id, copy_from)
  join public.ef_parts_data p on p.engine_family_id = v.copy_from
  join public.part_categories c on c.id = p.category_id
 where c.slug not in ('timing_chain_replacement', 'cambelt_full', 'wet_belt_replacement', 'water_pump_standalone')
on conflict (engine_family_id, category_id) do nothing;

-- The gearbox, coolant and brake details are the car's, not the timing drive's.
-- Engine oil is left out until it has been checked for these engines.
insert into public.engine_family_fluids (engine_family_id, trans_fluid_id, coolant_fluid_id, brake_fluid_id)
select v.family_id, f.trans_fluid_id, f.coolant_fluid_id, f.brake_fluid_id
  from (values
    ('SUZ_G13BB_13', 'SUZ_M16A_16'),
    ('SUB_FA20DIT_20_TURBO', 'SUB_EJ20_20_TURBO'),
    ('LR_224DT_22_DIESEL', 'LR_INGENIUM_20_DIESEL')
  ) as v(family_id, copy_from)
  join public.engine_family_fluids f on f.engine_family_id = v.copy_from
 where not exists (select 1 from public.engine_family_fluids x where x.engine_family_id = v.family_id);

insert into public.service_schedule (engine_family_id, trans_capacity_l, trans_interval_km)
select v.family_id, f.trans_capacity_l, f.trans_interval_km
  from (values
    ('SUZ_G13BB_13', 'SUZ_M16A_16'),
    ('SUB_FA20DIT_20_TURBO', 'SUB_EJ20_20_TURBO'),
    ('LR_224DT_22_DIESEL', 'LR_INGENIUM_20_DIESEL')
  ) as v(family_id, copy_from)
  join public.service_schedule f on f.engine_family_id = v.copy_from
 where not exists (select 1 from public.service_schedule x where x.engine_family_id = v.family_id);

-- 3. Cars that had a second engine with the other drive. Each new row copies the
--    car's existing row and changes the engine, name and years.
insert into public.fleet_vehicles
  (vehicle_id, make, model, submodel, chassis_code, year_from, year_to, engine_family_id,
   fuel, body_type, drivetrain, is_jdm_import)
select v.vehicle_id, s.make, s.model, v.submodel, s.chassis_code, v.year_from, v.year_to, v.family_id,
       s.fuel, s.body_type, s.drivetrain, s.is_jdm_import
  from (values
    -- belt until mid-2012, chain after
    ('SUB_LEGACY_BM_25_09_12_EJ',   'SUB_LEGACY_BM_25_09_14',       '2.5',          2009, 2012::int, 'SUB_EJ25_25_BOXER_BELT'),
    ('SUB_OUTBACK_BR_25_09_12_EJ',  'SUB_OUTBACK_BR_25_09_14',      '2.5',          2009, 2012,      'SUB_EJ25_25_BOXER_BELT'),
    -- chain engine arrived in 2011
    ('SUB_FORESTER_SH_25_11_12_FB', 'SUB_FORESTER_SH_25_08_12',     '2.5',          2011, 2012,      'SUB_FB25_25_CHAIN'),
    -- STI kept the belt
    ('SUB_STI_VA_20T_14_21',        'TOY_WRX_VA_20T_14_21',         '2.0T STI',     2014, 2021,      'SUB_EJ20_20_TURBO'),
    ('VW_TIGUAN_5N_20TSI_08_16',    'VW_TIGUAN_5N_14TSI_08_16',     '2.0 TSI',      2008, 2016,      'VW_EA888_20_TSI'),
    ('VW_TIGUAN_AD1_20TSI_16_NOW',  'VW_TIGUAN_AD1_14TSI_16_NOW',   '2.0 TSI',      2016, null,      'VW_EA888_20_TSI'),
    ('VW_POLO_6R_14TSI_10_14',      'VW_POLO_6R_14TSI_10_17',       '1.4 TSI',      2010, 2014,      'VW_EA111_14_TSI'),
    ('VOLVO_XC60_DZ_T5_14_17_VEA',  'VOLVO_XC60_DZ_T5_08_17',       '2.0 T5 (gen1)', 2014, 2017,     'VOLVO_VEA_20_PETROL'),
    ('LR_EVOQUE_L538_22D_11_15',    'LR_EVOQUE_L538_20D_11_18',     '2.2 TD4/SD4',  2011, 2015,      'LR_224DT_22_DIESEL'),
    ('SUZ_JIMNY_13_G13BB_98_05',    'SUZ_JIMNY_JB43_13_18',         '1.3',          1998, 2005,      'SUZ_G13BB_13')
  ) as v(vehicle_id, copy_from, submodel, year_from, year_to, family_id)
  join public.fleet_vehicles s on s.vehicle_id = v.copy_from
on conflict (vehicle_id) do nothing;

-- Other names the XC60 T5 is registered under.
insert into public.ef_vehicle_aliases
  (vehicle_id, alias_make, alias_model, alias_variant, year_from, year_to, source)
select 'VOLVO_XC60_DZ_T5_14_17_VEA', a.alias_make, a.alias_model, a.alias_variant, 2014, 2017, a.source
  from public.ef_vehicle_aliases a
 where a.vehicle_id = 'VOLVO_XC60_DZ_T5_08_17'
   and not exists (select 1 from public.ef_vehicle_aliases b
                    where b.vehicle_id = 'VOLVO_XC60_DZ_T5_14_17_VEA'
                      and b.alias_variant is not distinct from a.alias_variant
                      and b.alias_model = a.alias_model);

-- 4. Rows whose engine was plainly wrong.
update public.fleet_vehicles set engine_family_id = 'SUB_EJ25_25_BOXER_BELT'
 where vehicle_id = 'SUB_IMPREZA_GH_20_07_11';
update public.fleet_vehicles set engine_family_id = 'SUB_FA20DIT_20_TURBO'
 where vehicle_id = 'TOY_WRX_VA_20T_14_21';
update public.fleet_vehicles set engine_family_id = 'VW_EA111_14_TSI'
 where vehicle_id = 'VW_TIGUAN_5N_14TSI_08_16';

-- 5. Year ranges that now have a partner row.
update public.fleet_vehicles set year_from = 2012
 where vehicle_id in ('SUB_LEGACY_BM_25_09_14', 'SUB_OUTBACK_BR_25_09_14') and year_from = 2009;
update public.fleet_vehicles set year_from = 2014
 where vehicle_id = 'VW_POLO_6R_14TSI_10_17' and year_from = 2010;
update public.fleet_vehicles set year_from = 1998
 where vehicle_id = 'SUZ_JIMNY_JB43_13_18' and year_from = 2000;

-- The 2.0 now has its own row, so the newer Tiguan's row is the 1.4 only. Without
-- this a 2018 1.4 TSI matches the older model's row, which is a chain engine.
update public.fleet_vehicles set submodel = '1.4 TSI'
 where vehicle_id = 'VW_TIGUAN_AD1_14TSI_16_NOW';

-- 6. Variant picker: correct the wrong labels.
update public.vehicle_models set timing_drive = 'belt'
 where (make, model, engine_code) in (('Mitsubishi', 'Triton', '4D56'),
                                      ('Ford', 'Kuga', 'HYDB'),
                                      ('Holden', 'Colorado', '2.8 Duramax'));

--    Golf R, Tiguan R and T-Roc R (added by 046) use the EA888, which is chain.
update public.vehicle_models set timing_drive = 'chain'
 where make = 'Volkswagen' and engine_code in ('CJXG 2.0 TSI', 'CZPB 2.0 TSI', 'DNUE 2.0 TSI');

--    Where one variant name covers both drives, leave it unset.
update public.vehicle_models set timing_drive = null
 where (make = 'Ford' and model = 'Focus' and engine_code = 'Duratec/EcoBoost')
    or (make = 'Volkswagen' and model = 'Polo' and engine_code = 'CGGB 1.4 / TSI')
    or (make = 'Volvo' and model = 'XC60' and submodel = '2.0 T5 (gen1)')
    or (make = 'Subaru' and model = 'WRX' and submodel = '2.0T')
    or (make = 'Subaru' and model in ('Legacy', 'Outback') and submodel = '2.5' and year_from = 2009)
    or (make = 'Suzuki' and model = 'Jimny' and engine_code = 'K6A / M13A');

update public.vehicle_models set year_from = 2011
 where make = 'Subaru' and model = 'Forester' and engine_code = 'FB25 boxer' and year_from = 2012;

commit;
