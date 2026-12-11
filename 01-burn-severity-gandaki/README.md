# Forest Burn Severity in Gandaki Province, Nepal (2019-2025): Sentinel-2, dNBR and Google Earth Engine

Seven-year, 10 m, forest-restricted burn severity record for Gandaki Province, built in Google Earth Engine (JavaScript) with area and statistics computed in Python. This folder holds a simplified single-season example script and a summary of the full study (see "What is in this folder").

![Burn severity map for Gandaki Province: dNBR classes, spring 2023 to spring 2024 (simplified example script)](images/burn_severity_map.png)

*Output of the example script in this folder (March-May 2023 vs March-May 2024, all land cover, QA60 cloud mask). It is not the forest-restricted multi-year analysis described below.*

## Question
How much forest burned in Gandaki Province each year from 2019 to 2025, how severe were the fires, where do they recur, and do satellite-detected burns agree with government fire-incident records?

## Data
| Dataset | Product | Role |
|---|---|---|
| Sentinel-2 L2A | `COPERNICUS/S2_SR_HARMONIZED` | Burn severity input |
| Cloud Score+ | `GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED` | Cloud and shadow mask (score >= 0.50) |
| SRTM DEM | `USGS/SRTMGL1_003` | Elevation, slope, aspect |
| National land cover (ICIMOD, 2022) | 30 m | Forest mask |
| BIPAD disaster portal | Verified forest-fire incidents, municipality level, 2021-2025 | Validation |

## Method
1. For each year, build median composites for a pre-fire window (mid-February to end of March) and a post-fire window (mid-April to mid-June), masked with Cloud Score+ and restricted to forest pixels.
2. Compute NBR = (B8 - B12) / (B8 + B12), dNBR = NBR(pre) - NBR(post), and RdNBR following Miller and Thode (2007).
3. Classify dNBR with USGS FIREMON thresholds (Key and Benson, 2006). Low severity or above counts as burned.

| dNBR | Class |
|---|---|
| below -0.10 | Enhanced regrowth |
| -0.10 to 0.10 | Unburned |
| 0.10 to 0.27 | Low |
| 0.27 to 0.44 | Moderate-low |
| 0.44 to 0.66 | Moderate-high |
| 0.66 and above | High |

4. In Python (rasterio, GeoPandas, rasterstats, SciPy): burned area per class, Spearman correlation of severity with elevation and slope, a 0-7 fire-recurrence count per forest pixel, and a municipality-level comparison with BIPAD incidents.

## Results (from the unpublished manuscript)
- **Burned forest:** 722,339 ha over seven years, a mean of 103,191 ha per year. The peak was 2024 (179,885 ha) and the lowest year was 2025 (54,260 ha).
- **Severity:** Low severity made up 76.5% to 87.9% of burned area each year. High severity never exceeded 1.10%, which points to surface fires rather than stand-replacing fires.
- **Terrain:** 64.5% of burned forest lies below 2,000 m. Correlations of severity with elevation (pooled rho = 0.045) and slope (pooled rho = -0.046) are weak, and the sign for elevation changes between years.
- **Recurrence:** 39.7% of forest burned in at least one year and 12.5% burned in three or more years. The highest recurrence is in the western Baglung/Myagdi mid-hills and the southern Terai fringe.
- **Validation:** Burned area agrees only weakly with BIPAD incident counts (rho = 0.104, p = 0.029, n = 440 municipality-years). Reporting is concentrated near Pokhara, and 45 of 85 municipalities had no verified incident.

| Year | Burned (ha) | Low | Mod-low | Mod-high | High |
|---|---|---|---|---|---|
| 2019 | 107,324 | 82,079 | 18,514 | 5,547 | 1,184 |
| 2020 | 80,823 | 70,319 | 8,323 | 1,917 | 264 |
| 2021 | 120,790 | 101,858 | 17,187 | 1,702 | 43 |
| 2022 | 76,562 | 62,526 | 10,433 | 3,099 | 505 |
| 2023 | 102,695 | 85,527 | 15,357 | 1,752 | 59 |
| 2024 | 179,885 | 151,616 | 24,306 | 3,732 | 231 |
| 2025 | 54,260 | 47,693 | 5,906 | 628 | 33 |

Associated manuscript (unpublished, in preparation): Subedi, I.K., *Spatiotemporal Assessment of Forest Fire Burn Severity in Gandaki Province, Nepal, Using Sentinel-2 Imagery and Google Earth Engine (2019-2025)*. These results are preliminary until the paper is peer reviewed.

## Limitations (from the manuscript)
- BIPAD records start in 2021, so validation covers five of the seven years.
- The compositing windows are fixed calendar windows and may not match the timing of each fire.
- Validation is at municipality level. There is no pixel-level confusion-matrix accuracy assessment.
- No climate covariates (rainfall, temperature, drought) are included.

## What is in this folder
- `burn_severity_dnbr.js`: a simplified example for one season pair (March-May 2023 vs March-May 2024). It uses the QA60 cloud mask, no forest mask and no RdNBR, so it does not reproduce the numbers above. Its legend shows four classes while the map uses six.
- Earth Engine script: [Open the example script in the Code Editor](https://code.earthengine.google.com/4ba1d54c8e87ed021708b78ee2e9dc42)
- The full annual workflow (Cloud Score+, forest mask, RdNBR, Python statistics) is not yet in this repository.

## How to run the example
1. Open the script link above in the [Earth Engine Code Editor](https://code.earthengine.google.com/).
2. Click Run. It reads the public boundary asset `projects/indra-my-user/assets/GANDAKI`, or you can replace it with your own boundary.
3. Change the four date variables to compare other seasons.

## Author
Indra Kumar Subedi, Geospatial Engineer, Pokhara, Nepal. [LinkedIn](https://www.linkedin.com/in/indra-kumar-subedi-203988212/)
