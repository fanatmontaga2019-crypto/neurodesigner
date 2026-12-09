export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};

  // A simple honeypot to discard basic automated submissions.
  if (typeof body.website === "string" && body.website.trim()) {
    return res.status(200).json({ ok: true });
  }

  const clean = (value, max) =>
    typeof value === "string" ? value.trim().slice(0, max) : "";

  const name = clean(body.name, 100);
  const contact = clean(body.contact, 200);
  const formats = clean(body.formats, 300) || "Не указаны";
  const message = clean(body.message, 3000) || "Не указано";

  if (!name || !contact || body.consent !== true) {
    return res.status(400).json({ ok: false, error: "Проверьте обязательные поля" });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error("Telegram lead handler is missing required environment variables");
    return res.status(500).json({ ok: false, error: "Сервис заявок временно недоступен" });
  }

  const receivedAt = new Date().toISOString();
  const consentVersion = "2026-12-09";
  const text = [
    "Новая заявка с сайта Neurodesigner",
    `Согласие: подтверждено; редакция ${consentVersion}; принято ${receivedAt} (UTC)`,
    "",
    `Имя: ${name}`,
    `Контакт для ответа: ${contact}`,
    `Форматы: ${formats}`,
    "О проекте:",
    message
  ].join("\n");

  try {
    const telegramResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text })
    });

    if (!telegramResponse.ok) {
      const detail = await telegramResponse.text();
      console.error("Telegram sendMessage failed:", telegramResponse.status, detail.slice(0, 500));
      return res.status(502).json({ ok: false, error: "Не удалось отправить заявку в Telegram" });
    }

    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Telegram request failed:", error);
    return res.status(502).json({ ok: false, error: "Не удалось отправить заявку в Telegram" });
  }
}
