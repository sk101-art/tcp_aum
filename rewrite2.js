const fs = require('fs');
let content = fs.readFileSync('ui/client/src/components/TopologyDashboard.tsx', 'utf-8');

// Replace topologyNodes
content = content.replace(/const topologyNodes = \[[^\]]*\];/s, '');

// Replace Active Incidents text
content = content.replace(/<span className="text-2xl font-bold font-mono text-\[#FFFFFF\]">3 Active<\/span>/, 
`<span className="text-2xl font-bold font-mono text-[#FFFFFF]">{systemSummary?.activeWarnings ?? '—'} Active</span>`);
content = content.replace(/<span className="text-xs text-\[#FFFFFF\] font-mono">P1 Critical<\/span>/, 
`<span className="text-xs text-[#FFFFFF] font-mono">Warnings</span>`);
content = content.replace(/<p className="text-\[11px\] text-\[#FFFFFF\] mt-1 font-mono">ara-redis connection pool<\/p>/, 
`<p className="text-[11px] text-[#FFFFFF] mt-1 font-mono">Current active alerts</p>`);

// Replace P99 Latency
content = content.replace(/<span className="text-2xl font-bold font-mono text-\[#FFFFFF\]">42ms<\/span>/, 
`<span className="text-2xl font-bold font-mono text-[#FFFFFF]">—</span>`);

// Replace Request Rate (1,240 req/sec doesn't exist, I'll find 1,240)
content = content.replace(/<span className="text-2xl font-bold font-mono text-\[#FFFFFF\]">1,240<\/span>/, 
`<span className="text-2xl font-bold font-mono text-[#FFFFFF]">—</span>`);

// In the infrastructure table, there's a map over containersList
// We need to replace containersList with infraData
// But my previous replace might have already done it? Let's check.
content = content.replace(/containersList\.map/g, `(infraData || []).map`);

fs.writeFileSync('ui/client/src/components/TopologyDashboard.tsx', content);