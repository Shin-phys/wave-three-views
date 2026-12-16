/* =========================================================
   探究版「y-t図をつくる」ガイド（02-yt-animation.md）
   画面の順番：1か所を選ぶ（段階1）→ 点を打って予想する（段階4）
              → 記録する（段階2・3を1本のアニメーションに）→ 場所を変えて調べる（§2.1）
   打点・予想・記録・描き直しの仕組みは共通部品 A.study（45-study.js）を使う。
   文言は操作の指示だけにし、結論は言わない（WAVE-N-05）。
   ========================================================= */
(function(A){
'use strict';
var S = A.study;
var G = A.guide = {active:false, step:1};

function body(html){ A.$('#guideBody').innerHTML=html; }
function hasSrc(){ return !!A.src; }

/* ---------- 各段階の画面 ---------- */
function updateCounts(){
  var n=S.dotCount(), el=A.$('#gDotN'); if(el) el.textContent=n;
  var b=A.$('#gPred'); if(b) b.disabled=n<3;
}
function setNav(){
  var next=A.$('#gNext'), back=A.$('#gBack');
  back.disabled = G.step<=1 || S.busy();
  var ok=true;
  if(!hasSrc()) ok=false;
  else if(G.step===1) ok=A.lines.length>0;
  else if(G.step===3) ok=S.recorded && !S.busy();
  next.disabled=!ok;
  next.textContent = G.step===4 ? '自由に調べる' : '次へ';
  A.$$('#guideSteps li').forEach(function(li){
    var n=+li.dataset.step; li.classList.toggle('on',n===G.step); li.classList.toggle('done',n<G.step);
  });
}

function render(){
  if(G.active) A.tool=S.tool;
  S.tapMode = G.active && G.step===2;
  A.ytLocked = G.active && G.step<4;
  if(!hasSrc()){
    body('<p>まず「開く」で、動画かサンプルを開いてください。</p>'); setNav(); return;
  }
  if(G.step===1){
    body('<p>左の<b>y-x図</b>をタップして、調べたい場所に縦の線を置きましょう。線はドラッグで動かせます。</p>'+
      '<button class="btn" id="gDim"></button>');
    var b=A.$('#gDim');
    var lab=function(){ b.textContent = S.dimOn()? '全体を見る' : 'その場所だけを残す'; b.disabled=!A.lines.length; };
    lab(); b.addEventListener('click',function(){ S.setDim(!S.dimOn()); lab(); });
    A.ytReveal = S.recorded?null:{upto:0};
  } else if(G.step===2){
    var flip=A.src.unit==='T';
    var obj=flip?'赤い線':'媒質の点';
    body('<p>◀ ▶ でコマを送りながら、線の上で'+obj+'がある高さを、左の<b>y-x図</b>でタップしましょう。右の<b>y-t図</b>に点が打たれます。打った点は色を変えて残ります。最後のコマまで打つと、最初のコマにもどります。</p>'+
      '<div class="row small"><label><input type="checkbox" id="gSnap"'+(A.snap?' checked':'')+'> 打った点を近くの'+(flip?'赤い線':'玉')+'に吸い付ける</label></div>'+
      '<div class="row small"><label>タップするたびに <select id="gAdv">'+
      [1,2,3,5,10].map(function(n){return '<option value="'+n+'"'+((flip?n===1:n===3)?' selected':'')+'>'+n+'</option>';}).join('')+
      '</select> コマ進める</label></div>'+
      '<p class="small">打った点：<b id="gDotN">0</b> 個</p>'+
      '<div class="row"><button class="btn" id="gPred">続きを予想して描く</button><button class="btn sm" id="gClr">点と予想を消す</button></div>'+
      '<p class="mut small" id="gPredHint"></p>');
    A.$('#gPred').addEventListener('click',function(){
      S.predMode=!S.predMode; this.classList.toggle('on',S.predMode);
      A.$('#gPredHint').textContent = S.predMode ? '右のy-t図の上を、左から右へなぞって描きます。' : '';
    });
    A.$('#gSnap').addEventListener('change',function(){ A.snap=this.checked; A.$('#chkSnap').checked=A.snap; });
    A.$('#gClr').addEventListener('click',function(){ S.clearMine(); updateCounts(); });
    updateCounts();
    if(!S.recorded) A.ytReveal={upto:0};
  } else if(G.step===3){
    body('<p>「記録をはじめる」を押すと、線の場所の動きが右の<b>y-t図</b>に記録されていきます。終わると最初のコマにもどります。</p>'+
      '<div class="row small"><label>速さ <select id="gSpeed"><option value="slow">ゆっくり</option><option value="normal" selected>ふつう</option><option value="fast">はやい</option></select></label></div>'+
      '<div class="row"><button class="btn primary" id="gRec">記録をはじめる</button><button class="btn sm" id="gSkip">最後までとばす</button></div>');
    A.$('#gRec').addEventListener('click',function(){
      S.predMode=false; setNav();
      S.record(A.$('#gSpeed').value).then(function(){ setNav(); });
      setNav();
    });
    A.$('#gSkip').addEventListener('click',function(){ S.finish(); setNav(); });
    if(!S.recorded) A.ytReveal={upto:0};
  } else {
    body('<p>左の<b>y-x図</b>をタップすると、線がその場所に移り、その場所の<b>y-t図</b>が描かれます。いろいろな場所で試して、y-t図を比べましょう。</p>'+
      '<button class="btn" id="gLine2">もう1か所に線を置いて比べる</button>'+
      '<p class="mut small" id="gLine2Hint">2本目の線は色を変えて、同じy-t図に重ねます。</p>'+
      '<div class="row small"><label><input type="checkbox" id="gMine"'+(S.showMine?' checked':'')+'> 自分で打った点と予想を表示</label></div>'+
      '<p class="mut small" style="margin-top:14px">右のy-t図をタップすると、左のy-x図がその時刻のコマに切り替わります。</p>'+
      '<p class="small" style="margin-top:14px"><a href="learn/">学ぶ版（サンプルで練習）を開く</a></p>');
    A.$('#gMine').addEventListener('change',function(){ S.showMine=this.checked; A.yt.renderOv(); A.view.renderOv(); });
    A.$('#gLine2').addEventListener('click',function(){
      A.maxLines=2; this.disabled=true;
      S.setDim(false);
      A.$('#gLine2Hint').textContent='左のy-x図の別の場所をタップしてください。';
    });
    A.ytReveal=null;
  }
  A.yt.renderBase(); A.view.renderOv();
  setNav();
}

G.go = function(step){
  S.cancel();
  G.step=A.clamp(step,1,4);
  if(G.step!==2) S.predMode=false;
  S.showMine = G.step!==4;      // 手順4では、自分で打った点と予想は最初は隠す
  if(A.src) A.toStart();
  render();
};

G.enter = function(){
  G.active=true; S.enabled=true;
  A.maxLines=1;
  if(A.lines.length>1){ A.lines=A.lines.slice(0,1); A.emit('lines'); }
  render();
};
G.leave = function(){
  if(!G.active) return;
  S.cancel();
  G.active=false; S.enabled=false; S.predMode=false; S.tapMode=false;
  if(A.tool===S.tool) A.tool=null;
  A.maxLines=2; A.ytLocked=false; A.ytReveal=null;
  S.setDim(false);
  A.yt.renderBase();
};
G.reset = function(){
  S.reset();
  G.step=1;
};

G.init = function(){
  S.adv = function(){ return parseInt((A.$('#gAdv')||{}).value||'1',10); };
  S.onDot = updateCounts;
  A.$('#gNext').addEventListener('click',function(){
    if(G.step===4){ A.ui.tab('tools'); return; }
    G.go(G.step+1);
  });
  A.$('#gBack').addEventListener('click',function(){ G.go(G.step-1); });
  A.on('lines',function(){
    if(!G.active) return;
    setNav();
    var b=A.$('#gDim'); if(b) b.disabled=!A.lines.length;
    // 線を動かしたら、記録はやり直し
    if(A.lines.length && S.recorded && G.step<4){ S.recorded=false; S.trace=[]; A.ytReveal={upto:0}; A.yt.renderBase(); setNav(); }
    // 手順4：動かしているあいだは y-t図を空にし、指を離したら描く
    if(G.step===4){ S.cancel(); A.ytReveal={upto:0}; A.yt.renderBase(); }
  });
  // 線の更新（requestAnimationFrame で遅れて届く）より後に描きはじめる
  A.on('lines-done',function(){ if(G.active && G.step===4 && A.lines.length) setTimeout(function(){ S.sweep(); },60); });
  // 使う区間を変えたら、打った点と記録はやり直し
  A.on('trim',function(){ var st=G.step; G.reset(); if(G.active){ G.step=Math.min(st,3); render(); } });
  A.on('source',function(){ G.reset(); if(G.active) render(); });
  A.on('tab',function(t){ if(t==='guide') G.enter(); else G.leave(); });
};

})(W);
