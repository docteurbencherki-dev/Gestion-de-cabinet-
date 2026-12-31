import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import os from 'node:os';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/**
 * Script to verify and ensure required Rollup native binaries exist in node_modules,
 * specifically fixing npm issue #4828 on Windows CI runners where optionalDependencies
 * are omitted or not linked into place.
 */
function ensureRollupBinary() {
  const isWindows = process.platform === 'win32' || os.platform() === 'win32';
  const arch = process.arch || os.arch();
  const rootDir = process.cwd();

  console.log(`[fix-rollup-path] Checking Rollup binary for platform=${process.platform}, arch=${arch}...`);

  // We are primarily targeting Windows x64 (CI / desktop build), but safe for all environments
  const targetPkg = isWindows
    ? (arch === 'arm64' ? '@rollup/rollup-win32-arm64-msvc' : '@rollup/rollup-win32-x64-msvc')
    : null;

  if (!targetPkg) {
    console.log('[fix-rollup-path] Non-Windows environment or no specific fallback needed. Verifying Rollup resolution...');
    try {
      require.resolve('rollup');
      console.log('[fix-rollup-path] Rollup is successfully resolvable.');
    } catch (e: any) {
      console.warn(`[fix-rollup-path] Warning: Could not resolve rollup: ${e?.message}`);
    }
    return;
  }

  const pkgDir = path.join(rootDir, 'node_modules', ...targetPkg.split('/'));
  const rollupDir = path.join(rootDir, 'node_modules', 'rollup', 'dist');
  const binaryFileName = `rollup.${isWindows ? (arch === 'arm64' ? 'win32-arm64-msvc' : 'win32-x64-msvc') : ''}.node`;
  const localBinaryInRollupDist = path.join(rollupDir, binaryFileName);

  const isDirectPkgInstalled = fs.existsSync(pkgDir);
  const isLocalBinaryPresent = fs.existsSync(localBinaryInRollupDist);

  if (isDirectPkgInstalled || isLocalBinaryPresent) {
    console.log(`[fix-rollup-path] Found required binary source for ${targetPkg}.`);
    // Ensure that if the .node exists in the package folder, it is also copied to rollup/dist as localName
    if (isDirectPkgInstalled && !isLocalBinaryPresent && fs.existsSync(rollupDir)) {
      try {
        const candidateFiles = fs.readdirSync(pkgDir);
        const nodeFile = candidateFiles.find(f => f.endsWith('.node'));
        if (nodeFile) {
          const srcNodePath = path.join(pkgDir, nodeFile);
          fs.copyFileSync(srcNodePath, localBinaryInRollupDist);
          console.log(`[fix-rollup-path] Copied ${nodeFile} -> ${localBinaryInRollupDist}`);
        }
      } catch (err) {
        console.warn('[fix-rollup-path] Non-fatal error while linking node binary:', err);
      }
    }
    return;
  }

  console.warn(`[fix-rollup-path] Target binary package ${targetPkg} is missing. Installing via npm...`);
  try {
    // Attempt npm install with explicit package
    execSync(`npm install --no-save --legacy-peer-deps ${targetPkg}@4`, {
      stdio: 'inherit',
      cwd: rootDir,
    });
    console.log(`[fix-rollup-path] Successfully installed ${targetPkg}.`);

    // Copy to rollup/dist if needed
    if (fs.existsSync(pkgDir) && fs.existsSync(rollupDir)) {
      const candidateFiles = fs.readdirSync(pkgDir);
      const nodeFile = candidateFiles.find(f => f.endsWith('.node'));
      if (nodeFile) {
        const srcNodePath = path.join(pkgDir, nodeFile);
        fs.copyFileSync(srcNodePath, localBinaryInRollupDist);
        console.log(`[fix-rollup-path] Copied ${nodeFile} -> ${localBinaryInRollupDist}`);
      }
    }
  } catch (err: any) {
    console.error(`[fix-rollup-path] Failed to install ${targetPkg}:`, err?.message);
    // Don't crash immediately, let next step decide or report
  }
}

ensureRollupBinary();

try {
  require('./patch-html2canvas.cjs');
} catch (e: any) {
  console.warn('[fix-rollup-path] Warning running patch-html2canvas:', e?.message);
}
