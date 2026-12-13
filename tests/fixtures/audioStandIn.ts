import { OPENROUTER_URL } from "../../src/lib/ai/openrouter";
import { GROQ_AUDIO_URL } from "../../src/lib/ai/transcribe";

/** For the dry run: the three services, answering here with made-up words. Nothing leaves this computer. */
const MADE_UP = Array.from({ length: 12 }, (_, i) => `A made-up sentence number ${i + 1}.`);

export const audioStandIn: typeof fetch = async (input) => {
  const url = String(input);
  if (url === GROQ_AUDIO_URL) return Response.json({ text: MADE_UP.join(" ") });
  if (url === OPENROUTER_URL) {
    const turns = MADE_UP.map((text, i) => ({ speaker: i % 2 ? "customer" : "interviewer", text }));
    return Response.json({ choices: [{ message: { content: JSON.stringify({ turns }) }, finish_reason: "stop" }], usage: { prompt_tokens: 0, completion_tokens: 0, cost: 0 } });
  }
  return Response.json({ id: "msg_dry", type: "message", role: "assistant", model: "dry", content: [{ type: "text", text: JSON.stringify({ turns: [{ from: 1, speaker: "customer" }] }) }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 0, output_tokens: 0 } });
};
