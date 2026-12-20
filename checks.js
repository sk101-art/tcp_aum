const fs = require('fs');
const http = require('http');
const yaml = require('./ui/node_modules/js-yaml');

async function fetchUrl(path) {
  return new Promise((resolve) => {
    http.get(`http://localhost:3000${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
  });
}

async function doChecks() {
  const statusJson = JSON.parse(fs.readFileSync('laptop1/frontend_data/status.json', 'utf-8'));
  const compose = yaml.load(fs.readFileSync('laptop1/docker-compose.yml', 'utf-8'));
  const tsJson = JSON.parse(fs.readFileSync('laptop1/frontend_data/time_series.json', 'utf-8'));
  const analytics = JSON.parse(fs.readFileSync('laptop1/frontend_data/analytics.json', 'utf-8'));

  // Check A
  const summaryApi = await fetchUrl('/api/system/summary');
  console.log("=== CHECK A ===");
  console.log(`Source health score: ${statusJson.system_health_score}`);
  console.log(`API health score: ${summaryApi.healthScore}`);

  // Check B
  const infraApi = await fetchUrl('/api/infrastructure');
  console.log("\n=== CHECK B ===");
  const srcSvc = statusJson.services[0];
  const apiSvc = infraApi.find(s => s.name === srcSvc.name);
  console.log(`Service: ${srcSvc.name}`);
  console.log(`Source CPU: ${srcSvc.cpu_percent}, API CPU: ${apiSvc.cpu}`);
  console.log(`Source Mem: ${srcSvc.memory_percent}, API Mem: ${apiSvc.memory}`);
  console.log(`Source Score: ${srcSvc.health_score}, API Health State: ${apiSvc.healthState}`);

  // Check C
  const topoApi = await fetchUrl('/api/topology');
  console.log("\n=== CHECK C ===");
  console.log("Found API nodes: ", topoApi.nodes.slice(0,3).map(n => n.name).join(", "));
  console.log("Found API edges: ", topoApi.edges.slice(0,2).map(e => `${e.source}->${e.target}`).join(", "));

  // Check D
  const tsApi = await fetchUrl('/api/telemetry/timeseries');
  console.log("\n=== CHECK D ===");
  const srcTs = tsJson[tsJson.length - 1]; // last one since api limits to 100 from the end
  const apiTs = tsApi[tsApi.length - 1];
  console.log(`Source point: [${srcTs.timestamp}] ${srcTs.container} cpu=${srcTs.cpu_percent}`);
  console.log(`API point: [${apiTs.timestamp}] ${apiTs.container} cpu=${apiTs.cpu}`);

  // Check E
  const hhApi = await fetchUrl('/api/telemetry/health-history');
  console.log("\n=== CHECK E ===");
  const srcHh = analytics.health_history[analytics.health_history.length - 1];
  const apiHh = hhApi[hhApi.length - 1];
  console.log(`Source point: [${srcHh.timestamp}] score=${srcHh.score}`);
  console.log(`API point: [${apiHh.timestamp}] score=${apiHh.score}`);
}

doChecks();