/* =========================================================
   y-t図を作る過程の共通部品（02-yt-animation.md、learn/01）
   探究版の「y-t図をつくる」と学ぶ版の両方で使う。
   - その場所だけを残す（暗くする）
   - 打点（タップで記録して自動でコマを進める）と、予想の線
   - 打った点を色を変えて残す（WAVE-F-29、WAVE-L-F-13）
   - 記録のアニメーション（ペン先が右へ進む → 帯が飛んで並ぶ）
   - 線を置き直したときに y-t図を左から描き直す（WAVE-F-28）
   画面の文言や手順の管理は持たない（それぞれの画面が持つ）。
   ========================================================= */
(function(A){
'use strict';
var S = A.study = {
  enabled:false,     // この部品の重ね描きと道具を使うか
  tapMode:false,     // タップで点を打つ
  predMode:false,    // y-t図をなぞって予想を描く
  showMine:true,     // 自分で打った点と予想を表示する
  dots:{},           // {コマ番号: {x, y}}
  pred:[],           // [{f, y}]
  trace:[], pen:null, anim:null, recorded:false,
  adv:function(){ return 1; },   // 1回のタップで進めるコマ数
  onDot:null,        // 点を打ったあとに呼ぶ
  onWrap:null        // 最後のコマまで打って最初にもどったときに呼ぶ
};
A.dim = 0;
S.PEN='#6fe3c1';
S.MINE='#ff6fb5';    // 自分で打った点（y-x図・y-t図の両方で同じ色）

function reduceMotion(){ return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

/* ---------- その場所だけを残す ---------- */
var dimTarget=0, dimRaf=null;
S.setDim = function(on){
  dimTarget=on?1:0;
  if(reduceMotion()){ A.dim=dimTarget; A.view.renderOv(); return; }
  if(dimRaf) return;
  (function step(){
    var d=dimTarget-A.dim;
    if(Math.abs(d)<0.02){ A.dim=dimTarget; dimRaf=null; A.view.renderOv(); return; }
    A.dim+=d*0.12; A.view.renderOv(); dimRaf=requestAnimationFrame(step);
  })();
};
S.dimOn = function(){ return !!dimTarget; };

/* ---------- 打点と予想の道具 ---------- */
var predDrawing=false;
S.tool = {
  kind:'study',
  vidDown:function(p){
    if(!S.tapMode || !A.lines.length) return false;
    // 近くの目印（玉・赤い線）に吸い付ける
    S.dots[A.cur]={x:A.lines[0].x, y:A.yt.snapY(A.cur, A.lines[0].x, p.y, 36/A.view.s)};
    if(S.onDot) S.onDot();
    if(A.cur>=A.N()-1){
      A.toStart();
      if(S.onWrap) S.onWrap(); else A.toast('最後のコマまで打ちました。最初のコマにもどります');
    } else {
      A.goto(Math.min(A.N()-1, A.cur+S.adv()));
      A.yt.follow();
    }
    A.yt.renderOv();
  },
  ytDown:function(p){
    if(!S.predMode) return false;
    predDrawing=true;
    addPred(p);
  },
  ytMove:function(p){ if(!predDrawing) return false; addPred(p); },
  ytUp:function(){ predDrawing=false; },
  drawVid:function(ctx,V){ drawMine(ctx,V); }
};
function addPred(p){
  var f=A.yt.c2f(p.cx)-0.5, y=A.yt.c2y(p.cy);
  // 時間が後戻りする点は捨てる（左から右へなぞる）
  var last=S.pred[S.pred.length-1];
  if(last && f<last.f-0.2) return;
  S.pred.push({f:f,y:y});
}
S.dotCount = function(){ return Object.keys(S.dots).length; };
/* 1つもどる：直前に打った点を消して、そのコマへもどる */
S.undoDot = function(){
  var ks=Object.keys(S.dots).map(Number).sort(function(a,b){return a-b;});
  if(!ks.length) return;
  var k=ks[ks.length-1];
  delete S.dots[k];
  A.stop(); A.goto(k); A.yt.follow();
  A.yt.renderOv(); A.view.renderOv();
};
S.clearMine = function(){ S.dots={}; S.pred=[]; A.yt.renderOv(); A.view.renderOv(); };

/* ---------- 重ね描き ---------- */
/* 自分で打った点：そのコマを表示しているときは、どの手順でも y-x図に色を変えて残す */
function drawMine(ctx,V){
  if(!S.enabled || !S.showMine) return;
  var d=S.dots[A.cur]; if(!d) return;
  var x=V.sx2c(d.x), y=V.sy2c(d.y);
  ctx.fillStyle=S.MINE; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.arc(x,y,5.5,0,Math.PI*2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle=S.MINE; ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(x,y,10,0,Math.PI*2); ctx.stroke();
}
function drawVidOv(ctx,V){
  if(!S.enabled) return;
  if(A.tool!==S.tool) drawMine(ctx,V);
  if(!S.pen || !A.lines.length) return;
  var L=A.lines[0], x=V.sx2c(L.x), y=S.pen.y==null?null:V.sy2c(S.pen.y);
  if(y==null) return;
  ctx.strokeStyle=S.PEN; ctx.lineWidth=1.5; ctx.setLineDash([5,4]);
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(V.cssW,y); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle=S.PEN; ctx.beginPath(); ctx.arc(x,y,5,0,Math.PI*2); ctx.fill();
}
function drawYtOv(ctx,Y){
  if(!S.enabled) return;
  // 予想
  if(S.showMine && S.pred.length>1){
    ctx.strokeStyle=S.PEN; ctx.globalAlpha=0.9; ctx.lineWidth=2.5; ctx.setLineDash([7,5]);
    ctx.beginPath();
    S.pred.forEach(function(q,i){ var x=Y.f2c(q.f+0.5), y=Y.y2c(q.y); if(i)ctx.lineTo(x,y); else ctx.moveTo(x,y); });
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha=1;
  }
  // 打った点（いま表示しているコマの点は輪で強調）
  if(S.showMine){
    Object.keys(S.dots).forEach(function(k){
      var x=Y.f2c(+k+0.5), y=Y.y2c(S.dots[k].y);
      ctx.fillStyle=S.MINE; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.arc(x,y,4.5,0,Math.PI*2); ctx.fill(); ctx.stroke();
      if(+k===A.cur){ ctx.strokeStyle=S.MINE; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(x,y,9,0,Math.PI*2); ctx.stroke(); }
    });
  }
  // ペンの跡とガイド線
  if(S.trace.length && A.src.kind==='flip'){
    // ぱらぱら漫画は点で記録する
    ctx.fillStyle=S.PEN; ctx.strokeStyle='#1b2a44'; ctx.lineWidth=1.2;
    S.trace.forEach(function(q){ if(q.y==null) return; ctx.beginPath(); ctx.arc(Y.f2c(q.f+0.5),Y.y2c(q.y),5,0,Math.PI*2); ctx.fill(); ctx.stroke(); });
  } else if(S.trace.length>1){
    ctx.strokeStyle=A.src.light?'#1b2a44':'#ffffff'; ctx.lineWidth=2; ctx.globalAlpha=0.85; ctx.beginPath();
    var started=false;
    S.trace.forEach(function(q){
      if(q.y==null){ started=false; return; }
      var x=Y.f2c(q.f+0.5), y=Y.y2c(q.y);
      if(started) ctx.lineTo(x,y); else { ctx.moveTo(x,y); started=true; }
    });
    ctx.stroke(); ctx.globalAlpha=1;
  }
  if(S.pen && S.pen.y!=null){
    var px=Y.f2c(S.pen.f+0.5), py=Y.y2c(S.pen.y), x0=A.$('#ytWrap').scrollLeft;
    ctx.strokeStyle=S.PEN; ctx.lineWidth=1.5; ctx.setLineDash([5,4]);
    ctx.beginPath(); ctx.moveTo(x0,py); ctx.lineTo(px,py); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle=S.PEN; ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px-9,py-5); ctx.lineTo(px-9,py+5); ctx.fill();
  }
}

/* ---------- 記録のアニメーション ---------- */
/* speed: 'slow' | 'normal' | 'fast' */
function speedOf(v){
  var flip=A.src.unit==='T';
  var map=flip?{slow:1,normal:2,fast:4}:{slow:8,normal:16,fast:32};
  return {fps:map[v||'normal'], k:{slow:1.6,normal:1,fast:0.5}[v||'normal']};
}
function stripCanvas(f, x, bw){
  var s=A.src, w=Math.max(2,Math.round(bw)), x0=A.clamp(Math.round(x-w/2),0,s.W-w);
  var c=A.canvas(w,s.H), cx=c.getContext('2d');
  cx.putImageData(s.frames[f], -x0, 0, x0, 0, w, s.H);
  return c;
}
function fly(f, group, ms, tok){
  return new Promise(function(res){
    if(tok.cancel){ res(); return; }
    var L=A.lines[0], V=A.view;
    A.yt.follow(f+group/2);
    var vr=A.$('#cvVid').getBoundingClientRect(), yr=A.$('#cvYt').getBoundingClientRect();
    var bw=Math.max(4,A.band+2), c=stripCanvas(f,L.x,bw);
    var w0=bw*V.s, h=V.dispH;
    var sx=vr.left+V.sx2c(L.x)-w0/2, sy=vr.top;
    var w1=Math.max(2,group*A.ppf*V.s), ex=yr.left+A.yt.f2c(f), ey=yr.top;
    c.style.cssText='position:fixed;left:'+sx+'px;top:'+sy+'px;width:'+w0+'px;height:'+h+'px;z-index:30;pointer-events:none;box-shadow:0 0 0 1px '+S.PEN+';transform-origin:0 0';
    c.dataset.studyFly='1';
    document.body.appendChild(c);
    var anim=c.animate([
      {transform:'translate(0,0) scaleX(1)'},
      {transform:'translate(0,-14px) scaleX(1)',offset:0.25},
      {transform:'translate('+(ex-sx)+'px,'+(ey-sy)+'px) scaleX('+(w1/w0)+')'}
    ],{duration:reduceMotion()?1:ms,easing:'ease-in-out',fill:'forwards'});
    anim.onfinish=function(){ c.remove(); res(); };
    anim.oncancel=function(){ c.remove(); res(); };
  });
}
/* 記録する。最後まで進んだら true、取り消されたら false を返す */
S.record = async function(speed){
  if(!A.lines.length) return false;
  S.cancel();
  A.stop();
  var tok=S.anim={cancel:false};
  var N=A.N(), L=A.lines[0], sp=speedOf(speed);
  // 段階2：ペンで跡を残す
  S.trace=[]; A.ytReveal={upto:0,group:1}; A.yt.renderBase();
  for(var f=0;f<N;f++){
    if(tok.cancel) return false;
    var y=A.yt.pointY(f,L.x);
    S.pen={f:f,y:y}; S.trace.push({f:f,y:y});
    A.goto(f); A.yt.follow(f); A.view.renderOv(); A.yt.renderOv();
    await A.sleep(1000/sp.fps);
  }
  S.pen=null; A.view.renderOv();
  await A.sleep(400*sp.k);
  // 段階3：線の場所の帯を切り取って並べる（最初は太く、だんだん細く速く）
  var flip=A.src.unit==='T', group=flip?1:5, nSlow=flip?N:Math.min(8,Math.ceil(N/group));
  for(var g=0;g<nSlow;g++){
    if(tok.cancel) return false;
    var ff=g*group; if(ff>=N) break;
    A.goto(ff);
    var ms=(g<3?900:(g<6?500:300))*sp.k*(flip?1.4:1);
    await fly(ff, Math.min(group,N-ff), ms, tok);
    if(tok.cancel) return false;
    A.ytReveal={upto:Math.min(N,(g+1)*group), group:group}; A.yt.renderBase();
  }
  var done=Math.min(N,nSlow*group), stepK=Math.max(1,Math.round(N/60));
  for(var k=done;k<=N;k+=stepK){
    if(tok.cancel) return false;
    A.ytReveal={upto:k, group:1}; A.goto(Math.min(N-1,k)); A.yt.follow(k); A.yt.renderBase();
    await A.sleep(28*sp.k);
  }
  S.finish();
  return true;
};
/* 記録を終える（「最後までとばす」でも使う）。1つの作業が終わったら最初のコマにもどる */
S.finish = function(){
  S.cancel();
  S.trace=[];
  A.ytReveal=null; A.yt.renderBase();
  S.recorded=true;
  A.toStart();
};
S.busy = function(){ return !!S.anim; };
S.cancel = function(){
  if(S.anim){ S.anim.cancel=true; S.anim=null; }
  A.$$('canvas[data-study-fly]').forEach(function(c){ c.remove(); });
  S.pen=null;
  if(sweepTok){ sweepTok.cancel=true; sweepTok=null; }
};

/* 線を置き直したら、その場所の y-t図を左から描く（約0.9秒） */
var sweepTok=null;
S.sweep = function(onDone){
  if(sweepTok) sweepTok.cancel=true;
  var tok=sweepTok={cancel:false}, N=A.N(), t0=performance.now();
  var dur=reduceMotion() ? 1 : 900;
  var w=A.$('#ytWrap'); w.scrollLeft=0;
  (function step(now){
    if(tok.cancel) return;
    var k=Math.min(N, Math.ceil(N*(now-t0)/dur));
    A.ytReveal={upto:k, group:1}; A.yt.renderBase(); A.yt.follow(Math.max(0,k-1));
    if(k<N) requestAnimationFrame(step);
    else { A.ytReveal=null; A.yt.renderBase(); sweepTok=null; if(onDone) onDone(); }
  })(t0);
};
S.sweeping = function(){ return !!sweepTok; };

S.reset = function(){
  S.cancel();
  S.dots={}; S.pred=[]; S.trace=[]; S.recorded=false; S.predMode=false; S.tapMode=false;
  S.showMine=true;
  dimTarget=0; A.dim=0;
};

S.init = function(){
  A.vidOverlays.push(drawVidOv);
  A.ytOverlays.push(drawYtOv);
};

})(W);
