const fs = require('fs');
let content = fs.readFileSync('ui/server/adapters/laptop1/files.ts', 'utf-8');
content = content.replace('import yaml from "js-yaml";', 'import * as yaml from "js-yaml";');
fs.writeFileSync('ui/server/adapters/laptop1/files.ts', content);