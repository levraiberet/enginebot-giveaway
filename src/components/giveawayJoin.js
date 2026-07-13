import { MessageFlags } from "discord.js";
import { payload, disableAll } from "../core/ui.js";
import { coalesce, withLock } from "../core/utils/flow.js";
import { getGiveaway, toggleEntry } from "../commands/giveaway/store.js";
import { renderRunning, renderEnded } from "../commands/giveaway/render.js";

const REPAINT_WINDOW_MS = 2500;

export default {
  id: "gw:join",

  async run(interaction, { db, parts }) {
    const messageId = parts[2];
    const giveaway = await getGiveaway(db, messageId);

    if (!giveaway || giveaway.ended) {
      return interaction.reply({
        content: "This giveaway has already ended, so you can't join it anymore.",
        flags: MessageFlags.Ephemeral,
      });
    }

    // defer
    await interaction.deferUpdate();

    // Count the click
    await withLock(`gw:${messageId}`, async () => {
      const fresh = await getGiveaway(db, messageId);
      if (fresh && !fresh.ended) await toggleEntry(db, fresh, interaction.user.id);
    });

    coalesce(`gw:paint:${messageId}`, REPAINT_WINDOW_MS, async () => {
      const fresh = await getGiveaway(db, messageId);
      if (!fresh) return;

      const view = fresh.ended
        ? payload([disableAll(renderEnded(fresh, fresh.winnerIds || []))])
        : payload(renderRunning(fresh));
      await interaction.message.edit(view).catch(() => {});
    });
  },
};
