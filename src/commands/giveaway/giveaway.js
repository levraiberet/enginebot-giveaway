import { CommandType, Permission } from "../../core/command.js";
import { renderPanel } from "./panel.js";
import { getDraft, getButtonConfig, getLastChannel } from "./store.js";

// /giveaway opens the setup panel

export default {
  type: CommandType.Slash,
  name: "giveaway",
  description: "Set up and start a giveaway.",
  permission: Permission.ManageGuild,

  // ------------------------------------ RUN ------------------------------------

  async run(ctx) {
    const [draft, button, lastChannel] = await Promise.all([
      getDraft(ctx.db, ctx.guild.id, ctx.user.id),
      getButtonConfig(ctx.db, ctx.guild.id),
      getLastChannel(ctx.db, ctx.guild.id),
    ]);

    return ctx.reply(renderPanel(draft, button, lastChannel), { ephemeral: true });
  },
};
