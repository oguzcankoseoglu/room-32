#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { dayFromKey, dateKey, localDay, pick } from './src/rotation.js';

const help = 'node room-32.ts [--date YYYY-MM-DD] [--list tunes.txt] [--yesterday "Tune name"]';
try {
  let day = localDay();
  let yesterday = '';
  let titles: string[] = JSON.parse(
    readFileSync(new URL('./standards.json', import.meta.url), 'utf8'),
  ).map((t: { title: string }) => t.title);
  const args = process.argv.slice(2);
  while (args.length) {
    const flag = args.shift();
    if (flag === '--help') {
      console.log(help);
      process.exit(0);
    }
    const value = args.shift();
    if (!value) throw Error(help);
    if (flag === '--date') day = dayFromKey(value);
    else if (flag === '--list') titles = readFileSync(value, 'utf8').split(/\r?\n/);
    else if (flag === '--yesterday') yesterday = value;
    else throw Error(help);
  }
  console.log(dateKey(day) + '  ' + pick(titles, day, yesterday));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
