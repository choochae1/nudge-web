(function(){
'use strict';

/* ───────── 상수 · 용어 사전 · 샘플 데이터 ───────── */
var CAT_COLOR={'코인':'#b34700','주식':'#027648','환율':'#1b64da','경제':'#8222a2'};
var TERMS={
 '반감기':'비트코인 채굴 보상이 4년마다 절반으로 줄어드는 이벤트예요. 공급이 줄어드니 가격이 오를 것이라는 기대가 생겨요.',
 '금리인하':'중앙은행이 기준 금리를 낮추는 것. 돈 빌리기가 쉬워져서 기업과 가계에 유리해요.',
 '기준금리':'중앙은행이 정하는, 모든 금리의 기준이 되는 이자율이에요. 이 숫자 하나로 경제 전체가 움직여요.',
 '금리':'돈을 빌릴 때 내는 이자 비율이에요. 금리가 높으면 대출 부담이 커지고, 낮으면 소비·투자가 늘어나요.',
 '연준':'미국의 중앙은행이에요. 금리를 결정해 전 세계 경제에 큰 영향을 줘요. 한국의 한국은행과 같은 역할을 해요.',
 '환율':'다른 나라 돈과 우리나라 돈을 바꾸는 비율이에요. 환율이 오르면 달러가 비싸지는 거예요.',
 '원화':'한국의 돈 단위 "원(₩)"이에요. 원달러 환율은 달러 1개를 사는 데 필요한 원화 금액이에요.',
 '달러':'미국의 돈이자 전 세계 무역·금융의 기준 통화예요. "기축통화"라고도 불려요.',
 '반도체':'전자기기의 두뇌 역할을 하는 부품이에요. 스마트폰·AI·자동차에 꼭 필요해요.',
 '배당':'회사가 이익 중 일부를 주주(주식 보유자)에게 나눠주는 돈이에요. 주식을 보유하기만 해도 받을 수 있어요.',
 '코스피':'한국 대형 상장사들의 주가를 묶어 보여주는 지수예요. 한국 증시 전반의 건강 상태를 나타내요.',
 'ETF':'여러 주식을 묶어 만든 펀드인데 주식처럼 사고팔 수 있어요. 한 번에 분산투자가 되어서 초보자에게 적합해요.',
 '시총':'시가총액의 줄임말. 회사의 전체 가치를 "주가 × 주식 수"로 나타낸 것이에요.',
 '급등':'가격이 짧은 시간 안에 크게 오르는 것이에요. 반대는 급락이에요.',
 '급락':'가격이 짧은 시간 안에 크게 떨어지는 것이에요. 반대는 급등이에요.',
 'GPU':'그래픽 처리 장치예요. 원래 게임 그래픽용이었지만 AI 학습에도 꼭 필요해 가격이 급등했어요.',
 '인플레이션':'물가가 전반적으로 오르는 현상이에요. 똑같은 돈으로 살 수 있는 것이 줄어드는 것이죠.',
 '기대감':'앞으로 좋아질 것이라는 믿음이에요. 주가는 실제 실적보다 기대감에 먼저 반응하는 경향이 있어요.',
 '상장':'회사 주식을 주식 시장에서 사고팔 수 있게 등록하는 것이에요. 상장 후엔 누구나 주주가 될 수 있어요.',
 '비트코인':'세계 최초의 가상화폐(암호화폐)예요. 특정 기관 없이 블록체인 기술로 운영돼요.',
 'AI':'인공지능(Artificial Intelligence). 컴퓨터가 사람처럼 학습하고 판단하는 기술이에요.',
 '주가':'주식 1주의 가격이에요. 회사의 미래 가치에 대한 기대가 반영돼요.',
 '펀드':'여러 사람의 돈을 모아 전문가가 대신 투자해주는 상품이에요.',
 '수요':'어떤 것을 사고자 하는 욕구와 능력이에요. 수요가 늘면 보통 가격이 올라요.'
};
var TERM_RE=new RegExp('(?<![가-힣A-Za-z])('+Object.keys(TERMS).sort(function(a,b){return b.length-a.length}).map(function(t){return t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).join('|')+')(?![A-Za-z])','g');

var DEFAULT_KW={kr:['금리인하','코스피','환율','반도체','배당'],us:['나스닥','S&P500','연준','엔비디아','달러']};
var SAMPLE_KR=[
 {category:'주식',headline:'코스피, 외국인 매수에 2% 가까이 상승',summary:'오늘 코스피 지수가 올랐어요. 외국인 투자자가 주식을 많이 사면서 대형주가 함께 올랐어요.',source:'샘플',url:'',publishedAt:null,sentiment:'호재',tickers:[{symbol:'KOSPI',name:'코스피',change:'+1.8%'}]},
 {category:'주식',headline:'삼성전자, AI 반도체 수요 급증에 7% 급등',summary:'오늘 삼성전자 주가가 크게 올랐어요. AI 열풍으로 반도체 수요가 폭발하면서 삼성전자가 많은 돈을 벌 것이라는 기대감이 높아졌어요.',source:'샘플',url:'',publishedAt:null,tickers:[{symbol:'005930',name:'삼성전자',change:'+7.0%'},{symbol:'000660',name:'SK하이닉스',change:'+3.4%'}]},
 {category:'경제',headline:'미 연준, 금리 0.25%p 인하 결정',summary:'미국 중앙은행 연준이 기준금리를 조금 낮췄어요. 금리인하로 대출 비용이 싸지고 기업 투자가 늘어서 주식 시장에는 보통 좋은 소식이에요.',source:'샘플',url:'',publishedAt:null,tickers:[{symbol:'KODEX200',name:'코스피 200 ETF',change:'+1.2%'}]},
 {category:'환율',headline:'원달러 환율, 1,380원대로 급등',summary:'오늘 달러 대비 원화 가치가 떨어졌어요. 환율이 오르면 수입품 가격과 해외여행 경비가 비싸져요.',source:'샘플',url:'',publishedAt:null,tickers:[{symbol:'USD/KRW',name:'달러/원',change:'+0.8%'}]},
 {category:'주식',headline:'NVIDIA 실적 발표, 예상치 2배 초과 달성',summary:'NVIDIA가 예상보다 2배나 많은 돈을 벌었다고 발표했어요. AI 열풍 덕분에 GPU 수요가 폭발적으로 늘었어요.',source:'샘플',url:'',publishedAt:null,tickers:[{symbol:'NVDA',name:'NVIDIA',change:'+12.4%'}]}
];
var SAMPLE_US=[
 {category:'주식',headline:'엔비디아, AI 칩 수요에 나스닥 상승 이끌어',summary:'AI 반도체를 만드는 엔비디아 주가가 오르면서 미국 기술주 중심 지수인 나스닥도 함께 올랐어요.',source:'샘플',url:'',publishedAt:null,sentiment:'호재',tickers:[{symbol:'NVDA',name:'엔비디아',change:'+3.1%'}]},
 {category:'경제',headline:'연준 위원 발언에 금리 인하 속도 관심',summary:'미국 중앙은행 연준 위원이 금리를 앞으로 어떻게 조정할지 이야기해서 시장이 귀를 기울이고 있어요.',source:'샘플',url:'',publishedAt:null,sentiment:'중립',tickers:[]},
 {category:'환율',headline:'달러 강세에 원달러 환율 오름세',summary:'달러 가치가 오르면서 같은 1달러를 사는 데 더 많은 원화가 필요해졌어요.',source:'샘플',url:'',publishedAt:null,sentiment:'악재',tickers:[{symbol:'USD/KRW',name:'달러/원',change:'+0.5%'}]},
 {category:'주식',headline:'S&P500, 금리 기대감에 최고치 근처',summary:'미국 대표 주가지수인 S&P500이 올랐어요. 금리가 내려갈 것이라는 기대감이 커졌기 때문이에요.',source:'샘플',url:'',publishedAt:null,sentiment:'호재',tickers:[{symbol:'SPY',name:'S&P500 ETF',change:'+0.9%'}]}
];
var SAMPLE={kr:SAMPLE_KR,us:SAMPLE_US};

/* ───────── 상태 ───────── */
var S={screen:'home',market:'kr',news:[],keywords:DEFAULT_KW.kr.slice(),mode:'none',loading:false,brief:'',filter:'전체',note:'',fetchedAt:null,
  searchInput:'',query:'',aiText:'',aiLoading:false,selected:null,detail:{loading:false,pos:'',neg:'',err:''},fb:null,term:null};
var detailTok=0,searchTok=0,noAi=false;

/* ───────── DOM 도우미 (서버·모델 텍스트는 항상 텍스트 노드로) ───────── */
function h(tag,attrs){
  var e=document.createElement(tag),k,v,kids=Array.prototype.slice.call(arguments,2);
  for(k in (attrs||{})){v=attrs[k];if(v==null||v===false)continue;
    if(k==='class')e.className=v;else if(k.indexOf('on')===0)e.addEventListener(k.slice(2),v);
    else if(k==='style')e.style.cssText=v;else e.setAttribute(k,v===true?'':v);}
  (function add(list){list.forEach(function(c){if(c==null||c===false)return;if(Array.isArray(c))return add(c);e.append(c.nodeType?c:document.createTextNode(String(c)));});})(kids);
  return e;
}
function hl(text,seen){
  var frag=document.createDocumentFragment(),last=0,m;text=text||'';TERM_RE.lastIndex=0;
  while((m=TERM_RE.exec(text))!==null){
    if(m.index>last)frag.append(text.slice(last,m.index));
    (function(term){if(seen&&seen[term]){frag.append(term);return;}if(seen)seen[term]=1;frag.append(h('button',{class:'term',type:'button','aria-label':term+' 뜻 보기',onclick:function(){openTerm(term)}},term));})(m[0]);
    last=m.index+m[0].length;
  }
  if(last<text.length)frag.append(text.slice(last));
  return frag;
}
/* ───────── 3D 아이콘 (직접 그린 SVG, 고정 문자열만 사용) ───────── */
function coinInner(p){
  return '<defs><radialGradient id="'+p+'a" cx="35%" cy="28%" r="78%"><stop offset="0" stop-color="#FFEFB0"/><stop offset=".45" stop-color="#FFC342"/><stop offset="1" stop-color="#E58A00"/></radialGradient>'
  +'<radialGradient id="'+p+'b" cx="40%" cy="32%" r="72%"><stop offset="0" stop-color="#FFDF74"/><stop offset="1" stop-color="#F29A00"/></radialGradient></defs>'
  +'<ellipse cx="32" cy="59" rx="16" ry="3" fill="#191f28" opacity=".12"/>'
  +'<circle cx="32" cy="32" r="26" fill="#D27300"/><circle cx="32" cy="29" r="26" fill="url(#'+p+'a)"/>'
  +'<circle cx="32" cy="29" r="19" fill="url(#'+p+'b)" stroke="#E58A00" stroke-width="1.4"/>'
  +'<text x="32" y="37.5" text-anchor="middle" font-size="23" font-weight="800" fill="#B96200" font-family="Arial,Helvetica,sans-serif">B</text>'
  +'<rect x="28.5" y="15" width="2" height="5" rx="1" fill="#B96200"/><rect x="34" y="15" width="2" height="5" rx="1" fill="#B96200"/>'
  +'<rect x="28.5" y="38.5" width="2" height="5" rx="1" fill="#B96200"/><rect x="34" y="38.5" width="2" height="5" rx="1" fill="#B96200"/>'
  +'<ellipse cx="21" cy="13" rx="9" ry="4.2" fill="#fff" opacity=".6" transform="rotate(-32 21 13)"/>';
}
function barsInner(p){
  var d='<defs><linearGradient id="'+p+'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#64A8FF"/><stop offset="1" stop-color="#3182F6"/></linearGradient>'
  +'<linearGradient id="'+p+'t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E8F3FF"/><stop offset="1" stop-color="#90C2FF"/></linearGradient>'
  +'<linearGradient id="'+p+'s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2272EB"/><stop offset="1" stop-color="#1957C2"/></linearGradient></defs>'
  +'<ellipse cx="32" cy="58.5" rx="28" ry="3.2" fill="#191f28" opacity=".12"/>';
  [[6,40],[24,28],[42,16]].forEach(function(b){
    var x=b[0],y=b[1];
    d+='<polygon points="'+(x+12)+','+y+' '+(x+16)+','+(y-4)+' '+(x+16)+',52 '+(x+12)+',56" fill="url(#'+p+'s)"/>'
     +'<rect x="'+x+'" y="'+y+'" width="12" height="'+(56-y)+'" rx="1.5" fill="url(#'+p+'f)"/>'
     +'<polygon points="'+x+','+y+' '+(x+4)+','+(y-4)+' '+(x+16)+','+(y-4)+' '+(x+12)+','+y+'" fill="url(#'+p+'t)"/>'
     +'<rect x="'+(x+2)+'" y="'+(y+3)+'" width="2.4" height="'+(Math.max(6,56-y-10))+'" rx="1.2" fill="#fff" opacity=".35"/>';
  });
  return d;
}
function fxInner(){
  return '<defs><linearGradient id="fxa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#76E4B8"/><stop offset="1" stop-color="#03B26C"/></linearGradient>'
  +'<radialGradient id="fxb" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#F0FAF6"/><stop offset="1" stop-color="#AEEFD5"/></radialGradient></defs>'
  +'<ellipse cx="32" cy="58" rx="22" ry="3" fill="#191f28" opacity=".12"/>'
  +'<g transform="rotate(-10 32 32)"><rect x="5" y="19" width="54" height="32" rx="6" fill="#028450"/><rect x="5" y="16" width="54" height="32" rx="6" fill="url(#fxa)"/>'
  +'<rect x="9.5" y="20.5" width="45" height="23" rx="3.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>'
  +'<circle cx="32" cy="32" r="9.5" fill="url(#fxb)"/><text x="32" y="37" text-anchor="middle" font-size="14" font-weight="800" fill="#027648" font-family="Arial,Helvetica,sans-serif">$</text>'
  +'<circle cx="14.5" cy="32" r="2.2" fill="#fff" opacity=".7"/><circle cx="49.5" cy="32" r="2.2" fill="#fff" opacity=".7"/>'
  +'<ellipse cx="18" cy="22" rx="9" ry="2.6" fill="#fff" opacity=".4"/></g>';
}
function econInner(){
  return '<defs><radialGradient id="eca" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#C9E2FF"/><stop offset=".45" stop-color="#3182F6"/><stop offset="1" stop-color="#1957C2"/></radialGradient></defs>'
  +'<ellipse cx="32" cy="59" rx="17" ry="3" fill="#191f28" opacity=".12"/>'
  +'<circle cx="32" cy="31" r="26" fill="url(#eca)"/>'
  +'<g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"><ellipse cx="32" cy="31" rx="11" ry="26"/><line x1="6" y1="31" x2="58" y2="31"/><path d="M9 19 Q32 25 55 19"/><path d="M9 43 Q32 37 55 43"/></g>'
  +'<ellipse cx="22" cy="14" rx="10" ry="5" fill="#fff" opacity=".5" transform="rotate(-35 22 14)"/>';
}
var ICON_FOR={'코인':'coin','주식':'stock','환율':'fx','경제':'econ'};
var ICONS={
  coin:'<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">'+coinInner('c1')+'</svg>',
  stock:'<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">'+barsInner('s1')+'</svg>',
  fx:'<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">'+fxInner()+'</svg>',
  econ:'<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">'+econInner()+'</svg>'
};
function icoFor(cat){return ICON_FOR[cat]||'econ'}
function svgIcon(name,size){
  var d=document.createElement('span');d.className='ico';d.style.width=d.style.height=size+'px';
  d.innerHTML=ICONS[name]||ICONS.econ;
  var sv=d.firstChild;sv.setAttribute('width',size);sv.setAttribute('height',size);sv.setAttribute('aria-hidden','true');return d;
}
function catColor(c){return CAT_COLOR[c]||'#4A5070'}
function timeAgo(iso){
  if(!iso)return '';var t=new Date(iso).getTime();if(isNaN(t))return '';
  var m=Math.floor((Date.now()-t)/60000);if(m<0)m=0;if(m<2)return '방금 전';if(m<60)return m+'분 전';if(m<1440)return Math.floor(m/60)+'시간 전';return Math.floor(m/1440)+'일 전';
}
function fmtClock(d){var p=function(n){return n<10?'0'+n:''+n};return (d.getMonth()+1)+'/'+d.getDate()+' '+p(d.getHours())+':'+p(d.getMinutes())}
function toDate(s){var d=s?new Date(s):new Date();return isNaN(d.getTime())?new Date():d}

/* ───────── 서버 API ───────── */
async function api(path,ms){
  var ctl=new AbortController(),t=setTimeout(function(){ctl.abort()},ms||70000);
  try{
    var r=await fetch(path,{signal:ctl.signal});
    if(!r.ok){var e=new Error('http '+r.status);e.code=r.status===429?'rate_limited':r.status===503?'no_ai':'http';throw e;}
    return await r.json();
  }finally{clearTimeout(t)}
}
function errMsg(e,base){
  if(typeof navigator!=='undefined'&&navigator.onLine===false)return '인터넷 연결을 확인해주세요.';
  if(e&&e.code==='rate_limited')return '요청이 많아 잠시 후 다시 시도해주세요.';
  return base;
}

function cleanNews(raw,m){
  var cats=['주식','환율','경제'],pct=/^[+\-−–]?\d{1,4}([.,]\d{1,2})?%$/;
  var items=(raw&&raw.news||[]).map(function(n){
    if(!n||typeof n.headline!=='string'||typeof n.summary!=='string')return null;
    if(n.category==='코인'||n.market==='코인'||n.market==='기타')return null;
    if(m&&((m==='kr'&&n.market==='미국')||(m==='us'&&n.market==='한국')))return null;
    var cat=cats.indexOf(n.category)>=0?n.category:'경제';
    var url=(typeof n.url==='string'&&/^https:\/\//.test(n.url))?n.url:'';
    var tks=(Array.isArray(n.tickers)?n.tickers:[]).filter(function(t){return t&&typeof t.symbol==='string'&&typeof t.name==='string'&&typeof t.change==='string'&&pct.test(t.change.trim())}).slice(0,2)
      .map(function(t){return {symbol:t.symbol.slice(0,16),name:t.name.slice(0,16),change:t.change.trim().replace('−','-').replace('–','-')}});
    return {category:cat,sentiment:(['호재','악재','중립'].indexOf(n.sentiment)>=0?n.sentiment:''),headline:n.headline.replace(/\s+/g,' ').trim().slice(0,90),summary:n.summary.replace(/\s+/g,' ').trim().slice(0,200),
      source:typeof n.source==='string'?n.source.slice(0,20):'',url:url,publishedAt:typeof n.publishedAt==='string'?n.publishedAt:null,tickers:tks};
  }).filter(Boolean).slice(0,150);
  var kws=(Array.isArray(raw&&raw.keywords)?raw.keywords:[]).filter(function(k){return typeof k==='string'&&k.trim()&&!/코인|비트코인|이더리움|가상/.test(k)}).map(function(k){return k.trim().slice(0,12)}).slice(0,6);
  return {items:items,kws:kws,brief:(raw&&typeof raw.brief==='string'?raw.brief.replace(/\s+/g,' ').trim().slice(0,160):'')};
}
var MK={kr:'국장',us:'미장'};
var AUTO_MS=3*60000,lastAuto=Date.now();
var STORE={kr:null,us:null},liveTok={kr:0,us:0};
function blank(m){return {news:[],keywords:DEFAULT_KW[m].slice(),mode:'none',loading:false,brief:'',note:'',fetchedAt:null};}
function snap(){return {news:S.news,keywords:S.keywords,mode:S.mode,loading:S.loading,brief:S.brief,note:S.note,fetchedAt:S.fetchedAt};}
function patchM(m,p){if(S.market===m){Object.assign(S,p);updateHome();}else{STORE[m]=Object.assign(STORE[m]||blank(m),p);}}
function saveCache(m,d){try{localStorage.setItem('nudge-web-cache-v1-'+m,JSON.stringify({t:d.fetchedAt.toISOString(),news:d.news,kws:d.keywords,brief:d.brief}))}catch(e){}}
function readCache(m){
  try{var c=JSON.parse(localStorage.getItem('nudge-web-cache-v1-'+m)||'null');if(!c||!Array.isArray(c.news))return null;
    var cl=cleanNews({news:c.news,keywords:c.kws,brief:c.brief},m);if(cl.items.length<3)return null;
    var d=new Date(c.t);if(isNaN(d.getTime()))return null;
    return {news:cl.items,keywords:cl.kws.length>=3?cl.kws:DEFAULT_KW[m].slice(),brief:cl.brief,fetchedAt:d,mode:'cached'};
  }catch(e){return null}
}
function failLive(m,msg){
  var cur=S.market===m?S:(STORE[m]||blank(m)),p={loading:false,note:msg};
  if(cur.mode==='none'||cur.mode==='sample'){p.mode='sample';p.news=SAMPLE[m].slice();p.keywords=DEFAULT_KW[m].slice();p.brief='';}
  patchM(m,p);
}
async function loadLive(force,m){
  m=m||S.market;var tok=++liveTok[m];patchM(m,{loading:true,note:''});
  try{
    var j=await api('/api/news?m='+m);
    if(tok!==liveTok[m])return;
    noAi=j.ai===false;
    var c=cleanNews(j,m);
    if(c.items.length<3)return failLive(m,'뉴스를 충분히 찾지 못했어요.');
    var d={news:c.items,keywords:c.kws.length>=3?c.kws:DEFAULT_KW[m].slice(),brief:c.brief,mode:'live',loading:false,fetchedAt:toDate(j.fetchedAt),note:''};
    MORE[m]=null;patchM(m,d);saveCache(m,d);
  }catch(e){
    if(tok!==liveTok[m])return;
    failLive(m,errMsg(e,'실시간 뉴스를 가져오지 못했어요.'));
  }
}
function setMarket(m){
  if(m===S.market)return;
  STORE[S.market]=snap();S.market=m;S.filter='전체';
  try{localStorage.setItem('nudge-market',m)}catch(e){}
  var st=STORE[m];STORE[m]=null;
  if(!st){st=blank(m);var c=readCache(m);if(c)Object.assign(st,c);}
  Object.assign(S,st);
  updateHome();
  var stale=!S.fetchedAt||Date.now()-S.fetchedAt.getTime()>AUTO_MS;
  if(!S.loading&&(S.mode!=='live'||stale))loadLive(false,m);
}

/* ───────── 무한 스크롤: 바닥 근처에서 다음 페이지 불러오기 ───────── */
var MORE={kr:null,us:null};
function moreSt(m){return MORE[m]||(MORE[m]={loading:false,err:'',done:false,tok:0,page:0})}
function newsKey(s){return String(s||'').replace(/\s/g,'')}
async function loadMore(){
  var m=S.market,st=moreSt(m);
  if(st.loading||st.done||st.err||S.loading||!(S.mode==='live'||S.mode==='cached')||S.news.length>=150)return;
  var tok=++st.tok,page=st.page+1;st.loading=true;updMore();
  try{
    var j=await api('/api/news?m='+m+'&page='+page);
    if(tok!==st.tok)return;
    st.loading=false;
    if(S.market!==m)return;
    st.page=page;
    var c=cleanNews(j,m),seen={};
    S.news.forEach(function(n){seen[newsKey(n.headline)]=1;if(n.url)seen[n.url]=1});
    var add=c.items.filter(function(n){var k=newsKey(n.headline);if(seen[k]||(n.url&&seen[n.url]))return false;seen[k]=1;if(n.url)seen[n.url]=1;return true});
    add.sort(function(a,b){return (Date.parse(b.publishedAt||'')||0)-(Date.parse(a.publishedAt||'')||0)});
    if(!j.hasMore||page>=6)st.done=true;
    if(!add.length){updMore();return;}
    S.news=S.news.concat(add);
    saveCache(m,{fetchedAt:S.fetchedAt||new Date(),news:S.news,keywords:S.keywords,brief:S.brief});
    updateHome();
  }catch(e){
    if(tok!==st.tok)return;
    st.loading=false;st.err=errMsg(e,'뉴스를 더 가져오지 못했어요.');updMore();
  }
}
function updMore(){
  var el=document.getElementById('more');if(!el||S.screen!=='home')return;
  var st=moreSt(S.market),real=S.mode==='live'||S.mode==='cached';
  var btn=function(label,fn){return h('button',{class:'rbtn glass',type:'button',onclick:fn},label)};
  if(!real||S.loading){el.replaceChildren();return;}
  if(st.loading)el.replaceChildren(skeletonCard(),h('p',{class:'more-t'},'뉴스 더 찾는 중…'));
  else if(st.err)el.replaceChildren(h('p',{class:'more-t'},st.err),btn('다시 시도',function(){st.err='';loadMore()}));
  else if(st.done||S.news.length>=150)el.replaceChildren(h('p',{class:'more-t'},'오늘 뉴스는 여기까지예요.'));
  else el.replaceChildren();
}
var moreTick=false;
window.addEventListener('scroll',function(){
  if(moreTick||S.screen!=='home')return;moreTick=true;
  requestAnimationFrame(function(){moreTick=false;
    var el=document.getElementById('more');if(!el)return;
    if(el.getBoundingClientRect().top<window.innerHeight+400)loadMore();
  });
},{passive:true});

/* ───────── 화면: 홈 ───────── */
function statusEl(){
  var busy=S.loading,live=S.mode==='live'&&!S.loading,cached=S.mode==='cached'||S.mode==='live';
  var txt=busy&&!cached?'뉴스 찾는 중…':busy?'새로 불러오는 중…':S.mode==='cached'?'이전 결과 · '+fmtClock(S.fetchedAt):live?'실시간 · '+fmtClock(S.fetchedAt):'샘플 데이터';
  return h('div',{class:'status',id:'status',role:'status','aria-live':'polite',title:txt+(S.note?' ('+S.note+')':'')},h('span',{class:'dot'+(busy?' busy':live?' live':''),'aria-hidden':'true'}),h('span',{class:'stx'},txt));
}
function newsCard(n,big){
  var meta=[n.source,timeAgo(n.publishedAt)].filter(Boolean).join(' · ');
  return h('button',{class:'ncard c-'+({'주식':'st','경제':'ec','환율':'fx'}[n.category]||'x')+(big?' big':''),type:'button',onclick:function(){openDetail(n)}},
    h('span',{class:'nbody'},h('span',{class:'nrow'},h('span',null,h('span',{class:'cat',style:'color:'+catColor(n.category)},n.category),sentBadge(n)),h('span',{class:'ntime'},meta)),
      h('span',{class:'nh'},n.headline),h('span',{class:'ns'},n.summary)));
}
function sentBadge(n){if(!n.sentiment)return null;return h('span',{class:'sent '+(n.sentiment==='호재'?'good':n.sentiment==='악재'?'bad':'mid')},n.sentiment);}
function skeletonCard(){return h('div',{class:'skc','aria-hidden':'true'},h('div',{class:'sk',style:'width:30%;margin-bottom:12px'}),h('div',{class:'sk',style:'width:90%;height:16px;margin-bottom:8px;animation-delay:.1s'}),h('div',{class:'sk',style:'width:100%;margin-bottom:6px;animation-delay:.2s'}),h('div',{class:'sk',style:'width:70%;animation-delay:.3s'}));}
function listEls(){
  if(S.loading&&(S.mode==='none'||S.mode==='sample'))return [1,2,3].map(skeletonCard);
  var items=S.news.filter(function(n){return S.filter==='전체'||n.category===S.filter});
  if(S.filter==='전체')items=items.slice(carN());
  if(!items.length)return [h('p',{class:'note'},'이 분야 뉴스는 지금 없어요.')];
  return items.map(function(n){return newsCard(n)});
}
function carN(){var l=S.news.length;return l>=4&&!(S.loading&&(S.mode==='none'||S.mode==='sample'))?Math.min(5,l-2):0}
function carCard(n,i,total){
  var t=(n.tickers||[])[0];
  var meta=[n.source,timeAgo(n.publishedAt)].filter(Boolean).join(' · ');
  var open=function(){openDetail(n)};
  return h('article',{class:'cc',role:'button',tabindex:'0','aria-label':(i+1)+' / '+total+', '+n.headline,onclick:open,onkeydown:function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}},
    h('div',{class:'cc-top'},
      h('div',{class:'cc-tags'},h('div',null,h('span',{class:'cat',style:'color:'+catColor(n.category)},n.category),sentBadge(n)),h('div',{class:'ntime',style:'text-align:left'},meta))),
    h('h3',{class:'cc-h'},n.headline),h('p',{class:'cc-s'},n.summary),
    t?h('div',{class:'cc-f'},h('span',{class:'tkc'},h('b',null,/^\d+$/.test(String(t.symbol))?t.name:t.symbol),h('span',{style:'color:'+(String(t.change).charAt(0)==='-'?'#1b64da':'#d22030')},t.change))):null);
}
function buildCar(items){
  var car=document.getElementById('car');if(!car)return;
  car.replaceChildren.apply(car,items.map(function(n,i){return carCard(n,i,items.length)}));
  car.scrollLeft=0;
}
function updateHome(){
  if(S.screen!=='home')return;
  var st=document.getElementById('status'),kw=document.getElementById('kw'),ls=document.getElementById('list'),nt=document.getElementById('foot');
  if(!st||!kw||!ls)return;
  st.replaceWith(statusEl());
  var sg=document.getElementById('seg');
  if(sg)sg.replaceChildren.apply(sg,['kr','us'].map(function(m){return h('button',{type:'button','aria-pressed':String(S.market===m),onclick:function(){setMarket(m)}},MK[m])}));
  kw.replaceChildren.apply(kw,S.keywords.map(function(k){return h('button',{class:'chip glass',type:'button',onclick:function(){openSearch(k)}},k)}));
  ls.replaceChildren.apply(ls,listEls());
  var tb=document.getElementById('tabs'),br=document.getElementById('brief'),hasData=S.mode==='live'||S.mode==='cached';
  var tcs=['전체'].concat(['주식','경제','환율'].filter(function(c){return S.news.some(function(n){return n.category===c})}));
  if(tcs.indexOf(S.filter)<0)S.filter='전체';
  tb.replaceChildren.apply(tb,hasData?tcs.map(function(c){return h('button',{class:'tab',type:'button','aria-pressed':String(S.filter===c),onclick:function(){S.filter=c;updateHome()}},c)}):[]);
  br.replaceChildren.apply(br,hasData&&S.brief?[h('div',{class:'brief'},
    h('div',{class:'bh'},h('div',null,h('div',{class:'bt'},'오늘의 한 줄 브리핑'),h('div',{class:'bs'},'지금 시장 분위기')),orbEl()),
    h('p',null,S.brief))]:[]);
  var cn=carN(),cw=document.getElementById('carw');
  if(cw){cw.hidden=cn===0;if(cn){var citems=S.news.slice(0,cn),ckey=citems.map(function(n){return n.headline}).join('|');if(cw.getAttribute('data-key')!==ckey){cw.setAttribute('data-key',ckey);buildCar(citems)}}}
  updMore();
  var stt=document.getElementById('stat');if(stt)stt.replaceChildren.apply(stt,statCells());
  nt.textContent=hasData?(noAi?'뉴스는 Google 뉴스 최신 기사예요. 호재·악재는 제목 단어로 자동 분류한 거라 틀릴 수 있어요.':'뉴스는 Google 뉴스에서 모아 AI가 쉽게 요약했어요.')+' 등락률은 Yahoo Finance 시세예요. 투자 판단의 근거로 쓰지 마세요.':'샘플 데이터예요. 실제 뉴스가 아니에요.'+(S.note?' ('+S.note+')':'');
}
function orbEl(){
  var ob=h('span',{class:'ob'},h('span',{class:'o1'}));
  return h('button',{class:'orb',type:'button','aria-label':'구슬 돌려보기',onclick:function(){
    if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    ob.animate([{transform:'rotate(0deg) scale(1)'},{transform:'rotate(360deg) scale(1.18)',offset:.35},{transform:'rotate(900deg) scale(1)'}],{duration:1400,easing:'cubic-bezier(.2,.8,.2,1)'});
  }},ob);
}
function smooth(){return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}
function statCells(){
  var empty=S.loading&&(S.mode==='none'||S.mode==='sample'),pad=function(n){return n<10?'0'+n:''+n};
  var cnt=function(k){return S.news.filter(function(n){return n.sentiment===k}).length};
  var cell=function(n,l,c){return h('div',{class:'sc'},h('div',{class:'sn'+(c?' '+c:'')},empty?'–':pad(n)),h('div',{class:'sl'},l))};
  return [cell(S.news.length,'오늘의 뉴스',''),cell(cnt('호재'),'호재','g'),cell(cnt('악재'),'악재','b')];
}
function navIco(paths){
  var ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');
  ['width','22','height','22','viewBox','0 0 24 24','fill','none','stroke','currentColor','stroke-width','2','stroke-linecap','round','stroke-linejoin','round','aria-hidden','true'].forEach(function(v,i,a){if(i%2===0)s.setAttribute(v,a[i+1])});
  paths.forEach(function(d){var e=document.createElementNS(ns,'path');e.setAttribute('d',d);s.appendChild(e)});
  return s;
}
function homeNav(){
  var btns=[];
  var items=[
    ['홈',['M3 11.5 12 4l9 7.5','M5 10v10h5v-6h4v6h5V10'],true,function(){if(S.screen!=='home')goHome();else window.scrollTo({top:0,behavior:smooth()})}],
    ['검색',['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z','M20 20l-4-4'],true,openFind],
    ['시장 지표',['M4 20h16','M7 16v-5','M12 16V7','M17 16v-8'],true,function(){if(S.screen!=='market')openMarket()}]
  ];
  var nav=h('nav',{class:'nav','aria-label':'하단 메뉴'});
  items.forEach(function(it,i){
    var b=h('button',{type:'button','aria-label':it[0],'aria-current':i===(S.screen==='market'?2:0)?'true':null,onclick:function(){
      if(it[2])btns.forEach(function(x,j){if(items[j][2])x.removeAttribute('aria-current')}),b.setAttribute('aria-current','true');
      it[3]();}},navIco(it[1]));
    btns.push(b);nav.append(b);
  });
  return nav;
}
function renderHome(){
  return h('div',{class:'screen'},
    h('div',{class:'hd'},h('div',{class:'hd-top'},h('div',{class:'seg',id:'seg',role:'group','aria-label':'시장 선택'})),h('div',{class:'stat',id:'stat'})),
    h('div',{id:'brief',class:'brief-wrap'}),
    h('section',{class:'cw',id:'carw',hidden:true,'aria-label':'핵심 뉴스'},h('div',{class:'ch'},h('h2',null,'핵심 뉴스')),
      h('div',{class:'kws',id:'kw'}),
      h('div',{class:'car',id:'car',role:'region','aria-roledescription':'carousel','aria-label':'핵심 뉴스 목록'})),
    h('div',{class:'shd'},h('h2',null,'오늘의 뉴스'),h('div',{id:'status'})),
    h('div',{class:'panel'},h('div',{class:'tabs',id:'tabs',role:'group','aria-label':'분야 필터'}),h('div',{class:'list',id:'list'}),h('div',{class:'more',id:'more'}),h('p',{class:'note',id:'foot'})));
}
function openFind(){
  searchTok++;S.screen='find';render();
  var q=document.getElementById('q2');if(q)q.focus();
}
function renderFind(){
  var go=function(){openSearch(S.searchInput)};
  var btn=h('button',{class:'sbtn',type:'button',hidden:!S.searchInput.trim(),onclick:go},'검색');
  var input=h('input',{type:'text',id:'q2','aria-label':'금융 용어 검색',placeholder:'궁금한 금융 용어를 검색해봐요',value:S.searchInput,enterkeyhint:'search',maxlength:'40',
    oninput:function(e){S.searchInput=e.target.value;btn.hidden=!S.searchInput.trim()},
    onkeydown:function(e){if(e.key==='Enter')go()}});
  return h('div',{class:'screen',style:'padding-bottom:40px'},
    h('div',{class:'bar'},h('button',{class:'back glass',type:'button','aria-label':'홈으로',onclick:goHome},'←'),h('div',{class:'fbar'},searchIcon(),input,btn)),
    h('div',{class:'sec',style:'padding-top:12px'},h('div',{class:'lbl'},'오늘의 키워드')),
    h('div',{class:'kwgrid'},S.keywords.map(function(k){return h('button',{class:'chip glass',type:'button',onclick:function(){S.searchInput=k;openSearch(k)}},k)})),
    h('p',{class:'note',style:'margin:18px 24px 0'},'어려운 금융 용어나 뉴스 속 낯선 말을 입력하면 쉬운 말로 설명해줘요.'));
}
function searchIcon(){
  var ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');
  s.setAttribute('width','17');s.setAttribute('height','17');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','#6b7684');s.setAttribute('stroke-width','2.5');s.setAttribute('stroke-linecap','round');s.setAttribute('aria-hidden','true');
  var c=document.createElementNS(ns,'circle');c.setAttribute('cx','11');c.setAttribute('cy','11');c.setAttribute('r','8');
  var l=document.createElementNS(ns,'line');l.setAttribute('x1','21');l.setAttribute('y1','21');l.setAttribute('x2','16.65');l.setAttribute('y2','16.65');
  s.append(c,l);return s;
}

/* ───────── 화면: 검색 ───────── */
async function openSearch(q){
  q=(q||'').trim().slice(0,40);if(!q)return;
  var tok=++searchTok;S.origin=S.screen==='find'?'find':'home';S.screen='search';S.query=q;S.aiText='';S.aiLoading=true;render();
  try{
    var j=await api('/api/explain?q='+encodeURIComponent(q),40000);
    if(tok!==searchTok)return;S.aiText=(j&&j.text||'').trim()||'설명을 만들지 못했어요.';
  }catch(e){if(tok!==searchTok)return;
    if(e&&e.code==='no_ai')S.aiText=TERMS[q]||('아직 "'+q+'" 설명이 사전에 없어요. 지금은 기본 용어 사전에 있는 말만 설명할 수 있어요.');
    else S.aiText=errMsg(e,'설명을 불러오는 데 실패했어요. 잠시 후 다시 시도해주세요.');}
  S.aiLoading=false;render();
}
function relatedNews(){
  var q=S.query.toLowerCase(),hit=S.news.filter(function(n){return (n.headline+' '+n.summary+' '+n.category).toLowerCase().indexOf(q)>=0});
  return (hit.length?hit:S.news).slice(0,3);
}
function renderSearch(){
  var body=S.aiLoading?h('div',{style:'display:flex;flex-direction:column;gap:9px'},[100,88,72,100,60].map(function(w,i){return h('div',{class:'sk',style:'width:'+w+'%;animation-delay:'+(i*.15)+'s'})})):h('p',null,hl(S.aiText,{}));
  return h('div',{class:'screen',style:'padding-bottom:40px'},
    h('div',{class:'bar'},h('button',{class:'back glass',type:'button','aria-label':S.origin==='find'?'검색으로':'홈으로',onclick:S.origin==='find'?openFind:goHome},'←'),h('div',{class:'q'},'"'+S.query+'"')),
    h('div',{class:'ai'},h('div',{class:'lbl'},noAi?'쉬운 설명':'AI 쉬운 설명'),body),
    h('div',{class:'sec'},h('div',{class:'lbl'},'관련 뉴스'+(S.mode==='sample'?' (샘플)':''))),
    h('div',{class:'col list'},relatedNews().map(function(n){return newsCard(n,true)})));
}

/* ───────── 화면: 상세 ───────── */
async function openDetail(n){
  var tok=++detailTok;S.screen='detail';S.selected=n;S.fb=null;S.detail={loading:true,pos:'',neg:'',err:''};render();
  try{
    var j=await api('/api/impact?h='+encodeURIComponent(n.headline.slice(0,120))+'&s='+encodeURIComponent(n.summary.slice(0,300)),40000);
    if(tok!==detailTok)return;
    var pos=j&&typeof j.positive==='string'?j.positive:'',neg=j&&typeof j.negative==='string'?j.negative:'';
    S.detail=pos?{loading:false,pos:pos,neg:neg,err:''}:{loading:false,pos:'',neg:'',err:'해석을 만들지 못했어요.'};
  }catch(e){if(tok!==detailTok)return;S.detail={loading:false,pos:'',neg:'',err:'',off:e&&e.code==='no_ai'};if(!S.detail.off)S.detail.err=errMsg(e,'해석을 불러오는 데 실패했어요.');}
  render();
}
function skCard(cls,label){
  return h('div',{class:cls,style:'animation:none'},h('div',{class:'lbl'},label),h('div',{style:'display:flex;flex-direction:column;gap:8px'},[100,85,70].map(function(w,i){return h('div',{class:'sk',style:'width:'+w+'%;animation-delay:'+(i*.15)+'s'})})));
}
function tickerCard(n){
  if(!n.tickers||!n.tickers.length)return null;
  return h('div',{class:'tk'},h('div',{class:'lbl'},'관련 종목'),
    n.tickers.map(function(t){var up=t.change.charAt(0)!=='-';
      return h('div',{class:'trow'},h('div',{class:'tl'},h('div',{class:'ti','aria-hidden':'true'},svgIcon(icoFor(n.category),28)),h('div',null,h('div',{class:'tsym'},t.symbol),h('div',{class:'tnm'},t.name))),
        h('div',null,h('div',{class:'tchg',style:'color:'+(up?'#d22030':'#1b64da')},t.change),h('div',{class:'tsub'},S.mode!=='sample'?'오늘':'샘플')));}),
    h('div',{class:'tfoot'},S.mode!=='sample'?'Yahoo Finance 시세 기준이라 조금 늦을 수 있어요. 오르면 빨강, 내리면 파랑이에요.':'샘플 값이에요. 실제 등락률이 아니에요.'));
}
function renderDetail(){
  var n=S.selected,d=S.detail,fb=S.fb,seen={},sumEl=hl(n.summary,seen);
  var link=n.url?h('a',{class:'ext glass',href:n.url,target:'_blank',rel:'noopener noreferrer','aria-label':'원문 기사 열기'},extIcon()):null;
  var ai;
  if(d.off){
    var T={
      '주식':['회사 실적이나 기대감이 좋아지면 투자자들이 주식을 더 사려고 해서 주가가 오를 수 있어요.','이미 많이 오른 상태라면 실망 매물이 나오거나, 기대만큼 결과가 안 나오면 주가가 떨어질 수 있어요.'],
      '경제':['경기가 좋아지거나 금리 부담이 줄면 기업 실적과 소비가 늘어 주식 시장에 도움이 될 수 있어요.','물가가 오르거나 금리가 높게 유지되면 돈 빌리는 부담이 커져 기업과 가계가 힘들어질 수 있어요.'],
      '환율':['환율이 오르면(원화 약세) 수출 기업은 같은 물건을 팔아도 원화로 더 많이 벌 수 있어요.','환율이 오르면 수입품 가격과 해외여행 비용이 비싸지고, 외국인 투자자가 한국 주식을 팔 수 있어요.']
    }[n.category]||['좋은 흐름이 이어지면 시장 분위기가 밝아질 수 있어요.','예상과 다르게 흘러가면 시장이 불안해질 수 있어요.'];
    var tag=n.sentiment==='호재'?' (이 뉴스는 호재 쪽이에요)':n.sentiment==='악재'?' (이 뉴스는 악재 쪽이에요)':'';
    ai=[h('div',{class:'pos'},h('div',{class:'lbl'},'📈 긍정적 영향'+(n.sentiment==='호재'?tag:'')),h('p',null,hl(T[0],seen))),
      h('div',{class:'neg'},h('div',{class:'lbl'},'📉 부정적 영향'+(n.sentiment==='악재'?tag:'')),h('p',null,hl(T[1],seen))),
      n.url?h('a',{class:'wbtn',href:n.url,target:'_blank',rel:'noopener noreferrer'},'기사 원문 보기 ↗'):null];
  }
  else if(d.loading)ai=[skCard('pos','📈 긍정적 영향'),skCard('neg','📉 부정적 영향')];
  else if(d.err)ai=[h('div',{class:'dcard'},h('p',{class:'err'},d.err))];
  else ai=[h('div',{class:'pos'},h('div',{class:'lbl'},'📈 긍정적 영향'),h('p',null,hl(d.pos,seen))),d.neg?h('div',{class:'neg'},h('div',{class:'lbl'},'📉 부정적 영향'),h('p',null,hl(d.neg,seen))):null];
  var meta=[n.source,timeAgo(n.publishedAt)].filter(Boolean).join(' · ');
  return h('div',{class:'screen',style:'padding-bottom:52px'},
    h('div',{class:'bar',style:'padding-bottom:12px'},h('button',{class:'back glass',type:'button','aria-label':'홈으로',onclick:goHome},'←'),
      h('span',{class:'cat',style:'color:'+catColor(n.category)+';letter-spacing:.5px'},n.category),h('span',{class:'ntime',style:'margin-left:auto'},meta),link),
    h('div',{class:'col'},
      h('div',{class:'dcard'},h('h2',null,n.headline),n.summary?h('p',null,sumEl):null),
      ai,tickerCard(n),
      h('div',{class:'fb'},h('h3',null,'도움이 됐나요?'),
        h('div',{class:'fbr'},h('button',{type:'button','aria-pressed':String(fb==='helpful'),onclick:function(){if(!S.fb){S.fb='helpful';render()}}},'👍 됐어요'),
          h('button',{type:'button','aria-pressed':String(fb==='not'),onclick:function(){if(!S.fb){S.fb='not';render()}}},'👎 아니요')),
        fb?h('div',{class:'thanks'},fb==='helpful'?'피드백 감사해요! 더 잘 설명할게요 😊':'알려주셔서 감사해요. 더 노력할게요!'):null)));
}
function extIcon(){
  var ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');
  s.setAttribute('width','15');s.setAttribute('height','15');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','#4e5968');s.setAttribute('stroke-width','2.2');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('aria-hidden','true');
  [['path',{d:'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'}],['polyline',{points:'15 3 21 3 21 9'}],['line',{x1:'10',y1:'14',x2:'21',y2:'3'}]].forEach(function(p){var e=document.createElementNS(ns,p[0]);for(var k in p[1])e.setAttribute(k,p[1][k]);s.appendChild(e)});
  return s;
}

/* ───────── 화면: 시장 지표 ───────── */
var MKT_KEYS=[['SPX','S&P 500',''],['FG','CNN 공포탐욕지수',''],['USDKRW','원달러 환율','원'],['US10Y','미국 10년물 국채 금리','%'],['KOSPI','코스피',''],['BTC','비트코인','달러'],['IXIC','나스닥 종합지수',''],['WTI','WTI 유가','달러'],['GOLD','금 선물 가격','달러']];
var MKT={items:{},fg:null,fetchedAt:null,loading:false,err:''},mktTok=0,lastMktAuto=0;
function mktOld(t){return MKT.fetchedAt&&t&&t<MKT.fetchedAt.getTime()-60000?h('div',{class:'mp'},'이전 값'):null}
function cleanMkt(raw){
  var ok={},keys=MKT_KEYS.map(function(k){return k[0]}),chRe=/^[+\-−–]?\d{1,4}([.,]\d{1,3})?(%|bp)$/i;
  (Array.isArray(raw&&raw.items)?raw.items:[]).forEach(function(it){
    if(!it||keys.indexOf(it.key)<0||it.key==='FG')return;
    var v=typeof it.value==='number'?it.value:parseFloat(String(it.value||'').replace(/,/g,''));
    if(!isFinite(v)||v<=0)return;
    var ch=typeof it.change==='string'?it.change.trim().replace('−','-').replace('–','-').replace(/\s/g,''):'';
    ok[it.key]={value:v,change:chRe.test(ch)?ch:'',t:typeof it.t==='number'?it.t:Date.now()};
  });
  var fg=null,f=raw&&raw.fg;
  if(f){var fv=typeof f.value==='number'?f.value:parseFloat(f.value);
    if(isFinite(fv)&&fv>=0&&fv<=100){var labs=['극단적 공포','공포','중립','탐욕','극단적 탐욕'];
      var pv=typeof f.prev==='number'?f.prev:parseFloat(f.prev);
      fg={value:Math.round(fv),label:labs.indexOf(f.label)>=0?f.label:'',prev:isFinite(pv)&&pv>=0&&pv<=100?Math.round(pv):null,t:typeof f.t==='number'?f.t:Date.now()};}}
  return {items:ok,fg:fg};
}
function saveMkt(){try{localStorage.setItem('nudge-web-mkt-v1',JSON.stringify({t:MKT.fetchedAt.toISOString(),items:MKT.items,fg:MKT.fg}))}catch(e){}}
function readMkt(){
  try{var c=JSON.parse(localStorage.getItem('nudge-web-mkt-v1')||'null');if(!c)return;
    var d=new Date(c.t);if(isNaN(d.getTime()))return;
    var items=[];for(var k in (c.items||{}))items.push({key:k,value:c.items[k].value,change:c.items[k].change,t:c.items[k].t});
    var cl=cleanMkt({items:items,fg:c.fg});
    if(!Object.keys(cl.items).length&&!cl.fg)return;
    MKT.items=cl.items;MKT.fg=cl.fg;MKT.fetchedAt=d;
  }catch(e){}
}
async function loadMarket(){
  var tok=++mktTok;MKT.loading=true;MKT.err='';updMkt();
  try{
    var j=await api('/api/market',45000);if(tok!==mktTok)return;
    var c=cleanMkt(j);
    if(!Object.keys(c.items).length&&!c.fg){MKT.loading=false;MKT.err='지표를 찾지 못했어요.';updMkt();return;}
    MKT.items=Object.assign({},MKT.items,c.items);MKT.fg=c.fg||MKT.fg;MKT.fetchedAt=new Date();MKT.loading=false;saveMkt();updMkt();
  }catch(e){
    if(tok!==mktTok)return;
    MKT.loading=false;MKT.err=errMsg(e,'지표를 가져오지 못했어요.');updMkt();
  }
}
function mktStale(){return !MKT.fetchedAt||Date.now()-MKT.fetchedAt.getTime()>=5*60000}
function openMarket(){
  detailTok++;searchTok++;S.screen='market';
  if(!MKT.fetchedAt)readMkt();
  render();
  if(!MKT.loading&&mktStale()){lastMktAuto=Date.now();loadMarket();}
}
function fmtMkt(k,v){var d=k==='BTC'?0:k==='US10Y'?3:(k==='USDKRW'||k==='GOLD')?1:2;return v.toLocaleString('en-US',{minimumFractionDigits:k==='US10Y'?2:d,maximumFractionDigits:d})}
function chgPill(ch){
  if(!ch)return null;var n=parseFloat(ch.replace(/[^0-9.\-]/g,''));
  var dir=n>0?'up':n<0?'dn':'flat',abs=ch.replace(/^[+\-]/,'');
  return h('span',{class:'mchg '+dir},(dir==='up'?'▲ ':dir==='dn'?'▼ ':'')+abs);
}
function mktCell(k){
  var key=k[0],label=k[1],unit=k[2],busy=MKT.loading&&!MKT.fetchedAt;
  if(busy)return h('div',{class:'mc','aria-hidden':'true'},h('div',{class:'ml'},label),h('div',{class:'sk',style:'width:80%;height:18px'}),h('div',{class:'sk',style:'width:50%;animation-delay:.15s'}));
  if(key==='FG'){var f=MKT.fg;
    if(!f)return h('div',{class:'mc'},h('div',{class:'ml'},label),h('div',{class:'mv'},'–'));
    return h('div',{class:'mc'},h('div',{class:'ml'},label),h('div',{class:'mv'},String(f.value),f.label?h('small',null,f.label):null),
      h('div',{class:'fgbar','aria-hidden':'true'},h('i',{style:'left:'+f.value+'%'})),
      f.prev!=null?h('div',{class:'mp'},'전일 '+f.prev):null,mktOld(f.t));}
  var it=MKT.items[key];
  if(!it)return h('div',{class:'mc'},h('div',{class:'ml'},label),h('div',{class:'mv'},'–'));
  return h('div',{class:'mc'},h('div',{class:'ml'},label),h('div',{class:'mv'},fmtMkt(key,it.value),unit?h('small',null,unit):null),chgPill(it.change),mktOld(it.t));
}
function mktStatus(){
  var busy=MKT.loading,has=!!MKT.fetchedAt;
  var txt=busy?(has?'새로 불러오는 중…':'지표 불러오는 중…'):has?'업데이트 · '+fmtClock(MKT.fetchedAt):(MKT.err||'아직 불러온 값이 없어요');
  return [h('span',{class:'dot'+(busy?' busy':has?' live':''),'aria-hidden':'true'}),h('span',{class:'stx'},txt)];
}
function updMkt(){
  if(S.screen!=='market')return;
  var st=document.getElementById('mkst'),gr=document.getElementById('mkgrid'),er=document.getElementById('mkerr');
  if(st)st.replaceChildren.apply(st,mktStatus());
  if(gr)gr.replaceChildren.apply(gr,MKT_KEYS.map(mktCell));
  if(er)er.textContent=MKT.err&&MKT.fetchedAt?MKT.err+' 이전 값을 보여드려요.':'';
}
function renderMarket(){
  return h('div',{class:'screen',style:'padding-bottom:120px'},
    h('div',{class:'hd mkhd'},h('h1',null,h('span',null,'시장 지표'))),
    h('div',{class:'mhead'},h('h2',null,'핵심 숫자'),h('div',{class:'status',id:'mkst',role:'status','aria-live':'polite'})),
    h('div',{class:'mgrid',id:'mkgrid'}),
    h('p',{class:'note',id:'mkerr',style:'margin:12px 24px 0'}),
    h('p',{class:'note',style:'margin:8px 24px 0'},'지수·환율·원자재·비트코인은 Yahoo Finance, 공포탐욕지수는 CNN 기준이에요. 몇 분 늦을 수 있어요. 오르면 빨강, 내리면 파랑이에요. 투자 판단의 근거로 쓰지 마세요.'));
}
setInterval(function(){
  if(S.screen!=='market'||document.hidden||MKT.loading)return;
  var now=Date.now();if(now-lastMktAuto<5*60000||!mktStale())return;
  lastMktAuto=now;loadMarket();
},60000);

/* ───────── 용어 바텀시트 ───────── */
var lastFocus=null;
function openTerm(t){lastFocus=document.activeElement;S.term={word:t,def:TERMS[t]};renderSheet();}
function closeTerm(){S.term=null;renderSheet();if(lastFocus&&lastFocus.focus&&document.contains(lastFocus))lastFocus.focus();}
function renderSheet(){
  var root=document.getElementById('sheetRoot');
  if(!S.term){root.replaceChildren();return;}
  var ok=h('button',{class:'ok',type:'button',onclick:closeTerm},'확인');
  root.replaceChildren(h('div',{class:'ov',onclick:closeTerm},
    h('div',{class:'sheet',role:'dialog','aria-modal':'true','aria-labelledby':'tw',onclick:function(e){e.stopPropagation()}},
      h('div',{class:'grip'}),h('div',{class:'badge'},'용어 설명'),h('h2',{id:'tw'},S.term.word),h('p',null,S.term.def),ok)));
  ok.focus();
}
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&S.term)closeTerm()});

/* ───────── 라우팅 ───────── */
function goHome(){detailTok++;searchTok++;S.screen='home';S.searchInput='';render();}
function render(){
  var app=document.getElementById('app');
  var el=S.screen==='find'?renderFind():S.screen==='search'?renderSearch():S.screen==='detail'?renderDetail():S.screen==='market'?renderMarket():renderHome();
  app.classList.toggle('home',S.screen==='home'||S.screen==='market');
  app.classList.toggle('detail',S.screen==='detail');
  app.replaceChildren(el);
  if(S.screen==='home'){app.append(homeNav());updateHome();}
  else if(S.screen==='market'){app.append(homeNav());updMkt();}
  window.scrollTo(0,0);
}

try{if(localStorage.getItem('nudge-market')==='us')S.market='us'}catch(e){}
(function(){var c=readCache(S.market);S.keywords=DEFAULT_KW[S.market].slice();if(c)Object.assign(S,c);})();
render();
loadLive(false);

/* ───────── 자동 새로고침: 화면이 보일 때 10분마다 ───────── */
function autoTick(){
  if(document.hidden||S.loading||window.scrollY>400)return;
  var now=Date.now();
  if(now-lastAuto<AUTO_MS)return;
  if(S.fetchedAt&&now-S.fetchedAt.getTime()<AUTO_MS)return;
  lastAuto=now;loadLive(true);
}
setInterval(autoTick,60000);
document.addEventListener('visibilitychange',autoTick);

if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})});}
})();
