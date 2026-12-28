const { app, BrowserWindow, protocol, net, shell, session, Menu } = require('electron');
const path = require('node:path'), { pathToFileURL } = require('node:url');
const ROOT = path.join(__dirname, 'app');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
app.whenReady().then(() => {
  protocol.handle('app', req => {
    const f = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url).pathname)));
    if (f !== ROOT && !f.startsWith(ROOT + path.sep)) return new Response('', { status: 403 });
    return net.fetch(pathToFileURL(f).toString());
  });
  const own = u => String(u || '').startsWith('app://ohd');
  session.defaultSession.setPermissionRequestHandler((wc, p, cb, d) => cb(['media', 'geolocation', 'clipboard-sanitized-write'].includes(p) && own(d.requestingUrl)));
  Menu.setApplicationMenu(null);
  const w = new BrowserWindow({ width: 1180, height: 800, minWidth: 360, minHeight: 560, backgroundColor: '#0f3d3a', title: 'OHD Superapp', webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false } });
  const ext = u => { if (/^(https:\/\/|mailto:)/.test(u)) shell.openExternal(u); };
  w.webContents.setWindowOpenHandler(({ url }) => { ext(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!own(url)) { e.preventDefault(); ext(url); } });
  app.on('second-instance', () => { if (w.isMinimized()) w.restore(); w.focus(); });
  w.loadURL('app://ohd/index.html');
});
app.on('window-all-closed', () => app.quit());
