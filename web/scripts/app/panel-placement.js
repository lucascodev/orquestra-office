import { alertPlacement, insetsAroundPanels } from "../domain/camera/frame-insets.js";

const LOWERED_ALERT_GAP_PX = 8;
const NOTICE_GAP_PX = 8;
const DOCKED_PANELS = {
  left: [".hq-agents", ".hq-legend"],
  right: [".hq-drawer", ".hq-away"],
  top: [".hq-capsule", ".hq-search-button", ".hq-alert", ".hq-accounts"],
  bottom: [".hq-dock", ".hq-camera"],
};
// On a phone only the top bar and the request card stay over the map; the drawer and the open sheet cover it whole.
const PHONE_DOCKED_PANELS = {
  top: [".hq-capsule"],
  bottom: [".hq-alert", ".hq-sheet-toggle"],
};
const FLOATING_PANELS = ".hq-panel, .hq-alert, .hq-sheet-panel";

/** Places the alert and the notice between the other panels, and tells the map where it is free to frame. */
export function createPanelPlacement({ hud, headquarters, phoneQuery, isUnpaired }) {
  const alertElement = hud.querySelector('[data-slot="alert"]');
  const notice = hud.querySelector('[data-slot="notice"]');

  function visibleRectsOf(selectors) {
    return selectors.map((selector) => hud.querySelector(selector))
      .filter((element) => element && !element.hidden && element.offsetParent !== null)
      .map((element) => element.getBoundingClientRect());
  }

  // Placed from the brand and the accounts alone, which never move with it, so this never flips back and forth.
  // On a phone the style sheet keeps it as a card at the bottom.
  function placeAlert() {
    if (alertElement.hidden) return;
    if (phoneQuery.matches) {
      Object.assign(alertElement.style, { top: "", left: "", width: "", translate: "" });
      return;
    }
    const [capsule = null] = visibleRectsOf([".hq-capsule"]);
    const [besideAccounts = null] = visibleRectsOf([".hq-accounts"]);
    const accounts = besideAccounts && capsule && besideAccounts.top < capsule.bottom ? besideAccounts : null;
    const placement = alertPlacement({ viewportWidth: hud.clientWidth, left: capsule, right: accounts });
    const rowBottom = Math.max(capsule?.bottom ?? 0, accounts?.bottom ?? 0);
    Object.assign(alertElement.style, placement.isLowered
      ? { top: `${rowBottom + LOWERED_ALERT_GAP_PX}px`, left: "", width: "", translate: "" }
      : { top: "", left: `${placement.left}px`, width: `${placement.width}px`, translate: "none" });
  }

  // Both live at the top centre; under a request the notice moves below it instead of hiding behind it.
  function placeNotice() {
    const isUnderAlert = !notice.hidden && !alertElement.hidden && !phoneQuery.matches && !isUnpaired();
    const alertBottom = alertElement.getBoundingClientRect().bottom - hud.getBoundingClientRect().top;
    notice.style.top = isUnderAlert ? `${alertBottom + NOTICE_GAP_PX}px` : "";
  }

  function fitMap() {
    placeAlert();
    placeNotice();
    if (!headquarters) return;
    const stage = headquarters.element.getBoundingClientRect();
    const panels = phoneQuery.matches ? PHONE_DOCKED_PANELS : DOCKED_PANELS;
    const docked = Object.fromEntries(Object.entries(panels).map(([edge, selectors]) => [edge, visibleRectsOf(selectors)]));
    headquarters.setFrameInsets(insetsAroundPanels({ width: stage.width, height: stage.height }, docked));
  }

  const panelWatcher = new ResizeObserver(fitMap);
  for (const element of [hud, ...hud.querySelectorAll(FLOATING_PANELS)]) panelWatcher.observe(element);

  return { fitMap, placeNotice };
}
