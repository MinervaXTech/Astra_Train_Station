"""Export only completed turns for this workspace and time range. Times use UTC+8."""
import argparse
import csv
import json
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

MYT = timezone(timedelta(hours=8))
ROOT = Path(__file__).resolve().parents[1]


def local(value):
    dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return dt.astimezone(MYT) if dt.tzinfo else dt.replace(tzinfo=MYT)


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("start", type=local, help="Inclusive start, YYYY-MM-DDTHH:MM:SS")
parser.add_argument("end", type=local, help="Exclusive cutoff for completed turns")
parser.add_argument("--logs", type=Path, default=Path.home() / ".codex/sessions")
args = parser.parse_args()

turns = {}
reviews = defaultdict(Counter)
for path in args.logs.rglob("*.jsonl"):
    with path.open() as file:
        first = file.readline()
        if not first:
            continue
        meta = json.loads(first).get("payload", {})
        if meta.get("cwd") != str(ROOT):
            continue
        starts = {}
        usage = defaultdict(Counter)
        models = defaultdict(set)
        seen = set()
        for line in file:
            if not line.endswith("\n"):
                continue  # A live session can have an unfinished trailing entry.
            event = json.loads(line)
            if event["type"] not in ("event_msg", "token_usage_record"):
                continue
            p = event["payload"]
            key = p.get("turn_id")
            if not key:
                continue
            when = local(event["timestamp"])
            if when < args.start or when >= args.end:
                continue
            if p.get("type") == "task_started":
                starts[key] = when
            elif event["type"] == "token_usage_record" and p["response_id"] not in seen:
                seen.add(p["response_id"])
                usage[key].update(p["usage"])
                usage[key]["calls"] += 1
                models[key].add(p["model"])
                recorded = p.get("turn_token_usage")
                if recorded and usage[key]["total_tokens"] != recorded["total_tokens"]:
                    raise SystemExit("Incomplete turn. Include its start or check the log format.")
            elif p.get("type") == "task_complete" and key in starts:
                if not usage[key]:
                    raise SystemExit("Missing usage for a completed turn. Check the log format.")
                if models[key] == {"codex-auto-review"}:
                    reviews[p["root_turn_id"]].update(usage[key])
                elif not meta.get("parent_thread_id"):
                    turns[key] = (starts[key], when, p["duration_ms"], "+".join(sorted(models[key])), usage[key])

if not turns:
    raise SystemExit("No completed project turns with usage in this interval.")
writer = csv.writer(sys.stdout, lineterminator="\n")
writer.writerow("turn start_myt end_myt duration_ms model calls input cached_input new_input output total review_calls review_tokens".split())
for i, (key, (start, end, ms, model, u)) in enumerate(sorted(turns.items(), key=lambda item: item[1][0]), 1):
    review = reviews[key]
    writer.writerow([i, start.isoformat(), end.isoformat(), ms, model, u["calls"], u["input_tokens"],
                     u["cached_input_tokens"], u["input_tokens"] - u["cached_input_tokens"],
                     u["output_tokens"], u["total_tokens"], review["calls"], review["total_tokens"]])
