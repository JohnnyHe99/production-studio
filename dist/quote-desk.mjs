import {rateText} from './rate-copy.mjs';
import {latestQuote,quoteCurrent,activeInquiry,nextFollowup} from './business.mjs';

const strings={
 zh:{
  heading:'报价管理',sub:'编制费用明细，跟进报价与客户确认。',action:'打开报价',begin:'开始估价',list:'返回报价管理',
  current:'报价中',ready:'待编制',pending:'待确认',revise:'待更新',accepted:'待启动',new:'未报价需求',archive:'历史',
  exp:'已过期',stale:'需求有变',estimate:'初步估价',done:'已启动',version:'最新版本',expiry:'有效期至',next:'跟进',
  empty:'当前没有报价',tip:'可从已录入的需求开始估价。正式报价前请先记录客户的需求确认。',
  pick:'选择未报价需求',clear:'查看报价中',draft:'有草稿',oldDraft:'旧草稿待核对',create:'录入需求',
  title:'项目与客户',status:'状态',value:'对客金额',date:'有效期 / 跟进'
 },
 ko:{
  heading:'견적 관리',sub:'제작비를 산출하고 견적과 고객 회신을 관리합니다.',action:'견적 열기',begin:'예비 견적 작성',list:'견적 목록으로',
  current:'진행 중',ready:'작성 대기',pending:'확인 대기',revise:'수정 필요',accepted:'착수 대기',new:'견적 전 문의',archive:'이력',
  exp:'기한 만료',stale:'요구사항 변경',estimate:'예비 견적',done:'착수 완료',version:'최신 버전',expiry:'유효 기한',next:'후속 연락',
  empty:'해당 견적이 없습니다',tip:'저장한 문의에서 예비 견적을 시작하세요. 정식 견적을 작성하기 전에 고객의 요구사항 확인을 기록하세요.',
  pick:'견적 전 문의 선택',clear:'진행 중인 견적 보기',draft:'임시 저장',oldDraft:'이전 초안 확인 필요',create:'문의 등록',
  title:'프로젝트 및 고객',status:'상태',value:'제안 금액',date:'유효 기한 / 후속 연락'
 }
};
export const deskCopy=lang=>strings[lang];
export const inQuotes=p=>activeInquiry(p)&&!!(latestQuote(p)||p.business.draft||p.business.confirmedRevision===p.business.revision||['quoting','negotiating','accepted'].includes(p.business.status));
function stage(p,day){
 const q=latestQuote(p);
 if(!activeInquiry(p))return 'archive';
 if(!inQuotes(p))return 'new';
 if((p.business.draft&&p.business.draft.revision!==p.business.revision)||(q&&(!quoteCurrent(p,q)||q.validUntil&&q.validUntil<day)))return 'revise';
 if(p.business.draft)return 'ready';
 if(!q)return 'ready';
 return p.business.status==='accepted'&&q.accepted?'accepted':'pending';
}
const lanes=(projects,day)=>projects.filter(p=>p.phase==='business'||latestQuote(p)).map(p=>({p,s:stage(p,day)}));
export function deskHTML(projects,lang,filter,search,ui){
 const t=strings[lang],{today,esc,btn,u}=ui,items=lanes(projects,today());
 return `<section class="quote-desk">
 <div class="section-head"><h2>${t.heading}</h2><div class="actions">${btn(rateText[lang].title,'rates',false)}${btn(t.create,'new',true)}${btn(t.pick,'pick-quote')}</div></div>
 <div class="desk-tools"><div class="filters">${['current','ready','pending','revise','accepted','new','archive'].map(k=>{
  const n=items.filter(({p,s})=>k==='current'?inQuotes(p):s===k).length;
  return `<button data-quote-filter="${k}" aria-pressed="${k===filter}" class="${k===filter?'active':''}">${t[k]} <span>${n}</span></button>`;
 }).join('')}</div>
 <label class="field"><span class="sr-only">${u.search}</span><input type="search" id="project-search" value="${esc(search)}" placeholder="${u.search}"></label></div>
 <div id="project-list">${deskRows(projects,lang,filter,search,ui)}</div></section>`;
}
export function deskRows(projects,lang,filter,search,{today,money,esc,btn,b,u}){
 const t=strings[lang],day=today(),qtext=search.trim().toLowerCase();
 const list=lanes(projects,day).filter(({p,s})=>(filter==='current'?inQuotes(p):s===filter)&&
  (p.name+' '+p.client).toLowerCase().includes(qtext));
 if(!list.length)return `<div class="empty"><h2>${qtext?u.noResults:t.empty}</h2><p class="muted">${qtext?b.filterEmpty:t.tip}</p>${!qtext&&!['new','current'].includes(filter)?btn(t.clear,'back-quotes',true):''}</div>`;
 const sortKey=p=>p.business.nextDate||latestQuote(p)?.validUntil||'9999';
 list.sort((a,b)=>sortKey(a.p).localeCompare(sortKey(b.p)));
 return `<div class="desk-grid desk-head muted small"><span>${t.title}</span><span>${t.status}</span><span>${t.value}</span><span>${t.date}</span><span></span></div>`+
 list.map(({p,s})=>{
  const q=latestQuote(p);
  const status=s==='archive'?(p.phase==='execution'?t.done:b.states[p.business.status]):
   s==='revise'?(p.business.draft&&p.business.draft.revision!==p.business.revision?t.oldDraft:quoteCurrent(p,q)?t.exp:t.stale):p.business.draft?t.draft:t[s];
  return `<article class="desk-grid desk-row">
   <div><h3>${esc(p.name)}</h3><p class="muted small">${esc(p.client||u.emptyMeta)}</p></div>
   <div><span class="badge">${status}</span></div><div>${q?`<strong>${money(q.amount,q.currency)}</strong><p class="muted small">V${q.number} · ${b[q.kind]}</p>`:'—'}</div>
   <div class="small">${q?.validUntil?`${t.expiry} ${esc(q.validUntil)}`:'—'}${p.business.nextDate||nextFollowup(p)?`<p class="muted">${t.next} ${esc(p.business.nextDate)} ${esc(nextFollowup(p))}</p>`:''}</div>
   ${btn(s==='new'?t.begin:t.action,'open-quote',true,`data-id="${esc(p.id)}"`)}</article>`;
 }).join('');
}
