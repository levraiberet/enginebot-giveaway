import { MessageFlags } from "discord.js";
import { disableAll } from "../../core/ui.js";
import { drawWinners, saveGiveaway, getGiveaway } from "./store.js";
import { renderEnded } from "./render.js";

// Closing a giveaway
export async function finishGiveaway(client, db, messageId) {
  // Always reload from storage
  const giveaway = await getGiveaway(db, messageId);
  if (!giveaway || giveaway.ended) return null;

  
  const winners = drawWinners(giveaway.entries, giveaway.winners);
  giveaway.ended = true;
  giveaway.endedAt = Date.now();
  giveaway.winnerIds = winners;
  await saveGiveaway(db, giveaway);

  const channel = await client.channels.fetch(giveaway.channelId).catch(() => null);
  if (channel) {
    const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
    if (message) {
      await message.edit({
        components: [disableAll(renderEnded(giveaway, winners))],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    // new message
    if (winners.length > 0) {
      await channel.send(
        `🎉 Congratulations ${winners.map((id) => `<@${id}>`).join(", ")}! You won **${giveaway.prize}**!`
      );
    }
  }

  return winners;
}
