import * as fs from 'fs';

const filePath = './src/App.tsx';
let content = fs.readFileSync(filePath, 'utf-8');

// Replace lang === 'en' ? 'A' : 'B' with 'B'
content = content.replace(/lang === ['"]en['"] \? ['"]([^'"]*)['"] : ['"]([^'"]*)['"]/g, "'$2'");
// Replace {lang === 'en' ? 'A' : 'B'} with B
content = content.replace(/\{lang === ['"]en['"] \? ['"]([^'"]*)['"] : ['"]([^'"]*)['"]\}/g, "'$2'");
// Replace complex ternaries
content = content.replace(/lang === ['"]en['"] \? ([^:]+) : ([^,;)}\n\r]+)/g, "$2");

fs.writeFileSync(filePath, content);
console.log('Cleanup complete');
