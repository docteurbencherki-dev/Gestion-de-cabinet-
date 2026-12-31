import fs from 'fs';

const candidate_files = [
    'alyakeen_clinic_final.db.malformed.1780430045983',
    'alyakeen_clinic_final.db.malformed.bak',
    'alyakeen_clinic_salvage.db',
    'alyakeen_clinic_salvage_deep.db',
    'alyakeen_clinic_final.db'
];

candidate_files.forEach(filepath => {
    if (!fs.existsSync(filepath)) {
        console.log(`\n${filepath} does not exist.`);
        return;
    }
    const size = fs.statSync(filepath).size;
    console.log(`\nScanning: ${filepath} (${size} bytes)`);
    const buffer = fs.readFileSync(filepath);
    const head = buffer.subarray(0, 100);
    console.log(`  First 100 bytes hex:`);
    console.log(`    ${head.toString('hex')}`);
    
    // Show printable characters
    let printable = "";
    for (let i = 0; i < head.length; i++) {
        const b = head[i];
        printable += (b >= 32 && b < 127) ? String.fromCharCode(b) : '.';
    }
    console.log(`  First 100 bytes representation:`);
    console.log(`    ${printable}`);
});
