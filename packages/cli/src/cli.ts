#!/usr/bin/env node
import { runCli } from './index.js';

runCli(process.argv.slice(2), {
  stdout: (line) => console.log(line),
  stderr: (line) => console.error(line),
}).then((code) => {
  process.exitCode = code;
});
