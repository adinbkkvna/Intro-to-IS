// Runs all tests and writes docs/TEST_REPORT.md. Usage: npm run test:report
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const AREAS = [
  ['Security and login', /^T0[1-9]|^T1[0-3]/], ['Booking and cancelling', /^T1[4-9]|^T2/],
];
const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap'], { encoding: 'utf8', env: process.env });
const lines = r.stdout.split('\n');
const rows = [];
for (const l of lines) {
  const m = l.match(/^(ok|not ok) \d+ - (.+?)(?: # .*)?$/);
  if (m) rows.push({ pass: m[1] === 'ok', name: m[2] });
}
const tests = rows.filter((x) => /^[TFU]\d{2} /.test(x.name));
const area = (n) => n.startsWith('F') ? 'Frontend' : n.startsWith('U') ? 'Browser' : /^T(5[89]|6)/.test(n) ? 'Week 14 (partial payment, user flow)' : /^T(4[3-9]|5)/.test(n) ? 'Week 13 (rating, subscription)' : /^T(2[8-9]|3|4)/.test(n) ? 'Week 12 (backend)' : 'Backend';
const passed = tests.filter((x) => x.pass).length;
const date = new Date().toISOString().slice(0, 16).replace('T', ' ');
let md = `# Test report\n\nGenerated: ${date} UTC. Command: \`npm run test:report\`\n\n`;
md += `**Result: ${passed} of ${tests.length} tests passed.**\n\n| ID | Area | Test | Result |\n|---|---|---|---|\n`;
for (const t of tests) md += `| ${t.name.slice(0, 3)} | ${area(t.name)} | ${t.name.slice(4)} | ${t.pass ? 'PASS' : '**FAIL**'} |\n`;
// Browser tests (need: npx playwright install chromium). If they cannot run, the report says so.
const ui = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'tests/e2e/ui.e2e.js'], { encoding: 'utf8', env: process.env });
const uiRows = [];
for (const l of ui.stdout.split('\n')) { const m = l.match(/^(ok|not ok) \d+ - (U\d{2} .+?)(?: # .*)?$/); if (m) uiRows.push({ pass: m[1] === 'ok', name: m[2] }); }
if (uiRows.length) {
  md += `\n## Browser tests (Playwright): ${uiRows.filter((x) => x.pass).length} of ${uiRows.length} passed\n\n| ID | Test | Result |\n|---|---|---|\n`;
  for (const t of uiRows) md += `| ${t.name.slice(0, 3)} | ${t.name.slice(4)} | ${t.pass ? 'PASS' : '**FAIL**'} |\n`;
} else md += `\nBrowser tests were not run here. Install once: \`npx playwright install chromium\`, then \`npm run test:report\`.\n`;
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'TEST_REPORT.md'), md);
console.log(`${passed}/${tests.length} passed -> docs/TEST_REPORT.md`);
process.exit(passed === tests.length && r.status === 0 ? 0 : 1);
