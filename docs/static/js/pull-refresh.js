/* Phone gestures the app's own layout takes away from the browser
 * (operator, 2026-11-24: "si la estiro con el dedo no se actualiza").
 *
 * Pull to refresh: the chat scrolls inside its own box, not the page, so the
 * browser's pull-to-refresh never fires there (and an installed web app has
 * none at all). Pulling down from the top of whatever list is under the
 * finger reloads the page, on every screen alike; style.css turns the
 * browser's own gesture off on phones so the two never both fire.
 *
 * Typing: while a text field has focus the bottom tab bar steps aside
 * (body.is-typing), so the keyboard, the chat box and the bar never stack.
 */
(function () {
    var PHONE = window.matchMedia('(max-width: 768px)');
    var THRESHOLD = 70;   // px of (damped) pull that triggers a refresh

    function scrollerAt(el) {
        for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
            var oy = getComputedStyle(el).overflowY;
            if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el;
        }
        return null;
    }

    function atTop(target) {
        if ((window.scrollY || document.documentElement.scrollTop) > 0) return false;
        for (var el = scrollerAt(target); el; el = scrollerAt(el.parentElement)) {
            if (el.scrollTop > 0) return false;
        }
        return true;
    }

    var indicator = null;
    function showIndicator(dist) {
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.className = 'pull-refresh';
            indicator.setAttribute('aria-hidden', 'true');
            indicator.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>';
            document.body.appendChild(indicator);
        }
        var p = Math.min(dist / THRESHOLD, 1);
        indicator.style.opacity = String(p);
        indicator.style.transform = 'translate(-50%, ' + (upward ? -1 : 1) * Math.round(Math.min(dist, THRESHOLD * 1.4)) + 'px) rotate(' + Math.round(p * 270) + 'deg)';
        indicator.classList.toggle('ready', p >= 1);
    }
    function hideIndicator() {
        if (indicator) { indicator.style.opacity = '0'; indicator.style.transform = 'translate(-50%, 0)'; }
    }

    // Pull UP at the bottom of the chat brings in what is new, without
    // reloading the page (operator, 2026-11-25: "en móvil tirar hacia arriba
    // el chat podría actualizarlo") - the newest message sits at the bottom,
    // so that is where the gesture belongs. Pulling down at the top of any
    // other list still reloads the page.
    var CHAT = '#hermes-comms-history';
    function atBottom(el) { return el && el.scrollTop + el.clientHeight >= el.scrollHeight - 2; }

    var startX = 0, startY = 0, pulling = false, dist = 0, upward = false;
    document.addEventListener('touchstart', function (e) {
        pulling = false; dist = 0; upward = false;
        if (!PHONE.matches || e.touches.length !== 1) return;
        var t = e.target;
        if (t.closest && t.closest('textarea, input, select, [contenteditable="true"], .modal, .modal-overlay')) return;
        var chat = t.closest && t.closest(CHAT);
        if (chat && typeof window.hermesPullRefresh === 'function' && atBottom(chat)) upward = true;
        else if (!atTop(t)) return;
        startX = e.touches[0].clientX; startY = e.touches[0].clientY;
        pulling = true;
    }, { passive: true });

    document.addEventListener('touchmove', function (e) {
        if (!pulling) return;
        var dx = e.touches[0].clientX - startX, dy = e.touches[0].clientY - startY;
        if (upward) dy = -dy;
        if (dy <= 0 || Math.abs(dx) > Math.abs(dy)) { pulling = false; hideIndicator(); return; }
        dist = dy * 0.5;   // damped, like the native gesture
        showIndicator(dist);
        if (indicator) indicator.classList.toggle('from-bottom', upward);
    }, { passive: true });

    document.addEventListener('touchend', function () {
        if (!pulling) return;
        pulling = false;
        if (dist >= THRESHOLD) {
            indicator.classList.add('spinning');
            if (upward) {
                Promise.resolve(window.hermesPullRefresh()).catch(function () {}).then(function () {
                    indicator.classList.remove('spinning');
                    hideIndicator();
                });
            } else {
                location.reload();
            }
        } else {
            hideIndicator();
        }
    }, { passive: true });

    function isField(el) {
        return el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|file|range|color)$/.test(el.type)) || el.isContentEditable);
    }
    function setTyping(on) {
        var b = document.body;
        if (on && !b.classList.contains('is-typing')) {
            b.classList.add('is-typing');
            window.dispatchEvent(new Event('resize'));   // the chat refits to the freed space
        } else if (!on && b.classList.contains('is-typing')) {
            b.classList.remove('is-typing');              // bottom tabbar comes back
            window.dispatchEvent(new Event('resize'));
        }
    }
    document.addEventListener('focusin', function (e) {
        if (PHONE.matches && isField(e.target)) setTyping(true);
    });
    document.addEventListener('focusout', function () {
        setTimeout(function () {
            if (!isField(document.activeElement)) setTyping(false);
        }, 50);
    });
    // Android/iOS: the soft keyboard can be dismissed (the Back button, "Done",
    // or the SPA re-rendering the input) WITHOUT blurring the field, so no
    // focusout fires and `is-typing` sticks - the bottom tabbar stays hidden
    // until a manual refresh ("tengo que refrescar para que se vean los iconos").
    // The visual viewport shrinks when the keyboard opens and grows back when it
    // closes, so use that to drop `is-typing` once the keyboard is gone even if
    // the field kept focus. Also reconcile if the focused field left the DOM.
    var _vv = window.visualViewport;
    if (_vv) {
        _vv.addEventListener('resize', function () {
            if (!document.body.classList.contains('is-typing')) return;
            var ae = document.activeElement;
            var keyboardClosed = _vv.height >= window.innerHeight - 100;
            if (keyboardClosed || !isField(ae) || !ae.isConnected) setTyping(false);
        });
    }
})();
