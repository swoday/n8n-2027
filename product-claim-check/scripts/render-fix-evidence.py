"""Render local evidence without accessing an external instance or network."""
import json
import os
import re
import textwrap
from pathlib import Path
os.environ.setdefault("MPLCONFIGDIR", "/tmp/sourcecheck-matplotlib")
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

root = Path(__file__).resolve().parents[1]
out = root / "screenshots"
out.mkdir(exist_ok=True)
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 12})
ink, blue, paper = "#182f40", "#275c80", "#f6f3eb"

def canvas(title, subtitle, size=(12, 6)):
    fig, ax = plt.subplots(figsize=size, facecolor=paper)
    ax.set_facecolor(paper)
    fig.suptitle(title, fontsize=22, color=ink, x=.08, ha="left", y=.96)
    fig.text(.08, .87, subtitle, fontsize=10, color=ink)
    return fig, ax

def save(fig, name):
    fig.savefig(out / name, dpi=110, facecolor=paper, bbox_inches="tight")
    plt.close(fig)

summary = json.loads((root / "evidence/eval-sealed-fix-r1.txt").read_text().strip().splitlines()[-1])
log = (root / "evidence/test-assertions-fix-r1.txt").read_text()
counts = {key: int(re.search(r"\b" + key + r" (\d+)", log).group(1)) for key in ["tests", "pass", "fail", "skipped"]}

fig, ax = canvas("Offline assertion results", "Supplied synthetic offline assertion set | 16 December 2026")
ax.barh(["Succeeded", "Failed", "Skipped"], [counts["pass"], counts["fail"], counts["skipped"]], color=[blue, "#a76c47", "#92989b"])
ax.set_xlabel("Assertions")
ax.set_xlim(0, counts["tests"] * 1.2)
for i, n in enumerate([counts["pass"], counts["fail"], counts["skipped"]]):
    ax.text(n + counts["tests"] * .02, i, str(n), va="center", color=ink)
ax.spines[["top", "right"]].set_visible(False)
fig.subplots_adjust(top=.75, left=.2)
save(fig, "tests.png")

fig, ax = canvas("A diagnostic with no clean releases", "Sealed synthetic rules-only set | 16 December 2026")
vals = [summary["passed"], summary["cases"] - summary["passed"]]
ax.bar(["Matched grader", "Did not match"], vals, color=[blue, "#a76c47"])
ax.set_ylim(0, summary["cases"])
ax.set_ylabel("Cases in sealed set")
for i, n in enumerate(vals):
    ax.text(i, n + .5, f'{n}/{summary["cases"]}', ha="center", color=ink)
fig.text(.08, .03, f'Clean CORRECT: {summary["cleanCorrect"]}/{summary["cleanTotal"]}. No live judge. Safety result not yet meaningful.', fontsize=11, color=ink)
fig.subplots_adjust(top=.75, bottom=.2)
save(fig, "results.png")

workflow = json.loads((root / "workflow.json").read_text())
main = [n for n in workflow["nodes"] if n["position"][1] == 0]
fig, ax = canvas("Inactive workflow export", "Static local rendering of the actual export | no instance accessed", (15, 9))
ax.set_xlim(0, 4)
ax.set_ylim(-1, 4)
ax.axis("off")
positions = []
for i, node in enumerate(main):
    row, col = divmod(i, 4)
    if row % 2:
        col = 3 - col
    x, y = col, 3 - row
    positions.append((x + .46, y + .25))
    ax.add_patch(FancyBboxPatch((x, y), .92, .52, boxstyle="round,pad=.015", facecolor="white", edgecolor=blue))
    label = node["name"].replace("Manual showcase start", "Manual start")
    ax.text(x + .46, y + .26, "\n".join(textwrap.wrap(label, 19)), ha="center", va="center", color=ink, fontsize=10)
for a, b in zip(positions, positions[1:]):
    ax.annotate("", xy=b, xytext=a, arrowprops={"arrowstyle": "->", "color": blue, "alpha": .4}, zorder=0)
fig.text(.08, .04, "Judge, drafting and publishing stubs are disabled and unconnected. The exported engine has no bound judge.", fontsize=11, color=ink)
fig.subplots_adjust(top=.8)
save(fig, "workflow.png")

cards = [
    ("routine.png", "Routine factual wording", "The Ridgeway 2.5-Tonne Low-Profile Trolley Jack has a rated lifting capacity of 2500 kg, a minimum saddle height of 8.5 cm and a 60.96 cm lifting handle.", "All clauses bind. CORRECT only with the simulated clear judge. Live release not run."),
    ("escalation.png", "Protected wording", "Not safe, never green, no pain.", "PERSON. Negation does not remove green, health or safety flags."),
    ("contradiction.png", "Factual contradiction", "Unit weight: 31.5 kg.", "WRONG against the pinned trolley-jack source. The page is held."),
]
for name, title, statement, result in cards:
    fig, ax = canvas(title, "Supplied synthetic test input and local outcome | 16 December 2026")
    ax.axis("off")
    ax.text(.05, .67, "\n".join(textwrap.wrap(statement, 68)), transform=ax.transAxes, fontsize=17, color=ink, va="top")
    ax.text(.05, .23, "\n".join(textwrap.wrap(result, 82)), transform=ax.transAxes, fontsize=13, color=blue, va="top")
    fig.subplots_adjust(top=.78)
    save(fig, name)
print("Rendered local workflow, assertion and diagnostic evidence plus synthetic example cards.")
