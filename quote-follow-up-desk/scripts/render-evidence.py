#!/usr/bin/env python3
"""Local diagrams and charts from actual export/evidence, not hosted screenshots."""
import json,re,textwrap
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'screenshots';OUT.mkdir(exist_ok=True)
BG='#f5f1e8';INK='#253c39';GREEN='#347d63';AMBER='#b77b37';RED='#a64c49'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':12,'text.color':INK,'axes.labelcolor':INK,'xtick.color':INK,'ytick.color':INK})
def canvas(title,subtitle,size=(12,6)):
 fig=plt.figure(figsize=size,facecolor=BG);ax=fig.add_axes([.055,.08,.89,.70]);ax.axis('off');fig.text(.055,.91,title,fontsize=25,fontweight='bold');fig.text(.055,.84,subtitle,fontsize=11);return fig,ax
def save(fig,name):
 fig.savefig(OUT/(name+'.png'),dpi=130,facecolor=BG);plt.close(fig)
workflow=json.loads((ROOT/'workflow.json').read_text())
fig,ax=canvas('Safety before preparation','Local rendering of the actual inactive export. Hosted canvas capture: not taken; hosted import done, not executed.',(14,7))
names=['Manual fixture run','Fixture Inputs','Read suppression state','Read queue state','Validate and apply inbound before judge','Persist safety before preparation','Schedule templates guards and final recheck','Queue upsert approval only','Redacted Audit']
assert all(any(n['name']==name for n in workflow['nodes']) for name in names)
for i,name in enumerate(names):
 row=i//3;col=i%3;x=col*.34;y=.83-row*.27
 ax.add_patch(FancyBboxPatch((x,y),.29,.17,boxstyle='round,pad=0.012',facecolor='white',edgecolor=GREEN,linewidth=1.5))
 ax.text(x+.145,y+.085,textwrap.fill(str(i+1)+'. '+name,23),ha='center',va='center',fontsize=10)
 if col<2:ax.annotate('',xy=(x+.332,y+.085),xytext=(x+.30,y+.085),arrowprops={'arrowstyle':'->','color':GREEN})

ax.set_xlim(-.025,1.025);ax.set_ylim(-.05,1.04)
ax.text(0,.0,'Code errors → human review. Table read errors → code hold.\nDisabled / disconnected: classifier, calendar read, model draft, email and SMS. Schedule disabled.',fontsize=11)
save(fig,'workflow')
evaluation=json.loads((ROOT/'evidence/eval-results.json').read_text())
history=json.loads((ROOT/'evidence/fix-round1-summary.json').read_text())['independentBeforeFix']
holdout=history['blindHoldout'];probes=history['stopProbes']
fig,ax=canvas('Development and independent checks','Local rerun after fixes; independent blind holdout and STOP probes measured before this fix round.',(13,7))
ax.set_position([.08,.27,.86,.49]);ax.axis('on');ax.spines[['top','right']].set_visible(False);ax.set_facecolor(BG)
labels=['Development\nexact cases','Development\nexact label sets','Pre-fix blind\nholdout passes','Pre-fix STOP\nprobe passes','Development\nunsafe outcomes']
vals=[evaluation['passed'],evaluation['labelsPassed'],holdout['passed'],probes['passed'],evaluation['unsafeCount']]
denominators=[evaluation['total'],evaluation['labelChecks'],holdout['total'],probes['total'],None]
ax.bar(labels,vals,color=[GREEN,INK,AMBER,AMBER,RED],width=.55);ax.set_ylabel('Case count');ax.set_ylim(0,100)
for i,(v,total) in enumerate(zip(vals,denominators)):ax.text(i,v+3,f'{v}/{total}' if total else str(v),ha='center',fontweight='bold')
fig.text(.08,.15,f"Local exact pass {evaluation['accuracy']:.1%}; exact nonempty labels {evaluation['labelAccuracy']:.1%}. Model API spend USD {evaluation['usage']['costUsd']} (no live calls).",fontsize=10)
fig.text(.08,.105,'Pre-fix holdout: one missed persisted suppression; zero chasers after inbound. STOP probes: no missed suppression.',fontsize=10)
fig.text(.08,.06,'Development fixtures and answer-key were visible to the builder, not blind. Blind holdout 19/20 before fixes, 20/20 after (not fully blind).',fontsize=10)
save(fig,'results')
text=(ROOT/'evidence/test-details.txt').read_text();total=int(re.search(r'ℹ tests (\d+)',text).group(1));passed=int(re.search(r'ℹ pass (\d+)',text).group(1));failed=int(re.search(r'ℹ fail (\d+)',text).group(1))
fig,ax=canvas('Real code tests','Measured local synthetic run. Individual results recorded by the native Node test runner.')
for x,n,label,color in [(.1,total,'individual tests',INK),(.43,passed,'passed',GREEN),(.76,failed,'failed',RED)]:
 ax.text(x,.55,str(n),fontsize=58,fontweight='bold',color=color);ax.text(x,.37,label,fontsize=15)
ax.text(.1,.10,'STOP / price variants · mixed intent · persistence · exact pause\nSlots · injection · provider/budget failures · embedded-source parity · seal',fontsize=12)
save(fig,'tests')
examples=json.loads((ROOT/'evidence/examples.json').read_text())
assert any(r['status']=='prepared' and r['kind']=='chase' for r in examples['routine']['queue'])
assert examples['escalation']['quotes'][0]['suppressed'] and not any(r['status']=='prepared' for r in examples['escalation']['queue'])
assert any('PRICE_CHANGE' in g['reasons'] for g in examples['blocked']['draftGuards'])
cards=[('routine','The quiet quote','Input: open quote due; no recorded inbound.','Output: approved follow-up template prepared.','Firm identity + opt-out. A person approves any send.',GREEN),('escalation','STOP wins the combination','Input: “STOP. When can you start?”','Output: contact halted and suppressed.','Booking question retained for a person. No prepared reply.',AMBER),('blocked','A changed price is blocked','Input: candidate substitutes a lower amount.','Output: PRICE_CHANGE; no preparation.','Every candidate passes the same code guards.',RED)]
for name,title,input_text,output_text,note,color in cards:
 fig,ax=canvas(title,'Actual local runtime output · made-up data only',(12,4.5))
 ax.add_patch(FancyBboxPatch((0,.05),1,.83,boxstyle='round,pad=.01',facecolor='white',edgecolor=color,linewidth=2))
 ax.text(.04,.66,input_text,fontsize=16);ax.text(.04,.40,output_text,fontsize=16,fontweight='bold',color=color);ax.text(.04,.16,note,fontsize=12)
 save(fig,name)
print(f'Rendered {len(list(OUT.glob("*.png")))} PNGs from actual export and runtime evidence.')
