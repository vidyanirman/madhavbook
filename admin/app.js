(() => {
  const config = window.MADHAV_SUPABASE_CONFIG || {};
  const status = document.querySelector("#setupStatus");
  const form = document.querySelector("#loginForm");
  const message = document.querySelector("#message");
  const loginButton = document.querySelector("#loginButton");
  const dashboard = document.querySelector("#dashboard");
  const signOutButton = document.querySelector("#signOutButton");

  const configured = config.url && config.anonKey &&
    !config.url.includes("YOUR_") && !config.anonKey.includes("YOUR_");

  if (!configured) {
    status.textContent = "Setup required: add your Supabase URL and publishable/anon key in config.js.";
    status.className = "notice notice-warn";
    form.querySelectorAll("input,button").forEach(el => el.disabled = true);
    return;
  }

  const client = window.supabase.createClient(config.url, config.anonKey);
  const say = (text, kind = "") => {
    message.textContent = text;
    message.className = "message " + kind;
  };

  async function checkSession() {
    const { data: { session } } = await client.auth.getSession();
    if (!session) return;
    const { data: profile, error } = await client.from("profiles")
      .select("display_name, role").eq("id", session.user.id).single();
    if (error || !profile || !["owner", "developer"].includes(profile.role)) {
      await client.auth.signOut();
      say("This account has no admin access. Ask the owner to invite and authorize it.", "error");
      return;
    }
    form.hidden = true;
    dashboard.hidden = false;
    document.querySelector("#welcome").textContent =
      (profile.display_name || session.user.email) + " · " + profile.role;
    status.textContent = "Secure connection established.";
    status.className = "notice notice-ok";
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    loginButton.disabled = true;
    say("Signing in…");
    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#password").value;
    const { error } = await client.auth.signInWithPassword({ email, password });
    loginButton.disabled = false;
    if (error) return say(error.message, "error");
    await checkSession();
  });

  signOutButton.addEventListener("click", async () => {
    await client.auth.signOut();
    dashboard.hidden = true;
    form.hidden = false;
    form.reset();
    say("You have signed out.");
  });

  checkSession().catch(() => say("Could not verify your session. Refresh and try again.", "error"));
})();
