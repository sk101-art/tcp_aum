const fs = require('fs');

let content = fs.readFileSync('ui/server/adapters/laptop1/files.ts', 'utf-8');
content = content.replace(/\\File \\ is not whitelisted for frontend access.\\/, "`File ${filename} is not whitelisted for frontend access.`");
content = content.replace(/\\ui\/dist\\/, "`ui/dist`").replace(/\\ui\\/, "`ui/`").replace(/\\ui\\/, "`ui/`");
fs.writeFileSync('ui/server/adapters/laptop1/files.ts', content);

let mapper = fs.readFileSync('ui/server/adapters/laptop1/mapper.ts', 'utf-8');
mapper = mapper.replace(/\\$\\{liveStatus.cpu_percent\\}%\\/, "`${liveStatus.cpu_percent}%`");
mapper = mapper.replace(/\\$\\{liveStatus.memory_percent\\}%\\/, "`${liveStatus.memory_percent}%`");
fs.writeFileSync('ui/server/adapters/laptop1/mapper.ts', mapper);