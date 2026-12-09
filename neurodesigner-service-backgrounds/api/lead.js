export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = req.body || {};

  // Honeypot: если это поле заполнено, молча принимаем заявку,
  // но не пересылаем её — так отсеивается часть спама.
  if (body.website) {
    return res.status(200).json({ ok: true });
  }

  const clean = (value, maxLength) =>
    typeof value === "string"
      ? value.trim().slice(0, maxLength)
      : "";

  const name = clean(body.name, 100);
  const contact = clean(body.contact, 200);
  const formats = clean(body.formats, 300);
  const message = clean(body.message, 3000);

  if (!name || !contact) {
    return res.status(400).json({ error: "Заполните имя и контакт" });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return res.status(500).json({ error: "Сервис заявок не настроен" });
  }

  const text = [
    "Новая заявка с сайта Neurodesigner",
    "",
    `Имя: ${name}`,
    `Контакт: ${contact}`,
    `Форматы: ${formats || "не указаны"}`,
    `О задаче: ${message || "не указано"}`
  ].join("\n");

  try {
    const tgResponse = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text })
      }
    );

    if (!tgResponse.ok) {
      return res.status(502).json({ error: "Не удалось передать заявку в Telegram" });
    }

    return res.status(200).json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Ошибка отправки заявки" });
  }
}
