import {test,expect} from '@playwright/test';
import {strToU8,zipSync} from 'fflate';

const photo=async page=>page.screenshot({type:'jpeg',clip:{x:0,y:0,width:160,height:90}});
const sample=index=>({index,transcript:'20秒主片',visual:'青色',shots:'近景',questions:'确认？',uncertain:''});
test.beforeEach(async({page})=>{
 await page.route('**/api/agent/status',r=>r.fulfill({json:{configured:true}}));
 await page.route('**/api/agent/vision',r=>r.fulfill({json:{items:r.request().postDataJSON().images.map((_,i)=>sample(i+1))}}));
 await page.route('**/api/agent/reference',r=>r.fulfill({json:{kind:'feishu',reason:'setup'}}));
 await page.goto('/#new');
});
test('multiple images remain local until selection, review and explicit adoption across groups',async({page})=>{
 const requests=[];
 page.on('request',r=>{if(r.method()==='POST')requests.push(r.postDataJSON())});
 const buffer=await photo(page);
 await page.locator('#visual-input').setInputFiles(Array.from({length:8},(_,i)=>({name:'private'+i+'.jpg',mimeType:'image/jpeg',buffer})));
 await expect(page.locator('.visual-tile img')).toHaveCount(6);
 await expect(page.locator('#visual-send')).toBeDisabled();
 await page.locator('.visual-expand').first().click();
 await expect(page.locator('#visual-zoom')).toBeVisible();
 await page.keyboard.press('Escape');
 await page.locator('.visual-tile input').first().check();
 await page.locator('#visual-more').click();
 await expect(page.locator('.visual-tile img')).toHaveCount(2);
 await page.locator('.visual-tile input').last().check();
 await expect(page.locator('#visual-count')).toContainText('2 / 6');
 await page.locator('#visual-group').selectOption('0');
 await expect(page.locator('.visual-tile input').first()).toBeChecked();
 expect(requests).toHaveLength(0);
 await page.locator('#visual-send').click();
 await expect(page.locator('#visual-result')).toHaveValue(/图片 8/);
 expect(requests[0].images).toHaveLength(2);
 expect(requests[0].mode).toBe('reference');
 expect(JSON.stringify(requests)).not.toMatch(/private/);
 await expect(page.locator('[name=brief]')).toHaveValue('');
 await expect(page.locator('[data-action=ai-generate]')).toBeDisabled();
 await page.locator('#visual-adopt').click();
 const adopted=await page.locator('[name=brief]').inputValue();
 expect(adopted.split('\n').filter(Boolean).every(x=>x.startsWith('[REF]'))).toBeTruthy();
 expect(adopted).not.toContain('private');
 await page.reload();
 await expect(page.locator('[name=brief]')).toHaveValue(adopted);
 await expect(page.locator('.visual-tile')).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toMatch(/data:image/);
});
test('Korean clipboard, grouping, scan transcription, editable draft and failed Feishu connection',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.locator('[data-language=ko]').click();
 await page.locator('[name=referenceText]').evaluate(target=>{
  const clipboardData=new DataTransfer();
  clipboardData.setData('text/plain','【공유 브리프】 https://team.feishu.cn/docx/Demo123\n고객 메모');
  target.dispatchEvent(new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true}));
 });
 await expect(page.locator('[name=referenceText]')).toHaveValue('https://team.feishu.cn/docx/Demo123');
 await page.locator('#visual-link').click();
 await expect(page.locator('#visual-link-info')).toContainText('페이슈 앱');
 await page.locator('#visual-link-info textarea').fill('촬영 문의');
 await page.locator('#visual-link-info button').click();
 const paste=async()=>page.locator('[name=brief]').evaluate(async target=>{
  const canvas=document.createElement('canvas');
  const blob=await new Promise(resolve=>canvas.toBlob(resolve));
  const clipboardData=new DataTransfer();
  clipboardData.items.add(new File([blob],'clip.png',{type:'image/png'}));
  target.dispatchEvent(new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true}));
 });
 await paste();
 await expect(page.locator('#visual-send')).toBeEnabled();
 await paste();
 await expect(page.locator('.visual-tile')).toHaveCount(2);
 await page.locator('#visual-mode').selectOption('scan');
 await page.locator('#visual-send').click();
 await expect(page.locator('#visual-result')).toHaveValue(/\[OCR\] 이미지 1/);
 await page.locator('#visual-discard').click();
 await expect(page.locator('[name=brief]')).toHaveValue('촬영 문의');
 await page.locator('#visual-send').click();
 await page.locator('#visual-result').fill('확인한 원문 20초');
 await page.locator('#visual-adopt').click();
 await expect(page.locator('[name=brief]')).toHaveValue('촬영 문의\n\n확인한 원문 20초');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
test('Word previews only visible embedded pictures, storyboard notes stay reference-only',async({page})=>{
 const jpeg=await photo(page);
 const buffer=Buffer.from(zipSync({
  'word/document.xml':strToU8('<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:a="urn:a"><w:body><w:p><w:r><w:t>请求</w:t><a:blip r:embed="visible"/></w:r></w:p><w:del><a:blip r:embed="past"/></w:del><a:blip r:embed="outside"/></w:body></w:document>'),
  'word/_rels/document.xml.rels':strToU8('<Relationships><Relationship Id="visible" Target="media/ok.jpg"/><Relationship Id="past" Target="media/history.jpg"/><Relationship Id="outside" TargetMode="External" Target="https://outside.invalid/private.jpg"/></Relationships>'),
  'word/media/ok.jpg':jpeg,'word/media/history.jpg':jpeg,'word/media/old.jpg':jpeg
 }));
 await page.locator('#brief-file').setInputFiles({name:'a.docx',buffer,mimeType:'application/octet-stream'});
 await page.locator('#brief-options').getByText('查看文档图片').click();
 await expect(page.locator('.visual-tile img')).toHaveCount(1);
 await expect(page.locator('#visual-mode')).toHaveValue('storyboard');
 await page.locator('#visual-send').click();
 await expect(page.locator('#visual-result')).toHaveValue(/\[REF\] 20秒主片/);
 await expect(page.locator('#visual-result')).not.toHaveValue(/\[OCR\]/);
});
test('Bilibili frames are opt-in reference pictures with approximate timestamps',async({page})=>{
 const jpeg=await photo(page);
 await page.route('https://bimp.hdslb.com/**',r=>r.fulfill({body:jpeg,contentType:'image/jpeg',headers:{'Access-Control-Allow-Origin':'*'}}));
 await page.route('**/api/agent/reference',r=>r.fulfill({json:{kind:'bili',id:'BV0000000000',part:1,duration:180,owner:'demo',title:'video',frames:[{src:'https://bimp.hdslb.com/videoshot/1.jpg',x:0,y:0,rows:1,cols:1,time:61}]}}));
 await page.locator('[name=referenceText]').fill('https://www.bilibili.com/video/BV0000000000/');
 await page.locator('#visual-link').click();
 await page.getByText('查看预览帧').click();
 await expect(page.locator('.visual-tile')).toContainText('≈ 1:01');
 await expect(page.locator('#visual-mode')).toBeDisabled();
 await page.locator('#visual-send').click();
 await expect(page.locator('#visual-result')).toHaveValue(/\[REF\] BV0000000000 P1 ≈ 1:01/);
 await expect(page.locator('[name=brief]')).toHaveValue('');
});
test('cancel or failure keeps the previous brief and unlocks the form',async({page})=>{
 await page.locator('[name=brief]').fill('前文');
 await page.locator('#brief-file').setInputFiles({name:'test.jpg',mimeType:'image/jpeg',buffer:await photo(page)});
 await page.route('**/api/agent/vision',r=>r.fulfill({status:503,json:{error:{code:'NOT_CONFIGURED'}}}));
 await page.locator('#visual-send').click();
 await expect(page.locator('#visual-error')).not.toBeEmpty();
 let resume;
 const waiting=new Promise(r=>resume=r);
 await page.route('**/api/agent/vision',async r=>{await waiting;await r.abort()});
 await page.locator('#visual-send').click();
 await page.locator('#visual-stop').click();
 resume();
 await expect(page.locator('#visual-send')).toBeEnabled();
 await expect(page.locator('#visual-review')).toBeHidden();
 await expect(page.locator('[name=brief]')).toHaveValue('前文');
});
