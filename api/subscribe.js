import crypto from "node:crypto";

const LIST_ID = "1429049";
const BASE_URL = "https://api.responder.co.il/main";

function buildAuth() {
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const cSecretHash = crypto.createHash("md5").update(process.env.RESPONDER_C_SECRET + nonce).digest("hex");
  const uSecretHash = crypto.createHash("md5").update(process.env.RESPONDER_U_SECRET + nonce).digest("hex");
  return [
    "c_key=" + encodeURIComponent(process.env.RESPONDER_C_KEY),
    "c_secret=" + encodeURIComponent(cSecretHash),
    "u_key=" + encodeURIComponent(process.env.RESPONDER_U_KEY),
    "u_secret=" + encodeURIComponent(uSecretHash),
    "nonce=" + encodeURIComponent(nonce),
    "timestamp=" + encodeURIComponent(timestamp),
  ].join(",");
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { name, email } = req.body || {};

  if (!name || !email) {
    return res.status(400).json({ error: "שם ואימייל הם שדות חובה" });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: "כתובת אימייל לא תקינה" });
  }

  try {
    const subscriber = { NAME: name, EMAIL: email };
    const params = new URLSearchParams();
    params.append("subscribers", JSON.stringify([subscriber]));

    const response = await fetch(`${BASE_URL}/lists/${LIST_ID}/subscribers`, {
      method: "POST",
      headers: {
        Authorization: buildAuth(),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(JSON.stringify(data));
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Responder API error:", error.message);
    return res.status(500).json({ error: "שגיאה בהרשמה, נסי שוב" });
  }
}
