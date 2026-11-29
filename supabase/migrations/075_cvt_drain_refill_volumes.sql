-- 075: CVT transmission service = one drain & refill (decided 30 Nov 2026).
-- Transmission service price = trans_capacity_l x CVT fluid $/L, so the capacity must be what a
-- single drain & refill replaces, not the total/dry fill (e.g. Subaru TR580 ~4-5 L of ~9-12 L total;
-- Toyota K313 refill = amount drained, ~3-3.5 L). Workshops can still edit a quote for a full exchange.
-- Toyota M15A/M20A hybrid transaxle services are intentionally unchanged.

UPDATE public.service_schedule SET trans_capacity_l = 5.0 WHERE engine_family_id = 'AUDI_EA888_18_MULTITRONIC';
UPDATE public.service_schedule SET trans_capacity_l = 3.5 WHERE engine_family_id = 'DAI_KF_KEI';
UPDATE public.service_schedule SET trans_capacity_l = 5.0 WHERE engine_family_id = 'MIT_4B11_4B12_20_24';
UPDATE public.service_schedule SET trans_capacity_l = 4.0 WHERE engine_family_id = 'NIS_HR15DE_15';
UPDATE public.service_schedule SET trans_capacity_l = 4.5 WHERE engine_family_id = 'NIS_MR18DE_18';
UPDATE public.service_schedule SET trans_capacity_l = 5.0 WHERE engine_family_id = 'NIS_MR20DE_20';
UPDATE public.service_schedule SET trans_capacity_l = 5.0 WHERE engine_family_id = 'NIS_QR25DE_25';
UPDATE public.service_schedule SET trans_capacity_l = 4.5 WHERE engine_family_id = 'SUB_FB20_20_CHAIN';
UPDATE public.service_schedule SET trans_capacity_l = 4.5 WHERE engine_family_id = 'SUB_FB25_25_CHAIN';
UPDATE public.service_schedule SET trans_capacity_l = 4.0 WHERE engine_family_id = 'SUZ_K12B_12';
UPDATE public.service_schedule SET trans_capacity_l = 3.5 WHERE engine_family_id = 'TOY_1KRFE_10';
UPDATE public.service_schedule SET trans_capacity_l = 3.5 WHERE engine_family_id = 'TOY_1NR_2NR_13_15';
UPDATE public.service_schedule SET trans_capacity_l = 3.5 WHERE engine_family_id = 'TOY_1ZRFE_16';
UPDATE public.service_schedule SET trans_capacity_l = 3.5 WHERE engine_family_id = 'TOY_2ZRFE_18';
UPDATE public.service_schedule SET trans_capacity_l = 3.5 WHERE engine_family_id = 'TOY_8NRFTS_12T';
UPDATE public.service_schedule SET trans_capacity_l = 3.5 WHERE engine_family_id = 'TOY_M15AFKS_15';
UPDATE public.service_schedule SET trans_capacity_l = 3.5 WHERE engine_family_id = 'TOY_M20AFKS_20';
