/* App-Leiste unten (shared/appbar.css).
   Früher wurde hier die Leiste unter iOS 26 mit visualViewport und translate3d an den unteren Rand geschoben.
   Das liess sie beim Scrollen flimmern. Jetzt klebt sie mit position:sticky (siehe appbar.css) und braucht kein Skript mehr.
   Die Datei bleibt, damit ältere Seiten und der Service Worker sie weiter finden; sie räumt nur einen alten Versatz weg. */
(function(){var n=document.querySelector(".appnav");if(n)n.style.transform=""})();
