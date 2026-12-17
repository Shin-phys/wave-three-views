/* =========================================================
   第2部「縦波」ステップL0〜L4（learn/02-part2-longitudinal.md、WAVE-L-F-30〜F-35）
   画面：上の帯に玉の並び（縦波そのもの）、その下に横波表示（y-x図）、右に y-t図。
   帯と横波表示は同じ縮尺。帯は重ね描きで描き、横波表示はフレームの画像を使う
   （y-t図を縦の画素列から作るので、帯の玉がフレームに入らないようにしている）。
   ========================================================= */
(function(A){
'use strict';
var S=A.study, L=A.labels, G=A.gen, LG=G.LONG;
var P = A.part2 = {step:0, reached:0};
var NAMES=['1つの玉を追う','ずれを矢印で見る','矢印を立てる','密と疎をさがす','1つの玉の動きを記録する'];
var ADV=5;
var XCOL='#5aa9ff', PEN='#6fe3c1', MINE='#ff6fb5', DENSE='#f2c230', SPARSE='#7fe7ef';
var DUR=1100;                       // 矢印1本が回って着地するまで（ミリ秒）
var st={};

/* 重ね描きの状態 */
var vis = {active:false, ball:null, trail:false, arrows:false, grid:false, cover:true, axes:false,
  land:{}, landF:0, connT0:null, hideBand:false, labels:false, marks:[]};

function reduce(){ return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
function body(html){ A.$('#lBody').innerHTML=html; }
function result(html){ var r=A.$('#lRes'); if(r) r.innerHTML=html; }
function q(text, choices, id){
  return '<div class="q"><b>'+text+'</b><div class="choices" id="'+id+'">'+
    choices.map(function(c,i){ return '<button class="btn sm" data-i="'+i+'">'+c+'</button>'; }).join('')+'</div></div>';
}
function onChoice(id, fn){
  A.$$('#'+id+' button').forEach(function(b){
    b.addEventListener('click',function(){ if(b.parentNode.dataset.done) return; fn(+b.dataset.i); });
  });
}
function mark(id, pick){
  var box=A.$('#'+id); if(!box) return; box.dataset.done='1';
  A.$$('button',box).forEach(function(b){ var i=+b.dataset.i; if(i===pick) b.classList.add('ok'); b.disabled=i!==pick; });
}
function rec(){ return A.naming.yt ? '右の<b>y-t図</b>' : '右の<b>記録</b>'; }
function showYt(on){ A.$('#ytPane').classList.toggle('off',!on); }
function transport(on){ A.show('#transport',on); }
function setLine(x){ A.lines=[{x:x}]; A.emit('lines'); }
function ensure(){
  if(!A.src || A.src.id!=='long'){ G.open('long'); S.reset(); S.enabled=true; A.lines=[]; A.emit('lines'); }
}
function disp(f,x){ return G.disp(f,x); }             // 右向きを正（画素）
function nearestNat(x){ var b=G.BALLS[0]; G.BALLS.forEach(function(v){ if(Math.abs(v-x)<Math.abs(b-x)) b=v; }); return b; }
/* 帯のタップ：いまの玉の位置にいちばん近い玉 */
function nearestNow(x){
  var best=null, bd=1e9;
  G.BALLS.forEach(function(bx){ var d=Math.abs(bx+disp(A.cur,bx)-x); if(d<bd){bd=d; best=bx;} });
  return bd<=8 ? best : null;
}
function ease(k){ return k<0.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2; }

/* ---------- 密・疎の場所（コマ f）。右へ下がって横軸を横切るところが密、上がって横切るところが疎 ---------- */
function centers(f){
  var out={dense:[], sparse:[]}, W=A.src.W, a=disp(f,0);
  for(var x=0.5; x<=W; x+=0.5){
    var b=disp(f,x);
    if(a>0 && b<=0) out.dense.push(x-0.25);
    else if(a<0 && b>=0) out.sparse.push(x-0.25);
    a=b;
  }
  if(Math.abs(disp(f,0))<0.3 && disp(f,1)>0) out.sparse.unshift(0);
  if(Math.abs(disp(f,0))<0.3 && disp(f,1)<0) out.dense.unshift(0);
  return out;
}

/* ---------- 重ね描き ---------- */
function arrowC(ctx, x0, y0, dx, dy, color, w){
  var Ln=Math.hypot(dx,dy); if(Ln<1.5) return;
  var hs=Math.min(7, Ln*0.6);
  ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=w||2;
  var ux=dx/Ln, uy=dy/Ln;
  ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x0+dx-ux*hs*0.6,y0+dy-uy*hs*0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0+dx,y0+dy); ctx.lineTo(x0+dx-hs*ux+hs*0.55*uy, y0+dy-hs*uy-hs*0.55*ux); ctx.lineTo(x0+dx-hs*ux-hs*0.55*uy, y0+dy-hs*uy+hs*0.55*ux); ctx.fill();
}
function landP(bx, now){
  var t0=vis.land[bx]; if(t0==null) return null;
  return A.clamp((now-t0)/(reduce()?1:DUR), 0, 1);
}
function drawBand(ctx, V){
  if(!vis.active || !A.src || A.src.id!=='long') return;
  var f=A.cur, W=V.cssW, s=V.s, sx=V.sx2c, sy=V.sy2c;
  var yB=sy(LG.BAND), y0=sy(LG.Y0), yBot=sy(A.src.H-14), now=performance.now();
  // 下の段：横波表示を作るまでは隠す
  if(vis.cover){
    ctx.fillStyle='#07090d'; ctx.fillRect(0,yB,W,yBot-yB);
    if(!vis.axes){
      ctx.fillStyle='rgba(150,160,178,.45)'; ctx.font='12px system-ui'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText('（この場所は、あとで使います）', W/2, (yB+yBot)/2);
    }
  }
  // 方眼（1マス = 1 cm）
  if(vis.grid){
    ctx.strokeStyle='rgba(120,140,170,.13)'; ctx.lineWidth=1;
    for(var gx=0; gx<=A.src.W; gx+=LG.GRID){ var cx=Math.round(sx(gx))+0.5; ctx.beginPath(); ctx.moveTo(cx,0); ctx.lineTo(cx,(vis.cover&&!vis.axes)?yB:yBot); ctx.stroke(); }
    if(!vis.cover || vis.axes){
      for(var gy=LG.Y0%LG.GRID; gy<=A.src.H-14; gy+=LG.GRID){ if(gy<LG.BAND) continue; var cy=Math.round(sy(gy))+0.5; ctx.beginPath(); ctx.moveTo(0,cy); ctx.lineTo(W,cy); ctx.stroke(); }
    }
  }
  // 横軸と「右 → 上」
  if(vis.axes || !vis.cover){
    ctx.strokeStyle='#4a5a74'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(0,y0); ctx.lineTo(W,y0); ctx.stroke();
    ctx.font='11px system-ui'; ctx.textAlign='right'; ctx.textBaseline='top';
    var tw=ctx.measureText('右向きのずれ → 上').width+10;
    ctx.fillStyle='rgba(6,18,31,.85)'; ctx.fillRect(W-tw-4, yB+4, tw, 17);
    ctx.fillStyle='#cfe0f5'; ctx.fillText('右向きのずれ → 上', W-9, yB+7);
  }
  // 上の帯
  ctx.fillStyle='#0e131b'; ctx.fillRect(0,0,W,yB);
  ctx.strokeStyle='#33405a'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(0,yB+0.5); ctx.lineTo(W,yB+0.5); ctx.stroke();
  if(vis.grid){
    ctx.strokeStyle='rgba(120,140,170,.13)';
    for(var gx2=0; gx2<=A.src.W; gx2+=LG.GRID){ var cx2=Math.round(sx(gx2))+0.5; ctx.beginPath(); ctx.moveTo(cx2,0); ctx.lineTo(cx2,yB); ctx.stroke(); }
  }
  // 位置線は帯の中にも引き直す
  A.lines.forEach(function(l,i){ ctx.strokeStyle=A.LINE_COLORS[i]; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(sx(l.x),0); ctx.lineTo(sx(l.x),yB); ctx.stroke(); });
  ctx.fillStyle='rgba(180,195,215,.7)'; ctx.font='10px system-ui'; ctx.textAlign='left'; ctx.textBaseline='top';
  ctx.fillText('玉の並び', 4, 3);
  var yBall=sy(LG.BALLY), yTick=sy(LG.TICKY), r=Math.max(2.4, 1.6*s);
  if(vis.hideBand){
    ctx.fillStyle='rgba(180,195,215,.55)'; ctx.font='12px system-ui'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText('（答えたあとで、玉の並びを見せます）', W/2, yB/2+4);
    return;
  }
  // 密・疎の場所（L3 の答えのあと）
  if(vis.labels){
    var c=centers(f);
    [['dense',DENSE,'密'],['sparse',SPARSE,'疎']].forEach(function(k){
      c[k[0]].forEach(function(x){
        var cx=sx(x);
        ctx.fillStyle=k[1]; ctx.globalAlpha=0.16; ctx.fillRect(cx-sx(14)+sx(0), 0, sx(28)-sx(0), yB); ctx.globalAlpha=1;
        ctx.strokeStyle=k[1]; ctx.setLineDash([3,3]); ctx.lineWidth=1.2;
        ctx.beginPath(); ctx.moveTo(cx,yB); ctx.lineTo(cx,y0); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(cx,y0,3.5,0,Math.PI*2); ctx.fill();
        ctx.font='bold 13px system-ui'; ctx.textAlign='center'; ctx.textBaseline='bottom';
        ctx.fillText(k[2], A.clamp(cx,10,W-10), yB-3);
      });
    });
  }
  // つりあいの位置（短い縦の目盛り線）
  ctx.strokeStyle='rgba(150,175,210,.75)'; ctx.lineWidth=1.2;
  G.BALLS.forEach(function(bx){ var cx=sx(bx); ctx.beginPath(); ctx.moveTo(cx,yTick-4); ctx.lineTo(cx,yTick+4); ctx.stroke(); });
  // 玉をつなぐばね（細い線）
  ctx.strokeStyle='rgba(150,160,178,.45)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(0,yBall); ctx.lineTo(W,yBall); ctx.stroke();
  // 選んだ玉が動く範囲（L0 の答えのあと）
  if(vis.ball!=null && vis.trail){
    ctx.fillStyle='rgba(255,111,181,.35)';
    ctx.fillRect(sx(vis.ball-LG.AMP), yBall-r-2, sx(vis.ball+LG.AMP)-sx(vis.ball-LG.AMP), 2*r+4);
  }
  // 玉
  G.BALLS.forEach(function(bx){
    var cx=sx(bx+disp(f,bx)), sel=bx===vis.ball;
    ctx.fillStyle=sel?MINE:'#f3f6fb';
    ctx.beginPath(); ctx.arc(cx,yBall,sel?r+1.5:r,0,Math.PI*2); ctx.fill();
    if(sel){ ctx.strokeStyle='#fff'; ctx.lineWidth=1.2; ctx.stroke(); }
  });
  // 変位の矢印（帯の中で横向き）、回る矢印、立った矢印
  var landedAt = f===vis.landF;
  G.BALLS.forEach(function(bx){
    var d=disp(vis.land[bx]!=null ? vis.landF : f, bx)*s, p=landP(bx,now), tx=sx(bx);
    if(p==null || p===0){
      if(vis.arrows) arrowC(ctx, tx, yTick, d, 0, PEN, 2);
      return;
    }
    if(p<0.5){
      var th=ease(p/0.5)*Math.PI/2;
      arrowC(ctx, tx, yTick, d*Math.cos(th), -d*Math.sin(th), PEN, 2.2);
    } else if(p<1){
      var yy=yTick+(y0-yTick)*ease((p-0.5)/0.5);
      arrowC(ctx, tx, yy, 0, -d, PEN, 2.2);
    } else if(landedAt){
      arrowC(ctx, tx, y0, 0, -d, 'rgba(111,227,193,.8)', 2);
      ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(tx, y0-d, 2.8, 0, Math.PI*2); ctx.fill();
    }
  });
  // 矢印の先をつなぐ
  if(vis.connT0!=null && landedAt){
    var k=A.clamp((now-vis.connT0)/(reduce()?1:1300),0,1);
    if(k>0){
      ctx.strokeStyle=PEN; ctx.lineWidth=2.6; ctx.beginPath();
      var xe=A.src.W*k;
      for(var x=0; x<=xe; x+=2){ var py=y0-disp(vis.landF,x)*s, px=sx(x); if(x) ctx.lineTo(px,py); else ctx.moveTo(px,py); }
      ctx.stroke();
    }
  }
  // 生徒がタップした「密」「疎」の場所（L3）
  vis.marks.forEach(function(m){
    var col=m.kind==='dense'?DENSE:SPARSE, cx=sx(m.x);
    ctx.strokeStyle=col; ctx.lineWidth=2.4; ctx.beginPath(); ctx.arc(cx,y0,9,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle=col; ctx.font='bold 13px system-ui'; ctx.textAlign='center'; ctx.textBaseline='top';
    var lab=(m.kind==='dense'?'密':'疎')+(m.ok==null?'？':(m.ok?' ○':' ×'));
    ctx.fillText(lab, A.clamp(cx,14,W-14), y0+12);
  });
}

/* アニメーションの間だけ描き直す */
var raf=null, onIdle=null;
function busyAnim(){
  var now=performance.now(), any=false;
  for(var k in vis.land){ var p=landP(+k,now); if(p!=null && p<1) any=true; }
  if(vis.connT0!=null && now-vis.connT0 < (reduce()?1:1300)) any=true;
  return any;
}
function kick(){
  if(raf) return;
  (function loop(){
    A.view.renderOv();
    if(busyAnim()) raf=requestAnimationFrame(loop);
    else { raf=null; if(onIdle) onIdle(); }
  })();
}

/* ---------- 道具：帯と横波表示のタップ ---------- */
var mode={band:null, graph:null};
var tool = {
  kind:'learn2',
  vidDown:function(p,e){
    if(p.y < LG.BAND) return mode.band ? (mode.band(p)!==false) : true;
    if(S.tapMode) return S.tool.vidDown(p,e);
    return mode.graph ? (mode.graph(p)!==false) : true;
  },
  ytDown:function(p,e){ if(S.predMode) return S.tool.ytDown(p,e); return false; },
  ytMove:function(p,e){ return S.tool.ytMove(p,e); },
  ytUp:function(p,e){ S.tool.ytUp(p,e); },
  drawVid:function(ctx,V){ drawBand(ctx,V); S.tool.drawVid(ctx,V); }
};

/* ---------- 進め方 ---------- */
function okNow(){
  var k=P.step, s=st[k]||{};
  if(k===0) return !!s.answered;
  if(k===1) return !!s.shown;
  if(k===2) return !!A.naming.trans && !!s.done;
  if(k===3) return !!s.judged;
  if(k===4) return S.recorded && A.naming.yt;
  return true;
}
function nav(){
  var ok=okNow();
  A.$('#lNext').disabled = !ok || S.busy() || !!raf;
  A.$('#lBack').disabled = P.step<=0 || S.busy();
  A.$('#lNext').textContent = P.step===4 ? 'メニューへ' : '次へ';
  if(ok) P.reached=Math.max(P.reached, P.step+1);
  A.$$('#lSteps li').forEach(function(li){
    var n=+li.dataset.step;
    li.classList.toggle('on', n===P.step);
    li.classList.toggle('done', n!==P.step && n<P.reached);
  });
}

var STEPS=[];

/* L0：1つの玉を追う */
STEPS[0]=function(){
  var s=st[0]=st[0]||{};
  vis.cover=true; vis.axes=false; vis.grid=false; vis.arrows=false; vis.labels=false; vis.marks=[];
  vis.ball=s.ball!=null?s.ball:null; vis.trail=!!s.answered;
  L.subT='の 玉の並び'; L.showX=false;
  showYt(false); transport(true);
  mode.band=function(p){
    var b=nearestNow(p.x); if(b==null) return true;
    s.ball=b; vis.ball=b; A.view.renderOv(); draw(); return true;
  };
  function draw(){
    body('<p>上の帯は、ばねでつながった玉の列です。▶ で再生すると、波が右へ伝わっていきます。玉は左右にゆれます（<b>縦波</b>）。</p>'+
      '<p>上の帯の玉を1つタップして、目で追いましょう。選んだ玉に色が付きます。</p>'+
      (s.ball!=null ? q('選んだ玉は、右へ進んでいきましたか？',['進んでいった','進んでいない'],'d0') : '')+
      '<div class="result" id="lRes"></div>');
    if(s.ball!=null){
      if(s.answered){ mark('d0',s.pick); res(); }
      onChoice('d0',function(i){ s.answered=true; s.pick=i; mark('d0',i); vis.trail=true; A.view.renderOv(); res(); nav(); });
    }
    nav();
  }
  function res(){ result('選んだ玉が動いた範囲に、色を付けました。<br>あなたの答え：'+(s.pick?'進んでいない':'進んでいった')+'<br><span class="mut small">第1部の横波と同じように、玉はその場でゆれるだけで、波と一緒に進んではいきません。</span>'); }
  draw();
};

/* L1：ずれを矢印で見る */
STEPS[1]=function(){
  var s=st[1]=st[1]||{};
  vis.cover=true; vis.axes=false; vis.grid=true; vis.arrows=!!s.shown; vis.labels=false; vis.marks=[]; vis.ball=null; vis.trail=false;
  L.subT='の 玉の並び'; L.showX=false;
  showYt(false); transport(true);
  mode.band=function(){ return true; };
  body('<p>玉の下の短い縦線は、それぞれの玉の<b>つりあいの位置</b>（波が来る前にいた場所）です。</p>'+
    '<p>つりあいの位置からのずれが、第1部と同じ<b>変位</b>です。縦波では、ずれは右向きか左向きです。</p>'+
    '<div class="row"><button class="btn" id="lArr"></button></div>'+
    '<p class="mut small" id="lArrHint"></p>');
  var b=A.$('#lArr');
  function lab(){
    b.textContent = vis.arrows ? '矢印を消す' : 'ずれを矢印で表示する';
    A.$('#lArrHint').textContent = vis.arrows ? '▶ で再生したり、◀ ▶ でコマを送ったりして、矢印の向きと長さの変わり方を見ましょう。' : '';
  }
  lab();
  b.addEventListener('click',function(){ vis.arrows=!vis.arrows; s.shown=true; lab(); A.view.renderOv(); nav(); });
  nav();
};

/* L2：矢印を立てる（はじめの数本は1本ずつ、残りはまとめて。WAVE-L-Q-09） */
STEPS[2]=function(){
  var s=st[2]=st[2]||{taps:0};
  A.stop(); A.goto(0);
  vis.landF=0; vis.grid=true; vis.arrows=true; vis.axes=true; vis.labels=false; vis.marks=[]; vis.ball=null; vis.trail=false;
  vis.cover = !A.naming.trans || !s.done;
  if(s.done){ G.BALLS.forEach(function(bx){ vis.land[bx]=-Infinity; }); vis.connT0=-Infinity; }
  L.subT = A.naming.trans ? 'の 横波表示（y-x図）' : 'の 玉の並び';
  L.showX=false;
  showYt(false); transport(!!s.done);
  var NEED=3;
  function landed(){ var n=0, now=performance.now(); G.BALLS.forEach(function(bx){ var p=landP(bx,now); if(p!=null) n++; }); return n; }
  function start(bx, delay){
    if(vis.land[bx]!=null) return false;
    vis.land[bx]=performance.now()+(delay||0); kick(); return true;
  }
  mode.band=function(p){
    if(s.done || vis.connT0!=null) return true;
    var bx=nearestNat(p.x);
    if(Math.abs(bx-p.x)>7) { var b2=nearestNow(p.x); if(b2==null) return true; bx=b2; }
    if(start(bx,0)){ s.taps++; draw(); }
    return true;
  };
  mode.graph=function(){ return true; };
  onIdle=function(){
    if(P.step!==2) return;
    if(landed()===G.BALLS.length && vis.connT0==null){ vis.connT0=performance.now(); kick(); draw(); return; }
    if(vis.connT0!=null && !s.done){ s.done=true; name(); }
    nav();
  };
  function name(){
    var t=A.timeOf(vis.landF).toFixed(2);
    setTimeout(function(){
      A.naming.show('yx',
        '<div>時刻 <b class="tcol">t = '+t+' s</b> の縦波を、右向きの変位を<b>上</b>、左向きの変位を<b>下</b>に描き直しました。<br>横軸は場所 <b class="xcol">x</b>、縦軸は変位 <b>y</b>（右向きを正）。</div>'+
        '<div class="big">これを <b>横波表示</b> といいます</div>'+
        '<div class="small mut" style="margin-top:6px">横波表示は、縦波の y-x図です。</div>',
        function(){
          vis.cover=false; L.subT='の 横波表示（y-x図）'; L.refresh(); transport(true); draw(); nav();
        }, {top:LG.BAND, key:'trans', ylab:'y（変位、右向きを上）'});
    }, 300);
  }
  function draw(){
    var n=landed(), all=n===G.BALLS.length;
    body('<p>帯の中の矢印を <b>90°</b> 回して立てます。右向きの矢印は<b>上向き</b>に、左向きの矢印は<b>下向き</b>になります。</p>'+
      '<p>上の帯で、玉（矢印）をタップしましょう。その矢印が回って、下の図の<b>同じ場所 x</b> に立ちます。</p>'+
      '<p class="small">立てた矢印：<b>'+n+'</b> / '+G.BALLS.length+' 本</p>'+
      '<div class="row"><button class="btn" id="lAll">のこりをまとめて立てる</button></div>'+
      '<p class="mut small" id="lAllHint">'+(s.taps<NEED ? 'まず'+NEED+'本、自分でタップして立ててみましょう（あと '+(NEED-s.taps)+' 本）。' : '')+'</p>'+
      '<div class="result" id="lRes"></div>'+
      (s.done && A.naming.trans ? '<div class="q"><b>確かめよう</b><p>▶ で再生して、上の玉の並びと、下の横波表示が一緒に動く様子を見ましょう。玉が右へずれているところは、横波表示では横軸より上にあります。</p></div>' : ''));
    var b=A.$('#lAll');
    b.disabled = s.done || all || s.taps<NEED || vis.connT0!=null;
    b.addEventListener('click',function(){
      var i=0;
      G.BALLS.forEach(function(bx){ if(start(bx, i*70)) i++; });
      draw();
    });
    if(all && !s.done) result('矢印の先をつないでいます…');
    nav();
  }
  draw();
  if(s.done) A.view.renderOv();
};

/* L3：密と疎をさがす */
STEPS[3]=function(){
  var s=st[3]=st[3]||{};
  A.stop(); A.goto(0);
  vis.cover=false; vis.axes=true; vis.grid=true; vis.ball=null; vis.trail=false;
  vis.land={}; vis.connT0=null;
  vis.hideBand=!s.judged; vis.labels=!!s.judged; vis.arrows=!!s.judged;
  vis.marks=(s.marks||[]).slice();
  L.subT='の 横波表示（y-x図）'; L.showX=false;
  showYt(false); transport(!!s.judged);
  mode.band=function(){ return true; };
  mode.graph=function(p){
    if(s.judged) return true;
    var kind = vis.marks.length===0 ? 'dense' : (vis.marks.length===1 ? 'sparse' : null);
    if(!kind) return true;
    vis.marks.push({kind:kind, x:Math.round(p.x/LG.GRID)*LG.GRID});
    A.view.renderOv(); draw(); return true;
  };
  function judge(){
    var c=centers(0);
    vis.marks.forEach(function(m){
      var list=c[m.kind]; m.ok = list.some(function(x){ return Math.abs(x-m.x)<=12; });
    });
    s.marks=vis.marks.slice(); s.judged=true;
    vis.hideBand=false; vis.labels=true; vis.arrows=true;
    A.view.renderOv(); transport(true); draw(); nav();
  }
  function draw(){
    var n=vis.marks.length;
    var ask = s.judged ? '' : (n===0 ? '横波表示の上で、<b style="color:'+DENSE+'">密</b>だと思う場所をタップしましょう。' :
      (n===1 ? 'つぎに、<b style="color:'+SPARSE+'">疎</b>だと思う場所をタップしましょう。' : '「答え合わせ」を押しましょう。'));
    var res='';
    if(s.judged){
      var dm=vis.marks[0], sm=vis.marks[1];
      res=(dm.ok&&sm.ok?'<span class="okt">○ 正解</span>':'<span class="ngt">× おしい</span>')+
        '　密：'+(dm.ok?'○':'×')+'、疎：'+(sm.ok?'○':'×')+'<br><span class="small mut">上の帯に玉の並びと、本当の密・疎の場所を出しました。</span>';
    }
    body('<p>縦波では、玉が集まっているところを<b style="color:'+DENSE+'">密</b>、まばらなところを<b style="color:'+SPARSE+'">疎</b>といいます。</p>'+
      '<p>上の玉の並びは隠してあります。<b>下の横波表示だけ</b>から考えましょう。</p>'+
      (ask?'<div class="q"><b>'+ask+'</b></div>':'')+
      '<div class="row">'+(s.judged?'':'<button class="btn sm" id="lRedo">打ち直す</button><button class="btn primary" id="lJudge">答え合わせ</button>')+'</div>'+
      '<div class="result" id="lRes">'+res+'</div>'+
      (s.judged ? '<div class="q"><b>確かめよう</b><p>密のところでは、左の玉は右へ、右の玉は左へずれて、玉が集まっています。横波表示では、ここは横軸を<b>右下がり</b>に横切ります。疎はその逆で、横軸を<b>右上がり</b>に横切ります。</p>'+
        '<p class="small">▶ で再生すると、密と疎の場所も波と一緒に右へ進んでいきます。</p>'+
        '<div class="row"><button class="btn sm" id="lAgain">もう一度やる</button></div></div>' : ''));
    var rd=A.$('#lRedo'); if(rd){ rd.disabled=!n; rd.addEventListener('click',function(){ vis.marks=[]; A.view.renderOv(); draw(); }); }
    var jg=A.$('#lJudge'); if(jg){ jg.disabled=n<2; jg.addEventListener('click',judge); }
    var ag=A.$('#lAgain'); if(ag) ag.addEventListener('click',function(){ st[3]={}; P.go(3); });
    nav();
  }
  draw();
};

/* L4：1つの玉の動きを記録する（第1部のステップ3〜4と同じ操作） */
STEPS[4]=function(){
  var s=st[4]=st[4]||{};
  vis.cover=false; vis.axes=true; vis.grid=false; vis.arrows=false; vis.labels=false; vis.marks=[]; vis.hideBand=false;
  vis.land={}; vis.connT0=null; vis.ball=null; vis.trail=false;
  L.subT='の 横波表示（y-x図）';
  if(!A.lines.length && s.x!=null) setLine(s.x);      // ほかのステップへ行って戻ったとき
  if(!A.lines.length){
    // まず玉を選ぶ
    L.showX=false; showYt(false); transport(false);
    var pick=function(p){ var b = p.y<LG.BAND ? nearestNow(p.x) : nearestNat(p.x); if(b==null) return true; S.reset(); S.enabled=true; s.x=b; setLine(b); P.go(4); return true; };
    mode.band=pick; mode.graph=pick;
    body('<p>玉を1つ選んで、その玉の動きを時刻ごとに記録します。</p><p>上の帯か、下の横波表示で、玉をタップしましょう。</p>');
    nav(); return;
  }
  L.showX=true;
  showYt(true);
  mode.band=function(){ return true; }; mode.graph=function(){ return true; };
  if(!S.recorded){
    transport(false); A.ytLocked=true; A.ytReveal=A.ytReveal||{upto:0};
    S.tapMode=true; S.adv=function(){ return ADV; };
    S.onDot=function(){ counts(); nav(); };
    S.onWrap=function(){ A.toast('最後まで打ちました。最初のコマにもどります'); };
  } else { transport(true); }
  body((S.recorded?'':
    '<p>線の場所の玉について、<b>横波表示</b>での高さ（右向きの変位を上）を、左の図でタップしましょう。タップすると'+rec()+'に点が打たれて、少し先のコマへ進みます。</p>'+
    '<p class="small">打った点：<b id="lDotN">0</b> 個　<button class="btn sm" id="lUndo">1つもどる</button></p>'+
    '<div class="row"><button class="btn" id="lPred">続きを予想して描く</button></div><p class="mut small" id="lPredHint"></p>'+
    '<div class="q"><b>何点か打ったら、左の図の「▶ 記録をはじめる」を押して確かめましょう。</b>'+
    '<div class="row"><button class="btn sm" id="lSkip">最後までとばす</button></div></div>')+
    '<div class="result" id="lRes"></div>'+
    '<div class="q" id="lSum" style="display:none"><b>確かめよう</b><p>縦波も、横波表示にすれば、第1部の横波と同じように <b>y-x図</b> と <b>y-t図</b> で表せます。y-t図の縦軸も、右向きの変位を上にとったものです。</p>'+
    '<div class="row"><button class="btn sm" id="lToPrac2">練習問題（第2部）へ</button><button class="btn sm" id="lOther">別の玉でやり直す</button></div></div>');
  function counts(){ var e=A.$('#lDotN'); if(e) e.textContent=S.dotCount(); var pb=A.$('#lPred'); if(pb) pb.disabled=S.dotCount()<3; }
  counts();
  var un=A.$('#lUndo'); if(un) un.addEventListener('click',function(){ S.undoDot(); counts(); nav(); });
  var pr=A.$('#lPred');
  if(pr) pr.addEventListener('click',function(){
    S.predMode=!S.predMode; pr.classList.toggle('on',S.predMode);
    A.$('#lPredHint').textContent = S.predMode ? rec()+'の上を、左から右へなぞって描きます。' : '';
  });
  function startRec(){
    S.tapMode=false; S.predMode=false; A.ytLocked=true;
    S.record('normal').then(function(done){ if(done) after(); else A.cta.show('▶ 記録をはじめる', startRec, 'corner'); nav(); });
    nav();
  }
  if(!S.recorded) A.cta.show('▶ 記録をはじめる', startRec, 'corner');
  var sk=A.$('#lSkip'); if(sk) sk.addEventListener('click',function(){ A.cta.hide(); S.tapMode=false; S.predMode=false; S.finish(); after(); });
  function after(){
    transport(true); A.ytLocked=false;
    if(A.naming.yt){ P.go(4); return; }
    var x=L.xText(A.lines[0].x);
    setTimeout(function(){
      A.naming.show('yt',
        '<div>場所 <b class="xcol">'+x+'</b> の玉の、時刻ごとの変位（右向きを上）。<br>横軸は時刻 <b class="tcol">t</b>、縦軸は変位 <b>y</b>。</div><div class="big">これを <b>y-t図</b> といいます</div>'+
        '<div style="margin-top:6px">y-t図は、<b>場所 x を1つに決めて</b>（1つの玉を選んで）、時刻ごとの変位を並べた図です。</div>',
        function(){ P.go(4); }, {top:LG.BAND, ylab:'y（変位、右向きを上）'});
    }, 350);
  }
  function done(){
    result('右の図が、線の場所の玉の <b>y-t図</b> です。打った点や予想の線と比べましょう。');
    var sm=A.$('#lSum'); if(sm) sm.style.display='';
    bindSum(); nav();
  }
  function bindSum(){
    var tp=A.$('#lToPrac2'); if(tp) tp.onclick=function(){ A.learn.startPractice(2); };
    var ot=A.$('#lOther'); if(ot) ot.onclick=function(){ S.reset(); S.enabled=true; s.x=null; A.lines=[]; A.emit('lines'); A.ytReveal=null; A.yt.renderBase(); P.go(4); };
  }
  if(S.recorded && A.naming.yt){ done(); }
  nav();
};

/* ---------- 進め方 ---------- */
P.go = function(k){
  S.cancel(); A.stop(); A.cta.cancel(); A.cta.hide();
  if(raf){ cancelAnimationFrame(raf); raf=null; }
  // 回している途中の矢印は、着地させておく
  for(var b in vis.land){ if(vis.land[b]!=null && vis.land[b]>-Infinity) vis.land[b]=-Infinity; }
  onIdle=null;
  P.step=A.clamp(k,0,4);
  ensure();
  S.enabled=true; S.tapMode=false; S.predMode=false; S.onDot=null; S.onWrap=null;
  S.showMine = P.step===4;
  A.ytLocked=false; A.ytReveal=null; A.maxLines=1;
  L.star=null; L.ghosts=[]; L.ball=null; L.trail=false; L.arrow=0; L.showT=true;
  S.setDim(false);
  mode.band=null; mode.graph=null;
  if(P.step!==2){ vis.land={}; vis.connT0=null; }
  if(P.step!==3) vis.hideBand=false;
  if(P.step<4 && A.lines.length){ A.lines=[]; A.emit('lines'); }
  vis.active=true;
  A.tool=tool;
  STEPS[P.step]();
  if(P.step!==2 && P.step!==3 && !(P.step===4 && S.dotCount())) A.toStart();
  A.view.layout();
  L.refresh();
  A.$('#stage').scrollTop=0;
};
P.start = function(){
  var ol=A.$('#lSteps'); ol.innerHTML='';
  NAMES.forEach(function(n,i){
    var li=document.createElement('li'); li.dataset.step=i; li.textContent=n;
    li.addEventListener('click',function(){ if(i<=P.reached && i!==P.step && !S.busy() && !raf) P.go(i); });
    ol.appendChild(li);
  });
  P.go(Math.min(P.step, P.reached));
};
P.stop = function(){ vis.active=false; };

P.init = function(){
  A.$('#lNext').addEventListener('click',function(){
    if(A.learn.part!==2) return;
    if(P.step===4){ A.learn.home(); return; }
    P.go(P.step+1);
  });
  A.$('#lBack').addEventListener('click',function(){ if(A.learn.part===2) P.go(P.step-1); });
  A.$('#cvYt').addEventListener('pointerup',function(){ if(A.learn && A.learn.view==='steps' && A.learn.part===2) nav(); });
};

})(W);
