# PQ-49: what Google's and Amazon's own pages say about keeping prompts and outputs of Claude models

Read on **2026-12-16** by the builder (an AI), first through a page reader and then again directly: every quotation below was searched for, word for word, in the page as the server sent it that day, and found. Nothing here is from memory. The pages change; read them again on the day `SPEC_ZDR` is switched on.

**The question.** With `SPEC_ZDR` on, a spec draft goes through OpenRouter to Claude Haiku 5.5 on one of two endpoints that OpenRouter's list of zero-data-retention endpoints names: Google (Vertex AI, tag `google-vertex/global`) and Amazon Bedrock (tag `amazon-bedrock`), both with `safety_retention: false` in the list as read on 2026-12-16 (https://openrouter.ai/api/v1/endpoints/zdr). Do the two companies' own pages say they keep prompts and outputs?

**The short answer.** Neither company's page settles it for Claude Haiku 5.5 by name. Google's says Haiku without the Cyber Verification Program is not logged for 30 days, and puts Haiku 5.5 among the logged models only when that program is switched on. Amazon's says Bedrock does not share content with model providers, and may keep inputs and outputs for abuse detection under its `default` setting, but does not name Haiku 5.5 and does not say which setting OpenRouter uses. The only statement that this endpoint keeps nothing is OpenRouter's list. The privacy words say so.

## Google (Vertex AI)

1. **Data governance**, https://docs.cloud.google.com/vertex-ai/generative-ai/docs/data-governance, section "Partner models", "Anthropic's Claude models":
   - “By default, Google-managed Claude Opus, Claude Sonnet, and Claude Haiku models without Anthropic's Cyber Verification Program (CVP) enabled aren't subject to 30-day abuse-monitoring logging, and they require no ZDR enrollment.”
   - “However, Claude Fable models, Claude Mythos models, and any Claude model with CVP enabled are designated as Advanced AI under the Advanced AI Safety Addendum.” Then: “Consequently, Google Cloud logs prompts and responses for these models by default. This data is retained for up to 30 days to conduct safety and abuse monitoring.”
   - “Anthropic defines Zero Data Retention (ZDR) and program eligibility” (the page makes “program eligibility” a link to Anthropic's page). Then: “Google doesn't define ZDR for these models.”
   - Section "Training restriction": “Google won't use your data to train or fine-tune any AI/ML models without your prior permission or instruction.”
   - The table in the same section, row "Claude Opus, Claude Sonnet, and Claude Haiku (Google-managed, without CVP)": default prompt and response retention "None (no 30-day abuse-monitoring logging)"; how to get ZDR "No enrollment needed."
   - Also: “Claude prompt caching is opt-in per request with no implicit caching.” This site does not ask for caching.
2. **Abuse monitoring**, https://docs.cloud.google.com/vertex-ai/generative-ai/docs/learn/abuse-monitoring, section "Non-Google Advanced AI models", "Services in scope": “Claude Opus >=4.7, Sonnet >=5, and Haiku >=5.5 when advancedAiEnabled” (then: `advanced_ai_enabled` in proto and SDKs) “is set to true in the publisher model configuration for use within Anthropic's Cyber Verification Program (CVP).” And: “All other usage of Google-managed Claude models (including Opus, Sonnet, and Haiku without CVP enabled) is out of scope of the Advanced AI Safety Addendum.” Under "Partner-specific terms", "Anthropic", "Data retention": “By default, prompts and responses for Google-managed Anthropic models designated as Advanced AI … are retained for up to 30 days for safety and abuse monitoring. As required by Anthropic, you must enable sharing this data with Anthropic.”
3. **What the pages do not say:** whether CVP is on for Haiku 5.5 on the endpoint OpenRouter uses (a project setting that OpenRouter, not this site, holds). Neither page shows a "last updated" date.

## Amazon (Bedrock)

1. **Data retention**, https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html, section "Data retention modes":
   - “Amazon Bedrock doesn't share your content with model providers under any mode.”
   - Mode `none`: “Amazon Bedrock doesn't write your inputs or outputs to durable storage or share them with the model provider”, and “A model that requires retention is unavailable under this mode”.
   - Mode `default`: “Default means the data retention policy of the model applies. Actual retention depends on the model.” and “AWS may retain your inputs and outputs for abuse detection. The model provider doesn't receive them.”
   - In the note at the top: “Claude models released before Claude Fable 5 don't require data retention.”
2. **FAQ**, https://aws.amazon.com/bedrock/faqs/, section "Security": “With Amazon Bedrock, your content is not used to improve the base models and is not shared with any model providers.”
3. **Data protection**, https://docs.aws.amazon.com/bedrock/latest/userguide/data-protection.html: “Because the model providers don't have access to those accounts, they don't have access to Amazon Bedrock logs or to customer prompts and completions.” (Not used on the privacy page.)
4. **What the pages do not say:** Claude Haiku 5.5 is not named on the data-retention page (a search of the page for "Haiku 5.5" found nothing), so whether it is among the models that require retention is not stated. Nor do they say which mode OpenRouter's account uses. The page's retention periods are given only for the models that require review (up to 30 days); none is given for `default`. Neither page shows a date.
5. **Not read:** the AWS security blog post on enforcing zero data retention (https://aws.amazon.com/blogs/security/enforce-zero-data-retention-on-amazon-bedrock-with-bedrock-projects-and-service-control-policies/): the page returned only its navigation. The page "Amazon Bedrock abuse detection", which the data-retention page names as the place that lists the models that require retention, was not read.

## What this changes in the words

The draft in `private/PQ-43-privacy-words.md` said the spec step "is asked to use endpoints with zero data retention" and left Google's and Amazon's own pages to be read. They are read now, and they do not confirm zero retention for this model; so the words in `src/app/wording.ts` (`ZDR`) say "endpoints it lists as having zero data retention" (OpenRouter's claim, not ours), quote both companies, and say plainly what neither page settles.
