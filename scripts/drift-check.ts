import fs from 'node:fs';
import path from 'node:path';

const MAX_LOC = 250;
const ROOT_DIR = process.cwd();

interface DriftError {
  type: string;
  file: string;
  message: string;
}

const errors: DriftError[] = [];

// 1. Check Mandatory Documentation Artifacts
const requiredDocs = [
  'AGENTS.md',
  'docs/SESSION_STATE.md',
  'docs/architecture-system-invariants.md',
  'docs/business-context.md',
  'docs/adr/README.md',
  'docs/superpowers/specs/README.md',
  'docs/superpowers/plans/README.md',
  'src/types/index.ts',
];

for (const doc of requiredDocs) {
  const fullPath = path.join(ROOT_DIR, doc);
  if (!fs.existsSync(fullPath)) {
    errors.push({
      type: 'MISSING_ARTIFACT',
      file: doc,
      message: `Required file ${doc} is missing.`,
    });
  }
}

// 2. Check Line of Code (< 250 LOC) for source files
function checkDirectoryLOC(dirPath: string) {
  if (!fs.existsSync(dirPath)) return;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '.next' && entry.name !== '.git') {
        checkDirectoryLOC(fullPath);
      }
    } else if (entry.isFile() && /\.(tsx|ts|jsx|js)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      const content = fs.readFileSync(fullPath, 'utf-8');
      const lines = content.split('\n').length;
      if (lines > MAX_LOC) {
        errors.push({
          type: 'LOC_EXCEEDED',
          file: path.relative(ROOT_DIR, fullPath),
          message: `File exceeds maximum ${MAX_LOC} lines of code (found ${lines} lines). Use Strangler pattern to decompose.`,
        });
      }

      // Check Zero-Emoji invariant
      const emojiRegex = /[\u{1F300}-\u{1FAD6}\u{1F900}-\u{1F9FF}\u{2600}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F45C}\u{23F3}]/u;
      if (emojiRegex.test(content)) {
        errors.push({
          type: 'EMOJI_DETECTED',
          file: path.relative(ROOT_DIR, fullPath),
          message: `File contains emoji characters. Zero-emoji aesthetic constraint violated. Use SVG icons or typography.`,
        });
      }
    }
  }
}

checkDirectoryLOC(path.join(ROOT_DIR, 'src'));

// Report results
if (errors.length > 0) {
  console.error('\n❌ Architectural Drift Detected:\n');
  for (const err of errors) {
    console.error(`- [${err.type}] in ${err.file}: ${err.message}`);
  }
  process.exit(1);
} else {
  console.log('✅ No drift detected. All architectural invariants satisfied.');
}
