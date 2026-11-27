/* ============================================================
 * SPEECH — 듣기(TTS) · 말하기(STT) · 녹음(MediaRecorder)
 * iOS Safari의 제약을 감안해 3단계 폴백을 씁니다.
 *  1) Web Speech Recognition (지원 기기)
 *  2) MediaRecorder 녹음 → Gemini 전사 (AI 키가 있을 때)
 *  3) 글자 입력
 * ============================================================ */
window.SPEECH = (function () {
  let voices = [];
  let current = null;
  let recorder = null;
  let recChunks = [];
  let recStream = null;
  let recTimer = null;
  let recognition = null;
  let unlocked = false;

  function refreshVoices() {
    try { voices = window.speechSynthesis ? window.speechSynthesis.getVoices() || [] : []; } catch (e) { voices = []; }
    return voices;
  }

  function ttsSupported() {
    return !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
  }

  if (ttsSupported()) {
    refreshVoices();
    try { window.speechSynthesis.onvoiceschanged = refreshVoices; } catch (e) {}
  }

  function pickVoice(lang) {
    if (!voices.length) refreshVoices();
    const tag = lang.slice(0, 2).toLowerCase();
    const cands = voices.filter(function (v) { return (v.lang || '').toLowerCase().indexOf(tag) === 0; });
    if (!cands.length) return null;
    const prefer = ['kyoko', 'otoya', 'google', 'siri', 'samantha', 'yuna', 'haruka'];
    for (let i = 0; i < prefer.length; i++) {
      const hit = cands.find(function (v) { return (v.name || '').toLowerCase().indexOf(prefer[i]) >= 0; });
      if (hit) return hit;
    }
    return cands[0];
  }

  /** iOS 오디오 잠금 해제용 (첫 터치에서 한 번 호출) */
  function unlock() {
    if (unlocked || !ttsSupported()) return;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      u.lang = 'ja-JP';
      window.speechSynthesis.speak(u);
      unlocked = true;
    } catch (e) {}
  }

  /**
   * 문장 읽기. rate: 0.8 | 1.0
   * onstart/onend/onerror 콜백
   */
  function speak(text, lang, rate, hooks) {
    const h = hooks || {};
    if (!ttsSupported() || !text) {
      if (h.onerror) h.onerror('unsupported');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = pickVoice(lang || 'ja-JP');
      if (v) u.voice = v;
      u.lang = lang || 'ja-JP';
      u.rate = rate || 1;
      u.pitch = 1;
      u.volume = 1;
      u.onstart = function () { if (h.onstart) h.onstart(); };
      u.onend = function () { if (h.onend) h.onend(); };
      u.onerror = function (e) { if (h.onerror) h.onerror((e && e.error) || 'error'); };
      current = u;
      window.speechSynthesis.speak(u);
      // iOS에서 첫 재생이 씹히는 경우를 대비한 재시도
      setTimeout(function () {
        try {
          if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          if (!window.speechSynthesis.speaking && h.onidle) h.onidle();
        } catch (e) {}
      }, 700);
    } catch (e) {
      if (h.onerror) h.onerror('exception');
    }
  }

  function stopSpeaking() {
    try { window.speechSynthesis.cancel(); } catch (e) {}
    current = null;
  }

  function isSpeaking() {
    try { return !!(window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)); } catch (e) { return false; }
  }

  /* ---------------- 1단계: Web Speech Recognition ---------------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function sttSupported() { return !!SR; }

  function startRecognition(lang, handlers) {
    if (!SR) { if (handlers.onerror) handlers.onerror('unsupported'); return null; }
    try {
      const r = new SR();
      r.lang = lang;
      r.continuous = false;
      r.interimResults = true;
      r.maxAlternatives = 3;
      let finalText = '';
      r.onresult = function (ev) {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) finalText += res[0].transcript;
          else interim += res[0].transcript;
        }
        if (handlers.oninterim) handlers.oninterim((finalText + interim).trim());
      };
      r.onerror = function (ev) {
        if (handlers.onerror) handlers.onerror((ev && ev.error) || 'error');
      };
      r.onend = function () {
        if (handlers.onresult) handlers.onresult(finalText.trim());
        if (handlers.onend) handlers.onend();
      };
      recognition = r;
      r.start();
      return r;
    } catch (e) {
      if (handlers.onerror) handlers.onerror('exception');
      return null;
    }
  }

  function stopRecognition() {
    try { if (recognition) recognition.stop(); } catch (e) {}
    recognition = null;
  }

  /* ---------------- 2단계: 녹음 ---------------- */
  function recorderSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  }

  function pickMime() {
    const list = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
    for (let i = 0; i < list.length; i++) {
      try { if (window.MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
    }
    return '';
  }

  async function startRecording(handlers) {
    const h = handlers || {};
    if (!recorderSupported()) { if (h.onerror) h.onerror('unsupported'); return false; }
    try {
      recStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
    } catch (e) {
      if (h.onerror) h.onerror(e && e.name === 'NotAllowedError' ? 'denied' : 'unavailable');
      return false;
    }
    const mime = pickMime();
    try {
      recorder = new MediaRecorder(recStream, mime ? { mimeType: mime } : undefined);
    } catch (e) {
      try { recorder = new MediaRecorder(recStream); } catch (e2) {
        if (h.onerror) h.onerror('recorder');
        stopRecording();
        return false;
      }
    }
    recChunks = [];
    recorder.ondataavailable = function (ev) {
      if (ev.data && ev.data.size) recChunks.push(ev.data);
    };
    recorder.onstop = function () {
      const type = (recorder && recorder.mimeType) || mime || 'audio/webm';
      const blob = new Blob(recChunks, { type: type });
      if (h.onstop) h.onstop(blob, type);
    };
    recorder.start();
    if (h.onstart) h.onstart();
    let secs = 0;
    clearInterval(recTimer);
    recTimer = setInterval(function () {
      secs += 1;
      if (h.ontick) h.ontick(secs);
      if (secs >= 15) stopRecording();
    }, 1000);
    return true;
  }

  function stopRecording() {
    clearInterval(recTimer);
    recTimer = null;
    try { if (recorder && recorder.state !== 'inactive') recorder.stop(); } catch (e) {}
    try {
      if (recStream) recStream.getTracks().forEach(function (t) { t.stop(); });
    } catch (e) {}
    recStream = null;
  }

  function isRecording() {
    return !!(recorder && recorder.state === 'recording');
  }

  async function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      const fr = new FileReader();
      fr.onloadend = function () {
        const s = String(fr.result || '');
        resolve(s.slice(s.indexOf(',') + 1));
      };
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  }

  return {
    ttsSupported: ttsSupported,
    speak: speak,
    stopSpeaking: stopSpeaking,
    isSpeaking: isSpeaking,
    unlock: unlock,
    voiceNames: function (lang) {
      refreshVoices();
      return voices.filter(function (v) { return (v.lang || '').toLowerCase().indexOf(lang.slice(0, 2)) === 0; }).map(function (v) { return v.name + ' (' + v.lang + ')'; });
    },
    sttSupported: sttSupported,
    startRecognition: startRecognition,
    stopRecognition: stopRecognition,
    recorderSupported: recorderSupported,
    startRecording: startRecording,
    stopRecording: stopRecording,
    isRecording: isRecording,
    blobToBase64: blobToBase64
  };
})();
