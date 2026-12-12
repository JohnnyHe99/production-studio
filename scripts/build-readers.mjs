import {copyFile, readFile, writeFile} from 'node:fs/promises';
import {build} from 'esbuild';

// Build only our own browser assets. The Site delivers these from its own origin.
export async function buildReaders(){
  for (const [file, target] of [['pdf','reader-pdf'],['pdf.worker','reader-pdf-worker']]){
    await copyFile('node_modules/pdfjs-dist/legacy/build/'+file+'.min.mjs','dist/'+target+'.mjs');
  }
  await build({entryPoints:['readers/office.mjs'], outfile:'dist/reader-office.mjs',
    bundle:true, minify:true, platform:'browser', format:'esm', target:'es2022', legalComments:'inline'});
  const notices = await Promise.all(['pdfjs-dist','cfb','fflate','saxes','xmlchars','crc-32','adler-32'].map(async name=>{
    const base='node_modules/'+name+'/';
    const license = name==='saxes'?await readFile('readers/LICENSE-saxes.txt','utf8'):await readFile(base+'LICENSE','utf8').catch(()=>readFile(base+'LICENSE.txt','utf8'));
    return name+'\n'+license;
  }));
  await writeFile('dist/reader-notices.mjs','export default '+JSON.stringify(notices.join('\n\n'))+';\n');
}
