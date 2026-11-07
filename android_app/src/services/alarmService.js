import { Audio } from 'expo-av';
import { Vibration } from 'react-native';

class AlarmService {
  constructor() {
    this.sound = null;
    this.isPlaying = false;
    this.vibrationInterval = null;
  }

  async initAudio() {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: true,
      });
    } catch (e) {
      console.warn('Failed to configure audio mode', e);
    }
  }

  async playAlarmBuzzer(soundName = 'alarm_critical') {
    if (this.isPlaying) return;

    try {
      this.isPlaying = true;
      await this.initAudio();

      // Trigger intense repeating vibration pattern
      Vibration.vibrate([500, 250, 500, 250, 1000, 500], true);

      // Play buzzer sound
      const { sound } = await Audio.Sound.createAsync(
        { uri: 'https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg' },
        { shouldPlay: true, isLooping: true, volume: 1.0 }
      );
      this.sound = sound;
      await this.sound.playAsync();
    } catch (e) {
      console.warn('Alarm sound playback fallback to vibration only', e);
      Vibration.vibrate([1000, 500, 1000, 500], true);
    }
  }

  async stopAlarm() {
    this.isPlaying = false;
    try {
      Vibration.cancel();
      if (this.sound) {
        await this.sound.stopAsync();
        await this.sound.unloadAsync();
        this.sound = null;
      }
    } catch (e) {
      console.warn('Error stopping alarm', e);
    }
  }

  isAlarmPlaying() {
    return this.isPlaying;
  }
}

export const alarmService = new AlarmService();

