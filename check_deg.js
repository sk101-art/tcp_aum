const http = require('http');

async function fetchUrl(path) {
  return new Promise((resolve) => {
    http.get(`http://localhost:3000${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
  });
}

async function verifyDegradation() {
  const infraApi = await fetchUrl('/api/infrastructure');
  const apiSvc = infraApi.find(s => s.name === 'payment-service');
  console.log(`\nInfrastructure API -> payment-service: dockerStatus=${apiSvc.dockerStatus}, healthState=${apiSvc.healthState}`);

  const topoApi = await fetchUrl('/api/topology');
  const topoNode = topoApi.nodes.find(n => n.name === 'payment-service');
  console.log(`Topology API -> payment-service: status=${topoNode.status}`);
}

verifyDegradation();