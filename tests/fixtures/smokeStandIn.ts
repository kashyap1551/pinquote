import { MESSAGES_URL } from "../../src/lib/day0/smoke";

/** For the dry run: both services, answering here with made-up text. Nothing leaves this computer. */
export const standIn: typeof fetch = async (input, init) => {
  const { messages } = JSON.parse(String(init?.body)) as { messages: { content: string }[] };
  const user = messages[messages.length - 1].content;
  // The first quote the call's prompt or the question holds, so that the gates let something through.
  const line = /\b(L\d+) \[customer\] [^:\n]+: ([^\n]{40,})/.exec(user);
  const claim = [{ text: "A made-up claim.", ids: [/"id":\s*"(F\d+)"/.exec(user)?.[1] ?? "F1"] }];
  const answer = JSON.stringify({
    findings: line ? [{ kind: "pain", severity: "major", summary: "A made-up finding.", quote: line[2], lines: [line[1]] }] : [],
    themes: [{ name: "A made-up theme", finding_ids: ["F1"] }],
    sentences: claim,
    problem: claim,
    stories: [],
    metric: [],
    risks: [],
    questions: [],
  });
  return String(input) === MESSAGES_URL
    ? Response.json({ id: "msg_dry", type: "message", role: "assistant", model: "dry", content: [{ type: "text", text: answer }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 0, output_tokens: 0 } })
    : Response.json({ choices: [{ message: { content: answer }, finish_reason: "stop" }], usage: { prompt_tokens: 0, completion_tokens: 0 } });
};
