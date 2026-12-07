const aiService = require("../services/aiService");

const extractOrderText = async (req, res) => {
  const rawChat = typeof req.body?.raw_chat === "string" ? req.body.raw_chat.trim() : "";
  if (rawChat.length < 10) {
    return res.status(400).json({ message: "Tempel percakapan minimal 10 karakter untuk diekstrak." });
  }

  try {
    return res.json(await aiService.extractOrderText(rawChat));
  } catch (err) {
    console.error("Error extracting order chat:", err.message);
    return res.status(err.status || 502).json({ message: err.message || "Ekstraksi pesanan gagal." });
  }
};

module.exports = { extractOrderText };
