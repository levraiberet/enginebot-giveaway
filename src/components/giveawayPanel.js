import { ui, send, payload } from "../core/ui.js";
import { parseDuration } from "../core/utils/duration.js";
import {
  renderPanel,
  renderStarted,
  prizeModal,
  durationModal,
  buttonModal,
} from "../commands/giveaway/panel.js";
import { renderRunning } from "../commands/giveaway/render.js";
import {
  getDraft,
  saveDraft,
  getButtonConfig,
  saveButtonConfig,
  getLastChannel,
  saveLastChannel,
  saveGiveaway,
} from "../commands/giveaway/store.js";

// /giveaway panel

export default {
  id: "gw",

  async run(interaction, { db, parts }) {
    switch (parts[1]) {
      case "channel": {
        await saveLastChannel(db, interaction.guild.id, interaction.values[0]);
        return interaction.deferUpdate();
      }

      case "duration": {
        const draft = await currentDraft(interaction, db);
        if (interaction.values[0] === "custom") {
          return interaction.showModal(durationModal(draft));
        }
        draft.duration = interaction.values[0];
        return saveAndRepaint(interaction, db, draft);
      }

      case "prize":
        return interaction.showModal(prizeModal(await currentDraft(interaction, db)));

      case "btn":
        return interaction.showModal(buttonModal(await getButtonConfig(db, interaction.guild.id)));

      case "m":
        return onModal(interaction, db, parts[2]);

      case "start":
        return start(interaction, db);
    }
  },
};

// ------------------------------------ SHARED ------------------------------------

function currentDraft(interaction, db) {
  return getDraft(db, interaction.guild.id, interaction.user.id);
}

// Every edit path ends here
async function saveAndRepaint(interaction, db, draft) {
  const guildId = interaction.guild.id;
  await saveDraft(db, guildId, interaction.user.id, draft);

  const [button, lastChannel] = await Promise.all([
    getButtonConfig(db, guildId),
    getLastChannel(db, guildId),
  ]);
  return interaction.update(payload(renderPanel(draft, button, lastChannel)));
}

// ------------------------------------ MODALS ------------------------------------

async function onModal(interaction, db, which) {
  const field = (name) => interaction.fields.getTextInputValue(name).trim();
  const draft = await currentDraft(interaction, db);

  if (which === "prize") {
    draft.prize = field("prize");
    // Winners arrives as free text, so clamp it to a small positive number.
    draft.winners = Math.max(1, Math.min(50, parseInt(field("winners"), 10) || 1));
  }

  if (which === "duration") {
    const typed = field("duration");
    if (parseDuration(typed)) draft.duration = typed;
  }

  if (which === "btn") {
    
    let emoji = field("emoji");
    try {
      ui.button("probe", "probe").setEmoji(emoji);
    } catch {
      emoji = "";
    }
    await saveButtonConfig(db, interaction.guild.id, {
      label: field("label") || "Participate",
      emoji,
    });
  }

  return saveAndRepaint(interaction, db, draft);
}

// ------------------------------------ START ------------------------------------

async function start(interaction, db) {
  const guildId = interaction.guild.id;
  const [draft, button, lastChannel] = await Promise.all([
    currentDraft(interaction, db),
    getButtonConfig(db, guildId),
    getLastChannel(db, guildId),
  ]);

  const ms = parseDuration(draft.duration);
  if (!draft.prize || !ms) {
    return interaction.reply(
      payload(
        ui.notice("# This panel's gone stale", "> Run `/giveaway` again to start fresh."),
        { ephemeral: true }
      )
    );
  }

  // Post in the picked channel
  let channel = interaction.channel;
  if (lastChannel && lastChannel !== channel.id) {
    channel = (await interaction.client.channels.fetch(lastChannel).catch(() => null)) || interaction.channel;
  }

  // Post first so we have a message id 
  const draftGiveaway = {
    prize: draft.prize,
    winners: draft.winners,
    endsAt: Date.now() + ms,
    button,
    entries: [],
  };
  const message = await send(channel, renderRunning({ ...draftGiveaway, messageId: "pending" }));

  const giveaway = {
    ...draftGiveaway,
    messageId: message.id,
    channelId: message.channelId,
    guildId,
    hostId: interaction.user.id,
    ended: false,
  };
  await Promise.all([
    saveGiveaway(db, giveaway),
    saveLastChannel(db, guildId, message.channelId),
  ]);
  await message.edit(payload(renderRunning(giveaway)));

  return interaction.update(payload(renderStarted(giveaway)));
}
