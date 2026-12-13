/**************************************************************
 Nawalpur District LST-UHI Project
 Script: 04_ESA_WorldCover_Export.js

 Purpose:
 Extract ESA WorldCover 2021 (v200) land cover for the Nawalpur
 district ROI. Used for descriptive/visual LULC context only —
 NOT for multi-temporal classification (see methodology note:
 custom multi-year classification was abandoned due to
 documented Landsat 5/7 -> 8/9 spectral index inconsistencies).

 Author: Indra
***************************************************************/

// ================================
// ROI — Full Nawalpur District
// ================================
// Replace with your own FeatureCollection of the Nawalpur District boundary.
var ROI_ASSET = 'projects/YOUR_PROJECT/assets/Nawalpur';
var roi = ee.FeatureCollection(ROI_ASSET);

Map.centerObject(roi, 10);
Map.addLayer(roi, {color: 'red'}, 'Nawalpur District ROI');

// ================================
// Load ESA WorldCover v200 (2021)
// ================================
var worldcover = ee.ImageCollection('ESA/WorldCover/v200').first().clip(roi);

// ESA WorldCover class codes (from official ESA documentation):
// 10 Tree cover | 20 Shrubland | 30 Grassland | 40 Cropland
// 50 Built-up | 60 Bare/sparse vegetation | 70 Snow/ice
// 80 Permanent water bodies | 90 Herbaceous wetland
// 95 Mangroves | 100 Moss and lichen

var classNames = {
  10: 'Tree cover',
  20: 'Shrubland',
  30: 'Grassland',
  40: 'Cropland',
  50: 'Built-up',
  60: 'Bare/sparse vegetation',
  70: 'Snow/ice',
  80: 'Permanent water',
  90: 'Herbaceous wetland',
  95: 'Mangroves',
  100: 'Moss/lichen'
};

// ================================
// Display
// ================================
var visParams = {bands: ['Map']};  // WorldCover has its own built-in palette
Map.addLayer(worldcover, visParams, 'ESA WorldCover 2021');

// ================================
// Area per class (km²) — single reduceRegion call, no per-pixel loop
// ================================
var pixelAreaImage = ee.Image.pixelArea().divide(1e6); // km² per pixel

var areaByClass = pixelAreaImage.addBands(worldcover.select('Map')).reduceRegion({
  reducer: ee.Reducer.sum().group({
    groupField: 1,
    groupName: 'class'
  }),
  geometry: roi.geometry(),
  scale: 10,           // WorldCover native resolution
  maxPixels: 1e10,
  bestEffort: true,
  tileScale: 4
});

print('Land cover area by class (km²):', areaByClass);

// ================================
// Export the clipped WorldCover raster (for your map figure)
// ================================
Export.image.toDrive({
  image: worldcover.select('Map').toByte(),
  description: 'Nawalpur_ESA_WorldCover_2021',
  fileNamePrefix: 'Nawalpur_ESA_WorldCover_2021',
  folder: 'Nawalpur_LST_UHI_Project',
  region: roi.geometry(),
  scale: 10,
  crs: 'EPSG:32645',
  maxPixels: 1e10
});
