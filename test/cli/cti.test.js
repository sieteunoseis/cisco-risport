const assert = require("assert");

let passed = 0, failed = 0, total = 0;
function describe(name, fn) { console.log(`  ${name}`); fn(); }
function it(name, fn) {
  total++;
  try { fn(); console.log(`    ✓ ${name}`); passed++; }
  catch (e) { console.log(`    ✗ ${name}: ${e.message}`); failed++; }
}

const { normalizeSelectAppBy } = require("../../cli/commands/cti.js");
const { ctiFaultMessage } = require("../../main.js");

describe("normalizeSelectAppBy", () => {
  it("defaults to AppId when empty", () => {
    assert.strictEqual(normalizeSelectAppBy(""), "AppId");
    assert.strictEqual(normalizeSelectAppBy(undefined), "AppId");
  });

  it("fixes the case CUCM requires", () => {
    assert.strictEqual(normalizeSelectAppBy("AppID"), "AppId");
    assert.strictEqual(normalizeSelectAppBy("userid"), "UserId");
    assert.strictEqual(normalizeSelectAppBy("APPIPV4ADDRESS"), "AppIPV4Address");
  });

  it("rejects values CUCM does not accept", () => {
    assert.throws(() => normalizeSelectAppBy("AppName"), /Invalid --select-by "AppName"/);
  });
});

describe("ctiFaultMessage", () => {
  it("explains the bare 'unknown' fault", () => {
    const msg = ctiFaultMessage("unknown", 500, "AppName");
    assert.match(msg, /HTTP 500/);
    assert.match(msg, /got "AppName"/);
  });

  it("passes a real fault string through", () => {
    const real = "ERROR: Invalid ip address  in selection Item.";
    assert.strictEqual(ctiFaultMessage(real, 500, "AppIPV4Address"), real);
  });
});

console.log(`\n  ${passed}/${total} passed`);
process.exitCode = failed > 0 ? 1 : 0;
