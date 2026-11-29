import { spawn } from 'child_process';

console.log('Capturing fresh screenshots with UPDATE_SCREENSHOTS=true...');
const proc = spawn('npx', ['playwright', 'test', 'e2e/loanline.spec.ts'], {
  stdio: 'inherit',
  shell: true,
  env: {
    ...process.env,
    UPDATE_SCREENSHOTS: 'true',
  },
});

proc.on('exit', (code) => {
  if (code !== 0) {
    console.error(`Screenshot capture exited with code ${code}`);
    process.exit(code || 1);
  }
  console.log('Screenshots captured successfully.');
  process.exit(0);
});
