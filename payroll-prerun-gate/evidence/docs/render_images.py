"""Render synthetic evidence only. Run from the project root with Python 3."""
import json
import subprocess
import textwrap
import os
from pathlib import Path
os.environ.setdefault('MPLCONFIGDIR', '/tmp/payroll-docs-mpl-cache')
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

OUT = Path('screenshots')
OUT.mkdir(exist_ok=True)
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 13})
NAVY, GREEN, AMBER = '#18364b', '#24756b', '#a35716'

def save(fig, name):
    fig.savefig(OUT / name, dpi=100, facecolor='#f7f5ef')
    plt.close(fig)
    assert (OUT / name).stat().st_size < 500000

def card(name, title, lines):
    fig = plt.figure(figsize=(12, 6), facecolor='#f7f5ef')
    fig.text(.06, .9, title, fontsize=23, color=NAVY, weight='bold')
    y = .77
    for line in lines:
        wrapped = textwrap.fill(line, 86)
        fig.text(.06, y, wrapped, fontsize=15, color=NAVY, va='top', linespacing=1.5)
        y -= .075 * (wrapped.count('\n') + 1) + .035
    save(fig, name)

wf = json.loads(Path('workflow.json').read_text())
fig, ax = plt.subplots(figsize=(12, 8), facecolor='#f7f5ef')
fig.subplots_adjust(left=.02, right=.98, bottom=.05, top=.87)
ax.set_xlim(-120, 1240)
ax.set_ylim(-370, 400)
ax.invert_yaxis()
ax.axis('off')
fig.suptitle('Rendered from the workflow export', fontsize=23, color=NAVY)
fig.text(.5, .91, 'Code checks and manual trigger | disconnected stubs remain disabled', ha='center', color=NAVY)
pos = {n['name']: n['position'] for n in wf['nodes']}
edge_count = 0
for source, groups in wf['connections'].items():
    for branch, edges in enumerate(groups['main']):
        for edge in edges:
            edge_count += 1
            a, b = pos[source], pos[edge['node']]
            error = branch > 0
            ax.add_patch(FancyArrowPatch((a[0]+42, a[1]+32), (b[0]-42, b[1]+32),
                connectionstyle='arc3,rad='+str(.18 if error else -.10),
                arrowstyle='-|>', mutation_scale=13, linewidth=1.5,
                color=AMBER if error else GREEN, zorder=1))
for node in wf['nodes']:
    x, y = node['position']
    ax.add_patch(FancyBboxPatch((x-95,y-36),190,90,boxstyle='round,pad=4',
        facecolor='#e5e6e2' if node.get('disabled') else 'white',edgecolor=NAVY,zorder=2))
    label = textwrap.fill(node['name'], 18)
    ax.text(x,y+8,label,ha='center',va='center',fontsize=11,color=NAVY,zorder=3)
fig.text(.05,.025,'Green: normal output   Amber: error output   All exported edges shown',color=NAVY)
save(fig,'workflow.png')
print('Workflow:', len(wf['nodes']), 'nodes;', edge_count, 'edges')

card('tests.png','Synthetic test record | 25 December 2026',[
    'Private copy: 1,793 passed of 1,793 tests. Seal checks: 12 matching of 12.',
    'This published folder: 1,792 passed, 0 failed, 1 skipped of 1,793 tests. The skipped test needs the private answer key.',
    'No model is used at run time. Hosting is unmeasured.'])

fig, axs = plt.subplots(1,2,figsize=(12,6),facecolor='#f7f5ef')
fig.subplots_adjust(left=.08,right=.98,bottom=.32,top=.76,wspace=.3)
names=['Dev','Sealed','Blind','Supplied','Fresh']
for ax, values, totals, title in [(axs[0],[0,0,0,0,0],[8,40,40,10,40],'Wrong releases / all cases'),
                                 (axs[1],[2,10,10,5,12],[2,10,10,5,12],'Clean releases / clean controls')]:
    ax.bar(names,values,color=AMBER if ax is axs[0] else GREEN)
    ax.set_ylim(0,15)
    ax.set_ylabel('Number of lines')
    ax.set_xlabel('Synthetic test set')
    ax.set_title(title,fontsize=15)
    ax.tick_params(axis='x',rotation=25)
    for i,(v,t) in enumerate(zip(values,totals)):
        ax.text(i,v+.5,f'{v} of {t}',ha='center',fontsize=12)
fig.suptitle('Synthetic results | 25 December 2026',fontsize=22,color=NAVY)
fig.text(.06,.045,'Sealed, blind and supplied: regression checks. Fresh: same test operator, new after fix.\nFresh status: 40 of 40. Full reasons: 39 of 40. Both reason variants hold.',fontsize=12,color=NAVY)
save(fig,'results.png')

runtime=json.loads(Path('evidence/n8n/runtime-test.json').read_text())
ready=sum(x['status']=='READY_FOR_PAYROLL_SUBMIT' for x in runtime['results'])
held=len(runtime['results'])-ready
card('n8n-runs.png','Manual synthetic n8n runs | 25 December 2026',[
    f'{len(runtime["results"])} intended outcomes of {len(runtime["results"])} runs: {ready} clean READY of {ready} clean run; {held} holds of {held} hold runs.',
    'Covered exceptions, switch-off, intermediate pass-through and forged READY items.',
    'Output reruns checks on the original line. All final items had a review card.',
    'Not tested in n8n: hangs, aborts, pass-through of Output or Last Resort Hold.'])

js="const c=require('./fixtures/dev/cases.json'),e=require('./lib/engine');process.stdout.write(JSON.stringify(c.map(x=>({row:x.input.row,punch:x.input.punch_summary.missing_count,result:e.run(x.input,{gateEnabled:true})}))));"
cases=json.loads(subprocess.check_output(['node','-e',js],text=True))
for index,name,title,detail in [(0,'clean','Clean line','Gross equals prior gross. No missing punches. Blank text.'),
    (2,'punches','Missing punches','Hourly employee. Two missing punches.'),
    (3,'variance','Gross variance','Current gross is 130 percent of prior gross.'),
    (6,'text','Free text','Note: "Checked against rota sheet". Text is held without interpretation.')]:
    d=cases[index]['result']
    card('example-'+name+'.png',title+' | fictional development fixture',[
        detail,'Output: '+d['status'],'Reasons: '+(', '.join(d['reasons']) or 'none'),
        'A person must check the pay line and decide whether to submit it; this applies to every row, READY included.'])
print('Rendered 8 PNGs, each 1200 pixels wide and under 500 KB.')
