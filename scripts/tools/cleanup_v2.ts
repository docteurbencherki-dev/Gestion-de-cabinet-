import * as fs from 'fs';

const filePath = './src/App.tsx';
let content = fs.readFileSync(filePath, 'utf-8');

// Match multi-line ternaries like:
// (lang === 'en' 
//   ? 'A' 
//   : 'B')
content = content.replace(/\(lang === ['"]en['"]\s*[\r\n]?\s*\?\s*['"]?([^'":]*)['"]?\s*[\r\n]?\s*:\s*['"]?([^'"{}]*)['"]?\)/g, "'$2'");

// Match simple if (lang === 'en') { ... }
content = content.replace(/if\s*\(lang\s*===\s*['"]en['"]\)\s*\{[^}]*\}/g, '');

fs.writeFileSync(filePath, content);
console.log('Final Cleanup complete');
