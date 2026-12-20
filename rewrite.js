const fs = require('fs');
let content = fs.readFileSync('ui/client/src/components/TopologyDashboard.tsx', 'utf-8');
content = content.replace("import { containersList, appPerformanceMetrics, initialAlerts } from '../data/mockData';",
`import { containersList, appPerformanceMetrics, initialAlerts } from '../data/mockData';\nimport { useSystemSummary, useInfrastructure, useTopology, useTelemetry, useHealthHistory } from '../hooks/useDataHooks';`);
content = content.replace(/const topologyNodes = \[\s\S]*?\];/, '');
content = content.replace("export function TopologyDashboard() {",
`export function TopologyDashboard() {\n  const { data: systemSummary } = useSystemSummary({\n    healthScore: 99.82,\n    activeWarnings: 2,\n    serviceCount: 24,\n    healthyServiceCount: 22,\n    degradedServiceCount: 1,\n    unhealthyServiceCount: 1,\n  });\n\n  const { data: infraData } = useInfrastructure(containersList);\n  const { data: topologyData } = useTopology({\n    nodes: [\n      { id: 'gateway', name: 'API Gateway', status: 'healthy', cpu: '42%', mem: '68%', latency: '12ms', errors: '0.01%', x: 100, y: 120 },\n      { id: 'catalog', name: 'Catalog Service', status: 'healthy', cpu: '38%', mem: '52%', latency: '18ms', errors: '0.00%', x: 350, y: 60 },\n      { id: 'cart', name: 'Cart Service', status: 'warning', cpu: '78%', mem: '84%', latency: '145ms', errors: '1.2%', x: 350, y: 180 },\n      { id: 'redis', name: 'ara-redis Cache', status: 'critical', cpu: '96%', mem: '98%', latency: '420ms', errors: '4.8%', x: 600, y: 120 },\n    ],\n    edges: []\n  });\n\n  const { data: telemetryData } = useTelemetry([]);\n  const { data: healthHistoryData } = useHealthHistory([]);\n\n  const topologyNodes = topologyData?.nodes || [];\n`);
content = content.replace(/99\.82%/, `{systemSummary?.healthScore ?? '—'}%`);
content = content.replace(/2 Critical/, `{systemSummary?.activeWarnings ?? '—'} Critical`);
content = content.replace(/24 \/ 24/, `{systemSummary?.healthyServiceCount ?? '—'} / {systemSummary?.serviceCount ?? '—'}`);
content = content.replace(/>{appPerformanceMetrics.requestsPerSec}</, `>{'—'}</`);
content = content.replace(/>{appPerformanceMetrics.p99Latency}</, `>{'—'}</`);
content = content.replace(/containersList\.map/g, `(infraData || []).map`);
fs.writeFileSync('ui/client/src/components/TopologyDashboard.tsx', content);