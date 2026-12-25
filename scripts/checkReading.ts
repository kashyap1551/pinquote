import { readBusiness, readConversations, wrongIn } from "../src/lib/day0/rotaplum";

// How many of the invented company's 60 conversations are read right (PQ-58). Free. It prints the number only: the 40 held-out ones are not to be looked at.
// npx tsx scripts/checkReading.ts

const business = readBusiness();
const items = readConversations(true);
const right = items.filter((item) => wrongIn(item, business).length === 0).length;
console.log(`${right} of ${items.length}`);
process.exit(right === items.length ? 0 : 1);
