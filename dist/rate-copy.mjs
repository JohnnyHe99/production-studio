export const rateText={
 zh:{
  title:'历史单价库',intro:'查找以前报过的价格，比较同一项费用在不同版本里的变化。',back:'返回报价管理',picker:'引用历史单价',
  privacy:'仅在当前浏览器读取和保存。原表、单价库不会发送给 AI。项目备份不含单价库，请单独备份。',
  import:'导入 Excel',manual:'手动新增',manage:'管理来源与备份',backup:'备份单价库',restore:'恢复单价库',remove:'删除',removeFile:'移除来源',
  sure:'确定移除所选历史记录吗？已经引用到报价的副本会保留。',undo:'取消',close:'关闭',save:'保存单价',
  browse:'单价明细',source:'来源',sources:'来源数',items:'费用项',changed:'版本价差',reference:'备选单价',quoted:'已计入原报价',package:'整包价',
  review:'核对导入记录',selected:'已选',all:'全部',pickAll:'选中筛选结果',pickNone:'取消筛选结果',commit:'确认入库',written:'新增记录',kept:'跳过重复记录',
  unitNote:'单位和制作环节为建议，引用时请核对。备选单价在原表的合计为空或为零，整包价按一次计费。',
  merge:'同版式按项目、类别和行号对照，请核对两行是否为同项。各版本独立保留。',
  supported:'选择一份或多份 .xls / .xlsx 报价单。支持含明细、单价和韩元或人民币表头的制作报价表，每份不超过 32 MB。',
  exclude:'已排除公式单价、比例费用等',confidential:'只保存选中条目、来源别名、工作表和行号等索引。请检查条目名称中的客户信息。',
  alias:'来源别名',date:'报价日期（选填）',at:'入库',row:'行',total:'记录',filtered:'符合筛选',preview:'待导入',known:'已入库',currency:'币种',section:'全部类别',anySource:'所有来源',
  search:'搜索明细或来源',filter:'按状态筛选',empty:'还没有历史单价',emptyHelp:'从以前的 Excel 报价单开始，或手动添加常用费用。',none:'没有匹配的单价',clear:'清空筛选',
  prev:'上一页',next:'下一页',reading:'正在本机读取',loading:'正在打开单价库…',waiting:'正在保存…',ready:'文件已核对，可选择要保存的记录。',same:'这批记录都已入库，没有重复写入。',
  use:'选用',apply:'加入本次报价',change:'重新选择',inserted:'已加入报价，请核对后保存报价版本。',converted:'本次单价',from:'历史单价',fx:'1 人民币折合韩元',fxHint:'请填写本次换算汇率。仅换算选中的单价，原记录保持不变。',fix:'请核对名称、单位、币种和计价方式。不会带入历史数量、天数或来源备注。',
  warning:'这项价格没有计入原表的正数合计，请先确认它适用。',manualLabel:'手动录入',scope:'按项目计费，整包价仅按 1 项、1 次加入。',
  errors:{format:'无法读取，请选择未加密的 .xls 或 .xlsx 文件。',template:'未找到可用单价。请核对明细、单价及币种表头，勿只导入汇总页。',limits:'请分批导入，每次最多 8 份，每份最多 32 MB、6,000 行。复杂文件请精简后重试。',storage:'单价库读写失败，请检查浏览器存储权限和剩余空间。',invalid:'请检查单价、名称、日期、汇率或备份格式。',limit:'本次报价已达到费用行上限。'}
 },
 ko:{
  title:'이전 단가 목록',intro:'이전에 제시한 단가를 찾고 같은 항목의 버전별 금액을 비교하세요.',back:'견적 관리로 돌아가기',picker:'이전 단가 불러오기',
  privacy:'이 브라우저에서만 읽고 저장합니다. 원본과 단가 목록은 AI로 전송하지 않습니다. 단가는 프로젝트와 별도로 백업하세요.',
  import:'Excel 가져오기',manual:'단가 직접 추가',manage:'출처 및 백업 관리',backup:'단가 백업',restore:'단가 복원',remove:'삭제',removeFile:'출처 삭제',
  sure:'선택한 단가 기록을 삭제할까요? 이미 견적에 반영한 사본은 유지됩니다.',undo:'취소',close:'닫기',save:'단가 저장',
  browse:'단가 내역',source:'출처',sources:'출처 수',items:'비용 항목',changed:'버전별 단가 차이',reference:'참고 단가',quoted:'기존 견적 반영',package:'일괄 금액',
  review:'가져올 내역 확인',selected:'선택',all:'전체',pickAll:'검색 결과 모두 선택',pickNone:'검색 결과 선택 해제',commit:'선택한 단가 저장',written:'추가된 기록',kept:'중복 제외',
  unitNote:'단위와 제작 단계는 제안값입니다. 참고 단가는 원본 합계가 0이거나 비어 있습니다. 일괄 금액은 한 번만 적용합니다.',
  merge:'프로젝트와 양식이 같으면 구분과 행 번호로 비교합니다. 같은 항목인지 확인하세요. 원본별 단가를 유지합니다.',
  supported:'.xls 또는 .xlsx 견적서를 한 번에 여러 개 선택하세요. 세부 내역, 단가, 원화 또는 위안화 표기가 있는 제작 견적서를 지원합니다. 파일당 최대 32 MB입니다.',
  exclude:'수식 단가 및 요율 등 제외',confidential:'선택한 내역과 출처 별칭, 시트명, 행 번호 등만 저장합니다. 항목명에 고객 정보가 없는지 확인하세요.',
  alias:'출처 별칭',date:'견적일 (선택)',at:'저장일',row:'행',total:'기록',filtered:'검색 결과',preview:'가져올 단가',known:'저장됨',currency:'통화',section:'전체 비용 구분',anySource:'모든 출처',
  search:'항목명 또는 출처 검색',filter:'상태 필터',empty:'저장한 단가가 없습니다',emptyHelp:'이전 Excel 견적서를 불러오거나 자주 쓰는 비용을 직접 추가하세요.',none:'조건에 맞는 단가가 없습니다',clear:'필터 초기화',
  prev:'이전',next:'다음',reading:'기기에서 읽는 중',loading:'단가를 불러오는 중…',waiting:'저장 중…',ready:'저장할 항목을 선택하세요.',same:'모두 저장된 내역입니다. 중복 저장하지 않았습니다.',
  use:'선택',apply:'이번 견적에 추가',change:'다시 선택',inserted:'견적에 추가했습니다. 검토 후 새 버전을 저장하세요.',converted:'적용 단가',from:'기존 단가',fx:'1위안당 원화 환율',fxHint:'이번 환율을 입력하세요. 선택한 단가만 환산하며 원본은 유지합니다.',fix:'항목명과 단위, 통화, 산정 방식을 확인하세요. 이전 수량과 일수, 출처 정보는 가져오지 않습니다.',
  warning:'기존 견적의 합계에 반영되지 않은 참고 단가입니다. 적용 여부를 확인하세요.',manualLabel:'직접 입력',scope:'일괄 금액은 1건에 한 번만 적용합니다.',
  errors:{format:'암호가 없는 .xls 또는 .xlsx 파일을 선택하세요.',template:'사용할 단가를 찾지 못했습니다. 합계표 외에 내역, 단가, 통화가 표시된 표가 필요합니다.',limits:'한 번에 8개까지, 파일당 32 MB 및 6,000행 이내로 나누어 주세요. 복잡한 파일은 정리 후 다시 시도하세요.',storage:'브라우저 저장 권한과 남은 공간을 확인하세요.',invalid:'단가, 항목명, 날짜, 환율 또는 백업 형식을 확인하세요.',limit:'견적의 비용 항목 수가 한도에 도달했습니다.'}
 }
};
