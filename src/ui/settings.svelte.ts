// Player settings (P5.S2, D-023): sound, vibration and reduced motion. Kept on the phone apart
// from the game save, so a fresh save keeps them. Reduced motion is on when the phone asks for it
// or the player turns it on here; screens read `motionOff` and app.css follows data-motion.
const KEY = 'magus/settings';

export interface SettingsData {
  sound: boolean;
  vibrate: boolean;
  reduceMotion: boolean;
  /** Maren's welcome has been seen (P5.S3b). */
  welcomed: boolean;
}
const defaults: SettingsData = { sound: true, vibrate: true, reduceMotion: false, welcomed: false };

function read(): SettingsData {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return {
      sound: typeof raw.sound === 'boolean' ? raw.sound : defaults.sound,
      vibrate: typeof raw.vibrate === 'boolean' ? raw.vibrate : defaults.vibrate,
      reduceMotion: typeof raw.reduceMotion === 'boolean' ? raw.reduceMotion : defaults.reduceMotion,
      welcomed: typeof raw.welcomed === 'boolean' ? raw.welcomed : defaults.welcomed,
    };
  } catch {
    return { ...defaults };
  }
}

const phoneAsks = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

class Settings {
  data: SettingsData = $state(read());

  get motionOff(): boolean {
    return this.data.reduceMotion || phoneAsks();
  }

  set<K extends keyof SettingsData>(key: K, value: SettingsData[K]) {
    this.data[key] = value;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // Storage blocked: the setting holds for this visit only.
    }
    this.apply();
  }

  /** Mirror reduced motion onto <html> so app.css can stop every animation at once. */
  apply() {
    if (typeof document !== 'undefined')
      document.documentElement.dataset.motion = this.data.reduceMotion ? 'off' : 'auto';
  }
}

export const settings = new Settings();
settings.apply();
