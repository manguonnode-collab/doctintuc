(function () {
  // Tự động lấy domain của server chứa file voice-plugin.js (hoặc bạn có thể điền cứng URL Render)
  const currentScript = document.currentScript;
  const API_BASE =
    currentScript?.getAttribute("data-api") ||
    new URL(currentScript?.src || window.location.href).origin;

  function initVoiceWidgets() {
    const containers = document.querySelectorAll(".ai-news-voice-player");
    containers.forEach((container) => {
      if (container.dataset.initialized === "true") return;
      container.dataset.initialized = "true";

      const targetSelector = container.getAttribute("data-target") || "article";
      const defaultVoice = container.getAttribute("data-voice") || "nu";

      // Sử dụng Shadow DOM để CSS của web tin tức không làm vỡ giao diện plugin
      const shadow = container.attachShadow({ mode: "open" });
      shadow.innerHTML = `
        <style>
          .box {
            font-family: system-ui, -apple-system, sans-serif;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 10px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 10px 14px;
            margin: 12px 0;
            color: #0f172a;
            box-sizing: border-box;
          }
          .btn {
            background: #2563eb;
            color: #fff;
            border: none;
            border-radius: 8px;
            padding: 8px 14px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            transition: background 0.2s;
          }
          .btn:hover { background: #1d4ed8; }
          .btn:disabled { opacity: 0.6; cursor: wait; }
          select {
            border: 1px solid #cbd5e1;
            border-radius: 8px;
            padding: 7px 10px;
            font-size: 13px;
            background: #fff;
            color: #0f172a;
            outline: none;
          }
          .status {
            font-size: 12px;
            color: #64748b;
            margin-left: auto;
          }
          audio {
            width: 100%;
            height: 36px;
            margin-top: 4px;
            display: none;
          }
          audio.show { display: block; }
        </style>
        <div class="box">
          <button class="btn" id="playBtn">▶ Nghe bản tin</button>
          <select id="voiceSelect" title="Chọn giọng đọc">
            <option value="nu" ${defaultVoice === "nu" ? "selected" : ""}>Giọng Nữ</option>
            <option value="nam" ${defaultVoice === "nam" ? "selected" : ""}>Giọng Nam</option>
          </select>
          <select id="speedSelect" title="Tốc độ đọc">
            <option value="-10">Chậm (0.9x)</option>
            <option value="0" selected>Bình thường (1.0x)</option>
            <option value="15">Nhanh (1.15x)</option>
            <option value="30">Rất nhanh (1.3x)</option>
          </select>
          <span class="status" id="statusText">Sẵn sàng</span>
          <audio id="audioEl" controls></audio>
        </div>
      `;

      const playBtn = shadow.getElementById("playBtn");
      const voiceSelect = shadow.getElementById("voiceSelect");
      const speedSelect = shadow.getElementById("speedSelect");
      const statusText = shadow.getElementById("statusText");
      const audioEl = shadow.getElementById("audioEl");

      // Lưu cache âm thanh để đổi lại giọng cũ không cần gọi lại API
      const audioCache = {};

      function getArticleText() {
        const el = document.querySelector(targetSelector);
        if (!el) return "";
        return el.innerText.replace(/\s+/g, " ").trim();
      }

      playBtn.addEventListener("click", async () => {
        const text = getArticleText();
        if (!text) {
          statusText.textContent = "Không tìm thấy nội dung bài viết.";
          return;
        }

        const voice = voiceSelect.value;
        const speed = Number(speedSelect.value);
        const cacheKey = `${voice}_${speed}_${text.length}`;

        if (audioCache[cacheKey]) {
          audioEl.src = audioCache[cacheKey];
          audioEl.classList.add("show");
          audioEl.play();
          statusText.textContent = "Đang phát...";
          return;
        }

        playBtn.disabled = true;
        playBtn.textContent = "Đang tạo giọng...";
        statusText.textContent = "Đang xử lý AI...";

        try {
          const res = await fetch(`${API_BASE}/api/tts`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, voice, speed }),
          });

          if (!res.ok) {
            throw new Error("Không thể kết nối tới API server");
          }

          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          audioCache[cacheKey] = url;

          audioEl.src = url;
          audioEl.classList.add("show");
          audioEl.play();
          statusText.textContent = "Đang phát...";
        } catch (err) {
          statusText.textContent = "Lỗi tạo giọng đọc.";
          console.error(err);
        } finally {
          playBtn.disabled = false;
          playBtn.textContent = "▶ Nghe bản tin";
        }
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initVoiceWidgets);
  } else {
    initVoiceWidgets();
  }
})();