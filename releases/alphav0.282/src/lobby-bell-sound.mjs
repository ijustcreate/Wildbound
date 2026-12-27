export const LOBBY_BELL_SECOND_STRIKE = .185;

export function synthesizeLobbyBell(context) {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * .67), rate);
  const samples = buffer.getChannelData(0);
  const partials = [[1348, .59, 10.5], [2191, .23, 16], [3172, .12, 28], [4614, .07, 65]];
  for (const [offset, strength] of [[0, 1], [LOBBY_BELL_SECOND_STRIKE, .94]]) {
    const start = Math.round(offset * rate);
    for (let index = start; index < samples.length; index++) {
      const age = (index - start) / rate;
      let tone = 0;
      for (const [frequency, level, decay] of partials) {
        tone += level * Math.sin(2 * Math.PI * frequency * age) * Math.exp(-decay * age);
      }
      const attack = Math.min(1, age * 850);
      const release = Math.min(1, (samples.length - 1 - index) / (rate * .04));
      samples[index] += .82 * strength * tone * attack * release;
    }
  }
  return buffer;
}
