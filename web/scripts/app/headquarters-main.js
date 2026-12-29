import { deviceLabelOf } from "../domain/office/device-label.js";
import { agentKeyOfSession } from "../domain/office/live-sessions.js";
import { isLoopbackHost } from "../domain/office/loopback-host.js";
import { createDemoBackend } from "../infra/backends/demo-backend.js";
import { createLiveBackend } from "../infra/backends/live-backend.js";
import { createHeadquartersRenderer } from "../three/scene/headquarters-renderer.js";
import { DESKTOP_SIZE, paintDesktop } from "../view/office/desktop-painter.js";
import { describeStatus } from "../view/office/status-display.js";
import { createDataSource } from "./data-source.js";
import { createDevicesDialog } from "./devices-dialog.js";
import { createLibraryDialog } from "./library-dialog.js";
import { createMemoryScreen } from "./memory-screen.js";
import { createNoticesDialog } from "./notices-dialog.js";
import { createPluginsDialog } from "./plugins-dialog.js";
import { createFrameMeter } from "./frame-meter.js";
import { createHeadquartersPage } from "./headquarters-page.js";
import { createNewSessionDialog } from "./new-session-dialog.js";
import { reloadOnPairingLink, takePairingCode } from "./pairing-code.js";
import { createShortcutsDialog } from "./shortcuts-dialog.js";
import { createToolboxDialog } from "./toolbox-dialog.js";

const MODE_PARAM = "modo";
const DEMO_MODE = "demo";
const SCENE_PARAM = "cena";
const MEASURE_PARAM = "medir";
const MEASURE_ON = "1";
const NO_WEBGL = "Este navegador não conseguiu abrir a cena 3D da Sede.";

const pairingCode = takePairingCode();
reloadOnPairingLink();
const params = new URLSearchParams(window.location.search);

const office = document.getElementById("office");
const hud = document.querySelector(".hq-hud");
const isMeasuring = params.get(MEASURE_PARAM) === MEASURE_ON;
const showStats = isMeasuring ? createFrameMeter(office) : () => {};
const headquarters = createHeadquartersRenderer({
  onFrame: showStats, describeStatus, isMeasuring,
  clockNow: () => page.clockNow(),
  computerScreens: { paintDesktop, desktopSize: DESKTOP_SIZE, desktopOf: (key) => page.desktopOf(key), onLook: (keys) => page.lookAtScreens(keys) },
  onPick: (key) => page.openAgentFromMap(key),
  onPickIsland: (projectKey) => page.openIslandFromMap(projectKey),
  onPickServer: (projectKey) => page.openServerFromMap(projectKey),
  onPickBookcase: (projectKey) => page.openBookcaseFromMap(projectKey),
  onFollowChange: (key) => page.showFollowing(key),
  onHover: (key) => page.pointAtAgent(key),
  onManualMove: () => page.cameraMovedByHand(),
  onView: (view) => page.showView(view),
});
if (headquarters) office.prepend(headquarters.element);
else office.textContent = NO_WEBGL;

const source = createDataSource((state) => page.receive(state));
const newSessionDialog = createNewSessionDialog({
  dialog: document.getElementById("new-session"),
  control: source,
  hasAgent: (agentKey) => page.hasAgent(agentKey),
  onSeeAgent: (agentKey) => page.openAgentFromMap(agentKey),
  onOpened: (session) => page.awaitAgent(agentKeyOfSession(session)),
});
const devicesDialog = createDevicesDialog({ dialog: document.getElementById("devices"), control: source });
// The memory and plugins screens announce through the page, which exists only once they are built: page is read when they speak.
const announce = (text) => page.announce(text);
const memoryScreen = createMemoryScreen({ dialog: document.getElementById("memory"), control: source, announce, officeProjects: () => page.officeProjects() });
const toolboxDialog = createToolboxDialog({ dialog: document.getElementById("toolbox"), control: source });
const pluginsDialog = createPluginsDialog({
  dialog: document.getElementById("plugins"), control: source, announce, onSeeContents: (pluginName) => toolboxDialog.show(null, { pluginName }),
});
const libraryDialog = createLibraryDialog({ dialog: document.getElementById("library"), control: source });
const shortcutsDialog = createShortcutsDialog({ dialog: document.getElementById("shortcuts") });
const noticesDialog = createNoticesDialog({ dialog: document.getElementById("notices") });
const page = createHeadquartersPage({ hud, headquarters, source, newSessionDialog, devicesDialog, memoryScreen, pluginsDialog, toolboxDialog, libraryDialog, noticesDialog, shortcutsDialog, isOnThisMachine: isLoopbackHost(window.location.hostname) });

const demo = () => createDemoBackend({ scene: params.get(SCENE_PARAM), keepsAsking: true });
const live = () => createLiveBackend({ pairingCode, deviceLabel: deviceLabelOf(navigator.userAgent) });
source.start(params.get(MODE_PARAM) === DEMO_MODE ? [demo()] : [live(), demo()]);
