// These slugs and figures exist only in the local design studio.
export const samples = [
  {
    id: 'bc-indium', source: 'geoscience-bc-2010-006-report-2011-02', category: 'Minerals', kind: 'Reanalysis', resource: 'Indium', region: 'Northern British Columbia',
    image: '/studio/figures/indium.webp',
    title: 'Indium in archived stream sediments',
    claim: 'Pairing the original survey with the later ICP-MS assays separates changes in detection limits from changes in the rank of each drainage basin.'
  },
  {
    id: 'fraser-wells', source: 'bc-groundwater-wells-and-aquifers', category: 'Water', kind: 'Null result', resource: 'Groundwater', region: 'Fraser Valley',
    image: '/studio/figures/wells.webp',
    title: 'The apparent seasonal gap between shallow and deep wells',
    claim: 'The difference in water levels disappears when both groups are restricted to wells observed in the same months.'
  },
  {
    id: 'copper-tailings', source: 'usgs-national-mine-waste-inventory', category: 'Secondary', kind: 'Method', resource: 'Copper tailings', region: 'Western United States',
    image: '/studio/figures/copper.webp',
    title: 'Separating measured copper grades from inventory labels',
    claim: 'A screening rule traces each reported grade back to an assay and keeps commodity-only records in a separate group.'
  },
  {
    id: 'bc-zinc', source: 'british-columbia-regional-geochemical-survey-rgs', category: 'Minerals', kind: 'Candidate', resource: 'Zinc', region: 'British Columbia',
    image: '/studio/figures/zinc.webp',
    title: 'A zinc signal shared by two sediment surveys',
    claim: 'A cluster of catchments ranks highly in both sample sets. The overlap warrants a check for duplicated samples before interpreting the pattern.'
  },
  {
    id: 'bc-gas', source: 'bc-energy-regulator-data-centre', category: 'Energy', kind: 'Reanalysis', resource: 'Natural gas', region: 'Northeastern British Columbia',
    image: '/studio/figures/production.webp',
    title: 'Production curves by completion year rather than calendar year',
    claim: 'Aligning wells by their first full month of production changes the comparison between early and late cohorts.'
  },
  {
    id: 'duplicate-assays', source: 'earthchem-library', category: 'Methods', kind: 'Method', resource: 'Geochemistry', region: 'Global',
    image: '/studio/figures/assays.webp',
    title: 'Finding duplicate assays across open geochemical archives',
    claim: 'Sample identifiers, laboratory codes and collection dates distinguish repeated measurements from independent samples.'
  },
  {
    id: 'historic-mills', source: 'usgs-national-mine-waste-inventory', category: 'Secondary', kind: 'Reanalysis', resource: 'Mine waste', region: 'United States',
    image: '/studio/figures/mills.webp',
    title: 'What the mine-waste inventory can tell us about historic mills',
    claim: 'The source records describe ore processed at a mill more often than they describe the material left behind. Those fields cannot be used interchangeably.'
  },
  {
    id: 'okanagan-wells', source: 'bc-groundwater-wells-and-aquifers', category: 'Water', kind: 'Method', resource: 'Groundwater', region: 'Okanagan Valley',
    image: '/studio/figures/okanagan.webp',
    title: 'A common baseline for long-running observation wells',
    claim: 'One seasonal median per well keeps the most frequently sampled stations from dominating the regional record.'
  },
  {
    id: 'iron-snowline', source: 'landsat-collection-2', category: 'Minerals', kind: 'Null result', resource: 'Iron oxides', region: 'Great Basin',
    image: '/studio/figures/snowline.webp',
    title: 'An iron-oxide signature that follows the snowline',
    claim: 'The apparent alteration signal does not persist across cloud-free summer scenes after snow and terrain shadows are excluded.'
  },
  {
    id: 'watershed-holdout', source: 'geoscience-bc-2010-006-report-2011-02', category: 'Methods', kind: 'Method', resource: 'Stream sediments', region: 'British Columbia',
    image: '/studio/figures/watersheds.webp',
    title: 'Holding out entire watersheds when testing a mineral survey',
    claim: 'Splitting the archive by drainage basin prevents samples from the same stream network appearing on both sides of a validation test.'
  },
  {
    id: 'gas-reporting', source: 'bc-energy-regulator-data-centre', category: 'Energy', kind: 'Method', resource: 'Natural gas', region: 'British Columbia',
    image: '/studio/figures/cohorts.webp',
    title: 'Distinguishing shut-in months from missing production data',
    claim: 'A comparison of reporting periods keeps unobserved months out of the zero-production count.'
  },
  {
    id: 'survey-limits', source: 'british-columbia-regional-geochemical-survey-rgs', category: 'Methods', kind: 'Method', resource: 'Uranium', region: 'Canada',
    title: 'Comparing regional surveys with different reporting limits',
    claim: 'A regional comparison reports measurement coverage without identifying individual sites.'
  }
].map(entry => ({ ...entry, author: 'survey28-org' }))
