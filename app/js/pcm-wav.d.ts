export {};
declare global {
  var crateDiggerPCM: { encodeWav(channels: Float32Array[], rate: number, bits: 16 | 24): Blob };
}
