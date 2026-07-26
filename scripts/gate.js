/* Fake "AI assistant" gate. Builds a chat overlay in JS (so no-JS visitors get
   the landing directly), spouts corporate buzzwords on any input, and hands off
   to the real landing on a slash-command. Reads content from window.CHAT and
   shares localStorage keys (cv_lang, cv_theme) with scripts/main.js. */

(function () {
    'use strict';

    const SEEN_KEY = 'cv_gate_seen';
    const LANG_KEY = 'cv_lang';

    function currentLang() {
        const lang = localStorage.getItem(LANG_KEY) || 'ru';
        return window.CHAT[lang] ? lang : 'ru';
    }

    /* Decide whether to show the chat. Priority:
       1. ?nogame / ?direct  -> never show (direct link for impatient people;
          the flag is left untouched so a later plain visit still gets it).
       2. ?chat / #chat      -> always show (force, ignoring the seen flag).
       3. otherwise          -> show unless already seen. */
    function shouldShow() {
        const params = new URLSearchParams(window.location.search);
        if (params.has('nogame') || params.has('direct')) return false;
        if (params.has('chat') || window.location.hash === '#chat') return true;
        return localStorage.getItem(SEEN_KEY) !== '1';
    }

    let overlay = null;
    let log = null;
    let input = null;
    let dict = null;
    let messageCount = 0;
    let bullshitIndex = 0;
    let hintIndex = 0;
    let thinkingIndex = 0;
    let previousActive = null;

    function scrollLog() {
        log.scrollTop = log.scrollHeight;
    }

    function addMessage(text, who) {
        const el = document.createElement('div');
        el.className = 'ai-gate__msg ai-gate__msg--' + who;
        el.textContent = text;
        log.appendChild(el);
        scrollLog();
        return el;
    }

    function showTyping() {
        const el = document.createElement('div');
        el.className = 'ai-gate__msg ai-gate__msg--bot ai-gate__msg--typing';
        el.innerHTML = '<span></span><span></span><span></span>';
        el.setAttribute('aria-label', dict.typing);
        log.appendChild(el);
        scrollLog();
        return el;
    }

    function showThinking() {
        const phrase = dict.thinking[thinkingIndex % dict.thinking.length];
        thinkingIndex += 1;
        const el = document.createElement('div');
        el.className = 'ai-gate__msg ai-gate__msg--bot ai-gate__msg--status';
        el.innerHTML = phrase + ' <b class="ai-gate__td"><i></i><i></i><i></i></b>';
        log.appendChild(el);
        scrollLog();
        return el;
    }

    // Fake AI cadence: a short "search / think" phase, then a "typing" phase
    // whose length scales with the answer, so replies never pop out instantly.
    function botSay(text, callback) {
        const thinkMs = 600 + Math.random() * 700;
        const typeMs = Math.min(1500, 450 + text.length * 12) + Math.random() * 250;
        const status = showThinking();
        setTimeout(function () {
            status.remove();
            const typing = showTyping();
            setTimeout(function () {
                typing.remove();
                addMessage(text, 'bot');
                if (callback) callback();
            }, typeMs);
        }, thinkMs);
    }

    function showCommands() {
        addMessage(dict.commandsIntro, 'bot');
        const menu = document.createElement('div');
        menu.className = 'ai-gate__commands';
        dict.commands.forEach(function (c) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ai-gate__cmd';
            btn.innerHTML = '<code>' + c.cmd + '</code><span>' + c.label + '</span>';
            btn.addEventListener('click', function () { reveal(c.target); });
            menu.appendChild(btn);
        });
        log.appendChild(menu);
        scrollLog();
    }

    function handleCommand(raw) {
        const name = raw.trim().toLowerCase().split(/\s+/)[0];
        const match = dict.commands.find(function (c) { return c.cmd === name; });
        if (match) { reveal(match.target); return; }
        if (name === '/') { showCommands(); return; }
        botSay(dict.unknownCommand, showCommands);
    }

    function handleChat(raw) {
        addMessage(raw, 'user');
        messageCount += 1;
        botSay(dict.bullshit[bullshitIndex % dict.bullshit.length], function () {
            bullshitIndex += 1;
            // Leak the escape hint from the very first reply.
            if (hintIndex < dict.hints.length) {
                addMessage(dict.hints[hintIndex], 'bot');
                hintIndex += 1;
            }
            if (messageCount >= 2) {
                input.setAttribute('placeholder', dict.placeholders[2]);
            } else {
                input.setAttribute('placeholder', dict.placeholders[1]);
            }
        });
    }

    function onSubmit(event) {
        event.preventDefault();
        const value = input.value.trim();
        if (!value) return;
        input.value = '';
        if (value[0] === '/') handleCommand(value);
        else handleChat(value);
    }

    let revealing = false;

    function reveal(target) {
        if (revealing) return;
        revealing = true;
        localStorage.setItem(SEEN_KEY, '1');
        // Targets that are not anchors are separate pages — no handoff to play,
        // the destination speaks for itself.
        if (target && target.charAt(0) !== '#') {
            addMessage(dict.leaving, 'system');
            setTimeout(function () { window.location.href = target; }, 900);
            return;
        }
        // Play the handoff lines, then dissolve into the landing.
        dict.handoff.forEach(function (line, i) {
            setTimeout(function () { addMessage(line, 'system'); }, i * 550);
        });
        const total = dict.handoff.length * 550;
        setTimeout(function () { addMessage(dict.reveal, 'reveal'); scrollLog(); }, total);
        setTimeout(function () { dismiss(target); }, total + 1400);
    }

    function skip() {
        localStorage.setItem(SEEN_KEY, '1');
        dismiss(null);
    }

    function dismiss(target) {
        overlay.classList.add('ai-gate--closing');
        const hero = document.querySelector('.hero-content');
        if (hero) hero.classList.add('reveal-in');
        const remove = function () {
            overlay.remove();
            overlay = null;
            if (previousActive && previousActive.focus) previousActive.focus();
            document.removeEventListener('keydown', onKeydown);
            if (target && target !== '#home') {
                const el = document.querySelector(target);
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        };
        overlay.addEventListener('transitionend', remove, { once: true });
        // Fallback in case transitionend never fires (reduced motion, display:none).
        setTimeout(remove, 600);
    }

    function onKeydown(event) {
        if (!overlay) return;
        if (event.key === 'Escape') { skip(); return; }
        if (event.key === 'Tab') {
            const focusables = overlay.querySelectorAll('button, input, [href]');
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault(); last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault(); first.focus();
            }
        }
    }

    function buildOverlay() {
        dict = window.CHAT[currentLang()];
        messageCount = 0;
        bullshitIndex = 0;
        hintIndex = 0;
        thinkingIndex = 0;
        revealing = false;
        previousActive = document.activeElement;

        overlay = document.createElement('div');
        overlay.id = 'ai-gate';
        overlay.className = 'ai-gate';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', dict.title);

        const panel = document.createElement('div');
        panel.className = 'ai-gate__panel';
        panel.innerHTML =
            '<header class="ai-gate__head">' +
                '<div class="ai-gate__dots"><span></span><span></span><span></span></div>' +
                '<div class="ai-gate__id"><strong>' + dict.title + '</strong>' +
                '<em>' + dict.subtitle + '</em></div>' +
                '<button type="button" class="ai-gate__skip">' + dict.skipLabel + ' &rarr;</button>' +
            '</header>' +
            '<div class="ai-gate__log" role="log" aria-live="polite"></div>' +
            '<form class="ai-gate__form">' +
                '<input type="text" class="ai-gate__input" autocomplete="off" ' +
                'placeholder="' + dict.placeholders[0] + '" aria-label="' + dict.placeholders[0] + '">' +
                '<button type="submit" class="ai-gate__send" aria-label="Send">&uarr;</button>' +
            '</form>';

        overlay.appendChild(panel);
        document.body.appendChild(overlay);

        log = panel.querySelector('.ai-gate__log');
        input = panel.querySelector('.ai-gate__input');
        panel.querySelector('.ai-gate__form').addEventListener('submit', onSubmit);
        panel.querySelector('.ai-gate__skip').addEventListener('click', skip);
        document.addEventListener('keydown', onKeydown);

        requestAnimationFrame(function () {
            overlay.classList.add('ai-gate--open');
            input.focus();
        });
        botSay(dict.greeting);
    }

    function replay() {
        localStorage.removeItem(SEEN_KEY);
        if (!overlay) buildOverlay();
    }

    function init() {
        // Wire the footer replay button regardless of whether the gate shows now.
        const replayBtn = document.getElementById('gate-replay');
        if (replayBtn) {
            const setLabel = function () {
                replayBtn.textContent = '↻ ' + window.CHAT[currentLang()].replayLabel;
            };
            setLabel();
            replayBtn.addEventListener('click', replay);
            // Keep the label in sync when the site language is switched.
            document.querySelectorAll('.lang-toggle').forEach(function (btn) {
                btn.addEventListener('click', function () { setTimeout(setLabel, 0); });
            });
        }
        if (shouldShow()) buildOverlay();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
