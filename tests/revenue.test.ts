import { describe, expect, it } from "vitest";
import { startTable } from "@/app/demo/Revenue";
import { REVENUE } from "@/app/wording";
import { loadDemo } from "@/demo/load";
import demo from "@/demo/revenue.json";
import { viewDemo } from "@/demo/view";
import { effortOf, parseTable, rice, stake, unmatchedRows } from "@/lib/insights/revenue";

const model = loadDemo();
const customers = [
  { id: "C1", name: "Maya", tags: {} },
  { id: "C2", name: "Arjun", tags: {} },
  { id: "C3", name: "Sophie", tags: {} },
];

describe("reading the table", () => {
  it("reads commas, tabs and semicolons, with or without a line that names the columns", () => {
    const rows = [
      { name: "Maya", plan: "Free", value: 0 },
      { name: "Arjun", plan: "Pro", value: 1440 },
    ];
    expect(parseTable("Customer, Plan, Yearly value\nMaya, Free, 0\nArjun, Pro, 1440")).toEqual({ rows, problems: [] });
    expect(parseTable("Maya\tFree\t0\r\nArjun\tPro\t$1,440")).toEqual({ rows, problems: [] });
    expect(parseTable('name;plan;value\n"Maya";"Free";0\nArjun; Pro; 1,440')).toEqual({ rows, problems: [] });
  });

  it("reads thousands and cents, and refuses what it would have to guess at", () => {
    expect(parseTable("A, Pro, 1,200.50\nB, Pro, $ 12,000").rows.map((r) => r.value)).toEqual([1200.5, 12000]);
    for (const value of ["1.200", "1200,50", "-5", "about 900", "1,20", "12k", "1e9", "9999999999999"]) {
      expect(parseTable(`A\tPro\t${value}`), value).toEqual({ rows: [], problems: [{ line: 1, reason: "bad_value" }] });
    }
  });

  it("says which line it could not read, and counts a customer once", () => {
    const table = parseTable("Maya, Free, 10\n\n, Pro, 5\nmaya, Pro, 900\nArjun, Pro, lots");
    expect(table.rows).toEqual([{ name: "Maya", plan: "Free", value: 10 }]);
    expect(table.problems).toEqual([
      { line: 3, reason: "no_name" },
      { line: 4, reason: "repeated" },
      { line: 5, reason: "bad_value" },
    ]);
  });

  it("passes over a line whose value is still to be typed", () => {
    expect(parseTable("Maya, Free, \nArjun, Pro,")).toEqual({ rows: [], problems: [] });
  });
});

describe("revenue at stake", () => {
  const rows = parseTable("maya, Free, 0.1\nARJUN, Pro, 0.2\nNobody, Pro, 5").rows;

  it("adds each customer who raised the theme once, matching names whatever their case", () => {
    expect(stake(["C1", "C2", "C1", "C3"], customers, rows)).toEqual({
      total: 0.3,
      parts: [
        { name: "Arjun", value: 0.2 },
        { name: "Maya", value: 0.1 },
      ],
      missing: ["Sophie"],
    });
  });

  it("names the rows that match no call", () => {
    expect(unmatchedRows(customers, rows)).toEqual(["Nobody"]);
  });

  // The pass bar of PQ-27: every figure can be made again from the table by hand.
  it("gives, for every demo theme, the sum of the table's values of the customers who raised it", () => {
    const table = parseTable(startTable(model, "demo"));
    expect(table.problems).toEqual([]);
    expect(table.rows).toHaveLength(model.customers.length);
    expect(unmatchedRows(model.customers, table.rows)).toEqual([]);
    const byName = new Map(demo.rows.map(([name, , value]) => [name as string, value as number]));
    const nameOf = new Map(model.customers.map((c) => [c.id, c.name]));
    const { problems } = viewDemo(model);
    for (const theme of problems) {
      const raised = new Set(theme.items.map((f) => nameOf.get(f.customerId)!));
      const byHand = [...raised].reduce((sum, name) => sum + byName.get(name)!, 0);
      expect(stake(theme.customerIds, model.customers, table.rows).total, theme.name).toBe(byHand);
    }
    // One figure written out, so that a change to the table or the grouping is seen: Arjun, Sophie, Lukas, Tom and Oskar.
    const bank = problems.find((t) => t.name === "Bank feed reliability issues")!;
    expect(stake(bank.customerIds, model.customers, table.rows).total).toBe(1440 + 5400 + 1080 + 9000 + 4320);
  });

  it("starts a visitor's own table with their customers and no values", () => {
    const own = { ...model, customers: [{ id: "C1", name: "Acme, Inc", tags: { plan: "Pro", country: "" } }] };
    expect(startTable(own, "live")).toBe(`${REVENUE.columns}\nAcme, Inc; Pro; `);
    expect(parseTable(startTable(own, "live"))).toEqual({ rows: [], problems: [] });
  });
});

describe("RICE", () => {
  it("is reach times impact times confidence over effort", () => {
    expect(rice({ customers: 5, meanWeight: 2.6, findings: 5 }, 2)).toBe(32.5);
  });

  it("has no score without an effort above zero", () => {
    for (const typed of [undefined, "", " ", "0", "-2", "two", "Infinity"]) expect(effortOf(typed), String(typed)).toBeNull();
    expect(effortOf(" 1.5 ")).toBe(1.5);
    expect(rice({ customers: 5, meanWeight: 2.6, findings: 5 }, null)).toBeNull();
  });
});
