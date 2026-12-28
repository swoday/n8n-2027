"""Render synthetic documentation figures. Requires Pillow and matplotlib.

Reads only the workflow, dev fixtures, source library and named evidence summaries.
Does not run tests, regenerate workflows, fetch data or contact any service.
"""
import json
import math
from pathlib import Path
import re
import subprocess
import textwrap

from PIL import Image, ImageDraw, ImageFont
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'screenshots'
OUT.mkdir(exist_ok=True)
BG = '#f5f3eb'
INK = '#172b40'
MUTED = '#475b6e'
GREEN = '#267966'
AMBER = '#9b5419'
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def font(size=26, bold=False):
    return ImageFont.truetype(BOLD if bold else FONT, size)


def canvas(title, subtitle, height=900):
    im = Image.new('RGB', (1200, height), BG)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 1200, 12), fill=INK)
    d.text((48, 40), title, font=font(35, True), fill=INK)
    wrapped(d, subtitle, 48, 100, 1104, 23, MUTED)
    return im, d


def wrapped(d, value, x, y, width, size=26, colour=INK, bold=False):
    f = font(size, bold)
    lines = []
    for para in str(value).split('\n'):
        line = ''
        for word in para.split():
            trial = (line + ' ' + word).strip()
            if d.textbbox((0, 0), trial, font=f)[2] > width and line:
                lines.append(line)
                line = word
            else:
                line = trial
        lines.append(line)
    for line in lines:
        assert d.textbbox((0, 0), line, font=f)[2] <= width, line
        d.text((x, y), line, font=f, fill=colour)
        y += size + 12
    return y


def save(im, name):
    p = OUT / name
    im.save(p, optimize=True)
    assert p.stat().st_size < 500_000, name
    assert im.width == 1200


def arrow(d, points, colour, dashed=False):
    for a, b in zip(points, points[1:]):
        length = math.dist(a, b)
        if dashed:
            for offset in range(0, int(length), 17):
                t, u = offset / length, min(offset + 10, length) / length
                d.line((a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t,
                        a[0] + (b[0]-a[0])*u, a[1] + (b[1]-a[1])*u), fill=colour, width=3)
        else:
            d.line((a, b), fill=colour, width=4)
    a, b = points[-2:]
    angle = math.atan2(b[1]-a[1], b[0]-a[0])
    head = [b, (b[0]-15*math.cos(angle-.45), b[1]-15*math.sin(angle-.45)),
            (b[0]-15*math.cos(angle+.45), b[1]-15*math.sin(angle+.45))]
    d.polygon(head, fill=colour)


def workflow():
    w = json.loads((ROOT / 'workflow.json').read_text())
    nodes = w['nodes']
    edges = [(name, edge['node'], output_index)
             for name, outputs in w['connections'].items()
             for group in outputs.values()
             for output_index, targets in enumerate(group)
             for edge in targets]
    im, d = canvas('Rendered from the workflow export',
                   'All nodes and edges. Inactive export. A diagram, not a screen capture.', 1550)
    d.text((48, 156), 'Solid: normal route     Dashed amber: error route', font=font(22), fill=MUTED)
    main = [n for n in nodes if not n.get('disabled')][:6]
    positions = {n['name']: (300, 270+i*160) for i, n in enumerate(main)}
    positions['Person Review Failure'] = (935, 750)
    positions['Last Resort Hold'] = (935, 1070)
    disabled = [n for n in nodes if n.get('disabled')]
    for i, n in enumerate(disabled):
        positions[n['name']] = (210+i*390, 1370)
    assert set(positions) == {n['name'] for n in nodes}
    boxes = {name: (x-225, y-61, x+225, y+61) for name, (x, y) in positions.items()}
    # Draw every edge from the export, with a route for each actual endpoint pair.
    for source, target, index in edges:
        x, y = positions[source]
        tx, ty = positions[target]
        if x == tx:
            points = [(x, y+61), (tx, ty-61)]
        elif source == 'Person Review Failure' and target == 'Output':
            points = [(x-225, y+35), (tx+225, ty-25)]
        elif target == 'Person Review Failure':
            offset = (y-590)/8
            points = [(x+225, y), (tx-225, ty+offset)]
        else:
            points = [(x+225, y), (tx-225, ty)]
        arrow(d, points, AMBER if index else GREEN, index != 0)
    for n in nodes:
        name = n['name']
        x, y = positions[name]
        disabled_node = n.get('disabled', False)
        # Disconnected stubs use narrower boxes to leave clear gaps.
        box = (x-174, y-61, x+174, y+61) if disabled_node else boxes[name]
        d.rounded_rectangle(box, radius=15, fill='#e4e7e8' if disabled_node else 'white', outline=INK, width=2)
        lines = textwrap.wrap(name, 21 if disabled_node else 25)
        for i, line in enumerate(lines):
            d.text((x, y-(len(lines)*30)/2+i*30), line, anchor='mt', font=font(23, True), fill=INK)
    d.text((48, 1240), 'Disabled and disconnected stubs', font=font(26, True), fill=MUTED)
    d.text((48, 1470), f'{len(nodes)} exported nodes; {len(edges)} exported edges. No credentials connected.', font=font(22), fill=MUTED)
    save(im, 'workflow.png')
    return len(nodes), len(edges)


def tests():
    summary = (ROOT / 'evidence/fix-close/SUMMARY.md').read_text()
    assert '1351 passed' in summary and '11/11' in summary
    im, d = canvas('Tests: recorded build and public-copy check',
                   'Synthetic Node checks, 28 December 2026. Different boundaries are shown separately.', 900)
    rows = [
        ('Recorded post-fix full suite', 'Glob: 1,351 passed of 1,351', 'Directory: 1,351 passed of 1,351'),
        ('Documentation copy without withheld keys', 'Glob and directory: 1,350 passed of 1,351 each', 'One failure each: seal test needs the withheld file'),
        ('Documentation copy, only seal test excluded', 'Glob and directory: 1,350 passed of 1,350 executed each', 'No test definitions changed'),
    ]
    for y, (title, a, b) in zip((200, 405, 610), rows):
        d.rounded_rectangle((48, y, 1152, y+170), radius=15, fill='white')
        wrapped(d, title, 75, y+16, 1050, 26, INK, True)
        wrapped(d, a, 75, y+67, 1050, 25)
        wrapped(d, b, 75, y+111, 1050, 23, MUTED)
    d.text((48, 830), 'Published readers: run the documented tests and dev cases, not the sealed set.', font=font(22), fill=MUTED)
    save(im, 'tests.png')


def results():
    summary = (ROOT / 'evidence/fix-close/SUMMARY.md').read_text()
    assert all(s in summary for s in ('40/40', '10/10', '12/12', '5/5'))
    fig, axes = plt.subplots(1, 3, figsize=(12, 6.4), dpi=100, facecolor=BG)
    fig.suptitle('Synthetic post-fix regression checks', fontsize=22, color=INK, y=.97)
    fig.text(.5, .88, '28 December 2026 | Supplied runner results | Counts, not real-world rates', ha='center', fontsize=12, color=MUTED)
    labels = ['Sealed', 'Blind', 'Supplied probes']
    for ax, title, vals, totals, colour in zip(axes,
            ['Exact status + reasons', 'Clean controls released', 'Wrong releases'],
            [[40, 40, 12], [10, 10, 5], [0, 0, 0]],
            [[40, 40, 12], [10, 10, 5], [40, 40, 12]],
            [INK, GREEN, AMBER]):
        ax.set_facecolor(BG)
        ax.bar(range(3), vals, color=colour, width=.58)
        ax.set_xticks(range(3), labels, rotation=23, ha='right', fontsize=11)
        ax.set_title(title, fontsize=13, pad=16)
        ax.set_xlabel('Synthetic test set', fontsize=11)
        ax.set_ylabel('Number of cases', fontsize=11)
        ax.set_ylim(0, 48 if title != 'Clean controls released' else 13)
        ax.spines[['top', 'right']].set_visible(False)
        for i, (v, t) in enumerate(zip(vals, totals)):
            ax.text(i, v + (.7 if t > 12 else .25), f'{v} of {t}', ha='center', fontsize=12, color=colour)
    fig.subplots_adjust(left=.065, right=.98, top=.77, bottom=.24, wspace=.42)
    fig.text(.5, .055, 'Rerun after the fix. These are regression checks. READY is not approval to pay.', ha='center', fontsize=12, color=INK)
    p = OUT / 'results.png'
    fig.savefig(p, facecolor=BG)
    plt.close(fig)
    assert p.stat().st_size < 500_000


def n8n_runs():
    runtime = json.loads((ROOT / 'evidence/n8n/runtime-test.json').read_text())
    im, d = canvas('n8n runs: before the fix',
                   'Manual synthetic runs on 28 December 2026. Fixed workflow checked offline only.', 930)
    labels = ['Clean fixture', 'Risky fixture with memo', 'Forced engine failure']
    for y, label, row in zip((195, 370, 545), labels, runtime['results']):
        d.rounded_rectangle((48, y, 1152, y+150), radius=15, fill='white')
        d.text((75, y+15), label, font=font(26, True), fill=INK)
        d.text((75, y+60), row['status'], font=font(26), fill=GREEN if not row['reasons'] else AMBER)
        reason = ', '.join(row['reasons']) if row['reasons'] else 'No hold reasons'
        d.text((75, y+105), reason + ' | Final node: Output | 1 outcome of 1 run', font=font(22), fill=MUTED)
    wrapped(d, 'The old SDK omitted execution-data settings. This import does not establish that fixed settings take effect. READY is not approval to pay.', 48, 760, 1104, 25)
    save(im, 'n8n-runs.png')


def examples():
    js = """const E=require('./lib/engine');
const rows=require('./fixtures/dev/cases.json');
const config=require('./config/desk.json');
const sourceDigest=require('./scripts/source-digest').sourceDigest();
console.log(JSON.stringify([0,2,3,5].map(i=>({input:rows[i].input,
output:E.run(rows[i].input,{config,sourceDigest,gateEnabled:true})}))));"""
    run = subprocess.run(['node', '-e', js], cwd=ROOT, text=True, capture_output=True, check=True)
    rows = json.loads(run.stdout)
    specs = [('clean', 'Routine supplied quantities', []),
             ('quantity', 'Zero current quantity', ['ZERO_QUANTITY']),
             ('variance', 'Unit amount outside tolerance', ['PRICE_VARIANCE']),
             ('text', 'Non-blank notes', ['FREE_TEXT_PRESENT'])]
    outcomes = []
    for (slug, title, expected), row in zip(specs, rows):
        inp, result = row['input'], row['output']
        assert result['reasons'] == expected
        im, d = canvas(title, 'Synthetic dev example, 28 December 2026. Every person and company is fictional.', 1050)
        d.rounded_rectangle((48, 185, 1152, 460), radius=16, fill='white')
        y = 210
        for text in [f"Ordered: {inp['po']['line']['qty_ordered']} | Received: {sum(r['qty_received'] for r in inp['receipts'])}",
                     f"Previously billed: {sum(r['qty_billed'] for r in inp['prior_bills'])} | Current bill: {inp['invoice']['qty']}",
                     f"PO unit amount: {inp['po']['line']['unit_price_minor']} | Invoice unit amount: {inp['invoice']['unit_price_minor']}",
                     f"Allowed difference: {inp['tolerance_minor']} minor units | Notes: {'non-blank; text omitted' if inp['notes'] else 'blank'}"]:
            y = wrapped(d, text, 75, y, 1050, 25) + 10
        d.text((48, 490), 'Actual engine output', font=font(26, True), fill=INK)
        d.text((48, 540), result['status'], font=font(31, True), fill=GREEN if not expected else AMBER)
        wrapped(d, 'Reasons: ' + json.dumps(result['reasons']), 48, 600, 1104, 27)
        y = wrapped(d, 'Line descriptions are not read, so a description mismatch is not caught. Words inside identifiers are not interpreted. Any non-blank notes, memo or Other holds.', 48, 695, 1104, 25, MUTED)
        y = wrapped(d, 'READY is not approval to pay. A person reviews every bill. Not accounting, audit, VAT or HMRC advice.', 48, y+25, 1104, 25, INK, True)
        assert y < 1030
        save(im, 'example-'+slug+'.png')
        outcomes.append((slug, result['status'], expected))
    return outcomes


if __name__ == '__main__':
    count = workflow()
    tests()
    results()
    n8n_runs()
    outcomes = examples()
    print(f'Rendered {len(list(OUT.glob("*.png")))} PNGs; workflow nodes={count[0]}, edges={count[1]}')
    for slug, status, reasons in outcomes:
        print(f'Example {slug}: {status}; reasons={reasons}')
    for p in sorted(OUT.glob('*.png')):
        print(f'{p.name}: {p.stat().st_size} bytes; width={Image.open(p).width}')
