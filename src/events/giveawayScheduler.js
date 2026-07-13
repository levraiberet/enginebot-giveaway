import { Events } from "discord.js";
import { allGiveaways, removeGiveaway } from "../commands/giveaway/store.js";
import { finishGiveaway } from "../commands/giveaway/finish.js";

const CHECK_EVERY_MS = 5000;
const KEEP_ENDED_MS = 7 * 24 * 60 * 60 * 1000;

export default {
  name: Events.ClientReady,
  once: true,

  run(client, { db }) {
    setInterval(() => sweep(client, db), CHECK_EVERY_MS);
  },
};

async function sweep(client, db) {
  const giveaways = await allGiveaways(db);
  const now = Date.now();

  for (const giveaway of giveaways) {
    // Time is up: draw winners, repaint, announce.
    if (!giveaway.ended && giveaway.endsAt <= now) {
      await finishGiveaway(client, db, giveaway.messageId).catch((error) => {
        console.error(`Failed to end giveaway ${giveaway.messageId}:`, error);
      });
      continue;
    }

    // Ended a week ago: the reroll window is over, forget it
    if (giveaway.ended && (giveaway.endedAt || giveaway.endsAt) + KEEP_ENDED_MS <= now) {
      await removeGiveaway(db, giveaway.messageId);
    }
  }
}
