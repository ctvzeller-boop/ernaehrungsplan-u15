/* App-Leiste unten (shared/appbar.css): Korrektur für iOS 26.
   Fehler in WebKit: Elemente mit position:fixed; bottom:0 hängen sich beim Scrollen an eine falsche Stelle
   (die Leiste wandert mit dem Inhalt mit oder bleibt mitten im Bild stehen). Wir messen den sichtbaren Bereich
   (visualViewport) und schieben die Leiste genau an dessen unteren Rand. Auf anderen Geräten ist der Abstand 0. */
(function(){if(!window.visualViewport)return;var mq=matchMedia("(max-width:600px)"),raf=0,nav=null;
  function fix(){raf=0;nav=nav&&nav.isConnected?nav:document.querySelector(".appnav");if(!nav)return;
    if(!mq.matches){nav.style.transform="";return}
    var vv=window.visualViewport,lay=document.documentElement.clientHeight||window.innerHeight;
    var off=Math.round(vv.offsetTop+vv.height-lay);if(Math.abs(off)>window.innerHeight)off=0;
    nav.style.transform="translate3d(0,"+off+"px,0)"}
  function q(){if(!raf)raf=requestAnimationFrame(fix)}
  visualViewport.addEventListener("resize",q);visualViewport.addEventListener("scroll",q);
  addEventListener("scroll",q,{passive:true});addEventListener("resize",q);addEventListener("orientationchange",q);addEventListener("pageshow",q);
  document.addEventListener("focusout",function(){setTimeout(q,50);setTimeout(q,400)});
  if(mq.addEventListener)mq.addEventListener("change",q);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",q);else q();
  /* nach dem Scrollen noch einmal prüfen (iOS meldet das Ende des Schwungs nicht immer) */
  var t=0;addEventListener("scroll",function(){clearTimeout(t);t=setTimeout(q,120)},{passive:true})})();
