const UNSUPPORTED = "unsupported";

// Browsers offer notifications only on https and localhost, so a phone on the local network has none.
const isSupported = () => window.isSecureContext && "Notification" in window;

export const notificationPermission = () => (isSupported() ? Notification.permission : UNSUPPORTED);

export const askNotificationPermission = async () => (isSupported() ? Notification.requestPermission() : UNSUPPORTED);

/** Silent, because the office has its own sound and it is off until asked for. A newer notice with the same tag replaces the old one. */
export function showNotification({ title, body, tag }, onClick) {
  if (notificationPermission() !== "granted") return false;
  let notification;
  try {
    notification = new Notification(title, { body, tag, silent: true });
  } catch {
    // Chrome on Android has the API but only lets a service worker use it, and tells so by throwing here.
    return false;
  }
  notification.addEventListener("click", () => {
    window.focus();
    notification.close();
    onClick();
  });
  return true;
}
