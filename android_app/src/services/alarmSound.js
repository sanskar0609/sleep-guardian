// In-App Loud Emergency Alarm Sound using Web Audio API

let audioCtx = null;
let oscillator = null;
let gainNode = null;
let intervalId = null;
let isAlarmActive = false;
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn(isAlarmActive);
    } catch (e) {
      console.warn('Alarm listener error:', e);
    }
  });
}

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export const alarmSound = {
  startAlarm() {
    if (isAlarmActive) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      isAlarmActive = true;
      notifyListeners();

      // Master Gain
      gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.8, ctx.currentTime);
      gainNode.connect(ctx.destination);

      // Create primary oscillator
      oscillator = ctx.createOscillator();
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(880, ctx.currentTime);
      oscillator.connect(gainNode);
      oscillator.start();

      // Pitch sweep siren effect alternating between 880Hz and 440Hz
      let high = true;
      intervalId = setInterval(() => {
        if (!isAlarmActive || !oscillator || !ctx) return;
        const targetFreq = high ? 440 : 880;
        high = !high;
        oscillator.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.1);
      }, 350);

      // Trigger vibration if supported
      if ('vibrate' in navigator) {
        navigator.vibrate([400, 200, 400, 200, 800]);
      }
    } catch (e) {
      console.warn('Could not start web audio alarm:', e);
    }
  },

  stopAlarm() {
    isAlarmActive = false;
    notifyListeners();

    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    if (oscillator) {
      try {
        oscillator.stop();
        oscillator.disconnect();
      } catch {
        // ignore
      }
      oscillator = null;
    }
    if (gainNode) {
      try {
        gainNode.disconnect();
      } catch {
        // ignore
      }
      gainNode = null;
    }
    if ('vibrate' in navigator) {
      navigator.vibrate(0);
    }
  },

  isPlaying() {
    return isAlarmActive;
  },

  subscribe(fn) {
    listeners.add(fn);
    fn(isAlarmActive);
    return () => listeners.delete(fn);
  },

  playTestChirp() {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.4);

      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.5);

      if ('vibrate' in navigator) {
        navigator.vibrate([150, 80, 150]);
      }
    } catch (e) {
      console.warn('Test chirp error:', e);
    }
  },
};
