/* =========================================================
   学ぶ版の起動と画面の切り替え（メニュー／ステップ／練習問題）
   ========================================================= */
(function(A){
'use strict';
var Lr = A.learn = {view:'home', part:1};

function panes(v){
  Lr.view=v;
  A.show('#homePane', v==='home');
  A.show('#stepPane', v==='steps');
  A.show('#practPane', v==='practice');
  A.show('#practice', v==='practice');
  var vis = v==='steps' && !!A.src;
  A.show('#viewRow', vis); A.show('#empty', v==='home');
  if(v!=='steps') A.show('#transport', false);
  var pn = Lr.part===2 ? '第2部' : '第1部';
  A.$('#srcName').textContent = v==='steps' ? (Lr.part===2 ? '第2部　縦波' : '第1部　横波') : (v==='practice' ? '練習問題（'+pn+'）' : '');
}
Lr.home = function(){
  A.study.cancel(); A.stop(); A.practice.stop();
  panes('home');
};
Lr.startSteps = function(part){
  A.practice.stop(); A.study.cancel(); A.stop();
  Lr.part = part===2 ? 2 : 1;
  panes('steps');
  (Lr.part===2 ? A.part2 : A.part1).start();
  A.show('#viewRow', true); A.show('#empty', false);
  A.view.layout();
};
Lr.startPractice = function(part){
  A.study.cancel(); A.stop();
  Lr.part = part===2 ? 2 : 1;
  panes('practice');
  A.practice.start(Lr.part);
};

function setPanel(open){
  document.body.classList.toggle('panel-closed',!open);
  var b=A.$('#btnPanel');
  b.setAttribute('aria-expanded',open?'true':'false');
  b.textContent=open?'説明欄を畳む':'説明欄を開く';
  A.emit('panel',open);
  setTimeout(A.practice.relayout,40);
}

function boot(){
  A.view.init();
  A.yt.init();
  A.study.init();
  A.labels.init();
  A.naming.init();
  A.cta.init();
  A.part1.init();
  A.part2.init();
  A.practice.init();
  A.$('#goPart1').addEventListener('click',function(){ Lr.startSteps(1); });
  A.$('#goPractice1').addEventListener('click',function(){ Lr.startPractice(1); });
  A.$('#goPart2').addEventListener('click',function(){ Lr.startSteps(2); });
  A.$('#goPractice2').addEventListener('click',function(){ Lr.startPractice(2); });
  A.$('#btnHome').addEventListener('click',Lr.home);
  A.$('#btnPanel').addEventListener('click',function(){ setPanel(document.body.classList.contains('panel-closed')); });
  panes('home');
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})(W);
