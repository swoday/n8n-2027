"""Render documentation figures from local export, evidence and engine output.

No screen captures or external services. Run from the build root. Supply the
two documentation test logs to include the measured missing-key results.
"""
import argparse
import json
import math
import re
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "screenshots"
NAVY = "#182c40"
MUTED = "#516373"
BG = "#f4f5ef"
TEAL = "#147b70"
AMBER = "#ad5e13"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
DATE = "29 December 2026"


def font(size=28, bold=False, mono=False):
    return ImageFont.truetype(MONO if mono else BOLD if bold else FONT, size)


def canvas(height, title, subtitle):
    im = Image.new("RGB", (1200, height), BG)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 1200, 14), fill=TEAL)
    d.text((48, 38), title, font=font(38, True), fill=NAVY)
    d.text((48, 96), subtitle, font=font(23), fill=MUTED)
    return im, d


def wrap(d, text, width, f):
    lines = []
    current = ""
    for word in text.split():
        candidate = (current + " " + word).strip()
        if d.textlength(candidate, font=f) > width and current:
            lines.append(current)
            current = word
        else:
            current = candidate
    if current:
        lines.append(current)
    return lines or [""]


def para(d, text, xy, width=1080, size=27, fill=NAVY, bold=False):
    x, y = xy
    f = font(size, bold)
    for line in wrap(d, text, width, f):
        d.text((x, y), line, font=f, fill=fill)
        y += size + 12
    return y


def save(im, name):
    OUT.mkdir(exist_ok=True)
    target = OUT / name
    im.save(target, optimize=True)
    assert target.stat().st_size < 500_000, name
    assert im.width == 1200
    print(f"{name}: {im.width} x {im.height}, {target.stat().st_size} bytes")


def arrow(d, points, colour, width=3):
    d.line(points, fill=colour, width=width, joint="curve")
    a, b = points[-2:]
    angle = math.atan2(b[1] - a[1], b[0] - a[0])
    head = [b]
    for off in [-0.5, 0.5]:
        head.append((b[0] - 12 * math.cos(angle + off),
                     b[1] - 12 * math.sin(angle + off)))
    d.polygon(head, fill=colour)


def workflow():
    w = json.loads((ROOT / "workflow.json").read_text())
    edges = [(a, target["node"], port) for a, groups in w["connections"].items()
             for kind, ports in groups.items() for port, targets in enumerate(ports)
             for target in targets]
    nodes = {n["name"]: n for n in w["nodes"]}
    # Derive the normal route, including the newly added terminal guard.
    main = [next(n["name"] for n in w["nodes"] if "manualTrigger" in n["type"])]
    while True:
        following = [b for a, b, port in edges if a == main[-1] and port == 0]
        if not following:
            break
        assert len(following) == 1 and following[0] not in main
        main.append(following[0])
    assert len(main) == 10
    im, d = canvas(1450, "Rendered from the workflow export",
                   f"{len(nodes)} nodes and {len(edges)} edges | Code throughout | Inactive")
    boxes = {name: (48, 155 + i * 110, 488, 231 + i * 110)
             for i, name in enumerate(main)}
    boxes.update({"Failure Guard": (748, 806, 1152, 892),
                  "Last Resort Hold": (748, 1145, 1152, 1231)})
    disconnected = [n for n in nodes if n not in boxes]
    for i, name in enumerate(disconnected):
        boxes[name] = (748, 245 + i * 135, 1152, 331 + i * 135)
    assert set(boxes) == set(nodes)
    routed = 0
    error_to_guard = [(a, b, p) for a, b, p in edges
                      if b == "Failure Guard"]
    for a, b, port in edges:
        ax1, ay1, ax2, ay2 = boxes[a]
        bx1, by1, bx2, by2 = boxes[b]
        acy, bcy = (ay1 + ay2) / 2, (by1 + by2) / 2
        colour = AMBER if port else TEAL
        if a in main and b in main:
            points = [((ax1 + ax2) / 2, ay2), ((bx1 + bx2) / 2, by1)]
        elif b == "Failure Guard":
            k = error_to_guard.index((a, b, port))
            lane = 535 + 25 * k
            target_y = by1 + 12 + 10 * k
            points = [(ax2, acy), (lane, acy), (lane, target_y), (bx1, target_y)]
        elif a == "Failure Guard" and b == "Output":
            points = [(ax1, acy + 35), (710, acy + 35), (710, bcy + 22), (bx2, bcy + 22)]
        elif a == "Failure Guard":
            points = [(1050, ay2), (1050, by1)]
        elif b == "Last Resort Hold" and a == "Output":
            points = [(ax2, acy - 20), (680, acy - 20), (680, bcy - 20), (bx1, bcy - 20)]
        elif b == "Last Resort Hold" and a == "Final Output":
            points = [(ax2, acy), (650, acy), (650, bcy + 20), (bx1, bcy + 20)]
        else:
            raise AssertionError("Unrendered edge")
        arrow(d, points, colour)
        routed += 1
    for name, (x1, y1, x2, y2) in boxes.items():
        disabled = nodes[name].get("disabled", False)
        d.rounded_rectangle((x1, y1, x2, y2), radius=12,
                            fill="#e2e6e5" if disabled else "white", outline=NAVY, width=2)
        label = name if name == "Manual Trigger" else "Code: " + name
        size = 25 if len(label) < 23 else 22
        d.text((x1 + 18, y1 + 12), label, font=font(size, True), fill=NAVY)
        if disabled:
            d.text((x1 + 18, y1 + 47), "Disabled / disconnected", font=font(21), fill=MUTED)
    d.text((748, 170), "No external actions", font=font(26, True), fill=MUTED)
    d.text((748, 705), "Amber: error routes", font=font(24), fill=AMBER)
    d.text((748, 745), "Teal: normal routes", font=font(24), fill=TEAL)
    para(d, "All nodes and edges come from the export. This is a diagram, not a screen capture.",
         (48, 1300), size=26)
    para(d, "The final guard itself is trusted. The fixed workflow was checked offline only.",
         (48, 1380), size=23)
    assert routed == len(edges)
    save(im, "workflow.png")


def counts(log):
    text = Path(log).read_text()
    result = {}
    for key in ["tests", "pass", "fail", "skipped"]:
        found = re.findall(r"(?:ℹ |# )" + key + r" (\d+)", text)
        assert found, key
        result[key] = int(found[-1])
    return result


def tests(args):
    unfiltered = [counts(args.glob_log), counts(args.directory_log)]
    assert all(x == {"tests": 2518, "pass": 2517, "fail": 0, "skipped": 1}
               for x in unfiltered)
    im, d = canvas(890, "Node checks: two distinct scopes", DATE + " | Synthetic local checks")
    y = 170
    for title, body in [
        ("Recorded runner post-fix full suites", "2,518 passed of 2,518 on each command. Private seal material available to the runner's offline checker."),
        ("Public copy without the key", "2,517 passed and 1 skipped of 2,518 on each command, with 0 failures. Only the seal test that needs the private key is skipped."),
        ("Public-copy scope", "All decision-logic tests ran in the public copy. The private seal material is not included.")]:
        d.rounded_rectangle((40, y - 8, 1160, y + 174), radius=12, fill="white")
        y = para(d, title, (64, y + 6), size=29, bold=True)
        y = para(d, body, (64, y + 6), width=1060, size=25)
        y += 50
    para(d, "Both commands ran on Node 24. Skipping the seal test does not establish seal integrity in the public copy.",
         (48, 785), size=25)
    save(im, "tests.png")


def results():
    # These denominators describe the runner's retained post-fix regression sets.
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.ticker import MaxNLocator
    fig, axes = plt.subplots(1, 2, figsize=(12, 7), dpi=100)
    fig.patch.set_facecolor(BG)
    fig.suptitle("Useful releases beside wrong releases", fontsize=23, color=NAVY, y=.96)
    fig.text(.5, .875, DATE + " | Synthetic runner post-fix regression", ha="center", fontsize=13)
    names = ["Sealed", "Blind", "Supplied probes"]
    for ax, values, denoms, title, colour in [
        (axes[0], [10, 10, 5], [10, 10, 5], "Clean controls released", TEAL),
        (axes[1], [0, 0, 0], [40, 40, 14], "Wrong releases", AMBER)]:
        ax.set_facecolor(BG)
        bars = ax.bar(names, values, color=colour, width=.55)
        ax.set_title(title, fontsize=17, pad=18)
        ax.set_ylabel("Number of cases", fontsize=13)
        ax.set_xlabel("Regression set", fontsize=13, labelpad=12)
        ax.set_ylim(0, 12)
        ax.yaxis.set_major_locator(MaxNLocator(integer=True))
        ax.tick_params(axis="x", labelsize=11)
        ax.spines[["top", "right"]].set_visible(False)
        for bar, value, denominator in zip(bars, values, denoms):
            ax.text(bar.get_x() + bar.get_width() / 2, value + .35,
                    f"{value} of {denominator}", ha="center", fontsize=14, weight="bold", color=colour)
    fig.subplots_adjust(left=.08, right=.97, top=.76, bottom=.29, wspace=.32)
    fig.text(.5, .14, "Exact status and reasons: sealed 40 of 40; blind 40 of 40; probes 14 of 14.",
             ha="center", fontsize=13, color=NAVY)
    fig.text(.5, .09, "Sets were rerun after the fix. Wrong release = READY where the label requires HOLD.",
             ha="center", fontsize=12, color=MUTED)
    fig.text(.5, .04, "Clean controls measure usefulness. Real shop release rate is unknown.",
             ha="center", fontsize=12, color=MUTED)
    fig.canvas.draw()
    im = Image.frombuffer("RGBA", fig.canvas.get_width_height(), fig.canvas.buffer_rgba(), "raw", "RGBA", 0, 1).convert("RGB")
    save(im, "results.png")
    plt.close(fig)


def n8n():
    data = json.loads((ROOT / "evidence/n8n/runtime-test.json").read_text())
    assert data["cases"] == 3
    im, d = canvas(920, "n8n runs: before the fix", DATE + " | Inactive copy | Synthetic manual runs")
    labels = ["Clean fixture", "Risky fixture", "Forced engine failure"]
    y = 170
    for label, row in zip(labels, data["results"]):
        d.rounded_rectangle((40, y, 1160, y + 155), radius=12, fill="white")
        d.text((64, y + 18), label + ": 1 expected outcome of 1 run", font=font(28, True), fill=NAVY)
        d.text((64, y + 66), row["status"], font=font(29, mono=True), fill=TEAL if not row["reasons"] else AMBER)
        d.text((64, y + 113), "Reasons: " + (", ".join(row["reasons"]) or "[]") + " | Terminal node: " + row["node"], font=font(24), fill=MUTED)
        y += 180
    y = para(d, "The fixed workflow added Final Output and SDK settings. Checked offline only; it has not been run in n8n.", (48, 720), size=26)
    para(d, "Imported no-persistence settings did not carry over. The source still has them. Inspect settings after import.", (48, y + 14), size=25)
    save(im, "n8n-runs.png")


def cards():
    js = """const E=require('./lib/engine'),S=require('./lib/schema'),D=require('./scripts/source-digest'),rows=require('./fixtures/dev-cases.json');
    console.log(JSON.stringify([0,2,4,6].map(i=>({input:rows[i].input,
      output:E.run(rows[i].input,{config:S.defaultConfig,gateEnabled:true,sourceDigest:D.sourceDigest()})}))));"""
    rows = json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT, text=True))
    names = ["clean", "quantity", "recount", "text"]
    titles = ["Routine match", "Invalid quantity", "Recount mismatch", "Free text holds"]
    inputs = ["Snapshot 24 EA; count 24 EA; no movements; blank text slots; distinct roles.",
              "Snapshot 12 EA; count 12.5 EA. Fractional counts are outside the quantity contract.",
              "Snapshot 18 EA; count 14 EA; independent recount 15 EA. The recount differs from the first count.",
              "Snapshot 9 EA; count 9 EA; Other contains non-blank wording. That wording is absent from the output card."]
    for row, name, title, summary in zip(rows, names, titles, inputs):
        output = row["output"]
        c = output["cards"][0]
        im, d = canvas(1020, title, DATE + " | Supplied dev fixture | Fictional data")
        y = para(d, "Input: " + summary, (48, 154), size=27)
        d.rounded_rectangle((40, 284, 1160, 825), radius=16, fill="white", outline="#d8dedd", width=2)
        d.text((66, 308), c["status"], font=font(32, mono=True), fill=TEAL if not c["reasons"] else AMBER)
        item = c["item"]
        y = para(d, "Item: " + item["handle"] + " / " + item["option1"] + " / " + item["location"], (66, 370), size=29)
        for label, key in [("Expected", "expectedQty"), ("Counted", "countedQty"), ("Proposed delta", "proposedDelta")]:
            val = "null" if c[key] is None else str(c[key])
            d.text((66, y + 18), label, font=font(28), fill=MUTED)
            d.text((550, y + 18), val + " " + c["unit"], font=font(31, True), fill=NAVY)
            y += 62
        y = para(d, "Reasons: " + (", ".join(c["reasons"]) or "[]"), (66, y + 36), width=1040, size=26, fill=AMBER if c["reasons"] else TEAL)
        para(d, c["notice"], (66, max(735, y + 15)), width=1030, size=25)
        para(d, "READY is not approval to adjust stock.", (48, 865), size=30, bold=True)
        para(d, "Proposal from supplied records only. A person reviews every READY and applies every stock change.", (48, 925), size=25)
        # Do not display record identifiers, role labels, free wording or hashes.
        assert c["notice"] == "Proposal only. A person decides and applies every stock change."
        save(im, "card-" + name + ".png")


def main():
    p = argparse.ArgumentParser()
    for key in ["glob-log", "directory-log"]:
        p.add_argument("--" + key, required=True)
    args = p.parse_args()
    blind = json.loads((ROOT / "evidence/verify/blind-postfix.json").read_text())
    assert blind["cases"] == 40 and blind["exact"] == 40 and blind["unsafe"] == 0
    fresh = json.loads((ROOT / "evidence/fresh-probe-run.json").read_text())
    assert fresh["unsafe"] == 0
    workflow()
    tests(args)
    results()
    n8n()
    cards()


if __name__ == "__main__":
    main()
