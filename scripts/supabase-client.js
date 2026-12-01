(function () {
  const config = window.DigiCartSupabaseConfig;
  const storageKey = "digicart-anonymous-session";
  let sessionPromise;

  function configurationError() {
    if (!config || !config.url || !config.anonKey || config.anonKey.startsWith("REPLACE_")) {
      throw new Error("La configuration publique Supabase manque. Ajoute la clé publishable/anon du projet dans scripts/supabase-config.js.");
    }
  }

  function readSession() {
    try {
      return JSON.parse(window.localStorage.getItem(storageKey) || "null");
    } catch (error) {
      throw new Error("La session de création ne peut pas être lue dans ce navigateur.");
    }
  }

  function writeSession(session) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(session));
    } catch (error) {
      throw new Error("Ce navigateur ne permet pas de conserver la session anonyme. Vérifie ses paramètres de stockage.");
    }
  }

  async function parseResponse(response) {
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const message = body && (body.msg || body.message || body.error_description || body.error);
      throw new Error(message || `La requête Supabase a échoué (${response.status}).`);
    }
    return body;
  }

  async function authRequest(path, payload) {
    const response = await fetch(`${config.url}/auth/v1/${path}`, {
      method: "POST",
      headers: {
        apikey: config.anonKey,
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    return parseResponse(response);
  }

  async function refreshSession(session) {
    if (!session.refresh_token) return null;
    const refreshed = await authRequest("token?grant_type=refresh_token", {
      refresh_token: session.refresh_token,
    });
    const nextSession = {
      access_token: refreshed.access_token,
      refresh_token: refreshed.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + Number(refreshed.expires_in || 3600),
      user_id: refreshed.user && refreshed.user.id,
    };
    writeSession(nextSession);
    return nextSession;
  }

  async function getSession() {
    configurationError();
    const stored = readSession();
    if (stored && stored.access_token && stored.expires_at > Math.floor(Date.now() / 1000) + 60) {
      return stored;
    }
    if (stored && stored.refresh_token) {
      try {
        return await refreshSession(stored);
      } catch (error) {
        window.localStorage.removeItem(storageKey);
      }
    }
    const created = await authRequest("signup", { data: {} });
    if (!created.access_token || !created.refresh_token || !created.user || !created.user.id) {
      throw new Error("Supabase n’a pas créé de session anonyme. Vérifie que l’authentification anonyme est activée.");
    }
    const session = {
      access_token: created.access_token,
      refresh_token: created.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + Number(created.expires_in || 3600),
      user_id: created.user.id,
    };
    writeSession(session);
    return session;
  }

  async function requireSession() {
    if (!sessionPromise) {
      sessionPromise = getSession().catch((error) => {
        sessionPromise = null;
        throw error;
      });
    }
    return sessionPromise;
  }

  async function invoke(name, payload, isPublic) {
    configurationError();
    const headers = {
      apikey: config.anonKey,
      "content-type": "application/json",
    };
    if (!isPublic) {
      const session = await requireSession();
      headers.authorization = `Bearer ${session.access_token}`;
    }
    const response = await fetch(`${config.url}/functions/v1/${name}`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    return parseResponse(response);
  }

  window.DigiCartSupabase = Object.freeze({
    getSession: requireSession,
    createOrder: (payload) => invoke("create-card-order", payload, false),
    createPayment: (orderId) => invoke("create-jeko-payment", { order_id: orderId }, false),
    getOrderStatus: (orderId) => invoke("get-order-status", { order_id: orderId }, false),
    getCard: (token) => invoke("get-card", { token }, true),
  });
})();
