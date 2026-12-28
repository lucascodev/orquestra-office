const PARTS_KEPT = 3;
const PARTS_WORTH_CUTTING = 5;
const LONG_PATH = new RegExp(String.raw`(?<=^|[\s"'=(:])(?:[A-Za-z]:|~)?(?:[\\/][\w.@+*-]+){${PARTS_WORTH_CUTTING},}`, "gm");

// A whole machine path says where a folder is and hides what matters, its end: "C:/a/b/c/d/e/f" reads "…/d/e/f".
export const shortPaths = (text) => String(text ?? "").replace(LONG_PATH, (path) => `…/${path.split(/[\\/]/).slice(-PARTS_KEPT).join("/")}`);
