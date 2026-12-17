/* =========================================================
   第1部「横波」ステップ0〜8（learn/01-part1-transverse.md、WAVE-L-F-10〜F-15）
   どのステップも「問い → 操作 → 確かめる」。画面の文言は問いと操作の指示だけにし、結論は言わない。
   打点・予想・記録は共通部品 A.study を使う。
   ========================================================= */
(function(A){
'use strict';
var S=A.study, L=A.labels, G=A.gen;
var P = A.part1 = {step:0, reached:0};
var NAMES=['好きな瞬間で止める','1つの玉を追う','その場所だけを残す','点を打って予想する','記録して比べる','★の瞬間をさがす','2か所を比べる','向きの違う波','形がちがう山','実写でやってみる'];
var ADV=5;
/* 名前が付くまでは「右の記録」と呼ぶ（WAVE-L-F-17） */
function rec(){ return A.naming.yt ? '右の<b>y-t図</b>' : '右の<b>記録</b>'; }            // ステップ2で1回のタップで進めるコマ数（1周期60コマを12回で打つ、WAVE-L-Q-02）
var st={};            // ステップごとの答えの記録

function body(html){ A.$('#lBody').innerHTML=html; }
function q(text, choices, id){
  return '<div class="q"><b>'+text+'</b><div class="choices" id="'+id+'">'+
    choices.map(function(c,i){ return '<button class="btn sm" data-i="'+i+'">'+c+'</button>'; }).join('')+'</div></div>';
}
function onChoice(id, fn){
  A.$$('#'+id+' button').forEach(function(b){
    b.addEventListener('click',function(){
      if(b.parentNode.dataset.done) return;
      fn(+b.dataset.i, b);
    });
  });
}
function mark(id, pick, correct){
  var box=A.$('#'+id); if(!box) return; box.dataset.done='1';
  A.$$('button',box).forEach(function(b){
    var i=+b.dataset.i;
    b.classList.remove('sel','ok','ng');
    if(correct==='wait'){ if(i===pick) b.classList.add('sel'); b.disabled=i!==pick; return; }   // 確かめるまで正誤は見せない
    if(i===pick) b.classList.add(i===correct||correct==null?'ok':'ng');
    else if(i===correct && pick!==correct) b.classList.add('ok');
    b.disabled = i!==pick && i!==correct;
  });
}
function result(html){ var r=A.$('#lRes'); if(r) r.innerHTML=html; }

/* ---------- 共通の道具：ステップごとに y-x図・y-t図のタップの意味を変える ---------- */
var mode={vid:null, yt:null};       // function(p) を入れる。false を返すとふつうの操作（位置線の移動・時刻の移動）
var tool = {
  kind:'learn',
  vidDown:function(p,e){ if(S.tapMode) return S.tool.vidDown(p,e); return mode.vid ? mode.vid(p) : undefined; },
  ytDown:function(p,e){ if(S.predMode) return S.tool.ytDown(p,e); return mode.yt ? mode.yt(p) : false; },
  ytMove:function(p,e){ return S.tool.ytMove(p,e); },
  ytUp:function(p,e){ S.tool.ytUp(p,e); }
};

function showYt(on){ A.$('#ytPane').classList.toggle('off',!on); }
function transport(on){ A.show('#transport',on); }
function setLine(x){ A.lines=[{x:x}]; A.emit('lines'); }
function ensure(id){ if(!A.src || A.src.id!==id){ G.open(id); S.reset(); S.enabled=true; A.lines=[]; A.emit('lines'); return true; } return false; }
function nearestBall(x){ var b=G.BALLS[0]; G.BALLS.forEach(function(v){ if(Math.abs(v-x)<Math.abs(b-x)) b=v; }); return b; }
/* 線の場所が t=0 のあと最初に山（いちばん上）になるコマ */
function firstCrest(x, from){
  var N=A.N(), best=-1;
  for(var f=Math.max(1,from||0); f<N-1; f++){
    var a=G.disp(f-1,x), b=G.disp(f,x), c=G.disp(f+1,x);
    if(b>=a && b>c && b>G.AMP*0.8){ best=f; break; }
  }
  return best;
}

/* ---------- 画面 ---------- */
function setNav(ok){
  A.$('#lNext').disabled = !ok || S.busy();
  A.$('#lBack').disabled = P.step<=0 || S.busy();
  A.$('#lNext').textContent = P.step===9 ? 'メニューへ' : '次へ';
  if(ok) P.reached=Math.max(P.reached, P.step+1);
  A.$$('#lSteps li').forEach(function(li){
    var n=+li.dataset.step;
    li.classList.toggle('on', n===P.step);
    li.classList.toggle('done', n!==P.step && n<P.reached);
  });
}
function okNow(){
  var k=P.step, s=st[k]||{};
  if(k===0) return (s.stops||0)>=2;
  if(k===1) return s.answered;
  if(k===2) return s.dimmed;
  if(k===3) return S.pred.length>1 || S.dotCount()>=Math.floor(A.N()/ADV);
  if(k===4) return S.recorded && A.naming.yt && !!s.T && !!s.lam;
  if(k===5) return s.answered;
  if(k===6) return s.checked;
  if(k===7) return s.r && s.r.checked && s.l && s.l.checked;
  if(k===8) return s.recorded;
  return true;
}
function nav(){ setNav(okNow()); }

/* ---------- 各ステップ ---------- */
var STEPS=[];

/* 0：y-x図に名前を付ける（WAVE-L-F-16） */
STEPS[0]=function(){
  ensure('right'); A.lines=[]; A.emit('lines');
  var s=st[0]=st[0]||{stops:0};
  L.showT=true; L.showX=false; L.ball=null; L.trail=false; L.arrow=0;
  L.ghosts = s.first!=null ? [s.first] : [];
  showYt(false); transport(false);
  mode.vid=function(){ return true; };
  function draw(){
    var first=s.stops===0;
    body('<p>'+(first ? '▶ で波を動かして、好きなところで「止める」を押しましょう。' :
        (s.stops===1 ? 'もう一度動かして、<b>別の瞬間</b>でも止めてみましょう。' : 'もう一度止めることもできます。'))+'</p>'+
      '<div class="row"><button class="btn primary bigbtn" id="lPlay0"></button></div>');
    var b=A.$('#lPlay0');
    var lab=function(){ b.textContent = A.isPlaying() ? '■ 止める' : '▶ 動かす'; };
    lab();
    b.addEventListener('click',function(){
      if(!A.isPlaying()){ A.play(); lab(); return; }
      A.stop(); lab();
      var t=A.timeOf(A.cur).toFixed(2);
      var html = s.stops===0 ?
        '<div>時刻 <b class="tcol">t = '+t+' s</b> の、波の形。<br>横軸は場所 <b class="xcol">x</b>、縦軸はつりあいの位置からのずれ（変位）<b>y</b>。</div><div class="big">これを <b>y-x図</b> といいます</div>' :
        '<div>時刻 <b class="tcol">t = '+t+' s</b> の、波の形。</div><div class="big">これも <b>y-x図</b> です</div>'+
        '<div style="margin-top:6px">y-x図は、<b>時刻 t を1つに決めて</b>（止めて）、各場所の変位を並べた図です。止める時刻がちがえば、y-x図もちがいます。</div>'+
        (s.first!=null ? '<div class="small mut" style="margin-top:6px">うすい点線は、1回目に止めた t = '+A.timeOf(s.first).toFixed(2)+' s の y-x図です。</div>' : '');
      var fNow=A.cur;
      A.naming.show('yx', html, function(){
        if(s.first==null){ s.first=fNow; L.ghosts=[fNow]; A.view.renderOv(); }   // 1回目の形をうすく残す
        s.stops++; draw(); nav();
      });
    });
    nav();
  }
  draw();
};

/* 1：1つの玉を追う */
STEPS[1]=function(){
  ensure('right'); A.lines=[]; A.emit('lines');
  L.showT=true; L.showX=false; L.ball=st[1]&&st[1].ball; L.trail=!!(st[1]&&st[1].answered); L.arrow=0;
  showYt(false); transport(true);
  A.maxLines=1;
  mode.vid=function(p){
    var b=nearestBall(p.x);
    if(Math.abs(A.view.sx2c(b)-A.view.sx2c(p.x))>24) return true;
    st[1]=st[1]||{}; st[1].ball=b; L.ball=b; A.view.renderOv(); draw();
    return true;
  };
  function draw(){
    var s=st[1]||{};
    body('<p><b class="tcol">t = 0</b> の <b>y-x図</b> の玉を1つ選んで、タップしましょう。選んだ玉に色が付きます。</p>'+
      '<p>▶ で再生して、その玉を目で追いましょう。</p>'+
      (s.ball!=null ? q('選んだ玉は、右へ進んでいきましたか？',['進んでいった','進んでいない'],'c0') : '')+
      '<div class="result" id="lRes"></div>');
    if(s.ball!=null){
      if(s.answered){ mark('c0',s.pick,null); res(); }
      onChoice('c0',function(i){
        s.answered=true; s.pick=i; mark('c0',i,null);
        L.trail=true; A.view.renderOv(); res(); nav();
      });
    }
    nav();
  }
  function res(){ result('選んだ玉が通った場所を、すべて重ねて表示しました。<br>あなたの答え：'+(st[1].pick?'進んでいない':'進んでいった')); }
  draw();
};

/* 1：その場所だけを残す */
STEPS[2]=function(){
  ensure('right');
  var s=st[2]=st[2]||{};
  var b=(st[1]&&st[1].ball)||G.BALLS[11];
  setLine(b); L.ball=b; L.trail=false; L.showX=false; L.arrow=0;
  showYt(false); transport(true);
  mode.vid=function(){ return true; };       // 線は動かさない
  body('<p>選んだ玉の場所に、縦の線を置きました。</p>'+
    '<p>「その場所だけを残す」を押して、▶ で再生しましょう。</p>'+
    '<button class="btn" id="lDim"></button>'+
    '<div class="q" id="lSolve2"'+(s.dimmed?'':' style="display:none"')+'><b>確かめよう</b>'+
    '<p>波を伝えている玉の並びを <b>媒質</b> といいます。▶ で再生して、この場所の媒質（玉）は<b>上下に動くだけ</b>で、右へは進んでいかないことを確かめましょう。</p></div>');
  var btn=A.$('#lDim');
  var lab=function(){ btn.textContent=S.dimOn()?'全体を見る':'その場所だけを残す'; };
  lab();
  btn.addEventListener('click',function(){ S.setDim(!S.dimOn()); lab(); s.dimmed=true; A.$('#lSolve2').style.display=''; nav(); });
  nav();
};

/* 2：点を打って予想する */
STEPS[3]=function(){
  ensure('right');
  if(!A.lines.length) setLine((st[1]&&st[1].ball)||G.BALLS[11]);
  L.ball=null; L.showX=true; L.arrow=0;
  showYt(true); transport(false);
  S.tapMode=true; S.adv=function(){ return ADV; };
  A.ytLocked=true;
  if(!S.recorded) A.ytReveal={upto:0};
  mode.vid=null;
  S.onDot=function(){ counts(); nav(); };
  S.onWrap=function(){ A.toast('最後まで打ちました。最初のコマにもどります'); };
  body('<p>線の上で、玉がある高さを、左の<b>y-x図</b>でタップしましょう。タップすると'+rec()+'に点が打たれて、少し先のコマへ進みます。</p>'+
    '<p class="small">打った点：<b id="lDotN">0</b> 個</p>'+
    '<div class="row"><button class="btn sm" id="lUndo">1つもどる</button></div>'+
    '<div class="q"><b>何点か打ったら、続きを予想しましょう。</b><div class="row"><button class="btn" id="lPred">続きを予想して描く</button></div>'+
    '<p class="mut small" id="lPredHint"></p></div>');
  A.$('#lUndo').addEventListener('click',function(){ S.undoDot(); counts(); nav(); });
  A.$('#lPred').addEventListener('click',function(){
    S.predMode=!S.predMode; this.classList.toggle('on',S.predMode);
    A.$('#lPredHint').textContent = S.predMode ? rec()+'の上を、左から右へなぞって描きます。' : '';
  });
  function counts(){ var n=S.dotCount(); A.$('#lDotN').textContent=n; A.$('#lPred').disabled=n<3; }
  counts();
  nav();
};

/* 3：記録して比べる */
STEPS[4]=function(){
  ensure('right');
  L.showX=true; L.ball=null; L.arrow=0;
  showYt(true); transport(false);
  S.tapMode=false; S.predMode=false; A.ytLocked=true;
  if(!S.recorded) A.ytReveal={upto:0};
  body('<p>左の図の「▶ 記録をはじめる」を押すと、線の場所の玉の動きが、'+rec()+'に記録されていきます。</p>'+
    '<p>あなたが打った点と予想の線と、比べましょう。</p>'+
    '<div class="result" id="lRes"></div>'+
    '<div class="row small"><label>速さ <select id="lSpeed"><option value="slow">ゆっくり</option><option value="normal" selected>ふつう</option><option value="fast">はやい</option></select></label></div>'+
    '<div class="row"><button class="btn sm" id="lSkip">最後までとばす</button></div>'+
    '<div id="lMeas"></div>');
  var s=st[4]=st[4]||{};
  /* 記録と名前のあとで、周期と波長を測る */
  function crestFrames(x){ var out=[], f=1; while(true){ var c=firstCrest(x,f); if(c<0) break; out.push(c); f=c+2; } return out; }
  function crestXs(f){
    var out=[]; for(var x=2; x<A.src.W-2; x++){ var a=G.disp(f,x-1), b=G.disp(f,x), c=G.disp(f,x+1); if(b>=a && b>c && b>G.AMP*0.8) out.push(x); }
    return out;
  }
  function ready(){ return S.recorded && A.naming.yt; }
  function meas(){
    var box=A.$('#lMeas'); if(!box) return;
    if(!ready()){ box.innerHTML=''; return; }
    if(S.dimOn()) S.setDim(false);                       // 測るときは全体を見せる
    var cm=function(px){ return Math.round(px/A.src.pxPerM*1000)/10; };
    box.innerHTML='<div class="q"><b>くり返しの時間と長さ</b>'+
      '<p>y-t図で、山から次の山までの時間を <b>周期</b> <i>T</i> といいます。y-x図で、山から次の山までの距離を <b>波長</b> <i>λ</i> といいます。</p>'+
      '<p>右の <b>y-t図</b> で、となり合う山を2つタップして周期を測りましょう。'+(s.T?'<br><b class="tcol">T = '+s.T.toFixed(1)+' s</b>':'')+'</p>'+
      '<p>左の <b>y-x図</b> で、となり合う山を2つタップして波長を測りましょう。'+(s.lam?'<br><b class="xcol">λ = '+cm(s.lam)+' cm</b>':'')+'</p>'+
      (s.T&&s.lam?'<p class="small">周期は「場所を決めて見たときの、くり返しの時間」、波長は「時刻を決めて見たときの、くり返しの長さ」です。</p>':'')+'</div>';
    L.meas=L.meas||{};
    if(s.T && !L.meas.yt) L.meas.yt={fs:s.fsT, label:'T = '+s.T.toFixed(1)+' s'};
    if(s.lam && !L.meas.yx) L.meas.yx={f:s.fLam, xs:s.xsLam, label:'λ = '+cm(s.lam)+' cm'};
  }
  mode.yt=function(p){
    if(!ready() || S.busy()) return false;
    var f=A.yt.c2f(p.cx), list=crestFrames(A.lines[0].x), best=-1, bd=1e9;
    list.forEach(function(c,i){ var d=Math.abs(c-f); if(d<bd){bd=d; best=i;} });
    if(best<0 || bd>10){ A.toast('y-t図の山（いちばん上）をタップしましょう'); return true; }
    L.meas=L.meas||{};
    var m=L.meas.yt;
    if(!m || m.fs.length>=2) m=L.meas.yt={fs:[], idx:[]};
    m.fs.push(list[best]); m.idx.push(best);
    if(m.fs.length===2){
      if(Math.abs(m.idx[0]-m.idx[1])!==1){ A.toast('となり合う山を2つ選びましょう'); L.meas.yt={fs:[list[best]], idx:[best]}; }
      else { m.fs.sort(function(a,b){return a-b;}); s.fsT=m.fs.slice(); s.T=(m.fs[1]-m.fs[0])/A.src.fps; m.label='T = '+s.T.toFixed(1)+' s'; meas(); nav(); }
    }
    A.yt.renderOv(); return true;
  };
  mode.vid=function(p){
    if(!ready() || S.busy()) return true;
    A.stop();
    var f=A.cur, list=crestXs(f), best=-1, bd=1e9;
    list.forEach(function(x,i){ var d=Math.abs(x-p.x); if(d<bd){bd=d; best=i;} });
    if(best<0 || bd>24){ A.toast('y-x図の山（いちばん上）をタップしましょう'); return true; }
    L.meas=L.meas||{};
    var m=L.meas.yx;
    if(!m || m.f!==f || m.xs.length>=2) m=L.meas.yx={f:f, xs:[], idx:[]};
    m.xs.push(list[best]); m.idx.push(best);
    if(m.xs.length===2){
      if(Math.abs(m.idx[0]-m.idx[1])!==1){ A.toast('となり合う山を2つ選びましょう'); L.meas.yx={f:f, xs:[list[best]], idx:[best]}; }
      else { m.xs.sort(function(a,b){return a-b;}); s.fLam=f; s.xsLam=m.xs.slice(); s.lam=m.xs[1]-m.xs[0]; m.label='λ = '+(Math.round(s.lam/A.src.pxPerM*1000)/10)+' cm'; meas(); nav(); }
    }
    A.view.renderOv(); return true;
  };
  meas();
  function start(){
    S.record(A.$('#lSpeed').value).then(function(done){ transport(S.recorded); if(done) nameYt(); else if(!S.recorded) A.cta.show('▶ 記録をはじめる', start); nav(); });
    nav();
  }
  if(!S.recorded) A.cta.show('▶ 記録をはじめる', start);
  A.$('#lSkip').addEventListener('click',function(){ A.cta.hide(); S.finish(); transport(true); nameYt(); meas(); nav(); });
  if(S.recorded) transport(true);
  if(A.naming.yt) result('右の図が <b>y-t図</b> です。打った点と予想の線と比べましょう。');
  nav();
  /* 記録が終わったら y-t図に名前を付ける（WAVE-L-F-17） */
  function nameYt(){
    if(A.naming.yt){ meas(); nav(); return; }
    var x=L.xText(A.lines[0].x);
    setTimeout(function(){
      A.naming.show('yt',
        '<div>場所 <b class="xcol">'+x+'</b> の、時刻ごとの変位。<br>横軸は時刻 <b class="tcol">t</b>、縦軸はつりあいの位置からのずれ（変位）<b>y</b>。</div><div class="big">これを <b>y-t図</b> といいます</div>'+
        '<div style="margin-top:6px">y-t図は、<b>場所 x を1つに決めて</b>、時刻ごとの変位を並べた図です。時刻を1つに決めた y-x図とは、決めるものが入れかわっています。</div>',
        function(){ result('右の図が <b>y-t図</b> です。打った点と予想の線と比べましょう。'); meas(); nav(); });
    }, 350);
  }
};

/* 4：y-t図から y-x図へ */
STEPS[5]=function(){
  ensure('right');
  if(!A.lines.length) setLine(G.BALLS[11]);
  var s=st[5]=st[5]||{}, x=A.lines[0].x;
  L.showX=true; L.ball=null; L.arrow=0;
  showYt(true); transport(true);
  S.tapMode=false; S.predMode=false; S.showMine=false; A.ytLocked=false; A.ytReveal=null;
  S.setDim(false);
  var T4=Math.round(G.T*G.FPS/4), N=A.N();
  /* 基本：★は山。発展：★は変位0（上がっていく途中）。候補は★の瞬間と、そこから T/4、T/2 ずらした瞬間 */
  function setup(kind){
    var q=s[kind]=s[kind]||{};
    if(q.f==null){
      q.f = kind==='adv' ? firstZeroUp(x, 8) : firstCrest(x, 8);
      if(q.f<0) q.f = kind==='adv' ? firstZeroUp(x,0) : firstCrest(x,0);
      q.cands=shuffle([q.f, (q.f+T4)%N, (q.f+2*T4)%N]);
    }
    return q;
  }
  var kind = 'basic', qz=setup(kind), fc=qz.f;
  L.star={f:fc, y:G.Y0-G.disp(fc,x)};
  mode.vid=function(){ return true; };
  mode.yt=function(p){
    var f=Math.floor(A.yt.c2f(p.cx));
    if(Math.abs(f-fc)<=2){ A.stop(); A.goto(fc); result(resText()+'<br>y-x図が ★ の瞬間に切り替わりました。'); nav(); return true; }
    return false;
  };
  var title = '右の y-t図の ★ の瞬間、y-x図はどんな形でしょう？';
  body('<p>▶ で動かして、時刻とともに波の形がどう変わるか見てから考えましょう。</p>'+
    '<div class="q"><b>'+title+'</b><div class="cands" id="c4"></div></div>'+
    '<div class="result" id="lRes"></div>'+
    '<p class="mut small">選んだら、右の y-t図の ★ をタップして確かめましょう。</p>');
  var box=A.$('#c4');
  qz.cands.forEach(function(f){
    var d=document.createElement('div'); d.className='cand'; d.appendChild(thumb(f,x,124)); d.dataset.f=f;
    d.addEventListener('click',function(){
      if(qz.answered) return;
      qz.answered=true; qz.pick=f; if(kind==='basic') s.answered=true;
      showMarks(); result(resText()); nav();
    });
    box.appendChild(d);
  });
  function showMarks(){
    A.$$('#c4 .cand').forEach(function(d){
      var f=+d.dataset.f;
      if(f===qz.pick) d.classList.add('pick', f===fc?'ok':'ng');
      else if(f===fc) d.classList.add('ok');
    });
  }
  function resText(){ return qz.pick===fc ? '<span class="okt">○</span> 選んだ形は ★ の瞬間の y-x図です。' : '<span class="ngt">×</span> 緑の枠が ★ の瞬間の y-x図です。'; }
  if(qz.answered){ showMarks(); result(resText()); }
  A.toStart();
  nav();
};
/* 線の場所の変位が0になり、これから上がっていくコマ */
function firstZeroUp(x, from){
  for(var f=Math.max(1,from||0); f<A.N(); f++){
    if(G.disp(f-1,x)<0 && G.disp(f,x)>=0) return f;
  }
  return -1;
}
function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
/* コマ f の y-x図の小さな絵（線つき） */
function thumb(f, x, w){
  var s=A.src, h=Math.round(w*s.H/s.W), c=A.canvas(w,h), ctx=c.getContext('2d');
  var tmp=A.canvas(s.W,s.H); tmp.getContext('2d').putImageData(s.frames[f],0,0);
  ctx.drawImage(tmp,0,0,w,h);
  ctx.strokeStyle='#5aa9ff'; ctx.lineWidth=1.5; var lx=x*w/s.W;
  ctx.beginPath(); ctx.moveTo(lx,0); ctx.lineTo(lx,h); ctx.stroke();
  return c;
}

/* 5：2か所を比べる */
STEPS[6]=function(){
  ensure('right');
  if(!A.lines.length) setLine(G.BALLS[11]);
  var s=st[6]=st[6]||{};
  A.lines = s.x2!=null ? [A.lines[0], {x:s.x2}] : A.lines.slice(0,1);
  A.emit('lines');
  L.showX=true; L.ball=null; L.arrow=0; L.star=null;
  showYt(true); transport(true);
  S.tapMode=false; S.showMine=false; S.setDim(false); A.ytLocked=false;
  A.maxLines=2;
  mode.yt=null;
  mode.vid=function(p){
    if(A.lines.length>=2) return true;
    var x=nearestBall(p.x);
    if(Math.abs(x-A.lines[0].x)<20){ A.toast('いまの線から少しはなれた場所をタップしましょう'); return true; }
    // 問いが決まらない置き方は避ける：t = 0 ですでに山にある場所、1本目とちょうど同じ動きをする場所
    if(G.disp(0,x) > G.AMP*0.9 || Math.abs(x-A.lines[0].x)%G.LAM===0){ A.toast('その玉では比べにくいので、別の玉をタップしましょう'); return true; }
    A.lines.push({x:x}); s.x2=x; A.emit('lines');
    A.ytReveal={upto:0}; A.yt.renderBase();
    draw(); return true;
  };
  function draw(){
    var x1=A.lines[0].x, x2=s.x2;
    body('<p>もう1か所、線を置きましょう。左の<b>y-x図</b>で、いまの線から少しはなれた玉をタップします。</p>'+
      '<p class="mut small">2本目の線は紫です。同じ y-t図に重ねて描きます。</p>'+
      (x2!=null && !s.answered ? '<p>▶ で動かして、山がどちらへ進むか見てから考えましょう。</p>' : '')+
      (x2!=null ? q('▶ で動かしたとき、t = 0 のあと、先に山（いちばん上）になるのは、どちらの場所？',['青の線（'+L.xText(x1)+'）','紫の線（'+L.xText(x2)+'）'],'c5') : '')+
      '<div class="result" id="lRes"></div>');
    if(x2!=null){
      var c1=firstCrest(x1,0), c2=firstCrest(x2,0), correct=c1<=c2?0:1;
      var xf=correct===0?x1:x2, ff=Math.min(c1,c2);
      function judge(){
        mark('c5',s.pick,correct);
        result((s.pick===correct?'<span class="okt">○</span> ':'<span class="ngt">×</span> ')+'先に山になったのは、'+(correct===0?'青の線':'紫の線')+'（'+L.xText(xf)+'）の場所です。'+
          (s.swept?'<div class="q"><b>確かめよう</b><p>波は右へ進むので、右にある場所ほど、同じ動きが<b>遅れて</b>やってきます。2つの y-t図は同じ形で、<b>時間だけずれて</b>います。</p>'+
            '<p>はなれている距離が大きいほど、ずれる時間も大きくなります。ちょうど1波長はなれた場所どうしは、ずれがちょうど1周期になり、いつも同じ動きをします。</p></div>'
            :'<div class="row"><button class="btn sm" id="lMore6">続きも再生して、2つの y-t図を比べる</button></div>'));
        var mo=A.$('#lMore6');
        if(mo) mo.addEventListener('click',function(){ mo.disabled=true; L.track=null; s.swept=true; A.toStart(); S.sweep(function(){ transport(true); judge(); nav(); }); nav(); });
      }
      function check(){
        L.track={x:xf, f0:0};
        A.cta.playTo(ff, 0.25, function(){ s.checked=true; judge(); nav(); });
        nav();
      }
      if(s.checked){ judge(); }
      else if(s.answered){ mark('c5',s.pick,'wait'); transport(false); A.ytReveal={upto:0}; A.cta.show('▶ 確かめる', check); }
      else A.ytReveal={upto:0};
      onChoice('c5',function(i){
        s.answered=true; s.pick=i; mark('c5',i,'wait');
        A.stop(); A.toStart(); transport(false);
        result('左の図の「▶ 確かめる」を押して、ゆっくり動かして確かめましょう。');
        A.cta.show('▶ 確かめる', check);
        nav();
      });
    }
    A.yt.renderBase(); nav();
  }
  draw();
};

/* 6：向きの違う波 */
STEPS[7]=function(){
  var s=st[7]=st[7]||{};
  if(s.mode==='adv'){ step7adv(s); return; }
  s.cur = s.cur || 'right';
  ensure(s.cur);
  var X=80;                                  // t = 0 の y-x図で、変位が0の玉（16 cm）
  setLine(X);
  L.showX=true; L.ball=null; L.star=null; L.arrow=s.cur==='right'?1:-1;
  var dirKey=s.cur==='right'?'r':'l';
  showYt(true); transport(!!(s[dirKey] && s[dirKey].checked));     // 答えて確かめるまでは再生ボタンを出さない
  S.tapMode=false; S.showMine=false; S.setDim(false); A.ytLocked=false; A.maxLines=1;
  mode.vid=function(){ return true; }; mode.yt=null;
  A.toStart();
  var up = G.disp(1,X) > G.disp(0,X);       // このあと上がるか
  if(!s[dirKey]) A.ytReveal={upto:0};
  body('<p>線の場所（'+L.xText(X)+'）の玉に注目します。y-x図の上の矢印が、波の進む向きです。</p>'+
    q('t = 0 のあと、線の場所の玉は上がる？下がる？（'+(s.cur==='right'?'右へ進む波':'左へ進む波')+'）',['上がる','下がる'],'c6')+
    '<div class="result" id="lRes"></div>'+
    '<div class="row"><button class="btn" id="lSwitch"></button></div>'+
    '<div class="thumbrow" id="lThumbs"></div>'+
    '<div class="q" id="lSolve7" style="display:none"></div>');
  var sw=A.$('#lSwitch');
  sw.textContent = s.cur==='right' ? '左へ進む波に切り替える' : '右へ進む波に切り替える';
  sw.disabled = !(s[dirKey] && s[dirKey].checked);
  sw.addEventListener('click',function(){ A.cta.cancel(); A.cta.hide(); L.track=null; s.cur = s.cur==='right'?'left':'right'; STEPS[7](); A.view.renderOv(); L.refresh(); });
  var T4=Math.round(G.T*G.FPS/4), correct=up?0:1;
  function judge(){
    var a=s[dirKey];
    mark('c6', a.pick, correct);
    var other = s.cur==='right' ? s.l : s.r;
    result((a.pick===correct?'<span class="okt">○</span> ':'<span class="ngt">×</span> ')+'線の場所の玉は、t = 0 のあと<b>'+(up?'上がり':'下がり')+'</b>ました。'+
      (a.swept?'':'<div class="row"><button class="btn sm" id="lMore7">続きも再生して y-t図を描く</button></div>')+
      (other && other.checked ? '' : '<p class="small">つぎに「'+(s.cur==='right'?'左へ進む波':'右へ進む波')+'に切り替える」で、もう一方の向きでもやってみましょう。両方の向きを確かめると、次へ進めます。</p>'));
    var mo=A.$('#lMore7');
    if(mo) mo.addEventListener('click',function(){
      mo.disabled=true; L.track=null; a.swept=true; A.toStart();
      S.sweep(function(){ keepThumb(); solve(); transport(true); judge(); A.play(); sw.disabled=false; nav(); });
      nav();
    });
  }
  function check(){
    L.track={x:X, f0:0};
    A.cta.playTo(T4, 0.25, function(){ s[dirKey].checked=true; judge(); sw.disabled=false; nav(); });
    nav();
  }
  if(s[dirKey] && s[dirKey].checked){ judge(); }
  else if(s[dirKey]){ mark('c6', s[dirKey].pick, 'wait'); A.cta.show('▶ 確かめる', check); }
  onChoice('c6',function(i){
    s[dirKey]={pick:i}; mark('c6',i,'wait');
    A.toStart();
    result('左の図の「▶ 確かめる」を押して、ゆっくり動かして確かめましょう。');
    A.cta.show('▶ 確かめる', check);
    nav();
  });
  function solve(){
    var box=A.$('#lSolve7'); if(!box) return;
    if(s.r && s.r.checked && s.l && s.l.checked){
      box.style.display='';
      box.innerHTML='<b>確かめよう</b><p>t = 0 の波の形は同じでも、進む向きが逆だと、この場所の玉の動きも逆になります。右へ進む波では<b>上がってから下がり</b>、左へ進む波では<b>下がってから上がり</b>ます。'+
        (s.img && s.img.right && s.img.left ? '下の2つの y-t図からも分かります。' : '')+'</p>'+
        '<p><b>見分け方</b>：波の形を、進む向きに少しだけずらしてみます。ずらした形で、線の場所が<b>上</b>にくれば玉は上がり、<b>下</b>にくれば下がります。</p>'+
        '<div class="row"><button class="btn sm" id="lShift">ずらした形を見る</button></div>'+
        '<div class="row"><button class="btn" id="lAdv7">発展：y-t図の ★ から y-x図をさがす</button></div>';
      var sh=A.$('#lShift');
      sh.addEventListener('click',function(){
        var on=!L.ghosts.length;
        A.stop(); A.goto(0);
        L.ghosts = on ? [4] : []; L.ghostAt = on ? 0 : null;
        L.ghostText = function(){ return '点線：少しあと（波が'+(s.cur==='right'?'右':'左')+'へ少し進んだ形）'; };
        sh.textContent = on ? 'ずらした形を消す' : 'ずらした形を見る';
        A.view.renderOv();
      });
      A.$('#lAdv7').addEventListener('click',function(){ L.ghosts=[]; L.ghostAt=null; s.mode='adv'; P.go(7); });
    }
  }
  function keepThumb(){
    s.img=s.img||{};
    s.img[s.cur]=A.$('#cvYt').toDataURL('image/png');
    thumbs();
  }
  function thumbs(){
    var box=A.$('#lThumbs'); box.innerHTML='';
    ['right','left'].forEach(function(k){
      if(!(s.img&&s.img[k])) return;
      var fig=document.createElement('figure'); var im=document.createElement('img'); im.src=s.img[k]; im.alt='';
      fig.appendChild(im); fig.appendChild(document.createTextNode((k==='right'?'右へ進む波':'左へ進む波')+'の y-t図'));
      box.appendChild(fig);
    });
  }
  thumbs(); solve();
  nav();
};

/* 6 の発展：y-t図の ★（変位が0で上がっていく瞬間）から y-x図をさがす。
   進む向きと、その場所の玉の上がり下がりの関係を使う問題なので、向きの違う波のあとに置く */
function step7adv(s){
  var a=s.adv=s.adv||{}; a.cur=a.cur||'right';
  ensure(a.cur);
  var X=120; setLine(X);
  L.showX=true; L.ball=null; L.track=null; L.arrow=a.cur==='right'?1:-1;
  showYt(true); transport(true);
  S.tapMode=false; S.showMine=false; S.setDim(false); A.ytLocked=false; A.maxLines=1; A.ytReveal=null;
  var q=a[a.cur]=a[a.cur]||{}, T4=Math.round(G.T*G.FPS/4), N=A.N();
  if(q.f==null){
    q.f=firstZeroUp(X,8); if(q.f<0) q.f=firstZeroUp(X,0);
    q.cands=shuffle([q.f, (q.f+T4)%N, (q.f+2*T4)%N]);
  }
  var fc=q.f;
  L.star={f:fc, y:G.Y0-G.disp(fc,X)};
  mode.vid=function(){ return true; };
  mode.yt=function(p){
    var f=Math.floor(A.yt.c2f(p.cx));
    if(Math.abs(f-fc)<=2){ A.stop(); A.goto(fc); if(q.answered) result(resText()+'<br>y-x図が ★ の瞬間に切り替わりました。'); nav(); return true; }
    return false;
  };
  var dir = a.cur==='right' ? '右へ進む波' : '左へ進む波';
  body('<div class="q"><b>発展：右の y-t図の ★ の瞬間、y-x図はどんな形でしょう？（'+dir+'）</b><div class="cands" id="c6a"></div></div>'+
    '<div class="result" id="lRes"></div>'+
    '<p class="mut small">選んだら、右の y-t図の ★ をタップして確かめましょう。</p>'+
    '<div class="q" id="lAdvSolve" style="display:none"></div>'+
    '<div class="row"><button class="btn sm" id="lAdvDir">'+(a.cur==='right'?'左へ進む波でもやってみる':'右へ進む波でもやってみる')+'</button>'+
    '<button class="btn sm" id="lAdvBack">向きの違う波にもどる</button></div>');
  var box=A.$('#c6a');
  q.cands.forEach(function(f){
    var d=document.createElement('div'); d.className='cand'; d.appendChild(thumb(f,X,124)); d.dataset.f=f;
    d.addEventListener('click',function(){ if(q.answered) return; q.answered=true; q.pick=f; marks(); result(resText()); solve(); nav(); });
    box.appendChild(d);
  });
  function marks(){
    A.$$('#c6a .cand').forEach(function(d){
      var f=+d.dataset.f;
      if(f===q.pick) d.classList.add('pick', f===fc?'ok':'ng');
      else if(f===fc) d.classList.add('ok');
    });
  }
  function resText(){ return q.pick===fc ? '<span class="okt">○</span> 選んだ形は ★ の瞬間の y-x図です。' : '<span class="ngt">×</span> 緑の枠が ★ の瞬間の y-x図です。'; }
  function solve(){
    var b=A.$('#lAdvSolve'); b.style.display='';
    b.innerHTML='<b>確かめよう</b><p>★ の瞬間、線の場所の玉は変位が0で、これから上がっていきます。'+
      (a.cur==='right' ? '右へ進む波で玉がこれから上がるのは、<b>すぐ左に山</b>があって、その山が近づいてくるときです。'
                       : '左へ進む波で玉がこれから上がるのは、<b>すぐ右に山</b>があって、その山が近づいてくるときです。')+
      '向きが逆なら、山と谷の位置も逆の形を選ぶことになります。</p>';
  }
  if(q.answered){ marks(); result(resText()); solve(); }
  A.$('#lAdvDir').addEventListener('click',function(){ a.cur = a.cur==='right'?'left':'right'; P.go(7); });
  A.$('#lAdvBack').addEventListener('click',function(){ s.mode=null; P.go(7); });
  A.toStart();
  nav();
}

/* 7：形がちがう山 */
STEPS[8]=function(){
  var s=st[8]=st[8]||{};
  ensure('pulse');
  var X=160; setLine(X);
  // 時間軸を y-x図と同じ縮尺にそろえる（WAVE-F-27）：1コマあたり v / fps 画素
  A.src.ppfManual=true; A.ppf=G.VP/G.FPS; A.view.layout();
  L.showX=true; L.ball=null; L.star=null; L.arrow=1;
  showYt(true); transport(true);
  S.tapMode=false; S.showMine=false; S.setDim(false); A.ytLocked=false; A.maxLines=1;
  mode.vid=function(){ return true; }; mode.yt=null;
  if(!s.recorded) A.ytReveal={upto:0};
  // 山の真ん中が線の右にあるコマを見せる
  var fShow=Math.round((X+90+10)/G.VP*G.FPS);
  A.stop(); A.goto(Math.min(A.N()-1,fShow));
  var kinds=s.kinds||(s.kinds=shuffle(['ok','mirror','sym']));
  body('<p>前が急で、後ろがなだらかな山が右へ進みます。▶ で再生して、形を見ましょう。</p>'+
    '<div class="q"><b>線の場所（'+L.xText(X)+'）の y-t図は、どんな形になる？</b><div class="cands" id="c7"></div></div>'+
    '<div class="result" id="lRes"></div>'+
    '<p class="mut small">y-t図の横の縮尺は、y-x図と同じにしてあります。</p>');
  var box=A.$('#c7');
  kinds.forEach(function(k){
    var d=document.createElement('div'); d.className='cand'; d.dataset.k=k; d.appendChild(shape(k));
    d.addEventListener('click',function(){
      if(s.answered) return; s.answered=true; s.pick=k; marks(); waitRec(); nav();
    });
    box.appendChild(d);
  });
  function marks(){
    A.$$('#c7 .cand').forEach(function(d){
      var k=d.dataset.k;
      if(!s.recorded){ if(k===s.pick) d.classList.add('pick'); return; }      // 記録して確かめるまで正誤は見せない
      if(k===s.pick) d.classList.add('pick', k==='ok'?'ok':'ng');
      else if(k==='ok' && s.recorded) d.classList.add('ok');
    });
    if(s.recorded) result(s.pick==='ok'?'<span class="okt">○</span> 選んだ形と、記録した y-t図を比べましょう。':'<span class="ngt">×</span> 緑の枠の形と、記録した y-t図を比べましょう。');
  }
  function waitRec(){
    if(s.recorded) return;
    result('左の図の「▶ 記録して確かめる」を押しましょう。');
    A.cta.show('▶ 記録して確かめる', record7);
  }
  function record7(){
    S.record('fast').then(function(done){
      if(done){
        s.recorded=true; A.goto(Math.min(A.N()-1,fShow)); marks();
        // 山が線を通る時間帯が見えるように y-t図をずらす
        var fA=Math.round((X+10)/G.VP*G.FPS);
        A.$('#ytWrap').scrollLeft=Math.max(0, A.yt.f2c(fA)-40);
      } else waitRec();
      nav();
    });
    nav();
  }
  if(s.answered){ marks(); waitRec(); }
  nav();
};
/* 候補の形：ok = 時間とともに急に上がり、なだらかに下がる（y-t図） */
function shape(kind){
  var w=150, h=64, c=A.canvas(w,h), ctx=c.getContext('2d');
  ctx.fillStyle='#0a0c10'; ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='rgba(200,210,225,.35)'; ctx.beginPath(); ctx.moveTo(0,h-10); ctx.lineTo(w,h-10); ctx.stroke();
  ctx.fillStyle='rgba(220,228,240,.8)'; ctx.font='10px system-ui'; ctx.fillText('t →',w-22,h-1);
  function prof(u){       // u: 0〜1（左から右）
    var a=0.2, b;
    if(kind==='ok'){ if(u<a) return 0; if(u<a+0.08) return Math.sin(Math.PI/2*(u-a)/0.08); b=(u-a-0.08)/0.5; return b<1?1-b*b*(3-2*b):0; }
    if(kind==='mirror'){ var v=1-u; if(v<a) return 0; if(v<a+0.08) return Math.sin(Math.PI/2*(v-a)/0.08); b=(v-a-0.08)/0.5; return b<1?1-b*b*(3-2*b):0; }
    var m=Math.exp(-Math.pow((u-0.5)/0.13,2)); return m;
  }
  ctx.strokeStyle='#e9edf3'; ctx.lineWidth=2; ctx.beginPath();
  for(var i=0;i<=w;i++){ var y=h-10-prof(i/w)*(h-22); if(i)ctx.lineTo(i,y); else ctx.moveTo(i,y); }
  ctx.stroke();
  return c;
}

/* 8：実写 */
STEPS[9]=function(){
  var s=st[9]=st[9]||{};
  L.showX=true; L.ball=null; L.star=null; L.arrow=0;
  showYt(true); transport(true);
  S.tapMode=false; S.showMine=false; A.ytLocked=false; A.maxLines=1;
  mode.yt=null;
  mode.vid=function(){ return S.busy() ? true : false; };     // 線は自由に置ける
  function draw(){
    var fake=A.src && A.src.id==='fake';
    body((fake?'<p class="mut small">（実写の動画はまだ用意されていないため、仮の素材を表示しています）</p>':'')+
      '<p>ウェーブマシンの波です。棒の先の明るい部分が、これまでの玉にあたります。これまでと同じことを、実写でやってみましょう。</p>'+
      '<ol class="small"><li>左の<b>y-x図</b>で、棒の先をタップして線を置く</li><li>「その場所だけを残す」</li><li>「記録をはじめる」</li></ol>'+
      '<div class="row"><button class="btn" id="lDim8"></button><button class="btn primary" id="lRec8">記録をはじめる</button></div>'+
      '<div class="q" id="lEnd8"'+(s.recorded?'':' style="display:none"')+'><b>おつかれさまでした。</b>'+
      '<p class="small">自分たちで撮った動画でも、同じことができます。</p>'+
      '<div class="row"><a class="btn sm" href="../">探究版（撮った動画で調べる）</a><button class="btn sm" id="lToPrac">練習問題へ</button></div></div>');
    var d=A.$('#lDim8'), lab=function(){ d.textContent=S.dimOn()?'全体を見る':'その場所だけを残す'; d.disabled=!A.lines.length; };
    lab(); d.addEventListener('click',function(){ S.setDim(!S.dimOn()); lab(); });
    var r=A.$('#lRec8'); r.disabled=!A.lines.length;
    r.addEventListener('click',function(){
      S.record('normal').then(function(done){ if(done){ s.recorded=true; A.$('#lEnd8').style.display=''; } nav(); });
      nav();
    });
    var tp=A.$('#lToPrac'); if(tp) tp.addEventListener('click',function(){ A.learn.startPractice(); });
    nav();
  }
  if(A.src && (A.src.id==='real'||A.src.id==='fake')){ draw(); return; }
  body('<p>実写を読み込んでいます…</p>');
  G.loadReal().then(function(src){
    if(P.step!==9) return;
    if(src){ A.setSource(src); } else { G.open('fake'); }
    S.reset(); S.enabled=true; A.maxLines=1;
    draw();
  });
};

/* ---------- 進め方 ---------- */
P.go = function(k){
  S.cancel(); A.stop(); A.cta.cancel(); A.cta.hide(); L.track=null;
  if(P.step===8 && k!==8 && A.src){ A.src.ppfManual=false; }
  P.step=A.clamp(k,0,9);
  // ステップに入るときの共通の状態
  S.enabled=true; S.tapMode=false; S.predMode=false; S.onDot=null; S.onWrap=null;
  S.showMine = P.step<=4;
  A.ytLocked=false; A.ytReveal=null; L.star=null; L.ghosts=[]; L.subT=null; L.ghostText=null; L.ghostAt=null; L.meas=null; mode.vid=null; mode.yt=null;
  if(P.step!==2 && P.step!==3 && P.step!==4) S.setDim(false);
  A.tool=tool;
  STEPS[P.step]();
  if(A.src && P.step!==5 && P.step!==8) A.toStart();
  if(A.src) A.view.layout();
  L.refresh();
  A.$('#stage').scrollTop=0;
};
P.start = function(){
  var ol=A.$('#lSteps'); ol.innerHTML='';
  NAMES.forEach(function(n,i){
    var li=document.createElement('li'); li.dataset.step=i; li.textContent=n;
    li.addEventListener('click',function(){ if(i<=P.reached && i!==P.step && !S.busy()) P.go(i); });
    ol.appendChild(li);
  });
  P.go(Math.min(P.step, P.reached));
};

P.init = function(){
  A.$('#lNext').addEventListener('click',function(){
    if(A.learn.part!==1) return;
    if(P.step===9){ A.learn.home(); return; }
    P.go(P.step+1);
  });
  A.$('#lBack').addEventListener('click',function(){ if(A.learn.part===1) P.go(P.step-1); });
  // 予想を描き終えたら「次へ」を見直す
  A.$('#cvYt').addEventListener('pointerup',function(){ if(A.learn && A.learn.view==='steps' && A.learn.part===1 && P.step===3) nav(); });
  // ステップ8：線を置いたら、ボタンを使えるようにする
  A.on('lines',function(){
    if(!A.learn || A.learn.view!=='steps' || A.learn.part!==1 || P.step!==9) return;
    var d=A.$('#lDim8'), r=A.$('#lRec8');
    if(d) d.disabled=!A.lines.length;
    if(r) r.disabled=!A.lines.length || S.busy();
  });
};

})(W);
