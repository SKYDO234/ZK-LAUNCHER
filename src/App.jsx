import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Blocks,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Command,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  Filter,
  Gamepad2,
  Globe,
  HardDrive,
  Home,
  KeyRound,
  Layers,
  Library,
  LoaderCircle,
  LogOut,
  MemoryStick,
  Menu,
  Monitor,
  Moon,
  MoreHorizontal,
  Newspaper,
  Pencil,
  Play,
  Plus,
  Puzzle,
  Radio,
  Search,
  Server,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserRound,
  Wifi,
  X,
  Zap,
} from 'lucide-react';

const routeItems = [
  { id: 'home', label: 'Home', icon: Home, group: 'PLAY' },
  { id: 'installations', label: 'Installations', icon: Layers, group: 'PLAY' },
  { id: 'worlds', label: 'Worlds', icon: Library, group: 'PLAY' },
  { id: 'mods', label: 'Mods & packs', icon: Puzzle, group: 'PLAY' },
  { id: 'servers', label: 'Servers', icon: Globe, group: 'DISCOVER' },
  { id: 'news', label: 'News & updates', icon: Newspaper, group: 'DISCOVER' },
  { id: 'settings', label: 'Settings', icon: Settings2, group: 'SYSTEM' },
];

const initialInstallations = [
  { id: 'vanilla-1214', name: 'Vanilla 1.21.4', version: '1.21.4', loader: 'Vanilla', ram: 4, mods: 0, updated: 'Updated today', color: 'green' },
  { id: 'fabric-1214', name: 'Fabric · Performance', version: '1.21.4', loader: 'Fabric', ram: 6, mods: 3, updated: 'Updated yesterday', color: 'blue' },
  { id: 'forge-1201', name: 'Forge · Create & Explore', version: '1.20.1', loader: 'Forge', ram: 8, mods: 23, updated: 'Updated Nov 26', color: 'amber' },
];

const initialWorlds = [
  { id: 'mosslight', name: 'Mosslight Valley', seed: '-528401729160', version: '1.21.4', mode: 'Survival', lastPlayed: '2 hours ago', playtime: '34.6 h', scene: 'forest', icon: '◒' },
  { id: 'littleharbor', name: 'Little Harbor', seed: '701842915263', version: '1.21.4', mode: 'Creative', lastPlayed: 'Yesterday', playtime: '18.2 h', scene: 'coast', icon: '⌂' },
  { id: 'thedeep', name: 'The Deep Dark', seed: '-99467201852', version: '1.20.1', mode: 'Survival', lastPlayed: 'Nov 28', playtime: '9.4 h', scene: 'cave', icon: '✳' },
];

const initialMods = [
  { id: 'sodium', name: 'Sodium', description: 'A modern rendering engine for smoother, faster gameplay.', category: 'Performance', version: 'mc1.21.4-0.6.5', maker: 'CaffeineMC', installed: true, mark: 'S', tone: 'lime' },
  { id: 'iris', name: 'Iris Shaders', description: 'Beautiful shader support, built to work seamlessly with Sodium.', category: 'Visuals', version: '1.8.4+mc1.21.4', maker: 'Iris Team', installed: true, mark: 'I', tone: 'violet' },
  { id: 'xaeros', name: "Xaero's Minimap", description: 'A clean, customizable minimap with a world map to match.', category: 'Map & utility', version: '25.2.0', maker: 'xaero96', installed: true, mark: 'X', tone: 'blue' },
  { id: 'lithium', name: 'Lithium', description: 'Game-logic optimizations that make every tick count.', category: 'Performance', version: '0.15.1', maker: 'CaffeineMC', installed: false, mark: 'L', tone: 'amber' },
  { id: 'jei', name: 'Just Enough Items', description: 'Look up recipes and item uses without leaving your world.', category: 'Map & utility', version: '19.21.0.247', maker: 'mezz', installed: false, mark: 'J', tone: 'pink' },
  { id: 'continuity', name: 'Continuity', description: 'Connected textures and emissive details for a little more magic.', category: 'Visuals', version: '3.0.0+mc1.21.4', maker: 'PepperCode1', installed: false, mark: 'C', tone: 'teal' },
];

const initialServers = [
  { id: 'oakwood', name: 'Oakwood SMP', address: 'play.oakwood.gg', version: '1.21.x', players: '—', ping: '—', status: 'Not checked', icon: 'O', color: 'green' },
  { id: 'blockhaven', name: 'Blockhaven', address: 'mc.blockhaven.net', version: '1.21.x', players: '—', ping: '—', status: 'Not checked', icon: 'B', color: 'blue' },
  { id: 'starlight', name: 'Starlight Creative', address: 'play.starlight.build', version: '1.20.x', players: '—', ping: '—', status: 'Not checked', icon: '✦', color: 'violet' },
];

const defaultSettings = {
  theme: 'dark',
  memory: 6,
  resolution: '1920 × 1080',
  keepOpen: true,
  launchAtStartup: false,
  closeOnLaunch: false,
  channel: 'Stable',
};

const modCategories = ['All mods', 'Performance', 'Visuals', 'Map & utility'];
const assetUrl = (assetPath) => `${import.meta.env.BASE_URL}${assetPath.replace(/^\/+/, '')}`;

function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = window.localStorage.getItem(key);
      return saved ? JSON.parse(saved) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // The launcher still works when browser storage is unavailable.
    }
  }, [key, value]);

  return [value, setValue];
}

function cx(...values) {
  return values.filter(Boolean).join(' ');
}

function getInitials(name, fallback = 'AM') {
  if (!name) return fallback;
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || fallback;
}

function getDateLabel() {
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
    .format(new Date())
    .toUpperCase();
}

function App() {
  const androidShell = Capacitor.getPlatform() === 'android';
  const [page, setPage] = useState('home');
  const [runtime, setRuntime] = useState(null);
  const [account, setAccount] = useState(null);
  const [versions, setVersions] = useState([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [versionsError, setVersionsError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [nativeLaunchActive, setNativeLaunchActive] = useState(false);
  const [nativeProgress, setNativeProgress] = useState(null);
  const [nativeLaunchError, setNativeLaunchError] = useState('');
  const [installations, setInstallations] = usePersistentState('zk-launcher-installations', initialInstallations);
  const [worlds, setWorlds] = usePersistentState('zk-launcher-worlds', initialWorlds);
  const mods = initialMods;
  const [profileMods, setProfileMods] = usePersistentState('zk-launcher-profile-mods', {
    'vanilla-1214': [],
    'fabric-1214': ['sodium', 'iris', 'xaeros'],
    'forge-1201': [],
  });
  const [servers, setServers] = usePersistentState('zk-launcher-servers', initialServers);
  const [settings, setSettings] = usePersistentState('zk-launcher-settings', defaultSettings);
  const [selectedId, setSelectedId] = usePersistentState('zk-launcher-selected-installation', 'vanilla-1214');
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const toastTimer = useRef(null);

  const activeInstallation = installations.find((item) => item.id === selectedId) || installations[0];
  const activeRoute = routeItems.find((item) => item.id === page) || routeItems[0];

  const notify = useCallback((message, tone = 'success') => {
    setToast({ message, tone, key: Date.now() });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
        setModal(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    window.__zkLauncherHandleBack = () => {
      if (modal || searchOpen || notificationsOpen || profileOpen || mobileMenuOpen) {
        setModal(null);
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
        setMobileMenuOpen(false);
        return true;
      }
      if (page !== 'home') {
        setPage('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return true;
      }
      return false;
    };
    return () => { delete window.__zkLauncherHandleBack; };
  }, [modal, searchOpen, notificationsOpen, profileOpen, mobileMenuOpen, page]);

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    const bridge = window.zkRuntime;
    if (!bridge) return undefined;
    let mounted = true;
    const unsubscribe = bridge.onEvent?.((event) => {
      if (!mounted || !event) return;
      if (event.type === 'account') setAccount(event.account);
      if (event.type === 'launch-progress') setNativeProgress(event);
      if (event.type === 'auth' && event.status === 'failed') notify(event.message || 'Microsoft sign-in failed.', 'warning');
      if (event.type === 'notice') notify(event.message, 'neutral');
      if (event.type === 'launch-error') {
        setNativeLaunchActive(false);
        setNativeLaunchError(event.message || 'Minecraft could not be started.');
      }
      if (event.type === 'game-started') {
        setNativeLaunchActive(false);
        setNativeProgress(null);
        setNativeLaunchError('');
        setModal(null);
        notify('Minecraft is starting. Have a good session!');
      }
      if (event.type === 'game-exit') {
        setNativeLaunchActive(false);
        setNativeProgress(null);
        if (activeInstallation) {
          window.zkRuntime.getWorlds(activeInstallation).then((items) => {
            if (mounted && Array.isArray(items)) setWorlds(items);
          }).catch(() => {});
        }
        if (event.code !== 0 && event.code !== null) notify(`Minecraft closed with exit code ${event.code}.`, 'warning');
      }
    });
    bridge.getStatus().then((status) => {
      if (mounted) {
        setRuntime(status);
        if (status?.account) setAccount(status.account);
      }
    }).catch(() => {});
    bridge.getAccount().then((savedAccount) => {
      if (mounted && savedAccount) setAccount(savedAccount);
    }).catch(() => {});
    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, [notify, activeInstallation?.id]);

  useEffect(() => {
    if (runtime?.desktopAvailable) {
      if (!activeInstallation) {
        setWorlds([]);
        return undefined;
      }
      let active = true;
      window.zkRuntime.getWorlds(activeInstallation).then((items) => {
        if (active && Array.isArray(items)) setWorlds(items);
      }).catch(() => {});
      return () => { active = false; };
    }
    return undefined;
  }, [runtime?.desktopAvailable, activeInstallation?.id]);

  useEffect(() => {
    if (modal?.type !== 'installation' || !runtime?.desktopAvailable || versions.length) return undefined;
    let active = true;
    setVersionsLoading(true);
    setVersionsError('');
    window.zkRuntime.getVersions().then((catalog) => {
      if (active) setVersions(Array.isArray(catalog) ? catalog : []);
    }).catch((error) => {
      if (active) setVersionsError(error?.message || 'The official version list could not be loaded.');
    }).finally(() => {
      if (active) setVersionsLoading(false);
    });
    return () => { active = false; };
  }, [modal?.type, modal?.item?.id, runtime?.desktopAvailable, versions.length]);

  const navigate = (nextPage) => {
    setPage(nextPage);
    setNotificationsOpen(false);
    setProfileOpen(false);
    setSearchOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveInstallation = (record) => {
    const isEdit = installations.some((item) => item.id === record.id);
    setInstallations((current) => current.some((item) => item.id === record.id)
      ? current.map((item) => item.id === record.id ? record : item)
      : [record, ...current]);
    if (!isEdit) setProfileMods((current) => ({ ...current, [record.id]: [] }));
    setSelectedId(record.id);
    setModal(null);
    notify(isEdit ? 'Installation updated.' : 'Installation added to your library.');
  };

  const removeInstallation = (id) => {
    const removed = installations.find((item) => item.id === id);
    const next = installations.filter((item) => item.id !== id);
    setInstallations(next);
    setProfileMods((current) => {
      const nextProfiles = { ...current };
      delete nextProfiles[id];
      return nextProfiles;
    });
    if (selectedId === id) setSelectedId(next[0]?.id || '');
    notify(`${removed?.name || 'Installation'} removed from your library.`, 'neutral');
  };

  const saveWorld = (record) => {
    const isEdit = worlds.some((item) => item.id === record.id);
    setWorlds((current) => current.some((item) => item.id === record.id)
      ? current.map((item) => item.id === record.id ? record : item)
      : [record, ...current]);
    setModal(null);
    notify(isEdit ? 'World details saved.' : 'Your new world is ready to explore.');
  };

  const saveServer = (record) => {
    const isEdit = servers.some((item) => item.id === record.id);
    setServers((current) => current.some((item) => item.id === record.id)
      ? current.map((item) => item.id === record.id ? record : item)
      : [{ ...record, status: 'Not checked', players: '—', ping: '—' }, ...current]);
    setModal(null);
    notify(isEdit ? 'Server details updated.' : 'Server added to your list.');
  };

  const launch = (world = null, installation = activeInstallation, server = null) => {
    if (world && installation?.version !== world.version) {
      const compatible = installations.find((item) => item.version === world.version);
      if (!compatible) {
        notify(`Create an installation for Minecraft ${world.version} to open this world.`, 'warning');
        navigate('installations');
        return;
      }
      installation = compatible;
      setSelectedId(compatible.id);
    }
    if (!installation) {
      notify('Create an installation before launching a game.', 'warning');
      navigate('installations');
      return;
    }
    setModal({ type: 'launch', world, installation, server });
  };

  const handleSignIn = async () => {
    if (!window.zkRuntime) {
      notify(androidShell ? 'Microsoft sign-in is not connected in this Android library APK.' : 'Microsoft sign-in is available in the desktop launcher build.', 'neutral');
      return null;
    }
    setAuthBusy(true);
    try {
      const signedInAccount = await window.zkRuntime.signIn();
      setAccount(signedInAccount);
      notify(`Signed in as ${signedInAccount?.name || 'your Microsoft account'}.`);
      return signedInAccount;
    } catch (error) {
      notify(error?.message || 'Microsoft sign-in failed.', 'warning');
      return null;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await window.zkRuntime?.signOut();
      setAccount(null);
      notify('Microsoft account disconnected.', 'neutral');
    } catch (error) {
      notify(error?.message || 'Could not disconnect the account.', 'warning');
    }
  };

  const startNativeGame = async (target) => {
    if (!window.zkRuntime) return;
    setNativeLaunchError('');
    setNativeLaunchActive(true);
    setNativeProgress({ stage: 'starting', message: 'Preparing your game…', percent: 1 });
    try {
      await window.zkRuntime.launchGame({
        installation: target.installation,
        world: target.world ? { id: target.world.id, name: target.world.name, version: target.world.version } : null,
        server: target.server ? { address: target.server.address } : null,
        resolution: settings.resolution,
        keepOpen: settings.keepOpen,
        closeOnLaunch: settings.closeOnLaunch,
      });
    } catch (error) {
      setNativeLaunchActive(false);
      setNativeLaunchError(error?.message || 'Minecraft could not be started.');
    }
  };

  const globalItems = useMemo(() => [
    ...routeItems.map((item) => ({ type: 'page', id: item.id, title: item.label, detail: `Go to ${item.label.toLowerCase()}`, icon: item.icon })),
    ...installations.map((item) => ({ type: 'installation', id: item.id, title: item.name, detail: `${item.loader} · Minecraft ${item.version}`, icon: Blocks })),
    ...worlds.map((item) => ({ type: 'world', id: item.id, title: item.name, detail: `${item.mode} world · ${item.version}`, icon: Gamepad2 })),
    ...mods.map((item) => ({ type: 'mod', id: item.id, title: item.name, detail: `${item.category} mod`, icon: Puzzle })),
  ], [installations, worlds, mods]);

  const selectSearchItem = (item) => {
    if (item.type === 'page') navigate(item.id);
    if (item.type === 'installation') {
      setSelectedId(item.id);
      navigate('installations');
    }
    if (item.type === 'world') navigate('worlds');
    if (item.type === 'mod') navigate('mods');
  };

  const updateSetting = (key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
    if (key === 'launchAtStartup' && window.zkRuntime?.setLaunchAtStartup) {
      window.zkRuntime.setLaunchAtStartup(value).then((result) => {
        if (result && !result.supported) notify('Startup launch is available in an installed desktop build.', 'neutral');
      }).catch((error) => notify(error?.message || 'Could not update startup behavior.', 'warning'));
    }
  };

  const openGameFolder = async (section) => {
    if (!window.zkRuntime) {
      notify('Game folders are available in the desktop app.', 'neutral');
      return;
    }
    try {
      const result = await window.zkRuntime.openGameFolder(activeInstallation || undefined, section);
      if (result) notify(`Could not open the game folder: ${result}`, 'warning');
      else notify(section === 'saves' ? 'Opened this profile’s saves folder.' : 'Opened this profile’s game folder.', 'neutral');
    } catch (error) {
      notify(error?.message || 'Could not open the game folder.', 'warning');
    }
  };

  return (
    <div className={cx('app-shell', settings.theme === 'light' && 'theme-light')}>
      <Sidebar
        activePage={page}
        account={account}
        runtimeAvailable={Boolean(runtime?.desktopAvailable)}
        onNavigate={navigate}
        onHelp={() => setModal({ type: 'help' })}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      {mobileMenuOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)} />}
      <div className="main-shell">
        <Topbar
          title={activeRoute.label}
          account={account}
          runtimeAvailable={Boolean(runtime?.desktopAvailable)}
          authBusy={authBusy}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onSearch={() => setSearchOpen(true)}
          notificationsOpen={notificationsOpen}
          setNotificationsOpen={(value) => { setNotificationsOpen(value); setProfileOpen(false); }}
          profileOpen={profileOpen}
          setProfileOpen={(value) => { setProfileOpen(value); setNotificationsOpen(false); }}
          onNavigate={navigate}
          onMenu={() => setMobileMenuOpen((value) => !value)}
          notify={notify}
        />
        <main className="page-content">
          {androidShell && <div className="android-shell-notice" role="note"><span className="android-shell-notice-mark"><Monitor size={14} /></span><span><strong>Android APK · launcher library preview</strong><small>This build does not include the Minecraft Java runtime or native game launch.</small></span></div>}
          {page === 'home' && (
            <HomePage
              displayName={account?.name || 'Explorer'}
              runtime={runtime}
              installation={activeInstallation}
              installations={installations}
              worlds={worlds}
              onLaunch={launch}
              onNavigate={navigate}
              onSelectInstallation={(id) => { setSelectedId(id); notify('Active installation changed.'); }}
              onEditInstallation={(item) => setModal({ type: 'installation', item })}
            />
          )}
          {page === 'installations' && (
            <InstallationsPage
              installations={installations}
              selectedId={selectedId}
              onAdd={() => setModal({ type: 'installation' })}
              onEdit={(item) => setModal({ type: 'installation', item })}
              onRemove={removeInstallation}
              onSelect={(id) => { setSelectedId(id); notify('Active installation changed.'); }}
              onLaunch={(item) => { setSelectedId(item.id); launch(null, item); }}
              notify={notify}
            />
          )}
          {page === 'worlds' && (
            <WorldsPage
              worlds={worlds}
              runtime={runtime}
              onOpenSavesFolder={() => openGameFolder('saves')}
              onAdd={() => setModal({ type: 'world' })}
              onEdit={(item) => setModal({ type: 'world', item })}
              onDelete={(id) => { setWorlds((current) => current.filter((item) => item.id !== id)); notify('World removed from your library.', 'neutral'); }}
              onLaunch={(item) => launch(item)}
              notify={notify}
            />
          )}
          {page === 'mods' && (
            <ModsPage
              runtime={runtime}
              mods={mods.map((item) => ({ ...item, installed: runtime?.desktopAvailable ? false : (profileMods[activeInstallation?.id] || []).includes(item.id) }))}
              installations={installations}
              activeInstallation={activeInstallation}
              onSelectInstallation={(id) => { setSelectedId(id); notify('Active installation changed.'); }}
              onToggle={(id) => {
                if (!activeInstallation) {
                  notify('Create an installation before adding mods.', 'warning');
                  navigate('installations');
                  return;
                }
                if (activeInstallation.loader === 'Vanilla') {
                  notify('Choose a Fabric, Forge, or Quilt profile to add mods.', 'warning');
                  return;
                }
                const target = mods.find((item) => item.id === id);
                const currentIds = profileMods[activeInstallation.id] || [];
                const isInstalled = currentIds.includes(id);
                setProfileMods((current) => ({
                  ...current,
                  [activeInstallation.id]: isInstalled ? currentIds.filter((modId) => modId !== id) : [...currentIds, id],
                }));
                setInstallations((current) => current.map((item) => item.id === activeInstallation.id
                  ? { ...item, mods: Math.max(0, (item.mods || 0) + (isInstalled ? -1 : 1)) }
                  : item));
                notify(isInstalled ? `${target?.name || 'Mod'} removed from this profile.` : `${target?.name || 'Mod'} added to this profile.`);
              }}
              notify={notify}
            />
          )}
          {page === 'servers' && (
            <ServersPage
              servers={servers}
              onAdd={() => setModal({ type: 'server' })}
              onEdit={(item) => setModal({ type: 'server', item })}
              onDelete={(id) => { setServers((current) => current.filter((item) => item.id !== id)); notify('Server removed.', 'neutral'); }}
              onJoin={(item) => launch(null, activeInstallation, item)}
              notify={notify}
            />
          )}
          {page === 'news' && <NewsPage onRead={(article) => setModal({ type: 'article', article })} />}
          {page === 'settings' && <SettingsPage settings={settings} runtime={runtime} updateSetting={updateSetting} notify={notify} onOpenGameFolder={openGameFolder} />}
        </main>
        <footer className="app-footer">
          <span><span className="footer-status-dot" /> {androidShell ? 'Android APK · library preview only' : runtime?.desktopAvailable ? 'Desktop runtime connected' : 'Library mode · install the desktop app to play'}</span>
          <span>ZK Launcher <span className="footer-divider">/</span> {androidShell ? 'Android APK' : runtime?.desktopAvailable ? 'Desktop build' : 'Web app'} <span className="footer-version">0.1.0</span></span>
        </footer>
      </div>
      <MobileNav activePage={page} onNavigate={navigate} />

      {searchOpen && <GlobalSearch items={globalItems} onSelect={selectSearchItem} onClose={() => setSearchOpen(false)} />}
      {modal && (
        <ModalLayer onClose={() => setModal(null)}>
          {modal.type === 'installation' && <InstallationForm item={modal.item} defaultRam={settings.memory} versions={versions} versionsLoading={versionsLoading} versionsError={versionsError} runtimeAvailable={Boolean(runtime?.desktopAvailable)} onCancel={() => setModal(null)} onSave={saveInstallation} />}
          {modal.type === 'world' && <WorldForm item={modal.item} onCancel={() => setModal(null)} onSave={saveWorld} />}
          {modal.type === 'server' && <ServerForm item={modal.item} onCancel={() => setModal(null)} onSave={saveServer} />}
          {modal.type === 'launch' && <LaunchDialog modal={modal} onClose={() => setModal(null)} onNavigate={navigate} runtime={runtime} androidShell={androidShell} account={account} authBusy={authBusy} onSignIn={handleSignIn} onLaunchGame={startNativeGame} isLaunching={nativeLaunchActive} progress={nativeProgress} launchError={nativeLaunchError} />}
          {modal.type === 'help' && <HelpDialog onClose={() => setModal(null)} onNavigate={navigate} />}
          {modal.type === 'article' && <ArticleDialog article={modal.article} onClose={() => setModal(null)} />}
        </ModalLayer>
      )}
      {toast && <Toast key={toast.key} toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

function BrandMark() {
  return <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>;
}

function Sidebar({ activePage, account, runtimeAvailable, onNavigate, onHelp, mobileOpen, onCloseMobile }) {
  const grouped = ['PLAY', 'DISCOVER', 'SYSTEM'];
  return (
    <aside className={cx('sidebar', mobileOpen && 'sidebar-mobile-open')}>
      <div className="sidebar-topline">
        <button className="brand-lockup" onClick={() => onNavigate('home')} aria-label="ZK Launcher home">
          <BrandMark />
          <span className="brand-type"><strong>zk<span>.</span></strong><small>LAUNCHER</small></span>
        </button>
        <button className="mobile-close icon-button" aria-label="Close navigation" onClick={onCloseMobile}><X size={18} /></button>
      </div>
      <div className="edition-chip"><span className="edition-glyph">▦</span><span>MINECRAFT JAVA EDITION</span><ChevronDown size={13} /></div>
      <nav className="side-navigation" aria-label="Main navigation">
        {grouped.map((group) => (
          <div className="nav-group" key={group}>
            <div className="nav-group-label">{group}</div>
            {routeItems.filter((item) => item.group === group).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={cx('nav-item', activePage === item.id && 'is-active')}
                  title={item.label}
                  onClick={() => onNavigate(item.id)}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{item.label}</span>
                  {item.id === 'mods' && <span className="nav-count">3</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="sidebar-spacer" />
      <button className="support-card" onClick={onHelp}>
        <span className="support-icon"><CircleHelp size={17} /></span>
        <span className="support-copy"><strong>Need a hand?</strong><small>Visit the help center</small></span>
        <ArrowUpRight size={14} className="support-arrow" />
      </button>
      <div className="sidebar-account">
        <div className="avatar avatar-small">{getInitials(account?.name, 'G')}</div>
        <div className="account-copy"><strong>{account?.name || 'Guest profile'}</strong><small><span className="account-dot" /> {account ? 'Microsoft account' : runtimeAvailable ? 'Sign in to play' : 'Local library'}</small></div>
        <span className="sidebar-account-menu"><MoreHorizontal size={17} /></span>
      </div>
      <div className="sidebar-build"><span className="build-dot" /> Stable channel <span className="build-separator">·</span> v0.1.0</div>
    </aside>
  );
}

function Topbar({ title, account, runtimeAvailable, authBusy, onSignIn, onSignOut, onSearch, notificationsOpen, setNotificationsOpen, profileOpen, setProfileOpen, onNavigate, onMenu, notify }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="mobile-menu-button icon-button" aria-label="Open menu" onClick={onMenu}><Menu size={19} /></button>
        <div className="breadcrumb"><span>LIBRARY</span><ChevronRight size={13} /><strong>{title.toUpperCase()}</strong></div>
      </div>
      <div className="topbar-actions">
        <button className="search-trigger" onClick={onSearch} aria-label="Search launcher">
          <Search size={16} /><span>Search anything...</span><kbd><Command size={11} /> K</kbd>
        </button>
        <div className="topbar-popover-wrap">
          <button className={cx('icon-button topbar-icon-button', notificationsOpen && 'is-open')} aria-label="Notifications" onClick={() => setNotificationsOpen(!notificationsOpen)}>
            <Bell size={18} /><span className="notification-dot" />
          </button>
          {notificationsOpen && <NotificationPopover onNavigate={onNavigate} onClose={() => setNotificationsOpen(false)} />}
        </div>
        <span className="topbar-separator" />
        <div className="topbar-popover-wrap">
          <button className={cx('top-profile-button', profileOpen && 'is-open')} onClick={() => setProfileOpen(!profileOpen)}>
            <span className="avatar avatar-top">{getInitials(account?.name, 'G')}</span><span className="top-profile-name">{account?.name || 'Guest'}</span><ChevronDown size={14} />
          </button>
          {profileOpen && <ProfilePopover account={account} runtimeAvailable={runtimeAvailable} authBusy={authBusy} onSignIn={onSignIn} onSignOut={onSignOut} onNavigate={onNavigate} onClose={() => setProfileOpen(false)} notify={notify} />}
        </div>
      </div>
    </header>
  );
}

function NotificationPopover({ onNavigate, onClose }) {
  return (
    <div className="popover notification-popover">
      <div className="popover-heading"><div><strong>Notifications</strong><small>You’re all caught up</small></div><button className="tiny-icon-button" aria-label="Close notifications" onClick={onClose}><X size={15} /></button></div>
      <button className="notification-item" onClick={() => { onNavigate('news'); onClose(); }}>
        <span className="notification-icon icon-mint"><Sparkles size={15} /></span>
        <span><strong>New version available</strong><small>Minecraft 1.21.4 is ready to install.</small><em>2 hours ago</em></span>
      </button>
      <button className="notification-item" onClick={() => { onNavigate('mods'); onClose(); }}>
        <span className="notification-icon icon-lilac"><Puzzle size={15} /></span>
        <span><strong>Mod profile is up to date</strong><small>3 installed mods checked successfully.</small><em>Yesterday</em></span>
      </button>
      <div className="notification-footer">You’re playing on the <strong>Stable</strong> channel</div>
    </div>
  );
}

function ProfilePopover({ account, runtimeAvailable, authBusy, onSignIn, onSignOut, onNavigate, onClose, notify }) {
  const accountName = account?.name || 'Guest profile';
  return (
    <div className="popover profile-popover">
      <div className="profile-popover-user"><span className="avatar avatar-large">{getInitials(account?.name, 'G')}</span><span><strong>{accountName}</strong><small>{account ? 'Microsoft · Java Edition' : runtimeAvailable ? 'Microsoft account not connected' : 'Local library · browser mode'}</small></span></div>
      <div className="popover-rule" />
      {runtimeAvailable && (account
        ? <button className="sign-out-button" onClick={() => { onSignOut(); onClose(); }}><LogOut size={16} /> Sign out</button>
        : <button disabled={authBusy} onClick={() => { onSignIn(); onClose(); }}><KeyRound size={16} /> {authBusy ? 'Opening Microsoft sign-in…' : 'Connect Microsoft account'} <ChevronRight size={14} /></button>)}
      <button onClick={() => { onNavigate('settings'); onClose(); }}><Settings2 size={16} /> Account & settings <ChevronRight size={14} /></button>
      <button onClick={() => { notify(runtimeAvailable ? (account ? 'Your account is connected to this desktop.' : 'Connect an account before starting Minecraft.') : 'This browser can manage your launcher library but cannot run Java.', 'neutral'); onClose(); }}><ShieldCheck size={16} /> Runtime status <span className="popover-status">{runtimeAvailable ? (account ? 'Connected' : 'Desktop') : 'Web'}</span></button>
    </div>
  );
}

function MobileNav({ activePage, onNavigate }) {
  const mobileRoutes = routeItems.slice(0, 4).concat(routeItems.find((item) => item.id === 'servers'));
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {mobileRoutes.map((item) => {
        const Icon = item.icon;
        return <button key={item.id} className={cx(activePage === item.id && 'is-active')} onClick={() => onNavigate(item.id)}><Icon size={18} /><span>{item.id === 'installations' ? 'Builds' : item.id === 'servers' ? 'Servers' : item.id === 'worlds' ? 'Worlds' : item.id === 'mods' ? 'Mods' : 'Home'}</span></button>;
      })}
    </nav>
  );
}

function HomePage({ displayName, runtime, installation, installations, worlds, onLaunch, onNavigate, onSelectInstallation, onEditInstallation }) {
  const dateLabel = getDateLabel();
  const firstName = displayName?.split(' ')[0] || 'Explorer';
  const runtimeCaption = runtime?.desktopAvailable
    ? runtime.java?.available ? `${runtime.java.label} detected` : 'Java installs on demand'
    : 'Mobile-ready library mode';
  return (
    <div className="home-page page-enter">
      <div className="welcome-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-spark"><Sparkles size={13} /></span> {dateLabel} <span className="eyebrow-divider">/</span> PLAYER OVERVIEW</div>
          <h1>Welcome back, {firstName}<span className="accent-period">.</span></h1>
          <p>Your next adventure is ready when you are.</p>
        </div>
        <div className="service-status"><span className="service-check"><Check size={13} /></span><span><strong>{runtime?.desktopAvailable ? 'Desktop connected' : 'Library ready'}</strong><small>{runtimeCaption}</small></span><ChevronDown size={14} /></div>
      </div>

      <section className="hero-panel" aria-label="Launch Minecraft">
        <img className="hero-art" src={assetUrl("images/mosslight-valley.svg")} alt="A quiet blocky valley at sunset" />
        <div className="hero-vignette" />
        <div className="hero-content">
          <div className="hero-kicker"><span className="ready-pulse" /> YOUR WORLD IS WAITING</div>
          <h2>Make room<br />for <span>one more</span><br />adventure.</h2>
          <p>Pick up where you left off, or start somewhere completely new.</p>
          <div className="hero-actions">
            <button className="primary-play-button" onClick={() => onLaunch()}>
              <span className="play-button-icon"><Play size={15} fill="currentColor" /></span>
              <span>Launch Minecraft</span>
              <kbd>↵</kbd>
            </button>
            <button className="hero-secondary-button" onClick={() => onNavigate('worlds')}>Explore worlds <ArrowUpRight size={15} /></button>
          </div>
          <div className="hero-bottom-meta"><span className="hero-meta-icon"><Blocks size={14} /></span><span>{installation?.loader || 'Vanilla'} <i>·</i> Minecraft {installation?.version || '1.21.4'}</span><span className="hero-meta-divider" /><span className="hero-ready"><span /> PROFILE SAVED</span></div>
        </div>
        <div className="hero-install-card">
          <div className="hero-card-top"><span>ACTIVE INSTALLATION</span><button className="hero-card-edit" aria-label="Edit active installation" onClick={() => installation && onEditInstallation(installation)}><MoreHorizontal size={17} /></button></div>
          <div className="hero-install-row">
            <div className={cx('installation-mark', `mark-${installation?.color || 'green'}`)}><Blocks size={20} /></div>
            <div className="hero-install-name"><strong>{installation?.name || 'Create an installation'}</strong><small>{installation?.loader || 'Vanilla'} <span>·</span> {installation?.version || '1.21.4'}</small></div>
            <button className="card-chevron" aria-label="Manage installations" onClick={() => onNavigate('installations')}><ChevronRight size={16} /></button>
          </div>
          <div className="hero-memory-line"><span>MEMORY ALLOCATION</span><strong>{installation?.ram || 4} GB <small>/ 8 GB</small></strong></div>
          <div className="memory-track"><span style={{ width: `${Math.min(((installation?.ram || 4) / 8) * 100, 100)}%` }} /></div>
          <button className="hero-install-select" onClick={() => onNavigate('installations')}><SlidersHorizontal size={13} /> Manage installation <ArrowRight size={13} /></button>
        </div>
        <div className="hero-coordinates"><span>SEED NO.</span><strong>418 · 07 · 24</strong><i>◆</i></div>
      </section>

      <div className="stats-grid">
        <StatCard icon={Layers} label="INSTALLATIONS" value={String(installations.length).padStart(2, '0')} detail="All your versions" badge="MANAGE" onClick={() => onNavigate('installations')} />
        <StatCard icon={Clock3} label="TIME WELL SPENT" value="126<span>h</span> 32<span>m</span>" detail="Across 8 worlds" trend="+12.4% this month" />
        <StatCard icon={Cpu} label="MEMORY ALLOCATED" value={`${installation?.ram || 4}<span> GB</span>`} detail="Recommended for your setup" badge="TUNE" onClick={() => onNavigate('settings')} />
      </div>

      <div className="home-lower-grid">
        <section className="surface-card recent-worlds-card">
          <div className="section-card-heading">
            <div><div className="section-eyebrow">YOUR LIBRARY</div><h3>Recently played</h3></div>
            <button className="text-link" onClick={() => onNavigate('worlds')}>All worlds <ArrowRight size={14} /></button>
          </div>
          <div className="recent-world-list">
            {worlds.slice(0, 3).map((world, index) => (
              <button className="recent-world-row" key={world.id} onClick={() => onLaunch(world)}>
                <span className={cx('world-thumb', `scene-${world.scene}`)}><span className="thumb-sun" /><span className="thumb-mountain" /><span className="thumb-trees">▴ ▴ ▴</span></span>
                <span className="recent-world-info"><strong>{world.name}</strong><small>{world.mode} <i>·</i> Minecraft {world.version}</small></span>
                <span className="recent-world-last"><span>{index === 0 ? <span className="recent-online-dot" /> : null}{world.lastPlayed}</span><small>{world.playtime} played</small></span>
                <span className="recent-world-arrow"><ArrowUpRight size={15} /></span>
              </button>
            ))}
            {worlds.length === 0 && <EmptyState title="Your first world is waiting" text="Create a world to see it here." action="Create a world" onClick={() => onNavigate('worlds')} />}
          </div>
        </section>
        <section className="news-feature-card">
          <div className="news-feature-art"><img src={assetUrl("images/mosslight-valley.svg")} alt="" /><span className="news-art-overlay" /><span className="news-art-orb" /></div>
          <div className="news-feature-copy">
            <div className="news-chip"><span /> JUST RELEASED <span className="news-chip-divider">·</span> 1.21.4</div>
            <h3>Small worlds.<br /><em>Big stories.</em></h3>
            <p>The latest drop brings new ways to make every corner feel like yours.</p>
            <button className="news-read-button" onClick={() => onNavigate('news')}>Read what’s new <ArrowRight size={14} /></button>
          </div>
          <span className="news-card-index">01 <i>/</i> 04</span>
        </section>
      </div>
      <div className="home-footnote"><span><ShieldCheck size={14} /> Your local profiles are saved on this device.</span><button onClick={() => onNavigate('settings')}>Privacy & data <ArrowUpRight size={13} /></button></div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, detail, badge, trend, onClick }) {
  return (
    <div className={cx('stat-card', onClick && 'stat-card-clickable')} onClick={onClick} onKeyDown={(event) => event.key === 'Enter' && onClick?.()} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}>
      <div className="stat-topline"><span className="stat-icon"><Icon size={16} strokeWidth={1.8} /></span><span className="stat-label">{label}</span>{badge && <span className="stat-action">{badge} <ArrowUpRight size={10} /></span>}</div>
      <div className="stat-value" dangerouslySetInnerHTML={{ __html: value }} />
      <div className="stat-foot"><span>{detail}</span>{trend && <span className="stat-trend"><ArrowUpRight size={11} /> {trend}</span>}</div>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action, children }) {
  return (
    <div className="page-heading-row">
      <div>
        <div className="eyebrow page-eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
        {children}
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  );
}

function InstallationsPage({ installations, selectedId, onAdd, onEdit, onRemove, onSelect, onLaunch, notify }) {
  const [filter, setFilter] = useState('All profiles');
  const [query, setQuery] = useState('');
  const filters = ['All profiles', 'Vanilla', 'Modded'];
  const shown = installations.filter((item) => {
    const typeMatch = filter === 'All profiles' || (filter === 'Vanilla' ? item.loader === 'Vanilla' : item.loader !== 'Vanilla');
    const queryMatch = `${item.name} ${item.version} ${item.loader}`.toLowerCase().includes(query.toLowerCase());
    return typeMatch && queryMatch;
  });
  return (
    <div className="subpage page-enter">
      <PageHeading eyebrow="YOUR GAME, YOUR WAY" title="Installations" description="Keep every version and modpack organised in one place." action={<button className="button-primary" onClick={onAdd}><Plus size={16} /> New installation</button>} />
      <div className="installations-summary-row">
        <div className="filter-tabs" role="tablist" aria-label="Filter installations">{filters.map((item) => <button key={item} className={filter === item ? 'is-active' : ''} onClick={() => setFilter(item)}>{item}<span>{item === 'All profiles' ? installations.length : item === 'Vanilla' ? installations.filter((i) => i.loader === 'Vanilla').length : installations.filter((i) => i.loader !== 'Vanilla').length}</span></button>)}</div>
        <label className="inline-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find an installation" /><kbd>/</kbd></label>
      </div>
      <div className="installation-grid">
        {shown.map((item) => <InstallationCard key={item.id} item={item} selected={selectedId === item.id} onSelect={() => onSelect(item.id)} onEdit={() => onEdit(item)} onRemove={() => onRemove(item.id)} onLaunch={() => onLaunch(item)} />)}
        <button className="create-installation-card" onClick={onAdd}><span className="create-card-icon"><Plus size={19} /></span><strong>Make a new profile</strong><small>Choose a version, loader, and memory.</small><span className="create-card-bottom">CREATE INSTALLATION <ArrowRight size={13} /></span></button>
      </div>
      <div className="installation-note"><span className="note-icon"><ShieldCheck size={16} /></span><span><strong>Safe by design.</strong> Each installation keeps its own settings and mods, so experimenting never puts your main game at risk.</span><button onClick={() => notify('Each profile keeps its own settings and mods.', 'neutral')}>Learn more</button></div>
    </div>
  );
}

function InstallationCard({ item, selected, onSelect, onEdit, onRemove, onLaunch }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <article className={cx('installation-card', selected && 'is-selected')}>
      <div className={cx('installation-card-art', `art-${item.color || 'green'}`)}>
        <div className="art-grid" />
        <div className="art-orb" />
        <div className="art-terrain"><i /><i /><i /><i /><i /><i /></div>
        <div className="installation-art-meta"><span className={cx('version-state', selected ? 'state-selected' : '')}><span />{selected ? 'ACTIVE' : 'SAVED'}</span><div className="card-menu-wrap"><button className="card-menu-button" aria-label={`Options for ${item.name}`} onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={18} /></button>{menuOpen && <div className="mini-menu"><button onClick={() => { onEdit(); setMenuOpen(false); }}><Pencil size={14} /> Edit profile</button><button className="danger-menu-item" onClick={() => { onRemove(); setMenuOpen(false); }}><Trash2 size={14} /> Remove</button></div>}</div></div>
        <div className="installation-art-version"><span>JAVA</span><strong>{item.version}</strong></div>
        <div className="art-floating-cube cube-one" /><div className="art-floating-cube cube-two" />
      </div>
      <div className="installation-card-body">
        <div className="installation-card-title-row"><div><div className="installation-loader-label">{item.loader.toUpperCase()} PROFILE</div><h3>{item.name}</h3></div><button className={cx('installation-select-toggle', selected && 'checked')} aria-label={selected ? 'Active profile' : 'Set as active profile'} onClick={onSelect}>{selected ? <Check size={15} /> : null}</button></div>
        <div className="installation-tags"><span><MemoryStick size={12} /> {item.ram} GB RAM</span><span><Puzzle size={12} /> {item.mods || 0} mods</span></div>
        <div className="installation-card-footer"><span><CheckCircle2 size={13} /> {item.updated}</span><button className="button-play-small" onClick={onLaunch}><Play size={12} fill="currentColor" /> Play</button></div>
      </div>
    </article>
  );
}

function WorldsPage({ worlds, runtime, onOpenSavesFolder, onAdd, onEdit, onDelete, onLaunch, notify }) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState('grid');
  const shown = worlds.filter((world) => `${world.name} ${world.mode} ${world.version}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="subpage page-enter">
      <PageHeading eyebrow="YOUR SAVED ADVENTURES" title="Worlds" description={runtime?.desktopAvailable ? 'Real saves from the active game profile on this device.' : 'Every little place you’ve made, all together.'} action={runtime?.desktopAvailable ? <button className="button-secondary" onClick={onOpenSavesFolder}><HardDrive size={15} /> Open saves folder</button> : <button className="button-primary" onClick={onAdd}><Plus size={16} /> Create a world</button>} />
      <div className="world-toolbar"><div className="world-toolbar-intro"><span className="toolbar-count">{String(worlds.length).padStart(2, '0')}</span><span>WORLD{worlds.length === 1 ? '' : 'S'} IN YOUR LIBRARY</span></div><div className="world-toolbar-actions"><label className="inline-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search worlds" /></label><div className="view-toggle"><button className={view === 'grid' ? 'is-active' : ''} aria-label="Grid view" onClick={() => setView('grid')}><Blocks size={16} /></button><button className={view === 'list' ? 'is-active' : ''} aria-label="List view" onClick={() => setView('list')}><Menu size={16} /></button></div></div></div>
      {shown.length ? <div className={cx('world-grid', view === 'list' && 'world-grid-list')}>{shown.map((world, index) => <WorldCard key={world.id} world={world} index={index} view={view} nativeLibrary={Boolean(runtime?.desktopAvailable)} onLaunch={() => onLaunch(world)} onEdit={() => onEdit(world)} onDelete={() => onDelete(world.id)} onCopySeed={() => { if (navigator.clipboard?.writeText) navigator.clipboard.writeText(world.seed).then(() => notify('World seed copied to clipboard.', 'neutral')).catch(() => notify('Clipboard access is not available in this browser.', 'warning')); else notify(`Seed: ${world.seed}`, 'neutral'); }} />)}</div> : <EmptyState title={worlds.length ? 'No worlds match that search' : runtime?.desktopAvailable ? 'No saves in this profile yet' : 'A blank map is full of possibilities'} text={worlds.length ? 'Try a different world name or version.' : runtime?.desktopAvailable ? 'Create a world in Minecraft, then return here after closing the game.' : 'Create your first world and start making it yours.'} action={worlds.length ? undefined : runtime?.desktopAvailable ? 'Open saves folder' : 'Create a world'} onClick={runtime?.desktopAvailable ? onOpenSavesFolder : onAdd} />}
      <div className="library-privacy"><HardDrive size={15} /><span>World saves stay on your device. Back them up before moving game folders.</span><button onClick={() => notify('World folder access is available in the desktop runtime.', 'neutral')}>About saves <ArrowUpRight size={12} /></button></div>
    </div>
  );
}

function WorldCard({ world, index, view, nativeLibrary = false, onLaunch, onEdit, onDelete, onCopySeed }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <article className={cx('world-card', view === 'list' && 'world-card-list')}>
      <div className={cx('world-card-art', `scene-${world.scene || ['forest', 'coast', 'cave'][index % 3]}`)}>
        <span className="world-art-stars">✦　 ·　　 ✧</span><span className="world-art-sun" /><span className="world-art-mountain mountain-back" /><span className="world-art-mountain mountain-front" /><span className="world-art-trees">♠　♠　♠</span><span className="world-art-water" />
        <div className="world-card-art-top"><span className="world-mode-chip">{world.mode.toUpperCase()}</span><div className="card-menu-wrap"><button className="world-more" aria-label={`Options for ${world.name}`} onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={18} /></button>{menuOpen && <div className="mini-menu">{!nativeLibrary && <button onClick={() => { onEdit(); setMenuOpen(false); }}><Pencil size={14} /> Edit details</button>}<button onClick={() => { onCopySeed(); setMenuOpen(false); }}><FileText size={14} /> Copy seed</button>{!nativeLibrary && <button className="danger-menu-item" onClick={() => { onDelete(); setMenuOpen(false); }}><Trash2 size={14} /> Remove world</button>}</div>}</div></div>
        <div className="world-card-art-bottom"><span className="world-seed-label">SEED</span><span>{world.seed}</span></div>
      </div>
      <div className="world-card-content"><div className="world-card-title-line"><span className="world-sigil">{world.icon || '◒'}</span><div><h3>{world.name}</h3><small>{world.lastPlayed}</small></div><button className="world-launch-icon" aria-label={`Play ${world.name}`} onClick={onLaunch}><Play size={13} fill="currentColor" /></button></div><div className="world-card-facts"><span><Blocks size={12} /> {world.version}</span><span><Clock3 size={12} /> {world.playtime}</span><span className="world-card-status"><span /> SAVED</span></div><button className="world-play-button" onClick={onLaunch}><Play size={13} fill="currentColor" /> {nativeLibrary ? 'Launch profile' : 'Enter world'} <ArrowRight size={14} /></button></div>
    </article>
  );
}

function ModsPage({ runtime, mods, installations, activeInstallation, onSelectInstallation, onToggle, notify }) {
  const [category, setCategory] = useState('All mods');
  const [query, setQuery] = useState('');
  const filteredMods = mods.filter((mod) => (category === 'All mods' || mod.category === category) && `${mod.name} ${mod.description} ${mod.maker}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="subpage page-enter">
      <PageHeading eyebrow="MAKE IT YOURS" title="Mods & packs" description={runtime?.desktopAvailable ? 'Browse the curated library preview. Downloading mods and importing packs are not connected yet.' : 'Preview a hand-picked set of community favourites for your local profile.'} action={<button className="button-secondary" disabled={Boolean(runtime?.desktopAvailable)} onClick={() => notify('Modpack import is not available in this build yet.', 'neutral')}><Download size={15} /> Import a pack</button>} />
      <div className="mods-profile-banner"><div className="mods-profile-icon"><Puzzle size={19} /></div><div className="mods-profile-copy"><span>MODS APPLY TO THIS PROFILE</span><strong>{activeInstallation?.name || 'No profile selected'}</strong><small>{activeInstallation?.loader || 'Vanilla'} · Minecraft {activeInstallation?.version || '1.21.4'}</small></div><label className="mods-profile-picker"><span>CHANGE PROFILE</span><select value={activeInstallation?.id || ''} onChange={(event) => onSelectInstallation(event.target.value)}><option value={activeInstallation?.id || ''}>{activeInstallation?.name || 'Select profile'}</option>{installations.filter((item) => item.id !== activeInstallation?.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><ChevronDown size={14} /></label></div>
      <div className="mod-catalog-toolbar"><div className="filter-tabs mod-filter-tabs">{modCategories.map((item) => <button key={item} className={category === item ? 'is-active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div><label className="inline-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search mods" /></label></div>
      <div className="mod-grid">{filteredMods.map((mod) => <ModCard key={mod.id} mod={mod} actionsEnabled={!runtime?.desktopAvailable} onToggle={() => onToggle(mod.id)} onInfo={() => notify(`${mod.name} · ${mod.category} · ${mod.version}`, 'neutral')} />)}</div>
      <div className="mod-library-note"><span className="mod-note-mark"><ShieldCheck size={16} /></span><span><strong>Only install what you trust.</strong> Mods are community-made and can change your game files. Always check compatibility before adding a new one.</span><button onClick={() => notify('We’ll show compatibility and safety details when a mod is selected.', 'neutral')}>Safety guide <ArrowUpRight size={12} /></button></div>
    </div>
  );
}

function ModCard({ mod, actionsEnabled, onToggle, onInfo }) {
  return (
    <article className="mod-card">
      <div className="mod-card-top"><span className={cx('mod-logo', `tone-${mod.tone}`)}>{mod.mark}</span><span className="mod-category-tag">{mod.category}</span><button className="mod-options" aria-label={`More about ${mod.name}`} onClick={onInfo}><MoreHorizontal size={17} /></button></div>
      <h3>{mod.name}</h3><p>{mod.description}</p>
      <div className="mod-card-meta"><span>by <strong>{mod.maker}</strong></span><span className="mod-version">{mod.version}</span></div>
      <button disabled={!actionsEnabled} className={cx('mod-install-button', mod.installed && 'is-installed')} onClick={onToggle}>{!actionsEnabled ? <><Monitor size={14} /> Downloads not connected</> : mod.installed ? <><Check size={14} /> Added to preview profile</> : <><Plus size={14} /> Add to preview profile</>}</button>
    </article>
  );
}

function ServersPage({ servers, onAdd, onEdit, onDelete, onJoin, notify }) {
  const [filter, setFilter] = useState('All servers');
  const [query, setQuery] = useState('');
  const [sortByName, setSortByName] = useState(false);
  const matchingServers = servers.filter((server) => (filter === 'All servers' || server.status === 'Online') && `${server.name} ${server.address} ${server.version}`.toLowerCase().includes(query.toLowerCase()));
  const filtered = sortByName ? [...matchingServers].sort((a, b) => a.name.localeCompare(b.name)) : matchingServers;
  return (
    <div className="subpage page-enter">
      <PageHeading eyebrow="PLAY TOGETHER" title="Servers" description="Your favourite places to play, ready when your friends are." action={<button className="button-primary" onClick={onAdd}><Plus size={16} /> Add a server</button>} />
      <section className="server-feature-banner"><div className="server-feature-orbit orbit-one" /><div className="server-feature-orbit orbit-two" /><span className="server-feature-icon"><Radio size={21} /></span><div><div className="server-feature-kicker"><span /> YOUR MULTIPLAYER HUB</div><h2>Good games are better <em>together.</em></h2><p>Save your community servers here and hop in whenever you like.</p></div><div className="server-feature-stat"><strong>{servers.length.toString().padStart(2, '0')}</strong><span>SAVED SERVERS</span></div></section>
      <div className="server-toolbar"><div className="filter-tabs"><button className={filter === 'All servers' ? 'is-active' : ''} onClick={() => setFilter('All servers')}>All servers<span>{servers.length}</span></button><button className={filter === 'Online' ? 'is-active' : ''} onClick={() => setFilter('Online')}>Online<span>{servers.filter((s) => s.status === 'Online').length}</span></button></div><div className="server-toolbar-right"><label className="inline-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search servers" /></label><button className="text-link" onClick={() => setSortByName((value) => !value)}><Filter size={14} /> {sortByName ? 'Custom order' : 'Sort A–Z'}</button></div></div>
      <div className="server-list">{filtered.map((server) => <ServerRow key={server.id} server={server} onEdit={() => onEdit(server)} onDelete={() => onDelete(server.id)} onJoin={() => onJoin(server)} />)}</div>
      {filtered.length === 0 && <EmptyState title="No servers found" text="Try another name, or add a server to your list." action="Add a server" onClick={onAdd} />}
      <div className="server-security-note"><ShieldCheck size={15} /><span>Only join servers you trust. Server addresses are saved locally to this device.</span><button onClick={() => notify('Server list and addresses are stored locally in this preview.', 'neutral')}>Learn more <ArrowUpRight size={12} /></button></div>
    </div>
  );
}

function ServerRow({ server, onEdit, onDelete, onJoin }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <article className="server-row">
      <div className={cx('server-icon', `server-${server.color || 'green'}`)}>{server.icon}</div>
      <div className="server-main-info"><h3>{server.name}</h3><span>{server.address}</span></div>
      <div className="server-info-cell"><span className="server-cell-label">VERSION</span><strong>{server.version}</strong></div>
      <div className="server-info-cell"><span className="server-cell-label">PLAYERS</span><strong>{server.players}</strong></div>
      <div className="server-status-cell"><span className={cx('server-status-dot', server.status === 'Online' ? 'online' : 'offline')} />{server.status}</div>
      <div className="server-ping"><Wifi size={14} /> {server.ping}</div>
      <div className="server-row-actions"><button className="server-join-button" onClick={onJoin}><Play size={12} fill="currentColor" /> Join</button><div className="card-menu-wrap"><button className="server-menu-button" aria-label={`Options for ${server.name}`} onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={17} /></button>{menuOpen && <div className="mini-menu"><button onClick={() => { onEdit(); setMenuOpen(false); }}><Pencil size={14} /> Edit server</button><button className="danger-menu-item" onClick={() => { onDelete(); setMenuOpen(false); }}><Trash2 size={14} /> Remove server</button></div>}</div></div>
    </article>
  );
}

function NewsPage({ onRead }) {
  const articles = [
    { id: 'pale-garden', category: 'GAME DROP', date: 'NOV 18, 2026', title: 'A little more wild in the Overworld.', description: 'Explore the quiet beauty of the Pale Garden, meet the creaking, and bring a new kind of atmosphere home.', tag: '1.21.4', scene: 'forest' },
    { id: 'launcher-notes', category: 'LAUNCHER NOTES', date: 'NOV 12, 2026', title: 'Smoother launches, fewer clicks.', description: 'This update makes profile switching quicker and gives your library a little more room to breathe.', tag: 'ZK 0.9.4', scene: 'coast' },
    { id: 'fabric-release', category: 'COMMUNITY', date: 'OCT 30, 2026', title: 'Build a profile that feels like yours.', description: 'A few of our favourite quality-of-life additions for your next Fabric playthrough.', tag: 'MOD SPOTLIGHT', scene: 'cave' },
  ];
  return (
    <div className="subpage news-page page-enter">
      <PageHeading eyebrow="FROM THE OVERWORLD" title="News & updates" description="Fresh from the community, the game, and your launcher." action={<button className="button-secondary" onClick={() => onRead({ title: 'Release notes', category: 'LAUNCHER NOTES', description: 'See what’s new in ZK Launcher 0.9.4: quicker profile switching, clearer mod compatibility, and a refreshed library experience.', tag: 'ZK 0.9.4' })}><FileText size={15} /> Release notes</button>} />
      <div className="news-page-feature"><div className="news-page-feature-art"><img src={assetUrl("images/mosslight-valley.svg")} alt="Blocky forest landscape at golden hour" /><span className="feature-art-shade" /><span className="feature-art-orbit" /><span className="feature-art-label">THE OVERWORLD <i>·</i> VOL. 04</span></div><div className="news-page-feature-copy"><div className="news-article-meta"><span>GAME DROP</span><i /> NOVEMBER 18, 2026 <span className="news-version-tag">1.21.4</span></div><h2>A quieter corner<br />of the <em>Overworld.</em></h2><p>Step into the Pale Garden: a place where the trees are still, the air is hushed, and something might be watching from between the branches.</p><button className="button-primary" onClick={() => onRead(articles[0])}>Explore the update <ArrowRight size={15} /></button><div className="news-feature-note"><span><Sparkles size={13} /> A new place to call home</span><span>04 <i>/</i> 08</span></div></div></div>
      <div className="news-section-heading"><div><span className="section-eyebrow">THE LATEST</span><h3>More from the feed</h3></div><button className="text-link" onClick={() => onRead({ title: 'You’re all caught up.', category: 'THE FEED', description: 'You’re reading the latest stories from your launcher. Check back soon for fresh news from the Overworld and the ZK team.', tag: 'UPDATED TODAY' })}>View all updates <ArrowRight size={14} /></button></div>
      <div className="article-grid">{articles.slice(1).map((article) => <ArticleCard key={article.id} article={article} onRead={() => onRead(article)} />)}</div>
    </div>
  );
}

function ArticleCard({ article, onRead }) {
  return (
    <article className="article-card"><div className={cx('article-card-art', `scene-${article.scene}`)}><span className="article-art-sun" /><span className="article-art-mountains" /><span className="article-card-tag">{article.tag}</span></div><div className="article-card-body"><div className="news-article-meta"><span>{article.category}</span><i /> {article.date}</div><h3>{article.title}</h3><p>{article.description}</p><button className="text-link" onClick={onRead}>Read story <ArrowRight size={14} /></button></div></article>
  );
}

function SettingsPage({ settings, runtime, updateSetting, notify, onOpenGameFolder }) {
  return (
    <div className="subpage settings-page page-enter">
      <PageHeading eyebrow="MAKE YOURSELF AT HOME" title="Settings" description="A few thoughtful tweaks to make your launcher feel right." action={<span className="settings-saved"><span /> SAVED AUTOMATICALLY</span>} />
      <div className="settings-layout">
        <nav className="settings-anchor-nav"><span>YOUR PREFERENCES</span><a href="#appearance"><Moon size={15} /> Appearance</a><a href="#game"><Gamepad2 size={15} /> Game settings</a><a href="#launcher"><Monitor size={15} /> Launcher</a><a href="#about"><InfoIcon /> About & support</a></nav>
        <div className="settings-sections">
          <section className="settings-card" id="appearance"><div className="settings-card-head"><span className="settings-section-icon"><Moon size={16} /></span><div><h3>Appearance</h3><p>Make your launcher feel like your space.</p></div></div><div className="settings-option-row"><div><strong>Color theme</strong><small>Choose the look that feels right.</small></div><div className="theme-switcher"><button className={settings.theme === 'dark' ? 'is-active' : ''} onClick={() => updateSetting('theme', 'dark')}><Moon size={14} /> Dark</button><button className={settings.theme === 'light' ? 'is-active' : ''} onClick={() => updateSetting('theme', 'light')}><Sparkles size={14} /> Light</button></div></div><div className="settings-option-row"><div><strong>Launcher updates</strong><small>Choose how soon you’d like new features.</small></div><select className="settings-select" value={settings.channel} onChange={(event) => updateSetting('channel', event.target.value)}><option>Stable</option><option>Preview</option></select></div></section>
          <section className="settings-card" id="game"><div className="settings-card-head"><span className="settings-section-icon"><Gamepad2 size={16} /></span><div><h3>Game settings</h3><p>Balance performance with what your setup needs.</p></div></div><div className="settings-option-row settings-memory-row"><div><strong>Default memory allocation</strong><small>Suggested RAM for each new game profile.</small></div><div className="memory-setting"><strong>{settings.memory} <small>GB</small></strong><input aria-label="Memory allocation in gigabytes" type="range" min="2" max="12" step="1" value={settings.memory} onChange={(event) => updateSetting('memory', Number(event.target.value))} /><div><span>2 GB</span><span>12 GB</span></div></div></div><div className="settings-option-row"><div><strong>Game resolution</strong><small>Used when starting a new game session.</small></div><select className="settings-select" value={settings.resolution} onChange={(event) => updateSetting('resolution', event.target.value)}><option>1920 × 1080</option><option>1600 × 900</option><option>1366 × 768</option><option>1280 × 720</option><option>Fullscreen</option></select></div><ToggleSetting title="Keep launcher open" description="Leave the launcher open while the game is running." checked={settings.keepOpen} onChange={(value) => updateSetting('keepOpen', value)} /></section>
          <section className="settings-card" id="launcher"><div className="settings-card-head"><span className="settings-section-icon"><Monitor size={16} /></span><div><h3>Launcher</h3><p>Set how ZK Launcher behaves on your device.</p></div></div><ToggleSetting title="Open at startup" description="Open ZK Launcher when you sign in to your computer." checked={settings.launchAtStartup} onChange={(value) => updateSetting('launchAtStartup', value)} /><ToggleSetting title="Close launcher when game starts" description="Keep your desktop a little tidier while you play." checked={settings.closeOnLaunch} onChange={(value) => updateSetting('closeOnLaunch', value)} /></section>
          <section className="settings-card settings-about-card" id="about"><div className="settings-card-head"><span className="settings-section-icon"><CircleHelp size={16} /></span><div><h3>About & support</h3><p>A little more about this launcher.</p></div></div><div className="about-version-row"><div className="about-brand-mark"><BrandMark /></div><div><strong>ZK Launcher</strong><small>{runtime?.desktopAvailable ? `Desktop build ${runtime.version || '0.1.0'} · ${runtime.platform}` : 'Web app · 0.1.0 · Stable channel'}</small></div><span className="about-current"><CheckCircle2 size={14} /> {runtime?.desktopAvailable ? 'Connected' : 'Library ready'}</span></div><div className="about-links">{runtime?.desktopAvailable && <button onClick={onOpenGameFolder}>Open game folder <ArrowUpRight size={13} /></button>}<button onClick={() => notify(runtime?.desktopAvailable ? 'You’re using the latest local launcher build.' : 'This web build manages your library; the desktop app runs Java Edition.', 'neutral')}>Runtime details <ArrowUpRight size={13} /></button><button onClick={() => notify('Support resources will be added with the desktop release.', 'neutral')}>Get support <ArrowUpRight size={13} /></button><button onClick={() => notify('Your privacy preferences are saved on this device.', 'neutral')}>Privacy <ArrowUpRight size={13} /></button></div></section>
        </div>
      </div>
    </div>
  );
}

function InfoIcon() {
  return <CircleHelp size={15} />;
}

function ToggleSetting({ title, description, checked, onChange }) {
  return <div className="settings-option-row"><div><strong>{title}</strong><small>{description}</small></div><button className={cx('toggle-switch', checked && 'is-checked')} role="switch" aria-checked={checked} onClick={() => onChange(!checked)}><span /></button></div>;
}

function EmptyState({ title, text, action, onClick }) {
  return <div className="empty-state"><span className="empty-state-icon"><Blocks size={22} /></span><h3>{title}</h3><p>{text}</p>{action && <button className="button-secondary" onClick={onClick}><Plus size={14} /> {action}</button>}</div>;
}

function ModalLayer({ children, onClose }) {
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="modal-dialog" role="dialog" aria-modal="true">{children}</div></div>;
}

function ModalHeader({ eyebrow, title, description, onClose }) {
  return <div className="modal-header"><div><div className="eyebrow modal-eyebrow">{eyebrow}</div><h2>{title}</h2>{description && <p>{description}</p>}</div><button className="icon-button modal-close" onClick={onClose} aria-label="Close dialog"><X size={18} /></button></div>;
}

function InstallationForm({ item, defaultRam, versions, versionsLoading, versionsError, runtimeAvailable, onCancel, onSave }) {
  const [name, setName] = useState(item?.name || '');
  const [version, setVersion] = useState(item?.version || '1.21.4');
  const [loader, setLoader] = useState(item?.loader || 'Vanilla');
  const [ram, setRam] = useState(item?.ram || defaultRam || 4);
  const [error, setError] = useState('');
  const fallbackVersions = ['1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.1', '1.19.4'].map((id) => ({ id }));
  const versionOptions = versions.length ? versions : fallbackVersions;
  const submit = (event) => {
    event.preventDefault();
    if (!name.trim()) { setError('Give your installation a name first.'); return; }
    onSave({ id: item?.id || `profile-${Date.now()}`, name: name.trim(), version, loader, ram: Number(ram), mods: item?.mods || 0, updated: item ? 'Updated just now' : 'Created just now', color: item?.color || (loader === 'Fabric' ? 'blue' : loader === 'Forge' ? 'amber' : 'green') });
  };
  return <form onSubmit={submit}><ModalHeader eyebrow="PROFILE WORKSHOP" title={item ? 'Edit installation' : 'New installation'} description="Set up a clean profile for your next adventure." onClose={onCancel} /><div className="form-body"><label className="form-field"><span>PROFILE NAME</span><input autoFocus value={name} onChange={(event) => { setName(event.target.value); setError(''); }} placeholder="e.g. Vanilla survival" maxLength={40} /><small>Pick a name you’ll recognise in your library.</small></label><div className="form-row"><label className="form-field"><span>GAME VERSION</span><select value={version} onChange={(event) => setVersion(event.target.value)}>{!versionOptions.some((entry) => entry.id === version) && <option value={version}>{version}</option>}{versionOptions.map((entry) => <option key={entry.id} value={entry.id}>{entry.id}</option>)}</select><small>{versionsLoading ? 'Loading the official Minecraft release list…' : versionsError || (runtimeAvailable ? 'Official releases · game files download on first launch' : 'Popular releases · connect the desktop runtime to install')}</small></label><label className="form-field"><span>MOD LOADER</span><select value={loader} onChange={(event) => setLoader(event.target.value)}><option>Vanilla</option><option>Fabric</option><option>Forge</option><option>Quilt</option></select></label></div><div className="form-field ram-form-field"><div className="ram-field-heading"><span>MEMORY ALLOCATION</span><strong>{ram} <small>GB</small></strong></div><input type="range" min="2" max="12" step="1" value={ram} onChange={(event) => setRam(Number(event.target.value))} /><div className="ram-range-labels"><span>2 GB</span><span>12 GB</span></div><small>Recommended for most setups: 4–6 GB.</small></div>{error && <div className="form-error"><X size={13} /> {error}</div>}<div className="form-info-box"><ShieldCheck size={16} /><span>{runtimeAvailable ? 'Each profile gets its own game folder. Minecraft, loader files, and a matching Java runtime download automatically when needed.' : 'Profile settings are saved on this device. Install the desktop app to download game files and start Java Edition.'}</span></div></div><div className="modal-footer"><button type="button" className="button-quiet" onClick={onCancel}>Cancel</button><button type="submit" className="button-primary"><Check size={15} /> {item ? 'Save changes' : 'Create profile'}</button></div></form>;
}

function WorldForm({ item, onCancel, onSave }) {
  const [name, setName] = useState(item?.name || '');
  const [mode, setMode] = useState(item?.mode || 'Survival');
  const [version, setVersion] = useState(item?.version || '1.21.4');
  const [seed, setSeed] = useState(item?.seed || '');
  const [error, setError] = useState('');
  const submit = (event) => {
    event.preventDefault();
    if (!name.trim()) { setError('Give your world a name first.'); return; }
    onSave({ id: item?.id || `world-${Date.now()}`, name: name.trim(), mode, version, seed: seed.trim() || String(Math.floor(Math.random() * 900000000000)), lastPlayed: item?.lastPlayed || 'Just created', playtime: item?.playtime || '0.0 h', scene: item?.scene || ['forest', 'coast', 'cave'][Math.floor(Math.random() * 3)], icon: item?.icon || '◒' });
  };
  return <form onSubmit={submit}><ModalHeader eyebrow="A BRAND NEW PLACE" title={item ? 'Edit world' : 'Create a world'} description="Give it a name, choose a style, and make it yours." onClose={onCancel} /><div className="form-body"><label className="form-field"><span>WORLD NAME</span><input autoFocus value={name} onChange={(event) => { setName(event.target.value); setError(''); }} placeholder="e.g. The little valley" maxLength={40} /></label><div className="form-row"><label className="form-field"><span>GAME MODE</span><select value={mode} onChange={(event) => setMode(event.target.value)}><option>Survival</option><option>Creative</option><option>Hardcore</option><option>Adventure</option></select></label><label className="form-field"><span>GAME VERSION</span><select value={version} onChange={(event) => setVersion(event.target.value)}><option>1.21.4</option><option>1.21.3</option><option>1.20.1</option><option>1.19.4</option></select></label></div><label className="form-field"><span>WORLD SEED <em>OPTIONAL</em></span><input value={seed} onChange={(event) => setSeed(event.target.value)} placeholder="Leave blank for a random seed" /></label>{error && <div className="form-error"><X size={13} /> {error}</div>}<div className="form-info-box"><Sparkles size={16} /><span>World generation settings can be changed in-game at any time.</span></div></div><div className="modal-footer"><button type="button" className="button-quiet" onClick={onCancel}>Cancel</button><button type="submit" className="button-primary"><Plus size={15} /> {item ? 'Save world' : 'Create world'}</button></div></form>;
}

function ServerForm({ item, onCancel, onSave }) {
  const [name, setName] = useState(item?.name || '');
  const [address, setAddress] = useState(item?.address || '');
  const [version, setVersion] = useState(item?.version || '1.21.x');
  const [error, setError] = useState('');
  const submit = (event) => {
    event.preventDefault();
    if (!name.trim() || !address.trim()) { setError('Add both a server name and address.'); return; }
    onSave({ id: item?.id || `server-${Date.now()}`, name: name.trim(), address: address.trim().replace(/^https?:\/\//, '').replace(/\/$/, ''), version, status: item?.status || 'Not checked', players: item?.players || '—', ping: item?.ping || '—', icon: item?.icon || name.trim().slice(0, 1).toUpperCase(), color: item?.color || 'green' });
  };
  return <form onSubmit={submit}><ModalHeader eyebrow="YOUR MULTIPLAYER LIST" title={item ? 'Edit server' : 'Add a server'} description="Save a community address to find it again later." onClose={onCancel} /><div className="form-body"><label className="form-field"><span>SERVER NAME</span><input autoFocus value={name} onChange={(event) => { setName(event.target.value); setError(''); }} placeholder="e.g. Friends’ survival server" maxLength={40} /></label><label className="form-field"><span>SERVER ADDRESS</span><input value={address} onChange={(event) => { setAddress(event.target.value); setError(''); }} placeholder="play.example.net" /></label><label className="form-field"><span>GAME VERSION</span><select value={version} onChange={(event) => setVersion(event.target.value)}><option>1.21.x</option><option>1.20.x</option><option>1.19.x</option><option>Any version</option></select></label>{error && <div className="form-error"><X size={13} /> {error}</div>}<div className="form-info-box"><ShieldCheck size={16} /><span>Only add addresses from people or communities you trust.</span></div></div><div className="modal-footer"><button type="button" className="button-quiet" onClick={onCancel}>Cancel</button><button type="submit" className="button-primary"><Plus size={15} /> {item ? 'Save server' : 'Add server'}</button></div></form>;
}

function LaunchDialog({ modal, onClose, onNavigate, runtime, androidShell, account, authBusy, onSignIn, onLaunchGame, isLaunching, progress, launchError }) {
  const targetName = modal.server?.name ? `Join ${modal.server.name}` : modal.world?.name ? `Open “${modal.world.name}”` : 'Start Minecraft';
  const destination = modal.server
    ? `Minecraft will connect directly to ${modal.server.name}.`
    : modal.world
      ? `Minecraft will start with this profile. Choose ${modal.world.name} from Singleplayer to open that save.`
      : `Launch the ${modal.installation?.loader || 'Vanilla'} profile and download any missing files.`;
  const javaStatus = runtime?.java?.available
    ? `${runtime.java.label} detected`
    : runtime?.desktopAvailable ? 'A matching Java runtime installs automatically' : 'Desktop app required';
  const canLaunch = Boolean(runtime?.desktopAvailable && account && !isLaunching);
  const startGame = () => onLaunchGame({ installation: modal.installation, world: modal.world, server: modal.server });
  return <div className="launch-dialog"><ModalHeader eyebrow="READY WHEN YOU ARE" title="Launch Minecraft" description={destination} onClose={onClose} /><div className="launch-profile-summary"><div className="launch-profile-icon">{modal.server ? <Globe size={20} /> : <Blocks size={20} />}</div><div><strong>{modal.installation?.name || 'Minecraft profile'}</strong><small>Minecraft {modal.installation?.version || '1.21.4'} <i>·</i> {modal.installation?.loader || 'Vanilla'} <i>·</i> {modal.installation?.ram || 4} GB RAM</small></div><span className="launch-ready-pill"><span /> PROFILE READY</span></div>{modal.server && <div className="launch-server-address"><span>SERVER ADDRESS</span><strong>{modal.server.address}</strong></div>}<div className="launch-checklist"><div className="launch-check-row"><span className="launch-check-icon">{account ? <Check size={13} /> : <UserRound size={13} />}</span><span>Microsoft account</span><strong className={account ? '' : 'runtime-missing'}>{account ? account.name : runtime?.desktopAvailable ? 'SIGN IN REQUIRED' : 'DESKTOP ONLY'}</strong></div><div className="launch-check-row"><span className="launch-check-icon"><Download size={13} /></span><span>Minecraft files</span><strong>INSTALL ON FIRST LAUNCH</strong></div><div className="launch-check-row"><span className={cx('launch-check-icon', !runtime?.desktopAvailable && 'is-loading')}>{runtime?.desktopAvailable ? <Monitor size={13} /> : <LoaderCircle size={14} />}</span><span>Java game runtime</span><strong className={runtime?.desktopAvailable ? 'checking-text' : 'runtime-missing'}>{javaStatus.toUpperCase()}</strong></div></div>{isLaunching && <div className="launch-progress-card"><div><LoaderCircle size={15} /><span>{progress?.message || 'Preparing Minecraft…'}</span><strong>{Math.max(1, Math.min(99, progress?.percent || 1))}%</strong></div><div className="launch-progress-track"><span style={{ width: `${Math.max(1, Math.min(99, progress?.percent || 1))}%` }} /></div></div>}{launchError && <div className="form-error launch-error"><X size={14} /> <span>{launchError}</span></div>}<div className="launch-runtime-note"><span className="runtime-note-icon"><InfoIcon /></span><p>{runtime?.desktopAvailable ? 'Missing game files are downloaded from Mojang. If needed, a compatible Mojang Java runtime is installed locally before launch.' : androidShell ? 'This Android APK packages the launcher library UI only. Minecraft Java gameplay needs a separate Android runtime that is not bundled.' : 'The responsive web app can manage your launcher library on phones and tablets, but Java Edition itself needs the desktop runtime. The Android game runtime is not included in this web build.'}</p></div><div className="modal-footer launch-modal-footer"><button type="button" className="button-quiet" onClick={() => { onClose(); onNavigate('installations'); }}>View installation</button>{runtime?.desktopAvailable && !account ? <button type="button" className="button-primary" disabled={authBusy} onClick={onSignIn}><KeyRound size={14} /> {authBusy ? 'Opening sign-in…' : 'Sign in with Microsoft'}</button> : runtime?.desktopAvailable ? <button type="button" className="button-primary" disabled={!canLaunch} onClick={startGame}>{isLaunching ? <LoaderCircle size={14} className="spin" /> : <Play size={14} fill="currentColor" />} {isLaunching ? 'Preparing game…' : targetName}</button> : <button type="button" className="button-primary" onClick={onClose}><Check size={14} /> Got it</button>}</div></div>;
}

function HelpDialog({ onClose, onNavigate }) {
  return <div><ModalHeader eyebrow="HERE FOR THE LITTLE THINGS" title="How can we help?" description="A few quick answers to keep your next session simple." onClose={onClose} /><div className="help-options"><button onClick={() => { onClose(); onNavigate('installations'); }}><span><Layers size={17} /></span><div><strong>Manage an installation</strong><small>Versions, loaders, and memory allocation</small></div><ChevronRight size={15} /></button><button onClick={() => { onClose(); onNavigate('mods'); }}><span><Puzzle size={17} /></span><div><strong>Understand mod profiles</strong><small>Keep mods safe and compatible</small></div><ChevronRight size={15} /></button><button onClick={() => { onClose(); onNavigate('settings'); }}><span><Settings2 size={17} /></span><div><strong>Launcher settings</strong><small>Appearance, memory, and updates</small></div><ChevronRight size={15} /></button></div><div className="help-contact-note"><CircleHelp size={15} /> Support links will be available in the desktop release.</div><div className="modal-footer"><button type="button" className="button-primary" onClick={onClose}>Got it</button></div></div>;
}

function ArticleDialog({ article, onClose }) {
  return <div className="article-dialog"><div className="article-dialog-art"><img src={assetUrl("images/mosslight-valley.svg")} alt="" /><span /></div><div className="article-dialog-content"><ModalHeader eyebrow={article.category || 'FROM THE OVERWORLD'} title={article.title} description={article.description} onClose={onClose} /><div className="article-dialog-detail"><span className="news-version-tag">{article.tag || 'ZK LAUNCHER'}</span><p>Every world has a story. This update adds more little moments, details, and ways to make your own corner of the Overworld feel like home.</p><p>Open your installations to choose a compatible profile, or explore the latest community additions in your library.</p></div><div className="modal-footer"><button type="button" className="button-quiet" onClick={onClose}>Close story</button><button type="button" className="button-primary" onClick={onClose}>Sounds good <Check size={14} /></button></div></div></div>;
}

function GlobalSearch({ items, onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  useEffect(() => inputRef.current?.focus(), []);
  const resultItems = items.filter((item) => `${item.title} ${item.detail}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 9);
  useEffect(() => setSelectedIndex(0), [query]);
  useEffect(() => {
    const handleKeys = (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setSelectedIndex((current) => Math.min(current + 1, Math.max(resultItems.length - 1, 0)));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setSelectedIndex((current) => Math.max(current - 1, 0));
      } else if (event.key === 'Enter' && resultItems[selectedIndex]) {
        event.preventDefault();
        onSelect(resultItems[selectedIndex]);
      }
    };
    window.addEventListener('keydown', handleKeys);
    return () => window.removeEventListener('keydown', handleKeys);
  }, [onSelect, resultItems, selectedIndex]);
  return <div className="search-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="command-palette"><div className="command-search-line"><Search size={19} /><input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search worlds, versions, mods..." /><kbd>ESC</kbd></div><div className="command-results-label">{query ? `${resultItems.length} RESULTS` : 'QUICK ACCESS'}</div><div className="command-results">{resultItems.length ? resultItems.map((item, index) => { const Icon = item.icon; return <button key={`${item.type}-${item.id}`} className={selectedIndex === index ? 'is-keyboard-selected' : ''} onMouseEnter={() => setSelectedIndex(index)} onClick={() => onSelect(item)}><span className="command-result-icon"><Icon size={16} /></span><span><strong>{item.title}</strong><small>{item.detail}</small></span><span className="command-result-type">{item.type}</span><ArrowUpRight size={14} className="command-result-arrow" /></button>; }) : <div className="command-no-results"><Search size={19} /><strong>No matches yet</strong><span>Try a different name or keyword.</span></div>}</div><div className="command-palette-footer"><span><kbd>↑</kbd><kbd>↓</kbd> to navigate</span><span><kbd>↵</kbd> to select</span><span><kbd>esc</kbd> to close</span></div></div></div>;
}

function Toast({ toast, onClose }) {
  const Icon = toast.tone === 'warning' ? CircleHelp : toast.tone === 'neutral' ? Sparkles : CheckCircle2;
  return <div className={cx('toast', `toast-${toast.tone}`)} role="status"><span className="toast-icon"><Icon size={16} /></span><span>{toast.message}</span><button aria-label="Dismiss message" onClick={onClose}><X size={14} /></button></div>;
}

function main() {}

export default App;
