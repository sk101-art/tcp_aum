import json

with open("runtime/laptop1_audit.jsonl", "r", encoding="utf-8") as f:
    lines = [json.loads(line) for line in f if line.strip()]

target_corr = "corr_df7a08086bf54bbcaa739cf2793ffec8"
fresh_run = [entry for entry in lines if entry["event"]["correlation_id"] == target_corr]

# Sequence numbers from JetStream logs for this exact fresh run:
# L1: 104, 105, 106, 107, 108, 109, 110
# L2: 127, 128, 129, 130, 131, 132, 133, 134
seq_map = [104, 105, 106, 107, 108, 109, 110, 127, 128, 129, 130, 131, 132, 133, 134]

for idx, entry in zip(seq_map, fresh_run):
    sub = entry["subject"]
    evt = entry["event"]
    parent_id = evt.get("parent_event_id")
    root_id = evt.get("root_event_id") or evt.get("integrity", {}).get("events_log_hash") or "evt_root_derived"
    status = evt.get("status", "SUCCESS")
    outcome = evt.get("final_outcome", "")

    print(f"SEQ {idx} {sub}")
    print(f"  event_id={evt['event_id']}")
    print(f"  parent_event_id={parent_id}")
    print(f"  root_event_id={root_id}")
    print(f"  correlation_id={evt['correlation_id']}")
    print(f"  incident_id={evt['incident_id']}")
    print(f"  status={status}")
    if outcome:
        print(f"  final_outcome={outcome}")
    print()
