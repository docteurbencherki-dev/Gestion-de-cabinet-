import fs from 'fs';

const dbFile = 'alyakeen_clinic_final.db.malformed.1780430045983';
if (!fs.existsSync(dbFile)) {
    console.error("Database file not found!");
    process.exit(1);
}

const buffer = fs.readFileSync(dbFile);
let currentString: number[] = [];
const strings: string[] = [];

for (let i = 0; i < buffer.length; i++) {
    const b = buffer[i];
    // Printable ASCII or Arabic or French characters
    if ((b >= 32 && b <= 126) || (b >= 160 && b <= 255) || (b >= 0x06 && b <= 0x06)) {
        currentString.push(b);
    } else {
        if (currentString.length >= 4) {
            const s = Buffer.from(currentString).toString('utf8').trim();
            if (s.length >= 4) {
                strings.push(s);
            }
        }
        currentString = [];
    }
}

// Print some sample extracted text chunks of interest
console.log(`Extracted ${strings.length} string segments. First 200 segments:`);
const uniqueStrings = Array.from(new Set(strings));
console.log(uniqueStrings.slice(0, 200).join('\n'));
