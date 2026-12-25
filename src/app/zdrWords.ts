import { LIVE, PRIVACY, SPEC, ZDR } from "./wording";

// PQ-49: which words the site shows. With the setting SPEC_ZDR off (the default) they are the ones in PRIVACY, SPEC and LIVE; with it on, the
// spec step goes through OpenRouter and the words in ZDR take the place of the ones that say it goes to Anthropic. next.config.ts puts "on"
// into PINQUOTE_ZDR_WORDS when the site is built with the setting on; the flag is read where it is used, so that a test can pass either value.

export const zdrWordsOn = (flag: string | undefined = process.env.PINQUOTE_ZDR_WORDS): boolean => flag === "on";

export const specNote = (on = zdrWordsOn()): string => (on ? ZDR.specNote : SPEC.liveNote);

export const consent = (on = zdrWordsOn()): string => (on ? ZDR.consent : LIVE.consent);

/**
 * The privacy page. On, three things change: lines 3 and 4 of "In short"; the paragraph on the account's setting at OpenRouter; the paragraph
 * on "Draft the spec" (and the one after it, which is dropped); and the section on Anthropic, which is replaced by the one on who runs the model.
 * They are found by place, and tests/zdrWords.test.ts holds each place to the section it must be.
 */
export function privacyWords(on = zdrWordsOn()) {
  if (!on) return PRIVACY;
  const [openRouter, sent, anthropic] = [3, 4, 6].map((at) => PRIVACY.sections[at]);
  const sections = PRIVACY.sections.map((section) => {
    if (section === openRouter) return { ...section, text: [section.text[0], section.text[1], ZDR.openRouterChecked] };
    if (section === sent) return { ...section, text: [section.text[0], section.text[1], section.text[2], ZDR.sentSpec, section.text[5]] };
    if (section === anthropic) return ZDR.whoRuns;
    return section;
  });
  return { ...PRIVACY, inShort: [PRIVACY.inShort[0], PRIVACY.inShort[1], ZDR.inShort[0], ZDR.inShort[1], PRIVACY.inShort[4], PRIVACY.inShort[5]], sections };
}
