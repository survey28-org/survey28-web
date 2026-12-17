// These slugs and figures exist only in the local design studio.
const authors = {
  'bc-zinc': 'demo-reed', 'watershed-holdout': 'demo-reed',
  'fraser-wells': 'demo-lin', 'okanagan-wells': 'demo-lin',
  'copper-tailings': 'demo-noor', 'historic-mills': 'demo-noor',
  'bc-gas': 'demo-ellis', 'gas-reporting': 'demo-ellis',
  'iron-snowline': 'demo-vale', 'survey-limits': 'demo-vale',
  'duplicate-assays': 'demo-zhao',
  'core-vision': 'demo-reed', 'gravity-baseline': 'demo-vale'
}

// Fictional accounts. Portraits from https://startingpointui.com/resources/avatars
// under the Unsplash license; filenames retain the original images.unsplash.com photo IDs.
export const exampleProfiles = {
  'demo-reed': { name: 'Theo Reed', avatar: '/studio/portraits/1568602471122-7832951cc4c5.webp' },
  'demo-lin': { name: 'Mira Lin', avatar: '/studio/portraits/1573497019236-17f8177b81e8.webp' },
  'demo-noor': { name: 'Eli Noor', avatar: '/studio/portraits/1692197393247-c76e1bd8f29e.webp' },
  'demo-ellis': { name: 'Ada Ellis', avatar: '/studio/portraits/1573496527892-904f897eb744.webp' },
  'demo-vale': { name: 'Jon Vale', avatar: '/studio/portraits/1629747490241-624f07d70e1e.webp' },
  'demo-zhao': { name: 'Leah Zhao', avatar: '/studio/portraits/1780733057947-7b57f5108f68.webp' }
}

export const samples = [
  {
    id: 'core-vision', source: 'gmc-401-caribou-dome-prospect-core-photographs-and-logs', category: 'Core', kind: 'Method', resource: 'Lithology', region: 'Alaska',
    title: 'Reading lithology from core trays in unseen drill holes',
    claim: 'Holding out all trays from one drill hole together tests whether lithology can be read in unseen holes rather than from trays from the same hole.'
  },
  {
    id: 'gravity-baseline', source: 'canada-gravity-data-compilation', category: 'Geophysics', kind: 'Method', resource: 'Gravity anomalies', region: 'Canada',
    title: 'Testing gravity anomalies across survey boundaries',
    claim: 'Holding out entire surveys separates seams between survey boundaries from structure in the gravity field.'
  },
  {
    id: 'fraser-wells', source: 'bc-groundwater-wells-and-aquifers', category: 'Water', kind: 'Null result', resource: 'Groundwater', region: 'Fraser Valley',
    image: '/studio/figures/wells.webp',
    coauthors: ['demo-vale'],
    title: 'The apparent seasonal gap between shallow and deep wells',
    claim: 'The difference in water levels disappears when both groups are restricted to wells observed in the same months.'
  },
  {
    id: 'copper-tailings', source: 'usgs-national-mine-waste-inventory', category: 'Recovery', kind: 'Method', resource: 'Copper tailings', region: 'Western United States',
    image: '/studio/figures/copper.webp',
    title: 'Separating measured copper grades from inventory labels',
    reply: {
      id: 'grade-units', author: 'demo-lin', kind: 'Follow-up',
      title: 'Comparing grades reported in different units',
      claim: 'Converting percentages to parts per million makes the two inventories comparable.'
    },
    claim: 'A screening rule traces each reported grade back to an assay and keeps commodity-only records in a separate group.'
  },
  {
    id: 'bc-zinc', source: 'british-columbia-regional-geochemical-survey-rgs', category: 'Targets', kind: 'Candidate', resource: 'Zinc', region: 'British Columbia',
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
    id: 'historic-mills', source: 'usgs-national-mine-waste-inventory', category: 'Other', kind: 'Reanalysis', resource: 'Mine waste', region: 'United States',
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
    id: 'iron-snowline', source: 'landsat-collection-2', category: 'Imagery', kind: 'Null result', resource: 'Iron oxides', region: 'Great Basin',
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
].map(entry => ({ ...entry, author: authors[entry.id] }))
