import sample from "../../src/demo/sample.json";
import { SPEC_PATH, TRANSCRIBE_PATH } from "../../src/lib/live/limits";

/** For the dry run and the tests: the site's two routes, answering here with the sample's own sentences. Nothing leaves this computer. */
export const siteStandIn: typeof fetch = async (input, init) => {
  const { pathname } = new URL(String(input));
  if (pathname === TRANSCRIBE_PATH) return Response.json({ units: sample.units });
  if (pathname === SPEC_PATH) {
    const { quotes } = JSON.parse(String(init?.body)) as { quotes: { id: string }[] };
    const claim = [{ text: "A made-up claim.", ids: [quotes[0].id] }];
    return Response.json({ sections: { problem: claim, stories: [], metric: [], risks: [], questions: [] }, dropped: 0 });
  }
  return new Response("{}", { status: 404 });
};
