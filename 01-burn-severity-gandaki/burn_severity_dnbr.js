/**
 * PROJECT: BURN SEVERITY MAPPING (dNBR)
 * AUTHOR: INDRA KUMAR SUBEDI
 * REGION: Gandaki Province, Nepal
 * SENSOR: Sentinel-2 (10m)
 */

// 1. Define ROI
var studyArea = ee.FeatureCollection("projects/indra-my-user/assets/GANDAKI");
Map.centerObject(studyArea, 9);

// 2. Define Time Windows (Pre-Fire vs Post-Fire)
var preStart = '2023-03-01';
var preEnd = '2023-05-31';
var postStart = '2024-03-01';
var postEnd = '2024-05-31';

// 3. Function to Mask Clouds
function maskS2clouds(image) {
  var qa = image.select('QA60');
  var cloudBitMask = 1 << 10;
  var cirrusBitMask = 1 << 11;
  var mask = qa.bitwiseAnd(cloudBitMask).eq(0)
      .and(qa.bitwiseAnd(cirrusBitMask).eq(0));
  return image.updateMask(mask).divide(10000);
}

// 4. Load Sentinel-2 Collections
var preFireCol = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
    .filterBounds(studyArea)
    .filterDate(preStart, preEnd)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
    .map(maskS2clouds);

var postFireCol = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
    .filterBounds(studyArea)
    .filterDate(postStart, postEnd)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
    .map(maskS2clouds);

var preFire = preFireCol.median().clip(studyArea);
var postFire = postFireCol.median().clip(studyArea);

// 5. Calculate NBR (NIR: B8, SWIR2: B12)
// Formula: (B8 - B12) / (B8 + B12)
var preNBR = preFire.normalizedDifference(['B8', 'B12']).rename('pre_nbr');
var postNBR = postFire.normalizedDifference(['B8', 'B12']).rename('post_nbr');

// 6. Calculate dNBR (Difference)
var dNBR = preNBR.subtract(postNBR).rename('dnbr');

// 7. Classify dNBR (USGS Thresholds)
var sld_intervals =
  '<RasterSymbolizer>' +
    '<ColorMap type="intervals" extended="false">' +
      '<ColorMapEntry color="#ffffff" quantity="-0.1" label="Regrowth"/>' +
      '<ColorMapEntry color="#7a8737" quantity="0.1" label="Unburned"/>' +
      '<ColorMapEntry color="#ffffbe" quantity="0.27" label="Low Severity"/>' +
      '<ColorMapEntry color="#fed8a0" quantity="0.44" label="Mod-Low Severity"/>' +
      '<ColorMapEntry color="#feb24c" quantity="0.66" label="Mod-High Severity"/>' +
      '<ColorMapEntry color="#f03b20" quantity="1.3" label="High Severity"/>' +
    '</ColorMap>' +
  '</RasterSymbolizer>';

// 8. Visualization
Map.addLayer(preFire, {bands: ['B4', 'B3', 'B2'], min: 0, max: 0.3}, 'Pre-Fire RGB (2023)');
Map.addLayer(postFire, {bands: ['B4', 'B3', 'B2'], min: 0, max: 0.3}, 'Post-Fire RGB (2024)');
Map.addLayer(dNBR.sldStyle(sld_intervals), {}, 'Burn Severity (dNBR)');

// 9. Add Legend
var legend = ui.Panel({style: {position: 'bottom-left', padding: '8px 15px'}});
legend.add(ui.Label('Burn Severity Class', {fontWeight: 'bold'}));
var makeRow = function(color, name) {
  var colorBox = ui.Label({style: {backgroundColor: color, padding: '8px', margin: '0 0 4px 0'}});
  var description = ui.Label({value: name, style: {margin: '0 0 4px 6px'}});
  return ui.Panel({widgets: [colorBox, description], layout: ui.Panel.Layout.Flow('horizontal')});
};
legend.add(makeRow('#7a8737', 'Unburned'))
      .add(makeRow('#ffffbe', 'Low Severity'))
      .add(makeRow('#feb24c', 'Moderate Severity'))
      .add(makeRow('#f03b20', 'High Severity'));
Map.add(legend);
