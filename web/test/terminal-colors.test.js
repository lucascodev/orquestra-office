import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fileOutputOf } from "../scripts/domain/terminal/file-output.js";
import { outputLinesOf } from "../scripts/domain/terminal/output-lines.js";
import { shellScriptsOf } from "../scripts/domain/terminal/shell-scripts.js";
import { formatShellSteps, splitShellSteps } from "../scripts/domain/terminal/shell-steps.js";
import { TOKEN, shellTokensOf } from "../scripts/domain/terminal/shell-tokens.js";
import { shortPaths } from "../scripts/domain/terminal/short-paths.js";
import { renderCommand, renderOutput } from "../scripts/view/terminal/command-view.js";

const partsOf = (command, kind) => shellTokensOf(command).filter((token) => token.kind === kind).map(({ text }) => text);
const WRITES_FILE = "mkdir -p src && cat > src/main.rs <<'EOF'\n// who may ask\nfn main() {}\nEOF\ncargo run";

describe("the parts of a command line", () => {
  it("put together again are the command as it was typed", () => {
    for (const command of ["a && b", "X=1 grep -v \"^a\\\"b\" 'c d' | tail -40 2>&1", "echo \"aberta", "for f in *.js; do node $f; done", "git commit -m \"$(cat x)\"", "a\\ b < c", ""]) {
      assert.equal(shellTokensOf(command).map(({ text }) => text).join(""), command);
    }
  });

  it("tell each program from what it was given", () => {
    const command = "RUST_BACKTRACE=1 cargo test -p commands --test who 2>&1 | grep -v \"cat\";\nls who";
    assert.deepEqual(partsOf(command, TOKEN.PROGRAM), ["cargo", "grep", "ls"]);
    assert.deepEqual(partsOf(command, TOKEN.FLAG), ["-p", "--test", "-v"]);
    assert.deepEqual(partsOf(command, TOKEN.STRING), ["\"cat\""]);
    assert.deepEqual(partsOf(command, TOKEN.VARIABLE), ["RUST_BACKTRACE=1"]);
    assert.deepEqual(partsOf("for f in a b; do node $f; done", TOKEN.PROGRAM), ["node"]);
  });
});

describe("a path in a command", () => {
  it("keeps its end when it is a long one of the machine, and stays whole when short, relative or an address", () => {
    assert.equal(shortPaths("mkdir -p C:/projetos/loja/web/src/pages/cart"), "mkdir -p …/src/pages/cart");
    assert.equal(shortPaths("cat \"/home/ana/loja/web/src/a.js\""), "cat \"…/web/src/a.js\"");
    for (const text of ["cat C:/loja/a.js", "cat web/src/a/b/c/d/e.js", "curl https://loja.com/a/b/c/d/e/f"]) assert.equal(shortPaths(text), text);
  });
});

describe("a text written inside a command", () => {
  it("comes apart from it, named by the file or the interpreter, in its language and without the word that ends it", () => {
    const steps = splitShellSteps(WRITES_FILE);
    assert.deepEqual(shellScriptsOf(steps), [{ name: "main.rs", language: "rust", text: "// who may ask\nfn main() {}" }]);
    assert.equal(formatShellSteps(steps), "mkdir -p src &&\ncat > src/main.rs <<'EOF'\ncargo run");
    assert.deepEqual(shellScriptsOf(splitShellSteps("python - <<E\nprint(1)\nE")), [{ name: "Python", language: "python", text: "print(1)" }]);
    assert.equal(shellScriptsOf(splitShellSteps("tee notas.md <<E\n# a\nE"))[0].name, "notas.md");
  });
});

describe("what a command printed of the files it read", () => {
  it("has their language when all it did was read files of one", () => {
    assert.deepEqual(fileOutputOf("cd web && cat a.rs; sed -n 1,60p b.rs 2>/dev/null; ls src"), { language: "rust" });
    assert.deepEqual(fileOutputOf("cat a.rs b.js"), { language: null });
    assert.deepEqual(fileOutputOf("grep -rn error src | head -5"), { language: null });
  });

  it("is not that when something else ran, a file was changed or its kind is unknown", () => {
    for (const command of ["npm test; cat a.js", "cat a.js > b.js", "sed -i s/a/b/ a.js", "cat saida.log", "ls src", ""]) assert.equal(fileOutputOf(command), null, command);
  });

  it("goes neither well nor wrong, unless the command itself failed", () => {
    const entry = { detail: "cat a.rs", output: "error[\"code\"]\nok" };
    assert.deepEqual(outputLinesOf(entry).map(({ tone }) => tone), [null, null]);
    assert.deepEqual(outputLinesOf({ ...entry, result: "failed" }).map(({ tone }) => tone), ["bad", "good"]);
  });
});

describe("a command drawn in the history", () => {
  const drawn = (entry) => `${renderCommand(entry.detail, "a")}${renderOutput({ result: "ok", exitCode: 0, ...entry }, "a")}`;

  it("shows the file it writes in its own card part, and copies the command as typed", () => {
    const html = drawn({ detail: WRITES_FILE });
    assert.match(html, /<span class="script-name">main\.rs<\/span><span>2 linhas<\/span>/);
    assert.doesNotMatch(html, /sh-program">who/);
    assert.match(html, /shell-command" data-raw="mkdir -p src &amp;&amp; cat &gt; src\/main\.rs/);
  });

  it("escapes what it draws, in the command and in the output", () => {
    const html = drawn({ detail: "echo \"<img src=x>\" <b>", output: "<script>1</script>" });
    assert.doesNotMatch(html, /<img|<script|<b>/);
  });

  it("leaves no line break around the button that opens the rest, which would show as an empty line", () => {
    const html = drawn({ detail: "cat a.js", output: Array.from({ length: 30 }, (_, index) => `const a${index} = 1;`).join("\n") });
    assert.match(html, /mais 22 linhas/);
    assert.doesNotMatch(html.slice(html.indexOf("<pre", html.indexOf("card-part output"))).split("</pre>")[0], /\n/);
  });

  it("marks where lines of a file were left out", () => {
    const html = drawn({ detail: "cat a.js", output: "let a;\nlet b;", outputGap: { afterLine: 1, skippedLines: 9 } });
    assert.match(html, /<\/span> a;<\/span><span class="out-line out-gap">⋯ 9 linhas não guardadas ⋯<\/span><span class="line">/);
  });
});
