# Land surface temperature and surface urban heat island workflow, Nawalpur District, Nepal

A two-stage geospatial workflow for annual land surface temperature (LST) analysis, 2013–2025:

1. **Google Earth Engine** builds annual Landsat 8/9 composites (LST, spectral indices, terrain, land cover).
2. **Python** (one Jupyter notebook) turns the exported rasters into municipality-level trends, driver models, spatial statistics and map figures.

Study area: Nawalpur District, Bagmati Province, Nepal (eight municipalities plus the Chitwan National Park buffer that lies inside the district).

> **Status.** This workflow supports a manuscript that is in preparation and not yet published. The repository contains code only. No results tables are included.

## Pipeline

| Stage | File | What it does |
|---|---|---|
| 1a | `gee/02a_lst_indices_2013_2019.js` | Annual Landsat 8 composites for 2013–2019 → one multiband GeoTIFF per year |
| 1b | `gee/02b_lst_indices_2020_2025.js` | Same for 2020–2025 (Landsat 9 is merged in from 2022) |
| 1c | `gee/03_dem_slope.js` | SRTM elevation and slope on the same 30 m grid |
| 1d | `gee/04_esa_worldcover.js` | ESA WorldCover 2021 clipped to the district |
| 2 | `notebook/Nawalpur_UHI_Full_Pipeline.ipynb` | Statistics, models, spatial analysis and maps |

### Stage 1: Earth Engine

- **Data:** Landsat 8/9 Collection 2 Level-2 (`LANDSAT/LC08/C02/T1_L2`, `LANDSAT/LC09/C02/T1_L2`).
- **Season window:** 1 March to 27 May of each year. `filterDate` treats the end date as exclusive, so `WINDOW_END_DAY = 28`. The scripts can widen to February–June if a year has no scenes; for 2013–2025 this was never needed.
- **Scene filter:** scene-level `CLOUD_COVER < 60` (`MAX_SCENE_CLOUD`).
- **Pixel mask:** `QA_PIXEL` cloud, cloud-shadow and snow bits.
- **Scaling:** optical bands × 0.0000275 − 0.2; thermal band × 0.00341802 + 149.0 (Kelvin), then − 273.15.
- **LST:** taken from the Collection 2 Level-2 Surface Temperature band (`ST_B10`), not recomputed.
- **Composite:** per-pixel median, clipped to the district, exported at 30 m in EPSG:32645.
- **Bands (in this order):** `LST`, `NDVI`, `NDBI`, `MNDWI`, `BSI`, `NDISI`, `UTFVI`.

To run the scripts, replace `ROI_ASSET` at the top of each file with your own FeatureCollection of the Nawalpur District boundary, then start the export tasks in the Earth Engine **Tasks** tab.

### Stage 2: Python notebook

The notebook runs top to bottom and covers:

1. Loading the district boundary and checking that every yearly raster shares one grid.
2. Pixel-level extraction for all years and aggregation by municipality and year.
3. Per-municipality trends: Mann–Kendall test and Theil–Sen slope.
4. LST anomaly relative to the district mean, and an LST–NDVI trend consistency check.
5. Pixel-level correlation matrix, OLS regression with variance inflation factors, and Random Forest with feature importance and SHAP.
6. Municipality-wise OLS and Random Forest (driver heterogeneity).
7. Global and local Moran's I (Queen contiguity).
8. Land-cover integration: ESA WorldCover 2021 (single epoch) and year-matched ICIMOD NLCMS (2013–2022). The surface urban heat island (SUHI) intensity is the mean LST of built-up pixels minus the mean LST of a vegetation reference (WorldCover: tree cover and grassland; NLCMS: forest). A Kruskal–Wallis test compares LST across land-cover classes.
9. Publication-style LST and land-cover maps for each year, plus a multi-panel composite.

Random seeds are fixed (`random_state=42` for sampling, train/test splits and Random Forests; `np.random.seed(42)` before the Moran permutation tests).

## Inputs (not included)

Place the inputs under `notebook/data/`:

```
data/
  rasters/    Nawalpur_Indices_2013.tif … Nawalpur_Indices_2025.tif
              Nawalpur_DEM_Slope.tif
              Nawalpur_ESA_WorldCover_2021.tif
  boundary/   Nawalpur.shp          (fields: LOCAL, DISTRICT, TYPE)
  landcover/  lc2013.tif … lc2022.tif   (ICIMOD NLCMS)
  assets/     compass_clean.png     (optional north-arrow image)
```

Public data sources: Landsat Collection 2 Level-2 (USGS / Earth Engine Data Catalog), SRTM (NASA/USGS), ESA WorldCover (https://esa-worldcover.org), ICIMOD Regional Database System (https://rds.icimod.org).

## Using your own paths

By default the notebook reads its inputs from `notebook/data/` (layout above). If your data is stored elsewhere, create a file `notebook/local_config.py` that defines any of `RASTER_DIR`, `SHAPEFILE_PATH`, `ICIMOD_DIR`, `COMPASS_PATH`, `RAW_COMPASS_PATH` and `OUTPUT_DIR`; the notebook imports it automatically if it exists. The file is listed in `.gitignore`, so machine-specific paths never end up in the repository. Example:

```python
import os
RASTER_DIR = r"D:\gis\nawalpur\rasters"
SHAPEFILE_PATH = r"D:\gis\nawalpur\Nawalpur.shp"
OUTPUT_DIR = os.path.join(RASTER_DIR, "python_outputs")
```

## Setup

```bash
pip install -r requirements.txt
jupyter lab notebook/Nawalpur_UHI_Full_Pipeline.ipynb
```

## Notes and limitations

- The WorldCover layer is a single 2021 snapshot applied to all years. The NLCMS layer is year-matched but has a known change in production batch between 2019 and 2020, so SUHI from NLCMS is reported by batch.
- With the settings above, each annual composite uses between 6 and 21 scenes (fewest in 2013, most in 2022).
- LST comes from the USGS Surface Temperature product and is not validated against in-situ measurements in this workflow.

## Author

Indra Kumar Subedi, Department of Geomatics Engineering, IOE Paschimanchal Campus, Tribhuvan University, Pokhara, Nepal.
