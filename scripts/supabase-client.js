(function () {
  const config = window.DigiCartSupabaseConfig;
  const storageKey = "digicart-anonymous-session";
  let sessionPromise = null;
  let refreshPromise = null;

  function configurationError() {
    if (!config || !config.url || !config.anonKey || config.anonKey.startsWith("REPLACE_")) {
      throw new Error("La configuration publique Supabase manque. Ajoute la clé publishable/anon du projet dans scripts/supabase-config.js.");
    }
  }

  function createSessionError(message, code, cause) {
    const error = new Error(message);
    error.code = code;
    if (cause) error.cause = cause;
    return error;
  }

  function readSession() {
    try {
      return JSON.parse(window.localStorage.getItem(storageKey) || "null");
    } catch (error) {
      throw createSessionError("La session de création ne peut pas être lue dans ce navigateur.", "SESSION_STORAGE_ERROR", error);
    }
  }

  function writeSession(session) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(session));
    } catch (error) {
      throw createSessionError("Ce navigateur ne permet pas de conserver la session anonyme. Vérifie ses paramètres de stockage.", "SESSION_STORAGE_ERROR", error);
    }
  }

  async function parseResponse(response) {
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const message = body && (body.msg || body.message || body.error_description || body.error);
      const error = createSessionError(
        message || "La requête Supabase a échoué (" + response.status + ").",
        body && (body.code || body.error) || "SUPABASE_REQUEST_ERROR",
      );
      error.status = response.status;
      error.response = body;
      throw error;
    }
    return body;
  }

  async function authRequest(path, payload) {
    let response;
    const controller = typeof AbortController === "undefined" ? null : new AbortController();
    const timeoutId = controller
      ? window.setTimeout(() => controller.abort(), 15000)
      : null;
    try {
      response = await fetch(config.url + "/auth/v1/" + path, {
        method: "POST",
        headers: {
          apikey: config.anonKey,
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
        ...(controller ? { signal: controller.signal } : {}),
      });
    } catch (error) {
      throw createSessionError(
        "Supabase est temporairement injoignable. Ta session anonyme a été conservée; réessaie sans effacer les données du navigateur.",
        "SUPABASE_NETWORK_ERROR",
        error,
      );
    } finally {
      if (timeoutId) window.clearTimeout(timeoutId);
    }
    return parseResponse(response);
  }

  function isDefinitiveRefreshFailure(error) {
    if (error.status !== 400) return false;
    const response = error.response || {};
    const details = [
      error.code,
      response.error,
      response.code,
      response.error_description,
      response.msg,
      response.message,
    ].filter(Boolean).join(" ");
    return /invalid_grant|refresh_token_not_found|invalid refresh token|refresh token (was )?(not found|expired|revoked)/i.test(details);
  }

  function validateSession(session) {
    if (
      !session
      || typeof session.access_token !== "string"
      || !session.access_token
      || typeof session.refresh_token !== "string"
      || !session.refresh_token
      || typeof session.user_id !== "string"
      || !session.user_id
      || !Number.isFinite(session.expires_at)
    ) {
      throw createSessionError("Supabase n’a pas renvoyé une session anonyme complète. Aucune nouvelle identité n’a été créée.", "INVALID_SESSION_RESPONSE");
    }
    return session;
  }

  async function createAnonymousSession() {
    const created = await authRequest("signup", { data: {} });
    const expiresIn = Number(created && created.expires_in);
    return validateSession({
      access_token: created && created.access_token,
      refresh_token: created && created.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600),
      user_id: created && created.user && created.user.id,
    });
  }

  async function performSessionRefresh(session) {
    const refreshed = await authRequest("token?grant_type=refresh_token", {
      refresh_token: session.refresh_token,
    });
    const expiresIn = Number(refreshed && refreshed.expires_in);
    const nextSession = {
      access_token: refreshed && refreshed.access_token,
      refresh_token: refreshed && refreshed.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600),
      user_id: (refreshed && refreshed.user && refreshed.user.id) || session.user_id,
    };
    validateSession(nextSession);
    writeSession(nextSession);
    return nextSession;
  }

  function refreshSession(session) {
    if (!refreshPromise) {
      const request = performSessionRefresh(session);
      const sharedRequest = request.finally(() => {
        if (refreshPromise === sharedRequest) refreshPromise = null;
      });
      refreshPromise = sharedRequest;
    }
    return refreshPromise;
  }

  async function getSession(forceRefresh) {
    configurationError();
    const stored = readSession();
    if (!stored) {
      if (forceRefresh) {
        throw createSessionError("La session Supabase a expiré et ne peut pas être renouvelée. Aucune nouvelle identité n’a été créée automatiquement.", "ANONYMOUS_SESSION_INVALID");
      }
      const created = await createAnonymousSession();
      writeSession(created);
      return created;
    }

    if (!forceRefresh && stored.access_token && stored.expires_at > Math.floor(Date.now() / 1000) + 60) {
      return stored;
    }
    if (typeof stored.refresh_token !== "string" || !stored.refresh_token) {
      throw createSessionError("La session anonyme a expiré et ne possède pas de jeton de renouvellement. Elle a été conservée; aucune nouvelle identité n’a été créée.", "ANONYMOUS_SESSION_INVALID");
    }
    try {
      return await refreshSession(stored);
    } catch (error) {
      if (isDefinitiveRefreshFailure(error)) {
        throw createSessionError(
          "Supabase a rejeté le jeton de renouvellement. La session enregistrée a été conservée et aucune nouvelle identité n’a été créée; une récupération explicite est nécessaire.",
          "ANONYMOUS_SESSION_INVALID",
          error,
        );
      }
      throw error;
    }
  }

  function requireSession(forceRefresh) {
    if (sessionPromise && !forceRefresh) return sessionPromise;
    const request = getSession(Boolean(forceRefresh));
    const sharedRequest = request.finally(() => {
      if (sessionPromise === sharedRequest) sessionPromise = null;
    });
    sessionPromise = sharedRequest;
    return sharedRequest;
  }

  async function invoke(name, payload, isPublic) {
    configurationError();
    const headers = {
      apikey: config.anonKey,
      "content-type": "application/json",
    };
    let session;
    if (!isPublic) {
      session = await requireSession(false);
      headers.authorization = "Bearer " + session.access_token;
    }
    const request = () => fetch(config.url + "/functions/v1/" + name, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    let response = await request();
    if (!isPublic && response.status === 401) {
      const rejectedAccessToken = session.access_token;
      session = await requireSession(true);
      if (session.access_token === rejectedAccessToken) {
        throw createSessionError("Supabase n’a pas fourni de nouveau jeton valide. La session a été conservée; réessaie ou demande une récupération explicite.", "ANONYMOUS_SESSION_INVALID");
      }
      headers.authorization = "Bearer " + session.access_token;
      response = await request();
    }
    return parseResponse(response);
  }

  async function startNewAnonymousSession() {
    configurationError();
    const session = await createAnonymousSession();
    writeSession(session);
    return session;
  }

  window.DigiCartSupabase = Object.freeze({
    getSession: () => requireSession(false),
    startNewAnonymousSession,
    createOrder: (payload) => invoke("create-card-order", payload, false),
    createPayment: (orderId) => invoke("create-jeko-payment", { order_id: orderId }, false),
    getOrderStatus: (orderId) => invoke("get-order-status", { order_id: orderId }, false),
    getCard: (token) => invoke("get-card", { token }, true),
  });
})();
