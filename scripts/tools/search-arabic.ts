import fs from 'fs';

const dbFile = 'alyakeen_clinic_final.db.malformed.1780430045983';
if (!fs.existsSync(dbFile)) {
    console.error("Database file not found!");
    process.exit(1);
}

const buffer = fs.readFileSync(dbFile);
const text = buffer.toString('utf8');

// Regex for Arabic words (chars in \u0600-\u06FF)
const arabicRegex = /[\u0600-\u06FF\s]+/g;
const matches = text.match(arabicRegex) || [];

// Filter out short fragments or pure whitespace
const names = matches
    .map(s => s.trim())
    .filter(s => s.length > 5 && s.includes(' ')); // Patient names usually have first & last name

const uniqueNames = Array.from(new Set(names));
console.log(`Found ${uniqueNames.length} unique potential Arabic names/sequences in raw bytes:`);
uniqueNames.forEach(n => console.log(`- ${n}`));
