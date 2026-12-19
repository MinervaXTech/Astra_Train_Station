"""Stage the M06 and M07 token summaries on the seven-stop timeline."""
import argparse
import csv
from datetime import datetime
from html import escape
import json
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("v2", type=Path, help="V2 repository with both local record tags")
parser.add_argument("previous", type=Path, help="Seven-stop HTML before the usage update")
parser.add_argument("output", type=Path, help="Separate directory for staged pages")
args = parser.parse_args()
if args.previous.resolve() == args.output.resolve():
    parser.error("Select a separate output folder.")

fields = ("cached_input", "new_input", "output", "total")
titles = {6: "Cinematic Coastline", 7: "Astra Bay Station"}
tasks = {
    6: ["Build and test the coastline and cabin lighting", "Fix mouse look and verify input"],
    7: ["Save the prototype for redesign", "Design the Astra Bay concept", "Build and test Astra Bay Station"],
}
checks = {
    6: ["Mouse look", "Tunnel exit", "Parallax", "Ocean reflections", "Cabin lighting", "Three-car walk"],
    7: ["Clarify the in-game preview"],
}


def elapsed(seconds):
    minutes, seconds = divmod(round(seconds), 60)
    hours, minutes = divmod(minutes, 60)
    return (f"{hours}h " if hours else "") + f"{minutes}m {seconds:02d}s"


def validate(rows, labels):
    if len(rows) != len(labels):
        raise ValueError("Expected one label per recorded turn")
    for row in rows:
        if (int(row["cached_input"]) + int(row["new_input"]) != int(row["input"])
                or int(row["input"]) + int(row["output"]) != int(row["total"])):
            raise ValueError("Usage totals do not balance")


def cells(rows):
    return "".join(f'<td>{sum(int(r[key]) for r in rows):,}</td>' for key in fields)


def table(title, rows, labels, development):
    timing = '<th>Start · MYT</th><th>Duration</th>' if development else ''
    lines = []
    for row, label in zip(rows, labels):
        when = datetime.fromisoformat(row["start_myt"])
        duration = elapsed(int(row["duration_ms"]) / 1000)
        times = f"<td>{when:%H:%M:%S}</td><td>{duration}</td>" if development else ""
        lines.append(f'<tr><th scope="row">{escape(label)}</th>{times}{cells([row])}</tr>')
    total = "Included in summary" if development else "Excluded from summary"
    return f'''    <div class="scroll" tabindex="0" role="region" aria-label="{title}">
      <table>
        <thead><tr><th>Work</th>{timing}<th>Cached input</th><th>New input</th><th>Output</th><th>Tokens</th></tr></thead>
        <tbody>{"".join(lines)}</tbody>
        <tfoot><tr><th scope="row" colspan="{3 if development else 1}">{total}</th>{cells(rows)}</tr></tfoot>
      </table>
    </div>'''


def usage(n):
    key = f"m{n:02}"
    tag = "ep01-" + key

    def read(name):
        return subprocess.check_output(
            ["git", "show", f"refs/tags/{tag}-record:{name}"], cwd=args.v2,
        ).decode("utf-8")

    meta = json.loads(read(f"series/{tag}/milestone.json"))
    rows = list(csv.DictReader(read(f"milestones/{tag}/usage.csv").splitlines()))
    follow = list(csv.DictReader(read(f"milestones/{tag}/follow-up.csv").splitlines()))
    validate(rows, tasks[n])
    validate(follow, checks[n])
    tokens = sum(int(row["total"]) for row in rows)
    if tokens != meta["total_tokens"] or rows[-1]["end_myt"] != meta["code_turn_end_myt"]:
        raise ValueError("Token count or final development cutoff differs from the record")
    labels = tasks[n]
    note = ""
    # The tagged export is for completed turns only. Reconcile it before
    # adding the separately measured, earlier prototype exactly once.
    if n == 7:
        with (Path(__file__).resolve().parents[1] / "series/m07-prototype.csv").open() as f:
            prototype, = csv.DictReader(f)
        if (meta.get("usage_complete") is not False or
                datetime.fromisoformat(prototype["end_myt"]) >= datetime.fromisoformat(rows[0]["start_myt"])):
            raise ValueError("Prototype may overlap the recorded development turns")
        rows = [prototype, *rows]
        labels = ["First station prototype (interrupted)", *labels]
        validate(rows, labels)
        recovered = int(prototype["total"])
        note = (f"    <p>The first prototype used {recovered:,} recorded tokens across "
                f'{int(prototype["calls"])} calls before it was interrupted. '
                f"The three completed turns used {tokens:,} tokens.</p>\n")
        tokens += recovered
    start = datetime.fromisoformat(rows[0]["start_myt"])
    end = datetime.fromisoformat(rows[-1]["end_myt"])
    span = elapsed((end - start).total_seconds())
    active = elapsed(sum(int(r["duration_ms"]) for r in rows) / 1000)
    calls = sum(int(row["calls"]) for row in rows)
    title = f"{key.upper()} · {titles[n]}"
    summary = f'''        <tr><th scope="row"><button id="usage-{key}" aria-expanded="false" aria-controls="record-{key}"><span aria-hidden="true"></span>Milestone {n}</button></th><td>{tokens:,}</td><td>{span}</td></tr>'''
    details = f'''  <section class="record" id="record-{key}" aria-labelledby="record-title-{key}" hidden>
    <h3 id="record-title-{key}">{title}</h3>
{note}    <p>Development totals count cached input once. Follow-up checks, automatic reviews, deployment and packaging are excluded.</p>
    <p>Elapsed time {span} · Active time {active} · {calls} model calls</p>
{table(title + " development tokens", rows, labels, True)}
    <h4>Follow-up checks</h4>
{table(title + " follow-up tokens", follow, checks[n], False)}
  </section>'''
    print(title, f"{tokens:,}", span, active, calls)
    return summary, details


summaries, details = zip(usage(6), usage(7))
args.output.mkdir(exist_ok=True, parents=True)
for page in ["m01.html", "m02.html", "m03.html", "m04.html", "index.html"]:
    html = (args.previous / page).read_text()
    if html.count('<button id="usage-m0') != 5 or html.count('class="stop"') != 7:
        raise ValueError(f"Unexpected timeline in {page}")
    pos = html.index('      </tbody>', html.index('<table class="usage-summary">'))
    html = html[:pos] + '\n'.join(summaries) + '\n' + html[pos:]
    pos = html.index('  </section>\n  <noscript>')
    html = html[:pos] + '\n'.join(details) + '\n' + html[pos:]
    html = html.replace('Token usage · Milestones 1–5', 'Token usage · Milestones 1–7')
    (args.output / page).write_text(html)
