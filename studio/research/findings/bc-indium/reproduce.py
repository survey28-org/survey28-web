"""Rebuild measurements.csv and figure.webp from Geoscience BC Report 2011-02."""

import csv
import hashlib
from io import BytesIO
from pathlib import Path
from statistics import geometric_mean, quantiles
from urllib.request import Request, urlopen
from zipfile import ZipFile

import xlrd
from matplotlib.backends.backend_agg import FigureCanvasAgg
from matplotlib.figure import Figure
from PIL import Image

URL = 'https://cdn.geosciencebc.com/project_data/GBC_Report2011-2/GBC_REPORT_2011-02.zip'
SHA256 = 'f1f59b2b48a2cb2b369a07cc069a23d19080bfedbdf33042f61cc254b52854c3'
HERE = Path(__file__).resolve().parent


def stream_rows(archive, filename, sheet_name=None):
    # The publisher distributes separate workbooks for the raw assays and compilation.
    member, = [p for p in archive.namelist() if Path(p).name.lower() == filename.lower()]
    book = xlrd.open_workbook(file_contents=archive.read(member), on_demand=True)
    sheet = book.sheet_by_name(sheet_name) if sheet_name else book.sheet_by_index(0)
    fields = sheet.row_values(0)
    kind, key, area, indium = map(fields.index, ['TYPE1', 'MASTERID', 'NAME', 'IN_ICP_PPM'])
    rows = {}
    for i in range(1, sheet.nrows):
        if sheet.cell_value(i, kind).strip() != 'STRM':
            continue
        sample = str(sheet.cell_value(i, key)).strip()
        if not sample or sample in rows:
            raise ValueError(f'{member}: missing or repeated MASTERID at row {i + 1}')
        rows[sample] = (sheet.cell_value(i, area).strip(), sheet.cell_value(i, indium))
    return rows


def load_areas():
    with urlopen(Request(URL, headers={'User-Agent': 'Survey28 reproducibility check'}), timeout=90) as response:
        source = response.read()
    if hashlib.sha256(source).hexdigest() != SHA256:
        raise ValueError('Source ZIP changed. Check the release before comparing results.')
    with ZipFile(BytesIO(source)) as archive:
        raw = stream_rows(archive, 'GBC_REPORT_2011-02.xls')
        compiled = stream_rows(archive, 'GBC_Report_2011-02-NBC_STRM_Compilation.xls', 'ICPMS')

    # Join by sample, not location. Compilation-only -1 codes are not non-detects.
    areas = {}
    for sample, (area, value) in raw.items():
        if not area or not (value == -0.02 or isinstance(value, (int, float)) and value > 0):
            raise ValueError(f'Unexpected area or indium code for {sample}: {area!r}, {value!r}')
        if sample not in compiled or compiled[sample][1] != abs(value):
            raise ValueError(f'Compilation does not match the raw assay for {sample}')
        areas.setdefault(area, []).append(value)
    extra = compiled.keys() - raw.keys()
    if any(compiled[key][1] != -1 for key in extra):
        raise ValueError('Unexpected indium result on a compilation-only row')
    print(f'{len(raw):,} matched stream IDs; {len(extra):,} compilation-only rows coded as missing.')
    return areas


def summarize(area, values):
    detected = [x for x in values if x > 0]
    half = [x if x > 0 else abs(x) / 2 for x in values]
    full = [abs(x) for x in values]
    n = len(values)
    below = n - len(detected)
    low, high = geometric_mean(half), geometric_mean(full)
    return {
        'scope': 'summary' if area == 'ALL_STREAMS' else 'area',
        'survey_area': area, 'n_samples': n, 'n_measured': len(detected),
        'nondetects': below, 'missing': 0, 'nondetect_pct': 100 * below / n,
        'gmean_detected_only_ppm': geometric_mean(detected),
        'gmean_half_dl_ppm': low, 'gmean_full_dl_ppm': high,
        'p90_half_dl_ppm': quantiles(half, n=10, method='inclusive')[-1],
        'p90_full_dl_ppm': quantiles(full, n=10, method='inclusive')[-1],
        'full_minus_half_ppm': high - low, 'full_half_ratio': high / low,
    }


def compare(areas):
    rows = [summarize(name, areas[name]) for name in sorted(areas)]
    summary = summarize('ALL_STREAMS', [v for group in areas.values() for v in group])
    for rule in ('half', 'full'):
        # Rank unrounded means. This release has no ties.
        key = f'gmean_{rule}_dl_ppm'
        if len({row[key] for row in rows}) != len(rows):
            raise ValueError('Tied area means require a tie-adjusted rank correlation')
        for rank, row in enumerate(sorted(rows, key=lambda row: -row[key]), 1):
            row[f'rank_{rule}_dl'] = rank
    for row in rows:
        row['rank_delta_full_minus_half'] = row['rank_full_dl'] - row['rank_half_dl']
    n = len(rows)
    squares = sum(row['rank_delta_full_minus_half'] ** 2 for row in rows)
    summary['spearman_rho_half_full'] = 1 - 6 * squares / (n * (n**2 - 1))
    return rows, summary


def write_figure(rows):
    paper, ink, oxide = '#fcfbf9', '#242321', '#a83b20'
    fig = Figure(figsize=(9, 6), dpi=160, facecolor=paper)
    canvas = FigureCanvasAgg(fig)
    ax = fig.add_axes([0.25, 0.14, 0.70, 0.66], facecolor=paper)
    ordered = sorted(rows, key=lambda row: row['rank_full_dl'])
    y = range(len(rows))
    low = [r['gmean_half_dl_ppm'] for r in ordered]
    high = [r['gmean_full_dl_ppm'] for r in ordered]
    only = [r['gmean_detected_only_ppm'] for r in ordered]
    ax.hlines(y, low, high, color=oxide, linewidth=1.6)
    ax.scatter(low, y, marker='s', color=ink, label='Half limit', zorder=3)
    ax.scatter(high, y, color=oxide, label='Full limit', zorder=3)
    ax.scatter(only, y, marker='^', facecolors=paper, edgecolors=ink, label='Detected only', zorder=3)
    ax.set_xscale('log')
    ticks = [0.01, 0.015, 0.02, 0.025, 0.03, 0.035]
    ax.set_xticks(ticks, [f'{x:.3f}' for x in ticks])
    ax.set_xlim(0.0098, 0.036)
    ax.minorticks_off()
    ax.set_ylim(len(rows) - 0.5, -0.5)
    # Correct the workbook's display spelling only; the CSV retains the source names.
    labels = {'MCCONNNELL CREEK': 'McConnell Creek', 'MCDAME': 'McDame'}
    ax.set_yticks(y, [labels.get(r['survey_area'], r['survey_area'].title()) for r in ordered])
    ax.tick_params(length=0, labelsize=10, colors=ink, pad=8)
    ax.grid(axis='x', color=ink, alpha=0.13)
    ax.spines[:].set_visible(False)
    fig.text(0.035, 0.917, 'Indium in stream sediments', color=ink, fontsize=17, weight='bold')
    fig.text(0.035, 0.862, 'Geometric mean by survey area · ppm, log scale', color=ink, fontsize=10)
    fig.legend(loc='upper right', bbox_to_anchor=(0.985, 0.919), ncol=3, frameon=False,
               fontsize=9.5, handletextpad=0.2, columnspacing=0.9)
    fig.text(0.035, 0.035, 'Reporting limit: 0.02 ppm    /    Geoscience BC 2011-02    /    Northern British Columbia',
             color=ink, fontsize=9)
    canvas.draw()
    image = Image.frombuffer('RGBA', canvas.get_width_height(), canvas.buffer_rgba(), 'raw', 'RGBA', 0, 1)
    image.convert('RGB').save(HERE / 'figure.webp', lossless=True)


def main():
    rows, summary = compare(load_areas())
    with (HERE / 'measurements.csv').open('w', newline='', encoding='utf-8') as out:
        columns = [*rows[0], 'spearman_rho_half_full']
        writer = csv.DictWriter(out, fieldnames=columns, lineterminator='\n')
        writer.writeheader()
        for row in [*rows, summary]:
            writer.writerow({k: round(v, 8) if isinstance(v, float) else v for k, v in row.items()})
    write_figure(rows)
    print(f"Measured: {summary['n_measured']:,}; below detection: {summary['nondetects']:,}")
    print(f"Half / full limit: {summary['gmean_half_dl_ppm']:.8f} / {summary['gmean_full_dl_ppm']:.8f} ppm")
    print(f"Area rank Spearman rho: {summary['spearman_rho_half_full']:.8f}")


if __name__ == '__main__':
    main()
