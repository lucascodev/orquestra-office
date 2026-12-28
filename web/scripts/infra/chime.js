const NOTES_HZ = [659.25, 880];
const NOTE_SECONDS = 0.14;
const FADE_SECONDS = 0.35;
const VOLUME = 0.12;
const SILENCE = 0.0001;

let audio = null;

/** Two short notes made by the browser, with no sound file. The browser keeps it mute until the first click on the page. */
export async function playChime() {
  audio ??= new AudioContext();
  if (audio.state === "suspended") await audio.resume();
  NOTES_HZ.forEach((frequency, index) => {
    const startsAt = audio.currentTime + index * NOTE_SECONDS;
    const tone = new OscillatorNode(audio, { frequency, type: "sine" });
    const gain = new GainNode(audio, { gain: 0 });
    gain.gain.setValueAtTime(VOLUME, startsAt);
    gain.gain.exponentialRampToValueAtTime(SILENCE, startsAt + FADE_SECONDS);
    tone.connect(gain).connect(audio.destination);
    tone.start(startsAt);
    tone.stop(startsAt + FADE_SECONDS);
  });
}
