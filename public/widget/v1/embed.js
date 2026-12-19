/* Torqued booking widget. Puts the booking page in a frame: <div id="torqued-booking" data-workshop="your-name"></div>
   Add data-variant="button" for a floating "Book now" button instead. */
(function () {
  'use strict';
  var script = document.currentScript;
  var origin = script ? new URL(script.src, location.href).origin : 'https://torqued.site';
  var frames = [];

  function frame(slug) {
    var f = document.createElement('iframe');
    f.src = origin + '/book/' + encodeURIComponent(slug) + '?embed=1';
    f.title = 'Book online';
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
    f.style.cssText = 'width:100%;max-width:600px;min-height:520px;border:0;display:block;margin:0 auto;background:#fff;color-scheme:light';
    frames.push(f);
    return f;
  }

  addEventListener('message', function (e) {
    if (e.origin !== origin || !e.data || e.data.type !== 'torqued:height') return;
    for (var i = 0; i < frames.length; i++) {
      if (frames[i].contentWindow === e.source) frames[i].style.height = Math.min(Math.max(Number(e.data.height) || 0, 200), 4000) + 'px';
    }
  });

  function floating(el, slug) {
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = el.getAttribute('data-label') || 'Book now';
    button.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:2147483000;font:700 16px system-ui,sans-serif;padding:14px 22px;border:0;border-radius:999px;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.25);color:#fff;background:' +
      (/^#[0-9a-f]{6}$/i.test(el.getAttribute('data-colour') || '') ? el.getAttribute('data-colour') : '#c41300');
    var dialog;
    button.onclick = function () {
      if (!dialog) {
        dialog = document.createElement('dialog');
        dialog.setAttribute('aria-label', 'Book online');
        dialog.style.cssText = 'width:min(620px,96vw);max-height:92vh;padding:0;border:0;border-radius:16px;overflow:auto';
        var close = document.createElement('button');
        close.type = 'button'; close.textContent = '✕'; close.setAttribute('aria-label', 'Close booking');
        close.style.cssText = 'position:sticky;top:8px;float:right;margin-right:8px;width:36px;height:36px;border:0;border-radius:18px;cursor:pointer;background:#eee;color:#111;font-size:16px';
        close.onclick = function () { dialog.close(); };
        dialog.appendChild(close);
        dialog.appendChild(frame(slug));
        document.body.appendChild(dialog);
      }
      dialog.showModal();
    };
    document.body.appendChild(button);
  }

  function start() {
    var places = document.querySelectorAll('#torqued-booking, [data-torqued-booking]');
    for (var i = 0; i < places.length; i++) {
      var el = places[i], slug = el.getAttribute('data-workshop');
      if (!slug || el.getAttribute('data-torqued-ready')) continue;
      el.setAttribute('data-torqued-ready', '1');
      if (el.getAttribute('data-variant') === 'button') floating(el, slug);
      else el.appendChild(frame(slug));
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
