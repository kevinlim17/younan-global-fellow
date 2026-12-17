// Sets the password of the data page. Only a salted hash is written, to src/data/password.json; commit that file.
// Run: npm run set-password
import { writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { hashPassword } from '../src/data/password.ts';

const MIN_LENGTH = 12; // the hash is public, so a short password could be guessed offline

if (!process.stdin.isTTY) {
  console.error('Run this in a terminal.');
  process.exit(1);
}

const silent = new Writable({ write: (_chunk, _encoding, done) => done() }); // typed characters are not echoed
const input = createInterface({ input: process.stdin, output: silent, terminal: true });
input.on('SIGINT', () => process.exit(130));
async function ask(label: string) {
  process.stdout.write(label);
  const answer = await input.question('');
  process.stdout.write('\n');
  return answer;
}

const password = await ask(`New password (at least ${MIN_LENGTH} characters, not used anywhere else): `);
const problem = [...password].length < MIN_LENGTH ? 'Too short.' : (await ask('Again: ')) !== password ? 'The two do not match.' : null;
input.close();
if (problem) {
  console.error(`✗ ${problem} Nothing was changed.`);
  process.exit(1);
}
writeFileSync(new URL('../src/data/password.json', import.meta.url), JSON.stringify(await hashPassword(password), null, 2) + '\n');
console.log('✓ Wrote src/data/password.json. Commit and push it to put the password into use.');
