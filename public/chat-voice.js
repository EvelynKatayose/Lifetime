(() => {
  const get = (id) => document.getElementById(id);
  const chat = get('chat');
  const mic = get('chat-voice');
  const panel = get('voice-panel');
  const language = get('voice-language');
  const record = get('voice-record');
  const input = get('question');
  const status = get('voice-status');
  if (!chat || !mic || !panel || !language || !record || !input || !status) return;

  const en = document.documentElement.lang.startsWith('en');
  const msg = en ? {
    start: 'Start dictation', stop: 'Stop dictation', finishing: 'Finishing…',
    connecting: 'Waiting for microphone…', listening: 'Listening…',
    ready: 'Text added. Review it before you send.',
    none: 'No speech detected. Try again or type your message.',
    permission: 'Microphone access is blocked. Check your browser settings or type instead.',
    unavailable: 'Voice input is unavailable here. You can type or use your keyboard’s dictation.',
    failed: 'Voice recognition stopped. Try again or type your message.',
    changed: 'Your draft changed. It was kept as written.',
    timeout: 'Voice input timed out. Try again or type your message.',
    limit: 'Your draft is full. Shorten it before adding more text.',
    wait: 'Stop dictation and review your message before sending.',
  } : {
    start: '开始听写', stop: '停止听写', finishing: '正在整理文字…',
    connecting: '正在等待麦克风…', listening: '正在听…',
    ready: '已填入文字，检查后再发送。',
    none: '没有听清。可以再试一次，或直接输入。',
    permission: '麦克风权限未开启。请检查浏览器设置，或直接输入。',
    unavailable: '当前浏览器不支持语音输入。可以打字，或使用键盘听写。',
    failed: '语音识别中断。可以重试，或直接输入。',
    changed: '文字草稿已修改，保留了你的输入。',
    timeout: '语音输入超时。可以重试，或直接输入。',
    limit: '草稿已达字数上限，请删减后再添加。',
    wait: '请先停止听写，检查文字后再发送。',
  };
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  language.value = en ? 'en-US' : 'zh-CN';
  let session = null;

  function announce(text) { status.textContent = text; }
  function render() {
    mic.setAttribute('aria-expanded', String(!panel.hidden));
    mic.dataset.active = String(!!session);
    language.disabled = !!session;
    record.disabled = !Recognition || session?.stopping === true;
    record.textContent = session ? (session.stopping ? msg.finishing : msg.stop) : msg.start;
  }
  function finish(current, text = '', abort = false) {
    if (session !== current) return;
    session = null;
    clearTimeout(current.timer);
    if (abort) {
      try { current.engine.abort(); } catch { /* Already stopped. */ }
    }
    render();
    announce(text);
  }
  function close(focus = false) {
    if (session) finish(session, '', true);
    panel.hidden = true;
    render();
    announce('');
    if (focus) mic.focus();
  }
  function stop(current) {
    if (session !== current || current.stopping) return;
    current.stopping = true;
    clearTimeout(current.timer);
    current.timer = setTimeout(() => finish(current, msg.timeout, true), 6000);
    render();
    announce(msg.finishing);
    try { current.engine.stop(); } catch { finish(current, msg.failed, true); }
  }
  function start() {
    const max = Number(input.getAttribute('maxlength')) || 8000;
    if (input.value.length >= max) return announce(msg.limit);
    let engine;
    try {
      engine = new Recognition();
      engine.lang = language.value;
      // One utterance per tap also works on implementations without continuous mode.
      engine.continuous = false;
      engine.interimResults = false;
    } catch {
      return announce(msg.unavailable);
    }
    const current = {engine, draft: input.value, parts: new Map(), stopping: false, timer: 0};
    session = current;
    render();
    announce(msg.connecting);
    current.timer = setTimeout(() => finish(current, msg.timeout, true), 20000);
    engine.onstart = () => {
      if (session !== current || current.stopping) return;
      clearTimeout(current.timer);
      current.timer = setTimeout(() => stop(current), 30000);
      announce(msg.listening);
    };
    engine.onresult = (event) => {
      if (session !== current) return;
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) current.parts.set(i, event.results[i][0]?.transcript || '');
      }
    };
    engine.onerror = ({error}) => {
      const text = ['not-allowed', 'service-not-allowed', 'audio-capture'].includes(error)
        ? msg.permission : error === 'no-speech' ? msg.none : msg.failed;
      finish(current, text, true);
    };
    engine.onend = () => {
      if (session !== current) return;
      const transcript = [...current.parts.entries()].sort(([a], [b]) => a - b)
        .map(([, part]) => part.trim()).filter(Boolean).join(language.value === 'zh-CN' ? '' : ' ');
      if (!transcript) return finish(current, msg.none);
      if (input.value !== current.draft) return finish(current, msg.changed);
      const separator = current.draft && !/\s$/.test(current.draft) ? (language.value === 'zh-CN' ? '，' : ' ') : '';
      const available = max - current.draft.length - separator.length;
      if (available <= 0) return finish(current, msg.limit);
      const wholeChars = [...transcript];
      let addition = '';
      for (const char of wholeChars) {
        if (addition.length + char.length > available) break;
        addition += char;
      }
      if (!addition) return finish(current, msg.limit);
      input.value = current.draft + separator + addition;
      input.dispatchEvent(new Event('input', {bubbles: true}));
      finish(current, addition === transcript ? msg.ready : msg.limit);
      panel.hidden = true;
      render();
      mic.focus();
    };
    try { engine.start(); } catch { finish(current, msg.failed, true); }
  }

  mic.addEventListener('click', () => {
    if (!panel.hidden) return close(true);
    if (!Recognition) return announce(msg.unavailable);
    panel.hidden = false;
    announce('');
    render();
    record.focus();
  });
  record.addEventListener('click', () => { if (session) stop(session); else if (Recognition) start(); });
  get('voice-cancel').addEventListener('click', () => close(true));
  panel.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.preventDefault(); close(true); } });
  ['new-chat', 'open-history'].forEach((id) => get(id)?.addEventListener('click', () => close(), true));
  new MutationObserver(() => { if (chat.hidden) close(); }).observe(chat, {attributes:true, attributeFilter:['hidden']});
  document.addEventListener('visibilitychange', () => { if (document.hidden) close(); });
  window.addEventListener('pagehide', () => close());

  // Existing send handlers stay in control; speech never submits the form.
  window.HealthChatVoice = { canSend() {
    if (session) { announce(msg.wait); return false; }
    close();
    return true;
  }};
  render();
})();
