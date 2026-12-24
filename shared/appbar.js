/* App-Leiste unten (shared/appbar.css): klebt mit position:sticky, kein Verschieben per Skript.
   iOS 26: Nach dem Schliessen der Tastatur rechnet Safari die sichtbare Höhe manchmal falsch, dann stehen die Leiste und
   fixierte Balken (z. B. die Pause im Workout) mitten im Bild. Darum: Leiste ausblenden, solange ein Eingabefeld aktiv ist,
   und nach dem Schliessen der Tastatur das Layout mit einem kleinen Scroll neu berechnen lassen. */
(function(){var n=document.querySelector(".appnav");if(n)n.style.transform="";
  var root=document.documentElement,mq=window.matchMedia("(max-width:600px)"),t=0;
  function isField(el){return el&&(el.tagName==="TEXTAREA"||el.tagName==="SELECT"||(el.tagName==="INPUT"&&!/^(checkbox|radio|button|submit|range|file|color)$/i.test(el.type))||el.isContentEditable)}
  function relayout(){var y=window.scrollY;window.scrollTo(window.scrollX,y+1);requestAnimationFrame(function(){window.scrollTo(window.scrollX,y)})}
  document.addEventListener("focusin",function(e){if(mq.matches&&isField(e.target)){clearTimeout(t);root.classList.add("kb-open")}});
  document.addEventListener("focusout",function(){clearTimeout(t);t=setTimeout(function(){if(isField(document.activeElement))return;root.classList.remove("kb-open");relayout()},250)});
  if(window.visualViewport)window.visualViewport.addEventListener("resize",function(){if(!root.classList.contains("kb-open")&&Math.abs(window.visualViewport.height-window.innerHeight)<2)relayout()});
})();
