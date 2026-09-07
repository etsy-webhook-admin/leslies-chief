import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
function walk(dir) {
  return readdirSync(dir,{withFileTypes:true}).flatMap(entry => {
    if (['.git','node_modules'].includes(entry.name)) return [];
    const path=join(dir,entry.name);
    return entry.isDirectory() ? walk(path) : /\.(mjs|js)$/.test(path) ? [path] : [];
  });
}
const paths=walk('.');
for(const path of paths) {
  const check=spawnSync(process.execPath,['--check',path],{stdio:'inherit'});
  if(check.status!==0)process.exit(check.status || 1);
}
console.log(`Syntax checked ${paths.length} JavaScript files.`);
