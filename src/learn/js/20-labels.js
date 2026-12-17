/* =========================================================
   数字の見出しと目盛り（learn/04-screen.md §2〜§3、WAVE-L-F-21〜F-24）
   場所 x は青、時刻 t はオレンジ。
   y-x図の見出しに「t = …」、y-t図の見出しに「x = …」を大きく出す。
   それぞれの見出しが、相手のグラフの横軸の量になる。
   ========================================================= */
(function(A){
'use strict';
var L = A.labels = {showX:false, showT:true, ball:null, trail:false, arrow:0, star:null, ghosts:[], subT:null, track:null, ghostText:null, ghostAt:null, meas:null};
var XCOL='#5aa9ff', TCOL='#ff8a3d', MINE='#ff6fb5';

/* 学ぶ版では、2本目の線を紫にする（オレンジは時刻 t に使うため） */
A.LINE_COLORS[1]='#b58cff'; A.LINE_RGB[1]=[181,140,255]; A.LINE_DARK[1]='#7c4fe0';
A.cursorColor = TCOL;

function cmOf(px){ var s=A.src; return (s&&s.pxPerM) ? px*100/s.pxPerM : null; }
L.xText = function(px){
  var c=cmOf(px);
  return c==null ? 'x：線の場所' : ('x = '+(Math.round(c*10)/10)+' cm');
};
L.tText = function(f){ return 't = '+A.timeOf(f).toFixed(2)+' s'; };

/* 見出しの更新 */
function heads(){
  var s=A.src; if(!s) return;
  A.$('#hdT').textContent = L.tText(A.cur);
  A.show('#hdT', L.showT); A.show('#hdTsub', L.showT);
  // 名前が付くまでは、中身を言い表す言葉で呼ぶ（04-screen §3）
  var N=A.naming||{};
  A.$('#hdTsub').textContent = L.subT || (N.yx ? 'の y-x図' : 'の 波の形');
  A.$('#hdXsub').textContent = N.yt ? 'の y-t図' : 'の 玉の記録';
  var parts=A.lines.map(function(l){ return L.xText(l.x); });
  var hx=A.$('#hdX');
  if(parts.length>1){
    hx.innerHTML='<span style="color:'+XCOL+'">'+parts[0]+'</span> <span class="mut small">と</span> <span style="color:'+A.LINE_COLORS[1]+'">'+parts[1]+'</span>';
  } else hx.textContent = parts[0] || 'x = — cm';
  A.$('#hdXbox').classList.toggle('off', !L.showX);
}
L.refresh = function(){ heads(); A.view.renderOv(); A.yt.renderOv(); };

/* ---------- y-x図：x の目盛り、位置線の足元の x、選んだ玉、進む向きの矢印 ---------- */
function drawVid(ctx, V){
  var s=A.src; if(!s) return;
  var H=V.dispH;
  // x の目盛り（10 cm ごと）
  if(s.pxPerM){
    var step=s.pxPerM*0.1;
    ctx.strokeStyle='rgba(150,190,240,.55)'; ctx.fillStyle='rgba(170,205,245,.85)'; ctx.lineWidth=1;
    ctx.font='10px system-ui'; ctx.textAlign='left'; ctx.textBaseline='bottom';
    for(var x=0, k=0; x<=s.W; x+=step, k++){
      var cx=V.sx2c(x); if(cx<0||cx>V.cssW) continue;
      ctx.beginPath(); ctx.moveTo(cx,H); ctx.lineTo(cx,H-6); ctx.stroke();
      if(k>0) ctx.fillText((k*10)+' cm', cx+2, H-1);
    }
  }
  // 前に止めた瞬間の y-x図をうすく重ねる（ステップ0）
  if(L.ghosts.length && s.yAt && (L.ghostAt==null || L.ghostAt===A.cur)){
    L.ghosts.forEach(function(gf){
      ctx.save(); ctx.strokeStyle='rgba(255,138,61,.55)'; ctx.lineWidth=2; ctx.setLineDash([6,4]);
      ctx.beginPath();
      for(var gx=0; gx<=s.W; gx+=2){ var gy=V.sy2c(s.yAt(gf,gx)), cxx=V.sx2c(gx); if(gx) ctx.lineTo(cxx,gy); else ctx.moveTo(cxx,gy); }
      ctx.stroke(); ctx.restore();
      ctx.fillStyle='rgba(255,170,110,.95)'; ctx.font='11px system-ui'; ctx.textAlign='right'; ctx.textBaseline='top';
      ctx.fillText(L.ghostText ? L.ghostText(gf) : '点線：1回目に止めた t = '+A.timeOf(gf).toFixed(2)+' s', V.cssW-8, 6);
    });
  }
  // 波長を測る（ステップ4）：タップした山の印と、山から山までの矢印
  if(L.meas && L.meas.yx && L.meas.yx.f===A.cur && s.yAt){
    var xs=L.meas.yx.xs, f=L.meas.yx.f;
    xs.forEach(function(x){ ctx.fillStyle=XCOL; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(V.sx2c(x),V.sy2c(s.yAt(f,x)),6,0,Math.PI*2); ctx.fill(); ctx.stroke(); });
    if(xs.length===2) span(ctx, V.sx2c(xs[0]), V.sx2c(xs[1]), V.sy2c(s.yAt(f,xs[0]))-16, XCOL, L.meas.yx.label);
  }
  // 位置線の足元に x
  A.lines.forEach(function(l,i){
    if(i>0 && !L.showX) return;
    var cx=V.sx2c(l.x), txt=L.xText(l.x);
    ctx.font='bold 12px system-ui'; var w=ctx.measureText(txt).width+10;
    var bx=A.clamp(cx-w/2, 2, V.cssW-w-2), by=H-40;
    ctx.fillStyle='rgba(6,18,31,.85)'; ctx.fillRect(bx,by,w,18);
    ctx.fillStyle=i?A.LINE_COLORS[1]:XCOL; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(txt, bx+w/2, by+9.5);
  });
  // 選んだ玉（ステップ0・1）と、その玉が通った場所
  if(L.ball!=null && s.fn){
    var g=A.gen;
    if(L.trail){
      ctx.fillStyle='rgba(255,111,181,.55)';
      for(var f=0; f<A.N(); f++){ ctx.beginPath(); ctx.arc(V.sx2c(L.ball), V.sy2c(g.Y0-g.disp(f,L.ball)), 2.2, 0, Math.PI*2); ctx.fill(); }
    }
    var by2=V.sy2c(g.Y0-g.disp(A.cur,L.ball)), bx2=V.sx2c(L.ball);
    ctx.fillStyle=MINE; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.arc(bx2,by2,6,0,Math.PI*2); ctx.fill(); ctx.stroke();
  }
  // 確かめるとき（ステップ6・7）：t = f0 での位置のうすい印と、いまの位置への矢印
  if(L.track && s.yAt){
    var tx=V.sx2c(L.track.x), ty0=V.sy2c(s.yAt(L.track.f0,L.track.x)), ty1=V.sy2c(s.yAt(A.cur,L.track.x));
    ctx.strokeStyle='rgba(255,255,255,.55)'; ctx.setLineDash([3,3]); ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.arc(tx,ty0,7,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
    var dy=ty1-ty0;
    if(Math.abs(dy)>6){
      var hs=7, sg=dy>0?1:-1;
      ctx.strokeStyle='#ffd24a'; ctx.fillStyle='#ffd24a'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(tx+12,ty0); ctx.lineTo(tx+12,ty1-sg*hs); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx+12,ty1); ctx.lineTo(tx+12-6,ty1-sg*hs); ctx.lineTo(tx+12+6,ty1-sg*hs); ctx.fill();
    }
    ctx.fillStyle=MINE; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.arc(tx,ty1,6,0,Math.PI*2); ctx.fill(); ctx.stroke();
  }
  // 進む向きの矢印（ステップ6）
  if(L.arrow){
    var ax=V.cssW/2, ay=18, len=60*L.arrow;
    ctx.strokeStyle='#e9edf3'; ctx.fillStyle='#e9edf3'; ctx.lineWidth=2.5;
    ctx.beginPath(); ctx.moveTo(ax-len/2,ay); ctx.lineTo(ax+len/2,ay); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax+len/2,ay); ctx.lineTo(ax+len/2-10*L.arrow,ay-6); ctx.lineTo(ax+len/2-10*L.arrow,ay+6); ctx.fill();
    ctx.font='12px system-ui'; ctx.textAlign='center'; ctx.textBaseline='top';
    ctx.fillText(L.arrow>0?'右へ進む波':'左へ進む波', ax, ay+9);
  }
}

/* ---------- y-t図：カーソルの上の t、★印 ---------- */
function drawYt(ctx, Y){
  var s=A.src; if(!s) return;
  if(L.star){
    var x=Y.f2c(L.star.f+0.5), y=Y.y2c(L.star.y);
    ctx.fillStyle=TCOL; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5;
    star(ctx,x,y,9); ctx.fill(); ctx.stroke();
  }
  // 周期を測る（ステップ4）
  if(L.meas && L.meas.yt && A.lines.length && s.yAt){
    var lx=A.lines[0].x, fs=L.meas.yt.fs;
    fs.forEach(function(f){ ctx.fillStyle=TCOL; ctx.strokeStyle='#fff'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(Y.f2c(f+0.5),Y.y2c(s.yAt(f,lx)),6,0,Math.PI*2); ctx.fill(); ctx.stroke(); });
    if(fs.length===2) span(ctx, Y.f2c(fs[0]+0.5), Y.f2c(fs[1]+0.5), Y.y2c(s.yAt(fs[0],lx))-16, TCOL, L.meas.yt.label);
  }
  var cx=Y.f2c(A.cur+0.5), txt=L.tText(A.cur);
  ctx.font='bold 12px system-ui'; var w=ctx.measureText(txt).width+10;
  var bx=Math.max(A.$('#ytWrap').scrollLeft+2, cx-w/2);
  ctx.fillStyle='rgba(6,18,31,.85)'; ctx.fillRect(bx,10,w,18);
  ctx.fillStyle=TCOL; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(txt,bx+w/2,19.5);
}
/* 2点の間の両向き矢印とラベル */
function span(ctx, x1, x2, y, col, label){
  var a=Math.min(x1,x2), b=Math.max(x1,x2), hs=6;
  ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(a+hs,y); ctx.lineTo(b-hs,y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(a,y); ctx.lineTo(a+hs,y-4); ctx.lineTo(a+hs,y+4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(b,y); ctx.lineTo(b-hs,y-4); ctx.lineTo(b-hs,y+4); ctx.fill();
  if(label){
    ctx.font='bold 13px system-ui'; var w=ctx.measureText(label).width+10;
    ctx.fillStyle='rgba(6,18,31,.88)'; ctx.fillRect((a+b)/2-w/2, y-22, w, 18);
    ctx.fillStyle=col; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(label,(a+b)/2,y-13);
  }
}
function star(ctx,x,y,r){
  ctx.beginPath();
  for(var i=0;i<10;i++){ var a=-Math.PI/2+i*Math.PI/5, rr=i%2?r*0.45:r; ctx.lineTo(x+rr*Math.cos(a), y+rr*Math.sin(a)); }
  ctx.closePath();
}

L.init = function(){
  A.vidOverlays.push(drawVid);
  A.ytOverlays.push(drawYt);
  A.on('frame',heads);
  A.on('lines',heads);
  A.on('source',heads);
};

})(W);
