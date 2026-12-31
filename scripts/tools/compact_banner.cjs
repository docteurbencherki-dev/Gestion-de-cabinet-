const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../../src/components/PatientDossier.tsx');
let content = fs.readFileSync(filePath, 'utf8');

const t1 = `className="bg-rose-100 border-2 border-rose-300 rounded-3xl p-2 relative overflow-hidden group shadow-md"`;
const r1 = `className="bg-rose-100 border border-rose-300 rounded-2xl p-1.5 relative overflow-hidden group shadow-sm"`;

const t2 = `<div className="w-full bg-rose-50 rounded-[2rem] p-6 border border-rose-200 shadow-sm flex flex-col gap-4">`;
const r2 = `<div className="w-full bg-rose-50 rounded-xl p-4 border border-rose-200 shadow-sm flex flex-col gap-2.5">`;

if (content.includes(t1)) content = content.replace(t1, r1);
if (content.includes(t2)) content = content.replace(t2, r2);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully updated PatientDossier banner padding and radius!');
