(() => {
  const readToken = () => {
    const value = localStorage.getItem("token");
    if (!value) return null;
    try {
      const parsed = JSON.parse(value);
      return typeof parsed === "string" && parsed ? parsed : null;
    } catch {
      return value.startsWith('"') ? null : value;
    }
  };

  const onAuthPage = () =>
    location.pathname === "/login" ||
    location.pathname === "/register" ||
    location.pathname === "/verify" ||
    location.pathname.startsWith("/ra/");
  let redirecting = false;

  const expire = (token) => {
    if (redirecting || !token || readToken() !== token) return;
    redirecting = true;
    try {
      localStorage.removeItem("token");
    } catch {}
    const here = location.pathname + location.search + location.hash;
    location.replace(`/login?redirect_to=${encodeURIComponent(here)}`);
  };

  const verify = async (token) => {
    if (!token || redirecting || onAuthPage()) return;
    try {
      const res = await fetch(`${location.origin}/api/v9/users/@me`, {
        headers: { authorization: token },
        cache: "no-store",
        credentials: "same-origin",
      });
      if (res.status === 401 || res.status === 403) expire(token);
    } catch {}
  };

  // The gateway is the first request that uses the saved token. If the session
  // was revoked or signed with an old key, the client would otherwise sit on
  // the loading screen and retry forever. Check the token before the client
  // starts, and again when a gateway socket closes without a close frame.
  verify(readToken());

  const NativeWebSocket = window.WebSocket;
  if (!NativeWebSocket) return;
  window.WebSocket = new Proxy(NativeWebSocket, {
    construct(target, args) {
      const socket = new target(...args);
      socket.addEventListener("close", (event) => {
        if (redirecting) return;
        if (event.code === 4004) return expire(readToken());
        if (event.code === 1006) setTimeout(() => verify(readToken()), 1000);
      });
      return socket;
    },
  });
})();
