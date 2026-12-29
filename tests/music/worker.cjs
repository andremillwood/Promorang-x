const { test } = require("node:test");
const assert = require("node:assert/strict");
const { run, template, stop } = require("../../backend/services/musicMail");
const id = "00000000-0000-4000-8000-000000000001";
const job = {
  id,
  lease: id,
  token: id,
  email: "listener@example.invalid",
  items: [{ kind: "vote", song: id }],
};
const env = {
  MUSIC_MAIL_ENABLED: "true",
  VERCEL_ENV: "production",
  RESEND_API_KEY: "fake",
  EMAIL_FROM_ADDRESS: "music@example.invalid",
};
test("disabled by default, including previews", async () => {
  assert.deepEqual(await run(null, {}), { disabled: true });
  assert.deepEqual(await run(null, { ...env, VERCEL_ENV: "preview" }), {
    disabled: true,
  });
});
test("localized links and safe inputs", () => {
  for (const language of ["en", "pt-BR", "es-419"]) {
    const email = template({ ...job, language }, env.EMAIL_FROM_ADDRESS);
    assert.match(email.text, /music\?song=/);
    assert.match(email.headers["List-Unsubscribe"], /\/music\/unsubscribe\//);
  }
  assert.throws(() =>
    template({ ...job, items: [{ kind: "vote", song: "<bad>" }] }),
  );
});
test("only provider receipts count, ambiguous retries reuse idempotency key", async () => {
  let calls = 0;
  const receipts = [];
  const db = {
    rpc: async (name, args) => {
      if (name === "prepare_music_mail") return { data: 1 };
      if (name === "claim_music_mail")
        return { data: ++calls < 3 ? job : null };
      assert.equal(name, "finish_music_mail");
      receipts.push(args.receipt);
      return { data: true };
    },
  };
  const result = await run(db, env, async (url, req) => {
    assert.equal(req.headers["Idempotency-Key"], "music-" + id);
    if (calls === 1) throw Error("timeout");
    return { ok: true, json: async () => ({ id: "test-id" }) };
  });
  assert.deepEqual(receipts, [null, "test-id"]);
  assert.equal(result.accepted, 1);
  assert.equal(await stop(db, "invalid"), false);
});
