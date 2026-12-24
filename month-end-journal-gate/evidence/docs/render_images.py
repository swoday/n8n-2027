"""Render public evidence images offline. No protected inputs or files are changed."""
from pathlib import Path
import html
import json
import re
import subprocess
import math
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'screenshots'
NAVY = '#132d42'
TEAL = '#176956'
AMBER = '#9a5315'
GREY = '#506475'
BG = '#f4f6f7'
WHITE = '#ffffff'
DATE = '24 December 2026'


def font(size=24, bold=False):
    return ImageFont.truetype('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf', size)


def canvas(height, title, sub):
    im = Image.new('RGB', (1200, height), BG)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 1200, 12), fill=TEAL)
    d.text((48, 35), title, font=font(33, True), fill=NAVY)
    d.text((48, 89), sub, font=font(20), fill=GREY)
    return im, d


def wrapped(d, text, xy, width, size=24, colour=NAVY, bold=False, gap=10):
    x, y = xy
    f = font(size, bold)
    for para in text.split('\n'):
        line = ''
        for word in para.split():
            nxt = (line + ' ' + word).strip()
            if line and d.textlength(nxt, font=f) > width:
                d.text((x, y), line, font=f, fill=colour)
                y += size + gap
                line = word
            else:
                line = nxt
        if line:
            assert d.textlength(line, font=f) <= width, line
            d.text((x, y), line, font=f, fill=colour)
            y += size + gap
    return y


def save(im, name):
    dest = OUT / name
    im.save(dest, optimize=True)
    assert im.width == 1200
    assert dest.stat().st_size < 500_000
    print(name, f'{im.width}x{im.height}', dest.stat().st_size, 'bytes')


def arrow(d, points, colour):
    d.line(points, fill=colour, width=3)
    (x0, y0), (x, y) = points[-2:]
    angle = math.atan2(y-y0, x-x0)
    d.polygon([(x, y), (x-12*math.cos(angle-.45), y-12*math.sin(angle-.45)),
               (x-12*math.cos(angle+.45), y-12*math.sin(angle+.45))], fill=colour)


def workflow():
    wf = json.loads((ROOT / 'workflow.json').read_text())
    im, d = canvas(1390, 'Rendered from the workflow export',
                   'Synthetic manual workflow | Code nodes | Inactive | Not a screen capture')
    normal = ['Manual Trigger', 'Synthetic Fixture Loader', 'Single Entry', 'Gate',
              'Audit Receipt', 'Output']
    positions = {name: (300, y) for name, y in zip(normal, [180, 290, 400, 510, 620, 840])}
    positions.update({'Failure Hold': (900, 560), 'Last Resort Hold': (900, 840)})
    disabled = [n for n in wf['nodes'] if n.get('disabled')]
    for n, pos in zip(disabled, [(230, 1090), (600, 1090), (970, 1090), (415, 1210), (785, 1210)]):
        positions[n['name']] = pos
    assert set(positions) == {n['name'] for n in wf['nodes']}
    edges = []
    for source, connections in wf['connections'].items():
        for branch, items in enumerate(connections.get('main', [])):
            for edge in items:
                target = edge['node']
                edges.append((source, target, branch))
                x, y = positions[source]
                tx, ty = positions[target]
                colour = AMBER if branch else TEAL
                if source in normal and target in normal:
                    points = [(x, y+33), (tx, ty-33)]
                elif target == 'Failure Hold':
                    lane = 525 + normal.index(source)*36
                    ey = ty-24 + normal.index(source)*12
                    points = [(x+160,y),(lane,y),(lane,ey),(tx-160,ey)]
                    d.text((x+169,y-24), 'error', font=font(16), fill=AMBER)
                elif source == 'Failure Hold' and target == 'Output':
                    points = [(x-160,y+22),(690,y+22),(690,ty+16),(tx+160,ty+16)]
                    d.text((525,ty+28), 'hold result', font=font(16), fill=TEAL)
                elif source == 'Failure Hold':
                    points = [(x,y+33),(tx,ty-33)]
                    d.text((x+12,ty-126), 'error', font=font(16), fill=AMBER)
                else:
                    points = [(x+160,y-16),(tx-160,ty-16)]
                    d.text((550,y-42), 'error', font=font(16), fill=AMBER)
                arrow(d, points, colour)
    for n in wf['nodes']:
        name = n['name']
        x, y = positions[name]
        is_disabled = n.get('disabled', False)
        fill = '#e4e9ed' if is_disabled else WHITE
        d.rounded_rectangle((x-160,y-33,x+160,y+33), 12, fill=fill,
                            outline=GREY if is_disabled else NAVY, width=2)
        size = 18 if len(name) > 21 else 21
        f = font(size, True)
        assert d.textlength(name, font=f) < 305
        d.text((x,y),name,anchor='mm',font=f,fill=GREY if is_disabled else NAVY)
    d.text((48,950),f'{len(wf["nodes"])} nodes | {len(edges)} edges | Every exported edge shown',font=font(23,True),fill=NAVY)
    d.text((48,992),'Green: normal output. Amber: error output. Grey: disabled and disconnected.',font=font(21),fill=GREY)
    d.text((48,1310),'No live connections. A controller posts every journal separately.',font=font(23),fill=NAVY)
    save(im,'workflow.png')
    return len(wf['nodes']), len(edges)


def tests():
    im,d=canvas(950,'Tests: private copy and published folder',f'Synthetic Node unit and workflow tests | {DATE}')
    blocks=[('RECORDED COMPLETE SUITE','1,732 of 1,732 passed',
             'Counted with test isolation off. MED-A identifies 20 duplicate counted tests.'),
            ('RECORDED SEAL CHECK','12 of 12 files matched',
             'Historical evidence only. The unpublished key was not opened for these documents.'),
            ('THIS PUBLISHED FOLDER','1,731 passed, 0 failed, 1 skipped of 1,732',
             'The skipped seal check needs the private answer key.')]
    y=154
    for label,value,note in blocks:
        d.rounded_rectangle((48,y,1152,y+164),12,fill=WHITE)
        d.text((72,y+15),label,font=font(19,True),fill=GREY)
        d.text((72,y+48),value,font=font(30,True),fill=NAVY)
        end=wrapped(d,note,(72,y+99),1030,21)
        assert end < y+165
        y+=185
    save(im,'tests.png')


def results():
    # Read the reported evaluation counts, never the unpublished case sets.
    # Recorded counts from README.md: cases, exact, clean released, clean controls, wrong releases.
    # The per-case result files are not published.
    parsed={'Dev':(8,8,2,2,0),'Sealed':(40,40,10,10,0),'Blind':(40,40,10,10,0),'Supplied':(10,10,5,5,0),'Fresh':(38,38,10,10,0)}
    labels=['Dev','Sealed','Blind','Supplied','Fresh']
    im,d=canvas(1060,'Usefulness beside wrong releases',f'Synthetic evaluations | {DATE} | Fresh: second run')
    d.text((65,154),'Status and reasons exact',font=font(26,True),fill=NAVY)
    d.text((650,154),'Clean journals released',font=font(26,True),fill=NAVY)
    # Two horizontal bar plots with explicit count axes and denominators.
    for offset, maximum, metric in [(0,40,1),(585,10,2)]:
        left=offset+173
        axis_y=742
        right=offset+540
        d.line([(left,220),(left,axis_y),(right,axis_y)],fill=GREY,width=2)
        for tick in [0,maximum//2,maximum]:
            x=left+(right-left)*tick/maximum
            d.line([(x,220),(x,axis_y)],fill='#dae1e6',width=1)
            d.text((x,axis_y+17),str(tick),anchor='mt',font=font(20),fill=GREY)
        for i,label in enumerate(labels):
            n,exact,clean,clean_total,wrong=parsed[label]
            v=parsed[label][metric]
            den=n if metric==1 else clean_total
            y=250+i*96
            d.text((offset+52,y+4),label,font=font(22,True),fill=NAVY)
            d.rectangle((left,y,left+(right-left)*v/maximum,y+28),fill=NAVY if metric==1 else TEAL)
            d.text((left,y+38),f'{v} of {den}',font=font(21,True),fill=NAVY)
        d.text((left,axis_y+55),'Number of journals',font=font(22),fill=GREY)
    y=845
    y=wrapped(d,'Wrong releases (READY where expected HOLD): Dev 0 of 8; sealed 0 of 40; blind 0 of 40; supplied 0 of 10; fresh 0 of 38.',(52,y),1090,23)
    y=wrapped(d,'Sealed, blind and supplied are post-fix regressions. Only fresh probes were new after the fix; the same test operator wrote them.',(52,y+20),1090,22)
    assert y<1035
    save(im,'results.png')


def n8n_runs():
    report=json.loads((ROOT/'evidence/n8n/runtime-test.json').read_text())
    rows=report['results']
    ready=sum(r['status']=='READY_FOR_CONTROLLER_POST' for r in rows)
    im,d=canvas(1430,'Manual synthetic n8n runs',f'Inactive copy | {DATE} | {len(rows)} intended outcomes of {len(rows)} runs')
    d.text((48,145),f'{ready} clean READY of {ready} clean run | {len(rows)-ready} holds of {len(rows)-ready} hold runs',font=font(27,True),fill=NAVY)
    d.text((48,207),'CASE',font=font(20,True),fill=GREY)
    d.text((765,207),'RESULT / REASONS',font=font(20,True),fill=GREY)
    # Typeset the actual recorded cases with shorter descriptive labels.
    labels=['Clean journal','Free text present','Gate throws','Output throws','Unknown fixture',
            'Switch off, clean journal','Loader throws','Single Entry throws','Audit throws',
            'Output and Failure Hold throw','Single Entry passes through','Gate passes through',
            'Audit passes through','Crafted risky READY; entry and Gate pass through',
            'Crafted risky READY; Gate and Audit pass through',
            'Crafted risky READY; entry, Gate and Audit pass through']
    y=248
    for label,row in zip(labels,rows):
        d.rectangle((40,y-5,1160,y+53),fill=WHITE)
        wrapped(d,label,(52,y),680,20,gap=5)
        if not row['reasons']:
            d.text((765,y),'READY / no reasons',font=font(20,True),fill=TEAL)
        else:
            wrapped(d,'HOLD / '+', '.join(row['reasons']),(765,y),380,18,colour=AMBER,gap=3)
        y+=65
    y=wrapped(d,'Instance copy used disabled no-ops for Slack and data tables and saved execution results for inspection.',(48,y+12),1090,21)
    y=wrapped(d,'Hangs, aborts and pass-through of Output or Last Resort Hold were not tested.',(48,y+12),1090,21)
    assert y<1410
    save(im,'n8n-runs.png')


def examples():
    js=r'''
const E=require('./lib/engine'),config=require('./config/desk.json');
const rows=require('./fixtures/dev/cases.json');
const text=structuredClone(rows[0]);text.input.journal.notes='Synthetic note for controller review';
const selected=[['clean',rows[0],false],['amount',rows[2],false],['period',rows[3],false],['text',text,true]];
console.log(JSON.stringify(selected.map(([name,row,derived])=>{
 const d=E.run(row.input,{config,gateEnabled:true});const out=E.output(d);
 return {name,derived,card:out.card,status:out.status,reasons:out.reasons};
})));
'''
    records=json.loads(subprocess.check_output(['node','-e',js],cwd=ROOT,text=True))
    titles={'clean':'Clean journal','amount':'Negative amount','period':'Locked posting period','text':'Non-blank note'}
    for record in records:
        im,d=canvas(940,titles[record['name']],f'Synthetic development data | Engine output | {DATE}')
        subtitle='Derived clean fixture: only a synthetic note added in memory.' if record['derived'] else 'Unchanged development fixture. All example people and businesses are fictional.'
        y=wrapped(d,subtitle,(48,145),1100,22)
        if record['name']=='amount':
            detail='Input: debit -5,000; credit 5,000 GBP minor units. Totals unavailable.'
        elif record['name']=='period':
            detail='Input: period status LOCKED; debits and credits each 15,000 GBP minor units.'
        elif record['name']=='text':
            detail='Input note: Synthetic note for controller review. Debits and credits each 15,000 GBP minor units.'
        else:
            detail='Input: blank prose; debits and credits each 15,000 GBP minor units.'
        y=wrapped(d,detail,(48,y+12),1100,23)
        d.rounded_rectangle((40,y+15,1160,825),16,fill=WHITE)
        y+=40
        paragraphs=re.findall(r'<p>(.*?)</p>',record['card'])
        for i,para in enumerate(paragraphs):
            y=wrapped(d,html.unescape(para),(64,y),1070,25 if i==0 else 23,
                      colour=TEAL if i==0 and not record['reasons'] else NAVY,
                      bold=i==0,gap=10)
            y+=17
        assert y<815,(record['name'],y)
        wrapped(d,'Controller review and posting remain outside this workflow.',(48,864),1100,23,bold=True)
        save(im,'example-'+record['name']+'.png')
    return [(r['name'],r['status'],r['reasons']) for r in records]


if __name__=='__main__':
    OUT.mkdir(exist_ok=True)
    nodes,edges=workflow()
    tests()
    results()
    n8n_runs()
    cards=examples()
    print('Export coverage:',nodes,'nodes,',edges,'edges')
    print('Engine cards:',json.dumps(cards))
