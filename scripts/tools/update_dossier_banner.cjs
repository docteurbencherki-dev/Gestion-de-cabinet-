const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../../src/components/PatientDossier.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Find start marker
const startMarker = '{/* Left Column: Pathologies inside Alerte medicale */}';
const startIdx = content.indexOf(startMarker);

if (startIdx === -1) {
  console.error('Start marker not found');
  process.exit(1);
}

// Find <div className="md:w-1/4 shrink-0 flex flex-col gap-2"> after startIdx
const divStart = content.indexOf('<div className="md:w-1/4 shrink-0 flex flex-col gap-2">', startIdx);

// Find end of Directives & Précautions block
const headerEndMarker = 'Directives & Précautions"}';
const headerEndIdx = content.indexOf(headerEndMarker, startIdx);

if (divStart === -1 || headerEndIdx === -1) {
  console.error('Boundaries not found', { divStart, headerEndIdx });
  process.exit(1);
}

const sliceEnd = headerEndIdx + headerEndMarker.length;
const oldSlice = content.substring(divStart, sliceEnd);

console.log('Found old slice of length:', oldSlice.length);

const replacement = `<div className="w-full bg-rose-50 rounded-[2rem] p-6 border border-rose-200 shadow-sm flex flex-col gap-4">
                                          <div className="text-sm font-black text-rose-700 uppercase tracking-wider flex items-center gap-2 border-b border-rose-200/60 pb-2">
                                            <ClipboardList
                                              size={14}
                                              className="text-rose-600"
                                            />
                                            {lang === "ar"
                                              ? (arTitle || frTitle)
                                              : frTitle}`;

content = content.substring(0, divStart) + replacement + content.substring(sliceEnd);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully updated PatientDossier.tsx!');
