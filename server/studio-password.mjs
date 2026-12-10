import {hashStudioPassword} from './studio-auth.mjs';

let password = '';
for await (const chunk of process.stdin) password += chunk;
try {
  process.stdout.write(await hashStudioPassword(password.replace(/\r?\n$/, '')) + '\n');
} catch (error) {
  process.stderr.write(error.message + '\n');
  process.exitCode = 1;
}
