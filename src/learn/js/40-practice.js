/* =========================================================
   練習問題（learn/03-practice.md、WAVE-L-F-40〜F-45）
   第1部：A〜C。第2部：E1〜E3（縦波の横波表示と、密・疎）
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
var set=[], idx=0, cur=null, anim=null, part=1;
/* 第2部：上に玉の並びの帯（BR マス）、下に横波表示（±ER マス）。玉は横1マスごと。
   E1・E2 は波長24マス・振幅2マス・位相45°刻み。答える玉は3マスごと（値は 0、±1.4、±2 マス）。 */
var BR=4, ER=3, DENSE='#f2c230', SPARSE='#7fe7ef', PADX=0;   // PADX：端の玉もタップできるように左右にあける余白
function isE(p){ return p && p.type.charAt(0)==='E'; }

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
function makeE(type){
  if(type==='E3'){
    var p;
    do{
      var lam=pick([16,24]);
      p={type:'E3', lam:lam, amp:lam===16?1.6:2, phi:90*rnd(4), dir:1};
      var c=centersE(p);
    } while(!c.dense.some(inside) || !c.sparse.some(inside));
    return p;
  }
  var xs=[]; for(var x=0;x<=COLS;x+=3) xs.push(x);
  return {type:type, lam:24, amp:2, phi:45*rnd(8), dir:1, xs:xs};
}
function inside(x){ return x>=2 && x<=COLS-2; }
/* 縦波の変位（マス、右向きを正）。t=0 だけを使う */
function sE(p, x){ return p.amp*Math.sin(2*Math.PI*x/p.lam + deg(p.phi)); }
/* 密：変位が + から − へ横軸を横切るところ。疎：− から + */
function centersE(p){
  var out={dense:[], sparse:[]};
  for(var x=0;x<=COLS;x++){
    var th=((360*x/p.lam+p.phi)%360+360)%360;
    if(Math.abs(th-180)<1e-6) out.dense.push(x);
    if(Math.abs(th)<1e-6 || Math.abs(th-360)<1e-6) out.sparse.push(x);
  }
  return out;
}
function newSet(){
  if(part===2) return [makeE('E1'), makeE('E2'), makeE('E2'), makeE('E3'), makeE('E3')];
  return [makeA(), makeB(), makeA(), makeC(), makeA()];
}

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
  var showT = cur && cur.type!=='B' && !isE(cur);
  var cols = COLS + (showT? TC+1 : 0);
  var availH = stage.clientHeight - 64 - mb;      // 見出しと余白を除いた高さ
  var rows = isE(cur) ? BR+2*ER : 2*ROWS;
  u = Math.floor(Math.min(avail/cols, availH/rows, isE(cur)?34:26));
  u = Math.max(9,u);
  PADX = isE(cur) ? Math.round(u*0.7) : 0;
  size(cvX, COLS*u+2*PADX, rows*u+mb);
  size(cvT, TC*u+16, 2*ROWS*u+mb);
  // 見出しの文字で枠が広がって折り返さないように、枠の幅を図に合わせる
  cvX.closest('.pane').style.width=(COLS*u+2*PADX)+'px';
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
  if(isE(cur)) return drawE();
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
/* ---------- 第2部：玉の並びの帯と横波表示 ---------- */
function eY(v){ return (BR+ER-v)*u; }              // 横波表示の変位（マス）→ 画素
function arrowE(ctx,x0,y0,dx,dy,color,w){
  var Ln=Math.hypot(dx,dy); if(Ln<2) return;
  var hs=Math.min(8,Ln*0.55), ux=dx/Ln, uy=dy/Ln;
  ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=w||2.2;
  ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x0+dx-ux*hs*0.6,y0+dy-uy*hs*0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0+dx,y0+dy); ctx.lineTo(x0+dx-hs*ux+hs*0.5*uy,y0+dy-hs*uy-hs*0.5*ux); ctx.lineTo(x0+dx-hs*ux-hs*0.5*uy,y0+dy-hs*uy+hs*0.5*ux); ctx.fill();
}
function drawE(){
  var p=cur, ctx=cx, w=COLS*u, bh=BR*u, gh=2*ER*u, yBall=1.5*u, yTick=2.6*u, y0=eY(0);
  ctx.fillStyle='#0d1118'; ctx.fillRect(0,0,cvX._w,bh+gh+mb);
  ctx.fillStyle='#111722'; ctx.fillRect(0,0,cvX._w,bh);
  ctx.save(); ctx.translate(PADX,0);
  // 帯
  ctx.strokeStyle='#1d2531'; ctx.lineWidth=1;
  for(var i=0;i<=COLS;i++){ ctx.beginPath(); ctx.moveTo(i*u+0.5,0); ctx.lineTo(i*u+0.5,bh+gh); ctx.stroke(); }
  for(var j=0;j<=2*ER;j++){ ctx.beginPath(); ctx.moveTo(0,bh+j*u+0.5); ctx.lineTo(COLS*u,bh+j*u+0.5); ctx.stroke(); }
  ctx.strokeStyle='#33405a'; ctx.beginPath(); ctx.moveTo(0,bh+0.5); ctx.lineTo(w,bh+0.5); ctx.stroke();
  ctx.strokeStyle='#4a5a74'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(0,y0); ctx.lineTo(w,y0); ctx.stroke();
  ctx.fillStyle='rgba(180,195,215,.7)'; ctx.font='11px system-ui'; ctx.textAlign='left'; ctx.textBaseline='top';
  ctx.fillText('玉の並び', 4, 3);
  ctx.textAlign='right'; ctx.fillStyle='#cfe0f5'; ctx.fillText('右向きのずれ → 上', w-6, bh+4);
  var showBand = p.type!=='E3' || view.checked;
  var a=view.a||0;               // 答え合わせのアニメーションの進み具合
  if(!showBand){
    ctx.fillStyle='rgba(180,195,215,.55)'; ctx.font='12px system-ui'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText('（答え合わせで、ここに玉の並びが出ます）', w/2, bh/2+4);
  } else {
    // 密・疎（E3 の答え合わせ）
    if(p.type==='E3'){
      var c=centersE(p);
      [['dense',DENSE,'密'],['sparse',SPARSE,'疎']].forEach(function(k){
        c[k[0]].forEach(function(x){
          ctx.fillStyle=k[1]; ctx.globalAlpha=0.18; ctx.fillRect((x-1.2)*u,0,2.4*u,bh); ctx.globalAlpha=1;
          ctx.strokeStyle=k[1]; ctx.setLineDash([3,3]); ctx.lineWidth=1.2;
          ctx.beginPath(); ctx.moveTo(x*u,bh); ctx.lineTo(x*u,y0); ctx.stroke(); ctx.setLineDash([]);
          ctx.font='bold 13px system-ui'; ctx.textAlign='center'; ctx.textBaseline='bottom'; ctx.fillStyle=k[1];
          ctx.fillText(k[2], A.clamp(x*u,9,w-9), bh-2);
        });
      });
    }
    // つりあいの位置の目盛り線と玉
    ctx.strokeStyle='rgba(150,175,210,.75)'; ctx.lineWidth=1.2;
    for(var x=0;x<=COLS;x++){ ctx.beginPath(); ctx.moveTo(x*u,yTick-5); ctx.lineTo(x*u,yTick+5); ctx.stroke(); }
    ctx.strokeStyle='rgba(150,160,178,.45)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(0,yBall); ctx.lineTo(w,yBall); ctx.stroke();
    for(var x2=0;x2<=COLS;x2++){
      var tgt=p.xs && p.xs.indexOf(x2)>=0;
      ctx.fillStyle=tgt?XCOL:'#e9edf3';
      ctx.beginPath(); ctx.arc((x2+sE(p,x2))*u, yBall, Math.max(2.5,u*(tgt?0.2:0.14)), 0, Math.PI*2); ctx.fill();
    }
  }
  // 答える玉の列（E1・E2）
  if(p.xs){
    ctx.strokeStyle='rgba(90,169,255,.35)'; ctx.setLineDash([4,4]); ctx.lineWidth=1.2;
    p.xs.forEach(function(x){ ctx.beginPath(); ctx.moveTo(x*u,yTick+6); ctx.lineTo(x*u,bh+gh); ctx.stroke(); });
    ctx.setLineDash([]);
    // 矢印：E1 は最初から。答え合わせでは伸びる（E2）→ 回る → 下に立つ
    p.xs.forEach(function(x){
      var d=sE(p,x)*u, grow=1, rot=0, drop=0;
      if(view.checked || anim){
        var k0 = p.type==='E2' ? 0.25 : 0;
        grow = p.type==='E2' ? A.clamp(a/0.25,0,1) : 1;
        rot = A.clamp((a-k0)/0.3,0,1); drop = A.clamp((a-k0-0.3)/0.3,0,1);
      } else if(p.type==='E2') return;
      if(drop>=1){
        arrowE(ctx, x*u, y0, 0, -d, 'rgba(111,227,193,.85)', 2.2);
        return;
      }
      var th=rot*Math.PI/2, yy=yTick+(y0-yTick)*drop;
      arrowE(ctx, x*u, yy, d*grow*Math.cos(th), -d*grow*Math.sin(th), PEN, 2.4);
    });
  }
  // 正しい横波表示（答え合わせ、または E3 の問題）
  var showCurve = p.type==='E3' || (view.checked && a>=0.9) || view.hint&&false;
  if(showCurve){
    var upto = p.type==='E3' ? 1 : A.clamp((a-0.9)/0.1,0,1);
    ctx.strokeStyle = p.type==='E3' ? '#e9edf3' : PEN; ctx.lineWidth=2.4; ctx.beginPath();
    for(var i2=0;i2<=COLS*8*upto;i2++){ var xx=i2/8, yy2=eY(sE(p,xx)); if(i2) ctx.lineTo(xx*u,yy2); else ctx.moveTo(0,yy2); }
    ctx.stroke();
  }
  // 打った点（E1・E2）
  if(p.dots){
    p.xs.forEach(function(x,i){
      var v=p.dots[i]; if(v==null) return;
      ctx.fillStyle=MINE; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.arc(x*u, eY(v), Math.max(4,u*0.24), 0, Math.PI*2); ctx.fill(); ctx.stroke();
      if(view.checked && !anim){
        var ok=Math.abs(v-sE(p,x))<0.6;
        ctx.fillStyle=ok?OKC:NGC; ctx.font='bold 13px system-ui'; ctx.textAlign='center'; ctx.textBaseline='bottom';
        ctx.fillText(ok?'○':'×', A.clamp(x*u,8,w-8), eY(v)-8);
      }
    });
  }
  // タップした密・疎（E3）
  if(p.marks){
    p.marks.forEach(function(m){
      var col=m.kind==='dense'?DENSE:SPARSE;
      ctx.strokeStyle=col; ctx.lineWidth=2.4; ctx.beginPath(); ctx.arc(m.x*u,y0,Math.max(8,u*0.4),0,Math.PI*2); ctx.stroke();
      ctx.fillStyle=col; ctx.font='bold 13px system-ui'; ctx.textAlign='center'; ctx.textBaseline='top';
      var lab=(m.kind==='dense'?'密':'疎')+(view.checked?(m.ok?' ○':' ×'):'');
      ctx.fillText(lab, A.clamp(m.x*u,14,w-14), y0+Math.max(9,u*0.45));
    });
  }
  // x の目盛り
  ctx.fillStyle='rgba(170,205,245,.8)'; ctx.font='10px system-ui'; ctx.textAlign='center'; ctx.textBaseline='bottom';
  for(var k=0;k<=COLS;k+=4) ctx.fillText(String(k), k*u, bh+gh+mb-3);
  ctx.restore();
  A.$('#pxHead').textContent='t = 0';
}
/* 第2部の答え：E1・E2 は点を打つ、E3 は密→疎の順にタップ */
function tapE(e){
  if(!isE(cur) || view.checked || anim) return;
  var r=cvX.getBoundingClientRect(), x=e.clientX-r.left-PADX, y=e.clientY-r.top, p=cur;
  if(y < BR*u) return;
  if(p.type==='E3'){
    var kind = p.marks.length===0 ? 'dense' : (p.marks.length===1 ? 'sparse' : null);
    if(!kind) return;
    p.marks.push({kind:kind, x:A.clamp(Math.round(x/u),0,COLS)});
  } else {
    var best=-1, bd=1e9;
    p.xs.forEach(function(xx,i){ var d=Math.abs(xx*u-x); if(d<bd){bd=d; best=i;} });
    if(best<0 || bd>u*1.2) return;
    p.dots[best]=A.clamp(Math.round((BR+ER)-y/u),-ER,ER);
  }
  draw(); panel();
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
  if(cur.type==='E3') return cur.marks.length===2;
  if(isE(cur)) return cur.dots.filter(function(v){return v!=null;}).length===cur.xs.length;
  if(cur.type==='A') return cur.dots.filter(function(v){return v!=null;}).length===5;
  if(cur.type==='B') return cur.ans.filter(function(v){return !!v;}).length===cur.pts.length;
  return cur.ans!=null;
}
function panel(){
  var p=cur, b=A.$('#pBody'), html='';
  A.$('#pCount').textContent='問題 '+(idx+1)+' / '+set.length;
  if(p.type==='E1' || p.type==='E2'){
    var nd=p.dots.filter(function(v){return v!=null;}).length;
    html='<p>上の帯は、ある瞬間の縦波の玉の並びです。短い縦線は、それぞれの玉のつりあいの位置です。'+(p.type==='E1'?'緑の矢印が、つりあいの位置からのずれ（変位）です。':'')+'</p>'+
      '<p><b>横波表示</b>を描きましょう。<b class="xcol">青い玉</b>（'+p.xs.length+'個）の真下で、下の方眼をタップします。右向きのずれは<b>上</b>、左向きのずれは<b>下</b>です。</p>'+
      '<p class="small">打った点：'+nd+' / '+p.xs.length+'　<button class="btn sm" id="pClr">打ち直す</button></p>';
  } else if(p.type==='E3'){
    var nm=p.marks.length;
    html='<p>縦波の横波表示（右向きの変位を上）が示されています。玉の並びは隠してあります。</p>'+
      (view.checked?'':'<p><b>'+(nm===0?'<span style="color:'+DENSE+'">密</span>の場所を1つタップしましょう。':(nm===1?'つぎに、<span style="color:'+SPARSE+'">疎</span>の場所を1つタップしましょう。':'「答え合わせ」を押しましょう。'))+'</b></p>'+
      '<p class="small"><button class="btn sm" id="pClr">打ち直す</button></p>');
  } else if(p.type==='A'){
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
  if(view.hint && isE(p)){
    html+='<p class="mut small">ヒント：'+(p.type==='E3'?'横波表示から、それぞれの玉が右と左のどちらにずれているかを読みましょう。両側の玉が近づいてくるところが密です。':
      '玉が、つりあいの位置（短い縦線）から右へ何マスずれているかを数えましょう。右へ2マスなら、横軸から上へ2マスです。')+'</p>';
  } else if(view.hint){
    html+='<p class="mut small">ヒント：'+(p.type==='C'?'y-t図で、点Pは t = 0 のあと上がる？下がる？ それと同じ動きになるのは、y-x図の波をどちらへずらしたときか考えましょう。':'点線は、少し後（t = T/8）の波の形です。')+'</p>';
  }
  html+='<div class="result" id="pRes">'+(view.res||'')+'</div>';
  b.innerHTML=html;
  var clr=A.$('#pClr'); if(clr) clr.addEventListener('click',function(){
    if(view.checked) return;
    if(p.type==='E3') p.marks=[]; else if(isE(p)) p.dots=p.xs.map(function(){return null;}); else p.dots=[null,null,null,null,null];
    draw(); panel(); });
  if(clr) clr.disabled=view.checked;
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
  if(p.type==='E1' || p.type==='E2'){
    var nE=0; p.xs.forEach(function(x,i){ if(Math.abs(p.dots[i]-sE(p,x))<0.6) nE++; });
    ok = nE===p.xs.length;
    view.checked=true;
    await play(p.type==='E2'?3600:2800, 1, function(k){ view.a=k; draw(); });
    view.a=1;
    view.res=(ok?'<span class="okt">○ 正解</span>':'<span class="ngt">× おしい</span>')+'　'+p.xs.length+'点中 '+nE+' 点が合っています（半マスまでのずれは合っているとします）。<br><span class="small mut">'+
      (p.type==='E2'?'玉から矢印（ずれ）を出し、':'')+'矢印を 90° 回して下に立てました。緑の線が横波表示です。</span>';
  } else if(p.type==='E3'){
    var c=centersE(p), nOk=0;
    p.marks.forEach(function(m){ m.ok = c[m.kind].some(function(x){ return Math.abs(x-m.x)<=1; }); if(m.ok) nOk++; });
    ok = nOk===2;
    view.checked=true; view.a=1;
    view.res=(ok?'<span class="okt">○ 正解</span>':'<span class="ngt">× おしい</span>')+'　密：'+(p.marks[0].ok?'○':'×')+'、疎：'+(p.marks[1].ok?'○':'×')+
      '<br><span class="small mut">上に玉の並びを出しました。横軸を右下がりに横切るところが密、右上がりに横切るところが疎です。</span>';
  } else if(p.type==='A'){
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
  if(cur.type==='E1' || cur.type==='E2') cur.dots=cur.xs.map(function(){return null;});
  if(cur.type==='E3') cur.marks=[];
  A.$('#pxHeadSub').textContent = isE(cur) ? (cur.type==='E3' ? 'の 横波表示' : 'の 縦波と横波表示') : 'の y-x図';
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
    set=wrong.map(function(p){ var c={}; for(var k in p) if(k!=='ok'&&k!=='dots'&&k!=='ans'&&k!=='marks') c[k]=p[k]; return c; }); show(0); });
  A.$('#pNew').addEventListener('click',function(){ Q.start(); });
  A.$('#pToMenu').addEventListener('click',function(){ A.learn.home(); });
  var ctx=cx; ctx.fillStyle='#0d1118'; ctx.fillRect(0,0,cvX._w,cvX._h);
  A.show('#ptPane',false);
}

Q.start = function(pt){ if(pt) part=pt; set=newSet(); show(0); };
Q.stop = function(){ anim=null; };
/* 動作確認用（画面からは使わない） */
Q._cur=function(){ return cur; }; Q._u=function(){ return u; }; Q._pad=function(){ return PADX; };
Q._centers=function(){ return centersE(cur); };
Q._ans=function(){ return cur.xs.map(function(x){ return sE(cur,x); }); };
Q.relayout = function(){ if(cur) layout(); };

Q.init = function(){
  cvX=A.$('#cvPx'); cvT=A.$('#cvPt'); cx=cvX.getContext('2d'); ct=cvT.getContext('2d');
  cvT.addEventListener('pointerdown',tapT);
  cvX.addEventListener('pointerdown',tapE);
  A.$('#pCheck').addEventListener('click',check);
  A.$('#pNext').addEventListener('click',function(){ if(idx>=set.length-1) finish(); else show(idx+1); });
  A.$('#pHint').addEventListener('click',function(){ view.hint=true; draw(); panel(); });
  var rt=null;
  window.addEventListener('resize',function(){ clearTimeout(rt); rt=setTimeout(Q.relayout,80); });
};

})(W);
