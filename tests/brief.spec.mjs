import {test,expect} from '@playwright/test';
import {strToU8,zipSync} from 'fflate';

const upload=(p,name,buffer)=>p.locator('#brief-file').setInputFiles({name,mimeType:'application/octet-stream',buffer:Buffer.from(buffer)});
const zip=parts=>zipSync(Object.fromEntries(Object.entries(parts).map(([key,value])=>[key,strToU8(value)])));
const docx=text=>zip({'word/document.xml':'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>'+text+'</w:t></w:r></w:p><w:del><w:p><w:r><w:t>Deleted</w:t></w:r></w:p></w:del><w:tbl><w:tr><w:tc><w:p><w:r><w:t>KV 2 张</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>','word/comments.xml':'not for the model'});
const slide=(text,show=1)=>'<p:sld xmlns:p="urn:p" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" show="'+show+'"><a:p><a:r><a:t>'+text+'</a:t></a:r></a:p></p:sld>';
const slides=zip({
 'ppt/presentation.xml':'<p:presentation xmlns:p="urn:p" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldIdLst><p:sldId r:id="s2"/><p:sldId r:id="s1"/><p:sldId r:id="s3"/></p:sldIdLst></p:presentation>',
 'ppt/_rels/presentation.xml.rels':'<Relationships><Relationship Id="s1" Target="slides/slide1.xml"/><Relationship Id="s2" Target="/ppt/slides/slide2.xml"/><Relationship Id="s3" Target="slides/slide3.xml"/></Relationships>',
 'ppt/slides/slide1.xml':slide('메인 영상 1편'), 'ppt/slides/slide2.xml':slide('브랜드 론칭'),
 'ppt/slides/slide3.xml':slide('Hidden',0),'ppt/notesSlides/notesSlide2.xml':'Speaker notes'
});
const plan={summary:'测试',deliverables:[{title:'主片',seconds:20,aspect:null,platform:null,evidence:'20秒主片'}],
 otherDeliverables:[{title:'KV 2 张',evidence:'KV 2 张'}],tasks:[{title:'准备拍摄',due:null,priority:2,reason:'需要实拍'}],questions:['场地由谁安排？']};
const run={model:'fixture',generatedAt:'2026-12-12T10:00:00Z',toolChecks:1};
test.beforeEach(async({page})=>{
 await page.route('**/api/agent/status',r=>r.fulfill({json:{configured:true}}));
 await page.route('**/api/agent/plan',r=>r.fulfill({json:{plan,run}}));
 await page.goto('/#new');
});
test('DOCX stays local until opt-in, preview uses edited text, other assets remain separate after reload',async({page})=>{
 const requests=[];
 page.on('request',r=>{if(r.method()==='POST')requests.push(r.postDataJSON())});
 const long='拍摄需求'.repeat(3000)+'20秒主片';
 await upload(page,'鞋履新品.docx',docx('私人备注'+long));
 await expect(page.locator('[name=brief]')).toHaveValue(/KV 2 张/);
 await expect(page.locator('[name=name]')).toHaveValue('鞋履新品');
 expect(await page.locator('[name=brief]').inputValue()).not.toMatch(/Deleted|not for the model/);
 expect(requests).toHaveLength(0);
 const revised=long+'\nKV 2 张';
 await page.locator('[name=brief]').fill(revised);
 await page.locator('[data-action=ai-generate]').click();
 await expect(page.locator('.ai-preview')).toContainText('报价前待确认问题');
 expect(requests).toEqual([{brief:revised,language:'zh',reviewDate:'',deliveryDate:''}]);
 await page.locator('[data-action=ai-apply]').click();
 await expect(page.locator('[data-video-row]')).toHaveCount(1);
 await expect(page.locator('[name=otherDeliverables]')).toHaveValue('KV 2 张');
 await expect(page.locator('[name=unresolved]')).toHaveValue('场地由谁安排？');
 await page.locator('#wizard [type=submit]').click();
 await page.locator('#wizard [type=submit]').click();
 await page.waitForURL(/#project|#business/);await page.reload();
 await expect(page.locator('[name=otherDeliverables]')).toHaveValue('KV 2 张');
 await expect(page.locator('[name=brief]')).toHaveValue(revised);
});
test('Korean PPTX in presentation order, hidden pages, append, undo and mobile width',async({page})=>{
 await page.setViewportSize({width:390,height:850});
 await page.locator('[data-language=ko]').click();
 await page.locator('[name=brief]').fill('첫 문의');
 await upload(page,'브랜드'.repeat(27)+'.PPTX',slides);
 await expect(page.locator('#brief-state')).toContainText('숨겨진 페이지 제외');
 await expect(page.locator('[name=brief]')).toHaveValue('첫 문의');
 await expect(page.locator('[type=submit]')).toBeDisabled();
 await page.getByText('기존 내용에 추가').click();
 await expect(page.locator('[name=brief]')).toHaveValue('첫 문의\n\n[PPT 1]\n브랜드 론칭\n\n[PPT 2]\n메인 영상 1편');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('#brief-upload').screenshot({path:'test-results/brief-mobile-ko.png'});
 await page.getByText('불러오기 취소').click();
 await expect(page.locator('[name=brief]')).toHaveValue('첫 문의');
 await upload(page,'새파일.pptx',slides);
 await page.getByText('원문 교체').click();
 await expect(page.locator('[name=brief]')).not.toHaveValue(/첫 문의/);
});
test('PDF drag and drop, readable pages and scan fallback',async({page,context})=>{
 const pdfPage=await context.newPage();
 await pdfPage.setContent('<h1>Campaign brief</h1><div style="break-before:page;background:black;width:20px;height:30px"></div>');
 const pdf=await pdfPage.pdf({printBackground:true});
 await page.locator('#brief-upload').evaluate((box,bytes)=>{
  const d=new DataTransfer();d.items.add(new File([Uint8Array.from(bytes)],'Campaign.pdf'));
  box.dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}));
 },[...pdf]);
 await expect(page.locator('[name=brief]')).toHaveValue(/Campaign brief/);
 await expect(page.locator('#brief-state')).toContainText('下方识别 · 2');
 await page.locator('#brief-upload').screenshot({path:'test-results/brief-desktop-zh.png'});
 await pdfPage.setContent('<div style="background:black;width:20px;height:30px"></div>');
 await upload(page,'scan.pdf',await pdfPage.pdf({printBackground:true}));
 await expect(page.locator('#brief-state')).toContainText('扫描件');
 await expect(page.locator('.visual-tile img')).toBeVisible();
 await expect(page.locator('[name=brief]')).toHaveValue(/Campaign brief/);
});
test('Failed import leaves existing draft intact and does not send it',async({page})=>{
 const field=page.locator('[name=brief]');
 await field.fill('保留我的内容');
 for(const [name,buffer,error] of [['x.txt','hi','请选择'],['x.pptx','bad','文件读取失败'],['x.docx',docx('字'.repeat(32002)),'32,000'],['x.pdf','broken','文件读取失败'],['locked.docx',[208,207,1],'密码']]){
  await upload(page,name,buffer);
  await expect(page.locator('#brief-error')).toContainText(error);
  await expect(field).toHaveValue('保留我的内容');
  await expect(page.locator('[data-action=ai-generate]')).toBeEnabled();
 }
});

test('500 MB is accepted, image data skipped, one byte over the limit preserves the draft',async({page})=>{
 const {mkdtemp,open,rm,truncate}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const tmp=await mkdtemp(join(tmpdir(),'studio-brief-'));
 const path=join(tmp,'large.pdf'),cap=500*1024*1024;
 // Sparse PDF. Put the page content after the large grayscale image.
 try{
  const file=await open(path,'w');
  try{
   let pos=0;
   const offsets=[];
   async function write(text){pos+=(await file.write(text,pos,'ascii')).bytesWritten}
   async function obj(text){
    offsets.push(pos);
    await write(offsets.length+' 0 obj\n'+text+'\nendobj\n');
   }
   await write('%PDF-1.7\n');
   await obj('<< /Type /Catalog /Pages 2 0 R >>');
   await obj('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
   await obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 500] /Resources << /Font << /F1 4 0 R >> /XObject << /Im 5 0 R >> >> /Contents 6 0 R >>');
   await obj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
   offsets.push(pos);
   await write('5 0 obj\n<< /Type /XObject /Subtype /Image /Width 25600 /Height 20479 /ColorSpace /DeviceGray /BitsPerComponent 8 /Length 524262400 >>\nstream\n');
   pos+=524262400;
   await write('\nendstream\nendobj\n');
   const text='/Im Do BT /F1 16 Tf 20 400 Td (End of brief) Tj ET';
   await obj('<< /Length '+text.length+' >>\nstream\n'+text+'\nendstream');
   pos=cap-320;
   const xref=pos;
   await write('xref\n0 7\n0000000000 65535 f \n'+offsets.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 7 /Root 1 0 R >>\n');
   const tail='\nstartxref\n'+xref+'\n%%EOF\n';
   await write(' '.repeat(cap-pos-tail.length)+tail);
   expect((await file.stat()).size).toBe(cap);
  }finally{await file.close()}
  await page.evaluate(()=>{
   const read=Blob.prototype.arrayBuffer;
   window.bytesRead=0;
   Blob.prototype.arrayBuffer=function(){window.bytesRead+=this.size;return read.call(this)};
  });
  const sends=[];
  page.on('request',r=>{if(r.method()==='POST')sends.push(r.url())});
  await expect(page.locator('#brief-upload')).toContainText('500 MB');
  await page.locator('#brief-file').setInputFiles(path);
  await expect(page.locator('[name=brief]')).toHaveValue(/End of brief/);
  expect(await page.evaluate(()=>window.bytesRead)).toBeLessThan(2*1024*1024);
  await truncate(path,cap+1);
  for(const lang of ['zh','ko']){
   await page.locator('[data-language='+lang+']').click();
   await page.locator('#brief-file').setInputFiles(path);
   await expect(page.locator('#brief-error')).toContainText('500 MB');
   await expect(page.locator('[name=brief]')).toHaveValue(/End of brief/);
   await expect(page.locator('[data-action=ai-generate]')).toBeEnabled();
  }
  expect(sends).toEqual([]);
 }finally{await rm(tmp,{recursive:true,force:true})}
});

test('cancel an in-progress document read without changing the previous text',async({page})=>{
 await page.route('**/reader-office.mjs',r=>r.fulfill({contentType:'text/javascript',body:'self.onmessage=()=>{};'}));
 await page.locator('[name=brief]').fill('尚在核对的需求');
 await upload(page,'more.docx',docx('新文档'));
 await expect(page.locator('[data-action=ai-generate]')).toBeDisabled();
 await page.locator('#brief-options').getByText('取消').click();
 await expect(page.locator('[name=brief]')).toHaveValue('尚在核对的需求');
 await expect(page.locator('#brief-error')).toBeEmpty();
 await expect(page.locator('[data-action=ai-generate]')).toBeEnabled();
});
