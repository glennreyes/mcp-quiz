import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "./server.ts";

let client: Client;

beforeEach(async () => {
  const server = createServer();
  client = new Client({ name: "test", version: "0.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
});

afterEach(async () => {
  await client.close();
});

const callQuiz = (args: Record<string, unknown>) => client.callTool({ name: "mcp-quiz", arguments: args });

const question = (correctIndex: number) => ({
  id: "q1",
  question: "What does MCP stand for?",
  options: ["Model Context Protocol", "Message Control Protocol"],
  correctIndex,
});

describe("questions", () => {
  test("accepts a correctIndex that points to an option", async () => {
    const result = await callQuiz({ difficulty: "easy", questions: [question(1)] });
    expect(result.isError).toBeFalsy();
  });

  test("rejects a correctIndex past the last option", async () => {
    const result = await callQuiz({ difficulty: "easy", questions: [question(2)] });
    expect(result.isError).toBe(true);
  });
});

describe("results", () => {
  test("accepts a perfect score", async () => {
    const result = await callQuiz({ step: "results", correctCount: 5, totalCount: 5 });
    expect(result.isError).toBeFalsy();
  });

  test("rejects more correct answers than questions", async () => {
    const result = await callQuiz({ step: "results", correctCount: 6, totalCount: 5 });
    expect(result.isError).toBe(true);
  });
});
