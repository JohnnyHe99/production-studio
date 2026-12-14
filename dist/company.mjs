import './public-demo.mjs';
import {nextItem,stateOf} from './followup.mjs';
import {today,readStore,normalizeStore} from './model.mjs';
import {latestQuote,quoteCurrent,activeInquiry,nextFollowup} from './business.mjs';
import {permissions,fields,overtime,isApproved} from './crew.mjs';

export function company(ui){
 const {app,esc,notify,go,render,field,select,money,area}=ui;
 let s=null,busy=false,personal=false,failed='',seen=new Map();
 const t=(zh,ko)=>ui.lang()==='ko'?ko:zh;
 const owner=()=>s?.me.role==='owner';
 const can=k=>personal||owner()||s?.me.rights.includes(k);
 const get=id=>s?.work.find(x=>x.id===id);
 const name=id=>s?.roster.find(m=>m.id===id)?.label||'—';
 const title=()=>t('S 项目管理系统','S 프로젝트 관리 시스템');
 const page=()=>location.hash.slice(1)||'home';
 const link=(hash,text)=>`<a class="co-link" href="#${esc(hash)}">${esc(text)}</a>`;
 const stamp=d=>new Intl.DateTimeFormat(ui.lang()==='ko'?'ko-KR':'zh-CN',{timeZone:'Asia/Seoul',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(d));
 const role=r=>({owner:t('公司负责人','대표'),producer:t('制片','프로듀서'),assistant:t('制片助理','제작 보조')})[r];
 const right=k=>({
  overview:t('查看全公司进度摘要','전사 진행 요약 조회'),edit:t('编辑负责项目','담당 프로젝트 편집'),quote:t('查看及编制报价','견적 조회 및 작성'),profit:t('查看成本与利润','원가 및 이익 조회'),report:t('提交工作日报','업무일지 작성')
 })[k];
 const headings=()=>({done:t('今天完成','오늘 완료'),block:t('待解决与风险','미해결 사항 및 위험'),change:t('新增需求','추가 요청'),money:t('预算变化','예산 변동'),next:t('下一步','다음 할 일'),decision:t('请负责人决定','대표 결정 요청')});
 const err=k=>({conflict:t('记录已更新或邮箱重复，请刷新后核对。','변경된 기록 또는 중복 이메일입니다. 새로 고침 후 확인하세요.'),denied:t('此账号尚未获授权或权限已变更。请联系公司负责人。','접근 권한이 없거나 변경되었습니다. 대표에게 문의하세요.'),signin:t('请检查本地演示服务。','로컬 시연 서버를 확인하세요.'),limit:t('记录超出容量，请精简内容。','저장 용량을 초과했습니다. 내용을 줄여 주세요.'),config:t('公司空间尚未完成配置。','회사 공간 설정을 완료해 주세요.'),ai:t('AI 整理未完成，可以手动填写。','AI 정리에 실패했습니다. 직접 작성할 수 있습니다.'),network:t('未能确认本地服务状态，请刷新核对。','동기화 상태를 확인할 수 없습니다. 새로 고침하세요.'),invalid:t('请检查输入与项目状态。','입력값과 프로젝트 상태를 확인하세요.')})[k];
 async function request(x){
  let r,v;
  try{
   r=await fetch('/api/company',x?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...x,actor:s.me.id})}:{cache:'no-store'});
   v=await r.json();
  }catch{throw Error('network');}
  if(!r.ok){
   if(r.status===401||r.status===403&&!x){failed=v.error;s=null;ui.set([]);render();}
   throw Error(v.error);
  }
  return v;
 }
 async function refresh(force=true){
  const d=await request();
  if(d.personal){personal=true;return;}
  if(s&&s.me.id!==d.me.id){location.reload();throw Error('signin');}
  if(!force&&s&&d.me.rev!==s.me.rev){location.reload();return;}
  if(!force&&s&&!busy){
   const current=s.work.find(x=>x.id===page().split('/')[1]);
   if(current?.assigned&&!d.work.some(x=>x.id===current.id&&x.assigned)){location.reload();return;}
   if(!['home','mine'].includes(page())){
    for(const v of s.work)if(v.shifts){v.shifts=d.work.find(x=>x.id===v.id)?.shifts||[];}
    if(page().startsWith('clock/')&&current&&current.rev!==d.work.find(x=>x.id===current.id)?.rev&&!app.querySelector('form:focus-within')&&!app.querySelector('form [name=name]')?.value){s=d;ui.set(s.work.filter(v=>v.p).map(v=>v.p));render();}
    clockTick();return;
   }
  }
  if(!force&&(busy||JSON.stringify(d)===JSON.stringify(s)))return;
  s=d;failed='';ui.set(s.work.filter(v=>v.p).map(v=>v.p));
  if(!force)render();
 }
 async function start(){
  app.innerHTML='<main aria-busy="true">S　·　'+t('正在连接公司空间…','회사 공간 연결 중…')+'</main>';
  try{await refresh();}catch(e){failed=e.message;}
  if(!personal){
   setInterval(()=>{if(!document.hidden&&!busy&&s)refresh(false).catch(()=>{});},30000);
   setInterval(()=>{if(s)clockTick();},15000);
   window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
   document.addEventListener('visibilitychange',()=>{if(!document.hidden&&s){clockTick();refresh(false).catch(()=>{});}});
  }
 }
 async function save(x){
  if(busy)throw Error('conflict');
  busy=true;app.setAttribute('aria-busy','true');
  try{await request({rev:get(x.id)?.rev,...x});await refresh();}
  finally{busy=false;app.removeAttribute('aria-busy');}
 }
 const send=async x=>{try{await save(x);return true;}catch(e){notify(err(e.message)||err('invalid'));return false;}};
 const langs=()=>`<div class="language"><button data-language="zh" aria-pressed="${ui.lang()==='zh'}">中文</button><button data-language="ko" aria-pressed="${ui.lang()==='ko'}">한국어</button></div>`;
 function header(){
  const nav=[['home',t('公司总览','회사 현황')],['mine',t('我的工作','내 업무')],...(can('quote')?[['home/business',t('需求确认','문의 확인')],['home/quotes',t('报价管理','견적 관리')]]:[]),['home/execution',t('制作执行','제작 실행')],['reports',t('工作日报','업무일지')],['team',t('公司空间','회사 공간')]];
  return `<header class="co-header"><div class="co-top"><a href="#home" class="co-logo"><strong>S</strong>${title().slice(2)}</a><div class="actions">${s?`<a class="co-user" href="#team">${esc(s.me.label)} · ${role(s.me.role)}</a>`:''}${langs()}${s&&can('edit')&&can('quote')?`<button class="btn small" data-action="new">＋ ${ui.c().newProject}</button>`:''}</div></div>
  ${s?`<nav class="co-nav">${nav.map(([h,k])=>`<a href="#${h}" ${page()===h||page().startsWith(h+'/')&&h!=='home'?'aria-current="page"':''}>${k}</a>`).join('')}</nav>`:''}</header>`;
 }
 const footer=()=>`<footer class="co-foot"><span>S V19　/　${t('本地演示 · 只用虚构资料 · 首尔时间','로컬 시연 · 가상 자료만 입력 · 한국 시간')}</span><button type="button" data-co="refresh" class="text-button">${t('刷新数据','새로 고침')}</button></footer>`;
 const projectLink=v=>v.phase==='business'&&!can('quote')?'reports/'+v.id:'project/'+v.id;
 function pending(v){
  const q=v.p&&latestQuote(v.p);
  return q?.kind==='formal'&&v.phase==='business'&&activeInquiry(v.p)&&!v.p.business.draft&&quoteCurrent(v.p,q)&&(!q.validUntil||q.validUntil>=today())&&!v.decisions.some(d=>d.qid===q.id&&d.status!=='pending');
 }
 const stage=v=>v.phase==='business'?ui.bc().states[v.status]:ui.c().stages[v.stage];
 const followup=v=>v.p&&nextFollowup(v.p);
 const issue=v=>pending(v)?t('正式报价待审批','정식 견적 결재 대기'):v.late&&v.phase==='execution'?t('逾期待办 ','기한 초과 ')+v.late:v.phase==='business'&&v.due&&v.due<=today()?t('请跟进客户','고객 확인 필요'):v.phase==='execution'&&v.delivery&&v.delivery<=today()?t('核对交付','납품 확인'):followup(v)?followup(v):v.p?.unresolved?t('有待确认事项','확인 사항 있음'):'';
 function dashboard(mine){
  const all=s.work.filter(v=>!mine||v.team.includes(s.me.id));
  const live=all.filter(v=>v.phase==='business'?!['paused','lost'].includes(v.status):v.stage!=='archived');
  const approval=live.filter(pending),exec=live.filter(v=>v.phase==='execution');
  const urgent=live.filter(issue).sort((a,b)=>Number(pending(b))-Number(pending(a))||b.late-a.late);
  const reports=s.daily.filter(r=>live.some(v=>v.id===r.subject));
  const waiting=live.flatMap(v=>(v.p?.business.tasks||[]).filter(k=>v.phase==='business'&&stateOf(k)==='waiting').map(k=>({v,k})));
  const tasks=live.flatMap(v=>{
   if(!v.p)return [];
   if(v.phase==='execution')return v.p.tasks.filter(k=>!k.done).map(k=>({...k,v}));
   const title=followup(v);
   if(!title)return [];
   const manual=v.p.business.nextAction,first=nextItem(v.p.business.tasks);
   return [{v,title:t('商务 · ','견적 · ')+title,due:v.due||(!manual&&first?.due)||'',priority:manual?1:first?.priority||2}];
  }).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||a.priority-b.priority);
  const stat=(label,num,href)=>`<a href="#${href}"><span>${label}</span><b>${num}</b></a>`;
  const launch=(v,label)=>v.assigned?link(pending(v)?'quote/'+v.id:projectLink(v),label):`<span class="muted">${t('仅摘要','요약 전용')}</span>`;
  const line=(v,note)=>`<div class="co-row"><div><strong>${esc(note)}</strong><p>${esc(v.name)} · ${esc(name(v.team[0]))}</p></div>${launch(v,t('查看','보기'))}</div>`;
  return `<section class="co-home"><div class="co-lead"><div><div class="co-eyebrow">S  /  V19 DEMO</div><h1>${mine?t('我的工作','내 업무'):t('公司总览','회사 현황')}</h1><p class="muted">${ui.c().motto}</p></div><div class="co-sync">${today()}　·　${t('每 30 秒刷新','30초마다 갱신')}</div></div>
   <div class="co-metrics">${stat(t('需求与报价','문의 및 견적'),live.length-exec.length,can('quote')?'home/quotes':'mine')}${stat(t('制作执行','제작 중'),exec.length,'home/execution')}${stat(t('待审批报价','결재 대기'),approval.length,'approvals')}${stat(t('今日日报','오늘의 일지'),reports.filter(r=>r.detail.date===today()).length,'reports')}</div>
   ${owner()&&!mine?`<s-quote-demo lang="${ui.lang()}"></s-quote-demo>`:''}
   ${!live.length?`<section class="co-empty"><h2>${t('还没有进行中的项目','진행 중인 프로젝트가 없습니다')}</h2><p>${owner()?t('先添加同事，或录入第一份客户需求。原有浏览器项目可在公司空间中选择导入。','동료를 추가하거나 첫 고객 문의를 등록하세요. 회사 공간에서 기존 브라우저 프로젝트를 가져올 수 있습니다.'):t('加入项目后，这里将显示你的工作进度。','배정된 프로젝트의 진행 상황이 여기에 표시됩니다.')}</p>${owner()?link('team',t('管理公司空间','회사 공간 관리')):''}${can('quote')&&can('edit')?`<button class="text-button" data-action="new">${ui.c().newProject}</button>`:''}</section>`:
   `<div class="co-cols"><section class="panel"><h2>${mine?t('今天先推进','오늘의 우선 업무'):t('需要关注','확인 필요')}</h2>${mine&&tasks.length?tasks.slice(0,6).map(k=>line(k.v,(k.due||ui.c().dueUnset)+' · '+k.title)).join(''):urgent.slice(0,6).map(v=>line(v,issue(v))).join('')||`<p class="muted">${t('暂无到期提醒。','기한 알림이 없습니다.')}</p>`}</section>
   <section class="panel"><div class="section-head"><h2>${t('最新日报','최근 업무일지')}</h2>${link('reports',t('全部日报','전체 일지'))}</div>${reports.slice(0,3).map(r=>`<div class="co-row"><div><strong>${esc(get(r.subject).name)}</strong><p>${esc(name(r.actor))} · ${esc(r.detail.decision||r.detail.block||r.detail.next||r.detail.done||r.detail.change||r.detail.date)}</p></div>${link('reports/'+r.subject,t('查看','보기'))}</div>`).join('')||`<p class="muted">${t('暂无日报。','등록된 일지가 없습니다.')}</p>`}</section></div>
   ${waiting.length?`<details class="panel waiting-panel" open><summary>${t('等待回复','회신 대기')} · ${waiting.length}</summary>${waiting.map(({v,k})=>line(v,(k.group==='internal'?t('协作方','협력사'):t('客户','고객'))+' · '+k.title)).join('')}</details>`:''}
   <div class="section-head"><h2>${t('进行中的项目','진행 중인 프로젝트')}</h2>${link(mine?'home':'mine',mine?t('查看公司','회사 현황'):t('只看我的','내 업무'))}</div>
   <div class="co-table">${live.map(v=>`<article><b>${esc(v.name)}</b><span>${esc(name(v.team[0]))}</span><span>${stage(v)}</span><span>${esc(issue(v)||v.delivery||v.due||'—')}</span>${launch(v,t('打开','열기'))}</article>`).join('')}</div>`}</section>`;
 }
 const check=(key,label,on)=>`<label class="checkbox"><input type="checkbox" name="${key}" ${on?'checked':''}>${esc(label)}</label>`;
 const submit=text=>`<button class="btn" type="submit">${text}</button>`;
 function memberForm(m){
  const add=!m;
  return `<form class="co-form" data-form="${add?'invite':'permissions'}" data-id="${m?.id||''}"><div class="grid-2">${field(t('姓名','이름'),'label',m?.label||'','text','required maxlength="80"')}${select(t('职位','직무'),'role',['assistant','producer'].map(r=>[r,role(r)]),m?.role||'assistant')}</div>
   ${add?field(t('员工登录邮箱','직원 로그인 이메일'),'email','','email','required maxlength="254" autocomplete="off"'):check('enabled',t('启用账号','계정 활성화'),m.enabled)}
   <div class="co-grid">${permissions.map(k=>check(k,right(k),add?k==='report':m.rights.includes(k))).join('')}</div>
   <p class="muted small">${t('职位只用于标注。编制报价需同时允许编辑，项目详情仅向项目成员开放。正式报价一律由负责人审批。','직무와 권한은 별개입니다. 견적 작성은 편집 권한도 필요합니다. 상세 정보는 프로젝트 참여자에게만 공개되며 정식 견적은 대표가 결재합니다.')}</p>
   <div>${submit(add?t('添加成员','멤버 추가'):t('保存权限','권한 저장'))}</div></form>`;
 }
 const opName=k=>({
  invite:t('添加成员','멤버 추가'),permissions:t('变更权限','권한 변경'),assign:t('分配项目','참여자 지정'),daily:t('提交日报','일지 등록'),decision:t('报价审批','견적 결재'),shift:t('开始计时','근무 시작'),finish:t('结束计时','근무 종료'),delete:t('删除项目','프로젝트 삭제'),create:t('录入需求','문의 등록'),import:t('导入项目','프로젝트 가져오기'),finance:t('更新财务','재무 수정'),'biz-quote':t('保存报价','견적 저장'),'biz-accept-quote':t('记录客户接受','고객 승인 기록'),'biz-start':t('启动制作','제작 착수')
 })[k]||t('更新项目','프로젝트 수정');
 function team(){
  let old=[];
  if(owner())try{old=readStore(localStorage).projects.filter(p=>!get(p.id));}catch{}
  return `<div class="co-eyebrow">S  /  V19 DEMO</div><div class="section-head"><h1>${t('公司空间','회사 공간')}</h1><span class="muted">${t('本机演示账号','로컬 시연 계정')}</span></div>
  <div class="co-cols"><div class="stack"><section class="panel"><h2>${t('成员与权限','멤버 및 권한')}</h2>${s.roster.map(m=>`<div class="co-row"><div><strong>${esc(m.label)}</strong>${owner()?`<p>${esc(m.email)} · ${role(m.role)} · ${!m.enabled?t('已停用','비활성'):m.joined?t('已加入','참여 중'):t('等待登录','로그인 대기')}</p>`:''}</div>${m.id===s.me.id?`<span class="badge">${t('我','나')}</span>`:''}</div>${owner()&&m.role!=='owner'?`<details><summary>${t('调整权限','권한 설정')}</summary>${memberForm(m)}</details>`:''}`).join('')}</section>
  ${owner()?`<section class="panel"><h2>${t('项目数据','프로젝트 데이터')}</h2><p class="muted small">${t('项目导出仅含项目业务资料，不含员工、权限、日报、计时和内部审批。历史单价仍保存在本机。','프로젝트 백업에는 멤버, 권한, 일지, 근무 시간, 내부 결재가 포함되지 않습니다. 단가 이력은 이 브라우저에 보관됩니다.')}</p><div class="actions"><button class="btn secondary" data-action="export">${ui.c().backup}</button><button class="btn secondary" data-action="import">${ui.c().restore}</button>${link('rates',t('历史单价库','단가 이력'))}</div>
  ${old.length?`<h3>${t('本机尚未导入','가져오지 않은 로컬 프로젝트')}</h3>${old.map(p=>`<div class="co-row">${esc(p.name)}<button class="btn small" data-co="migrate" data-id="${esc(p.id)}">${t('导入公司空间','회사 공간에 추가')}</button></div>`).join('')}`:''}</section>`:''}</div>
  ${owner()?`<div class="stack"><section class="panel"><h2>${t('添加员工','직원 추가')}</h2><p class="muted">${t('本地仅模拟成员权限。请使用 example.test 虚构邮箱，不会发送邀请。','로컬에서는 멤버 권한을 모의로 설정합니다. example.test 가상 주소를 사용하세요. 초대 메일은 보내지 않습니다.')}</p>${memberForm()}</section>
  <details class="panel"><summary>${t('最近操作记录','최근 활동 기록')}</summary>${s.log.map(l=>`<div class="co-row"><div>${opName(l.event)} · ${esc(get(l.subject)?.name||name(l.subject))}<p>${esc(name(l.actor))} · ${stamp(l.at)}</p></div></div>`).join('')}</details></div>`:`<div class="panel"><h2>${t('我的权限','내 권한')}</h2>${s.me.rights.map(k=>`<p>${right(k)}</p>`).join('')}</div>`}</div>`;
 }

 function reports(id){
  const list=s.work.filter(v=>v.assigned),head=headings();
  const history=s.daily.filter(r=>!id||r.subject===id);
  const v=get(id);
  return `<div class="section-head"><h1>${t('工作日报','업무일지')}</h1>${id?link('reports',t('所有日报','전체 일지')):''}</div>
  <div class="co-cols"><div class="stack">${can('report')&&list.length?`<form class="panel co-form" data-form="daily">
  <h2>${t('记录今天的进展','오늘의 진행 상황')}</h2>${select(t('项目','프로젝트'),'subject',list.map(x=>[x.id,x.name]),id||list[0].id)}
  ${field(t('日期','날짜'),'date',today(),'date','required max="'+today()+'"')}
  <details open><summary>${t('让 AI 整理工作笔记','AI로 메모 정리')}</summary>
  ${area(t('今日笔记','오늘의 메모'),'notes','',3,t('仅将这段笔记发送至 OpenAI。先移除敏感信息，核对下方草稿再提交。','이 메모만 OpenAI에 전송합니다. 민감한 내용을 지우고 초안을 검토한 뒤 제출하세요.'))}
  <button type="button" class="btn secondary" data-co="summarize">${t('AI 整理日报','AI 일지 정리')}</button></details>
  ${fields.filter(k=>k!=='money'||can('profit')).map(k=>area(head[k],k,'',2)).join('')}
  <p class="muted small">${t('日报对项目成员可见。财务数字仅填入预算变化栏。提交不会直接变更费用或任务。','일지는 프로젝트 참여자에게 공개됩니다. 금액은 예산 변동에만 기재하세요. 비용과 업무 상태는 자동으로 바뀌지 않습니다.')}</p>
  ${submit(t('确认提交日报','일지 확인 및 등록'))}</form>`:`<section class="panel">${t('加入项目并获得日报权限后即可填写。','프로젝트 배정 및 작성 권한이 필요합니다.')}</section>`}</div>
  <div class="stack"><h2>${esc(v?.name||t('最近提交','최근 등록'))}</h2>${history.map(r=>`<article class="panel co-report"><p class="muted small">${esc(name(r.actor))} · ${esc(r.detail.date)} · ${stamp(r.at)}</p>${link('reports/'+r.subject,get(r.subject).name)}
  ${fields.filter(k=>r.detail[k]).map(k=>`<h3>${head[k]}</h3><p class="source-text">${esc(r.detail[k])}</p>`).join('')}</article>`).join('')||`<p class="muted">${t('暂无已提交的日报。','등록된 일지가 없습니다.')}</p>`}</div></div>`;
 }
 function assignment(v){
  const members=s.roster.filter(m=>m.enabled);
  return `<div class="co-strip"><div>${t('项目制片','담당 프로듀서')}　<b>${esc(name(v.team[0]))}</b></div>${link('reports/'+v.id,t('工作日报','업무일지'))}
   ${v.phase==='execution'&&can('profit')?link('clock/'+v.id,t('现场计时','현장 근무 시간')):''}
   ${owner()?`<details><summary>${t('分配项目','참여자 지정')}</summary><form class="co-form" data-form="assign" data-id="${esc(v.id)}">
    ${select(t('项目制片','담당 프로듀서'),'lead',members.map(m=>[m.id,m.label]),v.team[0])}<div>${t('其他参与成员','추가 참여자')}</div>
    ${members.map(m=>check('staff-'+m.id,m.label,v.team.slice(1).includes(m.id))).join('')}${submit(t('保存分配','배정 저장'))}</form></details>`:''}</div>`;
 }
 function decision(v){
  const q=latestQuote(v.p);
  if(!q||q.kind!=='formal')return '';
  const d=v.decisions.find(k=>k.qid===q.id),ok=d?.status==='approved',returned=d?.status==='returned';
  const status=ok?t('负责人已批准','대표 결재 완료'):returned?t('已退回，请修改并保存新版本','반려됨 · 수정 후 새 버전을 저장하세요'):pending(v)?t('等待负责人审批','대표 결재 대기'):t('请先核对需求与报价状态','요구사항 및 견적 상태 확인 필요');
  return `<section class="panel co-decision"><h3>V${q.number} · ${status}</h3>
  <p class="muted small">${t('负责人批准后才可导出正式客户版，另需记录客户接受并确认启动。','대표 결재 후 고객용 정식 견적서를 출력할 수 있습니다. 고객 승인과 제작 착수는 별도입니다.')}</p>
  ${d?.note?`<p>${esc(d.note)}</p>`:''}
  ${owner()&&pending(v)?`<form data-form="decision" data-id="${esc(v.id)}" data-qid="${esc(q.id)}">${field(t('审批备注','결재 메모'),'note','','text','maxlength="500"')}<div class="actions"><button type="submit" class="btn" value="approved">${t('批准正式报价','정식 견적 승인')}</button><button class="btn secondary" type="submit" value="returned">${t('退回修改','수정 요청')}</button></div></form>`:''}</section>`;
 }
 const activeShifts=()=>s.work.flatMap(v=>(v.shifts||[]).filter(k=>!k.end).map(k=>({v,k,...overtime(k)})));
 function breakdown(k){
  const {minutes,hours,fee}=overtime(k);
  return `<strong>${esc(k.name)} · ${k.end?t('已撤场','철수 완료'):t('计时中','진행 중')}</strong>
   <p>${stamp(k.start)} – ${k.end?stamp(k.end):t('现在','현재')} + ${k.extra} min</p>
   <p>${t('计费工时','산정 시간')} ${Math.floor(minutes/60)} h ${minutes%60} min · ${t('标准','기본')} ${k.base} h</p>
   <p>${t('超时费','초과 요금')}　${money(k.rate,k.currency)} × ${k.qty} × ${k.percent}% × ${hours} h = <b>${money(fee,k.currency)}</b></p>
   ${Array.from({length:Math.min(hours,48)},(_,i)=>{const n=hours-Math.min(hours,48)+i+1;
    const from=new Date(Date.parse(k.start)+((k.base+n-1)*60-k.extra)*60000);
    return `<p class="muted small">${stamp(from)} · ${t('加班第 ','초과 ')}${n} h　+ ${money(k.rate*k.qty*k.percent/100,k.currency)}　${t('累计','누적')} ${money(k.rate*k.qty*k.percent*n/100,k.currency)}</p>`;
   }).join('')}`;
 }
 function totals(v){
  const sums={};
  for(const k of v.shifts){
   const code=k.currency;
   sums[code]=(sums[code]||0)+overtime(k).fee;
  }
  return Object.keys(sums).map(k=>money(sums[k],k)).join(' / ')||'—';
 }
 function clockTick(){
  const root=document.querySelector('#co-clock');if(!root)return;
  const live=activeShifts(),show=live.filter(x=>x.remaining<=60);
  const sum=app.querySelector('[data-shift-total]');
  if(sum)sum.textContent=totals(get(sum.dataset.shiftTotal));
  const alerts=show.map(({v,k,hours,fee,remaining})=>`<div class="co-alert">${link('clock/'+v.id,v.name)}　${esc(k.name)} · ${hours?t('已计加班 ','초과 ')+hours+' h · '+money(fee,k.currency):t('距加班 ','초과까지 ')+remaining+' min'}</div>`).join('');
  if(root.innerHTML!==alerts){root.setAttribute('aria-live','polite');root.innerHTML=alerts;}
  for(const {k,hours} of show){
   if(hours!==seen.get(k.id)){seen.set(k.id,hours);root.setAttribute('role','alert');}
  }
  app.querySelectorAll('[data-shift]').forEach(el=>{const k=live.find(x=>x.k.id===el.dataset.shift)?.k;if(k)el.innerHTML=breakdown(k);});
 }
 function clock(v){
  const num=(text,k,n,min,max)=>field(text,k,n,'number','required min="'+min+'" max="'+max+'"');
  const local=new Date(Date.now()+9*3600000).toISOString().slice(0,16);
  return `<div class="section-head"><h1>${t('现场计时','현장 근무 시간')}</h1>${link(projectLink(v),v.name)}</div>
   <div class="co-cols"><div class="stack">${can('edit')?`<form class="panel co-form" data-form="shift" data-id="${esc(v.id)}">
    <h2>${t('新增计时组','근무 그룹 추가')}</h2>${field(t('工种或团队','직무 또는 팀'),'name','','text','required maxlength="120"')}
    ${field(t('计时起点 · 首尔时间','시작 시각 · 한국 시간'),'start',local,'datetime-local','required')}
    <div class="grid-2">${num(t('另计交通（分钟）','별도 이동 시간(분)'),'extra',0,0,1440)}${num(t('标准工时','기본 근무 시간'),'base',8,1,48)}
    ${num(t('日费','일당')+' · '+v.p.finance.currency,'rate','',1,1e10)}${num(t('人数或组数','인원 또는 팀 수'),'qty',1,1,1000)}</div>
    ${num(t('每小时加收（%）','시간당 추가율(%)'),'percent','',0,100)}
    <p class="muted small">${t('按约定填写出发或到场时刻。交通已含在起点时请填 0。超出不足一小时按一小时计。请在撤场完成后结束。','출발 또는 도착 시각을 입력하세요. 이미 포함된 이동 시간은 0으로 설정하세요. 초과분은 시간 단위로 올림합니다. 철수 후 종료하세요.')}</p>${submit(t('开始计时','근무 시작'))}</form>`:''}</div>
    <div class="stack"><h2>${t('超时明细','초과 요금 명세')}</h2><h3>${t('累计超时费','초과 요금 합계')}　<span data-shift-total="${v.id}">${totals(v)}</span></h3><p class="muted">${t('页面打开时提醒。这里显示内部预估，未向客户发送，也未计入财务。','페이지가 열려 있을 때 알림을 표시합니다. 내부 예상액이며 고객 발송이나 정산은 하지 않습니다.')}</p>
    ${[...v.shifts].reverse().map(k=>`<div class="panel"><div data-shift="${k.id}">${breakdown(k)}</div><div class="actions">${!k.end&&can('edit')?`<button class="btn small" data-co="finish" data-id="${v.id}" data-key="${k.id}">${t('撤场完成','철수 완료')}</button>`:''}</div></div>`).join('')}</div></div>`;
 }
 function screen(){
  if(!s)return `<main><h1>${title()}</h1><p>${err(failed)||err('network')}</p><a class="btn" href="/" target="_top">${t('重试','다시 시도')}</a></main>`;
  const [view,id]=page().split('/'),v=get(id);
  if(['home','mine'].includes(view)&&!id)return dashboard(view==='mine');
  if(view==='approvals')return `<div class="stack"><h1>${t('待审批报价','결재 대기 견적')}</h1>${s.work.filter(pending).map(k=>link('quote/'+k.id,k.name+' · V'+latestQuote(k.p).number)).join('')||'—'}</div>`;
  if(view==='team')return team();
  if(view==='reports')return reports(id);
  if(view==='clock'&&v?.p&&can('profit')&&v.phase==='execution')return clock(v);
  if((view==='rates'&&!owner())||(view==='new'&&(!can('edit')||!can('quote')))||(!can('quote')&&(['quote','business'].includes(view)||view==='project'&&v?.phase==='business'||view==='home'&&id!=='execution')))return dashboard(true);
  return null;
 }
 function decorate(p){
  if(!s)return;
  const hide=sel=>app.querySelectorAll(sel).forEach(n=>n.remove());
  if(!owner())hide('[data-action="delete-project"],[data-action="rates"],[data-action="use-rates"]');
  if(!can('quote'))hide('[data-action="commercial"],[data-action="edit-project"],[data-workspace="quotes"],[data-workspace="business"]');
  if(!can('quote')||!can('edit'))hide('[data-action="new"]');
  if(!can('profit'))hide('.internal-cost,[data-tab="finance"],.co-private');
  if(!can('edit')){
   hide('.message-input,[data-action^="edit-"],[data-action="remove-proposed"]');
   app.querySelectorAll('form[id^="biz-"] fieldset, #finance input,#finance button,input[data-task],input[data-commercial],select[data-follow-state]').forEach(n=>n.disabled=true);
  }
  const v=get(p?.id);
  if(v&&/^(project|business|quote)\//.test(page())){
   app.querySelector('.detail-header')?.insertAdjacentHTML('afterend',assignment(v));
   const q=latestQuote(p);
   if(q?.kind==='formal'){
    const box=app.querySelector('.quote-record');

    box?.querySelector('summary')?.insertAdjacentHTML('afterend',decision(v));
    if(!isApproved(v,q))hide('#biz-accept-quote,#biz-start');
   }
   app.querySelectorAll('[data-action="preview-quote"]').forEach(b=>{if(!preview(p,b.dataset.id))b.remove();});
  }
  clockTick();
 }
 function preview(p,id){
  if(personal)return true;
  const q=p.business.quotes.find(q=>q.id===id);
  return q&&(q.kind!=='formal'||isApproved(get(p.id),q));
 }

 async function migrate(raw){
  const rows=normalizeStore(raw).projects.filter(p=>!get(p.id));
  if(!rows.length){notify(t('没有可新增的项目。','추가할 프로젝트가 없습니다.'));return;}
  if(!confirm(t('将以下项目资料（含客户需求和财务数据）复制到本地演示数据库，仅你可见，之后可分配成员。已有项目将跳过，原始数据保留。\n','고객 요청 및 재무 데이터를 로컬 시연 DB로 복사합니다. 처음에는 대표만 볼 수 있습니다. 기존 항목은 건너뛰며 원본은 유지됩니다.\n')+rows.map(p=>p.name).join('\n')))return;
  for(const project of rows)if(!await send({op:'import',id:project.id,project})){render();return;}
  render();notify(ui.c().imported);
 }
 async function click(b){
  const id=b.dataset.id,action=b.dataset.co;
  if(action==='refresh'){location.reload();return;}
  if(action==='summarize'){
   const form=b.form;
   if(!form.elements.notes.value.trim()){form.elements.notes.focus();return;}
   if(fields.some(k=>form.elements[k]?.value)&&!confirm(t('用新的整理结果替换下方内容？','기존 입력을 새 초안으로 바꿀까요?')))return;
   const subject=form.elements.subject.value,text=form.elements.notes.value;
   b.disabled=true;
   try{
    const {draft}=await request({op:'summarize',id:subject,text,lang:ui.lang()});
    if(form.elements.subject.value===subject&&text===form.elements.notes.value){
     for(const k of fields)if(form.elements[k])form.elements[k].value=draft[k]||'';
     notify(t('已生成草稿，请核对。','초안이 생성되었습니다. 확인해 주세요.'));
    }
   }catch(e){notify(err(e.message)||err('ai'));}
   finally{b.disabled=false;}
  }
  if(action==='migrate'){
   const project=readStore(localStorage).projects.find(p=>p.id===id);
   await migrate({version:1,projects:[project]});
  }
  if(action==='finish'&&confirm(t('按当前时间记录撤场完成？','현재 시간으로 철수를 기록할까요?'))&&await send({op:'finish',id,shift:b.dataset.key}))render();
 }
 async function submitForm(form,button){
  const values=Object.fromEntries(new FormData(form)),{id,form:op,qid}=form.dataset;
  const x={op,id};
  if(op==='invite'||op==='permissions'){
   Object.assign(x,{label:values.label,role:values.role,email:values.email,rights:permissions.filter(k=>values[k]),enabled:!!values.enabled,rev:s.roster.find(m=>m.id===id)?.rev});
  }
  if(op==='assign')x.team=[values.lead,...s.roster.filter(m=>values['staff-'+m.id]).map(m=>m.id)];
  if(op==='decision'){
   if(!button?.value||!confirm(t('确认记录这次审批决定？','결재 결과를 기록할까요?')))return;
   Object.assign(x,{qid,status:button.value,note:values.note});
  }
  if(op==='daily'){
   if(!fields.some(k=>values[k]?.trim())){notify(t('请填写至少一项日报内容。','일지 항목을 하나 이상 작성하세요.'));return;}
   x.id=values.subject;delete values.notes;x.f=values;
  }
  if(op==='shift'){values.start=new Date(values.start+':00+09:00').toISOString();x.f=values;}
  if(await send(x)){render();notify(ui.c().saved);}
 }
 async function authorize(p,id){
  if(personal)return true;
  if(!preview(p,id))return false;
  try{await request({op:'preview',id:p.id,rev:get(p.id)?.rev,qid:id});return true;}
  catch(e){notify(err(e.message)||err('network'));return false;}
 }
 return {authorize,start,header,footer,screen,decorate,click,submitForm,save,send,preview,can,owner,err,migrate,title,
  active:()=>!personal,ready:()=>!!s,actor:()=>s?.me.id,
  copy:()=>({localNote:t('确认录入后保存到本地演示数据库。未提交的草稿保留在本浏览器。','등록을 확정하면 로컬 시연 DB에 저장됩니다. 작성 중인 초안은 이 브라우저에 보관됩니다.'),storageOnly:t('公司空间 · AI 建议需确认','회사 공간 · AI 제안 검토 필요'),deleteScope:t('将从本地演示数据库移除此项目及其全部记录，包括','로컬 시연 DB에서 프로젝트와 다음 기록을 삭제합니다.'),deleteWarning:t('所有项目成员都会失去访问，日报、计时和审批记录无法通过项目备份恢复。','멤버 전체가 접근할 수 없게 됩니다. 일지, 근무 시간, 결재는 프로젝트 백업으로 복원할 수 없습니다.')})};
}
