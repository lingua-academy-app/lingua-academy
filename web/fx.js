/* Sound effects (synthesized, no audio files) and haptics for answers. Switches live on the profile page; stored per device. */
(function () {
  var ac = null;
  function on(k) { try { return localStorage.getItem(k) !== '0'; } catch (e) { return true; } }
  function ctx() {
    try { if (!ac) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); } if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; }
  }
  function tone(c, f, t0, dur, type, vol) {
    var o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, c.currentTime + t0);
    g.gain.setValueAtTime(0.0001, c.currentTime + t0); g.gain.exponentialRampToValueAtTime(vol || 0.18, c.currentTime + t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.02);
  }
  var SOUNDS = {
    ok: function (c) { tone(c, 660, 0, 0.14, 'sine'); tone(c, 880, 0.09, 0.22, 'sine'); },
    bad: function (c) { tone(c, 196, 0, 0.22, 'sawtooth', 0.12); tone(c, 147, 0.12, 0.28, 'sawtooth', 0.12); },
    win: function (c) { [523, 659, 784, 1047].forEach(function (f, i) { tone(c, f, i * 0.11, 0.25, 'triangle', 0.2); }); tone(c, 1047, 0.5, 0.45, 'sine', 0.16); },
    tap: function (c) { tone(c, 520, 0, 0.05, 'sine', 0.08); }
  };
  var VIB = { ok: [18], bad: [60, 50, 60], win: [30, 40, 30, 40, 90], tap: [8] };
  var HAP = { ok: ['impact', 'LIGHT'], bad: ['notification', 'ERROR'], win: ['notification', 'SUCCESS'], tap: ['impact', 'LIGHT'] };
  function haptic(kind) {
    if (!on('fx_vib')) return false;
    try {
      var H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
      if (H) { var h = HAP[kind]; if (h[0] === 'impact') H.impact({ style: h[1] }); else H.notification({ type: h[1] }); return true; }
      if (navigator.vibrate) { navigator.vibrate(VIB[kind]); return true; }
    } catch (e) { }
    return false;
  }
  function sound(kind) {
    if (!on('fx_sound')) return false;
    var c = ctx(); if (!c || !SOUNDS[kind]) return false;
    try { SOUNDS[kind](c); return true; } catch (e) { return false; }
  }
  var L = {
    ar: { title: 'المؤثرات', snd: 'أصوات الإجابة (صح / غلط)', vib: 'اهتزاز الموبايل' },
    en: { title: 'Effects', snd: 'Answer sounds (correct / wrong)', vib: 'Vibration' },
    de: { title: 'Effekte', snd: 'Antwort-Töne (richtig / falsch)', vib: 'Vibration' }
  };
  window.LinguaFX = {
    play: function (kind) { sound(kind); haptic(kind); },
    sound: sound, haptic: haptic, isOn: on,
    set: function (k, v) { try { localStorage.setItem(k, v ? '1' : '0'); } catch (e) { } },
    label: function (ui) { return L[ui] || L.en; }
  };
})();
