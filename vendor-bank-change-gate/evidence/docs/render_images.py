"""Render synthetic documentation images from local exports and engine output.

Run from the build root. No network, credentials or hidden fixtures are used.
"""
import json
import math
import os
from pathlib import Path
import re
import subprocess
import textwrap

os.environ.setdefault('MPLCONFIGDIR', '/tmp/vendor-bank-matplotlib')
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'screenshots'
OUT.mkdir(exist_ok=True)
DATE = '23 December 2026'
BG = '#f5f3ed'
INK = '#142c40'
MUTED = '#4c6271'
GREEN = '#197566'
AMBER = '#9c5c16'
FONT_DIR = Path('/usr/share/fonts/truetype/dejavu')


def font(size, bold=False):
    return ImageFont.truetype(str(FONT_DIR / ('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf')), size)


def canvas(title, subtitle, height=760):
    im = Image.new('RGB', (1200, height), BG)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 1200, 12), fill=GREEN)
    d.text((45, 37), title, font=font(32, True), fill=INK)
    d.text((45, 88), subtitle, font=font(19), fill=MUTED)
    return im, d


def wrapped(d, text, x, y, width=1080, size=24, colour=INK, bold=False, spacing=10):
    f = font(size, bold)
    lines = []
    for paragraph in text.split('\n'):
        line = ''
        for word in paragraph.split():
            candidate = (line + ' ' + word).strip()
            if d.textlength(candidate, font=f) > width and line:
                lines.append(line)
                line = word
            else:
                line = candidate
        lines.append(line)
    for line in lines:
        d.text((x, y), line, font=f, fill=colour)
        y += size + spacing
    return y


def save(im, name):
    p = OUT / name
    im.save(p, optimize=True)
    assert im.width == 1200 and p.stat().st_size < 500_000
    print(f'{name}: {im.width} x {im.height}, {p.stat().st_size} bytes')


def arrow(d, points, colour, width=2):
    d.line(points, fill=colour, width=width, joint='curve')
    a, b = points[-2:]
    angle = math.atan2(b[1] - a[1], b[0] - a[0])
    tip = b
    wings = [(b[0] - 10 * math.cos(angle + s), b[1] - 10 * math.sin(angle + s)) for s in (-.45, .45)]
    d.polygon([tip, *wings], fill=colour)


def workflow_image():
    w = json.loads((ROOT / 'workflow.json').read_text())
    im, d = canvas('Rendered from the workflow export', 'Diagram of exported nodes and edges. This is not a screen capture.', 850)
    nodes = w['nodes']
    main = [n for n in nodes if n['position'][1] == 0]
    main.sort(key=lambda n: n['position'][0])
    boxes = {}
    for i, n in enumerate(main):
        x = 32 + i * 196
        boxes[n['name']] = (x, 300, x + 156, 412)
    boxes['Person Review Failure'] = (475, 620, 705, 725)
    boxes['Last Resort Hold'] = (965, 620, 1165, 725)
    disabled = [n for n in nodes if n.get('disabled')]
    for i, n in enumerate(disabled):
        boxes[n['name']] = (55 + i * 380, 153, 385 + i * 380, 235)
    edge_count = 0
    for src, types in w['connections'].items():
        for output_index, edges in enumerate(types.get('main', [])):
            for e in edges:
                edge_count += 1
                target = e['node']
                a, b = boxes[src], boxes[target]
                if a[1] == 300 and b[1] == 300:
                    pts = [(a[2], 356), (b[0], 356)]
                elif b[1] == 620 and src != 'Person Review Failure':
                    lane = 456 + (main.index(next(n for n in main if n['name'] == src)) * 22)
                    target_x = b[0] + 20 + edge_count * 7 if target == 'Person Review Failure' else b[0] + 105
                    pts = [((a[0] + a[2]) / 2, a[3]), ((a[0] + a[2]) / 2, lane), (target_x, lane), (target_x, b[1])]
                elif src == 'Person Review Failure' and target == 'Output':
                    pts = [(a[2], 650), (905, 650), (905, 435), (b[0] + 130, 435), (b[0] + 130, b[3])]
                else:
                    pts = [(a[2], 695), (b[0], 695)]
                arrow(d, pts, AMBER if output_index else GREEN, 3)
    for n in nodes:
        box = boxes[n['name']]
        inactive = n.get('disabled', False)
        d.rounded_rectangle(box, radius=12, fill='#e4e6e5' if inactive else 'white', outline=MUTED, width=2)
        name = n['name']
        if name == 'Validate Result and Prepare Card':
            name = 'Validate Result\nand Prepare Card'
        lines = []
        f = font(15, True)
        for paragraph in name.split('\n'):
            line = ''
            for word in paragraph.split():
                candidate = (line + ' ' + word).strip()
                if line and d.textlength(candidate, font=f) > box[2] - box[0] - 16:
                    lines.append(line)
                    line = word
                else:
                    line = candidate
            lines.append(line)
        y = box[1] + 12
        for line in lines:
            d.text(((box[0] + box[2] - d.textlength(line, font=f)) / 2, y), line, font=f, fill=INK)
            y += 22
        kind = 'Disabled stub' if inactive else ('Manual trigger' if 'manualTrigger' in n['type'] else 'Code')
        d.text((box[0] + 12, box[3] - 25), kind, font=font(15), fill=MUTED)
    d.text((45, 775), 'Green: normal output   Amber: error output   Grey: disabled, disconnected', font=font(20), fill=MUTED)
    assert len(boxes) == len(nodes) == 11
    assert edge_count == sum(len(es) for v in w['connections'].values() for es in v.get('main', []))
    save(im, 'workflow.png')


def tests_image():
    summary = (ROOT / 'evidence/verify/SUMMARY.md').read_text()
    assert '219 passed' in summary
    im, d = canvas('Tests and the rerun boundary', 'Synthetic Node unit and workflow checks | ' + DATE, 730)
    y = 155
    for heading, text in [
        ('Recorded post-fix suite: 219 of 219 passed', 'One counted test only documents a terminal limitation.'),
        ('Documentation rerun: 218 of 218 passed', 'Temporary copy. Seal-access test excluded; no sealed material opened.'),
        ('Visible development set: 8 of 8 exact', 'Status and reasons match. Clean controls released: 3 of 3.'),
        ('Switch off: 0 READY of 8 development cases', 'Every development request held. No model calls are made.'),
    ]:
        d.rounded_rectangle((40, y, 1160, y + 108), radius=10, fill='white')
        d.text((63, y + 15), heading, font=font(25, True), fill=INK)
        wrapped(d, text, 63, y + 58, width=1070, size=19)
        y += 128
    save(im, 'tests.png')


def results_image():
    labels = ['Sealed regression', 'Blind regression', 'Supplied probes: regression', 'Fresh probes: new']
    total = [40, 40, 10, 35]
    clean = [10, 10, 5, 10]
    fig, axes = plt.subplots(1, 3, figsize=(12, 7.8), dpi=100, gridspec_kw={'width_ratios': [1.2, 1, 1]})
    fig.patch.set_facecolor(BG)
    fig.suptitle('Synthetic results after the fix', fontsize=24, fontweight='bold', x=.05, ha='left', color=INK)
    fig.text(.05, .88, DATE + ' | Source: recorded post-fix verification', fontsize=13, color=MUTED)
    for ax, values, denoms, title, limit, colour in zip(axes, [total, [0]*4, clean], [total, total, clean], ['Status matches', 'Wrong releases', 'Clean releases'], [48, 48, 14], [GREEN, AMBER, GREEN]):
        ax.set_facecolor(BG)
        ax.barh(range(4), values, color=colour, height=.45)
        ax.set_ylim(3.7, -.7)
        ax.set_xlim(0, limit)
        ax.set_title(title, fontsize=14, fontweight='bold', pad=20)
        ax.set_xlabel('Count of cases', fontsize=12)
        ax.set_yticks(range(4), labels if ax is axes[0] else ['']*4, fontsize=11)
        ax.tick_params(axis='y', length=0)
        ax.grid(axis='x', alpha=.18)
        ax.set_axisbelow(True)
        for i, (n, den) in enumerate(zip(values, denoms)):
            ax.text(n + .5, i, f'{n}/{den}', va='center', fontsize=12, color=INK)
        for side in ['top', 'right', 'left']:
            ax.spines[side].set_visible(False)
    axes[0].set_ylabel('Synthetic test set', fontsize=12)
    fig.subplots_adjust(left=.27, right=.97, top=.77, bottom=.24, wspace=.3)
    fig.text(.05, .14, 'Wrong release: READY when the expected label is HOLD.', fontsize=12, color=INK)
    fig.text(.05, .10, 'Fresh reasons: 23/23 exact; 12/35 fresh cases graded on status only.', fontsize=12, color=INK)
    fig.text(.05, .06, 'All supplied data. These counts do not establish request authenticity.', fontsize=12, color=MUTED)
    p = OUT / 'results.png'
    fig.savefig(p, facecolor=BG)
    plt.close(fig)
    assert p.stat().st_size < 500_000
    print(f'results.png: 1200 x 780, {p.stat().st_size} bytes')


def runtime_image():
    runtime = json.loads((ROOT / 'evidence/n8n/runtime-test.json').read_text())
    im, d = canvas('Recorded n8n manual runs', 'Inactive synthetic copy | ' + DATE + ' | No new runtime calls for these docs', 1130)
    d.text((45, 140), 'Case', font=font(21, True), fill=INK)
    d.text((775, 140), 'Final status / reason', font=font(21, True), fill=INK)
    names = [
        'Clean request', 'Free text present', 'Engine failure caught inside Gate', 'Unknown fixture',
        'Loader throws', 'Gate throws', 'Audit throws', 'Output throws',
        'Gate passes through an ordinary item', 'Validation passes through an ordinary item',
        'Audit passes through a clean item',
    ]
    assert len(runtime['results']) == len(names) == 11
    for i, (row, name) in enumerate(zip(runtime['results'], names)):
        y = 185 + 69*i
        d.rounded_rectangle((35, y-6, 1165, y+57), radius=5, fill='white')
        d.text((50, y+10), name, font=font(22), fill=INK)
        ready = row['status'] == 'READY_FOR_CONTROLLER_UPDATE'
        d.text((780, y), 'READY' if ready else 'HOLD', font=font(22, True), fill=GREEN if ready else AMBER)
        d.text((780, y+30), ', '.join(row['reasons']) or 'No reasons', font=font(18), fill=MUTED)
    y = 975
    wrapped(d, 'Expected outcomes: 11 of 11 manual tests. One READY; ten HOLD. Hangs and aborts not tested. Nothing checks the last node if the executor bypasses it.', 45, y, size=21, width=1100)
    save(im, 'n8n-runs.png')


def example_images():
    js = '''const rows=require('./fixtures/dev/cases.json'),{run}=require('./lib/engine');
console.log(JSON.stringify([0,3,4,5].map(i=>({company:rows[i].input.request.legal_name,result:run(rows[i].input,{gateEnabled:true})}))));'''
    rows = json.loads(subprocess.run(['node', '-e', js], cwd=ROOT, check=True, text=True, capture_output=True).stdout)
    descriptions = [
        ('clean', 'Clean supplied evidence', 'No text. Callback recorded. Separate approver. Supplied account check matches. Exposure is below the cap.', 'The controller decides and makes any change.'),
        ('callback', 'Missing callback', 'No callback record was supplied.', 'A person makes and records the callback.'),
        ('text', 'Text needs a person', 'The synthetic email body asks for a remittance-account update.', 'A person reads the text and reviews the request.'),
        ('account', 'Account format hold', 'The supplied sort code has the wrong length.', 'A person obtains corrected evidence.'),
    ]
    for row, (slug, title, detail, action) in zip(rows, descriptions):
        result = row['result']
        im, d = canvas(title, 'Visible development example | Engine rerun ' + DATE, 800)
        y = wrapped(d, 'Fictional company: ' + row['company'], 45, 153, size=26, bold=True)
        y = wrapped(d, detail, 45, y+25, size=24)
        y = wrapped(d, result['status'], 45, y+24, size=26, bold=True, colour=GREEN if not result['reasons'] else AMBER)
        y = wrapped(d, 'Reasons: ' + (', '.join(result['reasons']) or '[]'), 45, y+15, size=23)
        y = wrapped(d, 'Account suffix: ' + ('****' + result['account_last4'] if result['account_last4'] else 'absent'), 45, y+12, size=23)
        y = wrapped(d, action, 45, y+20, size=24)
        d.line((45, 592, 1155, 592), fill=MUTED, width=1)
        wrapped(d, 'Any non-blank text holds. The real text-free share is unknown.\nA PASS or FULL_MATCH input does not prove a request is genuine.\nSynthetic data only. No bank details were changed.', 45, 616, size=21, colour=MUTED)
        assert y < 590
        save(im, 'example-' + slug + '.png')


if __name__ == '__main__':
    workflow_image()
    tests_image()
    results_image()
    runtime_image()
    example_images()
