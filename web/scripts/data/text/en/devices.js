// The phrases with {command} are drawn as HTML, with the command in a code element.
export const DEVICES_TEXT = {
  unknownBrowser: "Browser",
  deviceLabel: "{browser} on {system}",
  leave: "Sign out here",
  revoke: "Revoke",
  current: "this device",
  used: "used {when}",
  loadFailed: "Could not load the devices.",
  unpaired: {
    title: "This browser is not paired",
    secretMissing: "The collector did not find the office secret. Run {command} on this machine and restart the collector (with Docker, {restart}).",
    runHere: "To open the office already paired, run this in this machine's terminal, in the office folder:",
    otherBrowser: "It opens the default browser. If you use another one, copy the address the command shows.",
    otherDevice: "Open the office on the computer, click {devices} and then {pair}. Scan the QR code with this device or open the link shown there.",
    devices: "Devices",
    pair: "Pair device",
  },
  code: {
    failed: "Could not create a code right now. Wait for the open codes to expire (2 minutes) and try again.",
    qr: "QR code to pair another device",
    instructions: "Scan the QR code with the other device or open this link on it:",
    validity: "Valid until {time}, once only. The device has to be on the same network.",
  },
};

export const SECURITY_TEXT = {
  secretMissing: "The collector did not find the office secret: decisions go back to the terminal. Run {command} and restart the collector.",
  legacyHooks: "There are hooks from an old version on this computer, and the office ignores what they send. Run {command} (and {codexCommand}, if you use Codex).",
};
