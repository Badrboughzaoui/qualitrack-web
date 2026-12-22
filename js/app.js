(() => {
  const { DEMO_PASS } = window.QUALITRACK_CONFIG;
  const AUTH_KEY = "qualitrack_auth_user";

  const authGate = document.getElementById("authGate");
  const appShell = document.getElementById("appShell");
  const authForm = document.getElementById("authForm");
  const authError = document.getElementById("authError");
  const userBadge = document.getElementById("userBadge");
  const viewContainer = document.getElementById("viewContainer");

  let currentView = "dashboard";
  let state = { nc: [], actions: [], amdec: [] };

  function genId(prefix) {
    return `${prefix}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
  }

  async function refreshData() {
    try {
      const [nc, actions, amdec] = await window.QualiApi.fetchAll();
      state = { nc, actions, amdec };
      render();
    } catch (err) {
      viewContainer.innerHTML = `<div class="card error">Erreur Supabase: ${err.message}</div>`;
    }
  }

  function setUser(email) {
    if (email) {
      sessionStorage.setItem(AUTH_KEY, email);
      userBadge.textContent = email;
      authGate.classList.add("hidden");
      appShell.classList.remove("hidden");
      refreshData();
    } else {
      sessionStorage.removeItem(AUTH_KEY);
      appShell.classList.add("hidden");
      authGate.classList.remove("hidden");
    }
  }

  function renderDashboard() {
    const openNc = state.nc.filter((x) => x.statut !== "Clôturée").length;
    const pendingActions = state.actions.filter((x) => !x.verifie).length;
    viewContainer.innerHTML = `
      <div class="grid">
        <div class="card"><div class="muted">NC actives</div><h2>${openNc}</h2></div>
        <div class="card"><div class="muted">Actions à vérifier</div><h2>${pendingActions}</h2></div>
        <div class="card"><div class="muted">Lignes AMDEC</div><h2>${state.amdec.length}</h2></div>
      </div>
      <div class="card"><p class="muted">Toutes les données sont synchronisées en temps réel avec Supabase.</p></div>
    `;
  }

  function renderNc() {
    const rows = state.nc
      .map(
        (x) => `<tr>
          <td>${x.id}</td><td>${x.titre}</td><td>${x.statut}</td><td>${x.gravite}</td>
          <td><button class="btn-danger" data-del-nc="${x.id}">Supprimer</button></td>
        </tr>`
      )
      .join("");
    viewContainer.innerHTML = `
      <div class="card">
        <h3>Nouvelle Non-Conformité</h3>
        <form id="formNc" class="form-row">
          <input name="titre" placeholder="Titre de la NC" required />
          <select name="statut">
            <option>Ouverte</option><option>En cours</option><option>Clôturée</option>
          </select>
          <select name="gravite">
            <option>Faible</option><option selected>Moyenne</option><option>Élevée</option>
          </select>
          <button type="submit" class="btn-primary">Ajouter</button>
        </form>
      </div>
      <div class="card">
        <table><thead><tr><th>ID</th><th>Titre</th><th>Statut</th><th>Gravité</th><th>Action</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5" class="muted">Aucune NC enregistrée.</td></tr>'}</tbody></table>
      </div>
    `;
  }

  function renderActions() {
    const ncOpts = state.nc.map((n) => `<option value="${n.id}">${n.id} — ${n.titre}</option>`).join("");
    const rows = state.actions
      .map(
        (x) => `<tr>
          <td>${x.id}</td><td>${x.nc_id || "-"}</td><td>${x.responsable}</td><td>${x.echeance || "-"}</td>
          <td><button class="${x.verifie ? "btn-ok" : ""}" data-toggle-act="${x.id}" data-val="${x.verifie}">
            ${x.verifie ? "Vérifiée" : "À vérifier"}
          </button></td>
        </tr>`
      )
      .join("");
    viewContainer.innerHTML = `
      <div class="card">
        <h3>Nouvelle Action</h3>
        <form id="formAct" class="form-row">
          <select name="nc_id"><option value="">-- Lier à une NC --</option>${ncOpts}</select>
          <input name="responsable" placeholder="Responsable" required />
          <input name="echeance" type="date" />
          <button type="submit" class="btn-primary">Ajouter</button>
        </form>
      </div>
      <div class="card">
        <table><thead><tr><th>ID</th><th>NC</th><th>Responsable</th><th>Échéance</th><th>Statut</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5" class="muted">Aucune action enregistrée.</td></tr>'}</tbody></table>
      </div>
    `;
  }

  function renderAmdec() {
    const rows = state.amdec
      .map(
        (x) => `<tr>
          <td>${x.id}</td><td>${x.processus}</td><td>${x.mode}</td>
          <td>${x.gravite}×${x.freq}×${x.detection} = <strong>${x.gravite * x.freq * x.detection}</strong></td>
        </tr>`
      )
      .join("");
    viewContainer.innerHTML = `
      <div class="card">
        <h3>Nouvelle ligne AMDEC</h3>
        <form id="formAmdec" class="form-row">
          <input name="processus" placeholder="Processus" required />
          <input name="mode" placeholder="Mode de défaillance" required />
          <input name="gravite" type="number" min="1" max="5" value="3" title="Gravité" />
          <input name="freq" type="number" min="1" max="5" value="2" title="Fréquence" />
          <input name="detection" type="number" min="1" max="5" value="2" title="Détection" />
          <button type="submit" class="btn-primary">Ajouter</button>
        </form>
      </div>
      <div class="card">
        <table><thead><tr><th>ID</th><th>Processus</th><th>Mode</th><th>IPR (G×F×D)</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4" class="muted">Aucune ligne AMDEC.</td></tr>'}</tbody></table>
      </div>
    `;
  }

  function render() {
    if (currentView === "dashboard") return renderDashboard();
    if (currentView === "nc") return renderNc();
    if (currentView === "actions") return renderActions();
    if (currentView === "amdec") return renderAmdec();
  }

  viewContainer.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      if (e.target.id === "formNc") {
        await window.QualiApi.addNc({
          id: genId("NC"),
          titre: fd.get("titre"),
          statut: fd.get("statut"),
          gravite: fd.get("gravite")
        });
      } else if (e.target.id === "formAct") {
        await window.QualiApi.addAction({
          id: genId("ACT"),
          nc_id: fd.get("nc_id") || null,
          responsable: fd.get("responsable"),
          echeance: fd.get("echeance") || null,
          verifie: false
        });
      } else if (e.target.id === "formAmdec") {
        await window.QualiApi.addAmdec({
          id: genId("AM"),
          processus: fd.get("processus"),
          mode: fd.get("mode"),
          gravite: Number(fd.get("gravite")),
          freq: Number(fd.get("freq")),
          detection: Number(fd.get("detection"))
        });
      }
      await refreshData();
    } catch (err) {
      alert("Erreur: " + err.message);
    }
  });

  viewContainer.addEventListener("click", async (e) => {
    const delBtn = e.target.closest("[data-del-nc]");
    const togBtn = e.target.closest("[data-toggle-act]");
    try {
      if (delBtn) {
        await window.QualiApi.deleteNc(delBtn.dataset.delNc);
        await refreshData();
      } else if (togBtn) {
        const nextVal = togBtn.dataset.val !== "true";
        await window.QualiApi.toggleAction(togBtn.dataset.toggleAct, nextVal);
        await refreshData();
      }
    } catch (err) {
      alert("Erreur: " + err.message);
    }
  });

  authForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("emailInput").value.trim();
    const pass = document.getElementById("passInput").value;
    if (pass === DEMO_PASS && email) {
      authError.textContent = "";
      setUser(email);
    } else {
      authError.textContent = "Code d'accès incorrect.";
    }
  });

  document.getElementById("navTabs").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-view]");
    if (!btn) return;
    currentView = btn.dataset.view;
    document.querySelectorAll("#navTabs button").forEach((b) => b.classList.toggle("active", b === btn));
    render();
  });

  document.getElementById("btnRefresh").addEventListener("click", refreshData);
  document.getElementById("btnLogout").addEventListener("click", () => setUser(null));

  const saved = sessionStorage.getItem(AUTH_KEY);
  if (saved) setUser(saved);
})();