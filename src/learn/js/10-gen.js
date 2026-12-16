/* =========================================================
   学ぶ版のサンプル（learn/01 §1）
   見た目は探究版のサンプルと同じ（暗い背景に、糸でつながった明るい玉の列）。
   玉は横 10 画素ごと（= 2 cm）に並べ、位置線はその列に吸い付く（colPx）。
   高さは計算で分かるので、src.yAt(f, x) で返す（点の推定や吸着に使う）。
   ========================================================= */
(function(A){
'use strict';
var G = A.gen = {};
var WID=320, HEI=180, FPS=30, PXM=500;   // 10 画素 = 2 cm、横 320 画素 = 64 cm
G.FPS=FPS; G.PXM=PXM; G.W=WID; G.H=HEI; G.Y0=HEI/2;
G.BALLS=[]; for(var bx=10; bx<WID; bx+=10) G.BALLS.push(bx);
G.cm = function(px){ return px*100/PXM; };

function smooth(e){ e=A.clamp(e,0,1); return e*e*(3-2*e); }

/* fn(x, t) は上向きを正とした変位（画素） */
function render(fn, n, look, HH, Y0){
  var HEI=HH||G.H;
  var cv=A.canvas(WID,HEI), ctx=cv.getContext('2d',{willReadFrequently:true}), frames=[], y0=Y0||G.Y0;
  var noise=null;
  if(look==='real'){
    noise=A.canvas(WID,HEI); var nc=noise.getContext('2d'), im=nc.createImageData(WID,HEI);
    for(var i=0;i<im.data.length;i+=4){ var v=Math.random()*26; im.data[i]=v; im.data[i+1]=v; im.data[i+2]=v*1.1; im.data[i+3]=255; }
    nc.putImageData(im,0,0);
  }
  for(var f=0;f<n;f++){
    var t=f/FPS;
    if(look==='real'){
      // 仮の実写：ウェーブマシンのような棒と、先端の色シール
      ctx.drawImage(noise,0,0);
      ctx.fillStyle='rgba(40,44,52,.9)'; ctx.fillRect(0,y0-2,WID,4);
      ctx.strokeStyle='rgba(170,175,185,.55)'; ctx.lineWidth=1.4;
      G.BALLS.forEach(function(bx){ var y=y0-fn(bx,t); ctx.beginPath(); ctx.moveTo(bx-3,y0+(y-y0)*0.15); ctx.lineTo(bx,y); ctx.stroke(); });
      ctx.fillStyle='#f2c230';
      G.BALLS.forEach(function(bx){ ctx.beginPath(); ctx.arc(bx+(Math.random()-0.5)*0.4, y0-fn(bx,t), 3, 0, Math.PI*2); ctx.fill(); });
    } else {
      ctx.fillStyle='#07090d'; ctx.fillRect(0,0,WID,HEI);
      ctx.fillStyle='#161b24'; ctx.fillRect(0,HEI-14,WID,14);
      ctx.strokeStyle='rgba(150,160,178,.55)'; ctx.lineWidth=1.2; ctx.beginPath();
      for(var x=0;x<=WID;x+=2){ var y=y0-fn(x,t); if(x===0)ctx.moveTo(x,y); else ctx.lineTo(x,y); }
      ctx.stroke();
      ctx.fillStyle='#f3f6fb';
      G.BALLS.forEach(function(bx){ ctx.beginPath(); ctx.arc(bx,y0-fn(bx,t),2.8,0,Math.PI*2); ctx.fill(); });
    }
    frames.push(ctx.getImageData(0,0,WID,HEI));
  }
  return frames;
}

/* 正弦波：右向き dir=+1、左向き dir=-1。t=0 の形は向きによらず同じ（learn/01 ステップ6） */
var LAM=160, T=2, AMP=26;
G.LAM=LAM; G.T=T; G.AMP=AMP;
function sine(dir){ return function(x,t){ return AMP*Math.sin(2*Math.PI*(x/LAM - dir*t/T)); }; }
/* 非対称パルス（前が急で後ろがなだらか）。右へ進む */
var VP=70;
G.VP=VP;
function pulse(x,t){
  var rise=14, tail=90, u=(VP*t-10)-x;
  if(u<0) return 0;
  if(u<rise) return 40*Math.sin(Math.PI/2*u/rise);
  if(u<rise+tail) return 40*(1-smooth((u-rise)/tail));
  return 0;
}

/* 縦波（第2部、learn/02）。右向きのずれを正とする。
   フレームには下の段の横波表示だけを描き、上の帯（玉の並び）は重ね描きで描く。
   帯をフレームに入れないのは、y-t図を縦の画素列から作るため（帯の玉が y-t図に写り込まないように）。
   玉どうしが追い越さないように、振幅 × 波数 < 1 にする（15 × 2π/160 ≈ 0.59）。 */
var LG = G.LONG = {H:144, BAND:52, BALLY:20, TICKY:29, Y0:91, AMP:15, GRID:5};
function longi(x,t){ return LG.AMP*Math.sin(2*Math.PI*(x/LAM - t/T)); }

var DEFS = {
  right:{ name:'右へ進む波', fn:sine(1),  dur:2*T, v:LAM/T },
  left: { name:'左へ進む波', fn:sine(-1), dur:2*T, v:LAM/T },
  pulse:{ name:'1つだけ伝わる山', fn:pulse, dur:6.5, v:VP },
  fake: { name:'実写（仮の素材）', fn:sine(1), dur:2*T, v:LAM/T, look:'real' },
  long: { name:'縦波', fn:longi, dur:2*T, v:LAM/T, H:LG.H, y0:LG.Y0 }
};
G.def = function(id){ return DEFS[id]; };

/* サンプルを作って開く。同じものは作り直さない */
var cache={};
G.open = function(id){
  var d=DEFS[id];
  var y0=d.y0||G.Y0;
  if(!cache[id]) cache[id]=render(d.fn, Math.round(d.dur*FPS), d.look, d.H, y0);
  var src={kind:'sample', id:id, name:d.name, W:WID, H:d.H||HEI, frames:cache[id], times:null, fps:FPS,
    slow:1, pxPerM:PXM, light:false, unit:'s', v:d.v/PXM, colPx:10, fn:d.fn, y0:y0,
    yAt:function(f,x){ return y0 - d.fn(x, f/FPS); }};
  if(d.look==='real') src.yAt=null;      // 実写の見た目のものは画像から読む
  A.setSource(src);
  return src;
};

/* 位置 x の玉が、コマ f で上向きにどれだけずれているか（画素） */
G.disp = function(f, x){ var s=A.src; return s&&s.fn ? s.fn(x, f/FPS) : 0; };

/* ---------- 実写（samples/real-wave.mp4、WAVE-L-F-50） ---------- */
/* 置いてあれば取り込む。なければ null を返す（そのときは仮の素材を使う） */
G.loadReal = async function(onProg){
  var url='../samples/real-wave.mp4', meta={};
  try{
    var r=await fetch(url); if(!r.ok) return null;
    var blob=await r.blob();
    try{ var m=await fetch('../samples/real-wave.json'); if(m.ok) meta=await m.json(); }catch(e){}
    return await grab(URL.createObjectURL(blob), meta, onProg);
  }catch(e){ return null; }
};
function grab(url, meta, onProg){
  return new Promise(function(resolve){
    var v=document.createElement('video');
    v.muted=true; v.playsInline=true; v.preload='auto'; v.src=url;
    v.addEventListener('error',function(){ resolve(null); });
    v.addEventListener('loadeddata',async function(){
      var vw=v.videoWidth, vh=v.videoHeight, w=320, h=Math.round(320*vh/vw/2)*2;
      var cv=A.canvas(w,h), ctx=cv.getContext('2d',{willReadFrequently:true});
      var frames=[], times=[], maxF=Math.min(240, Math.round((meta.maxSeconds||6)*60));
      var dur=Math.min(v.duration||6, meta.maxSeconds||6);
      function take(t){ ctx.drawImage(v,0,0,w,h); frames.push(ctx.getImageData(0,0,w,h)); times.push(t); if(onProg) onProg(t/dur); }
      if('requestVideoFrameCallback' in HTMLVideoElement.prototype){
        v.playbackRate=0.5;
        await new Promise(function(done){
          function cb(now, md){
            if(md.mediaTime>dur || frames.length>=maxF){ v.pause(); done(); return; }
            take(md.mediaTime); v.requestVideoFrameCallback(cb);
          }
          v.requestVideoFrameCallback(cb);
          v.addEventListener('ended',function(){ done(); },{once:true});
          v.play().catch(function(){ done(); });
        });
      } else {
        var fps=meta.fps||30;
        for(var t=0;t<dur && frames.length<maxF;t+=1/fps){
          await new Promise(function(ok){ v.addEventListener('seeked',ok,{once:true}); v.currentTime=t; });
          take(t);
        }
      }
      if(frames.length<10){ resolve(null); return; }
      var dts=[]; for(var i=1;i<times.length;i++) dts.push(times[i]-times[i-1]);
      dts.sort(function(a,b){return a-b;});
      var fps2=meta.fps || Math.round(1/(dts[dts.length>>1]||1/30));
      resolve({kind:'video', id:'real', name:'実写：ウェーブマシン', W:w, H:h, frames:frames, times:times, fps:fps2,
        slow:meta.slow||1, pxPerM: meta.pxPerM ? meta.pxPerM*w/(meta.width||w) : null, light:A.isLight(frames[0]), unit:'s'});
    },{once:true});
  });
}

})(W);
