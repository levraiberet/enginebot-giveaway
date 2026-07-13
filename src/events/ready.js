import { Events } from "discord.js";

// Fired once, right after the bot logs in. A good place for a startup log so you can see in
// the bothosting console that everything came up.

export default {
  name: Events.ClientReady,
  once: true,

  run(client) {
    console.log(`Logged in as ${client.user.tag}. Ready.`);
  },
};
