import { DESKTOP_TEXT } from "../../data/text/pt-br/agent-desktop.js";
import { pageNameOf } from "../../domain/desktop/browser-visit.js";
import { hashOf, rng } from "../../domain/shared/seeded-random.js";

/** Everything is drawn on a screen of this size; whoever paints it scales the canvas. */
export const DESKTOP_SIZE = { width: 640, height: 370 };

const MONO = "Consolas, 'DejaVu Sans Mono', Menlo, monospace";
const SANS = "'Segoe UI', Ubuntu, Cantarell, sans-serif";
const BAR = 24;
const DOCK = 40;
const TITLE = 24;
const RADIUS = 8;
const TERMINAL_FONT = 16;
const TERMINAL_LINE = 21;
const ALONE = { x: DOCK + 12, y: BAR + 12, w: 576, h: 322 };
const UNDER = { x: DOCK + 8, y: 254, w: 450, h: 110 };
const FRONT = { x: 140, y: BAR + 8, w: 492, h: 262 };
const TYPING_SECONDS = 1.1;
const RESULT_EVERY_SECONDS = 0.35;
const SCROLL_AFTER_SECONDS = 4;
const SCROLL_SPEED = 14;
const RESULT_HEIGHT = 56;
const RESULTS = 9;
const PAGE_HEIGHT = 520;
const BLINK_SECONDS = 1.1;
const SPINNER = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const SPINS_PER_SECOND = 8;

const INK = "#e6e9f0";
const DIM = "#9aa4b8";
const PROMPT_USER = "#73d99a";
const PROMPT_FOLDER = "#7fb2ff";
const LINE_COLORS = { command: INK, output: DIM, good: "#7fd69a", bad: "#ff8089", failure: "#ff8089", tool: "#8bd5ff", asked: "#ffd479", reply: "#cfd6e4" };
const LINE_MARKS = { tool: "● ", failure: "✕ ", asked: "❯ ", reply: "", output: "", good: "", bad: "" };
// A command or an answer goes on in the next rows, as in a terminal; a line of output is cut, so it stays one per row.
const ROWS_OF_A_LINE = 3;
const WRAPPED = new Set(["command", "reply", "tool", "asked", "failure"]);
const DIFF = { add: { back: "#1f3d2b", mark: "+", ink: "#a9e7bd" }, del: { back: "#4a2429", mark: "-", ink: "#ffb3b8" }, same: { back: null, mark: " ", ink: INK } };
const KEYWORDS = /\b(?:const|let|var|function|return|import|export|from|if|else|for|while|class|new|async|await|def|public|private|type|interface|struct|fn|use)\b/g;
const DOCK_ICONS = ["#e95420", "#4a90e2", "#2c2c34", "#47b26b", "#f2b63c"];
const WINDOW_ICON = { browser: 1, editor: 3, reader: 3, checklist: 4 };
const TERMINAL_ICON = 2;

function rounded(ctx, { x, y, w, h }, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function write(ctx, text, x, y, { color = INK, size = 13, font = SANS, weight = "", align = "left", maxWidth = Infinity } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(fitted(ctx, text, maxWidth), x, y);
}

function fitted(ctx, text, maxWidth) {
  if (maxWidth === Infinity || ctx.measureText(text).width <= maxWidth) return text;
  let end = Math.min(text.length, Math.ceil(maxWidth / (ctx.measureText("i").width || 1)));
  while (end > 0 && ctx.measureText(`${text.slice(0, end)}…`).width > maxWidth) end -= 1;
  return `${text.slice(0, end)}…`;
}

function inside(ctx, { x, y, w, h }, paint) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  paint();
  ctx.restore();
}

function wallpaper(ctx, accent) {
  const { width, height } = DESKTOP_SIZE;
  const sky = ctx.createLinearGradient(0, 0, width, height);
  sky.addColorStop(0, "#3b1f4a");
  sky.addColorStop(0.55, "#7a2f55");
  sky.addColorStop(1, "#d8603f");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(width * 0.82, height * 1.05, height * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function topBar(ctx, { clock, title }) {
  const { width } = DESKTOP_SIZE;
  ctx.fillStyle = "#14141a";
  ctx.fillRect(0, 0, width, BAR);
  write(ctx, title, 12, 17, { weight: "600" });
  write(ctx, clock, width / 2, 17, { weight: "600", align: "center" });
  [4, 7, 10, 13].forEach((h, index) => rounded(ctx, { x: width - 66 + index * 5, y: 18 - h, w: 3, h }, 1, INK));
  rounded(ctx, { x: width - 34, y: 8, w: 20, h: 10 }, 2, DIM);
  rounded(ctx, { x: width - 32, y: 10, w: 13, h: 6 }, 1, PROMPT_USER);
}

function dock(ctx, openIcons) {
  ctx.fillStyle = "rgba(16, 14, 22, 0.72)";
  ctx.fillRect(0, BAR, DOCK, DESKTOP_SIZE.height - BAR);
  DOCK_ICONS.forEach((color, index) => {
    const y = BAR + 12 + index * 38;
    rounded(ctx, { x: 7, y, w: 26, h: 26 }, 7, color);
    if (index === TERMINAL_ICON) write(ctx, ">_", 12, y + 17, { size: 12, font: MONO, weight: "700" });
    else rounded(ctx, { x: 14, y: y + 8, w: 12, h: 10 }, index === 1 ? 6 : 2, "rgba(255, 255, 255, 0.85)");
    if (openIcons.includes(index)) rounded(ctx, { x: 1, y: y + 9, w: 3, h: 8 }, 1.5, "#ffffff");
  });
}

/** Draws the frame of a window and gives back the room inside it. */
function windowFrame(ctx, place, { title, back, bar = "#2b2b33", ink = INK }) {
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rounded(ctx, place, RADIUS, back);
  ctx.restore();
  ctx.fillStyle = bar;
  ctx.beginPath();
  ctx.roundRect(place.x, place.y, place.w, TITLE, [RADIUS, RADIUS, 0, 0]);
  ctx.fill();
  if (title) write(ctx, title, place.x + place.w / 2, place.y + 17, { color: ink, weight: "600", align: "center", maxWidth: place.w - 130 });
  ["#f4c04e", "#5ac26a", "#ec6a5e"].forEach((color, index) => rounded(ctx, { x: place.x + place.w - 52 + index * 15, y: place.y + 8, w: 9, h: 9 }, 4.5, color));
  return { x: place.x, y: place.y + TITLE, w: place.w, h: place.h - TITLE };
}

const promptOf = ({ user, folder }) => [[`${user}@orquestra`, PROMPT_USER], [":", INK], [`~/${folder}`, PROMPT_FOLDER], ["$ ", INK]];

function writeCommand(ctx, prompt, command, x, y, maxWidth) {
  const style = { size: TERMINAL_FONT, font: MONO };
  let at = x;
  for (const [text, color] of prompt) {
    write(ctx, text, at, y, { ...style, color, weight: "700" });
    at += ctx.measureText(text).width;
  }
  write(ctx, command, at, y, { ...style, maxWidth: maxWidth - (at - x) });
  return at + ctx.measureText(command).width;
}

const caret = (ctx, x, y, seconds) => {
  if (seconds === null || (seconds / BLINK_SECONDS) % 1 < 0.55) rounded(ctx, { x, y: y - TERMINAL_FONT + 3, w: 8, h: TERMINAL_FONT }, 0, INK);
};

const typed = (text, sinceChange) => text.slice(0, Math.ceil(text.length * Math.min(1, sinceChange / TYPING_SECONDS)));

function rowsOfLine({ tone, text }, { columns, promptColumns, sinceChange }) {
  const written = `${LINE_MARKS[tone] ?? ""}${typed(text, sinceChange)}`;
  if (!WRAPPED.has(tone)) return [{ tone, text: written, isFirst: true }];
  const firstColumns = tone === "command" ? columns - promptColumns : columns;
  const rows = [written.slice(0, firstColumns)];
  for (let at = firstColumns; at < written.length && rows.length < ROWS_OF_A_LINE; at += columns) rows.push(written.slice(at, at + columns));
  const isCut = written.length > firstColumns + columns * (ROWS_OF_A_LINE - 1);
  return rows.map((row, index) => ({ tone, text: isCut && index === rows.length - 1 ? `${row.slice(0, -1)}…` : row, isFirst: index === 0 }));
}

function terminal(ctx, place, desktop, { seconds, sinceChange }) {
  const room = windowFrame(ctx, place, { title: `${desktop.user}@orquestra: ~/${desktop.folder}`, back: "#17131f" });
  const rows = Math.floor((room.h - 10) / TERMINAL_LINE);
  // On a terminal half covered by another window there is no room for the whole prompt.
  const prompt = place === ALONE ? promptOf(desktop) : [["$ ", PROMPT_USER]];
  const x = room.x + 10;
  const width = room.w - 20;
  ctx.font = ` ${TERMINAL_FONT}px ${MONO}`;
  const columns = Math.floor(width / (ctx.measureText("0").width || 1));
  const promptColumns = prompt.reduce((sum, [text]) => sum + text.length, 0);
  const newest = desktop.lines.length - 1;
  const shown = desktop.lines.flatMap((line, index) => rowsOfLine(line, { columns, promptColumns, sinceChange: index === newest ? sinceChange : Infinity })).slice(-(rows - 1));
  inside(ctx, room, () => {
    let y = room.y + TERMINAL_LINE - 2;
    shown.forEach(({ tone, text, isFirst }) => {
      if (tone === "command" && isFirst) writeCommand(ctx, prompt, text, x, y, width);
      else write(ctx, text, x, y, { size: TERMINAL_FONT, font: MONO, color: LINE_COLORS[tone], maxWidth: width });
      y += TERMINAL_LINE;
    });
    if (!desktop.isBusy) {
      caret(ctx, writeCommand(ctx, prompt, "", x, y, width), y, seconds);
      return;
    }
    const spin = SPINNER[Math.floor((seconds ?? 0) * SPINS_PER_SECOND) % SPINNER.length];
    write(ctx, `${spin} ${DESKTOP_TEXT.working}…`, x, y, { size: TERMINAL_FONT, font: MONO, color: "#ffb454" });
  });
}

function pageLines(ctx, { x, y, w }, count, random, color = "#d5dae3") {
  for (let index = 0; index < count; index += 1) rounded(ctx, { x, y: y + index * 13, w: w * (0.62 + random() * 0.38), h: 6 }, 3, color);
}

function searchResults(ctx, room, query, { sinceChange, seconds }) {
  const random = rng(hashOf(query));
  const words = query.split(/\s+/).filter(Boolean);
  const loaded = Math.floor(Math.max(0, sinceChange - TYPING_SECONDS) / RESULT_EVERY_SECONDS);
  const list = { x: room.x, y: room.y + 44, w: room.w, h: room.h - 44 };
  const furthest = RESULTS * RESULT_HEIGHT - list.h;
  const scrolled = seconds === null || sinceChange === Infinity ? 0 : Math.min(furthest, Math.max(0, sinceChange - SCROLL_AFTER_SECONDS) * SCROLL_SPEED);
  inside(ctx, list, () => {
    for (let index = 0; index < RESULTS; index += 1) {
      const from = Math.floor(random() * Math.max(1, words.length - 2));
      const title = words.slice(from, from + 4).join(" ");
      const y = list.y + 8 + index * RESULT_HEIGHT - scrolled;
      const siteWidth = 70 + random() * 90;
      if (index < loaded) {
        rounded(ctx, { x: room.x + 24, y: y + 2, w: 9, h: 9 }, 4.5, DOCK_ICONS[index % DOCK_ICONS.length]);
        rounded(ctx, { x: room.x + 38, y: y + 4, w: siteWidth, h: 5 }, 2.5, "#7fa88b");
        write(ctx, title, room.x + 24, y + 26, { color: "#1a4fc4", size: 15, weight: "600", maxWidth: 280 });
        rounded(ctx, { x: room.x + 30 + Math.min(280, ctx.measureText(title).width), y: y + 17, w: 40 + random() * 70, h: 7 }, 3.5, "#8fabe6");
        pageLines(ctx, { x: room.x + 24, y: y + 34, w: 380 }, 1, random);
      } else {
        random();
        random();
      }
    }
  });
}

function searchPage(ctx, room, query, motion) {
  const text = query ? typed(query, motion.sinceChange) : "";
  rounded(ctx, { x: room.x + 20, y: room.y + 10, w: 360, h: 26 }, 13, "#eef1f6");
  ctx.strokeStyle = "#5a6b86";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(room.x + 35, room.y + 22, 4.5, 0, Math.PI * 2);
  ctx.moveTo(room.x + 38.5, room.y + 25.5);
  ctx.lineTo(room.x + 42, room.y + 29);
  ctx.stroke();
  write(ctx, text || DESKTOP_TEXT.searchHint, room.x + 50, room.y + 28, { color: query ? "#1f2733" : "#8591a5", size: 14, maxWidth: 315 });
  searchResults(ctx, room, query ?? "", motion);
}

function openPage(ctx, room, address, { sinceChange, seconds }) {
  const { site, title } = pageNameOf(address);
  const random = rng(hashOf(address));
  const color = DOCK_ICONS[hashOf(site) % DOCK_ICONS.length];
  const scrolled = seconds === null || sinceChange === Infinity ? 0 : Math.min(PAGE_HEIGHT - room.h, Math.max(0, sinceChange - 1.5) * SCROLL_SPEED);
  const top = room.y - scrolled;
  rounded(ctx, { x: room.x, y: top, w: room.w, h: 34 }, 0, color);
  write(ctx, site, room.x + 20, top + 22, { color: "#ffffff", size: 14, weight: "700", maxWidth: 260 });
  [330, 380, 430].forEach((x) => rounded(ctx, { x: room.x + x, y: top + 14, w: 34, h: 6 }, 3, "rgba(255, 255, 255, 0.75)"));
  write(ctx, title, room.x + 20, top + 64, { color: "#1f2733", size: 20, weight: "700", maxWidth: 300 });
  [82, 168, 254, 340, 426].forEach((y) => pageLines(ctx, { x: room.x + 20, y: top + y, w: 290 }, 5, random));
  [56, 230].forEach((y) => rounded(ctx, { x: room.x + 340, y: top + y, w: 130, h: 92 }, 6, "#dfe6f2"));
}

function browser(ctx, { query, address }, motion) {
  const title = address ? pageNameOf(address).title : query ?? DESKTOP_TEXT.searchTab;
  const frame = windowFrame(ctx, FRONT, { title: "", back: "#ffffff", bar: "#d9dde6" });
  rounded(ctx, { x: FRONT.x + 10, y: FRONT.y + 4, w: 210, h: TITLE - 4 }, [6, 6, 0, 0], "#f7f8fb");
  write(ctx, title, FRONT.x + 20, FRONT.y + 18, { color: "#1f2733", size: 12, weight: "600", maxWidth: 178 });
  write(ctx, "×", FRONT.x + 204, FRONT.y + 18, { color: "#5a6b86", size: 13 });
  ctx.fillStyle = "#f7f8fb";
  ctx.fillRect(frame.x, frame.y, frame.w, 28);
  write(ctx, "‹  ›  ⟳", frame.x + 10, frame.y + 19, { color: "#5a6b86", size: 15, weight: "700" });
  rounded(ctx, { x: frame.x + 74, y: frame.y + 4, w: frame.w - 88, h: 20 }, 10, "#e4e8f0");
  write(ctx, address ?? query ?? DESKTOP_TEXT.searchHint, frame.x + 86, frame.y + 19, { color: "#1f2733", size: 13, maxWidth: frame.w - 112 });
  const room = { x: frame.x, y: frame.y + 28, w: frame.w, h: frame.h - 28 };
  inside(ctx, room, () => (address ? openPage(ctx, room, address, motion) : searchPage(ctx, room, query, motion)));
}

function codeLine(ctx, text, x, y, color, maxWidth) {
  const style = { size: 14, font: MONO, color, maxWidth };
  write(ctx, text, x, y, style);
  for (const { index, 0: word } of text.matchAll(KEYWORDS)) {
    const at = ctx.measureText(text.slice(0, index)).width;
    if (at + ctx.measureText(word).width < maxWidth) write(ctx, word, x + at, y, { ...style, color: "#c9a0ff" });
  }
}

function editor(ctx, { file, lines }, { sinceChange, seconds }) {
  const frame = windowFrame(ctx, FRONT, { title: file ?? DESKTOP_TEXT.untitled, back: "#1e1f2b" });
  ctx.fillStyle = "#262836";
  ctx.fillRect(frame.x, frame.y, 70, frame.h);
  const random = rng(hashOf(file));
  for (let row = 0; row < 13; row += 1) rounded(ctx, { x: frame.x + 10 + (row % 3 ? 8 : 0), y: frame.y + 12 + row * 17, w: 26 + random() * 24, h: 6 }, 3, row === 3 ? PROMPT_FOLDER : "#565b73");
  const room = { x: frame.x + 70, y: frame.y, w: frame.w - 70, h: frame.h };
  const shown = lines.length > 0 ? Math.max(1, Math.ceil(lines.length * Math.min(1, sinceChange / (TYPING_SECONDS * 2)))) : 0;
  inside(ctx, room, () => {
    lines.slice(0, shown).forEach(({ kind, text }, row) => {
      const y = room.y + 6 + row * 18;
      const { back, mark, ink } = DIFF[kind];
      if (back) {
        ctx.fillStyle = back;
        ctx.fillRect(room.x, y, room.w, 18);
      }
      write(ctx, String(row + 1), room.x + 24, y + 13, { size: 12, font: MONO, color: "#6b7190", align: "right" });
      write(ctx, mark, room.x + 32, y + 13, { size: 14, font: MONO, color: ink });
      codeLine(ctx, text, room.x + 46, y + 13, ink, room.w - 56);
    });
    if (shown === 0) unreadCode(ctx, room, random);
    else caret(ctx, room.x + 46, room.y + 20 + shown * 18, seconds);
  });
}

// With no change read yet, only the shape of a code file, which says nothing the agent did not write.
function unreadCode(ctx, room, random) {
  for (let row = 0; row < 10; row += 1) {
    const indent = 34 + (row % 4) * 14;
    rounded(ctx, { x: room.x + indent, y: room.y + 12 + row * 18, w: 40 + random() * 60, h: 7 }, 3.5, "#6f63a8");
    rounded(ctx, { x: room.x + indent + 110, y: room.y + 12 + row * 18, w: 40 + random() * 120, h: 7 }, 3.5, "#4b6184");
  }
}

function reader(ctx, { file }, { sinceChange, seconds }) {
  const room = windowFrame(ctx, FRONT, { title: file, back: "#ece8de", bar: "#cfc8b8", ink: "#33302a" });
  const random = rng(hashOf(file));
  const scrolled = seconds === null || sinceChange === Infinity ? 0 : Math.min(PAGE_HEIGHT - room.h, sinceChange * SCROLL_SPEED);
  inside(ctx, room, () => {
    const top = room.y + 12 - scrolled;
    rounded(ctx, { x: room.x + 56, y: top, w: 380, h: PAGE_HEIGHT }, 3, "#fffdf6");
    write(ctx, file.split("/").at(-1), room.x + 80, top + 32, { color: "#2b2a26", size: 18, weight: "700", maxWidth: 330 });
    [48, 134, 220, 306, 392].forEach((y) => pageLines(ctx, { x: room.x + 80, y: top + y, w: 330 }, 5, random, "#cfc9ba"));
  });
}

const ITEM_MARKS = { completed: ["✓", "#2f9e58"], in_progress: ["▸", "#d97b16"] };

function checklist(ctx, { items }) {
  const room = windowFrame(ctx, FRONT, { title: DESKTOP_TEXT.checklist, back: "#fbfaf5", bar: "#f2c14e", ink: "#33302a" });
  const rows = Math.floor((room.h - 12) / 26);
  const current = Math.max(0, items.findIndex(({ status }) => status === "in_progress"));
  const first = Math.max(0, Math.min(current - 2, items.length - rows));
  items.slice(first, first + rows).forEach(({ text, status }, row) => {
    const y = room.y + 8 + row * 26;
    const [mark, color] = ITEM_MARKS[status] ?? ["", "#b3b0a6"];
    rounded(ctx, { x: room.x + 18, y: y + 3, w: 16, h: 16 }, 4, color);
    write(ctx, mark, room.x + 26, y + 16, { color: "#ffffff", size: 12, weight: "700", align: "center" });
    write(ctx, text, room.x + 46, y + 17, { color: status === "completed" ? "#8b897f" : "#2b2a26", size: 15, weight: status === "in_progress" ? "700" : "", maxWidth: room.w - 66 });
  });
}

function dialog(ctx, { text, title, color, buttons }) {
  const place = { x: 200, y: 74, w: 370, h: 126 };
  const room = windowFrame(ctx, place, { title, back: "#fafafa", bar: color, ink: "#ffffff" });
  write(ctx, text, room.x + room.w / 2, room.y + 38, { color: "#26272e", size: 15, weight: "600", align: "center", maxWidth: room.w - 40 });
  buttons.forEach(({ label, back, ink }, index) => {
    const x = room.x + room.w / 2 + (index - buttons.length / 2) * 120 + 8;
    rounded(ctx, { x, y: room.y + 60, w: 104, h: 28 }, 6, back);
    write(ctx, label, x + 52, room.y + 79, { color: ink, size: 14, weight: "600", align: "center" });
  });
}

const DECISION_BUTTONS = [
  { label: DESKTOP_TEXT.deny, back: "#dfe1e8", ink: "#33343c" },
  { label: DESKTOP_TEXT.allow, back: "#3b9a5c", ink: "#ffffff" },
];
const ANSWER_BUTTON = [{ label: "…", back: "#dfe1e8", ink: "#33343c" }];

const WINDOW_PAINTERS = {
  browser, editor, reader, checklist,
  failed: (ctx, { text }) => dialog(ctx, { text, title: DESKTOP_TEXT.failed, color: "#b8323f", buttons: [] }),
  waiting: (ctx, { text, asksPermission }) => dialog(ctx, { text, title: DESKTOP_TEXT.waiting, color: "#c77a12", buttons: asksPermission ? DECISION_BUTTONS : ANSWER_BUTTON }),
};

const TITLES = { browser: DESKTOP_TEXT.browser, editor: DESKTOP_TEXT.editor, reader: DESKTOP_TEXT.reader, checklist: DESKTOP_TEXT.checklist };

/**
 * Draws the computer of an agent, as domain/desktop/agent-desktop.js describes it. "sinceChange" are the seconds since what is
 * on it last changed, which is what types the newest line and fills the page of a search; Infinity draws it all there, and
 * "seconds" null keeps it still.
 */
export function paintDesktop(ctx, desktop, { clock, accent, seconds, sinceChange }) {
  const motion = { seconds, sinceChange: seconds === null ? Infinity : sinceChange };
  const { window } = desktop;
  const icon = window ? WINDOW_ICON[window.kind] : undefined;
  wallpaper(ctx, accent);
  topBar(ctx, { clock, title: (window && TITLES[window.kind]) ?? DESKTOP_TEXT.terminal });
  dock(ctx, icon === undefined ? [TERMINAL_ICON] : [TERMINAL_ICON, icon]);
  if (!window) {
    terminal(ctx, ALONE, desktop, motion);
    return;
  }
  const isDialog = icon === undefined;
  if (isDialog) terminal(ctx, ALONE, desktop, motion);
  WINDOW_PAINTERS[window.kind](ctx, window, motion);
  if (!isDialog) terminal(ctx, UNDER, desktop, motion);
}
