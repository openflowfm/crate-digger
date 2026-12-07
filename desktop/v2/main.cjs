const { app, BrowserWindow, net, protocol, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

app.setName('Crate-Digger V2');
protocol.registerSchemesAsPrivileged([{ scheme: 'crate', privileges: {
  standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true,
} }]);

const root = path.resolve(__dirname, '../../dist/v2-renderer');
const entry = 'crate://desktop/index.html';
let win;
require('./wav-drag.cjs')(() => win, entry, path.join(__dirname, 'drag.png'));

app.whenReady().then(() => {
  protocol.handle('crate', (request) => {
    const url = new URL(request.url);
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (url.host !== 'desktop' || !file.startsWith(root + path.sep)) return new Response(null, {status: 404});
    return net.fetch(pathToFileURL(file).href, { headers: request.headers });
  });
  win = new BrowserWindow({ width: 1100, height: 820, backgroundColor: '#171517',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false } });
  win.webContents.on('will-navigate', (event, url) => { if (url !== entry) event.preventDefault(); });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.loadURL(entry);
});
app.on('window-all-closed', () => app.quit());
