# Timing belt or chain: verification

Checked 18–19 December 2026 against the data in `supabase/migrations/`. The live database was not read or changed.

## How much to trust this

- 192 engine families were checked. The other 22 of the original 214 are the 15 already corrected by migration 086 and 7 electric or rotary ones.
- Most verdicts come from parts-kit listings found by web search: a timing belt kit or chain kit sold for that engine. Most of those pages were not opened one by one.
- Few come from a maker's manual. "Motoring reference" and "marketplace listing" are weaker again and are marked.
- The pages behind the car-mapping changes below were opened and read, except where noted.

## Changed by migration 087

Engine label:

| Engine | Was | Now | Source |
|---|---|---|---|
| Ford Kuga 2.5T | Chain | Belt | [Ford parts belt kit](https://www.jeffersonfordparts.com.au/ford-timing-belt-kit-kuga-te-2.5l-duratec) |

Cars pointing at an engine with the wrong or only one of two drives. Where a generation had both and the plate data can't separate them, the site now says "Cambelt / Timing Chain".

| Car | Before | After | Source |
|---|---|---|---|
| Subaru Impreza 2.0, 2007–2011 | Chain | Belt | [belt kit fitment](https://www.bunnings.com.au/timing-belt-kit-for-subaru-forester-impreza-liberty-outback-ej20-2-0l-ej25-2-5l_p1070669) |
| Subaru Legacy and Outback 2.5, 2009–2014 | Chain | Belt to 2011, neutral 2012, chain from 2013 | [belt kit to 6/2012](https://www.bunnings.com.au/timing-belt-kit-for-subaru-legacy-liberty-outback-bm-br-ej25-ej253-2-5l-sohc_p1070797); [2014 is chain](https://www.repco.co.nz/parts-finder/2014-subaru-outback/timing-belt-kit) (search summary only) |
| Subaru Forester 2.5, 2011–2012 | Belt | Neutral | [chain engine from 2011](https://australiancar.reviews/?p=52495) |
| Subaru WRX, 2014–2021 | Belt | Chain for WRX, belt for STI, neutral if unknown | [FA20 chain](https://www.fastwrx.com/products/subaru-fa-motor-timing-chain) |
| VW Tiguan 1.4 TSI, 2008–2016 | Belt | Chain | [EA111 1.4 TSI](https://www.motorreviewer.com/engine.php?engine_id=6) |
| VW Polo 1.4 TSI (GTI), 2010–2014 | Belt | Chain | [same page](https://www.motorreviewer.com/engine.php?engine_id=6) |
| VW Tiguan 2.0 TSI | could show Belt | Chain | [chain kit](https://www.ecstuning.com/Volkswagen-Tiguan_1-FWD-2.0T/Engine/Timing/Timing_Chain_Kit/) (search result) |
| Volvo XC60 2.0 T5, 2014–2017 | Chain | Neutral (both engines sold) | [belt kit from 6/2014](https://www.bunnings.com.au/timing-belt-kit-for-volvo-s60-s90-v40-v60-xc40-xc60-xc90-b4204t_p1032039) |
| Range Rover Evoque diesel, 2011–2015 | Chain | Neutral; 2.2 shows Belt | [2.2 belt kits](https://rimmerbros.com/ItemList--Range-Rover-Evoque-L538-22L-Turbo-Diesel-Timing-Belts-Kits-Covers--m-21616) |
| Suzuki Jimny 1.3, 1998–2005 | Chain | Neutral (G13BB belt or M13A chain) | [G13BB belt kit](https://www.bunnings.com.au/timing-belt-kit-water-pump-for-suzuki-jimny-sn413-1998-2002-g13bb-1-3l-sohc_p1138051) |

Variant picker: Triton 4D56, Kuga 2.5T and Colorado 2.8 Duramax set to belt; Golf R, Tiguan R and T-Roc R set to chain; variant names that cover both drives left unset.

## For you to decide

Nothing below was changed.

1. **Subaru belt interval.** The site tells belt-engine owners "roughly every 160,000 km" for EJ engines. Pages found give [105,000 km](https://www.repco.co.nz/parts-finder/2004-subaru-legacy), 100,000 km or 125,000 km, none from Subaru. If 160,000 km is too long, owners are being told to wait too long. This now also reaches Impreza 2007–2011 owners. Check a Subaru service schedule first.
2. **Volvo D4 interval.** Stored 240,000 km; a source found says 150,000 km or 10 years.
3. **VW Transporter 2.5 TDI (2003–2009).** Stored chain. Most sources say it is [gear driven](https://www.everand.com/article/526010329/Valued-Workhorse), with neither; one says chain.
4. **Suzuki 660 cc (`SUZ_K6A_F6A_KEI`).** One family holds K6A (chain) and F6A (belt). The Alto and Wagon R mapped to it are probably chain, but that is not confirmed.
5. **Not confirmed either way**, left as stored: GM 5.3/6.2 V8, Mazda 2.5 turbo, BYD 1.5 DM-i, Toyota 3.3 V6 diesel (F33A), Toyota 5L-E diesel, Suzuki K10C.
6. **Missing engines.** Some cars list only one engine where NZ has others, for example no Harrier 2.4, so a 2.4 Harrier shows the V6's belt. This needs its own pass through the car list.

## Belt intervals

Only the Toyota diesel 150,000 km was checked against a maker document: [Toyota NZ diesel service requirements](https://www.toyota.co.nz/globalassets/owners/servicing-your-toyota/toyota-diesel-service-requirements.pdf). The rest are unverified and unchanged.

| Stored interval | Engines |
|---|---|
| 90,000 km | `HKM_ALPHA_14_16_BELT`, `HKM_BETA_20_BELT` |
| 100,000 km | `FIAT_FIRE_12_14`, `FIAT_MULTIAIR_14T`, `FORD_ESCORT_ZETEC_16`, `FORD_SIGMA_13_14`, `FORD_ZETEC_18_ZETEC_E`, `FORD_ZETEC_20_ZETEC_E`, `HON_B_SERIES_16_18_20`, `HON_F_SERIES_20_22_23`, `MAZ_B6_BP_FS_LEGACY`, `MAZ_FS_18_LEGACY`, `MIT_4D56_25_DIESEL`, `MIT_4G15_4G18_15_16`, `MIT_4G63_20_TURBO`, `MIT_6G72_6G74_V6`, `PSA_PURETECH_12T`, `TOY_1JZ_25_I6`, `TOY_2JZ_30_I6`, `TOY_4AFE_7AFE_16_18` |
| 120,000 km | `REN_K4M_16_16V`, `REN_K9K_15_DCI`, `VW_EA111_16_MPI` |
| 140,000 km | `VW_EA189_20_TDI`, `VW_EA189_20_TDI_AMAROK` |
| 150,000 km | `FORD_ECOBOOST_10_3CYL`, `HOL_GM_FAMILY1_16_18`, `HOL_LWN_28_DURAMAX`, `MAZ_MZRCD_20_DIESEL`, `MAZ_WL_25_TURBODIESEL`, `PSA_DV6_16_HDI`, `PSA_DW10_20_HDI`, `TOY_1HZ_42_DIESEL_I6`, `TOY_1KDFTV_30_DIESEL`, `TOY_1KZTE_30_TDIESEL`, `TOY_1MZFE_30_V6`, `TOY_2KDFTV_25_DIESEL`, `TOY_3MZFE_33_V6`, `TOY_5LE_30_DIESEL`, `TOY_5VZFE_34_V6`, `VW_EA189_16_TDI`, `VW_EA288_20_TDI` |
| 160,000 km | `FORD_DURATEC_16_SIGMA`, `HON_J_SERIES_V6`, `SUB_EJ20_20_TURBO`, `SUB_EJ25_25_BOXER_BELT`, `VW_EA113_20_TFSI` |
| 180,000 km | `VW_EA211_12_TSI`, `VW_EA211_14_TSI_TC`, `VW_EA211_15_TSI_EVO` |
| 190,000 km | `LR_AJ_V6_30_DIESEL` |
| 200,000 km | `FORD_DURATORQ_TDCI_16`, `FORD_DURATORQ_TDCI_18`, `FORD_DURATORQ_TDCI_20`, `FORD_ECOBLUE_15_DIESEL`, `FORD_ECOBLUE_20_DIESEL` |
| 210,000 km | `VW_EA211_10_TSI_3CYL`, `VW_EA211_14_TSI`, `VW_EA211_GTE_PHEV` |
| 240,000 km | `VOLVO_VEA_20_DIESEL`, `VOLVO_VEA_20_PETROL` |
| blank | `FIAT_F1A_23_MULTIJET`, `FORD_ECOBOOST_15_4CYL`, `FORD_ECOBOOST_16_TURBO`, `FORD_KUGA_25_DURATEC`, `FORD_YN2S_20_BITURBO`, `GWM_GW4D20_20_DIESEL`, `LDV_MAXUS_DIESEL`, `LR_224DT_22_DIESEL`, `SUZ_G13BB_13` |

## Data note

Migrations 046 and 048 fail on a clean database because the `dsg` transmission value is never added by a migration. They were loaded by hand for this check.

## Every engine family

Sorted by how many car rows use it. "Stored" is the value after 086 and before 087.

| Family | Cars | Rows | Stored | Verdict | Source | Note |
|---|---|---|---|---|---|---|
| `VW_EA888_20_TSI` | Audi A3, A4, A5, Q3 …; Skoda Octavia vRS; Volkswagen Golf, Passat, Polo, T-Roc … | 23 | Chain | Chain | [parts catalogue / kit listing](https://www.shopdap.com/2-0t-tsi-timing-chain-and-chain-tensioner-update-kit.html) | chain kits |
| `HKM_D4HA_20_DIESEL` | Hyundai Santa Fe, Tucson, i30; Kia Carnival, Sorento, Sportage | 12 | Chain | Chain | [parts catalogue / kit listing](https://www.autodoc.co.uk/car-parts/timing-chain-10511/hyundai/santa/santa-fe-iv-suv-van-tm/141519-2-2-crdi) | chain kits for CM, DM and TM; one generic Haynes page says belt |
| `HKM_G4FG_G4NA_CHAIN` | Hyundai Elantra, Kona, Sonata, Tucson …; Kia Cerato, Seltos, Sportage | 12 | Chain | Chain | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-chain-kit-for-hyundai-i30-gd-kona-os-kia-sportage-ql-bk3108-4_p1052669) |  |
| `TOY_1NZFE_15` | Toyota Corolla, Corolla Axio, Corolla Fielder, Porte/Spade … | 12 | Chain | Chain | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-chain-kit-for-toyota-prius-nhp10-yaris-ncp90-ncp130-ncp131-1nzfe-2nzfe_p1052647) |  |
| `TOY_2ZRFE_18` | Toyota Auris, Avensis, Corolla, Corolla Fielder … | 11 | Chain | Chain | [motoring reference](https://toyota-club.net/files/faq/12-11-01_faq_zr-engine_eng.htm) | ZR chain kits |
| `NIS_HR15DE_15` | Nissan Cube, Juke, March, Note … | 10 | Chain | Chain | [parts catalogue / kit listing](https://www.auto-doc.ie/car-parts/timing-chain-10511/nissan/micra/micra-iv-k13/7805-1-5) |  |
| `VW_EA888_18_TSI` | Audi A3, TT; Skoda Octavia, Superb, Yeti; Volkswagen Passat, Passat CC | 10 | Chain | Chain | [parts catalogue / kit listing](https://www.shopdap.com/timing-chain-kit-for-1-8t-gen-3.html) | chain kits |
| `HKM_EV_BEV` | Hyundai IONIQ 5, IONIQ 6, Ioniq, Kona EV; Kia EV6, EV9, Niro, Niro EV; MG ZS EV | 9 | Neither | Neither | not checked (electric or rotary) |  |
| `HON_K24_24` | Honda Accord, CR-V, Odyssey, Stepwagon Spada | 9 | Chain | Chain | [parts catalogue / kit listing](https://jhpusa.com/collections/honda/products/honda-k24w-k20c2-l15-timing-chain-tensioner) |  |
| `TOY_2ZRFXE_18_HYBRID` | Lexus CT200h; Toyota Auris, C-HR, Corolla Hybrid, Noah … | 9 | Chain | Chain | [motoring reference](https://toyota-club.net/files/faq/12-11-01_faq_zr-engine_eng.htm) |  |
| `VW_EA211_14_TSI` | Audi A3; SEAT Leon; Skoda Octavia … | 9 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO10263209.html) |  |
| `MAZ_SKYACTIVG_20` | Mazda CX-30, CX-5, MX-5, Mazda3/Axela … | 8 | Chain | Chain | [manual](https://mazda3.neocities.org/esicont/srvc/html/id0110h6801000) |  |
| `NIS_VQ35DE_35_V6` | Nissan 350Z, 370Z, Elgrand, Murano … | 8 | Chain | Chain | [parts catalogue / kit listing](https://conceptzperformance.com/standard-oe-type-timing-chain-kit-vq35de-nissan-350z-infiniti-g35-c-z33-tc-kt-2_p_28037.php) |  |
| `SUB_FB25_25_CHAIN` | Subaru Forester, Legacy, Outback | 8 | Chain | Chain | [motoring reference](https://en.wikipedia.com/wiki/Subaru_FB_engine) |  |
| `TOY_A25AFXS_25_HYBRID` | Toyota Camry, Harrier, Highlander, Prius … | 8 | Chain | Chain | [motoring reference](https://toyota-club.net/files/faq/18-03-20_faq_df_r4_eng.htm) |  |
| `MAZ_SKYACTIVG_25` | Mazda CX-30, CX-5, CX-8, CX-9 … | 7 | Chain | Chain | [manual](https://mazda6.neocities.org/esicont/srvc/html/id0110h3801000) |  |
| `TOY_2ARFXE_25_HYBRID` | Lexus ES300h, NX300h; Toyota Alphard Hybrid, Camry, Harrier, RAV4 | 7 | Chain | Chain | [motoring reference](https://www.autopadre.com/belt-or-chain/toyota-rav4) |  |
| `TOY_2AZFE_24` | Toyota Alphard, Avensis, Camry, Estima … | 7 | Chain | Chain | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-timing-chain-kit/SPO10513083.html) |  |
| `TOY_2GRFE_35_V6` | Lexus IS250; Toyota Alphard, Aurion, Estima, Highlander … | 7 | Chain | Chain | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-chain-kit-for-toyota-rav4-gsa33-kluger-gsu40-gsu45-estima-gsr50-2grfe_p1052651) |  |
| `FORD_YN2S_20_BITURBO` | Ford Everest, Ranger; Mazda BT-50; Volkswagen Amarok | 6 | Belt in oil | Belt in oil | corrected in 086 |  |
| `HKM_SMARTSTREAM_16_HYBRID` | Hyundai Ioniq, Tucson; Kia Niro, Sorento, Sportage | 6 | Chain | Chain | [marketplace listing (weak)](https://www.ebay.com/itm/157442071677) | G4LE chain kit listings |
| `LEX_2GRFSE_35_D4S` | Lexus GS350, IS350, RX350, RX450h; Toyota Mark X | 6 | Chain | Chain | [parts catalogue / kit listing](https://www.maceengineering.com.au/timing-chain-kit/lexus-TC663) |  |
| `LR_INGENIUM_20_DIESEL` | Jaguar F-Pace, XE; Land Rover Discovery Sport, Range Rover Evoque, Range Rover Velar | 6 | Chain | Chain | corrected in 086 |  |
| `MINI_PRINCE_16` | Citroen DS3; Mini Cooper, Cooper S, Countryman; Peugeot 208, 308 | 6 | Chain | Chain | [parts catalogue / kit listing](https://www.autodoc.co.uk/car-parts/timing-chain-10511/ds/ds-3/ds-3-convertible/118009-1-6-thp-165) |  |
| `NIS_MR20DE_20` | Nissan Qashqai, Qashqai/Dualis, Serena, X-Trail; Renault Megane | 6 | Chain | Chain | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-timing-chain-kit/SPO10513082.html) |  |
| `NIS_QR25DE_25` | Nissan Elgrand, X-Trail; Renault Koleos | 6 | Chain | Chain | [parts catalogue / kit listing](https://www.autodoc.co.uk/car-parts/timing-chain-10511/nissan/altima/altima-l33/112435-2-5) |  |
| `SUB_EJ25_25_BOXER_BELT` | Subaru Forester, Impreza, Legacy, Outback | 6 | Belt | Belt | [motoring reference](https://wikipedia.com/wiki/EJ25) |  |
| `SUB_FB20_20_CHAIN` | Subaru BRZ, Impreza, XV; Toyota 86 | 6 | Chain | Chain | [motoring reference](https://en.wikipedia.com/wiki/Subaru_FB_engine) |  |
| `TOY_1AZFE_20` | Toyota Avensis, Noah, RAV4, Voxy | 6 | Chain | Chain | [parts catalogue / kit listing](https://ozwideengineparts.com.au/product/toyota-rav4-aca21r-1az-fe-timing-chain-kit) |  |
| `FORD_BARRA_40_I6` | Ford Falcon, Territory | 5 | Chain | Chain | [parts catalogue / kit listing](https://www.maceengineering.com.au/timing-chain-kit/ford-TC665) |  |
| `FORD_P5AT_32_TDCI` | Ford Everest, Ranger; Mazda BT-50 | 5 | Chain | Chain | corrected in 086 |  |
| `HON_R18A_18` | Honda Civic, HR-V, Stepwagon, Stream | 5 | Chain | Chain | [motoring reference](https://kevinsautos.com/faq/which-honda-engine-has-a-timing-chain.html) |  |
| `ISU_4JJ1_30_DIESEL` | Holden Colorado; Isuzu D-Max, MU-X | 5 | Chain | Chain | [parts catalogue / kit listing](https://www.fridayparts.com/timing-chain-kits-for-isuzu-engine-4jj1) |  |
| `LR_AJ_V6_30_DIESEL` | Land Rover Discovery 4, Discovery 5, Range Rover, Range Rover Sport … | 5 | Belt in oil | Belt | [parts catalogue / kit listing](https://lrdirect.com/lr016655-belt-timing) | stored as wet_belt; it is a belt kit, shown the same |
| `MIT_4B11_4B12_20_24` | Mitsubishi ASX, Eclipse Cross, Lancer, Outlander | 5 | Chain | Chain | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-chain-kit-for-mitsubishi-asx-aspire-xa-xb-xc-xd-2-0l-4b11-2010-2025_p1052674) |  |
| `SUB_EJ20_20_TURBO` | Subaru Forester, Impreza STI, Impreza WRX, Legacy GT … | 5 | Belt | Belt | [motoring reference](https://wikipedia.com/wiki/EJ25) | EJ series belt |
| `SUZ_M16A_16` | Suzuki Jimny, SX4, Swift, Swift Sport … | 5 | Chain | Chain | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-chain-kit-for-suzuki-swift-rs416-ez-fz-vitara-ly-m16a-bk1301-2_p1052642) |  |
| `TOY_1JZ_25_I6` | Lexus IS200; Toyota Chaser, Cresta, Mark II | 5 | Belt | Belt | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-belt-kit-for-toyota-chaser-cresta-crown-mark-ii-soarer-1jz-ge-1jz-gte_p1069400) |  |
| `TOY_1MZFE_30_V6` | Lexus RX300; Toyota Camry, Estima, Harrier, Kluger | 5 | Belt | Belt | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-belt-kit-for-lexus-es300-rx330-rx400h-toyota-estima-kluger-1mz-fe-3mz-fe_p1069403) |  |
| `TOY_1NZFXE_15_HYBRID` | Toyota Aqua, Corolla Axio, Corolla Fielder, Prius … | 5 | Chain | Chain | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-chain-kit-for-toyota-prius-nhp10-yaris-ncp90-ncp130-ncp131-1nzfe-2nzfe_p1052647) |  |
| `VOLVO_VEA_20_PETROL` | Volvo S60, XC40, XC60, XC90 | 5 | Belt in oil | Belt | [parts catalogue / kit listing](https://www.fcpeuro.com/products/volvo-timing-belt-kit-contitech-kit-kit) | stored wet_belt; shown the same |
| `VW_EA189_20_TDI` | Skoda Octavia; Volkswagen Golf, Passat, Tiguan | 5 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO8924709.html) |  |
| `VW_EA211_10_TSI_3CYL` | Audi A1; Skoda Fabia; Volkswagen Golf, Polo, T-Cross | 5 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO10263209.html) | 1.0-1.5 belt kit |
| `AUDI_EA888_20_TSI_LONG` | Audi A4, A5, Q5 | 4 | Chain | Chain | [parts catalogue / kit listing](https://www.bar-tek.com/2-0l-tsi-ea888-gen2-golf-6-gti-timing-chains) | EA888 2.0 gen2 |
| `BMW_B58_30_TURBO` | BMW 340i, 440i, M340i, X3 M40i | 4 | Chain | Chain | [parts catalogue / kit listing](https://www.turnermotorsport.com/p-38452822-bmw-timing-chain-kit/) |  |
| `BMW_N20_20_TURBO` | BMW 320i, 520i, X1, X3 | 4 | Chain | Chain | [parts catalogue / kit listing](https://www.bimmerworld.com/Engine/Camshafts/Timing-Chain-Replacement-Kit-N20-XDRIVE.html) |  |
| `HKM_G4FC_16` | Hyundai Accent, i30; Kia Cerato, Rio | 4 | Chain | Chain | corrected in 086 |  |
| `HKM_THETA_II_20_24` | Hyundai Santa Fe, Tucson; Kia Sorento | 4 | Chain | Chain | [parts catalogue / kit listing](https://masuma.parts/product/timing-chain-kit-masuma-theta-theta2-no-vvt-mgr9014) |  |
| `HON_L13_L15_13_15` | Honda Fit, Jazz, Jazz/Fit | 4 | Chain | Chain | [motoring reference](https://kevinsautos.com/faq/which-honda-engine-has-a-timing-chain.html) |  |
| `HON_LEB_15_IDCD_HYBRID` | Honda Fit, Fit Hybrid, HR-V, Vezel/HR-V | 4 | Chain | Chain | [motoring reference](https://mymotorlist.com/engines/honda/leb/) |  |
| `MAZ_SKYACTIVD_22` | Mazda CX-5, CX-8, Mazda6/Atenza | 4 | Chain | Chain | [parts catalogue / kit listing](https://spareto.com/products/blue-print-timing-chain/adbp750044) |  |
| `NIS_VQ25_VQ30_V6` | Nissan Cefiro, Stagea, Teana | 4 | Chain | Chain | [parts catalogue / kit listing](https://partsouq.com/shop/product/13028JK00A-nissan-chain-timing-camshaft/4950982) |  |
| `PSA_PURETECH_12T` | Citroen C3; Peugeot 2008, 208, 308 | 4 | Belt | Belt | [parts catalogue / kit listing](https://ntn-snr.com/sites/default/files/2025-07/DOC_RA_POWERTRAIN_ARG1_A4_GBa._WEB.pdf) | belt in oil |
| `REN_TCE_09_13_TURBO` | Nissan Qashqai; Renault Arkana, Captur, Clio | 4 | Chain | Chain | [parts catalogue / kit listing](https://cdn.partsfinder.bilsteingroup.com/pf-document/FLTCinstall193083_D.PDF) |  |
| `TES_MODEL3_BEV` | Tesla Model 3, Model Y | 4 | Neither | Neither | not checked (electric or rotary) |  |
| `TOY_1GDFTV_28_DIESEL` | Toyota Hiace, Hilux, Land Cruiser 70, Prado | 4 | Chain | Chain | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-chain-kit-for-toyota-fortuner-gun156-hilux-gun126-gun136-1gdftv-bk1225-2_p1094961) |  |
| `TOY_1KDFTV_30_DIESEL` | Toyota Hiace, Hilux, Prado | 4 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO8926365.html) |  |
| `TOY_1NR_2NR_13_15` | Toyota Probox, Sienta, Vitz, Yaris | 4 | Chain | Chain | [parts catalogue / kit listing](https://www.fridayparts.com/timing-chain-kit-13506-47010-ka-44-for-toyota-auris-corolla-passo-probox-ractis-verso-vitz-1nr-fe-engine) | 1NR; 2NR not separately confirmed |
| `TOY_2ARFE_25` | Toyota Alphard, Camry, Hiace, RAV4 | 4 | Chain | Chain | [parts catalogue / kit listing](https://www.go-parts.com/garage/ps-2006-2013-toyota-rav4-engine-timing-chain-kit) |  |
| `VW_EA111_14_TSI` | Volkswagen Golf, Polo, Tiguan | 4 | Chain | Chain | [parts catalogue / kit listing](https://www.vagparts.com.au/products/ina-timing-chain-kit-volkswagen-golf-vi-5k1-1-4-tsi-caxa) |  |
| `AUDI_30_TDI_V6` | Audi A4, Q5, Q7 | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.ecstuning.com/b-febi-parts/timing-chain-kit/059109229aas2~fe/) |  |
| `AUDI_EA839_30_TFSI_V6` | Audi S4, S5, SQ5 | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.euro-amp.com/products/audi-a6-a7-q7-q8-s4-s5-sq5-engine-timing-chain-kit-3-0-v6-tfsi-ea839) |  |
| `BMW_B47_20_DIESEL` | BMW 320d, 520d, X3 | 3 | Chain | Chain | [parts catalogue / kit listing](https://shop.stratstone.com/products/genuine-bmw-timing-chain-kit-for-b47-engines-upper-and-lower-chain) |  |
| `BMW_B48_20_TURBO` | BMW 320i; Mini Cooper S, Countryman | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.turnermotorsport.com/p-38452822-bmw-timing-chain-kit/) |  |
| `BMW_N57_30_DIESEL` | BMW 330d, 530d, X5 xDrive30d | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.fcpeuro.com/BMW-parts/Timing-Chain-Kit/) |  |
| `BYD_BLADE_BEV` | BYD Atto 3, Dolphin, Seal | 3 | Neither | Neither | not checked (electric or rotary) |  |
| `CHERY_15_TURBO` | Chery Tiggo 7 Pro, Tiggo 8 Pro; Omoda 5 | 3 | Chain | Chain | [motoring reference](https://www.autohints.com/engine/1593) |  |
| `DAI_KF_KEI` | Daihatsu Mira, Move, Tanto | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.fridayparts.com/timing-chain-kit-13506-b2040-kd-02-for-daihatsu-engine-kf-ve) |  |
| `FORD_ECOBOOST_20_4CYL` | Ford Escape, Focus; Volvo XC60 | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.mountuneusa.com/products/timing-chain-20l23l-ecoboost) |  |
| `GWM_GW4D20_20_DIESEL` | GWM Cannon, Cannon Alpha, Tank 300 | 3 | Belt | Belt | corrected in 086 |  |
| `HKM_KAPPA_12_14` | Kia Picanto, Rio, Stonic | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.winparts.co.uk/engine-parts-accessories/timing-and-belts/timing-chain/c1175/timing-chain-kit/p1026853.html) | G4LA kit |
| `HKM_LAMBDA_V6` | Hyundai Santa Fe; Kia Carnival, Stinger | 3 | Chain | Chain | [parts catalogue / kit listing](https://partsology.com/products/timing-chain-kit-hyundai-kia-genesis-sedona-sorento-coupe-santa-fe-sonata-borrego-06-15-3-3l-8l-tk174a) |  |
| `HOL_ALLOYTEC_36_V6` | Holden Captiva, Commodore | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/nason-holden-3.6l-alloytec-dohc-24v/SPO3304222.html) |  |
| `HON_L15B_15T` | Honda Accord, CR-V, Civic | 3 | Chain | Chain | [parts catalogue / kit listing](https://jhpusa.com/collections/honda/products/honda-k24w-k20c2-l15-timing-chain-tensioner) |  |
| `JEEP_PENTASTAR_36_V6` | Jeep Grand Cherokee, Wrangler | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.quadratec.com/products/crown-automotive-primary-timing-chain-kit-vehicles-5184355k) |  |
| `MAZ_MZR_20_LF` | Mazda Mazda3, Mazda6/Atenza, Premacy | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-timing-chain-kit/SPO10513088.html) |  |
| `MAZ_WL_25_TURBODIESEL` | Ford Ranger; Mazda BT-50, Bounty | 3 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tck741b-timing-component-kit/SPO3378347.html) |  |
| `MAZ_ZY_VE_15` | Mazda Demio, Demio/Mazda2, Mazda3/Axela | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.winparts.ie/engine-parts-accessories/timing-and-belts/timing-chain/c1175/timing-chain-kit/p1240827.html) |  |
| `MB_M256_30_TURBO_MHEV` | Mercedes-Benz C43 AMG, E450, GLE450 | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.xxl-automotive.de/media/pdf_anleitung/123516.pdf) |  |
| `MB_M271_18_FORCED` | Mercedes-Benz C200, C250, E200 | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.ecstuning.com/Mercedes_Benz-2014-C250-204.347-Base-Coupe-I4_1.8L_271.860/Engine/Timing/) |  |
| `MB_OM651_21_DIESEL` | Mercedes-Benz C200 CDI, E250 CDI, GLC250D | 3 | Chain | Chain | [parts catalogue / kit listing](https://partsfinder.bilsteingroup.com/article/febi/44505) | febi 44959 chain kit |
| `MB_OM654_20_DIESEL` | Mercedes-Benz C220d, E220d, GLC220d | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.xxl-automotive.de/media/pdf_anleitung/123516.pdf) | timing-chain tool sheet lists M254/M256/OM654 |
| `NIS_LEAF_BEV` | Nissan Leaf, Leaf e+ | 3 | Neither | Neither | not checked (electric or rotary) |  |
| `NIS_MR18DE_18` | Nissan Bluebird Sylphy, Pulsar, Tiida | 3 | Chain | Chain | [parts catalogue / kit listing](https://masuma.parts/product/timing-chain-kit-masuma-mr18de-mr20de-mgr2002) |  |
| `NIS_YD25_25_DIESEL` | Nissan Navara, Pathfinder | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/nason-nissan-yd25ddti-2.5l-dohc-16v/SPO6559061.html) |  |
| `SUZ_K12B_12` | Suzuki Ignis, Swift | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.autodoc.co.uk/car-parts/timing-chain-kit-15065/suzuki/swift/swift-iv-fz-nz/57506-1-2-azh-412-azg-412-zc72s) |  |
| `SUZ_K14_14` | Suzuki Jimny, Swift Sport, Vitara | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.fridayparts.com/timing-chain-kit-12761-76g31-for-suzuki-swift-wagonr-landy-k14b) |  |
| `SUZ_K6A_F6A_KEI` | Suzuki Alto, Wagon R | 3 | Chain | Mixed | [sources conflict](https://www.ebay.com.au/itm/175307801163) | family holds K6A (chain kits, one belt-kit listing) and F6A (belt kits); one label cannot fit both |
| `TOY_1GRFE_40_V6` | Toyota Hilux, Prado | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-timing-chain-kit/SPO10513108.html) |  |
| `TOY_2JZ_30_I6` | Toyota Aristo, Soarer, Supra | 3 | Belt | Belt | [parts catalogue / kit listing](https://golebysparts.au/products/genuine-toyota-2jz-timing-kit) |  |
| `TOY_2NZFE_13` | Toyota Echo, Vitz | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-chain-kit-for-toyota-prius-nhp10-yaris-ncp90-ncp130-ncp131-1nzfe-2nzfe_p1052647) |  |
| `TOY_M15AFXE_15_HYBRID` | Toyota Aqua, Yaris, Yaris Cross | 3 | Chain | Chain | [motoring reference](https://toyota-club.net/files/faq/20-08-01_faq_df_r3_en.htm) |  |
| `TOY_M20AFKS_20` | Toyota Corolla, RAV4 | 3 | Chain | Chain | [motoring reference](https://www.go-parts.com/garage/ps-2014-2022-toyota-corolla-engine-timing-chain-kit) |  |
| `VOLVO_VEA_20_DIESEL` | Volvo V60, XC60, XC90 | 3 | Belt in oil | Belt | [parts catalogue / kit listing](https://www.autodoc.co.uk/car-parts/water-pump-timing-belt-kit-10553/volvo/v90-kombi/v90-ii/119946-d4?page=2) | stored wet_belt; shown the same. Interval: 150,000 km here v 240,000 stored |
| `VW_EA111_16_MPI` | Skoda Octavia; Volkswagen Golf, Polo | 3 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO8925436.html) | BSE/BSF |
| `VW_EA211_15_TSI_EVO` | Skoda Octavia; Volkswagen Golf, T-Roc | 3 | Belt | Belt | [parts catalogue / kit listing](https://www.sealey.co.uk/timing-tool-kit-for-vag-1-0-1-2tsi-1-4tsi-1-5tsi-belt-drive-vse7400/) |  |
| `VW_EA211_GTE_PHEV` | Audi A3; Volkswagen Golf, Passat | 3 | Belt | Belt | [marketplace listing (weak)](https://www.autodoc.co.uk/swag/9468618) | 1.4 GTE appears in belt-kit fitment lists; same EA211 block |
| `VW_EA288_20_TDI` | Volkswagen Passat, Tiguan, Transporter | 3 | Belt | Belt | [parts catalogue / kit listing](https://dieselgeek.com/en-ca/products/deluxe-ea288-timing-belt-kit-for-golf-jetta-beetle-passat-and-audi-a3) |  |
| `VW_VR6_32_36` | Volkswagen Golf, Passat, Touareg | 3 | Chain | Chain | [parts catalogue / kit listing](https://www.ecstuning.com/b-genuine-volkswagen-audi-parts/ultimate-timing-chain-kit/021198509kt2/) |  |
| `AUDI_EA888_18_MULTITRONIC` | Audi A4, A5 | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.shopdap.com/timing-chain-kit-for-1-8t-gen-3.html) | EA888 1.8 |
| `BYD_DMI_15_HYBRID` | BYD Sealion 6, Shark 6 | 2 | Chain | Not confirmed | none found | no source found |
| `FIAT_FIRE_12_14` | Fiat 500, Punto | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO10180403.html) |  |
| `FORD_ECOBOOST_15_4CYL` | Ford Escape, Focus | 2 | Belt | Belt | corrected in 086 |  |
| `FORD_ECOBOOST_16_TURBO` | Ford Fiesta, Kuga | 2 | Belt | Belt | corrected in 086 |  |
| `HKM_BETA_20_BELT` | Hyundai Tucson; Kia Sportage | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tck284a-timing-component-kit/SPO3378273.html) |  |
| `HOL_GM_FAMILY1_16_18` | Holden Barina, Cruze | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tck338-timing-component-kit/SPO3378333.html) |  |
| `HOL_LS_V8` | Holden Commodore | 2 | Chain | Chain | [parts catalogue / kit listing](https://krenbits.com/products/em-timing-chain-for-holden-commodore-vz-ve-vf-6-0l-l76-l77-l98-ls2-6-2l-ls3) |  |
| `HON_J_SERIES_V6` | Honda Legend, Odyssey | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO8926431.html) |  |
| `HON_K20_20` | Honda Civic Type R, Integra Type R | 2 | Chain | Chain | [parts catalogue / kit listing](https://jhpusa.com/collections/honda/products/honda-k24w-k20c2-l15-timing-chain-tensioner) |  |
| `LDV_MAXUS_DIESEL` | LDV D90, T60 | 2 | Belt | Belt | corrected in 086 |  |
| `LEX_2URGSE_50_V8` | Lexus IS-F, RC-F | 2 | Chain | Chain | [parts catalogue / kit listing](https://partsology.com/collections/lexus-ls460/products/timing-chain-kit-lexus-toyota-gs-f-gx460-ls460-ls600h-rc-tundra-is-sequoia-gs460-08-16-4-6l-5-0l-tk978c) |  |
| `LR_50_SC_V8` | Land Rover Range Rover, Range Rover Sport | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.paddockspares.com/da3416-timing-chain-kit-5-0l-aj133-3-0l-aj126.html) |  |
| `LR_INGENIUM_20_PETROL` | Land Rover Discovery Sport, Range Rover Evoque | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.johncraddockltd.co.uk/da3820-fai-timing-chain-kit-aj200p-2-litre.html) |  |
| `MAZ_13B_ROTARY` | Mazda RX-7, RX-8 | 2 | Neither | Neither | not checked (electric or rotary) |  |
| `MAZ_MZR_23_L3` | Mazda Mazda6, Mazda6/Atenza | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.walmart.com/ip/429620998) |  |
| `MAZ_SKYACTIVG_15` | Mazda CX-3, Mazda2/Demio | 2 | Chain | Chain | [manual](https://mazda3.neocities.org/esicont/srvc/html/id0110h6801000) | service manual excerpt, chain removal |
| `MB_M274_20_TURBO` | Mercedes-Benz C200, GLC200 | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.ebay.com/p/1125086146) |  |
| `MG_SAIC_15_NA` | MG MG3, ZS | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.lasertools.co.uk/pis\8678_PIS.pdf) |  |
| `MG_SAIC_15_TURBO` | GWM Haval Jolion; MG HS | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.lasertools.co.uk/pis\8678_PIS.pdf) |  |
| `MIT_4D56_25_DIESEL` | Mitsubishi Triton | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-belt-kit-wp-for-mitsubishi-express-pajero-triton-4d55-4d55t-4d56-4d56t_p1070676) |  |
| `MIT_4N15_24_DIESEL` | Mitsubishi Pajero Sport, Triton | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-timing-chain-kit/SPO10513086.html) |  |
| `MIT_OUTLANDER_PHEV_24` | Mitsubishi Outlander, Outlander PHEV | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.fridayparts.com/9-pieces-timing-chain-kit-mn183891-for-mitsubishi-engine-4b12-4b11-lancer) | 4B12 family |
| `NIS_ZD30_30_DIESEL` | Nissan Caravan, Patrol | 2 | Chain | Chain | corrected in 086 |  |
| `PSA_DV6_16_HDI` | Citroen Berlingo; Peugeot Partner | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-belt-kit-for-citroen-peugeot-dv6c-dv6dted-volvo-c30-v40-d4162t-1-6l_p1069430) |  |
| `PSA_DW10_20_HDI` | Citroen C5; Peugeot 3008 | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO10205573.html) |  |
| `REN_K4M_16_16V` | Renault Clio, Megane | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO10205584.html) |  |
| `SUB_EZ30_EZ36_H6` | Subaru Legacy | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.exclusivemotors.co.nz/products/2006-2009-subaru-legacy-ez30d-3-0l-timing-chain-kit-13144aa090-13144aa012-13144aa021-13144aa031-13144aa051-13142aa020) |  |
| `SUZ_K10C_10_TURBO` | Suzuki Every, Hustler | 2 | Chain | Not confirmed | none found | no source found |
| `TOY_1HZ_42_DIESEL_I6` | Toyota Land Cruiser 105, Land Cruiser 80 | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tckh1059-timing-component-kit/SPO3378413.html) |  |
| `TOY_1KRFE_10` | Toyota Vitz | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.masuma.com/index/goods_detail/Engine_Systems/TIMING_CHAIN_KIT/MGR_1008/10052) |  |
| `TOY_1KZTE_30_TDIESEL` | Toyota Hiace, Prado | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tck988-timing-component-kit/SPO3378408.html) |  |
| `TOY_1VDFTV_45_V8_DIESEL` | Toyota Land Cruiser, Land Cruiser 70 | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-timing-chain-kit/SPO10513121.html) |  |
| `TOY_1ZZFE_18` | Toyota Corolla, Wish | 2 | Chain | Chain | [marketplace listing (weak)](https://www.ebay.com/p/1681474050) | 1ZZ chain kit |
| `TOY_4GRFSE_25_V6` | Toyota Mark X | 2 | Chain | Chain | [parts catalogue / kit listing](https://www.maceengineering.com.au/timing-chain-kit/lexus-TC663) |  |
| `TOY_M15AFKS_15` | Toyota Yaris, Yaris Cross | 2 | Chain | Chain | [motoring reference](https://toyota-club.net/files/faq/20-08-01_faq_df_r3_en.htm) |  |
| `TOY_M20AFXS_20_HYBRID` | Toyota C-HR, Corolla Cross | 2 | Chain | Chain | [motoring reference](https://toyota-club.net/files/faq/18-03-20_faq_df_r4_eng.htm) |  |
| `VW_EA113_20_TFSI` | Audi S3; Volkswagen Golf | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.vagparts.com.au/products/530044510) | belt plus a short cam chain |
| `VW_EA189_16_TDI` | Volkswagen Golf, Polo | 2 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO8924709.html) |  |
| `AUDI_42_FSI_V8` | Audi RS4 | 1 | Chain | Chain | [motoring reference](https://www.audizine.com/threads/timing-chain-guide-and-maintenace.495708/) |  |
| `AUDI_42_TDI_V8` | Audi Q7 | 1 | Chain | Chain | [manual](https://www.manualslib.com/manual/1083313/Audi-A8-2003.html?page=141) | Audi workshop manual pages |
| `BMW_N46_N43_20` | BMW 320i | 1 | Chain | Chain | [parts catalogue / kit listing](https://shop.bmw.co.uk/8504/genuine-top-open-timing-chain-repair-kit-value-line-48x6x27cm-11-31-2-420-018) |  |
| `FIAT_F1A_23_MULTIJET` | Fiat Ducato | 1 | Belt | Belt | corrected in 086 |  |
| `FIAT_MULTIAIR_14T` | Fiat 595 | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-belt-kit-for-abarth-alfa-romeo-fiat-169a3-198a4-199a8-940a2-312a3-312a1_p1069712) |  |
| `FORD_DURATEC_16_SIGMA` | Ford Fiesta | 1 | Belt | Belt | [parts catalogue / kit listing](https://shop.ford.co.uk/products/ford-fiesta-mondeo-focus-c-max-timing-cam-belt) |  |
| `FORD_DURATEC_20_MZR` | Ford Mondeo | 1 | Chain | Chain | [motoring reference](https://www.fordbook.ru/en/mondeo/4/power/engine/zamena-cepi-privoda-gazoraspredelitelnogo-mehanizma-dvigateley-duratec) |  |
| `FORD_DURATEC_23_MZR` | Ford Mondeo | 1 | Chain | Chain | [parts catalogue / kit listing](https://partsology.com/products/timing-chain-kit-ford-focus-03-04-2-3l-tk449) |  |
| `FORD_DURATORQ_TDCI_16` | Ford Fiesta | 1 | Belt | Belt | [parts catalogue / kit listing](https://shop.ford.co.uk/products/ford-focus-fiesta-tdci-timing-cam-belt-kit-water-pump) |  |
| `FORD_DURATORQ_TDCI_18` | Ford Focus | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.ebay.com/itm/Ford-Fiesta-2000-2002-Timing-Belt-Kit-1-8-TDdi-Mk5-Dayco-KTB251-/335120360211) |  |
| `FORD_DURATORQ_TDCI_20` | Ford Mondeo | 1 | Belt | Belt | [parts catalogue / kit listing](https://shop.ford.co.uk/products/ford-focus-fiesta-tdci-timing-cam-belt-kit-water-pump) |  |
| `FORD_DURATORQ_TDCI_24_TRANSIT` | Ford Transit | 1 | Chain | Chain | corrected in 086 |  |
| `FORD_ECOBLUE_15_DIESEL` | Ford Fiesta | 1 | Belt | Belt | [marketplace listing (weak)](https://www.ebay.ie/itm/262832912341) | 1.5 EcoBlue kit listing |
| `FORD_ECOBLUE_20_DIESEL` | Ford Transit | 1 | Belt | Belt | [parts catalogue / kit listing](https://shop.ford.co.uk/products/transit-2-0-ecoblue-130-180bhp-2016) |  |
| `FORD_ECOBOOST_10_3CYL` | Ford Fiesta | 1 | Belt | Belt | [parts catalogue / kit listing](https://shop.ford.co.uk/products/focus-mondeo-fiesta-1-0-ecoboost-timing-cam-belt) |  |
| `FORD_ECOBOOST_23_4CYL` | Ford Mustang | 1 | Chain | Chain | [parts catalogue / kit listing](https://www.mountuneusa.com/products/timing-chain-20l23l-ecoboost) |  |
| `FORD_ESCORT_ZETEC_16` | Ford Escort | 1 | Belt | Belt | [parts catalogue / kit listing](https://shop.ford.co.uk/products/ford-fiesta-mondeo-focus-c-max-timing-cam-belt) |  |
| `FORD_KUGA_25_DURATEC` | Ford Kuga | 1 | Chain | Belt | [parts catalogue / kit listing](https://www.jeffersonfordparts.com.au/ford-timing-belt-kit-kuga-te-2.5l-duratec) | changed by 087; page covers all Kuga TE 2.5 petrol |
| `FORD_MONDEO_25_DURATEC_V6` | Ford Mondeo | 1 | Chain | Chain | corrected in 086 |  |
| `FORD_P4AT_22_TDCI` | Ford Ranger | 1 | Chain | Chain | corrected in 086 |  |
| `FORD_SIGMA_13_14` | Ford Fiesta | 1 | Belt | Belt | [parts catalogue / kit listing](https://shop.ford.co.uk/products/ford-fiesta-mondeo-focus-c-max-timing-cam-belt) |  |
| `FORD_ZETEC_18_ZETEC_E` | Ford Focus | 1 | Belt | Belt | [parts catalogue / kit listing](https://shop.ford.co.uk/products/ford-mondeo-focus-16v-timing-cam-belt-kit) |  |
| `FORD_ZETEC_20_ZETEC_E` | Ford Mondeo | 1 | Belt | Belt | [parts catalogue / kit listing](https://shop.ford.co.uk/products/ford-mondeo-focus-16v-timing-cam-belt-kit) |  |
| `GM_ECOTEC3_53_62_V8` | Chevrolet Silverado | 1 | Chain | Not confirmed | none found | only a tensioner part listing |
| `GWM_4N20_20_TURBO` | GWM Haval H6 | 1 | Chain | Chain | [motoring reference](https://mymotorlist.com/engines/great-wall/gw4n20/) |  |
| `HKM_ALPHA_14_16_BELT` | Hyundai Getz | 1 | Belt | Belt | [marketplace listing (weak)](https://www.partsinmotion.co.uk/car-parts/engine-parts/timing-belt-kits/blue-print-timing-belt-kit-adg073755-detail) | Getz 1.4/1.6 belt kit fitment |
| `HKM_D4CB_25_DIESEL` | Hyundai iLoad | 1 | Chain | Chain | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/machter-timing-chain-kit/SPO10429183.html) |  |
| `HOL_ECOTEC_38_V6` | Holden Commodore | 1 | Chain | Chain | [parts catalogue / kit listing](https://www.maceengineering.com.au/timing-chain-kit/holden-commodore-TC660-C) |  |
| `HOL_LWN_28_DURAMAX` | Holden Colorado | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tck344-timing-comp-kit/SPO6841435.html) |  |
| `HON_B_SERIES_16_18_20` | Honda CR-V | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-belt-kit-for-honda-crv-b20b1-b20b3-b20b8-integra-b18a1-b18b1-b18b2_p1069754) |  |
| `HON_F_SERIES_20_22_23` | Honda Accord | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tck244-timing-component-kit/SPO3378250.html) |  |
| `HON_LDA_IMA_HYBRID` | Honda Fit Hybrid | 1 | Chain | Chain | [parts catalogue / kit listing](https://www.buycarparts.co.uk/febi-bilstein/15256325) | febi chain kit for 1.3 IMA |
| `LR_224DT_22_DIESEL` | Land Rover Range Rover Evoque | 1 | new | Belt | [parts catalogue / kit listing](https://rimmerbros.com/ItemList--Range-Rover-Evoque-L538-22L-Turbo-Diesel-Timing-Belts-Kits-Covers--m-21616) | new in 087; the same page also lists a chain kit for this engine (it has a short secondary chain) |
| `MAZ_B6_BP_FS_LEGACY` | Mazda MX-5 | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-belt-kit-for-ford-laser-kj-kl-km-mazda-323-ba-mx5-na-nb-b6-bp-bpt-dohc_p1069461) |  |
| `MAZ_BT50_TF_30_DIESEL` | Mazda BT-50 | 1 | Chain | Chain | [motoring reference](https://www.carsales.com.au/editorial/details/mazda-bt-50-faqs-126846) | Isuzu 3.0, steel timing chain |
| `MAZ_CX5_KF_20_SKYACTIVG_MHEV` | Mazda Mazda3 | 1 | Chain | Chain | [manual](https://mazda3.neocities.org/esicont/srvc/html/id0110h6801000) | same SkyActiv-G 2.0 engine |
| `MAZ_CX60_33_INLINE6_DIESEL` | Mazda CX-60 | 1 | Chain | Chain | [motoring reference](https://minbilkoll.se/kamrem/mazda/cx-60/) |  |
| `MAZ_CX90_34_TURBO_INLINE6` | Mazda CX-90 | 1 | Chain | Chain | [motoring reference](https://mymotorlist.com/engines/mazda/h3-vpts/) |  |
| `MAZ_FS_18_LEGACY` | Mazda 626 | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tck228-timing-component-kit/SPO3378239.html) |  |
| `MAZ_KL_30_V6` | Mazda MPV | 1 | Chain | Chain | corrected in 086 |  |
| `MAZ_MAZDA6_GG_L_23_MPS` | Mazda Mazda6 | 1 | Chain | Chain | [parts catalogue / kit listing](https://www.ebay.com/itm/Timing-Chain-Kit-07-13-Mazda-3-6-Mazdaspeed-CX-7-Turbo-2-3L-DOHC-w-o-Gears-/253580487515) |  |
| `MAZ_MX30_BEV` | Mazda MX-30 | 1 | Neither | Neither | not checked (electric or rotary) |  |
| `MAZ_MZRCD_20_DIESEL` | Mazda Mazda6 | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-belt-kit-for-mazda-3-bk-mazda-6-gg-rf-2-0l-turbo-diesel_p1032038) |  |
| `MAZ_MZRCD_22_DIESEL` | Mazda Mazda6 | 1 | Chain | Chain | [parts catalogue / kit listing](https://www.manomano.co.uk/p/timing-chain-kit-wcrank-gear-for-mazda-cx7-3-6-mzr-cd-22-diesel-r2aa2008-2012-84152630) |  |
| `MAZ_MZR_16_BK` | Mazda Mazda3 | 1 | Chain | Chain | [parts catalogue / kit listing](https://www.winparts.ie/engine-parts-accessories/timing-and-belts/timing-chain/c1175/timing-chain-kit/p1240827.html) | Z6 1.6 |
| `MAZ_PEHEV_25_CX60` | Mazda CX-60 | 1 | Chain | Chain | [motoring reference](https://minbilkoll.se/kamrem/mazda/cx-60/) |  |
| `MAZ_RF_16_SKYACTIVG_MX5` | Mazda MX-5 | 1 | Chain | Chain | [marketplace listing (weak)](https://www.ebay.com/itm/175687535944) | MX-5 1.5 chain kit |
| `MAZ_SKYACTIVD_18` | Mazda CX-3 | 1 | Chain | Chain | [marketplace listing (weak)](https://www.repco.co.nz/parts-finder/2019-mazda-3/timing-belt-kit) | Repco: metal chain |
| `MAZ_SKYACTIVG_25T` | Mazda Mazda6 | 1 | Chain | Not confirmed | none found | no source found for the 2.5 turbo |
| `MAZ_SKYACTIVX_20` | Mazda Mazda3 | 1 | Chain | Chain | [motoring reference](https://cochesconcadena.com/en/mazda/3/) |  |
| `MINI_B38_15_TURBO` | Mini Cooper | 1 | Chain | Chain | [parts catalogue / kit listing](https://www-graviton.turnermotorsport.com/p-27838476-timing-chain-replacement-kit/) |  |
| `MIT_3A92_3B20_10_12` | Mitsubishi Mirage | 1 | Chain | Chain | [parts catalogue / kit listing](https://www.enginepartsonly.com/2015-mitsubishi-mirage-1.2l-engine-timing-chain-kit-tk4365ze4) |  |
| `MIT_4G15_4G18_15_16` | Mitsubishi Lancer | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tck289-timing-component-kit/SPO3378280.html) | 4G15; 4G18 not separately listed |
| `MIT_4G63_20_TURBO` | Mitsubishi Lancer EVO | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tckh167b-timing-component-kit/SPO3378419.html) |  |
| `MIT_4M41_32_DIESEL` | Mitsubishi Pajero | 1 | Chain | Chain | [parts catalogue / kit listing](https://partsouq.com/en/shop/product/ME192230-mitsubishi-chain-valve-timing/13007199) |  |
| `MIT_6G72_6G74_V6` | Mitsubishi Pajero | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tck259-timing-component-kit/SPO3378257.html) |  |
| `MIT_IMIEV_BEV` | Mitsubishi i-MiEV | 1 | Neither | Neither | not checked (electric or rotary) |  |
| `NIS_SR20_20` | Nissan Primera | 1 | Chain | Chain | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-timing-chain-kit/SPO10513109.html) |  |
| `NIS_VK56_56_V8` | Nissan Patrol | 1 | Chain | Chain | [parts catalogue / kit listing](https://patrolapart.com.au/product/genuine-nissan-patrol-y62-vk56-56l-timing-chain-kit) |  |
| `RAM_HEMI_57_V8` | Ram 1500 | 1 | Chain | Chain | [parts catalogue / kit listing](https://www.quadratec.com/p/melling/timing-set-07-15-jeep-grand-cherokee-wk-and-wk2-57l-or-64l-hemi-engines) |  |
| `REN_K9K_15_DCI` | Renault Clio | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-k025578xs-timing-component-kit/SPO3917175.html) |  |
| `SUB_EE20_20_DIESEL` | Subaru Outback | 1 | Chain | Chain | corrected in 086 |  |
| `SUB_FA20DIT_20_TURBO` | Subaru WRX | 1 | new | Chain | [parts catalogue / kit listing](https://www.fastwrx.com/products/subaru-fa-motor-timing-chain) | new in 087 |
| `SUZ_G13BB_13` | Suzuki Jimny | 1 | new | Belt | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-belt-kit-water-pump-for-suzuki-jimny-sn413-1998-2002-g13bb-1-3l-sohc_p1138051) | new in 087 |
| `TOY_1ZRFE_16` | Toyota Corolla | 1 | Chain | Chain | [motoring reference](https://toyota-club.net/files/faq/12-11-01_faq_zr-engine_eng.htm) |  |
| `TOY_2GDFTV_24_DIESEL` | Toyota Hilux | 1 | Chain | Chain | [parts catalogue / kit listing](https://www.maceengineering.com.au/timing-chain-kit/toyota-TC417) |  |
| `TOY_2KDFTV_25_DIESEL` | Toyota Hilux | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tckh1511-timing-component-kit/SPO3378414.html) |  |
| `TOY_3MZFE_33_V6` | Lexus RX330 | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.bunnings.com.au/timing-belt-kit-for-lexus-es300-rx330-rx400h-toyota-estima-kluger-1mz-fe-3mz-fe_p1069403) |  |
| `TOY_4AFE_7AFE_16_18` | Toyota Corolla | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO8925591.html) |  |
| `TOY_5LE_30_DIESEL` | Toyota Hilux | 1 | Belt | Not confirmed | none found | no source found |
| `TOY_5VZFE_34_V6` | Toyota Prado | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/gates-tck271-timing-component-kit/SPO3378266.html) |  |
| `TOY_8NRFTS_12T` | Toyota C-HR | 1 | Chain | Chain | [motoring reference](https://www.autohints.com/toyota-8nr-fts-12l-116hp-inline-4-cylinder-engine-14490) |  |
| `TOY_F33AFTV_33_V6_DIESEL` | Toyota Land Cruiser | 1 | Chain | Not confirmed | none found | no source found |
| `VW_25_TDI_I5_T5` | Volkswagen Transporter | 1 | Chain | Gears? | [sources conflict](https://www.everand.com/article/526010329/Valued-Workhorse) | article, forum and a technical document say gear-driven (no belt or chain); one Autodoc guide says chain |
| `VW_30_TDI_V6_AMAROK` | Volkswagen Amarok | 1 | Chain | Chain | [motoring reference](https://mymotorlist.com/engines/volkswagen/ea897/ddxc/) | also Amarok parts pages |
| `VW_EA111_12_TSI` | Volkswagen Polo | 1 | Chain | Chain | [parts catalogue / kit listing](https://spareto.com/products/aic-timing-chain-kit/59768set) |  |
| `VW_EA189_20_TDI_AMAROK` | Volkswagen Amarok | 1 | Belt | Belt | [parts catalogue / kit listing](https://superspares.com.au/gates-timing-belt-kit-for-vw-golf-vi-5k1-aj5-jetta) | Amarok BiTDI CNEA/CSHA listed |
| `VW_EA211_12_TSI` | Volkswagen Golf | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO10263209.html) |  |
| `VW_EA211_14_TSI_TC` | Volkswagen Golf | 1 | Belt | Belt | [parts catalogue / kit listing](https://www.supercheapauto.com.au/p/basco-engine-timing-belt-kit/SPO10263209.html) |  |
