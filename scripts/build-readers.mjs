import {copyFile, readFile, writeFile} from 'node:fs/promises';
import {build,transform} from 'esbuild';

// PDF.js prefetches all XObject streams even for getTextContent. For this
// text pass, keep image dictionaries but omit the pixel payload after
// parsing endstream. The named preview worker retains the full image path.
// Fail on upstream parser changes rather than shipping an untested transform.
async function buildTextWorker(){
  const src=await readFile('node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs','utf8');
  const anchor='stream = stream.makeSubStream(startPos, length, dict);';
  if(src.split(anchor).length!==2)throw Error('Review PDF.js text-only worker before upgrading');
  const code=src.replace(anchor,`if (globalThis.name !== "studio-page-render" && isName(dict.getRaw("Subtype"), "Image")) {
    const placeholder=new NullStream();
    placeholder.dict=dict;
    return placeholder;
  }
  ${anchor}`);
  const banner=src.slice(0,src.indexOf('*/')+2)+'\n/* Modified for STUDIO: image streams kept for named page render workers only. */';
  const worker=await transform(code,{format:'esm',minify:true,legalComments:'inline',banner});
  await writeFile('dist/reader-pdf-worker.mjs',worker.code);
}

// Build only our own browser assets. The Site delivers these from its own origin.
export async function buildReaders(){
  await copyFile('node_modules/pdfjs-dist/legacy/build/pdf.min.mjs','dist/reader-pdf.mjs');
  await buildTextWorker();
  await build({entryPoints:['readers/office.mjs'], outfile:'dist/reader-office.mjs',
    bundle:true, minify:true, platform:'browser', format:'esm', target:'es2022', legalComments:'inline'});
  await build({entryPoints:['readers/visual-office.mjs'],outfile:'dist/reader-embedded.mjs',
    bundle:true,minify:true,platform:'browser',format:'esm',target:'es2022',legalComments:'inline'});
  await build({entryPoints:['readers/rate-worker.mjs'],outfile:'dist/reader-rates.mjs',
    bundle:true,minify:true,platform:'browser',format:'esm',target:'es2022',legalComments:'inline'});
  const notices = await Promise.all(['xlsx','pdfjs-dist','@zip.js/zip.js','saxes','xmlchars'].map(async name=>{
    const base='node_modules/'+name+'/';
    const license = name==='saxes'?await readFile('readers/LICENSE-saxes.txt','utf8'):await readFile(base+'LICENSE','utf8').catch(()=>readFile(base+'LICENSE.txt','utf8'));
    return name+'\n'+license;
  }));
  await writeFile('dist/reader-notices.mjs','export default '+JSON.stringify(notices.join('\n\n'))+';\n');
}
