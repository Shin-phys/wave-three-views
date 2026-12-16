/* =========================================================
   名前を付けるカード（learn/01 §3、WAVE-L-F-16、F-17、F-26）
   図のまわりを暗くし、横軸と縦軸を矢印付きで伸ばし、図の線を左から右へなぞってから、
   図の上に大きくカードを出す。生徒がタップして閉じるまで出したままにする。
   ========================================================= */
(function(A){
'use strict';
var N = A.naming = {yx:false, yt:false, open:false};
var layer, cv, card;

function reduce(){ return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

/* which: 'yx' | 'yt'。html はカードの中身。閉じたら onClose
   opt（第2部）：top = 図の上の端（画像の縦の位置。上の帯を除くとき）、key = 名前が付いた印の名前、ylab = 縦軸の名前 */
var OPT={};
N.show = function(which, html, onClose, opt){
  A.stop();
  OPT=opt||{};
  var target = which==='yx' ? A.$('#cvVid') : A.$('#ytWrap');
  var r = target.getBoundingClientRect();
  if(which==='yt'){ var c=A.$('#cvYt').getBoundingClientRect(); r={left:r.left, top:r.top, right:Math.min(r.right,c.right), bottom:r.bottom, width:Math.min(r.right,c.right)-r.left, height:r.height}; }
  if(OPT.top){
    var dy = which==='yx' ? A.view.sy2c(OPT.top) : A.yt.y2c(OPT.top);
    r={left:r.left, top:r.top+dy, right:r.right, bottom:r.bottom, width:r.width, height:r.height-dy};
  }
  var W=window.innerWidth, H=window.innerHeight, d=A.dpr();
  cv.width=Math.round(W*d); cv.height=Math.round(H*d); cv.style.width=W+'px'; cv.style.height=H+'px';
  var ctx=cv.getContext('2d'); ctx.setTransform(d,0,0,d,0,0);
  A.show(layer,true); N.open=true;
  card.innerHTML=html+'<div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn primary" id="nameOk">わかった</button></div>';
  card.style.opacity='0';
  // カードの位置：図の下（なぞった線と軸が見えるように）。入らなければ図の上、それも無理なら画面の下に重ねる
  var cw=Math.min(440, W-24);
  card.style.width=cw+'px';
  card.style.left=A.clamp(r.left+r.width/2-cw/2, 12, W-cw-12)+'px';
  card.style.top='0px';
  var ch=card.offsetHeight, top;
  var right=r.left+r.width;
  if(r.top+r.height+12+ch <= H-8) top=r.top+r.height+12;
  else if(r.top-12-ch >= 8) top=r.top-12-ch;
  else if(W-right-24 >= 240){
    // 背の低い画面（スマホの横持ち）：図の右に置く
    cw=Math.min(440, W-right-24); card.style.width=cw+'px'; card.style.left=(right+12)+'px';
    ch=card.offsetHeight; top=A.clamp(r.top, 8, Math.max(8,H-ch-8));
  }
  else top=H-ch-12;
  card.style.top=top+'px';

  var pts = path(which, r);
  var t0=performance.now(), dur=reduce()?1:1400;
  (function step(now){
    if(!N.open) return;
    var k=Math.min(1,(now-t0)/dur);
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle='rgba(4,6,10,.62)'; ctx.fillRect(0,0,W,H);
    ctx.clearRect(r.left, r.top, r.width, r.height);
    ctx.strokeStyle='rgba(255,255,255,.85)'; ctx.lineWidth=2; ctx.strokeRect(r.left+0.5, r.top+0.5, r.width-1, r.height-1);
    axes(ctx, which, r, Math.min(1,k*1.6));
    trace(ctx, pts, Math.max(0,(k-0.25)/0.75));
    if(k<1) requestAnimationFrame(step);
    else card.style.opacity='1';
  })(t0);

  function close(){
    if(!N.open) return;
    N.open=false; A.show(layer,false);
    N[OPT.key||which]=true;
    if(A.labels) A.labels.refresh();
    if(onClose) onClose();
  }
  A.$('#nameOk').addEventListener('click',close);
  layer.onclick=function(e){ if(card.style.opacity==='1' && !card.contains(e.target)) close(); };
};

/* なぞる線：y-x図は玉をつないだ線（いまのコマ）、y-t図は線の場所の高さ（全コマ） */
function path(which, r){
  var s=A.src, V=A.view, out=[];
  if(which==='yx'){
    var vr=A.$('#cvVid').getBoundingClientRect();
    for(var x=0;x<=s.W;x+=2){
      var y = s.yAt ? s.yAt(A.cur,x) : null; if(y==null) continue;
      out.push([vr.left+V.sx2c(x), vr.top+V.sy2c(y)]);
    }
  } else {
    var yr=A.$('#cvYt').getBoundingClientRect(), Lx=A.lines[0]&&A.lines[0].x;
    if(Lx==null) return out;
    for(var f=0;f<A.N();f++){
      var yy=A.yt.pointY(f,Lx); if(yy==null) continue;
      var px=yr.left+A.yt.f2c(f+0.5);
      if(px<r.left-2 || px>r.left+r.width+2) continue;
      out.push([px, yr.top+A.yt.y2c(yy)]);
    }
  }
  return out;
}
function trace(ctx, pts, k){
  if(pts.length<2 || k<=0) return;
  var n=Math.max(2, Math.round(pts.length*k));
  ctx.strokeStyle='#6fe3c1'; ctx.lineWidth=3; ctx.lineJoin='round';
  ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]);
  for(var i=1;i<n;i++) ctx.lineTo(pts[i][0],pts[i][1]);
  ctx.stroke();
}
/* 横軸と縦軸（矢印付き）が伸びる */
function axes(ctx, which, r, k){
  var y0, x0=r.left+10;
  var sy0 = A.src.y0!=null ? A.src.y0 : A.src.H/2;
  if(which==='yx'){ y0=A.$('#cvVid').getBoundingClientRect().top+A.view.sy2c(sy0); }
  else { y0=A.$('#cvYt').getBoundingClientRect().top+A.yt.y2c(sy0); }
  var xlab = which==='yx' ? 'x（場所）' : 't（時刻）';
  var xcol = which==='yx' ? '#5aa9ff' : '#ff8a3d';
  ctx.lineWidth=2.2;
  // 横軸
  var x1=x0+(r.width-24)*k;
  ctx.strokeStyle=xcol; ctx.fillStyle=xcol;
  ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y0); ctx.stroke();
  if(k>0.95){ head(ctx,x1,y0,1,0); ctx.font='bold 13px system-ui'; ctx.textAlign='right'; ctx.textBaseline='top'; ctx.fillText(xlab, x1-2, y0+6); }
  // 縦軸
  var yTop=y0-(y0-r.top-12)*k, yBot=y0+(r.top+r.height-12-y0)*k;
  ctx.strokeStyle='#e9edf3'; ctx.fillStyle='#e9edf3';
  ctx.beginPath(); ctx.moveTo(x0,yBot); ctx.lineTo(x0,yTop); ctx.stroke();
  if(k>0.95){ head(ctx,x0,yTop,0,-1); ctx.font='bold 13px system-ui'; ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillText(OPT.ylab||'y（変位）', x0+6, yTop-2); }
}
function head(ctx,x,y,ux,uy){
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-9*ux+5*uy, y-9*uy-5*ux); ctx.lineTo(x-9*ux-5*uy, y-9*uy+5*ux); ctx.fill();
}

N.init = function(){
  layer=A.$('#nameLayer'); cv=A.$('#cvName'); card=A.$('#nameCard');
};

})(W);
