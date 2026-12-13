export const categories=['film','shot','still','carousel'];
const copy={
 zh:{
  names:{film:'成片',shot:'素材镜头',still:'静态图片',carousel:'轮播图'},
  units:{film:'条',shot:'个',still:'张',carousel:'组'},
  type:'交付类别',title:'交付项名称',qty:'数量',min:'数量或下限',max:'上限（范围时填写）',
  add:'添加',pending:'数量待确认',invalid:'请填写 1 到 9999 的整数。设置上限时，请填写比上限小的起始数量。',
  basis:'每条成片独立管理。素材按镜头、图片按张、轮播按组。数量未定可留空或填写范围。',
  extras:'其他交付说明（不单独计价）',fixed:'每条成片单独记录版本和验收。',pages:'每组页数、复用和精修要求请写入报价范围。',
  duration:'时长（秒）',line:'项',priceError:'请核对数量范围和单价。人民币最多两位小数，韩元使用整数。'
 },
 ko:{
  names:{film:'완성 영상',shot:'소스 컷',still:'스틸 이미지',carousel:'캐러셀'},
  units:{film:'편',shot:'컷',still:'장',carousel:'세트'},
  type:'납품 유형',title:'납품 항목명',qty:'수량',min:'수량 또는 최솟값',max:'최댓값 (범위일 때만)',
  add:'추가',pending:'수량 미정',invalid:'1부터 9999까지의 정수를 입력하세요. 최댓값은 최솟값보다 커야 합니다.',
  basis:'완성 영상은 한 편씩, 소스는 컷별로, 이미지는 장별로, 캐러셀은 세트별로 관리합니다. 미정인 수량은 비우거나 범위로 입력하세요.',
  extras:'기타 납품 메모 (개별 견적 제외)',fixed:'영상마다 버전과 고객 승인을 따로 관리합니다.',pages:'세트별 페이지 수와 재사용 및 보정 범위를 견적에 적어 주세요.',
  duration:'길이 (초)',line:'개 항목',priceError:'수량 범위와 단가를 확인하세요. 위안화는 소수점 두 자리까지, 원화는 정수로 입력하세요.'
 }
};
export const assetCopy=lang=>copy[lang];
export const categoryOf=v=>categories.includes(v?.category)?v.category:'film';
const count=n=>n==null||n===''?null:Number(n);
export function assetFields(v){
 const category=categoryOf(v);
 return {category,quantity:category==='film'?1:count(v.quantity),quantityMax:category==='film'?null:count(v.quantityMax)};
}
export function validAsset(v){
 const {quantity:n,quantityMax:m}=assetFields(v);
 const valid=x=>Number.isInteger(x)&&x>0&&x<=9999;
 return (n===null||valid(n))&&(m===null||valid(n)&&valid(m)&&m>n);
}
export function grouped(rows,lang,each,showEmpty=false){
 const t=copy[lang];
 return categories.map(key=>{
  const group=rows.filter(row=>categoryOf(row)===key);
  if(!showEmpty&&!group.length)return '';
  const pairs=group.map(assetFields);
  const lo=pairs.reduce((s,v)=>s+(v.quantity??0),0);
  const hi=pairs.reduce((s,v)=>s+(v.quantityMax??v.quantity??0),0);
  const unknown=pairs.some(v=>!v.quantity);
  const count=unknown?t.pending:(lo===hi?lo:lo+'–'+hi)+' '+t.units[key];
  return each(key,group,t.names[key],count);
 }).join('');
}
export function quantityText(v,lang){
 const {category,quantity,quantityMax}=assetFields(v);
 return quantity?quantity+(quantityMax?'–'+quantityMax:'')+' '+copy[lang].units[category]:copy[lang].pending;
}
export function assetDescription(v,lang){
 const timed=['film','shot'].includes(categoryOf(v));
 return [quantityText(v,lang),timed&&v.seconds?v.seconds+'s':'',v.aspect,v.platform].filter(Boolean).join(' · ');
}
export function assetHeading(name,count){
 return `<div class="asset-heading"><h3>${name}</h3><strong>${count}</strong></div>`;
}
export function assetInputs(v,lang,ui,prefix='',suffix=''){
 const {field,select}=ui,t=copy[lang],k=categoryOf(v);
 const name=x=>prefix+x+suffix;
 const title=field(t.title,name('title'),v.title,'text',(prefix?'':'required ')+'maxlength="160"');
 const type=select(t.type,name('category'),categories.map(x=>[x,t.names[x]]),k);
 const number=(label,key,value)=>field(label,name(key),value??'','number','min="1" max="9999" step="1"');
 return `<div class="asset-edit">
  <div class="asset-name">${type}${title}</div>
  <div class="asset-qty grid-2" ${k==='film'?'hidden':''}>${number(t.min,'quantity',k==='film'?'':v.quantity)}${number(t.max,'quantityMax',v.quantityMax)}</div>
  <div class="asset-specs">
   <div class="asset-time" ${['film','shot'].includes(k)?'':'hidden'}>${field(t.duration,name('seconds'),v.seconds??'','number','min="0" step="1"')}</div>
   ${field(ui.u.aspect,name('aspect'),v.aspect,'text','maxlength="40"')}
   ${field(ui.u.platform,name('platform'),v.platform,'text','maxlength="80"')}
  </div><small class="asset-pages" ${k==='carousel'?'':'hidden'}>${t.pages}</small>
 </div>`;
}
export function toggleAssetFields(el){
 const root=el.closest('.asset-edit');if(!root)return;
 for(const [selector,visible] of [['.asset-time',['film','shot'].includes(el.value)],['.asset-qty',el.value!=='film'],['.asset-pages',el.value==='carousel']]){
  const box=root.querySelector(selector);box.hidden=!visible;
  for(const input of box.querySelectorAll('input'))input.disabled=!visible;
 }
}

