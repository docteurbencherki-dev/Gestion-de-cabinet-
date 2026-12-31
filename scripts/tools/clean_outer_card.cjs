const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../../src/components/PatientDossier.tsx');
let content = fs.readFileSync(filePath, 'utf8');

const target = `className="bg-rose-100 border-2 border-rose-300 rounded-3xl p-6 flex flex-col md:flex-row gap-6 relative overflow-hidden group shadow-md"`;
const replacement = `className="bg-rose-100 border-2 border-rose-300 rounded-3xl p-2 relative overflow-hidden group shadow-md"`;

if (content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Cleaned outer card container style');
} else {
  console.log('Target outer card style not found or already updated');
}
