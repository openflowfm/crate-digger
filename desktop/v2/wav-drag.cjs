const { app, ipcMain, nativeImage } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');

module.exports = function registerWavDrag(getWindow, entry, dragIcon) {
  const prepared = new Map();

  function ownFrame(event) {
    const win = getWindow();
    return win && !win.isDestroyed() && event.sender === win.webContents &&
      event.senderFrame === win.webContents.mainFrame && event.senderFrame.url === entry;
  }

  ipcMain.handle('wav:prepare', async (event, name, bytes) => {
    if (!ownFrame(event) || typeof name !== 'string' || !/^[a-z0-9_-]+\.wav$/i.test(name) || name.length > 160 ||
        !(bytes instanceof ArrayBuffer)) throw new Error('Invalid WAV request');
    const wav = Buffer.from(bytes);
    if (wav.length < 46 || wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE' ||
        wav.readUInt32LE(4) !== wav.length - 8) throw new Error('Invalid WAV file');
    const digest = createHash('sha256').update(wav).digest('hex');
    const directory = path.join(app.getPath('userData'), 'DAW Samples', digest);
    await fs.mkdir(directory, { recursive: true });
    const file = path.join(directory, name);
    const token = digest + '/' + name;
    if (!prepared.has(token)) {
      const temp = path.join(directory, randomUUID() + '.part');
      try {
        await fs.writeFile(temp, wav, { flag: 'wx' });
        await fs.rename(temp, file);
      } finally { await fs.rm(temp, { force: true }); }
      prepared.set(token, file);
    }
    return token;
  });

  ipcMain.on('wav:drag', (event, token) => {
    const file = prepared.get(token);
    if (!ownFrame(event) || !file) return;
    event.sender.startDrag({ file, icon: nativeImage.createFromPath(dragIcon) });
  });
};
