import {readFile,writeFile,mkdir,readdir,copyFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {build} from 'esbuild';
import {buildReaders} from './build-readers.mjs';
await buildReaders();
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'},assets={};
for(const name of await readdir('dist')){
 if(name.startsWith('.')||!types[extname(name)])continue;
 assets['/'+name]={type:types[extname(name)],body:await readFile('dist/'+name,'utf8')};
}
if(!assets['/index.html'])throw Error('Missing application HTML');
await writeFile('worker/assets.generated.mjs','export default '+JSON.stringify(assets)+';\n');
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await build({entryPoints:['worker/index.mjs'],outfile:'dist/server/index.js',bundle:true,format:'esm',platform:'browser',target:'es2022'});
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
const worker=(await import('../dist/server/index.js?build='+Date.now())).default;
const page=await worker.fetch(new Request('https://studio.test/'),{});
if(page.status!==200||!(await page.text()).includes('app.mjs'))throw Error('Built page failed validation');
const status=await worker.fetch(new Request('https://studio.test/api/agent/status'),{});
if((await status.json()).configured!==false)throw Error('Unexpected credential');
console.log('Worker verified: static assets and API status');
