import {resources,identifyRate} from './config-resources.mjs';

// Public teaching thresholds are illustrative. A grade describes the scale of a resource, never a person's ability or a price range.
export const grades={small:['轻量','소규모'],standard:['标准','표준'],large:['大型','대규모']};
export const uses={social:['社交短视频','SNS 숏폼'],ad:['商业广告 / TVC','광고 / TVC'],mv:['音乐视频','뮤직비디오'],doc:['纪录片','다큐멘터리'],show:['综艺','예능'],film:['短片 / 剧情','단편 / 드라마'],photo:['平面拍摄','스틸 촬영']};
export const kinds={product:['产品棚','제품 스튜디오'],limbo:['无缝棚','호리존'],set:['实景棚','세트 스튜디오'],virtual:['虚拟棚','가상 스튜디오']};
export const daylight={yes:['有自然光','자연광 있음'],no:['无自然光','자연광 없음']};
export const purposes={detail:['产品特写','제품 클로즈업'],portrait:['人物拍摄','인물 촬영'],mixed:['人物与产品','인물 및 제품'],build:['大型置景','대형 세트']};
export const roomFields=['space','purpose','area','height','sun','hours'];
export const studio=code=>['studio','studioHours','prelight'].includes(code);
export const tierGrade={economy:'small',recommended:'standard',premium:'large'};
export const fields={grade:grades,use:uses,space:kinds,purpose:purposes,sun:daylight};
const squash=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
export function usageHint(text){
 const s=squash(text);
 if(/reels|릴스|小红书|숏폼|shorts|短视频|tiktok/.test(s))return 'social';
 if(/纪录片|다큐|documentary/.test(s))return 'doc';
 if(/뮤직비디오|musicvideo|音乐视频|_mv_/.test(s))return 'mv';
 if(/tvc|광고|广告/.test(s))return 'ad';
 if(/综艺|예능/.test(s))return 'show';
 if(/短剧|短片电影|드라마|단편/.test(s))return 'film';
 return '';
}
export function cleanProfile(raw={}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('invalid');
 const result={};
 for(const [k,dict] of Object.entries(fields)){
  if(raw[k]==null||raw[k]==='')continue;
  if(typeof raw[k]!=='string'||!Object.hasOwn(dict,raw[k]))throw Error('invalid');
  result[k]=raw[k];
 }
 for(const [k,max] of Object.entries({area:100000,height:100,hours:24})){
  if(raw[k]==null||raw[k]==='')continue;
  if(!['number','string'].includes(typeof raw[k])||!/^\d+(\.\d{1,2})?$/.test(String(raw[k]))||+raw[k]<=0||+raw[k]>max)throw Error('invalid');
  result[k]=Number(raw[k]);
 }
 if(raw.review===true)result.review=true;
 return result;
}
export function details(name){
 const s=squash(name).replace(/(\d),(?=\d{3}(?!\d))/g,'$1');
 const area=Number(s.match(/(\d+(?:\.\d+)?)(?:m2|sqm|㎡|平方米|平米|제곱미터)/)?.[1]);
 const height=Number(s.match(/(?:层高|净高|층고|height)[:：]?(\d+(?:\.\d+)?)m/)?.[1]);
 const hours=Number(s.match(/(\d+(?:\.\d+)?)(?:h(?:ours?|rs?)?\b|시간|小时)/)?.[1]);
 const spec={};
 if(area>0&&area<=100000)spec.area=area;
 if(height>0&&height<=100)spec.height=height;
 if(hours>0&&hours<=24)spec.hours=hours;
 if(/人物与产品|인물및제품/.test(s))spec.purpose='mixed';
 else if(/产品特写|제품클로즈업/.test(s))spec.purpose='detail';
 else if(/人物拍摄|인물촬영/.test(s))spec.purpose='portrait';
 else if(/大型置景|대형세트/.test(s))spec.purpose='build';
 if(/无自然光|자연광없|무채광|nodaylight/.test(s))spec.sun='no';
 else if(/自然光|자연광|daylight/.test(s))spec.sun='yes';
 if(/limbo|无缝|호리존|白棚|cyclorama/.test(s))spec.space='limbo';
 else if(/实景棚|세트스튜디오/.test(s))spec.space='set';
 else if(/虚拟|vr摄影棚|가상스튜디오/.test(s))spec.space='virtual';
 else if(/产品棚|产品摄影棚|제품스튜디오/.test(s))spec.space='product';
 if(/大型|大棚|大规模|대규모|대형|alexa|电影摄影机套装|시네마카메라세트/.test(s))spec.grade='large';
 else if(/轻量|小型|小棚|소형|소규모|便携|미니세트|fx3(?!\d)/.test(s))spec.grade='small';
 else if(/标准|표준|中型|mediumlighting|fx6(?!\d)/.test(s))spec.grade='standard';
 return spec;
}
export function profile(entry){
 const s={...details(entry.name),...entry.profile};
 if(s.area&&!entry.profile?.grade)s.grade=s.area<80?'small':s.area<320?'standard':'large';
 if(entry.profile?.review)s.review=true;
 return s;
}
export function excluded(name){
 return /加班|超时|超班|(?:^|[^a-z])ot(?:$|[^a-z])|overtime|overcharge|연장료|초과|시간외|单机身|只含机身|bodyonly|바디단품|인건비포함|人员及设备|设备\s*[+＋]|人工\s*[+＋]|[+＋]\s*(?:人工|人员|运输|设备)|사전조명포함|运输费|设备车|器材车|灯光车|보험|保险|insurance|近摄镜|macroux|录音棚|recordingstudio|soundstudio|녹음실|供参考|另计|别计/i.test(name.normalize('NFKC'));
}
// Exact aliases only. A macro attachment, combined crew package or camera body is not a rental kit.
const aliases=[
 ['cameraOp',/^(现场摄影师|cinematographer摄影师|촬영기사|현장촬영기사|摄影师|cameraoperator)$/],
 ['dop',/^(韩国)?摄影指导(费用|费)?$|^(dopfee|dop|촬영감독)$/],
 ['ac',/^(双语)?第一(摄影助理|助理摄影)$|^(bilingual)?1stac(\(bilingual\))?$|^포커스풀러$/],
 ['gaffer',/^(灯光导演|灯光指导|灯光师|gaffer|조명감독)$/],
 ['electric',/^(灯光一助|灯光大助(（第一灯光助理）|\(第一灯光助理\))?|1stbestelectric|1stbestboy|조명퍼스트)$/],
 ['dit',/^(dit素材保管|vtr\/dit|dit|数字影像技师\(dit\)|디지털이미징테크니션)$/],
 ['director',/^(directingfee|导演费|演出导演|연출료)$/],
 ['coord',/^(双语)?制片协调$|^(bilingual)?productioncoordinator$|^제작코디네이터$/],
 ['cinema',/^(arri)?alexa(35|mini|lf|minilf)?(package|kit|set|套装|세트)$/],
 ['camera',/^(sony)?fx(3|6|9)(摄影机|카메라|camera)?(套装|kit|set|세트|package)$/],
 ['macro',/^(arri)?(masterprime)?\d+mm(macro|微距)(lens|镜头)?$|^(sirui)?(ff)?macroset(t[\d.]+)?(\(pl\))?$|^(微距镜头|매크로렌즈|macrolens)$/],
 ['lightKit',/^(medium)?lighting(rental|equipment)$|^(灯光设备(汇总|租赁)|灯光器材租赁|조명장비대여)$/],
 ['grade',/^(telecine)?colorgrading$|^(调色|색보정)$/],
 ['edit',/^(剪辑|剪辑费|편집|editing|offlineedit)$/],
 ['studio',/^rentalforshootdays(\(.*\))?$|^(option\d+)?limbostudio$|^(摄影棚|产品棚|产品摄影棚|无缝棚|实景棚|影棚|스튜디오|호리존)(日租|일대관|대관료)?([(/,·:0-9].*)?$/],
 ['studioHours',/^(摄影棚|影棚|产品棚|스튜디오)(时租|按小时|시간대관).*$/]
];
export function alias(name){
 const s=squash(name);
 if(excluded(name)||/预打灯|pre-?light|prepday|사전조명|\/kv|vide[o&]+kv/.test(s))return '';
 return aliases.find(([,re])=>re.test(s))?.[0]||'';
}
export function codeFor(entry){
 if(!['manual','quoted','cost'].includes(entry.kind)||entry.profile?.review||excluded(entry.name))return '';
 const code=alias(entry.name)||identifyRate(entry);
 if(!code||code!=='prelight'&&/预打灯|pre-?light|prepday|사전조명|筹备日|준비일/i.test(squash(entry.name)))return '';
 const [section,day,unit]=resources[code];
 const kit=code==='cinema'&&entry.unit==='piece'&&alias(entry.name)==='cinema';
 return section===entry.section&&day===entry.day&&(unit===entry.unit||kit)?code:'';
}
// Select a comparable subgroup before looking at any amount. Strict specs exclude unknowns.
export function comparable(pool,row,level,settings={}){
 const room=studio(row.code),target=row.grade||(room&&settings.area?'':tierGrade[level]);
 const accepted=pool.filter(({spec})=>{
  if(spec.grade&&target&&spec.grade!==target)return false;
  if(row.grade&&!spec.grade)return false;
  if(room){
   if(spec.space==='virtual'&&settings.space!=='virtual')return false;
   for(const k of roomFields){
    if(!settings[k])continue;
    if(!spec[k]||(['space','sun','purpose'].includes(k)?spec[k]!==settings[k]:Number(spec[k])<Number(settings[k])))return false;
   }
  }
  return true;
 });
 const score=({spec})=>(spec.grade&&spec.grade===target?4:0)+(settings.use?(spec.use===settings.use?2:0):0);
 const best=accepted.reduce((n,x)=>Math.max(n,score(x)),-1);
 return accepted.filter(v=>score(v)===best);
}
