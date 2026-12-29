"use strict";
const labels = {
  en: [
    "Your PROMORANG Music update",
    "A song you published received fan votes",
    "A curator added your song to a playlist",
    "New music from a publisher you follow",
    "A new week of voting is open",
    "Stop Music emails",
  ],
  "es-419": [
    "Novedades de PROMORANG Música",
    "Tu canción recibió votos",
    "Agregaron tu canción a una playlist",
    "Nueva música de un editor que sigues",
    "Abrió la votación semanal",
    "Cancelar correos de música",
  ],
  "pt-BR": [
    "Novidades do PROMORANG Música",
    "Sua música recebeu votos",
    "Sua música entrou em uma playlist",
    "Nova música de um editor que você segue",
    "A votação semanal está aberta",
    "Cancelar emails de música",
  ],
};
const kinds = ["vote", "playlist", "release", "chart"];
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

function template(job, from) {
  const copy = labels[job.language] || labels.en;
  if (!uuid.test(job.token) || !job.items.length) throw Error("Invalid job");
  const unsubscribe =
    "https://api.promorang.co/api/email/music/unsubscribe/" + job.token;
  const links = job.items.map(({ kind, song }) => {
    const index = kinds.indexOf(kind);
    if (index < 0 || (kind !== "chart" && !uuid.test(song)))
      throw Error("Invalid music item");
    const href =
      "https://www.promorang.co/music?" +
      (kind === "chart" ? "tab=chart" : "song=" + song);
    return { title: copy[index + 1], href };
  });
  return {
    from,
    to: [job.email],
    subject: copy[0],
    headers: {
      "List-Unsubscribe": "<" + unsubscribe + ">",
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
    text: [
      copy[0],
      ...links.map((i) => i.title + " — " + i.href),
      copy[5] + " — " + unsubscribe,
    ].join("\n\n"),
    html:
      '<div style="background:#101010;color:#faf8f5;padding:32px;font-family:Arial,sans-serif"><b style="color:#ff752d">PROMORANG</b><h1>' +
      copy[0] +
      "</h1>" +
      links
        .map(
          (i) =>
            '<p style="padding:12px 0"><a style="color:white" href="' +
            i.href +
            '">' +
            i.title +
            " ↗</a></p>",
        )
        .join("") +
      '<a style="color:#ccc" href="' +
      unsubscribe +
      '">' +
      copy[5] +
      "</a></div>",
  };
}

async function run(db, env = process.env, send = globalThis.fetch) {
  if (env.MUSIC_MAIL_ENABLED !== "true" || env.VERCEL_ENV !== "production")
    return { disabled: true };
  const from = env.EMAIL_FROM_ADDRESS;
  if (!db || !env.RESEND_API_KEY || !from || /@resend\.dev/i.test(from))
    throw Error("Mail configuration incomplete");
  const prepared = await db.rpc("prepare_music_mail");
  if (prepared.error) throw Error("Preparation failed");
  const summary = { prepared: prepared.data, accepted: 0, failed: 0 };
  const deadline = Date.now() + 12000;
  for (let i = 0; i < 15 && Date.now() < deadline; i++) {
    const { data: job, error } = await db.rpc("claim_music_mail");
    if (error) throw Error("Claim failed");
    if (!job) break;
    let receipt = null;
    try {
      const response = await send("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(4000),
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + env.RESEND_API_KEY,
          "Idempotency-Key": "music-" + job.id,
        },
        body: JSON.stringify(template(job, from)),
      });
      if (response.ok) {
        const result = await response.json();
        if (typeof result.id === "string" && result.id) receipt = result.id;
      }
    } catch {
      /* The provider may have accepted a timed out request. Reuse the same key. */
    }
    const closed = await db.rpc("finish_music_mail", {
      job: job.id,
      claim: job.lease,
      receipt,
    });
    if (closed.error || !closed.data) throw Error("Lease expired");
    if (receipt) summary.accepted++;
    else summary.failed++;
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  return summary;
}
async function stop(db, token) {
  if (!uuid.test(token) || !db) return false;
  const { error } = await db.rpc("stop_music_mail", { secret: token });
  return !error;
}
module.exports = { template, run, stop };
