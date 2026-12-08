// What a run has used, per model. Plain data, so that it can be saved and continued.

export type Usage = { calls: number; promptTokens: number; completionTokens: number };

export type LedgerData = Record<string, Usage>;

const nothing = (): Usage => ({ calls: 0, promptTokens: 0, completionTokens: 0 });

export const tokensOf = (usage: Usage): number => usage.promptTokens + usage.completionTokens;

export class Ledger {
  private readonly models = new Map<string, Usage>();

  constructor(saved: LedgerData = {}) {
    for (const [model, usage] of Object.entries(saved)) this.models.set(model, { ...usage });
  }

  /** One answered request. */
  record(model: string, promptTokens: number, completionTokens: number): void {
    const usage = this.usage(model);
    this.models.set(model, { calls: usage.calls + 1, promptTokens: usage.promptTokens + promptTokens, completionTokens: usage.completionTokens + completionTokens });
  }

  usage(model: string): Usage {
    return { ...(this.models.get(model) ?? nothing()) };
  }

  total(): Usage {
    return [...this.models.values()].reduce(
      (sum, u) => ({ calls: sum.calls + u.calls, promptTokens: sum.promptTokens + u.promptTokens, completionTokens: sum.completionTokens + u.completionTokens }),
      nothing(),
    );
  }

  toJSON(): LedgerData {
    return Object.fromEntries([...this.models].map(([model, usage]) => [model, { ...usage }]));
  }

  lines(): string[] {
    const line = (name: string, u: Usage) => `${name}: ${u.calls} requests, ${u.promptTokens} prompt + ${u.completionTokens} completion = ${tokensOf(u)} tokens`;
    return [...[...this.models].map(([model, usage]) => line(model, usage)), line("total", this.total())];
  }
}
