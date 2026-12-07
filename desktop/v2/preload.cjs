const { contextBridge, ipcRenderer } = require('electron');

if (location.href === 'crate://desktop/index.html' || location.href === 'app://crate-digger/new-ui/index.html') {
  contextBridge.exposeInMainWorld('crateFiles', {
    prepare: (name, bytes) => ipcRenderer.invoke('wav:prepare', name, bytes),
    drag: (token) => ipcRenderer.send('wav:drag', token),
  });
}
