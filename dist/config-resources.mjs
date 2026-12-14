// The model receives resource codes, never the labels or prices imported by the user.
export const levels=['economy','recommended','premium'];
export const resources={
 plan:['planning','prep','job','前期策划','사전 기획',/^(前期策划|策划费|기획비|사전기획|planning)$/i],
 boards:['boards','prep','job','分镜设计','콘티 제작',/^(分镜设计|分镜绘制|콘티제작|storyboard)$/i],
 producer:['production','shoot','person','制片人','프로듀서',/^(制片人|制片主任|프로듀서|producer|제작실장)$/i],
 coord:['production','shoot','person','制片协调','제작 코디네이터',/^(双语)?制片协调$|^제작코디네이터$|^(bilingual)?productioncoordinator$/i],
 assistant:['production','shoot','person','制片助理','제작 보조',/^(双语)?制片助理$|^제작보조$|^productionassistants?$/i],
 director:['direction','shoot','person','导演','감독',/^(导演|감독|director)$/i],
 cameraOp:['crew','shoot','person','摄影师','촬영 기사',/^(摄影师|摄像师|촬영기사|cameraoperator|videographer)$/i],
 dop:['crew','shoot','person','摄影指导','촬영감독',/^(摄影指导费?|촬영감독|dop(fee)?|directorofphotography)$/i],
 ac:['crew','shoot','person','摄影大助','퍼스트 포커스 풀러',/^(双语)?第一摄影助理$|^摄影大助$|^1stac\b|^퍼스트포커스풀러$/i],
 gaffer:['crew','shoot','person','灯光指导','조명감독',/^(灯光指导|灯光师|조명감독|gaffer)$/i],
 electric:['crew','shoot','person','灯光助理','조명 보조',/^灯光大助|^灯光助理$|^조명보조$|^1stbestboy$/i],
 sound:['crew','shoot','person','现场录音师','동시녹음 기사',/^(现场录音师|录音师|동시녹음기사|soundrecordist)$/i],
 dit:['crew','shoot','person','数字影像管理','데이터 매니저',/^数字影像技师|^数字影像管理$|^dit$|^데이터매니저$/i],
 camera:['equipment','shoot','kit','基础摄影套装','기본 카메라 세트',/^(基础摄影套装|摄影套装|카메라세트|기본카메라세트|camerakit)$/i],
 cinema:['equipment','shoot','kit','电影摄影机套装','시네마 카메라 세트',/^(电影摄影机套装|시네마카메라세트|cinemacamerakit)$/i],
 macro:['equipment','shoot','kit','微距镜头','매크로 렌즈',/^(微距镜头|매크로렌즈|macrolens)$/i],
 lightKit:['equipment','shoot','kit','灯光器材租赁','조명 장비 대여',/^(灯光器材租赁|灯光套装|조명장비대여|lightingrental)$/i],
 grip:['equipment','shoot','kit','摄影机械套装','그립 장비 세트',/^摄影机械设备租赁|^摄影机械套装$|^그립장비세트$|^griprental/i],
 studio:['location','shoot','job','摄影棚日租','스튜디오 일 대관',/^开放式影棚|^(摄影棚日租|摄影棚|스튜디오일대관|스튜디오|studiorental)$|^rentalforshootdays\(studio/i],
 studioHours:['location','shoot','hour','摄影棚时租','스튜디오 시간 대관',/^(摄影棚时租|스튜디오시간대관|studiohourly)$/i],
 prelight:['location','light','job','预打灯棚租','사전 조명 대관',/^(预打灯棚租|사전조명대관|rentalforpre-lightdays)$/i],
 location:['location','shoot','job','外景场地','로케이션 대관',/^(外景场地|로케이션대관|locationrental)$/i],
 art:['art','prep','job','美术设计','미술 디자인',/^(美术设计|미술디자인|artdesign)$/i],
 props:['art','prep','job','道具与置景','소품 및 세트',/^(道具与置景|소품및세트|props)$/i],
 style:['art','shoot','person','服装造型师','의상 스타일리스트',/^(服装造型师|의상스타일리스트|stylist)$/i],
 makeup:['art','shoot','person','化妆与发型','헤어 메이크업',/^(化妆与发型|妆发|헤어메이크업|hairandmakeup)$/i],
 model:['talent','shoot','person','模特','모델',/^(模特|모델|model)$/i],
 travel:['logistics','shoot','job','交通运输','교통 및 운송',/^(交通运输|교통및운송|transportation)$/i],
 meals:['logistics','shoot','job','工作餐','현장 식사',/^(工作餐|현장식사|workingmeals)$/i],
 media:['media','shoot','kit','素材备份介质','백업 저장 장치',/^(素材备份介质|백업저장장치|backuppack)$/i],
 edit:['post','post','job','剪辑','편집',/^(剪辑|剪辑费|편집|editing|offlineedit)$/i],
 grade:['post','post','job','调色','색보정',/^(调色(\(telecine\))?|색보정|(telecine)?colorgrading)$/i],
 mix:['post','post','job','混音','믹싱',/^(混音|믹싱|audiomix)$/i],
 captions:['post','post','job','字幕','자막',/^(字幕|자막|subtitles)$/i],
 vfx:['post','post','job','后期视效','후반 시각효과',/^(在线后期视效|后期视效|후반시각효과|on-linevfx)$/i],
 stillShoot:['crew','shoot','person','平面摄影师','스틸 사진가',/^(平面摄影师|스틸사진가|stillphotographer)$/i],
 cover:['post','post','still','封面设计','커버 디자인',/^(封面设计|커버디자인|coverdesign)$/i],
 retouch:['post','post','still','图片精修','이미지 리터칭',/^(图片精修|이미지리터칭|retouching)$/i],
 motion:['animation','post','job','动态图形','모션 그래픽',/^(动态图形|모션그래픽|motiongraphics)$/i],
 music:['music','post','job','音乐制作','음악 제작',/^(音乐制作|음악제작|musicproduction)$/i]
};
export const service=(code,lang)=>resources[code][lang==='ko'?4:3];
export function identifyRate(entry){
 if(!['cost','quoted','manual'].includes(entry.kind))return '';
 const norm=s=>s.normalize('NFKC').replace(/\s+/g,'').trim().toLowerCase();
 const name=norm(entry.name);
 return Object.keys(resources).find(code=>{
  const [section,day,unit,zh,ko,match]=resources[code];
  return section===entry.section&&unit===entry.unit&&day===entry.day&&
   (norm(zh)===name||norm(ko)===name||match.test(name));
 })||'';
}
