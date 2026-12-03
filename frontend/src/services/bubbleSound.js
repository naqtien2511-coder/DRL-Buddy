/** Small synthesized water plops. Local Web Audio only; no downloaded sound or music. */
export function createBubbleSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  const context = new Audio();
  let stopped = false, started = false;
  return {
    async play() {
      if (stopped) return false;
      if (context.state !== "running") await context.resume();
      if (stopped || context.state !== "running") return false;
      if (started) return true;
      started = true;
      const master = context.createGain();
      master.gain.value = .11;
      master.connect(context.destination);
      for (let i = 0; i < 20; i++) {
        const time = context.currentTime + .03 + i * .12;
        const tone = context.createOscillator(), envelope = context.createGain();
        const pitch = 280 + (i * 193 % 700);
        tone.type = "sine";
        tone.frequency.setValueAtTime(pitch, time);
        tone.frequency.exponentialRampToValueAtTime(pitch * 2.8, time + .045);
        tone.frequency.exponentialRampToValueAtTime(110, time + .16);
        envelope.gain.setValueAtTime(.001, time);
        envelope.gain.exponentialRampToValueAtTime(.5, time + .012);
        envelope.gain.exponentialRampToValueAtTime(.001, time + .18);
        tone.connect(envelope); envelope.connect(master);
        tone.start(time); tone.stop(time + .19);
        tone.onended = () => { tone.disconnect(); envelope.disconnect(); };
      }
      return true;
    },
    stop() {
      stopped = true;
      if (context.state !== "closed") context.close().catch(() => {});
    },
  };
}
