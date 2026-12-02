const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {test} = require('node:test');
const {parseHTML} = require('../.sites-runtime/qa/node_modules/linkedom');

const source = fs.readFileSync('public/chat-voice.js', 'utf8');

function setup(en, supported = true) {
  const html = fs.readFileSync(en ? 'public/health-en.html' : 'public/health.html', 'utf8');
  const {window} = parseHTML(html);
  const {document} = window;
  const get = id => document.getElementById(id);
  get('chat').hidden = false;
  const instances = [];
  // linkedom's select.value is getter-only, unlike a real browser.
  const language = get('voice-language');
  Object.defineProperty(language, 'value', {value: '', writable: true});
  window.SpeechRecognition = supported ? class {
    constructor() { instances.push(this); }
    start() { this.onstart(); }
    stop() { this.stopped = true; }
    abort() { this.aborted = true; }
    say(text, isFinal = true) {
      this.onresult({resultIndex: 0, results: [Object.assign([{transcript: text}], {isFinal})]});
    }
  } : undefined;
  vm.runInNewContext(source, {
    window, document, Event: window.Event, MutationObserver: window.MutationObserver,
    setTimeout, clearTimeout,
  });
  return {get, click: id => get(id).click(), language, instances, window, html};
}

for (const en of [true, false]) test(en ? 'English voice input' : 'Mandarin voice input', async () => {
  const {get, click, language, instances, window, html} = setup(en);
  const input = get('question');
  const voice = window.HealthChatVoice;
  let sent = 0;
  get('chat-form').addEventListener('submit', () => { sent++; });
  assert.match(html, /chat-voice\.js\?v=1/);
  assert.equal(get('chat-voice').getAttribute('type'), 'button');
  input.value = en ? 'Today:' : '今天';
  click('chat-voice');
  assert.equal(get('voice-panel').hidden, false);
  assert.equal(language.value, en ? 'en-US' : 'zh-CN');
  assert.equal(instances.length, 0, 'opening the panel does not start the mic');
  click('voice-record');
  const first = instances.at(-1);
  assert.equal(first.lang, language.value);
  assert.equal(voice.canSend(), false);
  first.say('unfinished', false);
  assert.equal(input.value, en ? 'Today:' : '今天');
  click('voice-record');
  assert.equal(first.stopped, true);
  first.say(en ? 'Twenty minute workout?' : '练什么');
  first.onend();
  assert.equal(input.value, en ? 'Today: Twenty minute workout?' : '今天，练什么');
  assert.equal(get('voice-panel').hidden, true);
  assert.equal(sent, 0);
  assert.equal(voice.canSend(), true);

  click('chat-voice');
  language.value = en ? 'zh-CN' : 'en-US';
  click('voice-record');
  assert.equal(instances.at(-1).lang, language.value);
  instances.at(-1).onerror({error: 'not-allowed'});
  assert.match(get('voice-status').textContent, en ? /blocked/ : /权限/);
  click('voice-record');
  instances.at(-1).onend();
  assert.match(get('voice-status').textContent, en ? /No speech/ : /没有听清/);
  click('voice-record');
  input.value = 'manual edits';
  instances.at(-1).say('stale');
  instances.at(-1).onend();
  assert.equal(input.value, 'manual edits');
  click('voice-record');
  const interrupted = instances.at(-1);
  click('voice-cancel');
  assert.ok(interrupted.aborted);
  interrupted.say('late');
  interrupted.onend();
  assert.equal(input.value, 'manual edits');

  click('chat-voice');
  click('voice-record');
  get('chat').hidden = true;
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.ok(instances.at(-1).aborted);
  assert.equal(get('voice-panel').hidden, true);
});

test('no browser support leaves typing enabled', () => {
  const {get, click, window} = setup(true, false);
  click('chat-voice');
  assert.match(get('voice-status').textContent, /unavailable/);
  assert.equal(get('voice-panel').hidden, true);
  assert.equal(window.HealthChatVoice.canSend(), true);
});
