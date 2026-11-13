import { auth, defineMcp } from "@lovable.dev/mcp-js";
import searchGroups from "./tools/search-groups";
import listMyChannels from "./tools/list-my-channels";
import listCategories from "./tools/list-categories";

const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "telegram-hub-brasil",
  title: "Telegram Hub Brasil",
  version: "0.1.0",
  instructions: "Tools for the GruposTelegram directory: search approved groups/channels, list categories, and list your own submissions.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [searchGroups, listCategories, listMyChannels],
});
