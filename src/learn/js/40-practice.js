/* =========================================================
   練習問題（第1部）A〜C（learn/03-practice.md、WAVE-L-F-40〜F-45）
   方眼の上に波を描き、答えはタップや選択で入れる。
   答え合わせでは波を実際に動かして、正解を描いて見せる。タイムアタックにはしない。
   振幅は縦7マス。T/4 ごとの値が 0、±5、±7 マスになるように作る（0.71 × 7 ≈ 4.95）。
   ========================================================= */
(function(A){
'use strict';
var Q = A.practice = {};
var AMP=7, COLS=24, TC=8, ROWS=8;          // 横24マス、y-t図は1周期を8マス、縦は ±8マス
var XCOL='#5aa9ff', TCOL='#ff8a3d', MINE='#ff6fb5', PEN='#6fe3c1', OKC='#3fbf8a', NGC='#e0607a';
var cvX, cvT, cx, ct, u=18, mb=20;           // 1マスの画素、下の余白（目盛りの文字）
var set=[], idx=0, cur=null, anim=null;

function rnd(n){ return Math.floor(Math.random()*n); }
function pick(a){ return a[rnd(a.length)]; }
function deg(d){ return d*Math.PI/180; }
/* 変位（マス）。dir=+1 は右へ進む */
function yAt(p, x, t){ return AMP*Math.sin(2*Math.PI*x/p.lam + deg(p.phi) - p.dir*2*Math.PI*t); }   // t は周期 T を1とする

/* ---------- 問題を作る ---------- */
function makeA(){
  var lam=pick([8,12,16]), xs=[];
  for(var x=3;x<=21;x++){ if(lam===16 && x%2) continue; if(lam===12 && x%3) continue; xs.push(x); }
  return {type:'A', lam:lam, dir:pick([1,-1]), phi:45*rnd(8), xP:pick(xs)};
}
function makeB(){
  var lam=pick([12,16]), dir=pick([1,-1]), phi=(lam===16?45:90)*rnd(lam===16?8:4), pts=[];
  // 山か谷（止まっている）を1つ、変位0（上か下）を2つ、その他を1つ
  var want=[[90,270],[0,180],[0,180],[45,135,225,315]];
  var used={};
  want.forEach(function(targets){
    var cand=[];
    for(var x=2;x<=22;x++){
      var th=((360*x/lam+phi)%360+360)%360;
      if(targets.indexOf(Math.round(th))>=0 && !used[x] && !used[x-1] && !used[x+1]) cand.push(x);
    }
    if(cand.length){ var x=pick(cand); used[x]=1; pts.push(x); }
  });
  pts.sort(function(a,b){return a-b;});
  return {type:'B', lam:lam, dir:dir, phi:phi, pts:pts};
}
function makeC(){
  var lam=pick([8,12,16]), xs=[];
  for(var x=3;x<=21;x++){ if(lam===16 && x%2) continue; if(lam===12 && x%3) continue; xs.push(x); }
  var p;
  // 点Pが山や谷にあると、向きが決まらないので避ける
  do{ p={type:'C', lam:lam, dir:pick([1,-1]), phi:45*rnd(8), xP:pick(xs)}; }
  while(Math.abs(Math.cos(2*Math.PI*p.xP/p.lam+deg(p.phi)))<0.1);
  return p;
}
function newSet(){ return [makeA(), makeB(), makeA(), makeC(), makeA()]; }

/* ---------- 答え ---------- */
function answerA(p){ return [0,1,2,3,4].map(function(i){ return Math.round(yAt(p,p.xP,i/4)); }); }
/* 速度の向き：'up' / 'down' / 'stop' */
function velB(p, x){
  var v=yAt(p,x,0.01)-yAt(p,x,0);
  if(Math.abs(v)<0.05) return 'stop';
  return v>0?'up':'down';
}

/* ---------- 大きさ ---------- */
function layout(){
  var stage=A.$('#stage'), avail=stage.clientWidth-40;
  var showT = cur && cur.type!=='B';
  var cols = COLS + (showT? TC+1 : 0);
  var availH = stage.clientHeight - 64 - mb;      // 見出しと余白を除いた高さ
  u = Math.floor(Math.min(avail/cols, availH/(2*ROWS), 26));
  u = Math.max(9,u);
  size(cvX, COLS*u, 2*ROWS*u+mb);
  size(cvT, TC*u+16, 2*ROWS*u+mb);
  // 見出しの文字で枠が広がって折り返さないように、枠の幅を図に合わせる
  cvX.closest('.pane').style.width=(COLS*u)+'px';
  A.$('#ptPane').style.width=(TC*u+16)+'px';
  A.show('#ptPane', showT);
  draw();
}
function size(cv, w, h){
  var d=A.dpr(); cv.style.width=w+'px'; cv.style.height=h+'px';
  cv.width=Math.round(w*d); cv.height=Math.round(h*d);
  cv.getContext('2d').setTransform(d,0,0,d,0,0);
  cv._w=w; cv._h=h;
}
function gy(v){ return (ROWS - v)*u; }           // 変位（マス）→ 画素
function grid(ctx, w, cols){
  var h=2*ROWS*u;
  ctx.fillStyle='#0d1118'; ctx.fillRect(0,0,w,h+mb);
  ctx.strokeStyle='#1d2531'; ctx.lineWidth=1;
  for(var i=0;i<=cols;i++){ ctx.beginPath(); ctx.moveTo(i*u+0.5,0); ctx.lineTo(i*u+0.5,h); ctx.stroke(); }
  for(var j=0;j<=2*ROWS;j++){ ctx.beginPath(); ctx.moveTo(0,j*u+0.5); ctx.lineTo(cols*u,j*u+0.5); ctx.stroke(); }
  ctx.strokeStyle='#4a5a74'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(0,gy(0)); ctx.lineTo(cols*u,gy(0)); ctx.stroke();
}

/* ---------- 描く ---------- */
var view={t:0, hint:false, checked:false, penT:null};
function curve(ctx, p, t, style){
  ctx.save();
  ctx.strokeStyle=style.color; ctx.lineWidth=style.w||2; if(style.dash) ctx.setLineDash(style.dash);
  ctx.beginPath();
  for(var i=0;i<=COLS*8;i++){ var x=i/8, y=gy(yAt(p,x,t)); if(i) ctx.lineTo(x*u,y); else ctx.moveTo(x*u,y); }
  ctx.stroke(); ctx.restore();
}
function arrow(ctx, x0, y0, dx, dy, color, w){
  var L=Math.hypot(dx,dy); if(L<1) return;
  ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=w||2.5;
  ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x0+dx,y0+dy); ctx.stroke();
  var ux=dx/L, uy=dy/L;
  ctx.beginPath(); ctx.moveTo(x0+dx,y0+dy); ctx.lineTo(x0+dx-9*ux+5*uy, y0+dy-9*uy-5*ux); ctx.lineTo(x0+dx-9*ux-5*uy, y0+dy-9*uy+5*ux); ctx.fill();
}
function draw(){
  if(!cur) return;
  var p=cur, ctx=cx, w=cvX._w;
  grid(ctx, w, COLS);
  if(view.hint && p.type!=='C') curve(ctx, p, 1/8, {color:PEN, dash:[6,5], w:1.6});
  curve(ctx, p, view.t, {color:'#e9edf3', w:2.2});
  // 媒質の玉
  ctx.fillStyle='#e9edf3';
  for(var x=0;x<=COLS;x++){ ctx.beginPath(); ctx.arc(x*u, gy(yAt(p,x,view.t)), Math.max(2,u*0.13), 0, Math.PI*2); ctx.fill(); }
  // 進む向き（A・B）。C は答えなので、答え合わせのあとだけ
  if(p.type!=='C' || view.checked){
    var ax=w/2, ay=10, len=70*p.dir;
    arrow(ctx, ax-len/2, ay+4, len, 0, '#e9edf3', 2.5);
    ctx.fillStyle='#e9edf3'; ctx.font='12px system-ui'; ctx.textAlign='center'; ctx.textBaseline='top';
    ctx.fillText(p.dir>0?'右へ進む波':'左へ進む波', ax, ay+10);
  }
  // 点P（A・C）
  if(p.type!=='B'){
    var px=p.xP*u;
    ctx.strokeStyle=XCOL; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(px,0); ctx.lineTo(px,2*ROWS*u); ctx.stroke();
    ctx.fillStyle=XCOL; ctx.beginPath(); ctx.arc(px, gy(yAt(p,p.xP,view.t)), Math.max(4,u*0.28), 0, Math.PI*2); ctx.fill();
    ctx.font='bold 14px system-ui'; ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillText('P', px+4, 2*ROWS*u-18);
  }
  // 点 a〜d（B）
  if(p.type==='B'){
    p.pts.forEach(function(x,i){
      var y=gy(yAt(p,x,view.t));
      ctx.fillStyle=XCOL; ctx.beginPath(); ctx.arc(x*u,y,Math.max(4,u*0.28),0,Math.PI*2); ctx.fill();
      ctx.font='bold 14px system-ui'; ctx.textAlign='center'; ctx.textBaseline='bottom';
      ctx.fillText('abcd'[i], x*u, y-8);
      if(view.checked){
        var v=velB(p,x), ok=(cur.ans&&cur.ans[i])===v, col=ok?OKC:NGC;
        if(v==='stop'){ ctx.strokeStyle=col; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(x*u,y,12,0,Math.PI*2); ctx.stroke(); }
        else arrow(ctx, x*u+14, y, 0, (v==='up'?-1:1)*u*2.2, col, 3);
      }
    });
  }
  // x の目盛り（マス）
  ctx.fillStyle='rgba(170,205,245,.8)'; ctx.font='10px system-ui'; ctx.textAlign='center'; ctx.textBaseline='bottom';
  for(var k=0;k<=COLS;k+=4) ctx.fillText(String(k), Math.min(w-8,Math.max(6,k*u)), 2*ROWS*u+mb-3);
  A.$('#pxHead').textContent = 't = '+fmtT(view.t);
  drawT();
}
function fmtT(t){
  if(t<=0) return '0';
  var q=Math.round(t*4); if(Math.abs(t*4-q)<1e-6) return ['0','T/4','T/2','3T/4','T'][q];
  return (Math.round(t*100)/100)+'T';
}
function drawT(){
  var p=cur, ctx=ct, w=cvT._w; if(p.type==='B') return;
  grid(ctx, TC*u, TC);
  ctx.fillStyle='#0d1118'; ctx.fillRect(TC*u+1,0,w,2*ROWS*u+mb);
  // 点を打つ5か所
  ctx.strokeStyle='rgba(255,138,61,.45)'; ctx.setLineDash([4,4]); ctx.lineWidth=1.2;
  for(var i=0;i<=4;i++){ ctx.beginPath(); ctx.moveTo(i*2*u+0.5,0); ctx.lineTo(i*2*u+0.5,2*ROWS*u); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.fillStyle=TCOL; ctx.font='11px system-ui'; ctx.textBaseline='bottom';
  ['0','T/4','T/2','3T/4','T'].forEach(function(s,i){ ctx.textAlign=i===0?'left':(i===4?'right':'center'); ctx.fillText(s, i*2*u, 2*ROWS*u+mb-3); });
  // C：点Pの y-t図（問題）
  if(p.type==='C') tcurve(ctx,p,1,'#e9edf3');
  // A：正解（答え合わせのとき、ペン先まで）
  if(p.type==='A' && view.penT!=null){
    tcurve(ctx,p,view.penT,PEN);
    if(view.checked){
      var ans=answerA(p);
      ans.forEach(function(v,i){ ctx.strokeStyle=PEN; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(i*2*u, gy(v), Math.max(6,u*0.38), 0, Math.PI*2); ctx.stroke(); });
    }
  }
  // 打った点
  if(p.type==='A' && p.dots){
    var ans2=view.checked?answerA(p):null;
    p.dots.forEach(function(v,i){
      if(v==null) return;
      var x=i*2*u, y=gy(v);
      ctx.fillStyle=MINE; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.arc(x,y,Math.max(4,u*0.26),0,Math.PI*2); ctx.fill(); ctx.stroke();
      if(ans2){
        var ok=Math.abs(v-ans2[i])<=1;
        ctx.fillStyle=ok?OKC:NGC; ctx.font='bold 13px system-ui'; ctx.textAlign='center'; ctx.textBaseline='bottom';
        ctx.fillText(ok?'○':'×', x+(i===4?-10:(i===0?10:0)), y-9);
      }
    });
  }
  // カーソル（動かしているとき）
  if(view.penT!=null && view.penT<1){
    var cxp=view.penT*TC*u;
    ctx.strokeStyle=TCOL; ctx.lineWidth=1.8; ctx.setLineDash([4,3]);
    ctx.beginPath(); ctx.moveTo(cxp,0); ctx.lineTo(cxp,2*ROWS*u); ctx.stroke(); ctx.setLineDash([]);
  }
  A.$('#ptHead').textContent='点P';
}
function tcurve(ctx,p,upto,color){
  ctx.strokeStyle=color; ctx.lineWidth=2.2; ctx.beginPath();
  var n=Math.round(TC*8*upto);
  for(var i=0;i<=n;i++){ var t=i/(TC*8), y=gy(yAt(p,p.xP,t)); if(i) ctx.lineTo(t*TC*u,y); else ctx.moveTo(0,y); }
  ctx.stroke();
}

/* ---------- 答える ---------- */
function tapT(e){
  if(!cur || cur.type!=='A' || view.checked || anim) return;
  var r=cvT.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
  var i=Math.round(x/(2*u)); if(i<0||i>4 || Math.abs(x-i*2*u)>u*1.2) return;
  var v=A.clamp(Math.round(ROWS - y/u), -ROWS, ROWS);
  cur.dots[i]=v;
  draw(); panel();
}

/* ---------- 説明欄 ---------- */
function filled(){
  if(cur.type==='A') return cur.dots.filter(function(v){return v!=null;}).length===5;
  if(cur.type==='B') return cur.ans.filter(function(v){return !!v;}).length===cur.pts.length;
  return cur.ans!=null;
}
function panel(){
  var p=cur, b=A.$('#pBody'), html='';
  A.$('#pCount').textContent='問題 '+(idx+1)+' / '+set.length;
  if(p.type==='A'){
    html='<p>t = 0 の波の形（y-x図）と、波の進む向き（矢印）が示されています。</p>'+
      '<p><b class="xcol">点P</b> の y-t図を描きましょう。右の図の <b class="tcol">t = 0、T/4、T/2、3T/4、T</b> の5か所に、点Pの高さをタップします。</p>'+
      '<p class="small">打った点：'+p.dots.filter(function(v){return v!=null;}).length+' / 5　<button class="btn sm" id="pClr">打ち直す</button></p>';
  } else if(p.type==='B'){
    html='<p>波の進む向きは矢印のとおりです。</p><p><b>点 a〜d は、この瞬間、どちらへ動いていますか？</b></p><div class="pts">'+
      p.pts.map(function(x,i){
        return '<div class="row"><span class="lbl">'+'abcd'[i]+'</span><span class="seg" data-i="'+i+'">'+
          [['up','↑ 上'],['down','↓ 下'],['stop','止まっている']].map(function(o){
            var c=p.ans[i]===o[0]?' on':'';
            if(view.checked){ var v=velB(p,x); if(o[0]===v) c+=' ok'; else if(p.ans[i]===o[0]) c+=' ng'; }
            return '<button data-v="'+o[0]+'" class="'+c.trim()+'">'+o[1]+'</button>';
          }).join('')+'</span></div>';
      }).join('')+'</div>';
  } else {
    html='<p>t = 0 の波の形（y-x図）と、<b class="xcol">点P</b> の y-t図が示されています。</p><p><b>この波は、どちらへ進んでいますか？</b></p>'+
      '<div class="choices" id="pC">'+[['1','→ 右へ'],['-1','← 左へ']].map(function(o){
        var c=String(p.ans)===o[0]?' on':'';
        if(view.checked){ if(+o[0]===p.dir) c=' ok'; else if(String(p.ans)===o[0]) c=' ng'; }
        return '<button class="btn sm'+c+'" data-v="'+o[0]+'">'+o[1]+'</button>';
      }).join('')+'</div>';
  }
  if(view.hint){
    html+='<p class="mut small">ヒント：'+(p.type==='C'?'y-t図で、点Pは t = 0 のあと上がる？下がる？ それと同じ動きになるのは、y-x図の波をどちらへずらしたときか考えましょう。':'点線は、少し後（t = T/8）の波の形です。')+'</p>';
  }
  html+='<div class="result" id="pRes">'+(view.res||'')+'</div>';
  b.innerHTML=html;
  var clr=A.$('#pClr'); if(clr) clr.addEventListener('click',function(){ p.dots=[null,null,null,null,null]; draw(); panel(); });
  A.$$('#pBody .seg').forEach(function(seg){
    A.$$('button',seg).forEach(function(bt){ bt.addEventListener('click',function(){
      if(view.checked) return; p.ans[+seg.dataset.i]=bt.dataset.v; panel(); }); });
  });
  A.$$('#pC button').forEach(function(bt){ bt.addEventListener('click',function(){ if(view.checked) return; p.ans=+bt.dataset.v; panel(); }); });
  A.$('#pCheck').disabled = view.checked || !filled() || !!anim;
  A.show('#pCheck', !view.checked); A.show('#pNext', view.checked);
  A.$('#pNext').textContent = idx>=set.length-1 ? '結果を見る' : '次の問題';
  A.$('#pHint').disabled = view.hint || view.checked;
  A.show('#pHint', true);
}

/* ---------- 答え合わせ：波を動かして正解を描く ---------- */
function play(dur, to, onFrame){
  return new Promise(function(res){
    var t0=performance.now(), tok=anim={};
    var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    (function step(now){
      if(anim!==tok) return res(false);
      var k=reduce?1:Math.min(1,(now-t0)/dur);
      onFrame(k*to);
      if(k<1) requestAnimationFrame(step); else { anim=null; res(true); }
    })(t0);
  });
}
async function check(){
  var p=cur;
  if(!filled()) return;
  A.$('#pCheck').disabled=true;
  var ok;
  if(p.type==='A'){
    var ans=answerA(p), n=0;
    p.dots.forEach(function(v,i){ if(Math.abs(v-ans[i])<=1) n++; });
    ok = n===5;
    view.penT=0;
    await play(2600, 1, function(t){ view.t=t; view.penT=t; draw(); });
    view.checked=true; view.t=0; view.penT=1;
    view.res=(ok?'<span class="okt">○ 正解</span>':'<span class="ngt">× おしい</span>')+'　5点中 '+n+' 点が合っています（縦1マスまでのずれは合っているとします）。<br><span class="small mut">緑の線が、点Pの y-t図です。</span>';
  } else if(p.type==='B'){
    var m=0; p.pts.forEach(function(x,i){ if(p.ans[i]===velB(p,x)) m++; });
    ok = m===p.pts.length;
    view.hint=true;
    await play(900, 1/8, function(t){ view.t=t; draw(); });
    view.checked=true; view.t=0;
    view.res=(ok?'<span class="okt">○ 正解</span>':'<span class="ngt">× おしい</span>')+'　'+p.pts.length+'点中 '+m+' 点が合っています。<br><span class="small mut">点線は少し後（t = T/8）の波の形、矢印は各点の動く向きです。</span>';
  } else {
    ok = p.ans===p.dir;
    view.checked=true;
    await play(2600, 1, function(t){ view.t=t; view.penT=t; draw(); });
    view.t=0; view.penT=null;
    view.res=(ok?'<span class="okt">○ 正解</span>':'<span class="ngt">× おしい</span>')+'　波を動かしてみました。点Pの動きと y-t図を比べましょう。';
  }
  p.ok=ok;
  draw(); panel();
}

function show(i){
  idx=i; cur=set[i]; anim=null;
  view={t:0, hint:false, checked:false, penT:null, res:''};
  if(cur.type==='A') cur.dots=[null,null,null,null,null];
  if(cur.type==='B') cur.ans=cur.pts.map(function(){return null;});
  if(cur.type==='C') cur.ans=null;
  A.$('#pxSub').textContent = cur.type==='C' ? '（波の進む向きは答えのあとで表示）' : '';
  A.$('#ptSub').textContent = cur.type==='A' ? '5か所に点を打つ' : '';
  A.show('#pNav',true);
  layout(); panel();
}
function finish(){
  anim=null; cur=null;
  var n=set.filter(function(p){return p.ok;}).length, wrong=set.filter(function(p){return !p.ok;});
  A.$('#pCount').textContent='結果';
  A.show('#pNav',false);
  A.$('#pBody').innerHTML='<p style="font-size:1.2rem"><b>'+set.length+'問中 '+n+'問 正解</b></p>'+
    '<div class="row">'+(wrong.length?'<button class="btn primary" id="pRetry">間違えた問題をもう一度</button>':'')+
    '<button class="btn" id="pNew">新しい問題で</button></div>'+
    '<div class="row"><button class="btn sm" id="pToMenu">メニューへ</button></div>';
  if(wrong.length) A.$('#pRetry').addEventListener('click',function(){
    set=wrong.map(function(p){ var c={}; for(var k in p) if(k!=='ok'&&k!=='dots'&&k!=='ans') c[k]=p[k]; return c; }); show(0); });
  A.$('#pNew').addEventListener('click',function(){ Q.start(); });
  A.$('#pToMenu').addEventListener('click',function(){ A.learn.home(); });
  var ctx=cx; ctx.fillStyle='#0d1118'; ctx.fillRect(0,0,cvX._w,cvX._h);
  A.show('#ptPane',false);
}

Q.start = function(){ set=newSet(); show(0); };
Q.stop = function(){ anim=null; };
Q.relayout = function(){ if(cur) layout(); };

Q.init = function(){
  cvX=A.$('#cvPx'); cvT=A.$('#cvPt'); cx=cvX.getContext('2d'); ct=cvT.getContext('2d');
  cvT.addEventListener('pointerdown',tapT);
  A.$('#pCheck').addEventListener('click',check);
  A.$('#pNext').addEventListener('click',function(){ if(idx>=set.length-1) finish(); else show(idx+1); });
  A.$('#pHint').addEventListener('click',function(){ view.hint=true; draw(); panel(); });
  var rt=null;
  window.addEventListener('resize',function(){ clearTimeout(rt); rt=setTimeout(Q.relayout,80); });
};

})(W);
