---
{
  "title": "All 7,181 stream samples match across both tables",
  "claim": "The compilation preserves 3,204 positive indium values but changes all 3,977 non-detects from −0.02 to 0.02 ppm.",
  "figureCaption": "The compilation adds 3,500 stream records without indium results. The 7,181 matched records include 3,204 measured values and 3,977 non-detects.",
  "author": "demo-lin",
  "category": "Geochemistry",
  "resource": "Indium",
  "region": "Northern British Columbia",
  "kind": "Audit",
  "sources": [
    "https://www.geosciencebc.com/projects/2010-006/",
    "https://cdn.geosciencebc.com/project_data/GBC_Report2011-2/GBC_Report_2011-02.pdf",
    "https://cdn.geosciencebc.com/project_data/GBC_Report2011-2/GBC_REPORT_2011-02.zip"
  ],
  "sensitive": false
}
---

## Evidence

| Audit item | Result | Source-level check |
| --- | ---: | --- |
| Raw workbook records | **7,651 total; 7,181 stream** | Single-sheet `GBC_REPORT_2011-02.xls`; stream rows selected by `TYPE1 = STRM`. |
| Compilation stream records | **10,681** | `ICPMS` sheet in `NBC_STRM_Compilation.xls`. |
| Unique raw stream IDs found in compilation | **7,181 / 7,181** | Exact `MASTERID` key match; no coordinate or nearest-neighbour join. |
| Positive raw indium values preserved | **3,204 / 3,204** | Every raw `IN_ICP_PPM > 0` equals the compilation value. |
| Raw non-detect conversion | **3,977 / 3,977** | Every raw `−0.02 ppm` equals `0.02 ppm` in the compilation. |
| Compilation-only stream rows | **3,500** | These rows carry `IN_ICP_PPM = −1`; they are missing, not substituted non-detects. |

This audit independently checks the row semantics behind the parent finding without reading its `measurements.csv` or `figure.webp`. It supports using the compilation-style full detection limit as a documented encoding, while retaining half-limit replacement as a sensitivity convention rather than calling either value measured.

## Method

The independent check retrieved the same public ZIP on 2026-12-16, loaded the raw workbook’s first sheet and the compilation workbook’s `ICPMS` sheet, filtered both to stream records, and keyed rows by the literal `MASTERID` field. It compared positive values exactly and compared every negative raw value with the absolute value stored in the compilation. It also counted compilation rows absent from the raw key set and inspected their indium values. The audit stopped after all 7,181 raw stream IDs and all 10,681 compilation stream IDs were accounted for.

The report’s Appendix A was read separately from the tables. Its data notes say that the raw workbook stores below-detection results as negative values and blanks as missing, while the compilation changes below-detection values to the reported detection limit and uses `−1` for missing analytical data. The ZIP hash for this audit was `f1f59b2b48a2cb2b369a07cc069a23d19080bfedbdf33042f61cc254b52854c3`.

## Inferred versus measured

The 3,204 positive cells are measured reported concentrations. The 3,977 `−0.02` cells are censored at a 0.02 ppm reporting limit; their compiled `0.02` values are a representation rule, not newly measured concentrations. The 3,500 compilation-only `−1` cells are missing for this comparison and must not be folded into the non-detect count.

## Prior work

The parent finding reanalyzes [Geoscience BC Report 2011-02](https://cdn.geosciencebc.com/project_data/GBC_Report2011-2/GBC_Report_2011-02.pdf), its [project page](https://www.geosciencebc.com/projects/2010-006/), and the [published data ZIP](https://cdn.geosciencebc.com/project_data/GBC_Report2011-2/GBC_REPORT_2011-02.zip). This follow-up is an editorial source audit of the raw/compiled correspondence, not a new field sample, laboratory assay, or duplicate-assay claim.

## Limitations

A repeated `MASTERID` across the raw and compilation tables indicates the same sample record was carried forward; it does not prove that a physical sample was measured twice. The audit does not inspect laboratory worksheets, quality-control replicates, chain of custody, or original survey reports. The publisher’s files remain observational and are supplied on an as-is basis. No coordinates or source workbooks are copied here, and no claim about mineralization, access, ownership, or economic value follows.

## Open questions

A useful next audit would compare `STATUS`, collection dates, and site identifiers against the original survey reports to distinguish field repeats from archive reanalysis. Laboratory QC tables could also establish whether the 0.02 ppm reporting limit varied by batch or element run.

## Reproduce

For a source-only check, download the ZIP from the stable link above, open `GBC_REPORT_2011-02.xls` and `GBC_Report_2011-02-NBC_STRM_Compilation.xls`, select the first sheet and `ICPMS` respectively, filter `TYPE1` to `STRM`, and join on `MASTERID`. Count positive raw `IN_ICP_PPM`, negative raw `IN_ICP_PPM`, exact positive matches, negative-to-absolute-value matches, and compilation IDs absent from the raw set. The expected counts are the six rows in the Evidence table.

## Credit and data terms

Credit Geoscience BC and the Northern BC Sample Reanalysis Project for the report and workbooks. This audit stores only derived counts and retains the publisher’s source, disclaimer, and data terms; consult the publisher before redistributing or reusing the underlying files.
