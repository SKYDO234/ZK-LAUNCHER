const { app, BrowserWindow, ipcMain, safeStorage, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { spawnSync } = require('node:child_process');
const { launch: launchMinecraft, Version } = require('@xmcl/core');
const { listWorlds } = require('./worlds.cjs');
const {
  getVersionList,
  installTask: installMinecraftTask,
  installDependenciesTask,
  getLoaderArtifactListFor,
  installFabric,
  getForgeVersionList,
  installForgeTask,
  getQuiltLoaderVersionsByMinecraft,
  installQuiltVersion,
  fetchJavaRuntimeManifest,
  installJavaRuntimeTask,
} = require('@xmcl/installer');

let mainWindow;
let accountSession = null;
let gameProcess = null;
let signInPromise = null;
let launchInProgress = false;
let versionListCache = { fetchedAt: 0, versions: [] };
const builtMode = () => app.isPackaged || process.argv.includes('--built') || process.env.ZK_USE_DIST === '1';
const activeRoot = () => path.join(app.getPath('userData'), 'minecraft');
const accountFile = () => path.join(app.getPath('userData'), 'account.enc');
const managedRuntimesRoot = () => path.join(app.getPath('userData'), 'runtimes');

function sendRuntimeEvent(event) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('zk-runtime:event', { at: Date.now(), ...event });
  }
}

function safeError(error) {
  if (!error) return 'The launcher could not complete that action.';
  const message = String(error.message || error).replace(/https?:\/\/\S+/g, '[server URL]');
  return message.length > 420 ? `${message.slice(0, 417)}…` : message;
}

function taskProgressContext(stage, start, span, message) {
  let lastSentAt = 0;
  return {
    onUpdate(task) {
      const now = Date.now();
      if (now - lastSentAt < 180 && task.progress < task.total) return;
      lastSentAt = now;
      const fraction = task.total > 0 ? Math.max(0, Math.min(1, task.progress / task.total)) : 0;
      sendRuntimeEvent({ type: 'launch-progress', stage, message, percent: Math.round(start + span * fraction) });
    },
  };
}

function probeJava(executable) {
  const result = spawnSync(executable, ['-version'], { encoding: 'utf8', timeout: 5000, windowsHide: true });
  if (result.error || result.status !== 0) return null;
  const output = `${result.stdout || ''}\n${result.stderr || ''}`;
  const match = output.match(/(?:openjdk|java) version\s+"?(?:1\.)?(\d+)/i)
    || output.match(/(?:openjdk|java)\s+(?:version\s+)?"?(\d+)/i)
    || output.match(/version\s+"?(\d+)/i);
  const major = match ? Number(match[1]) : null;
  return { available: true, executable, major, label: major ? `Java ${major}` : 'Java detected', source: 'system' };
}

function findSystemJava() {
  const javaName = process.platform === 'win32' ? 'java.exe' : 'java';
  const home = process.env.JAVA_HOME;
  const candidates = [
    home ? path.join(home, 'bin', javaName) : null,
    home && process.platform === 'darwin' ? path.join(home, 'Contents', 'Home', 'bin', javaName) : null,
    javaName,
  ].filter(Boolean);
  for (const candidate of candidates) {
    const java = probeJava(candidate);
    if (java) return java;
  }
  return { available: false, executable: null, major: null, label: 'Not installed', source: null };
}

function javaExecutables(root) {
  if (process.platform === 'win32') {
    return [path.join(root, 'bin', 'java.exe'), path.join(root, 'bin', 'javaw.exe')];
  }
  return [path.join(root, 'bin', 'java'), path.join(root, 'Contents', 'Home', 'bin', 'java')];
}

async function findManagedJava(requiredMajor) {
  let majors = [requiredMajor];
  try {
    const entries = await fs.readdir(managedRuntimesRoot(), { withFileTypes: true });
    majors = [...new Set(majors.concat(entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => Number(entry.name.match(/^java-(\d+)$/)?.[1]))
      .filter((major) => Number.isInteger(major) && major >= requiredMajor)))].sort((a, b) => a - b);
  } catch { /* Runtime has not been installed yet. */ }
  for (const major of majors) {
    const root = path.join(managedRuntimesRoot(), `java-${major}`);
    for (const executable of javaExecutables(root)) {
      const java = probeJava(executable);
      if (java && (!java.major || java.major >= requiredMajor)) return { ...java, source: 'managed' };
    }
  }
  return null;
}

async function getJavaStatus() {
  const system = findSystemJava();
  if (system.available) return system;
  try {
    const entries = await fs.readdir(managedRuntimesRoot(), { withFileTypes: true });
    const majors = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => Number(entry.name.match(/^java-(\d+)$/)?.[1]))
      .filter((major) => Number.isInteger(major))
      .sort((a, b) => b - a);
    for (const major of majors) {
      const java = await findManagedJava(major);
      if (java) return java;
    }
  } catch { /* Runtime has not been installed yet. */ }
  return system;
}

function runtimeTargetForMajor(major) {
  if (major >= 22) return 'java-runtime-delta';
  if (major >= 18) return 'java-runtime-gamma';
  if (major >= 17) return 'java-runtime-beta';
  if (major >= 16) return 'java-runtime-alpha';
  if (major >= 8) return 'jre-legacy';
  throw new Error(`No bundled Java runtime is available for Java ${major}.`);
}

async function ensureJava(requiredMajor) {
  const minimum = Math.max(8, Number(requiredMajor) || 8);
  const system = findSystemJava();
  if (system.available && (!system.major || system.major >= minimum)) return system;

  const managed = await findManagedJava(minimum);
  if (managed) return managed;

  const destination = path.join(managedRuntimesRoot(), `java-${minimum}`);
  const target = runtimeTargetForMajor(minimum);
  sendRuntimeEvent({
    type: 'launch-progress',
    stage: 'runtime',
    message: `Downloading the Java ${minimum} runtime required by Minecraft…`,
    percent: 82,
  });
  await fs.mkdir(destination, { recursive: true });
  const manifest = await fetchJavaRuntimeManifest({ target });
  await installJavaRuntimeTask({ destination, manifest }).startAndWait(
    taskProgressContext('runtime', 82, 8, `Installing the Java ${minimum} runtime…`),
  );

  if (process.platform !== 'win32') {
    for (const [relative, entry] of Object.entries(manifest.files || {})) {
      if (entry.type !== 'file' || !entry.executable) continue;
      const file = path.resolve(destination, ...relative.split(/[\\/]/));
      if (file === destination || !file.startsWith(`${destination}${path.sep}`)) continue;
      await fs.chmod(file, 0o755).catch(() => {});
    }
  }

  for (const executable of javaExecutables(destination)) {
    const java = probeJava(executable);
    if (java && (!java.major || java.major >= minimum)) return { ...java, source: 'managed' };
  }
  throw new Error(`The bundled Java ${minimum} runtime could not be started. Install Java ${minimum} or newer and try again.`);
}

function normalizeInstallation(profile) {
  const id = String(profile?.id || '').trim();
  const version = String(profile?.version || '').trim();
  const loader = String(profile?.loader || 'Vanilla');
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(id) || id === '.' || id === '..') {
    throw new Error('This installation has an invalid profile identifier. Edit it and try again.');
  }
  if (!/^\d+(?:\.\d+){1,3}(?:[-+][\w.-]+)?$/.test(version)) {
    throw new Error('Choose a valid Minecraft release version.');
  }
  if (!['Vanilla', 'Fabric', 'Forge', 'Quilt'].includes(loader)) {
    throw new Error(`${loader} profiles are not supported by this desktop runtime yet.`);
  }
  const requestedRam = Number(profile?.ram);
  const ram = Number.isFinite(requestedRam) ? Math.min(32, Math.max(1, requestedRam)) : 4;
  return { id, name: String(profile?.name || 'Minecraft profile').slice(0, 80), version, loader, ram };
}

function profileRoot(profile) {
  const normalized = normalizeInstallation(profile);
  return path.join(activeRoot(), 'profiles', normalized.id);
}

function publicAccount() {
  if (!accountSession?.profile) return null;
  return { id: accountSession.profile.id, name: accountSession.profile.name };
}

async function persistSession(xbox, minecraft) {
  const profile = minecraft?.profile;
  if (!profile?.id || !profile?.name || minecraft?.isDemo?.()) {
    throw new Error('This Microsoft account does not have an active Minecraft: Java Edition license.');
  }
  accountSession = { xbox, minecraft, profile };
  try {
    if (safeStorage.isEncryptionAvailable()) {
      const payload = JSON.stringify({ refreshToken: xbox.save() });
      const encrypted = safeStorage.encryptString(payload).toString('base64');
      await fs.mkdir(app.getPath('userData'), { recursive: true });
      await fs.writeFile(accountFile(), encrypted, { mode: 0o600 });
    } else {
      sendRuntimeEvent({ type: 'notice', message: 'Signed in for this session. Secure token storage is unavailable, so you may need to sign in again after closing the launcher.' });
    }
  } catch (error) {
    sendRuntimeEvent({ type: 'notice', message: `Signed in for this session. The account could not be saved securely: ${safeError(error)}` });
  }
  sendRuntimeEvent({ type: 'account', account: publicAccount() });
  return publicAccount();
}

async function restoreSession() {
  try {
    if (!safeStorage.isEncryptionAvailable()) return;
    const encrypted = await fs.readFile(accountFile(), 'utf8');
    const saved = JSON.parse(safeStorage.decryptString(Buffer.from(encrypted, 'base64')));
    if (!saved.refreshToken) return;
    const { Auth } = require('msmc');
    const auth = new Auth('select_account');
    const xbox = await auth.refresh(saved.refreshToken);
    const minecraft = await xbox.getMinecraft();
    await persistSession(xbox, minecraft);
  } catch {
    accountSession = null;
    sendRuntimeEvent({ type: 'account', account: null });
  }
}

async function signIn() {
  if (signInPromise) return signInPromise;
  signInPromise = (async () => {
    sendRuntimeEvent({ type: 'auth', status: 'opening' });
    try {
      const { Auth } = require('msmc');
      const auth = new Auth('select_account');
      const xbox = await auth.launch('electron', { width: 520, height: 720, resizable: false });
      const minecraft = await xbox.getMinecraft();
      const profile = await persistSession(xbox, minecraft);
      sendRuntimeEvent({ type: 'auth', status: 'complete' });
      return profile;
    } catch (error) {
      const message = safeError(error);
      sendRuntimeEvent({ type: 'auth', status: 'failed', message });
      throw new Error(message);
    }
  })();
  try {
    return await signInPromise;
  } finally {
    signInPromise = null;
  }
}

async function signOut() {
  accountSession = null;
  try { await fs.rm(accountFile(), { force: true }); } catch { /* no stored account */ }
  sendRuntimeEvent({ type: 'account', account: null });
  return true;
}

function parseServerAddress(address) {
  const value = String(address || '').trim();
  if (!value || value.length > 253 || /[\s/\\]/.test(value)) throw new Error('Enter a valid server address.');
  const split = value.match(/^(.+):(\d{1,5})$/);
  const host = split ? split[1] : value;
  if (!/^(?:[A-Za-z0-9.-]+|\[[A-Fa-f0-9:]+\])$/.test(host) || host.startsWith('-')) {
    throw new Error('The server address contains unsupported characters.');
  }
  if (!split) return { ip: host, port: 25565 };
  const port = Number(split[2]);
  if (port < 1 || port > 65535) throw new Error('The server port must be between 1 and 65535.');
  return { ip: host, port };
}

async function getVersionCatalog() {
  if (Date.now() - versionListCache.fetchedAt < 10 * 60 * 1000 && versionListCache.versions.length) {
    return versionListCache.versions;
  }
  const manifest = await getVersionList();
  const versions = manifest.versions
    .filter((version) => version.type === 'release')
    .slice(0, 80)
    .map((version) => ({ id: version.id, type: version.type, releaseTime: version.releaseTime }));
  versionListCache = { fetchedAt: Date.now(), versions };
  return versions;
}

async function installSelectedVersion(profile) {
  const installation = normalizeInstallation(profile);
  const gameRoot = profileRoot(installation);
  const manifest = await getVersionList();
  const versionMeta = manifest.versions.find((entry) => entry.id === installation.version && entry.type === 'release');
  if (!versionMeta) throw new Error(`Minecraft ${installation.version} was not found in the official release catalog.`);

  await fs.mkdir(gameRoot, { recursive: true });
  sendRuntimeEvent({ type: 'launch-progress', stage: 'installing', message: `Checking Minecraft ${installation.version} files…`, percent: 5 });
  const baseVersion = await installMinecraftTask(versionMeta, gameRoot).startAndWait(
    taskProgressContext('installing', 5, 60, `Downloading Minecraft ${installation.version}…`),
  );
  sendRuntimeEvent({ type: 'launch-progress', stage: 'installing', message: 'Official game files are ready. Preparing the selected profile…', percent: 68 });

  let installedVersion = installation.version;
  if (installation.loader === 'Fabric') {
    const artifacts = await getLoaderArtifactListFor(installation.version);
    const stable = artifacts.find((item) => item.loader.stable) || artifacts[0];
    if (!stable) throw new Error(`Fabric does not have a loader for Minecraft ${installation.version}.`);
    installedVersion = await installFabric({ minecraftVersion: installation.version, version: stable.loader.version, minecraft: gameRoot });
  } else if (installation.loader === 'Quilt') {
    const artifacts = await getQuiltLoaderVersionsByMinecraft({ minecraftVersion: installation.version });
    const stable = artifacts.find((item) => item.loader.stable) || artifacts[0];
    if (!stable) throw new Error(`Quilt does not have a loader for Minecraft ${installation.version}.`);
    installedVersion = await installQuiltVersion({ minecraftVersion: installation.version, version: stable.loader.version, minecraft: gameRoot });
  } else if (installation.loader === 'Forge') {
    const javaForInstaller = await ensureJava(baseVersion?.javaVersion?.majorVersion || 8);
    const catalog = await getForgeVersionList({ minecraft: installation.version });
    const preferred = catalog.versions.find((item) => item.type === 'recommended')
      || catalog.versions.find((item) => item.type === 'latest')
      || catalog.versions[0];
    if (!preferred) throw new Error(`Forge does not have an installer for Minecraft ${installation.version}.`);
    installedVersion = await installForgeTask(preferred, gameRoot, { java: javaForInstaller.executable }).startAndWait(
      taskProgressContext('installing', 68, 7, `Installing Forge for Minecraft ${installation.version}…`),
    );
  }

  const resolved = await Version.parse(gameRoot, installedVersion);
  sendRuntimeEvent({ type: 'launch-progress', stage: 'installing', message: 'Verifying game libraries and assets…', percent: 76 });
  await installDependenciesTask(resolved).startAndWait(
    taskProgressContext('installing', 76, 12, 'Verifying game libraries and assets…'),
  );
  return { installation, versionId: installation.version, installedVersion, gameRoot, resolved };
}

async function prepareInstallation(profile) {
  if (launchInProgress) throw new Error('Another game operation is already in progress.');
  launchInProgress = true;
  try {
    const result = await installSelectedVersion(profile);
    sendRuntimeEvent({ type: 'install-complete', installationId: result.installation.id, version: result.installedVersion });
    return { installed: true, version: result.installedVersion, gameRoot: result.gameRoot };
  } catch (error) {
    throw new Error(safeError(error));
  } finally {
    launchInProgress = false;
  }
}

function parseResolution(value) {
  if (value === 'Fullscreen') return { fullscreen: true };
  const match = String(value || '').match(/(\d{3,5})\s*[×x]\s*(\d{3,5})/i);
  return match ? { width: Number(match[1]), height: Number(match[2]) } : undefined;
}

async function startGame(request) {
  if (launchInProgress) throw new Error('A game launch is already being prepared.');
  if (gameProcess && !gameProcess.killed && gameProcess.exitCode === null) throw new Error('Minecraft is already running.');
  if (!accountSession?.minecraft?.profile) throw new Error('Sign in with a Microsoft account that owns Minecraft: Java Edition first.');

  launchInProgress = true;
  try {
    const profile = normalizeInstallation(request?.installation);
    const { installedVersion, gameRoot, resolved } = await installSelectedVersion(profile);
    const java = await ensureJava(resolved.javaVersion?.majorVersion || 8);

    if (!accountSession.minecraft.validate()) {
      const minecraft = await accountSession.minecraft.refresh(true);
      await persistSession(minecraft.parent, minecraft);
    }

    sendRuntimeEvent({ type: 'launch-progress', stage: 'starting', message: 'Starting the Minecraft game process…', percent: 92 });
    const user = accountSession.minecraft.mclc(true);
    const systemMemoryGb = Math.floor(require('node:os').totalmem() / (1024 ** 3));
    const maxMemory = Math.min(profile.ram * 1024, Math.max(1024, Math.floor(systemMemoryGb * 0.8 * 1024)));
    const options = {
      gamePath: gameRoot,
      javaPath: java.executable,
      version: installedVersion,
      gameProfile: { name: user.name || accountSession.profile.name, id: user.uuid || accountSession.profile.id },
      accessToken: user.access_token,
      userType: 'msa',
      properties: user.user_properties || {},
      minMemory: Math.min(1024, Math.max(512, Math.floor(maxMemory / 2))),
      maxMemory,
      launcherName: 'ZK Launcher',
      launcherBrand: app.getVersion(),
      resolution: parseResolution(request?.resolution),
      extraExecOption: { windowsHide: true, stdio: 'pipe' },
    };
    if (request?.server?.address) options.server = parseServerAddress(request.server.address);

    const child = await launchMinecraft(options);
    if (!child) throw new Error('Minecraft did not start. Check the launcher log and Java installation.');
    gameProcess = child;
    child.stdout?.on('data', () => {});
    child.stderr?.on('data', () => {});
    child.once('error', (error) => sendRuntimeEvent({ type: 'game-exit', code: null, message: safeError(error) }));
    child.once('close', (code, signal) => {
      gameProcess = null;
      sendRuntimeEvent({ type: 'game-exit', code, signal: signal || null });
    });
    sendRuntimeEvent({ type: 'game-started', version: installedVersion, pid: child.pid || null });
    if (request?.closeOnLaunch) setTimeout(() => app.quit(), 250);
    else if (request?.keepOpen === false) mainWindow?.hide();
    return { started: true, pid: child.pid || null, version: installedVersion };
  } catch (error) {
    const message = safeError(error);
    sendRuntimeEvent({ type: 'launch-error', message });
    throw new Error(message);
  } finally {
    launchInProgress = false;
  }
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 390,
    minHeight: 620,
    show: false,
    backgroundColor: '#10120f',
    title: 'ZK Launcher',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    let allowed = false;
    if (!builtMode()) {
      try {
        const target = new URL(url);
        const dev = new URL(process.env.ZK_DEV_SERVER_URL || 'http://127.0.0.1:5173');
        allowed = target.origin === dev.origin;
      } catch { allowed = false; }
    } else {
      try {
        const target = new URL(url);
        const { fileURLToPath } = require('node:url');
        allowed = target.protocol === 'file:' && path.resolve(fileURLToPath(target)) === path.join(__dirname, '..', 'dist', 'index.html');
      } catch { allowed = false; }
    }
    if (!allowed) event.preventDefault();
  });

  if (!builtMode()) {
    await mainWindow.loadURL(process.env.ZK_DEV_SERVER_URL || 'http://127.0.0.1:5173');
  } else {
    await mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(async () => {
  ipcMain.handle('zk-runtime:status', async () => ({
    desktopAvailable: true,
    platform: process.platform,
    java: await getJavaStatus(),
    gameRoot: activeRoot(),
    account: publicAccount(),
    version: app.getVersion(),
  }));
  ipcMain.handle('zk-runtime:versions', getVersionCatalog);
  ipcMain.handle('zk-runtime:worlds', async (_event, profile) => listWorlds(profileRoot(profile)));
  ipcMain.handle('zk-runtime:set-startup', (_event, enabled) => {
    if (!app.isPackaged || typeof app.setLoginItemSettings !== 'function') return { supported: false, enabled: false };
    app.setLoginItemSettings({ openAtLogin: Boolean(enabled) });
    return { supported: true, enabled: Boolean(enabled) };
  });
  ipcMain.handle('zk-runtime:account', async () => publicAccount());
  ipcMain.handle('zk-runtime:sign-in', signIn);
  ipcMain.handle('zk-runtime:sign-out', signOut);
  ipcMain.handle('zk-runtime:prepare-installation', (_event, profile) => prepareInstallation(profile));
  ipcMain.handle('zk-runtime:launch', (_event, request) => startGame(request));
  ipcMain.handle('zk-runtime:open-game-folder', async (_event, profile, section) => {
    const base = profile ? profileRoot(profile) : activeRoot();
    const location = section === 'saves' ? path.join(base, 'saves') : base;
    await fs.mkdir(location, { recursive: true });
    return shell.openPath(location);
  });
  ipcMain.handle('zk-runtime:stop-game', async () => {
    if (!gameProcess || gameProcess.killed) return false;
    gameProcess.kill();
    return true;
  });

  await createWindow();
  restoreSession().catch(() => {});
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  // Closing the launcher should not forcibly terminate an already-running game.
  gameProcess = null;
});
