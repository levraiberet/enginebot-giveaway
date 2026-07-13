import { ui } from "../../core/ui.js";

// Every container the giveaway shows in a channel
// ------------------------------------ JOIN BUTTON ------------------------------------
export function joinButton(giveaway) {
  const button = ui.button(
    `gw:join:${giveaway.messageId}`,
    `${giveaway.button.label} ${giveaway.entries.length}`
  );

  if (giveaway.button.emoji) {
    try {
      button.setEmoji(giveaway.button.emoji);
    } catch {}
  }
  return button;
}

// ------------------------------------ CONTAINER RUNNING ------------------------------------

export function renderRunning(giveaway) {
  const emoji = giveaway.button.emoji || "";

  return ui.container(
    ui.text(`# Giveaway: ${giveaway.prize}`),
    ui.divider(),
    ui.text(`> Click the button ${emoji} to participate`, `> Winners: **${giveaway.winners}**`),
    ui.gap(),
    ui.text(`> Giveaway ends:`, `> <t:${Math.floor(giveaway.endsAt / 1000)}:R>`),
    ui.divider(),
    ui.row(joinButton(giveaway))
  );
}

// ------------------------------------ CONTAINER END ------------------------------------

export function renderEnded(giveaway, winners) {
  const result =
    winners.length > 0
      ? `> 🎊 Winners: ${winners.map((id) => `<@${id}>`).join(", ")}`
      : `> Nobody entered this one, so there's no winner.`;

  const endedAt = giveaway.endedAt || giveaway.endsAt;

  return ui.container(
    ui.text(`# Giveaway: ${giveaway.prize}`),
    ui.divider(),
    ui.text(`> This giveaway has ended.`, result),
    ui.gap(),
    ui.text(`> Ended:`, `> <t:${Math.floor(endedAt / 1000)}:R>`),
    ui.divider(),
    ui.row(joinButton(giveaway))
  );
}
