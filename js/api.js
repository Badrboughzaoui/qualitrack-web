(() => {
  const { SUPABASE_URL, SUPABASE_KEY } = window.QUALITRACK_CONFIG;
  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
    Prefer: "return=representation"
  };

  async function req(path, opts = {}) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...opts,
      headers: { ...headers, ...(opts.headers || {}) }
    });
    if (!res.ok) throw new Error(await res.text());
    return res.status === 204 ? null : res.json();
  }

  window.QualiApi = {
    fetchAll: () =>
      Promise.all([
        req("nc?order=created_at.desc"),
        req("actions?order=created_at.desc"),
        req("amdec?order=created_at.desc")
      ]),
    addNc: (row) => req("nc", { method: "POST", body: JSON.stringify(row) }),
    deleteNc: (id) => req(`nc?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }),
    addAction: (row) => req("actions", { method: "POST", body: JSON.stringify(row) }),
    toggleAction: (id, verifie) =>
      req(`actions?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ verifie })
      }),
    addAmdec: (row) => req("amdec", { method: "POST", body: JSON.stringify(row) })
  };
})();
