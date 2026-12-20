const fs = require('fs');
const http = require('http');

const ENDPOINTS = [
  '/api/laptop1/health',
  '/api/system/summary',
  '/api/infrastructure',
  '/api/topology',
  '/api/telemetry/timeseries',
  '/api/telemetry/health-history'
];

async function fetchUrl(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:3000${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    }).on('error', reject);
  });
}

async function verify() {
  for (const endpoint of ENDPOINTS) {
    console.log(`\nTesting ${endpoint}...`);
    try {
      const { status, body } = await fetchUrl(endpoint);
      console.log(`Status: ${status}`);
      if (status !== 200) {
        console.error("Failed:", body);
      } else {
        console.log("Success! Sample keys:", Object.keys(body));
        if (Array.isArray(body)) {
          console.log(`Array length: ${body.length}`);
          if (body.length > 0) {
            console.log(`Sample item keys:`, Object.keys(body[0]));
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  }
}

verify();