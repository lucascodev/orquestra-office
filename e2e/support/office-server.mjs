import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { createOffice } from "../../collector/src/composition.js";

const WEB_DIR = fileURLToPath(new URL("../../web", import.meta.url));
const LOOPBACK = "127.0.0.1";

/** The real collector on a free port, so its headers count too. It has no data folder, secret or access to transcripts. */
export async function startOffice() {
  const office = createOffice({ webDir: WEB_DIR });
  office.server.listen(0, LOOPBACK);
  await once(office.server, "listening");

  async function stop() {
    office.stop();
    office.server.closeAllConnections();
    office.server.close();
    await once(office.server, "close");
  }

  return { url: `http://${LOOPBACK}:${office.server.address().port}`, stop };
}
