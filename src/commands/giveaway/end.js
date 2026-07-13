import { ApplicationCommandOptionType } from "discord.js";
import { CommandType, Permission } from "../../core/command.js";
import { ui } from "../../core/ui.js";
import { getGiveaway, parseMessageId } from "./store.js";
import { finishGiveaway } from "./finish.js";

// /end message:<id> 

export default {
  type: CommandType.Slash,
  name: "end",
  description: "End a running giveaway now and draw its winners.",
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
      return ctx.reply(ui.notice("# Oh, I didn't find that", "> No giveaway matches that message."), {
        ephemeral: true,
      });
    }

    if (giveaway.ended) {
      return ctx.reply(
        ui.notice(
          "# That one's already done",
          "> This giveaway is over.",
          "> Want a fresh draw? `/reroll` has you covered."
        ),
        { ephemeral: true }
      );
    }

    const winners = await finishGiveaway(ctx.client, ctx.db, messageId);

    return ctx.reply(
      ui.notice(
        `# Giveaway closed`,
        `> **${giveaway.prize}** is wrapped up.`,
        winners && winners.length > 0
          ? `> Winners: ${winners.map((id) => `<@${id}>`).join(", ")}`
          : `> Nobody entered this time.`
      ),
      { ephemeral: true }
    );
  },
};
