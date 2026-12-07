# Mobile Flashcards MCP server

A small [MCP](https://modelcontextprotocol.io) server with one tool, `create_deck`. The AI turns a page or chat into cards; the tool validates them with the same code as the website (`@flashcards/shared`) and returns a link to the deck maker with the deck filled in. The person presses **Send to my app** there. Nothing is saved or stored by the server.

See `docs/plans/2026-12-06-chat-plugin-idea.md` for the bigger picture (this is "option 3": hand the deck back as a link).

## Use it (Claude Desktop or Claude Code)

```
yarn --cwd apps/mcp install
yarn mcp:build
```

Claude Desktop, `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "mobile-flashcards": {
      "command": "node",
      "args": ["/absolute/path/to/apps/mcp/dist/index.mjs"]
    }
  }
}
```

Claude Code:

```
claude mcp add mobile-flashcards -- node /absolute/path/to/apps/mcp/dist/index.mjs
```

Then ask: "Make a Mobile Flashcards deck from this page."

`FLASHCARDS_MAKE_URL` overrides the deck maker address (default `https://flashcards.chidiorji.com/make`), e.g. for local testing.

## Develop

```
yarn mcp:typecheck
yarn mcp:test
```
