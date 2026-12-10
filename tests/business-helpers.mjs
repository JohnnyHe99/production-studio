import {expect} from '@playwright/test';
export async function startProductionUI(page){
 const req=page.locator('#biz-requirements');
 await req.locator('[name=objective]').fill('测试新品认知');await req.locator('[name=channels]').fill('小红书自然发布');await req.locator('[name=scope]').fill('拍摄及后期');await req.getByRole('button',{name:'保存需求整理',exact:true}).click();
 const confirm=page.locator('#biz-confirm-requirements');await confirm.locator('[name=by]').fill('测试客户');await confirm.locator('[name=evidence]').fill('仅测试需求确认');await confirm.getByRole('button').click();
 await page.locator('[data-business-tab=quote]').click();const quote=page.locator('#biz-quote');await quote.locator('[name=kind]').selectOption('formal');await quote.locator('[name=amount]').fill('30000');await quote.locator('[name=validUntil]').fill('2099-12-31');await quote.locator('[name=tax]').fill('含税');await quote.locator('[name=breakdown]').fill('主片20000，预热片10000');await quote.locator('[name=terms]').fill('测试约定：无需预付款，验收后付款');await quote.getByRole('button').click();
 const accept=page.locator('#biz-accept-quote');await accept.locator('[name=by]').fill('测试客户');await accept.locator('[name=evidence]').fill('仅测试报价确认');await accept.getByRole('button').click();
 await page.locator('[data-business-tab=start]').click();const start=page.locator('#biz-start');await start.locator('[name=scopeOK]').check();await start.locator('[name=paymentOK]').check();await start.locator('[name=startOK]').check();await start.locator('[name=by]').fill('测试制片');await start.locator('[name=evidence]').fill('仅测试启动依据');await start.locator('[name=paymentNote]').fill('测试无需预付款');await start.getByRole('button').click();await expect(page.getByRole('tab',{name:'下一步任务',exact:true})).toBeVisible();
}
