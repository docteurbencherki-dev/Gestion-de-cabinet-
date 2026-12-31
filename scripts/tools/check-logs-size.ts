import fs from 'fs';
const files = ['access.log', 'server_debug.txt', 'BOOT.txt', 'server_error.txt'];
files.forEach(f => {
  if (fs.existsSync(f)) {
    const stats = fs.statSync(f);
    console.log(f, stats.size);
  } else {
    console.log(f, 'not found');
  }
});
