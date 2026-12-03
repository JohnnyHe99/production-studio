// Added to the existing local import plugin. Native Figma layers; no network requests.
const NEW_PROJECT_COPY = [
  {
    lang:'ZH', page:'09 新建项目流程 · 中文', family:'Noto Sans SC', detailPage:'07 项目详情 · 中文',
    studio:'STUDIO / 制片工作台', demo:'流程原型 · 示例填写 · 尚未连接 AI 或保存数据',
    steps:['01 填写需求','02 核对整理结果','03 确认创建'],
    screenNames:['01 填写项目需求','02 助手整理与待确认','03 确认创建','04 创建后的项目','05 助手不可用时'],
    titles:['从一份需求，开始一个项目','先核对，再推进','确认后，建立项目','新项目已建立','需求保留，可以手动继续'],
    subtitles:['先填项目名称和客户需求，其他信息可以稍后补齐。','区分客户提出的要求、还缺的信息和助手建议。','这份清单决定创建哪些交付项和任务。','创建成功状态演示；实际数据保存将在网页版实现。','异常流程演示；不会替你猜测缺失内容。'],
    nameLabel:'项目名称 · 必填', name:'护肤新品短视频', clientLabel:'客户 / 品牌 · 选填', client:'示例护肤品牌',
    briefLabel:'粘贴客户需求 · 必填',
    brief:'想拍 1 条 30 秒主片、2 条 15 秒预热片，全部为 9:16，用于小红书。希望 2026/12/18 看首版，12/20 交付。预算上限人民币 20,000 元，税费口径未定。拍摄日期、最终报价和付款安排还没确认。',
    refsLabel:'参考链接 · 选填', refs:'尚未添加，可粘贴小红书原文链接',
    inputHint:'已有 Brief 或聊天记录时，先粘贴相关文字；保留客户原话，方便之后核对。',
    required:'只需项目名称和一段需求即可开始。未知的日期、金额、规格留作待确认。',
    inputSideTitle:'你提供需求，助手先整理',
    inputSideBody:'提取视频数量和规格，检查时间与费用信息，再列出需要你确认的事项。',
    inputSideNote:'本示例的按钮用于切换预设画面；输入、上传和自动分析待开发。',
    nextReview:'让助手整理需求', manual:'先手动核对', backInput:'返回修改需求', nextConfirm:'核对后继续', backReview:'返回核对结果', create:'确认创建项目', retry:'重新整理', newAnother:'体验另一个新项目',
    sourceTitle:'客户提出的交付需求', sourceHint:'来源：上一步粘贴的客户原话。规格仍需在方案或合同中确认。',
    deliverables:[['主片','1 条 · 30 秒 · 9:16 · 小红书'],['预热片 A','1 条 · 15 秒 · 9:16 · 小红书'],['预热片 B','1 条 · 15 秒 · 9:16 · 小红书']],
    dates:[['客户期望首版','2026/12/18'],['客户期望交付','2026/12/20']],
    dateNote:'这是客户期望日期，尚未完成可行性确认。拍摄日仍待定。',
    pendingTitle:'还有 4 件事需要确认',
    pending:[['拍摄日','需要结合场地、人员和器材确定。'],['最终报价与税费口径','客户预算上限不等于已确认报价。'],['客户审核人及反馈时限','明确谁确认，以及何时给出合并反馈。'],['付款节点和修改轮次','把收款条件与包含的修改范围说清楚。']],
    evidence:'原始需求保留在项目里。助手建议和客户要求分别标注。',
    budgetTitle:'先把金额的含义分清', budget:[['客户预算上限','人民币 20,000 · 税费口径待确认'],['已确认合同金额','待确认'],['制作成本预算','待估算'],['预计利润','暂不计算']],
    budgetNote:'报价和成本没有确认时，利润显示为空；不把未知金额记成 0。',
    tasksTitle:'建议加入的首批任务',
    tasks:[['确认报价、税费与付款节点','建议优先处理 · 截止时间由你安排'],['确定拍摄日、场地和器材','核对是否能满足首版与交付日期'],['确认审核人、反馈时限和修改轮次','减少多头反馈和范围不清的返工']],
    taskOrigin:'来源：根据待确认事项生成的建议。点击“确认创建”后，按本清单加入待办。',
    summaryTitle:'创建内容预览', summary:[['项目','护肤新品短视频'],['交付项','3 条视频 · 均待方案确认'],['首批任务','3 项 · 未完成'],['初始阶段','需求待确认']],
    confirmSideTitle:'信息没齐，也能先建项目', confirmSideBody:'4 项待确认内容会保留。创建项目不代表客户已批准方案，也不代表已经签约或收款。',
    confirmNote:'你确认的是录入内容。客户审批、报价承诺、款项到账以后分别记录。',
    successTitle:'从第一件事开始推进', successNote:'项目和交付项已进入“需求待确认”阶段。这里展示的是创建后的样例状态。',
    successTasks:'新项目待办 · 3 项', sourceSaved:'原始需求、交付规格、待确认事项与建议来源一并保留。',
    failTitle:'暂时无法自动整理', failBody:'可以返回填写页，继续手动核对；恢复后再让助手整理。不会因为一次整理失败而丢弃已填写的需求。',
    failNote:'此画面是异常状态的预设演示，没有发生真实 API 请求。',
    footer:'设计原型 · 内容为匿名示例 · 字段输入与保存待开发 · 小红书链接仅在实际核验后标注为可用',
    flowNormal:'中文 / 新建项目主流程', flowFailure:'中文 / 助手不可用时', stateLabel:'待方案确认',
    checklistNote:'下一阶段：进入项目执行，逐项补齐信息；不自动替你对客户做承诺。'
  },
  {
    lang:'KR', page:'10 새 프로젝트 흐름 · 한국어', family:'Noto Sans KR', detailPage:'08 프로젝트 상세 · 한국어',
    studio:'STUDIO / 제작 작업실', demo:'흐름 시안 · 가상 입력 · AI 및 데이터 저장 미연결',
    steps:['01 요구사항 입력','02 정리 결과 확인','03 생성 확인'],
    screenNames:['01 프로젝트 요구사항 입력','02 정리 결과와 확인할 사항','03 프로젝트 생성 확인','04 생성 후 프로젝트','05 에이전트 이용 불가'],
    titles:['하나의 요청에서 프로젝트를 시작합니다','먼저 확인하고, 다음 단계로','확인한 내용으로 프로젝트 생성','새 프로젝트가 만들어졌습니다','입력한 내용을 유지하고 직접 진행'],
    subtitles:['프로젝트명과 고객 요청부터 입력합니다. 나머지는 나중에 보완할 수 있습니다.','고객 요청, 부족한 정보, 에이전트 제안을 구분합니다.','이 목록을 기준으로 납품 항목과 할 일을 만듭니다.','생성 완료 상태의 시연입니다. 실제 저장은 웹 앱에서 구현합니다.','예외 상황 시연입니다. 누락된 정보를 임의로 채우지 않습니다.'],
    nameLabel:'프로젝트명 · 필수', name:'스킨케어 신제품 숏폼', clientLabel:'고객 / 브랜드 · 선택', client:'가상 스킨케어 브랜드',
    briefLabel:'고객 요청 붙여넣기 · 필수',
    brief:'30초 메인 영상 1편과 15초 티저 2편을 원합니다. 모두 9:16이며 샤오홍슈에 게시합니다. 2026/12/18에 초안을 보고 12/20에 납품받고 싶습니다. 예산 상한은 위안화 20,000이며 세금 기준은 미정입니다. 촬영일, 최종 견적, 지급 일정은 아직 확정하지 않았습니다.',
    refsLabel:'참고 링크 · 선택', refs:'미등록. 샤오홍슈 원문 링크를 붙여넣을 수 있습니다.',
    inputHint:'브리프나 대화 기록이 있으면 관련 문장을 먼저 붙여넣습니다. 원문을 남겨 나중에 확인합니다.',
    required:'프로젝트명과 요청 내용만으로 시작할 수 있습니다. 모르는 일정, 금액, 규격은 확인 대기로 둡니다.',
    inputSideTitle:'요구사항을 주면, 에이전트가 정리',
    inputSideBody:'영상 수와 규격을 추출하고 일정 및 비용 정보를 점검한 뒤, 확인이 필요한 사항을 제안합니다.',
    inputSideNote:'버튼은 미리 구성된 화면을 전환합니다. 입력, 업로드, 자동 분석은 추후 구현합니다.',
    nextReview:'에이전트로 요청 정리', manual:'직접 내용 확인', backInput:'요구사항 수정으로', nextConfirm:'확인 후 계속', backReview:'정리 결과로 돌아가기', create:'확인 후 프로젝트 생성', retry:'다시 정리', newAnother:'새 프로젝트 다시 체험',
    sourceTitle:'고객이 요청한 납품 항목', sourceHint:'출처: 앞 단계에 붙여넣은 고객 원문. 규격은 기획안 또는 계약에서 확정해야 합니다.',
    deliverables:[['메인 영상','1편 · 30초 · 9:16 · 샤오홍슈'],['티저 A','1편 · 15초 · 9:16 · 샤오홍슈'],['티저 B','1편 · 15초 · 9:16 · 샤오홍슈']],
    dates:[['고객 희망 초안일','2026/12/18'],['고객 희망 납품일','2026/12/20']],
    dateNote:'고객이 희망하는 일정이며 실행 가능 여부는 미확인입니다. 촬영일도 미정입니다.',
    pendingTitle:'추가 확인이 필요한 4가지',
    pending:[['촬영일','장소, 인력, 장비를 고려해 결정합니다.'],['최종 견적 및 세금 기준','고객의 예산 상한과 확정 견적은 다릅니다.'],['고객 검토 담당자와 피드백 기한','누가 확인하며 언제 통합 의견을 주는지 정합니다.'],['지급 일정 및 수정 횟수','수금 조건과 포함된 수정 범위를 명시합니다.']],
    evidence:'고객 원문을 프로젝트에 보관합니다. 에이전트 제안과 고객 요청을 각각 표시합니다.',
    budgetTitle:'금액의 의미부터 구분합니다', budget:[['고객 예산 상한','위안화 20,000 · 세금 기준 미확정'],['확정 계약 금액','확인 대기'],['제작 비용 예산','산정 예정'],['예상 이익','아직 계산하지 않음']],
    budgetNote:'견적과 비용이 미확정이면 이익을 비워 둡니다. 모르는 금액을 0으로 기록하지 않습니다.',
    tasksTitle:'처음 추가할 업무 제안',
    tasks:[['견적, 세금 기준, 지급 일정 확정','우선 처리 제안 · 마감은 직접 지정'],['촬영일, 장소, 장비 확정','초안 및 납품 일정의 실행 가능 여부 확인'],['검토 담당자, 피드백 기한, 수정 횟수 확정','여러 경로의 피드백과 불명확한 범위로 인한 재작업 방지']],
    taskOrigin:'출처: 확인 대기 사항에서 도출한 제안. 생성 확인 시 이 목록을 할 일에 추가합니다.',
    summaryTitle:'생성할 내용 미리보기', summary:[['프로젝트','스킨케어 신제품 숏폼'],['납품 항목','영상 3편 · 모두 기획 확인 대기'],['첫 업무 목록','미완료 3건'],['시작 단계','요구사항 확인 대기']],
    confirmSideTitle:'정보가 덜 모여도 먼저 생성', confirmSideBody:'확인 대기 4건을 유지합니다. 프로젝트 생성이 고객의 기획 승인, 계약 체결, 수금을 의미하지 않습니다.',
    confirmNote:'여기서는 입력 내용을 확인합니다. 고객 승인, 견적 확약, 입금은 이후에 각각 기록합니다.',
    successTitle:'첫 번째 할 일부터 진행합니다', successNote:'프로젝트와 납품 항목은 요구사항 확인 단계에서 시작합니다. 생성 후 상태의 가상 예시입니다.',
    successTasks:'새 프로젝트 할 일 · 3건', sourceSaved:'고객 원문, 납품 규격, 확인 대기 사항, 제안 출처를 함께 보관합니다.',
    failTitle:'지금은 자동 정리가 어렵습니다', failBody:'입력 화면으로 돌아가 직접 확인할 수 있습니다. 복구 후 에이전트로 다시 정리합니다. 한 번의 정리 실패로 입력 내용을 버리지 않습니다.',
    failNote:'미리 구성한 예외 상태 시연입니다. 실제 API 요청은 발생하지 않았습니다.',
    footer:'설계 시안 · 가상 데이터 · 입력 및 저장은 추후 구현 · 샤오홍슈 링크는 실제 확인 후 사용 가능 표시',
    flowNormal:'한국어 / 새 프로젝트 기본 흐름', flowFailure:'한국어 / 에이전트 이용 불가', stateLabel:'기획 확인 대기',
    checklistNote:'다음 단계에서 프로젝트를 진행하며 정보를 보완합니다. 고객에게 자동으로 약속하지 않습니다.'
  }
];

async function createNewProjectFlow(){
  const newNames=NEW_PROJECT_COPY.map(l=>l.page);
  const existing=figma.root.children.filter(p=>newNames.includes(p.name));
  const entryPage=figma.currentPage;
  const added=[];
  let ownCollection=null;
  if(existing.length===2){
    const first=existing.find(p=>p.name===newNames[0]);await figma.setCurrentPageAsync(first);
    const view=first.children.find(n=>n.type==='FRAME');if(view)figma.viewport.scrollAndZoomIntoView([view]);
    figma.closePlugin('中韩文新建项目流程已存在，已打开中文页，没有重复创建。');return;
  }
  if(existing.length)throw new Error('已有同名新建项目页面，已停止以保留你的修改。');
  try{
    const available=await figma.listAvailableFontsAsync();
    const fonts={};
    for(const l of NEW_PROJECT_COPY){
      const regular=available.find(f=>f.fontName.family===l.family&&f.fontName.style==='Regular');
      const bold=available.find(f=>f.fontName.family===l.family&&f.fontName.style==='Bold');
      if(!regular||!bold)throw new Error('缺少字体 '+l.family+' 的 Regular 或 Bold。');
      fonts[l.lang]={regular:regular.fontName,bold:bold.fontName};
    }
    await Promise.all(Object.values(fonts).flatMap(f=>[figma.loadFontAsync(f.regular),figma.loadFontAsync(f.bold)]));
    const local=await figma.variables.getLocalVariablesAsync('COLOR');const vars={};
    for(const key of Object.keys(COLORS)){
      vars[key]=local.find(v=>!v.remote&&(v.name==='color/'+key||v.name==='project/'+key));
      if(!vars[key]){
        if(!ownCollection)ownCollection=figma.variables.createVariableCollection('New project / Light');
        const v=figma.variables.createVariable('project/'+key,ownCollection,'COLOR');
        v.setValueForMode(ownCollection.defaultModeId,rgb(COLORS[key]));v.scopes=['FRAME_FILL','SHAPE_FILL','TEXT_FILL','STROKE_COLOR'];vars[key]=v;
      }
    }
    const paint=key=>figma.variables.setBoundVariableForPaint({type:'SOLID',color:rgb(COLORS[key])},'color',vars[key]);
    const routes=[];
    const connect=(source,target)=>{
      let root=source;while(root.parent&&root.parent.type!=='PAGE')root=root.parent;
      if(root.id===target.id)return;
      if(root.type!=='FRAME'||root.parent?.type!=='PAGE'||target.type!=='FRAME'||target.parent?.id!==root.parent.id)throw new Error('新建项目跳转目标必须是同页的独立画面。');
      routes.push({source,target});
    };
    for(const l of NEW_PROJECT_COPY){
      const reference=figma.root.children.find(p=>p.name===l.detailPage);
      if(reference)await reference.loadAsync();
      const sharedButton=reference?.children.find(n=>n.type==='COMPONENT'&&n.name==='UI / '+l.lang+' / Button');
      const p=figma.createPage();added.push(p);p.name=l.page;await figma.setCurrentPageAsync(p);
      const font=fonts[l.lang];
      const text=(parent,name,value,width,size=18,bold=false,tone='ink')=>{
        const t=figma.createText();parent.appendChild(t);t.name=name;t.fontName=bold?font.bold:font.regular;
        t.fontSize=size;t.lineHeight={unit:'PERCENT',value:150};t.fills=[paint(tone)];t.characters=value;
        t.resize(width,Math.max(size*1.5,24));t.textAutoResize='HEIGHT';return t;
      };
      const box=(parent,name,width,dir='VERTICAL',gap=16,pad=0,fill=null,isComponent=false)=>{
        const f=isComponent?figma.createComponent():figma.createFrame();parent.appendChild(f);f.name=name;f.layoutMode=dir;f.resize(width,100);
        f.layoutSizingHorizontal='FIXED';f.layoutSizingVertical='HUG';f.itemSpacing=gap;f.paddingLeft=f.paddingRight=f.paddingTop=f.paddingBottom=pad;
        f.fills=fill?[paint(fill)]:[];f.clipsContent=false;return f;
      };
      const panel=(parent,name,width=872,fill='panel')=>{
        const f=box(parent,name,width,'VERTICAL',18,24,fill);f.cornerRadius=12;f.strokes=[paint('line')];return f;
      };
      const property=(c,t,key)=>{const id=c.addComponentProperty(key,'TEXT',t.characters);t.componentPropertyReferences={characters:id};return id;};
      const mainParts=[];
      const makePart=(name,width,fill='panel',pad=16)=>{const c=box(p,'New project / '+l.lang+' / '+name,width,'VERTICAL',8,pad,fill,true);c.cornerRadius=8;mainParts.push(c);return c;};
      const field=makePart('Field',824);field.strokes=[paint('line')];
      const fp={label:property(field,text(field,'Label',l.nameLabel,792,15,true,'muted'),'Label'),value:property(field,text(field,'Value',l.name,792,20),'Value')};
      const item=makePart('Information item',824,'paper');
      const ip={title:property(item,text(item,'Title',l.deliverables[0][0],792,19,true),'Title'),body:property(item,text(item,'Description',l.deliverables[0][1],792,17,false,'muted'),'Description')};
      const note=makePart('Side item',416,'paper');
      const np={title:property(note,text(note,'Title',l.pending[0][0],384,17,true),'Title'),body:property(note,text(note,'Description',l.pending[0][1],384,16,false,'muted'),'Description')};
      const step=makePart('Step',432,'panel');step.strokes=[paint('line')];
      const sp=property(step,text(step,'Label',l.steps[0],400,18,true),'Label');
      let button=sharedButton;
      let bp=button&&Object.keys(button.componentPropertyDefinitions).find(k=>k.split('#')[0]==='Label');
      if(!button||!bp){button=makePart('Button',248,'ink',12);bp=property(button,text(button,'Label',l.nextReview,224,16,true,'paper'),'Label');}
      const instance=(parent,c,props,name)=>{const n=c.createInstance();parent.appendChild(n);n.name=name;n.setProperties(props);return n;};
      const fieldRow=(parent,label,value)=>instance(parent,field,{[fp.label]:label,[fp.value]:value},label);
      const row=(parent,pair)=>instance(parent,item,{[ip.title]:pair[0],[ip.body]:pair[1]},pair[0]);
      const sideRow=(parent,pair)=>instance(parent,note,{[np.title]:pair[0],[np.body]:pair[1]},pair[0]);
      const buttonRow=(parent,label,secondary=false)=>{
        const n=instance(parent,button,{[bp]:label},label);
        if(secondary){n.fills=[paint('panel')];n.strokes=[paint('line')];n.findAll(x=>x.type==='TEXT').forEach(t=>{t.fills=[paint('ink')];});}
        return n;
      };
      const roots=[],links=[],stepRows=[];
      for(let screen=0;screen<5;screen++){
        const root=box(p,l.lang+' / '+l.screenNames[screen],1440,'VERTICAL',24,40,'paper');root.cornerRadius=16;roots.push(root);
        const masthead=box(root,'Application header',1360,'HORIZONTAL',32);
        text(masthead,'Studio',l.studio,640,18,true);text(masthead,'Prototype scope',l.demo,688,14,false,'muted');
        const head=box(root,'Heading',1360,'VERTICAL',8);text(head,'Title',l.titles[screen],1360,40,true);text(head,'Subtitle',l.subtitles[screen],1360,18,false,'muted');
        const steps=box(root,'Step navigation',1360,'HORIZONTAL',32);
        stepRows[screen]=l.steps.map((value,i)=>{const s=instance(steps,step,{[sp]:value},value);if(i===Math.min(screen,2)&&screen<4)s.fills=[paint('soft')];return s;});
        const body=box(root,'Main and guidance',1360,'HORIZONTAL',24);
        const main=box(body,'Main content',872,'VERTICAL',18);const side=panel(body,'Guidance',464);
        if(screen===0){
          const form=panel(main,'Project requirement form');
          fieldRow(form,l.nameLabel,l.name);fieldRow(form,l.clientLabel,l.client);fieldRow(form,l.briefLabel,l.brief);fieldRow(form,l.refsLabel,l.refs);
          text(form,'Source hint',l.inputHint,824,16,false,'muted');
          const actions=box(main,'Actions',872,'HORIZONTAL',16);links.push([buttonRow(actions,l.nextReview),1],[buttonRow(actions,l.manual,true),2]);
          text(main,'Required input rule',l.required,872,16,false,'muted');
          text(side,'Title',l.inputSideTitle,416,25,true);text(side,'Body',l.inputSideBody,416,18,false,'muted');
          sideRow(side,[l.budgetTitle,l.budgetNote]);text(side,'Prototype limits',l.inputSideNote,416,15,false,'muted');
        }else if(screen===1){
          const list=panel(main,'Deliverables from source');text(list,'Title',l.sourceTitle,824,25,true);text(list,'Evidence',l.sourceHint,824,16,false,'muted');l.deliverables.forEach(v=>row(list,v));
          const dates=panel(main,'Requested milestones');l.dates.forEach(v=>row(dates,v));text(dates,'Date qualification',l.dateNote,824,16,false,'brand');
          text(main,'Source preservation',l.evidence,872,16,false,'muted');
          const actions=box(main,'Actions',872,'HORIZONTAL',16);links.push([buttonRow(actions,l.nextConfirm),2],[buttonRow(actions,l.backInput,true),0]);
          text(side,'Title',l.pendingTitle,416,25,true);l.pending.forEach(v=>sideRow(side,v));
        }else if(screen===2){
          const overview=panel(main,'Creation summary');text(overview,'Title',l.summaryTitle,824,25,true);l.summary.forEach(v=>row(overview,v));
          const tasks=panel(main,'Tasks to include');text(tasks,'Title',l.tasksTitle,824,25,true);l.tasks.forEach(v=>row(tasks,v));text(tasks,'Task provenance',l.taskOrigin,824,16,false,'muted');
          text(main,'Confirmation scope',l.confirmNote,872,16,false,'brand');
          const actions=box(main,'Actions',872,'HORIZONTAL',16);links.push([buttonRow(actions,l.create),3],[buttonRow(actions,l.backReview,true),1]);
          text(side,'Title',l.budgetTitle,416,25,true);l.budget.forEach(v=>sideRow(side,v));text(side,'Budget rule',l.budgetNote,416,16,false,'brand');
          text(side,'Unknown fields title',l.confirmSideTitle,416,22,true);text(side,'Unknown fields body',l.confirmSideBody,416,16,false,'muted');
        }else if(screen===3){
          const project=panel(main,'Created project summary');text(project,'Project name',l.name,824,30,true);text(project,'Initial state',l.summary[3][1],824,18,true,'brand');text(project,'Result note',l.successNote,824,16,false,'muted');
          l.deliverables.forEach(v=>row(project,[v[0],v[1]+' · '+l.stateLabel]));
          const next=panel(main,'Created tasks');text(next,'Title',l.successTasks,824,25,true);l.tasks.forEach(v=>row(next,v));
          text(main,'Stored source',l.sourceSaved,872,16,false,'muted');links.push([buttonRow(main,l.newAnother,true),0]);
          text(side,'Title',l.successTitle,416,25,true);sideRow(side,l.tasks[0]);text(side,'What happens next',l.checklistNote,416,18,false,'muted');
          text(side,'Unresolved title',l.pendingTitle,416,22,true);l.pending.forEach(v=>sideRow(side,v));
        }else{
          const error=panel(main,'Recoverable assistance failure');text(error,'Title',l.failTitle,824,28,true);text(error,'Recovery guidance',l.failBody,824,20,false,'muted');
          fieldRow(error,l.briefLabel,l.brief);text(error,'Demonstration note',l.failNote,824,15,false,'muted');
          const actions=box(main,'Recovery actions',872,'HORIZONTAL',16);links.push([buttonRow(actions,l.manual),0],[buttonRow(actions,l.retry,true),1]);
          text(side,'Title',l.required,416,23,true);text(side,'Guidance',l.inputSideBody,416,18,false,'muted');
        }
        text(root,'Scope and data note',l.footer,1360,14,false,'muted');
      }
      for(let i=0,y=0;i<mainParts.length;i++){const c=mainParts[i];c.x=3200;c.y=y;y+=c.height+72;}
      let y=0;for(let r=0;r<3;r++){const group=roots.slice(r*2,r*2+2);group.forEach((f,i)=>{f.x=i*1560;f.y=y;});y+=Math.max(...group.map(f=>f.height))+120;}
      stepRows.forEach(nodes=>nodes.forEach((n,i)=>connect(n,roots[i])));links.forEach(([n,i])=>connect(n,roots[i]));
      p.flowStartingPoints=[{nodeId:roots[0].id,name:l.flowNormal},{nodeId:roots[4].id,name:l.flowFailure}];
      // Check the constructed document before applying navigation.
      if(roots.length!==5||roots.some(f=>f.parent.id!==p.id))throw new Error('新建项目画面结构检查失败。');
      for(const root of roots){
        const texts=root.findAll(n=>n.type==='TEXT');
        if(!texts.length||texts.some(t=>t.fontName.family!==l.family))throw new Error('新建项目文字或字体检查失败。');
        if(l.lang==='KR'&&texts.some(t=>/[\u3400-\u9FFF]/.test(t.characters)))throw new Error('韩文画面混入中文正文。');
      }
    }
    for(const {source,target} of routes)await source.setReactionsAsync([{trigger:{type:'ON_CLICK'},actions:[{type:'NODE',destinationId:target.id,navigation:'NAVIGATE',transition:null,preserveScrollPosition:false}]}]);
    await figma.setCurrentPageAsync(added[0]);const first=added[0].children.find(n=>n.type==='FRAME');figma.currentPage.selection=[first];figma.viewport.scrollAndZoomIntoView([first]);
    console.log('New project flow:',added.map(p=>({id:p.id,name:p.name})),{routes:routes.length});
    figma.closePlugin('已新增 09 中文、10 韩文新建项目流程：每种语言 4 个主流程画面和 1 个异常画面。');
  }catch(error){
    if(!entryPage.removed)await figma.setCurrentPageAsync(entryPage);
    added.forEach(p=>{if(!p.removed)p.remove();});if(ownCollection)ownCollection.remove();throw error;
  }
}
