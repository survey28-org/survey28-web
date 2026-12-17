---
{
  "title": "Indium in archived stream sediments",
  "claim": "In 7,181 stream samples, counting indium below detection at the full reporting limit rather than half raises the geometric mean by 47%. The ten survey areas still rank similarly (Spearman ρ = 0.927).",
  "author": "demo-reed",
  "category": "Geochemistry",
  "resource": "Indium",
  "region": "Northern British Columbia",
  "kind": "Reanalysis",
  "sources": [
    "https://www.geosciencebc.com/projects/2010-006/",
    "https://cdn.geosciencebc.com/project_data/GBC_Report2011-2/GBC_Report_2011-02.pdf",
    "https://cdn.geosciencebc.com/project_data/GBC_Report2011-2/GBC_REPORT_2011-02.zip"
  ],
  "sensitive": false,
  "imageCaption": "Mount Edziza, northern British Columbia. Landsat 9, October 2023. Regional context, not sampling sites.",
  "figureCaption": "Indium by survey area. Each line shows how the mean changes when the same non-detects are counted differently.",
  "pythonVersion": "3.12"
}
---

## Evidence

| Check | Result | Interpretation |
| --- | ---: | --- |
| Raw stream rows | **7,181** | Unique `MASTERID` rows in the 2010 ICP-MS workbook; all also occur in the stream compilation. |
| Positive measured values | **3,204 / 7,181 (44.6%)** | Raw `IN_ICP_PPM > 0`; these are the measured values used without replacement. |
| Below-detection values | **3,977 / 7,181 (55.4%)** | Every raw non-detect is `−0.02 ppm`; the report says negative values mean below detection. |
| Raw indium blanks | **0** | No blank indium cells occur among these stream rows. |
| Geometric mean, half vs full limit | **0.01624084 vs 0.02384106 ppm** | Replacing non-detects with 0.01 vs 0.02 ppm changes the all-stream estimate by 1.4679701×. |
| 90th percentile, half vs full limit | **0.04 vs 0.04 ppm** | This bounded treatment change does not move the interpolated upper-tail value at p90. |
| Area ranking, half vs full limit | **Spearman rho 0.92727273** | Ten survey-area ranks: six move, by at most two positions; two of the three top areas overlap. |

The raw workbook and compilation can be joined without guessing: all 7,181 raw stream IDs are present in the compilation ICPMS tab. For the 3,204 positive raw values, the compiled value is unchanged; for all 3,977 raw `−0.02` values, the compilation records `0.02`. This is a check of the published encoding, not evidence of a new assay. The complete derived table is [`measurements.csv`](measurements.csv).

The source ZIP retrieved on 2026-12-16 has SHA-256 `f1f59b2b48a2cb2b369a07cc069a23d19080bfedbdf33042f61cc254b52854c3`; the linked report PDF has SHA-256 `c845ad3770b99bd3a2ec0122795998cf9036dfeaecedfe855776ff4c65c419fd`. The report is Geoscience BC Report 2011-02, released January 2011.

## Method

This is a bounded local reanalysis of the public Geoscience BC files, not a discovery. The analysis scope was all stream rows in `GBC_REPORT_2011-02.xls`; lake rows were excluded before calculating any statistic. Rows were grouped by the source `NAME` field (ten survey areas), not by inferred drainage polygons. `MASTERID` was used only to verify the raw/compilation correspondence.

The script reads the ZIP in memory, checks its SHA-256, parses the raw single-sheet ICP-MS workbook and the compilation `ICPMS` sheet, and writes only `measurements.csv` and `figure.webp`. It computes geometric means as `exp(mean(log(x)))` and a linearly interpolated p90. Three treatments are retained:

1. **Detected only:** keep positive raw values and omit non-detects; this is descriptive, not a censoring correction.
2. **Half DL:** replace each negative raw value by half its absolute detection limit (`0.01 ppm` here).
3. **Full DL:** replace each negative raw value by its absolute detection limit (`0.02 ppm` here), matching the compilation convention described by the report.

Survey areas are ranked by unrounded geometric mean, highest first. There are no ties. The chart uses a logarithmic scale; its lines connect the two substitution rules and are not error bars. The CSV retains the workbook's original area labels.

## Inferred versus measured

A positive `IN_ICP_PPM` cell is treated as measured. A negative cell is a censored observation whose detection limit is inferred from its magnitude; 0.01 and 0.02 ppm are analysis conventions, not measured concentrations. The full-limit value is an exact reproduction of how the compilation represents these matched raw rows, not a second laboratory result. The detected-only geometric mean should not be read as an estimate of the censored population.

## Uncertainty

The report documents a nominal indium detection level of 0.02 ppm for the ICP-MS method, but it does not supply per-sample analytical error or a distribution for values below that limit. The half/full comparison therefore shows sensitivity to one coding choice; it is not a confidence interval and does not bound the true concentration inside the censored interval. Geometric means are sensitive to the replacement rule, and the area ranking ignores spatial dependence, repeated sites, geology, and unequal survey coverage. The p90 uses interpolation over rows, not an uncertainty estimate.

## Prior work

Geoscience BC’s [2010-006 project page](https://www.geosciencebc.com/projects/2010-006/) publishes the [Report 2011-02 PDF](https://cdn.geosciencebc.com/project_data/GBC_Report2011-2/GBC_Report_2011-02.pdf) and its [data ZIP](https://cdn.geosciencebc.com/project_data/GBC_Report2011-2/GBC_REPORT_2011-02.zip). Appendix A (pp. 4–5) says the raw report workbook stores below-detection results as negative values and blanks as missing, while the compilation replaces below-detection values with the reported detection limit and uses `−1` for missing analytical data. This record adds a transparent sensitivity check of that documented distinction; it does not replace the publisher’s report or claim an ore occurrence.

## Limitations

The raw workbook has 7,181 stream and 470 lake rows; only stream rows are analyzed. The stream compilation has 10,681 rows, including 3,500 stream IDs not present in the raw reanalysis; those unmatched rows are not silently treated as non-detects. `NAME` is a survey-area label, not a drainage-basin delineation, so the rank comparison is not a map or a resource estimate. No duplicate or replicate assay model is fitted, and no causal or economic conclusion follows from these observational sediments.

Geoscience BC provides the data as-is. The derived table omits the source workbooks and site coordinates. The satellite image is for regional context only; no indium concentrations were inferred from imagery.

## Open questions

A follow-up should audit `STATUS` and repeated site identifiers for true field duplicates before treating rows as independent. A laboratory or archive record could also test whether the half-limit convention is defensible for this assay batch, and a censored-data model could compare area contrasts without substituting a single value for every non-detect.

## Reproduce

The script verifies the Geoscience BC ZIP and rebuilds the CSV and chart. Expect 7,181 matches and means of 0.01624084 and 0.02384106 ppm (rounded to eight decimals).

## Credit and data terms

Geochemistry: Geoscience BC, Northern BC Sample Reanalysis Project. The publisher’s terms apply to its report and workbooks.

[Snowshoe Lava Field](https://science.nasa.gov/earth/earth-observatory/snowshoe-lava-field-152269/): NASA Earth Observatory image by Michala Garrison, using Landsat 9 data from the U.S. Geological Survey, October 26, 2023. Resized and converted to WebP.
