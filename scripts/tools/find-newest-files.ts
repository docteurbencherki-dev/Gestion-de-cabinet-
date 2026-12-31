import * as fs from 'fs';
import * as path from 'path';

function walkDir(dir: string, callback: (filePath: string) => void) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    try {
      let isDirectory = fs.statSync(dirPath).isDirectory();
      if (isDirectory) {
        if (!f.startsWith('.') && f !== 'node_modules' && f !== 'dist') {
          walkDir(dirPath, callback);
        }
      } else {
        callback(dirPath);
      }
    } catch (e) {}
  });
}

console.log("Finding newly modified files...");
walkDir('.', (filePath) => {
  try {
    const stats = fs.statSync(filePath);
    const ageMs = Date.now() - stats.mtimeMs;
    // Show files modified in the last 20 minutes
    if (ageMs < 20 * 60 * 1000) {
      console.log(`${filePath} - Size: ${stats.size} - Changed: ${stats.mtime.toISOString()}`);
    }
  } catch (e) {}
});
