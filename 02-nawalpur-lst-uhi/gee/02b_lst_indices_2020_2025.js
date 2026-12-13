/**************************************************************
 Nawalpur District LST-UHI Project
 Script: 02b_LST_Indices_Export_Part2.js

 Purpose:
 Compute LST, NDVI, NDBI, MNDWI, NDISI, BSI, UTFVI for 2020–2025 (Landsat 8/9).

 Author: Indra Kumar Subedi

 Notes (public version):
  - Season window: Mar-May first; if a year has no scenes it would widen to
    Feb-Jun. For 2013-2025 the widening was never needed (every year has
    at least 6 scenes with the strict window).
  - Scene filter: CLOUD_COVER < MAX_SCENE_CLOUD (60).
  - LST is taken from the Collection 2 Level-2 Surface Temperature band.
  - SUHI intensity is NOT computed here; it is computed in the Python
    notebook from ESA WorldCover and ICIMOD NLCMS land cover.
***************************************************************/

// ================================
// ROI — Full Nawalpur District
// ================================
// ---- USER SETTINGS ---------------------------------------------------
// Replace with your own FeatureCollection of the Nawalpur District boundary.
var ROI_ASSET = 'projects/YOUR_PROJECT/assets/Nawalpur';
var roi = ee.FeatureCollection(ROI_ASSET);

// Scenes whose scene-level CLOUD_COVER (%) is >= this value are excluded.
var MAX_SCENE_CLOUD = 60;

// filterDate() treats the end date as exclusive, so 28 gives 1 March - 27 May
// for the Mar-May window. This is the setting used for the published rasters.
var WINDOW_END_DAY = 28;

// ================================
// Study Years (Part 2) & Season
// ================================
var years = [2020, 2021, 2022, 2023, 2024, 2025];

var seasonWindows = [
  {label: 'Mar-May (strict)', startMonth: 3, endMonth: 5},
  {label: 'Feb-Jun (widened)', startMonth: 2, endMonth: 6}
];

// ================================
// Sensor -> Standard Band Mapping
// ================================
var BAND_MAP = {
  L89: { optical: ['SR_B2', 'SR_B3', 'SR_B4', 'SR_B5', 'SR_B6', 'SR_B7'], thermal: ['ST_B10'] }
};
var STD_NAMES = ['Blue', 'Green', 'Red', 'NIR', 'SWIR1', 'SWIR2'];
var STD_THERMAL = ['Thermal'];

function preprocessLandsat(img) {
  var qa = img.select('QA_PIXEL');
  var mask = qa.bitwiseAnd(1 << 3).eq(0)
    .and(qa.bitwiseAnd(1 << 4).eq(0))
    .and(qa.bitwiseAnd(1 << 5).eq(0));

  var bands = BAND_MAP.L89;

  var optical = img.select(bands.optical)
    .multiply(0.0000275).add(-0.2)
    .rename(STD_NAMES);

  var thermal = img.select(bands.thermal)
    .multiply(0.00341802).add(149.0)
    .rename(STD_THERMAL);

  return optical.addBands(thermal)
    .updateMask(mask)
    .copyProperties(img, ['system:time_start']);
}

// L9 joins from 2022 onward for denser scene counts
function getCollectionForYear(year) {
  if (year >= 2022) {
    return ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
      .merge(ee.ImageCollection('LANDSAT/LC09/C02/T1_L2'));
  }
  return ee.ImageCollection('LANDSAT/LC08/C02/T1_L2');
}

function buildFiltered(year, window) {
  var col = getCollectionForYear(year);
  var start = ee.Date.fromYMD(year, window.startMonth, 1);
  var end = ee.Date.fromYMD(year, window.endMonth, WINDOW_END_DAY);

  return col
    .filterBounds(roi)
    .filterDate(start, end)
    .filter(ee.Filter.lt('CLOUD_COVER', MAX_SCENE_CLOUD))
    .map(preprocessLandsat);
}

function getCompositeWithFallback(year) {
  var result = null;
  var usedWindowLabel = null;

  for (var i = 0; i < seasonWindows.length; i++) {
    var filtered = buildFiltered(year, seasonWindows[i]);
    var count = filtered.size().getInfo();
    if (count > 0) {
      result = filtered;
      usedWindowLabel = seasonWindows[i].label;
      break;
    }
  }

  return {collection: result, usedYear: year, windowLabel: usedWindowLabel};
}

function computeAllIndices(composite) {
  var lst = composite.select('Thermal').subtract(273.15).rename('LST');
  var ndvi = composite.normalizedDifference(['NIR', 'Red']).rename('NDVI');
  var ndbi = composite.normalizedDifference(['SWIR1', 'NIR']).rename('NDBI');
  var mndwi = composite.normalizedDifference(['Green', 'SWIR1']).rename('MNDWI');

  var bsi = composite.expression(
    '((SWIR1 + Red) - (NIR + Blue)) / ((SWIR1 + Red) + (NIR + Blue))',
    {
      SWIR1: composite.select('SWIR1'),
      Red: composite.select('Red'),
      NIR: composite.select('NIR'),
      Blue: composite.select('Blue')
    }
  ).rename('BSI');

  var thermalStats = composite.select('Thermal').reduceRegion({
    reducer: ee.Reducer.minMax(), geometry: roi, scale: 30, bestEffort: true, tileScale: 4
  });
  var tMin = ee.Number(thermalStats.get('Thermal_min'));
  var tMax = ee.Number(thermalStats.get('Thermal_max'));
  var thermalNorm = composite.select('Thermal').subtract(tMin).divide(tMax.subtract(tMin)).rename('TIR_norm');

  var meanForNDISI = mndwi.add(composite.select('NIR')).add(composite.select('SWIR1')).divide(3);
  var ndisi = thermalNorm.subtract(meanForNDISI).divide(thermalNorm.add(meanForNDISI)).rename('NDISI');

  return lst.addBands(ndvi).addBands(ndbi).addBands(mndwi).addBands(bsi).addBands(ndisi);
}

function addUTFVI(stack) {
  var lst = stack.select('LST');
  var meanLST = ee.Number(lst.reduceRegion({
    reducer: ee.Reducer.mean(), geometry: roi, scale: 30, bestEffort: true, tileScale: 4
  }).get('LST'));
  var utfvi = lst.subtract(meanLST).divide(meanLST).rename('UTFVI');
  return stack.addBands(utfvi);
}

// ================================
// Main Loop — Part 2
// ================================
var summaryRows = [];

years.forEach(function(year) {
  var fallbackResult = getCompositeWithFallback(year);

  if (fallbackResult.collection === null) {
    print('WARNING: No imagery found for ' + year);
    summaryRows.push('Year ' + year + ' -> NO DATA FOUND (excluded)');
    return;
  }

  print('Year ' + year + ' -> window: ' + fallbackResult.windowLabel +
        ' | count: ' + fallbackResult.collection.size().getInfo());
  summaryRows.push('Year ' + year + ' -> ' + fallbackResult.windowLabel);

  var composite = fallbackResult.collection.median().clip(roi);
  var stack = computeAllIndices(composite);
  stack = addUTFVI(stack);

  Map.addLayer(stack.select('LST'), {min: 20, max: 45, palette: ['blue','yellow','red']}, 'LST ' + year, false);

  Export.image.toDrive({
    image: stack.toFloat(),
    description: 'Nawalpur_Indices_' + year,
    fileNamePrefix: 'Nawalpur_Indices_' + year,
    folder: 'Nawalpur_LST_UHI_Project',
    region: roi.geometry(),
    scale: 30,
    crs: 'EPSG:32645',
    maxPixels: 1e10
  });
});

print('===== DATA SOURCE SUMMARY (Part 2: 2020-2025) =====');
summaryRows.forEach(function(row) { print(row); });
