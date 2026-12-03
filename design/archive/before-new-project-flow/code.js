// Local Figma import. Creates new pages only. No network, account or credential access.
const LANGUAGES = [
  {
    lang: 'ZH', page: '07 项目详情 · 中文', family: 'Noto Sans SC',
    project: '护肤品牌发布片', studio: 'STUDIO / 制片工作台', demo: '交互原型 · 匿名示例数据',
    subtitle: '6 个交付项 · 横竖版与修改版本分别管理', status: '拍摄准备中 · 2 项待确认',
    milestones: [['下一节点', '12/04 开拍'], ['首轮审阅', '12/08'], ['约定交付', '12/10']],
    tabs: ['交付清单 · 6', '下一步任务', '预算与收款'],
    screenNames: ['01 交付清单', '02 下一步任务与制片建议', '03 预算与收款', '04 品牌主片规格与版本'],
    listTitle: '每条视频，单独推进', acceptance: '客户验收 0 / 6', unaccepted: '未验收',
    videos: [
      ['品牌主片 →', '60 秒 · 16:9 / 9:16', '分镜待确认'],
      ['主片精简版', '30 秒 · 16:9 / 9:16', '等待主片定稿'],
      ['预热片 A', '15 秒 · 9:16', '镜头清单已整理'],
      ['预热片 B', '15 秒 · 9:16', '镜头清单已整理'],
      ['社交短片', '20 秒 · 9:16', '脚本待确认'],
      ['幕后花絮', '45 秒 · 16:9', '拍摄准备']
    ],
    listNote: '交付项、横竖版、修改版本分别记录；完成任务后，客户验收仍需独立确认。',
    taskTitle: '先解除拍摄前的阻碍', taskCount: '3 项未完成',
    tasks: [
      ['确认主片分镜 v3', '今日 10:00 前 · 45 分钟 · 等客户合并反馈'],
      ['核对器材与场地', '今日 12:00 前 · 30 分钟 · 2 项灯光待确认'],
      ['确认社交短片口播文案', '今日 15:00 前 · 20 分钟 · 等客户确认脚本 v2']
    ],
    taskNote: '任务完成、客户验收、素材接收和款项到账分别记录。',
    agent: '制片助手', agentTitle: '明天开拍，先确认什么？',
    agentBody: '主片分镜 v3 尚未确认；灯光清单有 2 项未确认。先锁定镜头，再核对拍摄资源。',
    agentAction: '整理拍摄准备建议', agentHint: '预设流程演示 · 尚未连接 AI',
    planTitle: '建议增加 2 项任务',
    planLines: ['分镜确认后，核对横竖版必拍镜头。', '设备确认后，检查进场与搭建时间。'],
    planNote: '已有的确认分镜与核对设备不重复添加。确认后才写入待办。', confirm: '确认加入待办',
    financeTitle: '收入、成本、现金分别看', financeUnit: '人民币 · 同一税前口径 · 示例',
    financeCards: [['预计项目利润 · 未计本人时间', '¥30,000', '合同 80,000 − 预计总成本 50,000'], ['待收款', '¥40,000', '合同 80,000 − 已收 40,000']],
    ledger: [['预算上限', '¥60,000'], ['已发生费用 / 其中已支付', '¥18,000 / ¥12,000'], ['剩余预计费用', '¥32,000'], ['预计总成本', '¥50,000'], ['当前收付差额', '¥28,000'], ['本人预计总工时 × 参考时薪', '60 小时 × ¥300'], ['扣除本人时间后预计利润', '¥12,000']],
    financeNote: '收付差额 = 已收 40,000 − 已付 12,000，仍包含未支付和未来费用。本人时间成本在本示例中未计入其他费用。',
    videoTitle: '品牌主片', videoSubtitle: '60 秒 · 16:9 / 9:16 · 分镜待确认',
    videoDetails: [
      ['交付规格', '横版与竖版分别检查构图、字幕安全区与输出规格。'],
      ['当前版本', '分镜 v3 待确认；分镜 v2 保留，记录修改内容。'],
      ['待确认事项', '产品露出与结尾口播需要客户确认。'],
      ['下一步', '合并反馈、锁定必拍镜头，记录确认人和确认时间。']
    ],
    backList: '← 返回交付清单', versionNote: '分镜确认不等于成片验收。当前客户验收：未验收。',
    scope: '页面展示交互设计；示例项目、日期与金额不代表真实业务数据。',
    parts: '可复用组件', phase: '制作进度、验收、收款分别记录',
    addedTitle: '采纳后的写入规则', addedNote: '新增 2 项待办，并记录建议来源；不自动变更项目阶段、验收或金额。'
  },
  {
    lang: 'KR', page: '08 프로젝트 상세 · 한국어', family: 'Noto Sans KR',
    project: '스킨케어 브랜드 영상', studio: 'STUDIO / 제작 작업실', demo: '인터랙션 시안 · 가상 데이터',
    subtitle: '납품 항목 6개 · 가로·세로 형식과 수정 버전을 각각 관리', status: '촬영 준비 중 · 확인 대기 2건',
    milestones: [['다음 일정', '12/04 촬영'], ['1차 검토', '12/08'], ['약정 납품일', '12/10']],
    tabs: ['납품 목록 · 6', '다음 할 일', '예산 및 수금'],
    screenNames: ['01 납품 목록', '02 다음 할 일과 제작 제안', '03 예산 및 수금', '04 메인 영상 규격과 버전'],
    listTitle: '영상별로 진행 상황을 관리합니다', acceptance: '고객 승인 0 / 6', unaccepted: '미승인',
    videos: [
      ['브랜드 메인 영상 →', '60초 · 16:9 / 9:16', '콘티 확인 대기'],
      ['메인 영상 축약본', '30초 · 16:9 / 9:16', '메인 구성 확정 대기'],
      ['티저 A', '15초 · 9:16', '샷 리스트 정리 완료'],
      ['티저 B', '15초 · 9:16', '샷 리스트 정리 완료'],
      ['소셜 영상', '20초 · 9:16', '대본 확인 대기'],
      ['비하인드 영상', '45초 · 16:9', '촬영 준비']
    ],
    listNote: '납품 항목, 가로·세로 형식, 수정 버전을 구분합니다. 업무 완료와 고객 승인은 별도로 기록합니다.',
    taskTitle: '촬영 전에 막힌 일부터 해결합니다', taskCount: '미완료 3건',
    tasks: [
      ['메인 영상 콘티 v3 확정', '오늘 10:00까지 · 45분 · 고객 통합 피드백 대기'],
      ['장비 및 장소 확인', '오늘 12:00까지 · 30분 · 조명 2개 항목 미확정'],
      ['소셜 영상 내레이션 문안 확정', '오늘 15:00까지 · 20분 · 고객 대본 v2 확인 대기']
    ],
    taskNote: '업무 완료, 고객 승인, 자료 수령, 대금 입금은 각각 기록합니다.',
    agent: '제작 에이전트', agentTitle: '내일 촬영, 무엇부터 확인할까요?',
    agentBody: '메인 콘티 v3와 조명 목록 2개 항목이 미확정입니다. 먼저 장면을 확정한 뒤 촬영 자원을 확인합니다.',
    agentAction: '촬영 준비 제안 정리', agentHint: '사전 구성된 흐름 시연 · AI 미연결',
    planTitle: '추가 업무 2건을 제안합니다',
    planLines: ['콘티 확정 후 가로·세로 필수 장면 확인.', '장비 확정 후 입장 및 설치 시간 점검.'],
    planNote: '기존 콘티·장비 확인 업무는 중복 추가하지 않습니다. 사용자 확인 후 할 일에 반영합니다.', confirm: '확인 후 할 일에 추가',
    financeTitle: '수익, 비용, 현금 흐름을 구분합니다', financeUnit: '위안화 · 동일한 세전 기준 · 가상 예시',
    financeCards: [['예상 이익 · 본인 시간 비용 제외', '¥30,000', '계약 80,000 − 총 예상 비용 50,000'], ['미수금', '¥40,000', '계약 80,000 − 수금 40,000']],
    ledger: [['예산 상한', '¥60,000'], ['발생 비용 / 그중 지급액', '¥18,000 / ¥12,000'], ['잔여 예상 비용', '¥32,000'], ['총 예상 비용', '¥50,000'], ['현재 수금·지급 차액', '¥28,000'], ['본인 예상 총시간 × 기준 시급', '60시간 × ¥300'], ['본인 시간 비용 반영 후 예상 이익', '¥12,000']],
    financeNote: '수금·지급 차액 = 수금 40,000 − 지급 12,000. 미지급금과 향후 비용을 아직 포함합니다. 본인 시간 비용은 다른 비용에 포함하지 않은 예시입니다.',
    videoTitle: '브랜드 메인 영상', videoSubtitle: '60초 · 16:9 / 9:16 · 콘티 확인 대기',
    videoDetails: [
      ['납품 규격', '가로·세로 버전별로 구도, 자막 안전 영역, 출력 규격을 확인합니다.'],
      ['현재 버전', '콘티 v3 확인 대기. v2는 보관하고 수정 내용을 기록합니다.'],
      ['확인할 사항', '제품 노출과 마지막 내레이션에 대한 고객 확인이 필요합니다.'],
      ['다음 행동', '의견 통합, 필수 장면 확정, 확인 담당자와 확인 시간 기록.']
    ],
    backList: '← 납품 목록으로', versionNote: '콘티 확정과 완성본 승인은 다릅니다. 현재 고객 승인: 미승인.',
    scope: '인터랙션 설계 시안입니다. 프로젝트, 날짜, 금액은 실제 업무 데이터가 아닌 가상 예시입니다.',
    parts: '재사용 컴포넌트', phase: '제작 진행, 고객 승인, 수금을 별도로 기록',
    addedTitle: '제안 채택 후 반영 규칙', addedNote: '할 일 2건과 제안 출처를 기록합니다. 프로젝트 단계, 승인 상태, 금액은 자동 변경하지 않습니다.'
  }
];

const COLORS = {paper:'#F5F2EB',panel:'#FFFDF9',ink:'#182626',muted:'#586766',line:'#DEDFD6',brand:'#A6462A',soft:'#E7EEE6',warn:'#FFF0DF',warnInk:'#855019'};
const PAGE_NAMES = LANGUAGES.map(l=>l.page);
const createdPages=[];
let ownedCollection=null;
const originalPage=figma.currentPage;

function rgb(hex){return {r:parseInt(hex.slice(1,3),16)/255,g:parseInt(hex.slice(3,5),16)/255,b:parseInt(hex.slice(5,7),16)/255};}
async function main(){
  if(figma.editorType!=='figma')throw new Error('请在 Figma Design 文件中运行。');
  const homePageNames=['05 首页线框 · 中文','06 홈 화면 와이어프레임 · 한국어'];
  if(!homePageNames.every(name=>figma.root.children.some(p=>p.name===name)))throw new Error('请先打开原来的制片工作台文件；应包含第 05、06 个中韩文首页页面。');
  const existing=figma.root.children.filter(p=>PAGE_NAMES.includes(p.name));
  if(existing.length===2){await figma.setCurrentPageAsync(existing[0]);figma.closePlugin('两个语言页面已经存在，已打开中文版，没有重复创建。');return;}
  if(existing.length)throw new Error('已有同名项目详情页，已停止以保留现有内容。请先检查该页面。');

  const available=await figma.listAvailableFontsAsync();
  const fonts={};
  for(const l of LANGUAGES){
    const reg=available.find(f=>f.fontName.family===l.family&&f.fontName.style==='Regular');
    const bold=available.find(f=>f.fontName.family===l.family&&f.fontName.style==='Bold');
    if(!reg||!bold)throw new Error('缺少字体 '+l.family+' 的 Regular 或 Bold，尚未创建页面。');
    fonts[l.lang]={regular:reg.fontName,bold:bold.fontName};
  }
  await Promise.all(Object.values(fonts).flatMap(f=>[figma.loadFontAsync(f.regular),figma.loadFontAsync(f.bold)]));

  const localColors=await figma.variables.getLocalVariablesAsync('COLOR');
  const vars={};
  for(const key of Object.keys(COLORS)){
    vars[key]=localColors.find(v=>!v.remote&&(v.name==='color/'+key||v.name==='project/'+key));
    if(!vars[key]){
      if(!ownedCollection)ownedCollection=figma.variables.createVariableCollection('Project detail / Light');
      const v=figma.variables.createVariable('project/'+key,ownedCollection,'COLOR');
      v.setValueForMode(ownedCollection.defaultModeId,rgb(COLORS[key]));
      v.scopes=['FRAME_FILL','SHAPE_FILL','TEXT_FILL','STROKE_COLOR'];vars[key]=v;
    }
  }
  function paint(key){return figma.variables.setBoundVariableForPaint({type:'SOLID',color:rgb(COLORS[key])},'color',vars[key]);}
  function text(parent,name,value,width,size=18,bold=false,tone='ink',font=fonts.ZH){
    const t=figma.createText();parent.appendChild(t);t.name=name;t.fontName=bold?font.bold:font.regular;
    t.fontSize=size;t.lineHeight={unit:'PERCENT',value:150};t.fills=[paint(tone)];t.characters=value;
    t.resize(width,Math.max(24,size*1.5));t.textAutoResize='HEIGHT';return t;
  }
  function frame(parent,name,width,dir='VERTICAL',gap=16,pad=0,fill=null){
    const f=figma.createFrame();parent.appendChild(f);f.name=name;f.layoutMode=dir;f.resize(width,100);
    f.layoutSizingHorizontal='FIXED';f.layoutSizingVertical='HUG';f.itemSpacing=gap;
    f.paddingLeft=f.paddingRight=f.paddingTop=f.paddingBottom=pad;f.fills=fill?[paint(fill)]:[];f.clipsContent=false;return f;
  }
  function panel(parent,name,width,dir='VERTICAL',gap=16,pad=24){const f=frame(parent,name,width,dir,gap,pad,'panel');f.cornerRadius=12;f.strokes=[paint('line')];f.strokeWeight=1;return f;}
  function component(page,name,width,dir='VERTICAL',gap=8,pad=0,fill=null){
    const c=figma.createComponent();page.appendChild(c);c.name=name;c.layoutMode=dir;c.resize(width,100);
    c.layoutSizingHorizontal='FIXED';c.layoutSizingVertical='HUG';c.itemSpacing=gap;c.paddingLeft=c.paddingRight=c.paddingTop=c.paddingBottom=pad;c.fills=fill?[paint(fill)]:[];c.clipsContent=false;return c;
  }
  function bindText(c,t,label){const key=c.addComponentProperty(label,'TEXT',t.characters);t.componentPropertyReferences={characters:key};return key;}
  function inst(parent,c,properties,name){const n=c.createInstance();parent.appendChild(n);n.name=name;n.setProperties(properties);return n;}
  const navigation=[];
  function link(node,target){
    let sourceFrame=node;
    while(sourceFrame.parent&&sourceFrame.parent.type!=='PAGE')sourceFrame=sourceFrame.parent;
    // An active tab already displays its destination. Figma rejects NAVIGATE to that same frame.
    if(sourceFrame.id===target.id)return;
    if(sourceFrame.type!=='FRAME'||sourceFrame.parent?.type!=='PAGE'||target.type!=='FRAME'||target.parent?.id!==sourceFrame.parent.id){
      throw new Error('页面跳转必须连接同一页面中的两个独立画面：'+node.name);
    }
    navigation.push({node,target});
  }

  for(const l of LANGUAGES){
    const p=figma.createPage();createdPages.push(p);p.name=l.page;await figma.setCurrentPageAsync(p);
    const font=fonts[l.lang];
    const button=component(p,'UI / '+l.lang+' / Button',248,'HORIZONTAL',0,12,'ink');button.cornerRadius=8;
    const buttonLabel=text(button,'Label',l.agentAction,224,16,true,'paper',font);const bp=bindText(button,buttonLabel,'Label');
    const tab=component(p,'UI / '+l.lang+' / Tab',208,'HORIZONTAL',0,12,'paper');tab.cornerRadius=8;
    const tabLabel=text(tab,'Label',l.tabs[0],184,17,true,'ink',font);const tp=bindText(tab,tabLabel,'Label');
    const delivery=component(p,'UI / '+l.lang+' / Delivery row',904,'HORIZONTAL',20,16,'panel');delivery.cornerRadius=8;
    const dl=frame(delivery,'Title and specification',588,'VERTICAL',4);const dr=frame(delivery,'Status and acceptance',264,'VERTICAL',4);
    const dp={name:bindText(delivery,text(dl,'Title',l.videos[0][0],588,21,true,'ink',font),'Title'),spec:bindText(delivery,text(dl,'Specification',l.videos[0][1],588,16,false,'muted',font),'Specification'),status:bindText(delivery,text(dr,'Status',l.videos[0][2],264,16,true,'brand',font),'Status'),accept:bindText(delivery,text(dr,'Acceptance',l.unaccepted,264,14,false,'muted',font),'Acceptance')};
    const task=component(p,'UI / '+l.lang+' / Task row',904,'HORIZONTAL',16,16,'panel');task.cornerRadius=8;
    text(task,'Checkbox','☐',28,22,false,'muted',font);const tc=frame(task,'Task content',828,'VERTICAL',4);
    const taskp={title:bindText(task,text(tc,'Title',l.tasks[0][0],828,20,true,'ink',font),'Title'),meta:bindText(task,text(tc,'Metadata',l.tasks[0][1],828,16,false,'muted',font),'Metadata')};
    const metric=component(p,'UI / '+l.lang+' / Metric',464,'VERTICAL',8,24,'panel');metric.cornerRadius=12;metric.strokes=[paint('line')];
    const mp={title:bindText(metric,text(metric,'Title',l.financeCards[0][0],416,16,false,'muted',font),'Title'),value:bindText(metric,text(metric,'Value','¥30,000',416,34,true,'ink',font),'Value'),context:bindText(metric,text(metric,'Context',l.financeCards[0][2],416,15,false,'muted',font),'Context')};
    const ledger=component(p,'UI / '+l.lang+' / Ledger row',904,'HORIZONTAL',24,16,'panel');
    const lp={label:bindText(ledger,text(ledger,'Label',l.ledger[0][0],530,17,false,'muted',font),'Label'),value:bindText(ledger,text(ledger,'Value',l.ledger[0][1],318,18,true,'ink',font),'Value')};
    const parts=[button,tab,delivery,task,metric,ledger];parts.forEach((n,i)=>{n.x=3200;n.y=i*210;});
    const roots=[],tabs=[],agentButtons=[],backButtons=[];

    for(let screen=0;screen<4;screen++){
      const root=frame(p,l.lang+' / '+l.screenNames[screen],1440,'VERTICAL',26,40,'paper');root.cornerRadius=16;
      root.x=(screen%2)*1560;root.y=Math.floor(screen/2)*1440;roots.push(root);
      const chrome=frame(root,'Application header',1360,'HORIZONTAL',32,0);
      text(chrome,'Brand',l.studio,820,18,true,'ink',font);text(chrome,'Demo label',l.demo,508,14,false,'muted',font);
      const heading=frame(root,'Project header',1360,'VERTICAL',8);
      text(heading,'Project title',l.project,1360,42,true,'ink',font);
      text(heading,'Project scope',l.subtitle,1360,18,false,'muted',font);
      text(heading,'Project stage',l.status,1360,16,true,'brand',font);
      const milestones=frame(root,'Milestones',1360,'HORIZONTAL',32,0);
      l.milestones.forEach((m,i)=>{const f=frame(milestones,'Milestone '+(i+1),432,'VERTICAL',4);text(f,'Label',m[0],432,15,false,'muted',font);text(f,'Date',m[1],432,24,true,'ink',font);});
      const body=frame(root,'Content with agent',1360,'HORIZONTAL',24,0);
      const content=frame(body,'Project content',952,'VERTICAL',18);
      const nav=frame(content,'Project tabs',952,'HORIZONTAL',16);
      tabs[screen]=l.tabs.map((label,i)=>{const n=inst(nav,tab,{[tp]:label},'Tab / '+label);if(i===(screen===3?0:screen))n.fills=[paint('soft')];return n;});
      if(screen===0){
        text(content,'Section title',l.listTitle,952,26,true,'ink',font);text(content,'Acceptance count',l.acceptance,952,16,false,'muted',font);
        const list=panel(content,'Delivery list',952,'VERTICAL',8,24);
        l.videos.forEach((v,i)=>{const n=inst(list,delivery,{[dp.name]:v[0],[dp.spec]:v[1],[dp.status]:v[2],[dp.accept]:l.unaccepted},'Delivery / '+v[0]);if(i===0)backButtons.push({node:n,target:3});});
        text(content,'Delivery note',l.listNote,952,16,false,'muted',font);
      }else if(screen===1){
        text(content,'Section title',l.taskTitle,952,26,true,'ink',font);text(content,'Task count',l.taskCount,952,16,false,'muted',font);
        const list=panel(content,'Next tasks',952,'VERTICAL',12,24);
        l.tasks.forEach(v=>inst(list,task,{[taskp.title]:v[0],[taskp.meta]:v[1]},'Task / '+v[0]));
        text(content,'Completion rules',l.taskNote,952,16,false,'muted',font);
        const rule=panel(content,'Confirmed action rules',952,'VERTICAL',10,24);text(rule,'Title',l.addedTitle,904,22,true,'ink',font);text(rule,'Description',l.addedNote,904,18,false,'muted',font);
      }else if(screen===2){
        text(content,'Section title',l.financeTitle,952,26,true,'ink',font);text(content,'Currency and basis',l.financeUnit,952,16,false,'muted',font);
        const stats=frame(content,'Financial overview',952,'HORIZONTAL',24);
        l.financeCards.forEach(v=>inst(stats,metric,{[mp.title]:v[0],[mp.value]:v[1],[mp.context]:v[2]},'Metric / '+v[0]));
        const list=panel(content,'Financial ledger',952,'VERTICAL',0,24);
        l.ledger.forEach(v=>inst(list,ledger,{[lp.label]:v[0],[lp.value]:v[1]},'Ledger / '+v[0]));
        text(content,'Accounting explanation',l.financeNote,952,16,false,'muted',font);
      }else{
        const back=inst(content,button,{[bp]:l.backList},'Back to delivery list');backButtons.push({node:back,target:0});
        text(content,'Video title',l.videoTitle,952,30,true,'ink',font);text(content,'Video specification',l.videoSubtitle,952,18,false,'brand',font);
        const list=panel(content,'Video details',952,'VERTICAL',24,24);
        l.videoDetails.forEach(v=>{const detail=frame(list,v[0],904,'VERTICAL',6);text(detail,'Label',v[0],904,19,true,'ink',font);text(detail,'Description',v[1],904,18,false,'muted',font);});
        text(content,'Version and approval',l.versionNote,952,16,false,'muted',font);
      }
      const side=panel(body,'Production agent',384,'VERTICAL',18,24);
      text(side,'Eyebrow',l.agent,336,16,true,'brand',font);text(side,'Title',l.agentTitle,336,25,true,'ink',font);text(side,'Context',l.agentBody,336,18,false,'muted',font);
      const action=inst(side,button,{[bp]:l.agentAction},'Generate preparation suggestions');agentButtons.push(action);
      text(side,'Demo disclosure',l.agentHint,336,14,false,'muted',font);
      if(screen===1){
        text(side,'Suggestions title',l.planTitle,336,22,true,'ink',font);
        l.planLines.forEach((v,i)=>text(side,'Suggestion '+(i+1),(i+1)+'. '+v,336,18,false,'ink',font));
        text(side,'Confirmation rule',l.planNote,336,16,false,'muted',font);
        inst(side,button,{[bp]:l.confirm},'Confirm proposed tasks / visual state');
      }
      text(root,'Data disclosure',l.scope,1360,15,false,'muted',font);
    }
    const nextRowY=Math.max(roots[0].height,roots[1].height)+120;
    roots[2].y=nextRowY;roots[3].y=nextRowY;
    tabs.forEach(row=>row.forEach((n,i)=>link(n,roots[i])));agentButtons.forEach(n=>link(n,roots[1]));backButtons.forEach(v=>link(v.node,roots[v.target]));
    p.flowStartingPoints=[{nodeId:roots[0].id,name:l.lang+' / Project details'}];
  }
  for(const {node,target} of navigation)await node.setReactionsAsync([{trigger:{type:'ON_CLICK'},actions:[{type:'NODE',destinationId:target.id,navigation:'NAVIGATE',transition:null,preserveScrollPosition:false}]}]);
  await figma.setCurrentPageAsync(createdPages[0]);
  const views=createdPages[0].children.filter(n=>n.type==='FRAME');figma.currentPage.selection=[views[0]];figma.viewport.scrollAndZoomIntoView([views[0]]);
  console.log('Created project detail pages:',createdPages.map(p=>({id:p.id,name:p.name})));figma.closePlugin('已新增中文、韩文两个页面，每页 4 个可编辑画面；原首页未改动。');
}
main().catch(async error=>{
  if(!originalPage.removed)await figma.setCurrentPageAsync(originalPage);
  createdPages.forEach(p=>{if(!p.removed)p.remove();});
  if(ownedCollection)ownedCollection.remove();
  console.error(error);figma.closePlugin('未完成导入：'+String(error.message||error));
});
