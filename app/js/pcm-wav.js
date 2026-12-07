function encodeWav(channels, rate, bits) {
  const frames = channels[0].length, nch = channels.length, bytesPer = bits / 8;
  const dataSize = frames * nch * bytesPer;
  const view = new DataView(new ArrayBuffer(44 + dataSize));
  const str = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); str(8, 'WAVE');
  str(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, nch, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * nch * bytesPer, true);
  view.setUint16(32, nch * bytesPer, true); view.setUint16(34, bits, true);
  str(36, 'data'); view.setUint32(40, dataSize, true);
  let o = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < nch; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      if (bits === 16) { view.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
      else { const v = Math.round(s < 0 ? s * 0x800000 : s * 0x7fffff); view.setUint8(o, v & 255); view.setUint8(o + 1, (v >> 8) & 255); view.setUint8(o + 2, (v >> 16) & 255); o += 3; }
    }
  }
  return new Blob([view.buffer], { type: 'audio/wav' });
}

// Shared by the classic app scripts and the V2 module bundle.
globalThis.crateDiggerPCM = { encodeWav };
