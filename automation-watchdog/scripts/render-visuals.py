"""Offline Matplotlib renders of measured evidence; no browser or live screenshot claim."""
import json, pathlib, textwrap, re
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
root=pathlib.Path(__file__).resolve().parent.parent
out=root/'screenshots';out.mkdir(exist_ok=True)
spec=json.loads((root/'visuals-spec.json').read_text())
report=json.loads((root/'evidence/eval-results.json').read_text())
COL={'routine':'#1a7f37','escalation':'#9a6700','blocked':'#cf222e'}
for i,e in enumerate(spec['examples'],1):
    fig,ax=plt.subplots(figsize=(12,3.2));ax.set(xlim=(0,1),ylim=(0,1));ax.axis('off')
    for x,w,fc,ec in [(0.01,.44,'#f6f8fa','#d0d7de'),(.54,.45,'#ffffff',COL[e['kind']])]:
        ax.add_patch(FancyBboxPatch((x,.1),w,.8,boxstyle='round,pad=0.01',facecolor=fc,edgecolor=ec,linewidth=2))
    ax.text(.035,.8,'SYNTHETIC INPUT · '+e['id'].upper(),fontsize=9,color='#57606a')
    ax.text(.035,.68,'\n'.join(textwrap.wrap(e['input_title'],38)),fontsize=12,weight='bold',va='top')
    ax.text(.035,.43,'\n'.join(textwrap.wrap(e['input'],45)),fontsize=11,va='top')
    ax.text(.49,.5,'→',ha='center',fontsize=25,color='#57606a')
    ax.text(.565,.8,e['badge'],fontsize=11,color=COL[e['kind']],weight='bold')
    ax.text(.565,.65,e['output'],fontsize=12,va='top',linespacing=1.8)
    fig.tight_layout();fig.savefig(out/f'example-{i}-{e["kind"]}.png',dpi=130);plt.close(fig)
chart=spec['chart'];fig,axes=plt.subplots(1,len(chart['panels']),figsize=(12.6,4.1))
for ax,p in zip(axes,chart['panels']):
    labels=[x[0] for x in p['bars']];values=[x[1] for x in p['bars']]
    bars=ax.bar(labels,values,color=[x[2] if len(x)>2 else '#0969da' for x in p['bars']])
    ax.set_title(p['title'],fontsize=11);ax.set_ylim(0,p['ymax']);ax.set_ylabel('Cases (count)');ax.set_xlabel('Observed outcome')
    for b,x in zip(bars,p['bars']):ax.text(b.get_x()+b.get_width()/2,b.get_height()+.03*p['ymax'],x[3] if len(x)>3 else str(x[1]),ha='center',fontsize=10)
    ax.spines[['top','right']].set_visible(False)
fig.suptitle(chart['title'],fontsize=13,weight='bold');fig.text(.5,.01,chart['source'],ha='center',fontsize=8)
fig.tight_layout(rect=[0,.06,1,.93]);fig.savefig(out/'results.png',dpi=140);plt.close(fig)
# Plot actual exported node positions and main/error connections, without node IDs or expressions.
wf=json.loads((root/'workflow.json').read_text());fig,ax=plt.subplots(figsize=(25,9));ax.axis('off')
nodes={n['name']:n for n in wf['nodes']};ax.set(xlim=(-190,3320),ylim=(-1000,1100))
for name,ports in wf['connections'].items():
    a=nodes[name];x,y=a['position'];
    for index,targets in enumerate(ports['main']):
        for target in targets or []:
            b=nodes[target['node']];tx,ty=b['position'];error=index==1 and a.get('onError')=='continueErrorOutput'
            ax.add_patch(FancyArrowPatch((x+80,-y),(tx-80,-ty),arrowstyle='-|>',mutation_scale=9,color='#cf222e' if error else '#587495',alpha=.18 if error else .65,linewidth=.6 if error else 1.1,connectionstyle='arc3,rad=.02'))
for n in wf['nodes']:
    x,y=n['position'];paused=n.get('disabled',False)
    ax.add_patch(FancyBboxPatch((x-95,-y-53),190,106,boxstyle='round,pad=5',edgecolor='#a9adb3' if paused else '#0969da',facecolor='#f6f8fa' if paused else '#edf5ff',linewidth=1.2,linestyle='--' if paused else '-'))
    title='\n'.join(textwrap.wrap(n['name'],22));title+= '\n(disabled)' if paused else ''
    ax.text(x,-y,title,ha='center',va='center',fontsize=7.5,color='#57606a' if paused else '#17355b')
ax.text(-180,1050,'Quiet-Failure Watch · exported inactive graph',fontsize=17,weight='bold')
ax.text(-180,965,'Offline schematic from workflow export · dashed boxes are disabled templates · red lines are best-effort error routes',fontsize=10,color='#57606a')
ax.text(-180,-945,'This is an export diagram, not a screenshot of a deployed n8n instance. No credentials, hostnames or secret values are shown.',fontsize=9,color='#57606a')
fig.tight_layout();fig.savefig(out/'01-n8n-canvas.png',dpi=120);plt.close(fig)
# Summaries are copied from real run output and measured evaluation fields.
lines=(root/'evidence/test-run.txt').read_text().replace('ℹ ', '').splitlines()
fig,ax=plt.subplots(figsize=(11,4));fig.patch.set_facecolor('#0d1117');ax.set_facecolor('#0d1117');ax.axis('off')
ax.text(.02,.95,'Local test output · measured',fontsize=15,weight='bold',color='#58a6ff',va='top')
ax.text(.02,.81,'\n'.join(lines),fontsize=11,color='#c9d1d9',va='top',family='monospace',linespacing=1.4)
fig.tight_layout();fig.savefig(out/'02-tests.png',dpi=130);plt.close(fig)
t=report['totals'];m=report['runtime']
body=f"Exact cases: {t['passed']}/{t['total']}\nAlert-required cases caught: {t['caught']}/{t['alertRequired']}\nQuiet cases: {t['quiet']}/{t['quietCases']}\nFalse alarms: {t['falseAlarms']} · Unsafe outcomes: {t['unsafe']}\nSends: {t['sends']} · Privacy failures: {t['privacyFailures']} · Repairs: {t['repairs']}\n\nMean local compute: {m['meanMs']:.3f} ms; p95: {m['p95Ms']:.3f} ms\n{m['samples']} measured watchdog check cycles · model/API cost £0\n\nBuilder-visible synthetic fixtures. A blind holdout, independent review,\nlive import and actual alert-delivery drill have not run."
fig,ax=plt.subplots(figsize=(11,5));ax.axis('off');ax.text(.02,.95,'Measured synthetic evaluation',fontsize=17,weight='bold',va='top',color='#17355b');ax.text(.02,.82,body,fontsize=12,va='top',linespacing=1.5);fig.tight_layout();fig.savefig(out/'03-results.png',dpi=130);plt.close(fig)
for p in out.glob('_*.html'):p.unlink()
status={'renderer':'Matplotlib offline fallback','browserTools':{'visuals.py':'Chromium launch failed: sandbox shutdown Operation not permitted','shots.py':'Chromium launch failed; raw output in evidence/shots-tool-output.txt'},'liveN8nScreenshot':False,'pngs':[{'file':p.name,'bytes':p.stat().st_size}for p in sorted(out.glob('*.png'))]}
(root/'evidence/visuals-status.json').write_text(json.dumps(status,indent=2)+'\n')
print(json.dumps(status,indent=2))
