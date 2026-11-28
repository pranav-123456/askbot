// AskBot frontend: sends the conversation to the backend and shows the reply.
const chatEl = document.getElementById("chat");
const emptyEl = document.getElementById("empty");
const form = document.getElementById("form");
const input = document.getElementById("input");
const sendBtn = document.getElementById("send");
const statusEl = document.getElementById("status");

let history = []; // [{ role: "user" | "model", text }]

// --- tiny, safe markdown: escape HTML, then code blocks, inline code, bold ---
function render(text) {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return esc
    .replace(/```[\w-]*\n?([\s\S]*?)```/g, "<pre><code>$1</code></pre>")
    .replace(/`([^`\n]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

function addMessage(role, text, extraClass = "") {
  emptyEl.style.display = "none";
  const div = document.createElement("div");
  div.className = `msg ${role} ${extraClass}`.trim();
  div.innerHTML = render(text);
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
  return div;
}

function showTyping() {
  const div = document.createElement("div");
  div.className = "msg model typing";
  div.innerHTML = "<span></span><span></span><span></span>";
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
  return div;
}

async function ask(question) {
  history.push({ role: "user", text: question });
  addMessage("user", question);
  sendBtn.disabled = true;
  const typing = showTyping();

  try {
    const res = await fetch(`${window.API_URL}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history }),
    });
    const data = await res.json();
    typing.remove();
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    history.push({ role: "model", text: data.reply });
    addMessage("model", data.reply);
  } catch (err) {
    typing.remove();
    history.pop(); // drop the failed question so it can be retried
    addMessage("model", "⚠️ " + err.message, "error");
  } finally {
    sendBtn.disabled = false;
    input.focus();
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = input.value.trim();
  if (!q || sendBtn.disabled) return;
  input.value = "";
  input.style.height = "auto";
  ask(q);
});

// Enter = send, Shift+Enter = newline; auto-grow textarea
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    form.requestSubmit();
  }
});
input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = input.scrollHeight + "px";
});

document.querySelectorAll(".chip").forEach((chip) =>
  chip.addEventListener("click", () => ask(chip.textContent))
);

document.getElementById("clear").addEventListener("click", () => {
  history = [];
  chatEl.querySelectorAll(".msg").forEach((m) => m.remove());
  emptyEl.style.display = "";
});

// Health check so you can see whether the backend + key are working
fetch(`${window.API_URL}/api/health`)
  .then((r) => r.json())
  .then((d) => {
    statusEl.textContent = d.keyConfigured ? `● online (${d.model})` : "● no API key";
    statusEl.className = "status " + (d.keyConfigured ? "ok" : "bad");
  })
  .catch(() => {
    statusEl.textContent = "● backend offline";
    statusEl.className = "status bad";
  });
