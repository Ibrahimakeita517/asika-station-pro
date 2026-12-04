import assert from "node:assert/strict";
import test from "node:test";
import {
  SUPPORTED_CURRENCIES,
  convertFromXof,
  convertToXof,
  formatCompanyCurrency,
} from "./currency-shared.ts";

const rates = { FCFA: 1 };

test("FCFA is the only supported currency and XOF amounts remain unchanged", () => {
  assert.deepEqual(SUPPORTED_CURRENCIES, ["FCFA"]);
  assert.equal(convertFromXof(100_000, "FCFA", rates), 100_000);
  assert.equal(convertToXof(100_000, "FCFA", rates), 100_000);
});

test("amounts are formatted in FCFA", () => {
  assert.match(formatCompanyCurrency(100_000, "FCFA", rates), /FCFA/);
});
