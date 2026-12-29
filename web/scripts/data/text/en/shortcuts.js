export const SHORTCUT_TEXT = {
  groups: [
    {
      title: "Anywhere on the page",
      keys: [
        [["P"], "go to the request that waits for you, without deciding anything"],
        [["F"], "follow with the camera the agent under the mouse or the one in the open sheet; again, stop following"],
        [["T"], "open the agent's sheet and write to it"],
        [["?"], "open this list"],
        [["Ctrl", "K"], "search for an agent, room or action"],
        [["Esc"], "close whatever is open"],
      ],
    },
    {
      title: "With the focus on the map",
      keys: [
        [["←", "↑", "→", "↓"], "move"],
        [["+", "−"], "zoom in and out"],
        [["0"], "frame the whole Sede"],
        [["Esc"], "stop following"],
      ],
    },
    {
      title: "With the focus on the request",
      keys: [
        [["A"], "allow (a plan is approved only by its button)"],
        [["N"], "deny"],
      ],
    },
    {
      title: "With the mouse on the map",
      keys: [
        [["Hover an agent"], "see what it is doing now"],
        [["Click"], "open the sheet of the agent or room"],
        [["Double-click"], "follow the agent or frame the room"],
      ],
    },
  ],
  noRequest: "No request waiting for you.",
};
