import {grades,uses,kinds,daylight,purposes,profile,codeFor,excluded,tierGrade} from './resource-grade.mjs';
import {service} from './config-resources.mjs';
export const gradeText={
 zh:{heading:'资源分级',purpose:'拍摄用途',range:'历史对客单价',holdHint:'下列费用的历史价存在分歧或偏差较大。点击项目核对来源，跨类型价格仅供参考。',edit:'调整分级',grade:'资源规模',use:'项目类型',space:'摄影棚类型',area:'面积 (㎡)',height:'净高 (m)',sun:'自然光',hours:'含进撤场时长 (h)',hold:'仅供查阅，不自动匹配',unknown:'未标注',any:'不限',saved:'已保存资源分级',match:'匹配条件',fallback:'按方案优先',ineligible:'仅供查阅',why:'按资源、单位和环节筛选，优先同规模和同类项目。无分级记录可作为参考。明确指定规模后，只匹配该规模。',how:'演示区间为小于 80 ㎡、80 至不足 320 ㎡ 和 320 ㎡ 以上。可手动调整。未注明规格的资源不按价格猜等级。',hint:'填写最低面积、净高或时长后，缺少对应信息的棚不会自动入选。小时租金与日租分开。修改条件会重新匹配三套方案，保留手填单价。',limit:'棚的最低要求',excluded:'规格不符或信息不足',other:'跨类型参考',coverage:'有历史候选',manual:'其余费用请询价，冲突价需手选',review:'核对历史价',sourceGrade:'未标注行的默认规模',count:'项'},
 ko:{heading:'자원 등급',purpose:'촬영 용도',range:'과거 고객 단가',holdHint:'과거 단가가 서로 다르거나 예시와 차이가 큽니다. 항목을 눌러 출처를 확인하세요. 다른 유형의 단가는 참고용입니다.',edit:'등급 수정',grade:'자원 규모',use:'프로젝트 유형',space:'스튜디오 유형',area:'면적 (㎡)',height:'유효 높이 (m)',sun:'자연광',hours:'설치·철수 포함 시간 (h)',hold:'참고용으로만 보관하고 자동 적용하지 않기',unknown:'미지정',any:'제한 없음',saved:'자원 등급을 저장했습니다',match:'매칭 조건',fallback:'구성별 우선',ineligible:'참고 전용',why:'자원과 단위, 작업 단계가 맞는 항목 중 같은 규모와 유사한 프로젝트를 우선합니다. 규모 미지정 자료도 참고할 수 있습니다. 규모를 직접 지정하면 해당 등급만 적용합니다.',how:'시연에서는 80㎡ 미만, 80㎡ 이상 320㎡ 미만, 320㎡ 이상으로 나눕니다. 직접 조정할 수 있습니다. 단가로 등급을 추정하지 않습니다.',hint:'최소 면적, 높이 또는 시간을 지정하면 해당 정보가 없는 스튜디오는 제외합니다. 시간과 일 대관료는 구분합니다. 조건 변경 시 세 가지 구성을 다시 비교하며 직접 입력한 단가는 유지합니다.',limit:'스튜디오 최소 조건',excluded:'사양 불일치 또는 정보 부족',other:'타 유형 참고',coverage:'과거 단가 후보',manual:'단가가 없으면 문의하고 금액이 다르면 직접 선택하세요',review:'과거 단가 검토',sourceGrade:'규모 미지정 항목의 기본값',count:'개'}
};
export const opts=(dict,lang,first)=>[['',first],...Object.entries(dict).map(([k,v])=>[k,v[lang==='zh'?0:1]])];
export const category=(dict,k,lang)=>dict[k]?.[lang==='zh'?0:1]||'';
export function gradeLabel(entry,lang){
 const p=profile(entry),code=codeFor(entry);
 const a=[code?service(code,lang):'',category(uses,p.use,lang),category(grades,p.grade,lang),category(kinds,p.space,lang),category(purposes,p.purpose,lang),
 p.area&&p.area+' ㎡',p.height&&p.height+' m',category(daylight,p.sun,lang),p.hours&&p.hours+' h',
 (excluded(entry.name)||p.review||['package','reference'].includes(entry.kind))&&gradeText[lang].ineligible];
 return a.filter(Boolean).join(' · ');
}
export function specForm(lang,value,ui,target=false){
 const t=gradeText[lang],empty=target?t.any:t.unknown;
 const sel=(k,dict)=>ui.select(t[k],k,opts(dict,lang,empty),value[k]||'');
 const num=(k,max)=>ui.field(t[k],k,value[k]??'','number','min=".01" step=".01" max="'+max+'"');
 const html=sel('use',uses)+(target?'':sel('grade',grades))+`<p class="small muted rate-wide">${t.why} ${t.how}</p>`+
  (target||value.section==='location'||value.space?`<strong class="rate-wide">${target?t.limit:t.space}</strong>`+
  sel('space',kinds)+sel('purpose',purposes)+sel('sun',daylight)+num('area',100000)+num('height',100)+num('hours',24):'');
 return target?html.replace(/ name="(\w+)"/g,' data-setting="$1"'):html;
}
export function gradeSelector(lang,k,row,i,ui){
 const t=gradeText[lang],title=service(row.code,lang)+' · '+t.grade;
 return ui.select(title,'scale',opts(grades,lang,t.fallback+' · '+category(grades,tierGrade[k],lang)),row.grade||'')
  .replace('name="scale"','aria-label="'+ui.esc(title)+'" data-scale="'+i+'"').replace('<span>','<span class="sr-only">');
}
