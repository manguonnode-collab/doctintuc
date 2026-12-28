const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { EdgeTTS } = require("node-edge-tts");

const app = express();
const PORT = process.env.PORT || 3000;

// Cho phép mọi trang web tin tức bên ngoài gọi API (CORS)
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

const VOICE_MAP = {
  nu: "vi-VN-HoaiMyNeural",   // Giọng Nữ
  nam: "vi-VN-NamMinhNeural", // Giọng Nam
};

// API tạo giọng đọc cho plugin
app.post("/api/tts", async (req, res) => {
  try {
    const {
      text = "",
      voice = "nu", // 'nam' hoặc 'nu'
      speed = 0,    // -50 đến +50 (%)
    } = req.body;

    const cleanText = text.replace(/\s+/g, " ").trim();
    if (!cleanText) {
      return res.status(400).json({ error: "Không có nội dung bài viết để đọc." });
    }

    const voiceId = VOICE_MAP[voice] || VOICE_MAP.nu;
    const finalRate = Math.max(-50, Math.min(50, Number(speed) || 0));
    const rateStr = `${finalRate >= 0 ? "+" : ""}${finalRate}%`;

    const tts = new EdgeTTS({
      voice: voiceId,
      lang: "vi-VN",
      outputFormat: "audio-24khz-48kbitrate-mono-mp3",
      rate: rateStr,
      pitch: "+0Hz",
      volume: "+0%",
      timeout: 45000,
    });

    const tempFile = path.join(
      os.tmpdir(),
      `news_tts_${Date.now()}_${Math.random().toString(36).slice(2)}.mp3`
    );

    await tts.ttsPromise(cleanText, tempFile);

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Disposition", 'inline; filename="ban-tin.mp3"');

    const stream = fs.createReadStream(tempFile);
    stream.pipe(res);
    stream.on("close", () => fs.unlink(tempFile, () => {}));
    stream.on("error", () => {
      fs.unlink(tempFile, () => {});
      if (!res.headersSent) res.status(500).json({ error: "Lỗi phát luồng âm thanh." });
    });
  } catch (err) {
    console.error("TTS Error:", err);
    return res.status(500).json({ error: "Không thể tạo giọng đọc AI." });
  }
});
app.get("/health", (req, res) => {
  res.status(200).send("OK");
});
app.listen(PORT, () => {
  console.log(`AI Voice Plugin API đang chạy tại: http://localhost:${PORT}`);
  console.log(`File nhúng plugin: http://localhost:${PORT}/voice-plugin.js`);
});