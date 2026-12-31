const fs = require('fs');
const path = require('path');

/**
 * Patches html2canvas to safely handle modern CSS color functions (like oklch in Tailwind CSS v4)
 * without throwing "Error: Attempting to parse an unsupported color function 'oklch'".
 */
function patchHtml2Canvas() {
  const rootDir = process.cwd();
  const candidates = [
    path.join(rootDir, 'node_modules', 'html2canvas', 'dist', 'html2canvas.js'),
    path.join(rootDir, 'node_modules', 'html2canvas', 'dist', 'html2canvas.esm.js'),
    path.join(rootDir, 'node_modules', '.vite', 'deps', 'html2canvas.js'),
  ];

  const regex = /throw new Error\([\"']Attempting to parse an unsupported color function [^)]+\);/g;

  candidates.forEach((filePath) => {
    if (fs.existsSync(filePath)) {
      try {
        let content = fs.readFileSync(filePath, 'utf8');
        if (regex.test(content)) {
          content = content.replace(regex, 'return 0x000000ff;');
          fs.writeFileSync(filePath, content, 'utf8');
          console.log(`[patch-html2canvas] Successfully patched ${filePath}`);
        }
      } catch (err) {
        console.warn(`[patch-html2canvas] Warning patching ${filePath}:`, err.message);
      }
    }
  });
}

patchHtml2Canvas();
