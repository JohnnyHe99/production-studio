import {test,expect} from '@playwright/test';
const key='production-studio:data:v1';
const draftKey='production-studio:draft:v1';
const fixture={plan:{summary:'浏览器测试示例，非真实 AI 结果',deliverables:[{title:'主片',seconds:30,aspect:'9:16',platform:null,evidence:'30秒主片一条，9:16'},{title:'预热 A',seconds:15,aspect:null,platform:null,evidence:'15秒预热片两条'},{title:'预热 B',seconds:15,aspect:null,platform:null,evidence:'15秒预热片两条'}],tasks:[{title:'确认拍摄地点',due:null,priority:1,reason:'地点未定'},{title:'确认审阅人',due:null,priority:2,reason:'审阅人未定'},{title:'确认修改次数',due:null,priority:2,reason:'修改次数未定'}],questions:['地点？','审阅人？','修改次数？','付款安排？']},run:{model:'browser-test-fixture',generatedAt:'2026-12-10T00:00:00Z',responseId:'fixture-only',toolChecks:1,usage:{inputTokens:0,outputTokens:0},trace:[{step:'validate_production_plan',valid:true,issueCount:0}]}};
async function start(page){await page.route('**/api/agent/status',route=>route.fulfill({json:{configured:true}}));await page.goto('/#new');await page.getByLabel('项目名称 · 必填').fill('AI 接入测试');await page.getByLabel('客户原始需求 · 必填').fill('30秒主片一条，9:16。15秒预热片两条。地点待确认。');}
test('AI preview requires adoption and separate project creation; bilingual mobile layout',async({page})=>{
 await start(page);await page.route('**/api/agent/plan',route=>route.fulfill({json:fixture}));await page.getByRole('button',{name:'用 AI 整理需求',exact:true}).click();
 await expect(page.locator('.ai-preview')).toContainText('原文依据');expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
 const d=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),draftKey);expect(d.deliverables.filter(x=>x.title)).toHaveLength(0);
 await page.screenshot({path:'test-results/ai-preview-zh.png',fullPage:true});
 await page.getByRole('button',{name:'采用建议并核对',exact:true}).click();await expect(page.locator('[data-video-row]')).toHaveCount(3);await expect(page.locator('[data-task-row]')).toHaveCount(3);await expect(page.locator('[name="video-aspect-1"]')).toHaveValue('');expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
 await page.getByRole('button',{name:'核对后继续',exact:true}).click();await page.getByRole('button',{name:'保存客户需求',exact:true}).click();await page.reload();
 const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).projects[0],key);expect(saved.deliverables).toHaveLength(3);expect(saved.tasks).toHaveLength(3);expect(saved.finance.contract).toBeNull();expect(saved.aiRun.model).toBe('browser-test-fixture');expect(saved.deliverables[0].evidence).toBe('30秒主片一条，9:16');
 await page.getByRole('button',{name:'录入新需求',exact:true}).click();await page.getByRole('button',{name:'한국어',exact:true}).click();await page.getByLabel('프로젝트명 · 필수').fill('한글 테스트');await page.getByLabel('고객 원본 요청 · 필수').fill('30초 영상 한 편');
 await page.unroute('**/api/agent/plan');await page.route('**/api/agent/plan',route=>{const ko=structuredClone(fixture);ko.plan.summary='브라우저 테스트 예시 · 실제 AI 결과 아님';ko.plan.deliverables=[{title:'메인 영상',seconds:30,aspect:null,platform:null,evidence:'30초 영상 한 편'}];ko.plan.tasks=[{title:'촬영 장소 확인',due:null,priority:1,reason:'장소 미정'}];ko.plan.questions=['촬영 장소는 어디인가요?'];return route.fulfill({json:ko});});await page.getByRole('button',{name:'AI로 요청 정리',exact:true}).click();await expect(page.locator('.ai-preview')).toBeVisible();await page.setViewportSize({width:390,height:844});await page.screenshot({path:'test-results/ai-preview-ko-mobile.png',fullPage:true});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('quota errors retain draft and manual flow; stale suggestions cannot be adopted',async({page})=>{
 await start(page);let calls=0;await page.route('**/api/agent/plan',route=>{calls++;return route.fulfill({status:429,json:{error:{code:'QUOTA_OR_RATE_LIMIT'}}});});await page.getByRole('button',{name:'用 AI 整理需求',exact:true}).click();await expect(page.locator('.ai-error')).toContainText('没有自动重试');await expect(page.getByLabel('客户原始需求 · 必填')).toContainText('30秒');expect(calls).toBe(1);
 await page.unroute('**/api/agent/plan');await page.route('**/api/agent/plan',route=>route.fulfill({json:fixture}));await page.getByRole('button',{name:'用 AI 整理需求',exact:true}).click();await expect(page.locator('.ai-preview')).toBeVisible();await page.getByLabel('客户原始需求 · 必填').fill('改为一条60秒主片');await page.getByRole('button',{name:'采用建议并核对',exact:true}).click();await expect(page.locator('#toast')).toContainText('需求已发生变化');await expect(page.locator('[data-video-row]')).toHaveCount(0);
 await page.getByRole('button',{name:'填写交付项与待办',exact:true}).click();await expect(page.locator('[data-video-row]')).toHaveCount(1);
});
test('cancelling a pending generation keeps form data and ignores late output',async({page})=>{
 await start(page);let release;const pending=new Promise(resolve=>release=resolve);await page.route('**/api/agent/plan',async route=>{await pending;try{await route.fulfill({json:fixture});}catch{}});
 await page.getByRole('button',{name:'用 AI 整理需求',exact:true}).click();await expect(page.getByLabel('项目名称 · 必填')).toBeDisabled();await page.getByRole('button',{name:'取消等待',exact:true}).click();release();await expect(page.getByLabel('项目名称 · 必填')).toBeEnabled();await expect(page.getByLabel('项目名称 · 必填')).toHaveValue('AI 接入测试');await expect(page.locator('.ai-preview')).toHaveCount(0);
});

test('bilingual quotation report, cost mode, hidden trace, stale input and adoption history',async({page})=>{
 const calls=[];
 await start(page);
 const report={status:'estimate',videos:3,other:0,tasks:3,
  gaps:fixture.plan.questions.map((question,i)=>({effect:i?'review':'cost',gap:['场地安排','审阅人','修改轮次','付款时间'][i],question})),
  risks:[{issue:'场地待定',impact:'可能影响交通支出',action:'询问客户可用场地',effect:'cost',evidence:'地点待确认'}]};
 await page.route('**/api/agent/plan',route=>{
  const body=route.request().postDataJSON();
  calls.push(body);
  return route.fulfill({json:{...fixture,run:{...fixture.run,model:'gpt-6.3-astra',effort:'max',report}}});
 });
 await expect(page.locator('#analysis-mode')).toHaveValue('standard');
 await page.locator('#analysis-mode').selectOption('deep');
 await page.locator('[data-action=ai-generate]').click();
 await expect(page.getByRole('heading',{name:'AI 需求分析报告'})).toBeVisible();
 await expect(page.locator('.report-lead')).toContainText('可先报区间价');
 await expect(page.locator('.report-lead')).toContainText('地点？');
 await expect(page.locator('.report-gaps')).toContainText('场地安排');
 await expect(page.locator('.report-risk')).toContainText('询问客户可用场地');
 expect(await page.locator('.report-stats dd').allTextContents()).toEqual(['3','3','4','1']);
 await expect(page.locator('.report-tech dl')).toBeHidden();
 await page.locator('.report-tech summary').click();
 await expect(page.locator('.report-tech')).toContainText('09:00:00');
 await expect(page.locator('.report-tech')).toContainText('gpt-6.3-astra');
 await page.setViewportSize({width:390,height:844});
 await page.locator('[data-language=ko]').click();
 await expect(page.locator('.report-heading')).toContainText('AI 요청 분석 보고서');
 await expect(page.locator('.report-lead')).toContainText('예상 견적 범위 안내 가능');
 await expect(page.locator('.report-tech dl')).toBeHidden();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(calls.length).toBe(1);
 expect(calls[0].mode).toBe('deep');
 await page.locator('[data-language=zh]').click();
 const field=page.locator('[name=brief]'),before=await field.inputValue();
 await field.fill('已修改');
 await expect(page.locator('#report-stale')).toBeVisible();
 await expect(page.locator('.report-lead')).toBeHidden();
 await field.fill(before);
 await expect(page.locator('.report-lead')).toBeVisible();
 await page.locator('[data-action=ai-apply]').click();
 await page.getByRole('button',{name:'核对后继续',exact:true}).click();
 await page.getByRole('button',{name:'保存客户需求',exact:true}).click();
 await page.reload();
 const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).projects[0],key);
 expect(saved.phase).toBe('business');
 expect(saved.aiRun.report.risks).toHaveLength(1);
 await page.goto('/#business/'+saved.id+'/requirements');
 await page.locator('.report-saved>summary').click();
 await expect(page.locator('.report-risk')).toContainText('场地待定');
 await expect(page.locator('.report-tech dl')).toBeHidden();
});
test('report limits initial items, safely renders client material and provides expanded details',async({page})=>{
 await start(page);
 const gap={effect:'scope',gap:'<img src=x>',question:'外景如何安排？'};
 const risk={effect:'scope',issue:'<img src=x>',impact:'可能增加费用',action:'确认地点',evidence:''};
 const report={status:'hold',videos:3,other:0,tasks:3,gaps:Array(6).fill(gap),risks:Array(3).fill(risk)};
 await page.route('**/api/agent/plan',route=>route.fulfill({json:{...fixture,run:{...fixture.run,report}}}));
 await page.locator('[data-action=ai-generate]').click();
 await expect(page.locator('.report-lead')).toContainText('先补需求');
 await expect(page.locator('.report-gaps li:visible')).toHaveCount(4);
 await expect(page.locator('.report-risk:visible')).toHaveCount(2);
 await expect(page.locator('.report-body img')).toHaveCount(0);
 for(const s of await page.locator('details.report-more summary').all())await s.click();
 await expect(page.locator('.report-gaps li:visible')).toHaveCount(6);
 await expect(page.locator('.report-risk:visible')).toHaveCount(3);
});
