import {startProductionUI} from './business-helpers.mjs';
import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
const key='production-studio:data:v1';
async function createExample(page){
 await page.goto('/');await page.getByRole('button',{name:'录入新需求',exact:true}).first().click();await page.getByRole('button',{name:'填入课堂示例',exact:true}).click();
 await page.getByLabel('项目名称 · 必填').fill('实际保存测试项目');await page.getByRole('button',{name:'填写交付项与待办',exact:true}).click();
 await expect(page.locator('[data-video-row]')).toHaveCount(3);await expect(page.locator('[data-task-row]')).toHaveCount(3);
 await page.locator('[name="task-due-0"]').fill('2026-12-03');await page.getByRole('button',{name:'核对后继续',exact:true}).click();
 await page.getByRole('button',{name:'保存客户需求',exact:true}).click();await expect(page.locator('.detail-header h1')).toHaveText('实际保存测试项目');await startProductionUI(page);
}
test('create, refresh, complete a task, return home, and export/restore',async({page,browser})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await createExample(page);
 await page.getByRole('checkbox').first().check();await page.reload();await page.getByRole('tab',{name:'下一步任务',exact:true}).click();await expect(page.getByRole('checkbox').first()).toBeChecked();
 let data=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);expect(data.projects).toHaveLength(1);expect(data.projects[0].stage).toBe('planning');expect(data.projects[0].deliverables.every(x=>!x.accepted)).toBe(true);
 await page.getByRole('button',{name:'返回工作台',exact:true}).click();await expect(page.locator('.project-row')).toHaveCount(1);await expect(page.locator('.task-card')).toHaveCount(2);
 await page.screenshot({path:'test-results/home-desktop.png',fullPage:true});
 const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:'导出备份',exact:true}).first().click();const file=await downloaded;const body=await readFile(await file.path());expect(JSON.parse(body).projects[0].name).toBe('实际保存测试项目');
 const fresh=await browser.newContext();const other=await fresh.newPage();await other.goto(new URL('/#home/execution',page.url()).href);await other.locator('#backup-file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:body});await expect(other.locator('.project-row')).toHaveCount(1);await other.locator('#backup-file').setInputFiles({name:'backup-again.json',mimeType:'application/json',buffer:body});await expect(other.locator('.project-row')).toHaveCount(1);await fresh.close();expect(errors).toEqual([]);
});
test('edit project, finance, delivery approval and Korean view on mobile',async({page})=>{
 await createExample(page);await page.getByRole('tab',{name:'预算与收款',exact:true}).click();await expect(page.locator('.money-grid')).toContainText('暂不计算');
 await page.getByLabel('已确认合同金额',{exact:true}).fill('30000');await page.getByLabel('预计总制作成本',{exact:true}).fill('18000');await page.getByLabel('累计已收款',{exact:true}).fill('10000');await page.getByLabel('累计已付款',{exact:true}).fill('5000');await page.getByRole('button',{name:'保存修改',exact:true}).click();await expect(page.locator('.money-grid')).toContainText('12,000');await expect(page.locator('.money-grid')).toContainText('20,000');
 await page.getByRole('button',{name:'编辑项目信息',exact:true}).click();await page.getByRole('combobox',{name:'项目阶段',exact:true}).selectOption('preparation');await page.locator('#editor').getByRole('button',{name:'保存修改',exact:true}).click();await expect(page.locator('.project-meta')).toContainText('拍摄准备');
 await page.getByRole('tab',{name:'交付清单',exact:true}).click();await page.locator('.list-row').first().getByRole('button',{name:'编辑',exact:true}).click();await page.getByLabel('客户验收已确认',{exact:true}).check();await page.locator('#editor').getByRole('button',{name:'保存修改',exact:true}).click();await expect(page.locator('.stack').first()).toContainText('已验收 1/3');
 await page.getByRole('button',{name:'한국어',exact:true}).click();await expect(page.getByRole('tab',{name:'납품 목록',exact:true})).toBeVisible();await page.setViewportSize({width:390,height:844});await page.screenshot({path:'test-results/detail-mobile-ko.png',fullPage:true});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
test('draft survives reload and text is rendered without HTML execution',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'录入新需求',exact:true}).first().click();const title='<img src=x onerror="window.hacked=1">';await page.getByLabel('项目名称 · 必填').fill(title);await page.getByLabel('客户原始需求 · 必填').fill('只要一条视频，其他待确认。');await page.reload();await expect(page.getByLabel('项目名称 · 必填')).toHaveValue(title);await page.getByRole('button',{name:'填写交付项与待办',exact:true}).click();await page.getByRole('button',{name:'核对后继续',exact:true}).click();await page.getByRole('button',{name:'保存客户需求',exact:true}).click();await expect(page.locator('.detail-header h1')).toHaveText(title);expect(await page.evaluate(()=>window.hacked)).toBeUndefined();
});
test('unavailable storage reports failure, corrupt saved data is retained',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'录入新需求',exact:true}).first().click();await page.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException('Storage full','QuotaExceededError');};});await page.getByLabel('项目名称 · 必填').fill('无法保存');await page.getByLabel('客户原始需求 · 必填').fill('测试');await page.getByRole('button',{name:'填写交付项与待办',exact:true}).click();await expect(page.locator('#toast')).toContainText('保存失败');expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
 await page.reload();await page.evaluate(k=>localStorage.setItem(k,'BROKEN JSON'),key);await page.reload();await expect(page.getByRole('button',{name:'导出原始数据',exact:true})).toBeVisible();expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('BROKEN JSON');
});

test('video version changes and editing rollback cancel old acceptance, persist and allow reapproval',async({page})=>{
 await createExample(page);await page.getByRole('tab',{name:'交付清单',exact:true}).click();
 const row=()=>page.locator('.list-row').first();
 const edit=()=>row().getByRole('button',{name:'编辑',exact:true}).click();
 const save=()=>page.locator('#editor').getByRole('button',{name:'保存修改',exact:true}).click();
 const approval=()=>page.getByLabel('客户验收已确认',{exact:true});
 await edit();await page.getByLabel('当前版本',{exact:true}).fill('v1');await page.getByRole('combobox',{name:'制作状态',exact:true}).selectOption('delivery');await approval().check();await save();
 await expect(page.locator('.stack').first()).toContainText('已验收 1/3');
 await edit();await page.getByLabel('当前版本',{exact:true}).fill('v2');await expect(approval()).not.toBeChecked();await expect(approval()).toBeDisabled();await expect(page.locator('#acceptance-notice')).toContainText('保存后将取消原验收');
 await page.getByRole('button',{name:'取消',exact:true}).click();await expect(row()).toContainText('v1');await expect(page.locator('.stack').first()).toContainText('已验收 1/3');
 await edit();await page.getByLabel('当前版本',{exact:true}).fill('v2');await page.getByLabel('当前版本',{exact:true}).fill('v1');await expect(approval()).toBeChecked();await expect(approval()).toBeEnabled();
 await page.getByLabel('当前版本',{exact:true}).fill('v2');await save();await expect(page.locator('#toast')).toContainText('原客户验收已取消');await expect(row()).toContainText('需要重新验收');
 await page.reload();await expect(row()).toContainText('需要重新验收');await expect(page.locator('.stack').first()).toContainText('已验收 0/3');
 await page.getByRole('button',{name:'返回工作台',exact:true}).click();await expect(page.locator('.project-row')).toContainText('0/3');
 await page.getByRole('button',{name:'实际保存测试项目',exact:true}).click();await edit();await expect(approval()).not.toBeChecked();await approval().check();await save();await expect(row().locator('.acceptance-notice')).toHaveCount(0);
 await edit();await page.getByRole('combobox',{name:'制作状态',exact:true}).selectOption('editing');await expect(approval()).not.toBeChecked();await save();await page.reload();await expect(row()).toContainText('剪辑中');await expect(row()).toContainText('需要重新验收');await expect(page.locator('.stack').first()).toContainText('已验收 0/3');
 await page.getByRole('button',{name:'한국어',exact:true}).click();await expect(row()).toContainText('재승인 필요');
 const data=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),p=data.projects[0];expect(p.deliverables[0].accepted).toBe(false);expect(p.deliverables[0].version).toBe('v2');expect(p.deliverables.slice(1).every(v=>!v.needsReacceptance)).toBe(true);expect(p.tasks.every(t=>!t.done)).toBe(true);expect(p.stage).toBe('planning');expect(p.finance.contract).toBe(30000);
});

for(const lang of ['zh','ko'])test(`project deletion confirmation, cancellation, isolation and backup restoration (${lang})`,async({page})=>{
 await createExample(page);const deletedUrl=page.url();
 const first=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).projects[0],key);
 const other={...first,id:'keep-project',name:'保留项目',tasks:first.tasks.map(t=>({...t,title:'保留 '+t.title})),finance:{...first.finance,contract:50000,cost:20000,received:10000,paid:5000}};
 await page.locator('#backup-file').setInputFiles({name:'keep.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,projects:[other]}))});
 await expect.poll(()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).projects.length,key)).toBe(2);const before=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 if(lang==='ko'){await page.getByRole('button',{name:'한국어',exact:true}).click();await page.setViewportSize({width:390,height:844});}
 const labels=lang==='ko'?{remove:'프로젝트 삭제',confirm:'삭제 확인',cancel:'취소',backup:'백업 내보내기',missing:'프로젝트가 없거나 아직 가져오지 않았습니다.',back:'작업실로 돌아가기'}:{remove:'删除项目',confirm:'确认删除项目',cancel:'取消',backup:'导出备份',missing:'项目不存在或尚未导入。',back:'返回工作台'};
 const open=()=>page.getByRole('button',{name:labels.remove,exact:true}).click();
 const dialog=page.getByRole('dialog',{name:labels.remove,exact:true});
 await open();await expect(dialog).toContainText(first.name);await expect(dialog).toContainText(lang==='ko'?'납품 목록: 3':'交付清单: 3');await expect(dialog).toContainText(lang==='ko'?'다음 할 일: 3':'下一步任务: 3');await expect(dialog.getByRole('button',{name:labels.cancel,exact:true})).toBeFocused();
 await page.screenshot({path:`test-results/delete-confirm-${lang}.png`,fullPage:true});
 await dialog.getByRole('button',{name:labels.cancel,exact:true}).click();expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)).toEqual(before);
 await open();await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)).toEqual(before);
 await open();const pendingDownload=page.waitForEvent('download');await dialog.getByRole('button',{name:labels.backup,exact:true}).click();const download=await pendingDownload,backup=await readFile(await download.path());expect(JSON.parse(backup).projects).toEqual(before.projects);
 await dialog.getByRole('button',{name:labels.confirm,exact:true}).click();await expect(page).toHaveURL(/#home(?:\/execution)?$/);await page.locator('[data-workspace=execution]').click();await expect(page.locator('.project-row')).toHaveCount(1);await expect(page.locator('.project-row')).toContainText('保留项目');await expect(page.locator('.stat strong').nth(1)).toHaveText('1');await expect(page.locator('.stat strong').nth(2)).toHaveText('3');
 await page.reload();expect((await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)).projects).toEqual([other]);
 await page.goto(deletedUrl);await expect(page.getByRole('heading',{name:labels.missing,exact:true})).toBeVisible();await page.getByRole('button',{name:labels.back,exact:true}).click();
 await page.locator('[data-workspace=execution]').click();await page.locator('#backup-file').setInputFiles({name:'restore.json',mimeType:'application/json',buffer:backup});await expect(page.locator('.project-row')).toHaveCount(2);expect((await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)).projects.find(p=>p.id===first.id)).toEqual(first);
});
test('failed project deletion stays in the confirmation dialog and does not claim success',async({page})=>{
 await createExample(page);const before=await page.evaluate(k=>localStorage.getItem(k),key);
 await page.getByRole('button',{name:'删除项目',exact:true}).click();
 await page.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException('Storage full','QuotaExceededError');};});
 await page.getByRole('button',{name:'确认删除项目',exact:true}).click();await expect(page.locator('#delete-error')).toContainText('未确认删除成功');await expect(page.getByRole('dialog',{name:'删除项目',exact:true})).toBeVisible();expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(before);await expect(page).toHaveURL(/#project\//);
});
