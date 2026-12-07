import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer, MAKE_URL } from "./server";

await createServer(process.env.FLASHCARDS_MAKE_URL ?? MAKE_URL).connect(
  new StdioServerTransport(),
);
