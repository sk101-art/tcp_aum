# Historical Reports UI Demo

This branch is an isolated jury-demo variant of the existing localhost:3002 UI.

## Purpose

Populate the existing SRE Copilot UI with deterministic historical evidence captured from repository report/output JSON instead of depending on the live cross-laptop runtime.

## Evidence currently wired

- `sk101-art/debate/output/test_case_1_ebpf_packet_drop.json`
- `sk101-art/debate/output/test_case_2_etcd_raft_flapping.json`
- `sk101-art/debate/output/test_case_3_distributed_deadlock.json`
- `sk101-art/debate/output/test_case_4_tsdb_out_of_order.json`
- `sk101-art/debate/output/test_case_5_istio_ejection_loop.json`
- Captured `order-service_51` Laptop1/Laptop2 lineage, Phase3/Phase4 evidence, RL advisory and projected Business Impact values from the integrated run context.

## Important semantics

- This is static historical evidence, not a claim that the engines are currently live.
- RL remains advisory-only.
- Shadow/Sandbox verification is not production authorization.
- Business Impact values are PROJECTED.
- Missing fields are not fabricated.

## Run in a separate local worktree

```powershell
cd C:\Users\sujay\Downloads\tcp_aum
git fetch origin chatgpt/historical-reports-ui
git worktree add C:\Users\sujay\Downloads\tcp_aum-historical-ui origin/chatgpt/historical-reports-ui
cd C:\Users\sujay\Downloads\tcp_aum-historical-ui\ui
corepack pnpm install --frozen-lockfile
$env:PORT="3002"
corepack pnpm exec tsx server/index.ts
```

Open `http://localhost:3002` and choose **Incident Center**.

The original working tree remains untouched.
