/* =========================================================
   確かめるためのボタンと、ゆっくり再生（learn/04-screen.md §3、WAVE-L-F-18）
   答えを選ぶときの視線は右の説明欄にあり、答えは左の図の動きにある。
   そこで「確かめる」ボタンは左の y-x図の上に重ねて出し、押してから動かす。
   動かすときは 1/4 の速さで、見たいところまで動かして止める。
   ========================================================= */
(function(A){
'use strict';
var C = A.cta = {};
var btn=null, tok=null;

C.init = function(){
  btn=document.createElement('button');
  btn.className='cta'; btn.id='lCta'; btn.type='button'; btn.hidden=true;
  A.$('#vidWrap').appendChild(btn);
  // 再生中は「次へ」などを押せないようにする（study の busy に含める）
  var S=A.study, ob=S.busy;
  S.busy=function(){ return ob() || C.busy(); };
};

/* 左の図の上にボタンを出す。押したら消えて onClick。
   pos = 'corner' のときは右下の隅に出す（図の上で点を打つ操作をじゃましないように） */
C.show = function(label, onClick, pos){
  if(!btn) return;
  btn.textContent=label; btn.hidden=false;
  btn.classList.toggle('corner', pos==='corner');
  btn.onclick=function(e){ e.stopPropagation(); C.hide(); onClick(); };
};
C.hide = function(){ if(btn){ btn.hidden=true; btn.onclick=null; } };

C.busy = function(){ return !!tok; };
C.cancel = function(){ if(tok) tok.cancel=true; tok=null; };

/* コマ 0 から toF まで、rate 倍の速さで動かし、y-t図も同じところまで描く */
C.playTo = function(toF, rate, onDone){
  C.cancel();
  var t=tok={cancel:false}, fps=A.src.fps||30, t0=performance.now();
  var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  A.stop(); A.goto(0);
  (function step(now){
    if(t.cancel) return;
    var f = rm ? toF : Math.min(toF, Math.floor((now-t0)/1000*fps*rate));
    A.goto(f);
    A.ytReveal={upto:f+1}; A.yt.renderBase(); A.yt.follow(f);
    if(f<toF) requestAnimationFrame(step);
    else { tok=null; if(onDone) onDone(); }
  })(t0);
};

})(W);
