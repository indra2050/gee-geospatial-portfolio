# Burn Severity Mapping with dNBR (Sentinel-2), Gandaki Province, Nepal

Google Earth Engine (JavaScript) workflow that maps burn severity across Gandaki Province by comparing two spring seasons of Sentinel-2 imagery.

<!-- After you add your exported map, delete this line and the comment markers around the next line:
![Burn severity map](images/burn_severity_map.png)
-->

## Question
Which parts of Gandaki Province show burn damage between the 2023 and 2024 pre-monsoon seasons, and how severe is it?

## Data
- Sentinel-2 surface reflectance, `COPERNICUS/S2_SR_HARMONIZED` (10 m bands)
- Scenes with less than 20% cloudy pixels
- Study area: Gandaki Province boundary (Earth Engine asset)
- Comparison windows: 1 March to 31 May 2023 (before) and 1 March to 31 May 2024 (after)

## Method
1. Mask clouds and cirrus with the `QA60` band and scale reflectance by 10000.
2. Build one median composite per window and clip it to the study area.
3. Compute the Normalized Burn Ratio, `NBR = (B8 - B12) / (B8 + B12)`, for both composites.
4. Compute `dNBR = NBR(before) - NBR(after)`.
5. Classify dNBR with USGS severity thresholds:

| dNBR | Class |
|---|---|
| below -0.1 | Regrowth |
| -0.1 to 0.1 | Unburned |
| 0.1 to 0.27 | Low severity |
| 0.27 to 0.44 | Moderate-low severity |
| 0.44 to 0.66 | Moderate-high severity |
| above 0.66 | High severity |

6. Display the before and after true-colour composites, the classified map and a legend.

## Results
Add one or two sentences here from your own map, for example which districts show the most high-severity area, and the area per class in hectares.

## How to run
1. Open the script in the [Earth Engine Code Editor](https://code.earthengine.google.com/).
2. Replace the `studyArea` asset path with your own boundary asset, or any feature collection.
3. Change the four date variables to compare other seasons.
4. Click Run.

Earth Engine script: [Open the script in the Code Editor](https://code.earthengine.google.com/4ba1d54c8e87ed021708b78ee2e9dc42)

The script reads a boundary asset (`GANDAKI`) from my own Earth Engine account. Replace it with your own boundary to run it.

## Limitations and next steps
- The comparison is between the same season in two years, not a before-and-after of one dated fire event.
- No independent validation yet. A next step is to compare against MODIS burned area (MCD64A1) or active-fire detections.
- The legend shows four classes while the map uses six.
- Cloud masking uses `QA60`; Cloud Score+ could improve it.

## Author
Indra Kumar Subedi, Geospatial Engineer, Pokhara, Nepal. [LinkedIn](https://www.linkedin.com/in/indra-kumar-subedi-203988212/)
