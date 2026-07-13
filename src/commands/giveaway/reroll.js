import { ApplicationCommandOptionType, MessageFlags } from "discord.js";
import { CommandType, Permission } from "../../core/command.js";
import { ui, disableAll } from "../../core/ui.js";
import { getGiveaway, saveGiveaway, drawWinners, parseMessageId } from "./store.js";
import { renderEnded } from "./render.js";

export default {
  type: CommandType.Slash,
  name: "reroll",
  description: "Draw new winners for an ended giveaway.",
  permission: Permission.ManageGuild,

  options: [
    {
      name: "message",
      description: "The giveaway message: its id or its link.",
      type: ApplicationCommandOptionType.String,
      required: true,
    },
  ],

  // ------------------------------------ RUN ------------------------------------

  async run(ctx) {
    const messageId = parseMessageId(ctx.options.getString("message"));
    const giveaway = messageId && (await getGiveaway(ctx.db, messageId));

    if (!giveaway) {
      return ctx.reply(
        ui.notice(
          "# Hmm, I can't find that one",
          "> No giveaway matches that message.",
          "> Rerolls stay open for a week after a giveaway ends."
        ),
        { ephemeral: true }
      );
    }

    if (!giveaway.ended) {
      return ctx.reply(
        ui.notice(
          "# Not so fast",
          "> That giveaway is still running, so there's nothing to reroll yet.",
          "> Close it with `/end` first if you want to draw now."
        ),
        { ephemeral: true }
      );
    }

    const winners = drawWinners(giveaway.entries, giveaway.winners);
    if (winners.length === 0) {
      return ctx.reply(
        ui.notice("# Nobody to draw", "> No one entered that giveaway, so there's no one to reroll."),
        { ephemeral: true }
      );
    }

    // Remember the new winners
    giveaway.winnerIds = winners;
    await saveGiveaway(ctx.db, giveaway);

    const channel = await ctx.client.channels.fetch(giveaway.channelId).catch(() => null);
    if (channel) {
      const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
      if (message) {
        await message.edit({
          components: [disableAll(renderEnded(giveaway, winners))],
          flags: MessageFlags.IsComponentsV2,
        });
      }

      await channel.send(
        `🎉 Reroll! Congratulations ${winners.map((id) => `<@${id}>`).join(", ")}! You won **${giveaway.prize}**!`
      );
    }

    return ctx.reply(
      ui.notice("# Done, rerolled!", `> New winners: ${winners.map((id) => `<@${id}>`).join(", ")}`),
      { ephemeral: true }
    );
  },
};
