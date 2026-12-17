-- 086: Timing belt or chain, corrected for 15 engines
--
-- These engine families (and the matching vehicle variants) were labelled the wrong way
-- round, so the site offered a cambelt on chain engines and the reverse. Price rows are
-- left alone: the server only uses a belt price on a belt engine and a chain price on a
-- chain engine. Safe to run before or after the code is deployed, and safe to run twice.

begin;

-- Chain, previously shown as belt
update public.engine_families set timing_type = 'chain', cambelt_interval_km = null
 where family_id in (
  'FORD_P4AT_22_TDCI',             -- Ranger / BT-50 2.2 diesel
  'FORD_P5AT_32_TDCI',             -- Ranger / Everest / BT-50 3.2 diesel
  'FORD_DURATORQ_TDCI_24_TRANSIT', -- Transit 2.4 diesel
  'FORD_MONDEO_25_DURATEC_V6',     -- Mondeo ST220 V6
  'HKM_G4FC_16',                   -- Hyundai / Kia 1.6 petrol
  'LR_INGENIUM_20_DIESEL',         -- Land Rover / Jaguar 2.0 diesel
  'MAZ_KL_30_V6',                  -- Mazda MPV 3.0 V6
  'NIS_ZD30_30_DIESEL',            -- Patrol / Caravan 3.0 diesel
  'SUB_EE20_20_DIESEL');           -- Subaru 2.0 boxer diesel

-- Belt, previously shown as chain
update public.engine_families set timing_type = 'belt'
 where family_id in (
  'FIAT_F1A_23_MULTIJET',          -- Ducato 2.3 diesel
  'FORD_ECOBOOST_15_4CYL',
  'FORD_ECOBOOST_16_TURBO',
  'GWM_GW4D20_20_DIESEL',
  'LDV_MAXUS_DIESEL');             -- LDV T60 / D90 diesel

-- Belt running in oil, previously shown as chain
update public.engine_families set timing_type = 'wet_belt'
 where family_id = 'FORD_YN2S_20_BITURBO';   -- 2.0 bi-turbo diesel: Ranger, Everest, Amarok

-- The variant list the customer picks from
update public.vehicle_models set timing_drive = 'chain'
 where (make ilike 'Ford' and model ilike 'Ranger' and engine_code ilike '%3.2 TDCi%')
    or (make ilike 'Mazda' and model ilike 'BT-50' and engine_code ilike '%3.2 / 2.2 TDCi%')
    or (make ilike 'Ford' and model ilike 'Transit%' and submodel ilike '%2.4 TDCi%')
    or (make ilike 'Ford' and model ilike 'Mondeo' and submodel ilike '%ST220%')
    or (make ilike 'Hyundai' and model ilike 'Accent' and engine_code ilike 'G4FC')
    or (make ilike 'Mazda' and model ilike 'MPV' and submodel ilike '%3.0 V6%')
    or (make ilike 'Nissan' and model ilike any (array['Patrol', 'Caravan']) and submodel ilike '3.0 D%')
    or (make ilike 'Subaru' and submodel ilike '%2.0 Diesel%' and engine_code ilike 'EE20%');

update public.vehicle_models set timing_drive = 'belt'
 where (make ilike 'Fiat' and model ilike 'Ducato' and submodel ilike '%2.3%')
    or (make ilike 'Ford' and submodel ilike '%1.5 EcoBoost%')
    or (make ilike 'Ford' and submodel ilike '%1.6 EcoBoost%')
    or (make ilike 'Ford' and model ilike 'Fiesta' and submodel ilike '%ST 1.6T%')
    or (make ilike 'Ford' and model ilike 'Everest' and submodel ilike '2.0 BiT%')
    or (make ilike 'Volkswagen' and model ilike 'Amarok' and submodel ilike '2.0 BiT (Ranger%')
    or (make ilike 'GWM' and submodel ilike '2.0 D%')
    or (make ilike 'LDV' and model ilike any (array['D90', 'T60']) and submodel ilike '2.%D%');

-- One row covering both a chain and a belt engine: don't say either.
update public.vehicle_models set timing_drive = null
 where make ilike 'Ford' and model ilike 'Everest' and engine_code ilike '%3.2 TDCi / 2.0 BiT%';

commit;
