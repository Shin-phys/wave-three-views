/* =========================================================
   学ぶ版の起動と画面の切り替え（メニュー／ステップ／練習問題）
   ========================================================= */
(function(A){
'use strict';
var Lr = A.learn = {view:'home'};

function panes(v){
  Lr.view=v;
  A.show('#homePane', v==='home');
  A.show('#stepPane', v==='steps');
  A.show('#practPane', v==='practice');
  A.show('#practice', v==='practice');
  var vis = v==='steps' && !!A.src;
  A.show('#viewRow', vis); A.show('#empty', v==='home');
  if(v!=='steps') A.show('#transport', false);
  A.$('#srcName').textContent = v==='steps' ? '第1部　横波' : (v==='practice' ? '練習問題（第1部）' : '');
}
Lr.home = function(){
  A.study.cancel(); A.stop(); A.practice.stop();
  panes('home');
};
Lr.startSteps = function(){
  A.practice.stop();
  panes('steps');
  A.part1.start();
  A.show('#viewRow', true); A.show('#empty', false);
  A.view.layout();
};
Lr.startPractice = function(){
  A.study.cancel(); A.stop();
  panes('practice');
  A.practice.start();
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
  A.part1.init();
  A.practice.init();
  A.$('#goPart1').addEventListener('click',Lr.startSteps);
  A.$('#goPractice1').addEventListener('click',Lr.startPractice);
  A.$('#btnHome').addEventListener('click',Lr.home);
  A.$('#btnPanel').addEventListener('click',function(){ setPanel(document.body.classList.contains('panel-closed')); });
  panes('home');
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})(W);
