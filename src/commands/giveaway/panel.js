import { ChannelType } from "discord.js";
import { ui } from "../../core/ui.js";
import { parseDuration } from "../../core/utils/duration.js";

// The setup panel: what /giveaway shows. Ephemeral, so only the host sees it. The channel
// and the duration are dropdowns that apply on the spot; the prize (with its winner
// count) and the button each open a small modal from their Edit button. Nothing here has
// a Save button: every change is stored the moment it is made, which is also why the
// panel reopens exactly as you left it.
//
// All custom ids live under "gw:" and are handled by components/giveawayPanel.js.

// The duration choices most giveaways actually use. Anything else goes through the
// "Custom..." option and its modal.
const DURATIONS = ["10m", "30m", "1h", "6h", "12h", "1d", "3d", "1w"];

// ------------------------------------ PANEL ------------------------------------

export function renderPanel(draft, button, lastChannelId) {
  const ready = draft.prize && parseDuration(draft.duration);

  return ui.container(
    ui.text(`# 🎉 Giveaway`),
    ui.divider(),

    ui.row(
      ui.channelSelect("gw:channel", "Channel (defaults to right here)", {
        types: [ChannelType.GuildText, ChannelType.GuildAnnouncement],
        defaults: lastChannelId ? [lastChannelId] : [],
      })
    ),

    ui.divider(),

    ui.section(
      [`> __P__rize: **${draft.prize || "not set"}**`, `> __W__inners: **${draft.winners}**`],
      ui.button("gw:prize", "Edit")
    ),

    ui.row(
      ui.select("gw:duration", `⏱️ Duration: ${draft.duration}`, [
        ...DURATIONS.map((text) => ({
          label: text,
          value: text,
          default: text === draft.duration,
        })),
        { label: "Custom...", value: "custom", description: "Type your own, like 45m or 2d12h" },
      ])
    ),

    ui.divider(),

    ui.section(
      `${button.emoji || "🔘"} Button: **${button.label}**\n-# Saved for every giveaway on this server`,
      ui.button("gw:btn", "Edit")
    ),

    ui.divider(),

    ui.row(ui.button("gw:start", "Start", "success", "🎉").setDisabled(!ready)),
    !ready && ui.text(`-# Set a prize to unlock Start.`)
  );
}

// What replaces the panel once the giveaway is live, so Start cannot fire twice from a
// stale panel.
export function renderStarted(giveaway) {
  return ui.container(
    ui.text(`# 🎉 Giveaway is live`),
    ui.text(
      `**${giveaway.prize}** is running in <#${giveaway.channelId}>.`,
      `It ends <t:${Math.floor(giveaway.endsAt / 1000)}:R>.`
    )
  );
}

// ------------------------------------ MODALS ------------------------------------

export function prizeModal(draft) {
  return ui.modal(
    "gw:m:prize",
    "Prize",
    ui.input("prize", "What can people win?", {
      placeholder: "NITRO X2",
      value: draft.prize || undefined,
      max: 100,
    }),
    ui.input("winners", "Number of winners", {
      value: String(draft.winners),
      max: 3,
    })
  );
}

export function durationModal(draft) {
  return ui.modal(
    "gw:m:duration",
    "Custom duration",
    ui.input("duration", "How long? (45m, 2h, 1d12h...)", {
      value: draft.duration || undefined,
      max: 20,
    })
  );
}

export function buttonModal(button) {
  return ui.modal(
    "gw:m:btn",
    "Join button",
    ui.input("label", "Button text", { value: button.label, max: 60 }),
    ui.input("emoji", "Button emoji", {
      placeholder: "🎉 or a server emoji as <:name:id>",
      value: button.emoji || undefined,
      required: false,
      max: 60,
    })
  );
}
