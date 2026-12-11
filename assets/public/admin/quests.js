"use strict";

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character],
    );

  const readToken = () => {
    try {
      const own = localStorage.getItem("admin_token");
      if (own) return own;
      if (sessionStorage.getItem("admin_skip_client")) return null;
      const client = localStorage.getItem("token");
      return client ? JSON.parse(client) : null;
    } catch {
      return null;
    }
  };

  const request = async (path, options = {}) => {
    const headers = { ...(options.headers || {}) };
    const token = readToken();
    if (token) headers.Authorization = token;
    if (options.body) headers["Content-Type"] = "application/json";
    const response = await fetch(`/api/v9${path}`, { ...options, headers });
    const data = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(data?.message || `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return data;
  };

  const TASKS = {
    MESSAGE: "Send messages",
    REACTION: "Add reactions",
    VOICE_MINUTE: "Spend time in voice",
  };

  const fmt = (value) => (value ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—");

  const toLocalInput = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (number) => String(number).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  const badgeOptions = (badges, selected) =>
    [`<option value="">No badge</option>`]
      .concat(
        badges.map(
          (badge) =>
            `<option value="${esc(badge.id)}" ${String(badge.id) === String(selected ?? "") ? "selected" : ""}>${esc(badge.description)}</option>`,
        ),
      )
      .join("");

  const row = (quest) => {
    const status = !quest.enabled
      ? '<span class="badge">Off</span>'
      : quest.active
        ? '<span class="badge accent">Active</span>'
        : new Date(quest.starts_at).getTime() > Date.now()
          ? '<span class="badge">Scheduled</span>'
          : '<span class="badge">Ended</span>';
    return `<tr>
      <td>
        <strong>${esc(quest.name)}</strong>
        <div class="muted" style="font-size:12px;max-width:32rem;overflow-wrap:anywhere">${esc(quest.description || "")}</div>
      </td>
      <td>${esc(TASKS[quest.task_type] || quest.task_type)}</td>
      <td>${esc(quest.target)}</td>
      <td>${esc(quest.counts?.enrolled ?? 0)} / ${esc(quest.counts?.completed ?? 0)} / ${esc(quest.counts?.claimed ?? 0)}</td>
      <td>${status}</td>
      <td style="white-space:nowrap">
        <button class="btn small" type="button" data-edit="${esc(quest.id)}">Edit</button>
        <button class="btn small ghost" type="button" data-delete="${esc(quest.id)}">Delete</button>
      </td>
    </tr>`;
  };

  const page = (quests, badges) => `
    <div class="page-head">
      <div>
        <h1>Quests</h1>
        <p class="muted">
          Free challenges for this instance. Members start a quest, then send messages, add reactions or spend time in voice.
          A completed quest can give a profile badge. There are no ads and nothing to buy.
          <a href="/quests" target="_blank" rel="noopener">Open the member page</a>.
        </p>
      </div>
      <button class="btn primary" type="button" id="quest-new">New quest</button>
    </div>

    <p id="quest-status" role="status" aria-live="polite"></p>

    <section class="card" id="quest-form-card" hidden>
      <h2 id="quest-form-title">New quest</h2>
      <form id="quest-form">
        <div style="display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr))">
          <label>Name<input name="name" type="text" maxlength="100" required /></label>
          <label>Task
            <select name="task_type">
              <option value="MESSAGE">Send messages</option>
              <option value="REACTION">Add reactions</option>
              <option value="VOICE_MINUTE">Spend time in voice</option>
            </select>
          </label>
          <label>Target<input name="target" type="number" min="1" max="1000000" step="1" value="1" required /></label>
          <label>Reward badge<select name="reward_badge_id">${badgeOptions(badges)}</select></label>
          <label>Starts at<input name="starts_at" type="datetime-local" /></label>
          <label>Ends at<input name="ends_at" type="datetime-local" /></label>
        </div>
        <label>Description<textarea name="description" rows="3" maxlength="1000"></textarea></label>
        <label class="toggle"><input name="enabled" type="checkbox" checked /><span>Enabled</span></label>
        <p class="form-error" id="quest-form-error" hidden></p>
        <div class="form-actions">
          <button class="btn primary" type="submit">Save quest</button>
          <button class="btn ghost" type="button" id="quest-cancel">Cancel</button>
        </div>
      </form>
    </section>

    <section class="card">
      <h2>All quests</h2>
      ${
        quests.length
          ? `<div class="table-wrap" style="overflow-x:auto"><table class="table">
              <thead><tr><th>Quest</th><th>Task</th><th>Target</th><th>Started / done / claimed</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>${quests.map(row).join("")}</tbody>
            </table></div>`
          : `<p class="muted">No quests yet. Make one and it appears on the member page at <a href="/quests" target="_blank" rel="noopener">/quests</a>.</p>`
      }
    </section>
  `;

  const fillForm = (view, quest) => {
    const form = $("#quest-form", view);
    form.dataset.id = quest?.id ?? "";
    $("#quest-form-title", view).textContent = quest ? "Edit quest" : "New quest";
    form.elements.name.value = quest?.name ?? "";
    form.elements.description.value = quest?.description ?? "";
    form.elements.task_type.value = quest?.task_type ?? "MESSAGE";
    form.elements.target.value = quest?.target ?? 1;
    form.elements.reward_badge_id.value = quest?.reward?.badge_id ?? "";
    form.elements.starts_at.value = toLocalInput(quest?.starts_at);
    form.elements.ends_at.value = toLocalInput(quest?.ends_at);
    form.elements.enabled.checked = quest?.enabled ?? true;
    $("#quest-form-error", view).hidden = true;
    $("#quest-form-card", view).hidden = false;
    $("#quest-form-card", view).scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const status = (view, message, error = false) => {
    const node = $("#quest-status", view);
    if (!node) return;
    node.textContent = message;
    node.classList.toggle("error", error);
  };

  const load = async (view) => {
    const [questData, badgeData] = await Promise.all([request("/admin/quests"), request("/admin/badges")]);
    const quests = questData?.quests ?? [];
    const reserved = new Set((questData?.reserved_badge_ids ?? []).map(String));
    const badges = (badgeData ?? []).filter((badge) => !reserved.has(String(badge.id)));
    view.innerHTML = page(quests, badges);

    $("#quest-new", view).addEventListener("click", () => fillForm(view, null));
    $("#quest-cancel", view).addEventListener("click", () => {
      $("#quest-form-card", view).hidden = true;
    });

    for (const button of $$("[data-edit]", view)) {
      button.addEventListener("click", () => {
        const quest = quests.find((item) => item.id === button.dataset.edit);
        if (quest) fillForm(view, quest);
      });
    }

    for (const button of $$("[data-delete]", view)) {
      button.addEventListener("click", async () => {
        const quest = quests.find((item) => item.id === button.dataset.delete);
        if (!quest || !confirm(`Delete "${quest.name}"? Every member's progress on it is lost.`)) return;
        button.disabled = true;
        try {
          await request(`/admin/quests/${encodeURIComponent(quest.id)}`, { method: "DELETE" });
          await load(view);
          status(view, `Deleted "${quest.name}".`);
        } catch (error) {
          button.disabled = false;
          status(view, error.message, true);
        }
      });
    }

    $("#quest-form", view).addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const errorNode = $("#quest-form-error", view);
      const submit = $("button[type=submit]", form);
      errorNode.hidden = true;
      submit.disabled = true;
      const data = new FormData(form);
      const body = {
        name: String(data.get("name") ?? "").trim(),
        description: String(data.get("description") ?? "").trim(),
        task_type: String(data.get("task_type") ?? "MESSAGE"),
        target: Number(data.get("target")),
        reward_badge_id: String(data.get("reward_badge_id") ?? "") || null,
        starts_at: data.get("starts_at") ? new Date(String(data.get("starts_at"))).toISOString() : new Date().toISOString(),
        ends_at: data.get("ends_at") ? new Date(String(data.get("ends_at"))).toISOString() : null,
        enabled: form.elements.enabled.checked,
      };
      try {
        if (form.dataset.id) await request(`/admin/quests/${encodeURIComponent(form.dataset.id)}`, { method: "PATCH", body: JSON.stringify(body) });
        else await request("/admin/quests", { method: "POST", body: JSON.stringify(body) });
        await load(view);
        status(view, form.dataset.id ? "Quest saved." : "Quest created.");
      } catch (error) {
        errorNode.textContent = error.message;
        errorNode.hidden = false;
        submit.disabled = false;
      }
    });
  };

  window.renderQuests = async (view) => {
    view.innerHTML = '<div class="spinner">Loading quests…</div>';
    try {
      await load(view);
    } catch (error) {
      if (error.status === 401 || error.status === 499) throw error;
      view.innerHTML = `<div class="page-head"><div><h1>Quests</h1></div></div>
        <div class="card"><h2>Could not load quests</h2><p class="muted">${esc(error.message)}</p></div>`;
    }
  };
})();
