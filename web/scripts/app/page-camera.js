import { KEY_ZOOM_FACTOR } from "../domain/camera/camera-commands.js";
import { areaBounds, projectBounds } from "../domain/camera/frame-target.js";
import { followingStoppedText, renderCameraControls, renderFollowing } from "../view/hud/camera-controls-view.js";
import { createMinimap } from "./minimap.js";

/** The camera's panel, with its buttons, the minimap and who it follows, and the framing of a room. */
export function createPageCamera({ panel, headquarters, layoutNow, announce, onWhole, onShortcuts }) {
  panel.innerHTML = renderCameraControls();
  const following = panel.querySelector('[data-slot="following"]');
  const minimap = createMinimap({ canvas: panel.querySelector("[data-minimap]"), onPick: (point) => headquarters?.centerOn(point) });
  let followedName = null;

  const actions = {
    in: () => headquarters?.zoomAtCenter(KEY_ZOOM_FACTOR),
    out: () => headquarters?.zoomAtCenter(1 / KEY_ZOOM_FACTOR),
    whole: onWhole,
    unfollow: () => headquarters?.stopFollowing(),
    shortcuts: onShortcuts,
  };

  function frameRoom(room) {
    if (!headquarters) return;
    if (room.kind === "whole") headquarters.frameWhole();
    if (room.kind === "project") headquarters.frame(projectBounds(layoutNow(), room.id));
    if (room.kind === "area") headquarters.frame(areaBounds(layoutNow(), room.id));
  }

  // Says who the camera follows next to its buttons, and out loud when it stops, since a drag or a room button ends it.
  function showFollowing(name) {
    if (name === followedName) return;
    if (!name && followedName) announce(followingStoppedText(followedName));
    followedName = name;
    const hadFocus = following.contains(document.activeElement);
    following.innerHTML = name ? renderFollowing(name) : "";
    following.hidden = !name;
    if (hadFocus) headquarters?.element.focus();
  }

  panel.addEventListener("click", (event) => {
    const button = event.target.closest("[data-camera]");
    if (button) actions[button.dataset.camera]?.();
  });

  return { frameRoom, showFollowing, showView: minimap.draw };
}
