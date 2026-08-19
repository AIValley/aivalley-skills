import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const envPath = join(dirname(fileURLToPath(import.meta.url)), '..', '.env');
const content = readFileSync(envPath, 'utf8');

function fixUrl(url) {
  const afterScheme = url.substring(url.indexOf('://') + 3);
  const at = afterScheme.indexOf('@');
  const userinfo = afterScheme.substring(0, at);
  const colon = userinfo.indexOf(':');
  const user = userinfo.substring(0, colon);
  const rawPass = userinfo.substring(colon + 1);
  const encoded = encodeURIComponent(rawPass);
  if (encoded === rawPass) return url;
  const rest = afterScheme.substring(at); // @host:port/db...
  return `postgresql://${user}:${encoded}${rest}`;
}

const lines = content.split(/\r?\n/);
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(/^(DATABASE_URL|DIRECT_URL)=(.*)$/);
  if (!m) continue;
  let url = m[2].trim();
  if (url.startsWith('"') && url.endsWith('"')) url = url.slice(1, -1);
  const fixed = fixUrl(url);
  if (fixed !== url) {
    lines[i] = `${m[1]}="${fixed}"`;
    console.log(`fixed ${m[1]}`);
  } else {
    console.log(`${m[1]} unchanged (password already safe)`);
  }
}
writeFileSync(envPath, lines.join('\n'), 'utf8');
