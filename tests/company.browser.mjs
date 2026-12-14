import {test,expect} from '@playwright/test';
const fill=async(root,fields)=>{for(const [k,v] of Object.entries(fields))await root.locator('[name="'+k+'"]').fill(v);};
const submit=async form=>form.locator('button[type=submit]').first().click();
const pageFor=async(browser,baseURL,actor)=>{
 const ctx=await browser.newContext({baseURL});
 await ctx.addCookies([{name:'demo',value:actor,url:baseURL}]);
 return ctx.newPage();
};
test('independent employee, daily, owner decision, quote, execution and overtime',async({browser,page,baseURL})=>{
 const errors=[];const employee=await pageFor(browser,baseURL,'crew');
 for(const p of [page,employee]){
  p.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message);});
  p.on('response',async r=>{if(r.status()>=400)console.log('request',r.status(),r.url(),(await r.text()).slice(0,110));});
  p.on('dialog',d=>d.accept());
 }
 await page.goto('/#team');
 const invite=page.locator('[data-form=invite]');
 await fill(invite,{label:'Demo',email:'crew@studio.test'});
 await invite.locator('[name=role]').selectOption('producer');
 for(const k of ['edit','quote'])await invite.locator('[name='+k+']').check();
 await submit(invite);await expect(page.getByText('等待登录',{exact:false})).toBeVisible();
 await employee.goto('/');
 await expect(employee.locator('.co-user')).toContainText('Demo');
 await employee.locator('.co-header [data-action=new]').click();
 await employee.locator('[data-action=sample]').click();
 for(let i=0;i<3;i++)await submit(employee.locator('#wizard'));
 const req=employee.locator('#biz-requirements');
 await fill(req,{objective:'demo',channels:'demo',scope:'demo'});
 await submit(req);
 // The previous create toast may still be visible. Wait for this exact revision.
 await expect(employee.locator('.history-entry').first()).toContainText('需求范围已更新 · R2');
 const evidence={by:'tester',evidence:'demo permission'};
 const confirm=employee.locator('#biz-confirm-requirements');
 await fill(confirm,evidence);await submit(confirm);
 await expect(employee.locator('.history-entry').first()).toContainText('确认');
 await employee.locator('[data-business-tab=quote]').click();
 const q=employee.locator('#biz-quote');await q.locator('[name=kind]').selectOption('formal');
 await expect(q.locator('[name=cost]')).toHaveCount(0);
 await fill(q,{amount:'10000',breakdown:'sample',terms:'demo',tax:'included',scope:'sample'});
 await submit(q);
 await expect(employee.locator('.co-decision')).toContainText('等待负责人审批');
 await expect(employee.locator('[data-action=preview-quote]')).toHaveCount(0);
 await expect(employee.locator('#biz-accept-quote')).toHaveCount(0);
 await page.goto('/#approvals');await page.reload();
 await page.locator('main .co-link').first().click();
 await page.locator('button[value=approved]').click();
 await expect(page.locator('.co-decision')).toContainText('负责人已批准');
 await employee.reload();await expect(employee.locator('[data-action=preview-quote]').first()).toBeVisible();
 await employee.locator('[data-action=preview-quote]').first().click();
 await expect(employee.locator('.print-dialog [data-print]')).toBeEnabled();
 await employee.locator('.print-dialog [data-dismiss]').click();
 const accept=employee.locator('#biz-accept-quote');await fill(accept,evidence);await submit(accept);
 await expect(employee.locator('.quote-record').first()).toContainText('tester');
 await employee.locator('[data-business-tab=start]').click();
 const start=employee.locator('#biz-start');
 for(const k of ['scopeOK','paymentOK','startOK'])await start.locator('[name='+k+']').check();
 await fill(start,{...evidence,paymentNote:'test'});await submit(start);
 await expect(employee.locator('[data-tab=tasks]')).toBeVisible();
 await expect(employee.locator('[data-tab=finance]')).toHaveCount(0);
 await employee.locator('.co-strip a').first().click();
 await employee.locator('[data-language=ko]').click();
 const report=employee.locator('[data-form=daily]');
 await expect(report).toContainText('오늘 완료');await expect(report.locator('[name=money]')).toHaveCount(0);
 await fill(report,{done:'샘플 완료',decision:'검토 필요'});await submit(report);
 await expect(employee.locator('.co-report')).toContainText('샘플 완료');
 await page.reload();await page.locator('a[href="#home"]').first().click();
 await expect(page.locator('.co-home')).toContainText('검토 필요');
 await page.locator('.co-table a').first().click();await page.locator('.co-strip a[href^="#clock"]').click();
 const shift=page.locator('[data-form=shift]');
 const last=new Date(Date.now()-4*3600000-20*60000).toISOString().slice(0,16);
 await fill(shift,{name:'Lights',rate:'500',base:'12',percent:'5',start:last});await submit(shift);
 await expect(page.locator('[data-shift]')).toContainText('2 h');await expect(page.locator('.co-alert')).toContainText('Lights');
 await page.locator('[data-co=finish]').click();await expect(page.locator('[data-shift]')).toContainText('已撤场');
 await page.goto('/#team');
 const f=page.locator('[data-form=permissions]');await page.locator('details').filter({has:f}).locator('summary').click();
 await f.locator('[name=enabled]').uncheck();await submit(f);await expect(page.locator('main')).toContainText('已停用');
 await employee.reload();await expect(employee.locator('main')).toContainText('권한');
 expect(errors).toEqual([]);
 await employee.context().close();
});
test('compact layouts both languages',async({page})=>{
 await page.setViewportSize({width:382,height:850});
 await page.goto('/');
 for(const lang of ['zh','ko']){
  await page.locator('[data-language='+lang+']').click();
  for(const route of ['home','team','reports','mine','home/business','home/quotes']){
   await page.goto('/#'+route);
   await page.waitForTimeout(80);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),route).toBeLessThan(2);
  }
 }
});

test('pre-quote tasks appear in company work and update in Korean without activating execution',async({page})=>{
 await page.goto('/#new');
 await page.locator('[data-action=sample]').click();
 const wizard=page.locator('#wizard');
 await submit(wizard);
 for(const title of ['索取参考视频','核对制作配置']){
  await wizard.locator('[data-action=add-commercial]').click();
  await wizard.locator('[name^=commercial-title-]').last().fill(title);
 }
 await submit(wizard);await submit(wizard);
 await expect(page.locator('.commercial-checklist h2')).toContainText('0/2');
 await page.goto('/#mine');
 await expect(page.locator('.co-home')).toContainText('商务 · 索取参考视频');
 await page.locator('.co-row').filter({hasText:'索取参考视频'}).locator('a').first().click();
 await page.locator('[data-language=ko]').click();
 const box=page.locator('[data-commercial]').first();
 await box.click();
 await expect(page.locator('.commercial-checklist h2')).toHaveText('견적 준비 업무 · 1/2');
 await page.reload();
 await expect(box).toBeChecked();
 await page.goto('/#mine');
 await expect(page.locator('.co-home')).toContainText('견적 · 核对制作配置');
 await expect(page.locator('.co-home')).not.toContainText('索取参考视频');
});

test('offline public quote comparison isolates simulated prices and never calls AI',async({page})=>{
 const requests=[];
 page.on('request',r=>{if(r.method()!=='GET'||r.url().includes('/api/agent/'))requests.push(r.url())});
 await page.goto('/');
 for(const lang of ['zh','ko']){
  await page.locator('[data-language='+lang+']').click();
  const demo=page.locator('s-quote-demo');
  await demo.locator('summary').click();
  await expect(demo.locator('article')).toHaveCount(3);
  await expect(demo.locator('article b').first()).toHaveText('¥600');
  await demo.locator('[data-days]').selectOption('2');
  await expect(demo.locator('article b').first()).toHaveText('¥900');
  await demo.locator('[data-view]').selectOption('internal');
  await expect(demo.locator('article b').first()).toHaveText('¥630');
  await expect(demo).toContainText('¥270');
  await demo.locator('[data-view]').selectOption('client');
  await expect(demo).not.toContainText('¥270');
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(requests).toEqual([]);
});
