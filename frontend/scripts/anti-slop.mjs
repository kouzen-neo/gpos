import fs from "fs";
import path from "path";

const SRC_DIR = path.resolve(process.cwd(), "src");

// Patterns to forbid in actual code/styles (excluding comments)
const FORBIDDEN = [
  { pattern: /\b(Inter|Poppins|Geist)\b/i, message: "Forbidden font used (Inter, Poppins, Geist)" },
  { pattern: /\btransition-all\b/, message: "Forbidden transition-all used (use specific properties)" },
  { pattern: /\brounded-2xl\b/, message: "Forbidden rounded-2xl used (use --r-lg 8px / rounded-lg)" },
  { pattern: /#(3B82F6|6366F1)/i, message: "Forbidden default AI blue/indigo hex used (#3B82F6 / #6366F1)" },
  // Pictographs and smileys, e.g. 🚀🔒✨🎉 (DESIGN.md: "NO emoji as icons (🚀🔒✨)")
  { pattern: /[\u{1F300}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}]/u, message: "Emoji used as icon or label" },
];

function getFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getFiles(filePath));
    } else if (/\.(tsx|ts|css|html)$/.test(file)) {
      results.push(filePath);
    }
  }
  return results;
}

let violations = 0;
const files = getFiles(SRC_DIR);

for (const file of files) {
  const content = fs.readFileSync(file, "utf8");
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim();
    // Skip single-line comments
    if (line.startsWith("//") || line.startsWith("/*") || line.startsWith("*")) {
      continue;
    }
    // Remove trailing inline comments
    line = line.replace(/\/\/.*$/, "").replace(/\/\*.*?\*\//, "");

    for (const rule of FORBIDDEN) {
      if (rule.pattern.test(line)) {
        console.error(`[ANTI-SLOP VIOLATION] ${path.relative(process.cwd(), file)}:${i + 1}`);
        console.error(`  Reason: ${rule.message}`);
        console.error(`  Line:   ${lines[i].trim()}`);
        violations++;
      }
    }
  }
}

if (violations > 0) {
  console.error(`\n❌ Found ${violations} anti-slop violation(s). Build rejected.`);
  process.exit(1);
} else {
  console.log(`✓ Anti-slop check passed cleanly (${files.length} files scanned).`);
  process.exit(0);
}
