import {test,expect} from '@playwright/test';
import {startProductionUI} from './business-helpers.mjs';
const key='production-studio:data:v1';
async function createInquiry(page){await page.goto('/#new');await page.getByRole('button',{name:'填入课堂示例',exact:true}).click();await page.getByRole('button',{name:'填写交付项与待办',exact:true}).click();await page.getByRole('button',{name:'核对后继续',exact:true}).click();await page.getByRole('button',{name:'保存客户需求',exact:true}).click();await expect(page.locator('#biz-requirements')).toBeVisible();}
const saved=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).projects[0],key);
test('inquiry, quote, human start, and financial handoff are separate pages and states',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await createInquiry(page);let p=await saved(page);const id=p.id;expect(p.phase).toBe('business');expect(p.finance.contract).toBeNull();
 await page.getByRole('button',{name:'返回工作台',exact:true}).click();await expect(page.locator('.stat strong').nth(0)).toHaveText('1');await expect(page.locator('.stat strong').nth(1)).toHaveText('0');await expect(page.locator('.stat strong').nth(2)).toHaveText('0');await page.locator('[data-workspace=execution]').click();await expect(page.getByRole('heading',{name:'还没有启动的制作项目',exact:true})).toBeVisible();await page.locator('[data-workspace=business]').click();await page.getByRole('button',{name:'查看需求',exact:true}).click();
 await page.locator('[data-business-tab=start]').click();await expect(page.locator('main')).toContainText('请先保存当前需求对应的正式报价');await page.locator('[data-business-tab=requirements]').click();await startProductionUI(page);
 p=await saved(page);expect(p.id).toBe(id);expect(p.phase).toBe('execution');expect(p.finance.contract).toBe(30000);expect(p.finance.received).toBeNull();expect(p.finance.paid).toBeNull();expect(p.tasks).toHaveLength(3);
 await page.getByRole('button',{name:'返回工作台',exact:true}).click();await expect(page.locator('.stat strong').nth(0)).toHaveText('0');await expect(page.locator('.stat strong').nth(1)).toHaveText('1');await expect(page.locator('.stat strong').nth(2)).toHaveText('3');await expect(page.locator('.project-row')).toHaveCount(1);expect(errors).toEqual([]);
});
for(const lang of ['zh','ko'])test(`lost/paused leads keep reasons and history, can resume; three localized screens (${lang})`,async({page})=>{
 await createInquiry(page);if(lang==='ko')await page.getByRole('button',{name:'한국어',exact:true}).click();
 const f=page.locator('#biz-followup');await f.locator('[name=status]').selectOption('lost');await f.getByRole('button').click();await expect(f.locator('.error')).not.toBeEmpty();
 await f.locator('[name=reason]').selectOption('price');await f.locator('[name=reasonNote]').fill(lang==='ko'?'테스트 예산 초과':'测试报价超过客户预算');await f.locator('[name=nextAction]').fill(lang==='ko'?'범위 축소 협의':'协商缩小范围');await f.locator('[name=nextDate]').fill('2026-12-15');await f.getByRole('button').click();expect((await saved(page)).business.status).toBe('lost');
 await page.locator('[data-action=home]').first().click();await expect(page.locator('.project-row')).toHaveCount(0);await expect(page.getByRole('heading',{name:lang==='ko'?'현재 필터에 해당하는 기록이 없습니다':'当前筛选下没有记录',exact:true})).toBeVisible();await page.locator('[data-business-filter=lost]').click();await expect(page.locator('.project-row')).toHaveCount(1);await page.locator('.project-row [data-action=open]').last().click();
 await f.locator('[name=status]').selectOption('paused');await f.getByRole('button').click();await page.reload();expect((await saved(page)).business.status).toBe('paused');await f.locator('[name=status]').selectOption('clarifying');await f.getByRole('button').click();expect((await saved(page)).business.history.filter(h=>h.reason==='price')).toHaveLength(2);
 await page.setViewportSize({width:390,height:844});for(const screen of ['requirements','quote','start']){await page.locator(`[data-business-tab=${screen}]`).click();await expect(page.locator('h1')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`test-results/business-${screen}-${lang}-mobile.png`,fullPage:true});}
 expect((await saved(page)).phase).toBe('business');
});
test('a scope edit invalidates quote, keeps its history and blocks acceptance',async({page})=>{
 await createInquiry(page);await startProductionUI(page);const original=await saved(page);
 // Independent browser fixture reuses the confirmed quotation just before startup.
 original.phase='business';original.business.started=null;original.finance.contract=null;original.business.history=original.business.history.filter(h=>h.type!=='started');
 await page.evaluate(({key,p})=>localStorage.setItem(key,JSON.stringify({version:1,projects:[p]})),{key,p:original});await page.goto('/#business/'+original.id+'/requirements');await page.reload();
 await page.locator('#biz-requirements [name=scope]').fill('新增外景拍摄');await page.locator('#biz-requirements button[type=submit]').click();
 await page.locator('[data-business-tab=quote]').click();await expect(page.locator('.quote-record')).toContainText('需求已变化');expect((await saved(page)).business.quotes).toHaveLength(1);
 const accept=page.locator('#biz-accept-quote');await accept.locator('[name=by]').fill('测试客户');await accept.locator('[name=evidence]').fill('旧报价不得沿用');await accept.getByRole('button').click();await expect(accept.locator('.error')).toContainText('需求范围已变');expect((await saved(page)).finance.contract).toBeNull();
});
test('failed commercial save preserves stored facts; leaving unsaved fields asks first',async({page})=>{
 await createInquiry(page);const before=await saved(page);await page.locator('#biz-requirements [name=objective]').fill('还未保存');
 page.once('dialog',d=>d.dismiss());await page.locator('[data-business-tab=quote]').click();await expect(page.locator('#biz-requirements [name=objective]')).toHaveValue('还未保存');
 await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('full');};});await page.locator('#biz-requirements button[type=submit]').click();await expect(page.locator('#biz-requirements .error')).toContainText('保存失败');expect(await saved(page)).toEqual(before);
});
