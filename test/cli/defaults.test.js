const assert = require("assert");

let passed = 0, failed = 0;
async function it(name, fn) {
  try { await fn(); console.log(`    ✓ ${name}`); passed++; }
  catch (e) { console.log(`    ✗ ${name}: ${e.message}`); failed++; }
}

// Capture the SOAP body instead of hitting CUCM (stub before requiring main.js)
let lastBody = "";
global.fetch = async (_url, opts) => {
  lastBody = Buffer.isBuffer(opts.body) ? opts.body.toString("utf8") : String(opts.body);
  return new Response(
    '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"><soapenv:Body>' +
    '<ns1:selectCmDeviceResponse xmlns:ns1="http://schemas.cisco.com/ast/soap"><ns1:selectCmDeviceReturn>' +
    "<ns1:SelectCmDeviceResult><ns1:TotalDevicesFound>0</ns1:TotalDevicesFound></ns1:SelectCmDeviceResult>" +
    "<ns1:StateInfo></ns1:StateInfo></ns1:selectCmDeviceReturn></ns1:selectCmDeviceResponse></soapenv:Body></soapenv:Envelope>",
    { status: 200, headers: { "content-type": "text/xml" } },
  );
};

const RisPort = require("../../main.js");

(async () => {
  console.log("  selectCmDevice defaults");
  const ris = new RisPort("cucm.example.com", "u", "p", {}, false);

  await it("options object without protocol/downloadStatus sends Any, not 'undefined'", async () => {
    await ris.selectCmDevice({
      action: "SelectCmDeviceExt", maxReturned: 10, deviceClass: "Phone",
      model: 255, status: "Any", selectBy: "Name", selectItems: ["SEP001122334455"],
    });
    assert.ok(!lastBody.includes("undefined"), "body contains 'undefined'");
    assert.match(lastBody, /<soap:Protocol>Any<\/soap:Protocol>/);
    assert.match(lastBody, /<soap:DownloadStatus>Any<\/soap:DownloadStatus>/);
  });

  await it("minimal options object fills every criterion", async () => {
    await ris.selectCmDevice({ selectItems: ["SEP001122334455"] });
    assert.ok(!lastBody.includes("undefined"), "body contains 'undefined'");
    assert.match(lastBody, /selectCmDeviceExt/);
    assert.match(lastBody, /<soap:MaxReturnedDevices>1000<\/soap:MaxReturnedDevices>/);
    assert.match(lastBody, /<soap:SelectBy>Name<\/soap:SelectBy>/);
  });

  await it("positional form with omitted trailing args sends Any", async () => {
    await ris.selectCmDevice("SelectCmDeviceExt", 10, "Phone", 255, "Any", "", "Name", ["SEP001122334455"]);
    assert.ok(!lastBody.includes("undefined"), "body contains 'undefined'");
    assert.match(lastBody, /<soap:Protocol>Any<\/soap:Protocol>/);
  });

  await it("explicit values are kept", async () => {
    await ris.selectCmDevice({ selectItems: ["x"], protocol: "SIP", downloadStatus: "Failed", deviceClass: "Phone" });
    assert.match(lastBody, /<soap:Protocol>SIP<\/soap:Protocol>/);
    assert.match(lastBody, /<soap:DownloadStatus>Failed<\/soap:DownloadStatus>/);
    assert.match(lastBody, /<soap:DeviceClass>Phone<\/soap:DeviceClass>/);
  });

  console.log(`\n  ${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
})();
