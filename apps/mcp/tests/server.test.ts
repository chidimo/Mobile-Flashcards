import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { readDeckFromHash } from "@flashcards/shared";
import { createServer } from "../src/server";

const connect = async () => {
  const [a, b] = InMemoryTransport.createLinkedPair();
  await createServer("https://example.test/make").connect(a);
  const client = new Client({ name: "test", version: "0" });
  await client.connect(b);
  return client;
};

const textOf = (r: unknown) =>
  (r as { content: { text: string }[] }).content[0].text;

test("create_deck returns a link that round-trips the deck", async () => {
  const client = await connect();
  const result = await client.callTool({
    name: "create_deck",
    arguments: {
      title: "CSS ✓",
      cards: [{ question: "What is `gap`?", answer: "Space between items" }],
    },
  });
  assert.notEqual(result.isError, true);
  const text = textOf(result);
  const link = text.match(/https:\/\/example\.test\/make(#\S+)/);
  assert.ok(link);
  const json = readDeckFromHash(link[1]);
  assert.ok(json);
  const deck = JSON.parse(json);
  assert.equal(deck.title, "CSS ✓");
  assert.equal(deck.passMark, 70);
  assert.equal(deck.questions[0].answer, "Space between items");
  assert.match(deck.questions[0].id, /^[0-9a-f-]{36}$/);
});

test("create_deck reports an invalid deck as a tool error", async () => {
  const client = await connect();
  const result = await client.callTool({
    name: "create_deck",
    arguments: {
      title: "  ",
      cards: [{ question: "Q", answer: "  " }],
    },
  });
  assert.equal(result.isError, true);
  assert.match(textOf(result), /title/);
  assert.match(textOf(result), /Card 1/);
});
