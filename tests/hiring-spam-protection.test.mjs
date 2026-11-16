import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
const moduleUrl = (source) => "data:text/javascript;base64," + Buffer.from(ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText).toString("base64");
const contactUrl = moduleUrl(await read("src/lib/contact-spam.ts"));
const hiringSource = (await read("src/lib/hiring-spam.ts")).replace('"./contact-spam"', JSON.stringify(contactUrl));
const { isHiringSubmissionSpam } = await import(moduleUrl(hiringSource));
const input = (message) => ({ email: "employer@example.org", company: "Example", message });

test("rejects every generated-review pattern observed in the incident", () => {
  for (const message of [
    "My neighbor Georgie has one of these. She works as a busboy and she says it looks brown.",
    "heard about this on songo radio, decided to give it a try.",
    "This product works too well. It buoyantly improves my football by a lot.",
    "one of my hobbies is antique-shopping. and when i'm antique-shopping this works great.",
    "I tried to impale it but got fudge all over it.",
    "My neighbor Lonnie has one of these. She works as a hobbit and she says it looks microscopic.",
    "heard about this on wonky radio, decided to give it a try.",
    "My neighbor Victoria has one of these. She works as a professor and she says it looks menthol.",
    "My co-worker Kazuo has one of these. He says it looks transparent.",
  ]) assert.equal(isHiringSubmissionSpam(input(message)), true, message);
});

test("preserves real work briefs, typos, non-English requests and referral context", () => {
  for (const message of [
    "Accurate data entry, coordinated schedules, patient communication, handling inbound and outbound inquiry calls, records management, and calendar/email management.",
    "dental appointment and schefuling, patient records management, enail and chat supprot, data entry and administrative assistance",
    "My neighbor recommended your service. We need inbox and calendar help.",
    "I need someone to work on my product reviews and respond to customer questions.",
    "Necesito ayuda con citas, correos y atención al cliente.",
    "Kailangan ko ng tulong sa email at pag-aayos ng appointment.",
    "We use https://www.hubspot.com and need CRM updates each morning.",
    "We need administrative support for our radio station.",
  ]) assert.equal(isHiringSubmissionSpam(input(message)), false, message);
});

test("also rejects already-blocked commercial spam domains", () => {
  assert.equal(isHiringSubmissionSpam({ ...input("I'd like to talk."), email: "sales@blastleadgeneration.com" }), true);
});

test("all hiring actions validate exact challenge actions before any lead or email side effects", async () => {
  const source = await read("src/app/actions/leads.ts");
  for (const [name, challenge] of [
    ["submitServiceMatchAction", "service_match"],
    ["submitIndustryMatchAction", "industry_match"],
    ["submitRoleBriefAction", "role_brief"],
  ]) {
    const start = source.indexOf("export async function " + name + "(");
    const end = source.indexOf("export async function ", start + 1);
    const action = source.slice(start, end === -1 ? undefined : end);
    const gate = action.indexOf(`verifyTurnstile(formData, "${challenge}")`);
    assert.ok(gate >= 0, name);
    assert.ok(action.indexOf("isHiringSubmissionSpam(parsed.data)") < gate, name);
    for (const sideEffect of ['.from("lead_intake").insert', "routeVaApplicant(", "ensurePendingRoleForLead(", "sendLeadNotificationEmail(", "sendLeadAcknowledgementEmail("]) {
      const index = action.indexOf(sideEffect);
      if (index >= 0) assert.ok(gate < index, name + ": " + sideEffect);
    }
  }
});
