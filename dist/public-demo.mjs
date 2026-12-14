// Local classroom example. Uses the public rate matcher and calculator, without
// reading a project, IndexedDB or an API key. All numbers are arithmetic fixtures.
import {levels,resources,service} from './config-resources.mjs';
import {rateIndex,makeConfigs,totals} from './quote-config.mjs';

const kits = {
  economy: ['cameraOp','camera','edit'],
  recommended: ['dop','camera','gaffer','lightKit','edit','grade'],
  premium: ['dop','ac','cinema','gaffer','lightKit','macro','edit','grade']
};

function calculate(days) {
  const settings={currency:'CNY',use:'social',budget:'',simulate:false,percent:''};
  const codes=[...new Set(Object.values(kits).flat())];
  const fixtures=codes.flatMap((code,i)=>{
    const [section,day,unit,name]=resources[code];
    return ['quoted','cost'].map(kind=>({
      id:code+'-'+kind,section,day,unit,name,kind,currency:'CNY',at:'2000-01-01',
      rate:(kind==='quoted'?100:70)*(i+1),profile:{use:'social'}
    }));
  });
  const plans=Object.fromEntries(levels.map(level=>[level,{
    lines:kits[level].map(code=>({code,qty:1,duration:resources[code][1]==='shoot'?days:1,
      illustration:(codes.indexOf(code)+1)*100}))
  }]));
  const priced=makeConfigs({plans},rateIndex(fixtures,'CNY',''),settings);
  return levels.map(k=>totals(priced.plans[k].lines,settings,'zh'));
}

class QuoteDemo extends HTMLElement {
  connectedCallback() {
    const lang=this.getAttribute('lang');
    const t=(zh,ko)=>lang==='ko'?ko:zh;
    const money=n=>n==null?'—':'¥'+n.toLocaleString('en-US');
    const labels=[t('经济','실속형'),t('推荐','추천형'),t('品质升级','고급형')];
    this.innerHTML=`<details class="panel">
      <summary>${t('离线演示 · 比较三套制作报价','오프라인 시연 · 제작 견적 3안 비교')}</summary>
      <p>${t('同一条产品短片，客户提供场地。改变拍摄天数，比较人工、设备和按项目计费的后期。','같은 제품 영상 한 편에 고객이 장소를 제공합니다. 촬영 일수에 따라 인력비와 장비비가 변하고 편집비는 그대로입니다.')}</p>
      <p class="muted small">${t('虚构数字，仅作计算演示。不会调用 AI、读取单价库或保存项目。','계산용 가상 금액입니다. AI 호출, 단가 목록 조회, 프로젝트 저장은 하지 않습니다.')}</p>
      <div class="actions">
      <label>${t('拍摄天数','촬영 일수')} <select data-days>${[1,2,3].map(n=>`<option>${n}</option>`).join('')}</select></label>
      <label>${t('查看','보기')} <select data-view><option value="client">${t('客户报价表','고객 견적서')}</option><option value="internal">${t('内部成本表','내부 원가표')}</option></select></label>
      </div><div class="demo-grid" aria-live="polite"></div></details>`;
    const render=()=>{
      const days=Number(this.querySelector('[data-days]').value);
      const internal=this.querySelector('[data-view]').value==='internal';
      this.querySelector('.demo-grid').innerHTML=calculate(days).map(({sale,cost,profit},i)=>{
        const bill=internal?cost:sale;
        return `<article><h3>${labels[i]}</h3><b>${money(bill.amount)}</b>
        ${internal?`<p>${t('预计差额','예상 차액')} ${money(profit)}</p>`:''}
        <div class="small muted">${t('项目 · 天数 × 单价','항목 · 일수 × 단가')}</div>
        ${bill.lines.map((line,j)=>`<div class="demo-line"><span>${service(kits[levels[i]][j],lang)}</span><span>${line.duration} × ${money(line.rate)}</span></div>`).join('')}</article>`;
      }).join('');
    };
    this.onchange=render;
    render();
  }
}
customElements.define('s-quote-demo',QuoteDemo);
