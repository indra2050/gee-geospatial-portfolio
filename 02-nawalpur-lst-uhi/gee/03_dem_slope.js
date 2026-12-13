/**************************************************************
 Nawalpur District LST-UHI Project
 Script: 03_DEM_Slope_Export.js

 Purpose:
 Export elevation and slope for the full Nawalpur district —
 a one-time, time-invariant layer.

 Author: Indra
***************************************************************/

// ================================
// ROI — Full Nawalpur District
// ================================
// Replace with your own FeatureCollection of the Nawalpur District boundary.
var ROI_ASSET = 'projects/YOUR_PROJECT/assets/Nawalpur';
var roi = ee.FeatureCollection(ROI_ASSET);

// ================================
// DEM, Elevation, Slope
// ================================
var dem = ee.Image('USGS/SRTMGL1_003').clip(roi);

var elevation = dem.rename('Elevation');
var slope = ee.Terrain.slope(dem).rename('Slope');

var terrain = elevation.addBands(slope);

Map.centerObject(roi, 10);
Map.addLayer(elevation, {min: 100, max: 1500, palette: ['green', 'yellow', 'brown']}, 'Elevation');
Map.addLayer(slope, {min: 0, max: 45, palette: ['white', 'red']}, 'Slope');

// ================================
// Export
// ================================
Export.image.toDrive({
  image: terrain.toFloat(),
  description: 'Nawalpur_DEM_Slope',
  fileNamePrefix: 'Nawalpur_DEM_Slope',
  folder: 'Nawalpur_LST_UHI_Project',
  region: roi.geometry(),
  scale: 30,
  crs: 'EPSG:32645',
  maxPixels: 1e10
});
