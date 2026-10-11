/* global document, window, setTimeout, setInterval, clearInterval, location */
(function(){
'use strict';
var D={
zh:{
title:'冒险手册',menuT:'菜单',
m_home:'首页',m_plan:'计划',m_goals:'目标',m_ach:'成就',m_stats:'统计',m_miles:'里程碑',m_log:'练习记录',m_set:'设置',
name:'人工智能',rankCur:'登堂入室',xp:'17/33 小时，距 Lv 17 还差 16 小时',
pl:'练习等级',pt:'492 小时 17 分钟',alltime:'累计',
g:'吉他',gt:'206.7 小时 小有所成',gn:'距登堂入室还差 43.3 小时',
j:'日语',jt:'12.5 小时 初窥门径',arch:'已归档',
days:'7 天',best:'最长 24 天',rest:'休息券',
flash:'炫彩模式',
today:'今天',date:'10月5日 周一',tmin:'45 / 30 分钟',met:'今日目标达成',extra:'多练 15 分钟',
camp:'营地',chain:'连续练习第 7 天',cap1:'营火：点燃了 7 根木柴，再点 17 根就追平最佳（24）',cap2:'今天已经算数，火焰亮着。',
signN:'下一段位：驾轻就熟',signH:'还差 227 小时',
planT:'今日计划',add:'添加计划块',sDone:'已完成',sProg:'进行中',sTodo:'已计划',m30:'30 分钟',
p1:'人工智能 > 数学 > 数学: 基础 > 练习 4',p2:'人工智能 > 数学 > 数学: 复习 > 练习 3',p3:'人工智能 > 数学 > 数学: 复习 > 练习 3',
pg1:'30 分钟 / 30 分钟',pg2:'15 分钟 / 30 分钟',pg3:'0 分钟 / 30 分钟',
start:'开始',doneB:'已完成',
sum1:'今天 <b>45</b> 分钟 / <b>30</b> 分钟',sum2:'今日目标达成。多练的都是额外收获。',sum3:'+15 分钟 额外',cnt:'已完成 1 / 3 个计划块',
routeT:'地下城地图',routeS:'你在：第 5 层（登堂入室）。按最近 30 天的节奏，约 18 个月后到达驾轻就熟，约在 2028年4月19日。',table:'以表格查看',
mLv:'等级 16 到 17',mLvV:'<b>17 / 33</b> 小时，<b>51.6 %</b>',mRk:'段位：登堂入室到驾轻就熟',mRkV:'<b>23 / 250</b> 小时，<b>9.2 %</b>',mMs:'大师',mMsV:'<b>273 / 10,000</b> 小时，<b>2.7 %</b>',
hu:'',
ranks:['初出茅庐','初窥门径','渐入佳境','小有所成','登堂入室','驾轻就熟','得心应手','融会贯通','炉火纯青','登峰造极','出神入化','大师'],
startB:'开始<br>练习',what:'你在练习什么？',path:'人工智能 > 数学 > 数学: 复习 > 练习 3',el:'已用',mode:'正向计时',pause:'暂停',stop:'停止',
nLv:'下一等级',nRk:'下一段位',nIt:'下一件成就',h16:'<b class="num">16</b> <small>小时</small>',h227:'<b class="num">227</b> <small>小时</small>',h66:'<b class="num">66</b> <small>小时</small>',
unitH:'',
pbT:'练习徽章',pbI:'六枚徽章，拿得越多，材质越高。',ladder:'展开阶梯',ladderT:'材质阶梯',
b:[['练习日','某一天累计练习至少 15 分钟。'],['长练日','某一天累计练习至少 1 小时。'],['专注时段','一次计时连续练满至少 25 分钟，暂停和恢复算同一次。'],['守约日','某个计划日里，按计划完成了练习。'],['突破','超过了一个里程碑。'],['攻克','完成了一个 10 小时以上的目标。']],
e1:'已获得 <b>351</b> 次',e2:'已获得 <b>201</b> 次',e3:'已获得 <b>438</b> 次',master:'大师',gm1:'再 149 次升级为宗师',gm2:'再 299 次升级为宗师',gm3:'再 62 次升级为宗师',none:'尚未获得',toSil:'再 1 次升级为银',
mat:['银','金','大师','宗师','永恒'],
achT:'成就',achN:'已获得 34 / 111。',tabs:['小时 5/12','流水 6/12','火焰 12/65','日常与特别 11/22'],
items:['第一个小时','热身完毕','动真格了','百分之一','风雨无阻','三百壮士'],grades:['铜','银','金','永恒'],gradeL:'品阶',
itemSel:'风雨无阻',dtl:'在同一个目标上累计练习 200 小时。',itemT:'物品',grade:'金'
},
en:{
title:'Adventurer\'s Journal',menuT:'Menu',
m_home:'Home',m_plan:'Plan',m_goals:'Masteries',m_ach:'Achievements',m_stats:'Stats',m_miles:'Benchmarks',m_log:'Log',m_set:'Settings',
name:'Artificial Intelligence',rankCur:'Practitioner',xp:'17/33 h to Lv 17: 16 h left',
pl:'Practice Lv',pt:'492 h 17 min',alltime:'all time',
g:'Guitar',gt:'206.7 h Apprentice',gn:'43.3 h to Practitioner',
j:'Japanese',jt:'12.5 h Explorer',arch:'Archived',
days:'7 days',best:'Best 24',rest:'Rest tokens',
flash:'Shimmer',
today:'Today',date:'Mon, Oct 5',tmin:'45 of 30 min',met:'Daily target met',extra:'+15 min extra',
camp:'Camp',chain:'Day 7 of your chain',cap1:'Campfire: 7 logs lit, 17 more to match your best (24)',cap2:'Today counts. The flame is lit.',
signN:'Next: Journeyman',signH:'227 h to go',
planT:'Today\'s plan',add:'Add a block',sDone:'Done',sProg:'In progress',sTodo:'Planned',m30:'30 min',
p1:'Artificial Intelligence > Math > Math: Basics > Exercise 4',p2:'Artificial Intelligence > Math > Math: Review > Exercise 3',p3:'Artificial Intelligence > Math > Math: Review > Exercise 3',
pg1:'30 min of 30 min',pg2:'15 min of 30 min',pg3:'0 min of 30 min',
start:'Start',doneB:'Done',
sum1:'<b>45</b> min of <b>30</b> min today',sum2:'Daily target met. Anything more is a bonus.',sum3:'+15 min extra',cnt:'1 of 3 blocks done',
routeT:'Dungeon map',routeS:'You are on floor 5 (Practitioner). Journeyman in about 18 months, around Apr 19, 2028, at your 30-day pace.',table:'Show as table',
mLv:'Level 16 to 17',mLvV:'<b>17 / 33</b> h, <b>51.6 %</b>',mRk:'Rank: Practitioner to Journeyman',mRkV:'<b>23 / 250</b> h, <b>9.2 %</b>',mMs:'Master',mMsV:'<b>273 / 10,000</b> h, <b>2.7 %</b>',
ranks:['Newcomer','Explorer','Learner','Apprentice','Practitioner','Journeyman','Adept','Specialist','Expert','Virtuoso','Luminary','Master'],
startB:'Start<br>practice',what:'What are you practicing?',path:'Artificial Intelligence > Math > Math: Review > Exercise 3',el:'Elapsed',mode:'Stopwatch',pause:'Pause',stop:'Stop',
nLv:'Next level',nRk:'Next rank',nIt:'Next item',h16:'<b class="num">16</b> <small>h</small>',h227:'<b class="num">227</b> <small>h</small>',h66:'<b class="num">66</b> <small>h</small>',
unitH:' h',
pbT:'Practice badges',pbI:'Six badges, each one grows a material the more often you earn it.',ladder:'Show ladder',ladderT:'Material ladder',
b:[['Practice day','A day with at least 15 minutes of credited practice.'],['Long day','A day with at least an hour of credited practice.'],['Focus session','One timer run of at least 25 minutes, pauses included.'],['Plan kept','A planned day where the blocks were practiced as planned.'],['Breakthrough','A benchmark you have beaten.'],['Conquest','A goal of 10 hours or more that you have completed.']],
e1:'Earned <b>351</b> times',e2:'Earned <b>201</b> times',e3:'Earned <b>438</b> times',master:'Master',gm1:'149 more for Grand Master',gm2:'299 more for Grand Master',gm3:'62 more for Grand Master',none:'Not earned yet',toSil:'1 more for Silver',
mat:['Silver','Gold','Master','Grand Master','Eternal'],
achT:'Achievements',achN:'34 of 111 earned.',tabs:['Hours 5/12','Water 6/12','Flame 12/65','Days and specials 11/22'],
items:['The First Hour','Warmed Up','Getting Serious','One Percent','Rain or Shine','The Three Hundred'],grades:['Bronze','Silver','Gold','Eternal'],gradeL:'Grades',
itemSel:'Rain or Shine',dtl:'Practice 200 hours in total on a single goal.',itemT:'Item',grade:'Gold'
}};
var lang='zh',$=function(s,r){return(r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};

/* ---- room route ---- */
var HRS=['0','10','50','100','250','500','1,000','2,500','5,000','7,500','9,000','10,000'];
var RG=['r-tent','r-torch','r-door','r-anvil','r-lantern','r-stairs','r-chest','r-skull','r-sword','r-crown','r-star','r-grail'];
var CURI=4;
function buildRoute(){
  var d=D[lang],cells='',pts=[],W=1040,cw=W/12,i;
  for(i=0;i<12;i++){
    var st=i<CURI?'done':i===CURI?'cur':'lock';
    var fill=st==='done'?'#2F5D3A':st==='cur'?'#C79A3A':'#4a3a2e';
    var stroke=st==='cur'?'#2B1E16':'#EAD9B5';
    var line=st==='cur'?'rgba(43,30,22,.35)':'rgba(234,217,181,.22)';
    var svg='<svg viewBox="0 0 54 54" aria-hidden="true"><rect x="2" y="2" width="50" height="50" rx="4" fill="'+fill+'" stroke="#2B1E16" stroke-width="2.5"/>'
     +'<g stroke="'+line+'" stroke-width="1" fill="none"><path d="M3 14H51M3 27H51M3 40H51M16 3V14M38 3V14M27 14V27M9 14V27M45 14V27M16 27V40M38 27V40M27 40V51M9 40V51M45 40V51"/></g>'
     +(st==='cur'?'<rect x="2" y="2" width="50" height="50" rx="4" fill="none" stroke="#7E1F1F" stroke-width="2" stroke-dasharray="4 3"/>':'')
     +'<g transform="translate(11 11) scale(1.4)" fill="none" stroke="'+stroke+'" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><use href="#'+RG[i]+'" width="24" height="24"/></g></svg>';
    var pawn=st==='cur'?'<svg class="you" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2a3.5 3.5 0 1 1 0 7a3.5 3.5 0 0 1 0-7zM4 18c0-5 2-7 6-7s6 2 6 7z" fill="#7E1F1F" stroke="#2B1E16" stroke-width="1.5"/></svg>':'';
    cells+='<div class="cell '+st+'">'+pawn+svg+'<div class="rn">'+d.ranks[i]+'</div><div class="h">'+HRS[i]+d.unitH+'</div></div>';
    pts.push([cw*i+cw/2,4+27+(i%2?8:0)]);
  }
  var path=function(a,b){var s='M'+pts[a][0]+' '+pts[a][1];for(var k=a+1;k<=b;k++){var mx=(pts[k-1][0]+pts[k][0])/2;s+=' C'+mx+' '+pts[k-1][1]+' '+mx+' '+pts[k][1]+' '+pts[k][0]+' '+pts[k][1]}return s};
  var tr='<svg class="track" viewBox="0 0 '+W+' 104" preserveAspectRatio="none" aria-hidden="true"><path d="'+path(0,11)+'" fill="none" stroke="#4A3626" stroke-width="2.5" stroke-dasharray="5 5"/><path d="'+path(0,CURI)+'" fill="none" stroke="#2F5D3A" stroke-width="4"/></svg>';
  $('#rooms').innerHTML=tr+'<div class="cells">'+cells+'</div>';
}

/* ---- seals ---- */
function sealSVG(kind,sym){
  if(kind==='empty')return '<svg class="sl" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="#C9B78F" stroke="#4A3626" stroke-width="2" stroke-dasharray="5 4"/><circle cx="50" cy="50" r="34" fill="#BBA67B" stroke="#4A3626" stroke-width="1.5"/><g transform="translate(26 26) scale(2)" fill="none" stroke="#5a4636" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><use href="#'+sym+'" width="24" height="24"/></g></svg>';
  return '<svg class="sl" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="url(#gBrass)" stroke="#2B1E16" stroke-width="2"/><circle cx="50" cy="50" r="40" fill="none" stroke="#7a5212" stroke-width="1.5" stroke-dasharray="2 3"/>'
   +'<g filter="url(#waxy)"><circle cx="50" cy="50" r="33" fill="#A3242A"/></g><circle cx="50" cy="50" r="27" fill="none" stroke="#7a1519" stroke-width="2"/>'
   +'<g transform="translate(27.5 28.5) scale(2)" fill="none" stroke="#2B1E16" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity=".7"><use href="#'+sym+'" width="24" height="24"/></g>'
   +'<g transform="translate(26 26) scale(2)" fill="none" stroke="#F3D98A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><use href="#'+sym+'" width="24" height="24"/></g></svg>';
}
var SYMS=['s-cal','s-sun','s-hour','s-check','s-flag','s-trophy'];
function buildSeals(){
  var d=D[lang],h='',i,eh=[d.e1,d.e2,d.e3],gm=[d.gm1,d.gm2,d.gm3],tk=[4,0,6];
  for(i=0;i<6;i++){
    var on=i<3;
    h+='<article class="seal'+(on?'':' empty')+'"><div class="sealc gild round">'+sealSVG(on?'master':'empty',SYMS[i])+'</div><h3>'+d.b[i][0]+'</h3><div class="ds">'+d.b[i][1]+'</div>'
     +(on?'<div class="earn">'+eh[i]+'</div><div class="tier">'+d.master+'</div><div class="nx">'+gm[i]+'</div>':'<div class="earn">'+d.none+'</div><div class="nx">'+d.toSil+'</div>')
     +'<div class="seg t10 '+(on?'':'g')+'" aria-hidden="true"><i style="width:'+(on?tk[i]*10:0)+'%;background:repeating-linear-gradient(90deg,#8a6420 0 calc(10% - 2px),transparent calc(10% - 2px) 10%)"></i></div></article>';
  }
  $('#seals').innerHTML=h;
}
function medal(m){
  var fill={silver:'url(#gSilver)',gold:'url(#gBrassL)',master:'url(#gBrass)',grand:'#7E1F1F',eternal:'url(#gEternal)'}[m];
  var core={silver:'#9aa0a4',gold:'#C79A3A',master:'#A3242A',grand:'#C79A3A',eternal:'#2d2622'}[m];
  return '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="'+fill+'" stroke="#2B1E16" stroke-width="2"/><circle cx="20" cy="20" r="11" fill="'+core+'" stroke="#2B1E16" stroke-width="1.2"/></svg>';
}
function buildLadder(){
  var d=D[lang],ms=['silver','gold','master','grand','eternal'],h='<span class="lbl">'+d.ladderT+'</span>';
  ms.forEach(function(m,i){h+=(i?'<span class="arrow">&rsaquo;</span>':'')+'<span class="step">'+medal(m)+d.mat[i]+'</span>'});
  $('#ladder').innerHTML=h;
}
function coinSVG(m){
  var rim={bronze:'url(#gBronze)',silver:'url(#gSilver)',gold:'url(#gBrassL)',eternal:'url(#gEternal)'}[m];
  var face={bronze:'#B8703A',silver:'#C9CCCB',gold:'#E3BF68',eternal:'#2d2622'}[m];
  var ink=m==='eternal'?'#E8D9C0':'#2B1E16';
  return '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="37" fill="'+rim+'" stroke="#2B1E16" stroke-width="2.5"/><circle cx="40" cy="40" r="28" fill="'+face+'" stroke="#2B1E16" stroke-width="1.5"/>'
   +'<g transform="translate(21 21) scale(1.6)" fill="none" stroke="'+ink+'" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="13" r="7.5"/><path d="M12 8.5V13l3 2M9.5 3.5h5M12 3.5V5.5"/></g></svg>';
}
function buildCoins(){
  var d=D[lang],ms=['bronze','silver','silver','gold','gold','eternal'],h='';
  ms.forEach(function(m,i){
    h+='<div class="coin'+(i===4?' sel':'')+'"><div class="gild round" style="width:70px;height:70px;border-radius:50%">'+coinSVG(m)+'</div><div>'+d.items[i]+(i===5?'<small>'+(lang==='zh'?'未解锁':'Locked')+'</small>':'')+'</div></div>';
  });
  $('#coins').innerHTML=h;
  var lg='<span class="lbl" style="font-weight:800">'+d.gradeL+'</span>';
  ['bronze','silver','gold','eternal'].forEach(function(m,i){lg+='<span>'+coinSVG(m)+d.grades[i]+'</span>'});
  $('#legend').innerHTML=lg;
  $('#detail-art').innerHTML=coinSVG('gold');
}

function applyLang(l){
  lang=l;var d=D[l];
  document.documentElement.lang=l==='zh'?'zh-CN':'en';
  document.title=d.title+' · I Wanna Be A Master';
  $$('[data-i]').forEach(function(el){var v=d[el.getAttribute('data-i')];if(v!==undefined)el.innerHTML=v});
  $$('[data-tab]').forEach(function(el,i){el.innerHTML=d.tabs[i]});
  $$('.lang button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.l===l)});
  buildRoute();buildSeals();buildLadder();buildCoins();
  $$('.sealc').forEach(function(){});
  decorate();
}
function decorate(){
  $$('.gild').forEach(function(g){if(!g.querySelector(':scope>.sheen')){var s=document.createElement('div');s.className='sheen';s.setAttribute('aria-hidden','true');s.innerHTML='<i></i>';g.appendChild(s)}});
}

/* ---- flashy ---- */
var timer=null,idx=0,reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
function targets(){return $$('[data-sweep]')}
function sweep(){
  if(!document.body.classList.contains('flashy')||document.hidden||reduced.matches)return;
  var t=targets();if(!t.length)return;
  t.forEach(function(e){e.classList.remove('sweeping')});
  var el=t[idx++%t.length];void el.offsetWidth;el.classList.add('sweeping');
}
window.__sweep=function(i){idx=i;sweep();};
function setFlash(on){
  document.body.classList.toggle('flashy',on);
  $('#flash').setAttribute('aria-pressed',on);
  clearInterval(timer);
  if(on){setTimeout(sweep,700);timer=setInterval(sweep,8000)}
  else targets().forEach(function(e){e.classList.remove('sweeping')});
}
document.addEventListener('visibilitychange',function(){document.body.classList.toggle('paused',document.hidden)});
document.addEventListener('animationend',function(e){var t=e.target.closest&&e.target.closest('.sweeping');if(t)t.classList.remove('sweeping')});
document.addEventListener('DOMContentLoaded',function(){
  $$('.lang button').forEach(function(b){b.addEventListener('click',function(){applyLang(b.dataset.l)})});
  $('#flash').addEventListener('click',function(){setFlash(!document.body.classList.contains('flashy'))});
  applyLang('zh');
  if(/[?&]flash/.test(location.search))setFlash(true);
});
})();
