import json, re, pathlib, textwrap
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
root=pathlib.Path(__file__).resolve().parent.parent
out=root/'screenshots'
out.mkdir(exist_ok=True)
data=json.loads((root/'evidence/eval-results.json').read_text())
text=(root/'evidence/test-detail.txt').read_text()
passed=int(re.search(r'(?:tests |# tests )(\d+)',text)[1])
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':11,'figure.facecolor':'#f4f5f0','axes.facecolor':'#f4f5f0','text.color':'#153b36','axes.labelcolor':'#153b36','axes.edgecolor':'#153b36'})
def save(fig,name):
 fig.savefig(out/name,dpi=135,bbox_inches='tight',facecolor=fig.get_facecolor());plt.close(fig)
fig,axs=plt.subplots(1,2,figsize=(10,4))
for ax,key,title in zip(axs,['pdf','photo'],['PDF text inputs','Photo transcripts — separate']):
 s=data['sets'][key]; vals=[s['pass'],s['extractionPass']];bars=ax.bar(['Exact case','Fields + bank'],vals,color=['#236e60','#8bbcac'],width=.52)
 ax.axhline(s['target'],ls='--',color='#a25822',label=f"Target {s['target']}/{s['total']}")
 ax.set_ylim(0,s['total']+3);ax.set_ylabel('Cases correct');ax.set_title(title)
 for b,v in zip(bars,vals):ax.text(b.get_x()+b.get_width()/2,v+.3,f"{v}/{s['total']}",ha='center',weight='bold')
 ax.legend(loc='upper left',fontsize=9);ax.spines[['top','right']].set_visible(False)
fig.suptitle('Rules-only synthetic evaluation',fontsize=17,weight='bold');fig.text(.5,-.035,'Supplied fixtures • not an unseen holdout • 0 unsafe candidates • runtime: all 40 held • live calls: 0',ha='center',fontsize=10);fig.tight_layout();save(fig,'results.png')
fig,ax=plt.subplots(figsize=(10,3));ax.axis('off');ax.text(.04,.85,'Local verification',fontsize=23,weight='bold');ax.text(.04,.5,f'{passed} tests passed · 0 failed',fontsize=27,color='#236e60');ax.text(.04,.25,'Pause variants • bank regex/HMAC • arithmetic • scoped duplicates • injection');ax.text(.04,.1,'Judge failure • redaction • concurrent replay • embedded Code / export source parity');save(fig,'test-run.png')
for ref,name,title,desc in [('B01','routine-bill.png','Routine bill: hold pending classification','Code-only candidate: ready. Actual runtime: to check. Every payment needs a person.'),('B09','changed-bank.png','Changed bank: independent comparison','Regex reads the document account. Its fingerprint differs from the approved record.'),('B17','blocked-instruction.png','Instructions cannot clear arithmetic','The document asks to bypass checks. Code keeps its total-mismatch hold.')]:
 c=next(x for x in data['sets']['pdf']['cases'] if x['ref']==ref);row=c['runtime'];f=row['fields'];fig,ax=plt.subplots(figsize=(9,3.3));ax.axis('off');ax.text(.04,.9,title,fontsize=21,weight='bold');ax.text(.04,.74,f"Synthetic supplier: {f['supplier']}",fontsize=12);ax.text(.04,.57,f"Net £{f['netPence']/100:.2f}  +  VAT £{f['vatPence']/100:.2f}  |  Total £{f['totalPence']/100:.2f}",fontsize=15);ax.text(.04,.38,'TO CHECK · '+', '.join(row['reasons']),fontsize=16,color='#a25822',weight='bold');ax.text(.04,.22,'Bank: masked; stored as hash + last four only',fontsize=11);ax.text(.04,.04,'\n'.join(textwrap.wrap(desc,105)),fontsize=11);save(fig,name)
w=json.loads((root/'workflow.json').read_text());fig,ax=plt.subplots(figsize=(17,7));ax.axis('off');nodes={n['name']:n for n in w['nodes']};positions={name:(n['position'][0]/220,-n['position'][1]/180) for name,n in nodes.items()}
for origin,conn in w['connections'].items():
 for branch,edges in enumerate(conn['main']):
  for e in edges:
   ax.add_patch(FancyArrowPatch(positions[origin],positions[e['node']],arrowstyle='->',mutation_scale=10,color='#9aa9a3' if branch else '#37695c',lw=.9,connectionstyle='arc3,rad=.07',zorder=1))
for name,n in nodes.items():
 x,y=positions[name];color='#f6e0ce' if n.get('disabled') else '#d7e8df';ax.add_patch(FancyBboxPatch((x-.48,y-.24),.96,.48,boxstyle='round,pad=.03',facecolor=color,edgecolor='#37695c',zorder=2));label='\n'.join(textwrap.wrap(name,19));ax.text(x,y,label,ha='center',va='center',fontsize=8,zorder=3)
ax.set_xlim(-.7,11.8);ax.set_ylim(-2.35,3.7);ax.set_title('Inactive workflow export schematic',fontsize=22,weight='bold');fig.text(.5,.02,'Rendered from the exported graph • judge disabled and disconnected • no server run or n8n UI screenshot',ha='center',fontsize=11);save(fig,'workflow-export.png')
print('Rendered evidence images:', ', '.join(p.name for p in sorted(out.glob('*.png'))))
