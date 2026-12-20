const fs = require('fs');
let content = fs.readFileSync('ui/client/src/pages/Home.tsx', 'utf-8');
content = content.replace("import { Laptop1StatusIndicator } from '../components/Laptop1StatusIndicator';\n", "");
content = content.replace(/<Laptop1StatusIndicator \/>\s*/g, "");
fs.writeFileSync('ui/client/src/pages/Home.tsx', content);