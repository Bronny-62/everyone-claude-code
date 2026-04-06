import { readFile, writeFile } from 'node:fs/promises';

const cliPath = new URL('../dist/entrypoints/cli.js', import.meta.url);
const source = await readFile(cliPath, 'utf8');
const patched = source.replaceAll(
  'MACRO.VERSION',
  "(process.env.CLAUDE_CODE_VERSION ?? '0.0.1-local')",
);

if (patched !== source) {
  await writeFile(cliPath, patched, 'utf8');
}
