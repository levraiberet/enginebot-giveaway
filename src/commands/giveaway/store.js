const KEY_PREFIX = "giveaway:";

export function parseMessageId(text) {
  const runs = String(text).match(/\d{17,20}/g);
  return runs ? runs[runs.length - 1] : null;
}

// ------------------------------------ GIVEAWAYS ------------------------------------

// Load one giveaway by its message id.
export function getGiveaway(db, messageId) {
  return db.get(KEY_PREFIX + messageId);
}

// Load every giveaway
export async function allGiveaways(db) {
  const rows = await db.find(KEY_PREFIX);
  return rows.map((row) => row.value);
}

// Save (create or update) a giveaway.
export function saveGiveaway(db, giveaway) {
  return db.set(KEY_PREFIX + giveaway.messageId, giveaway);
}

// Remove a giveaway for good.
export function removeGiveaway(db, messageId) {
  return db.delete(KEY_PREFIX + messageId);
}

// ------------------------------------ DRAFT ------------------------------------

// The setup panel's current values for one person on one server
export async function getDraft(db, guildId, userId) {
  return (
    (await db.get(`gwdraft:${guildId}:${userId}`)) || {
      prize: "",
      winners: 1, // default value bc standard number
      duration: "30m", // same for timer
    }
  );
}

export function saveDraft(db, guildId, userId, draft) {
  return db.set(`gwdraft:${guildId}:${userId}`, draft);
}

// ------------------------------------ JOIN BUTTON ------------------------------------

// The join button is kept between giveaways
export async function getButtonConfig(db, guildId) {
  return (await db.get(`gwbutton:${guildId}`)) || { label: "Participate", emoji: "🎉" };
}

export function saveButtonConfig(db, guildId, button) {
  return db.set(`gwbutton:${guildId}`, button);
}

// ------------------------------------ CHANNEL ------------------------------------

// last channel config
export function getLastChannel(db, guildId) {
  return db.get(`gwchannel:${guildId}`);
}

export function saveLastChannel(db, guildId, channelId) {
  return db.set(`gwchannel:${guildId}`, channelId);
}

// ------------------------------------ ENTRIES ------------------------------------

// Add a user to a giveaway, or take them out if they were already in
export async function toggleEntry(db, giveaway, userId) {
  const alreadyIn = giveaway.entries.includes(userId);

  giveaway.entries = alreadyIn
    ? giveaway.entries.filter((id) => id !== userId)
    : [...giveaway.entries, userId];

  await saveGiveaway(db, giveaway);
  return { giveaway, entered: !alreadyIn };
}

// ------------------------------------ DRAW ------------------------------------

// Pick winners from the entries. 
// Winners are pulled out of the pool as they are drawn, so nobody wins twice.
export function drawWinners(entries, count) {
  const pool = [...entries];
  const winners = [];

  while (winners.length < count && pool.length > 0) {
    const index = Math.floor(Math.random() * pool.length);
    winners.push(pool.splice(index, 1)[0]);
  }

  return winners;
}
