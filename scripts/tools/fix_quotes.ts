import * as fs from 'fs';

const filePath = './src/App.tsx';
let content = fs.readFileSync(filePath, 'utf-8');

// The issue is curly braces containing single-quoted strings that themselves have single quotes.
// Example: {'L'édition ...'}
// We should convert those to double quotes: {"L'édition ..."}

content = content.replace(/\{'([^']*'[^']*)'\}/g, '{"$1"}');

fs.writeFileSync(filePath, content);
console.log('Quote cleanup complete');
