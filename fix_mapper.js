const fs = require('fs');
let mapper = fs.readFileSync('ui/server/adapters/laptop1/mapper.ts', 'utf-8');
mapper = mapper.replace(/cpu: liveStatus \? \\\\%\\\\ : '—',/, "cpu: liveStatus ? `${liveStatus.cpu_percent}%` : '—',");
mapper = mapper.replace(/mem: liveStatus \? \\\\%\\\\ : '—',/, "mem: liveStatus ? `${liveStatus.memory_percent}%` : '—',");
fs.writeFileSync('ui/server/adapters/laptop1/mapper.ts', mapper);