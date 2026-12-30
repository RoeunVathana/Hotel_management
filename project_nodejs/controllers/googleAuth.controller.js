const crypto = require("crypto");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const { User, UserProfile, Role, Permission, sequelize } = require("../models");
const { TOKEN_SECRET } = require("../util/TOKEN_SECRET");
const { logError } = require("../middlewares/logError");

const GOOGLE_STATE_COOKIE = "google_oauth_state";
const STATE_TTL_MS = 10 * 60 * 1000;
const HANDOFF_TTL_MS = 2 * 60 * 1000;
const googleStates = new Map();
const googleHandoffs = new Map();

const getGoogleConfig = () => ({
  clientId: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  redirectUri: process.env.GOOGLE_REDIRECT_URI || "http://localhost:3000/api/user/google/callback",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
});

const getGoogleClient = () => {
  const { clientId, clientSecret, redirectUri } = getGoogleConfig();
  if (!clientId || !clientSecret) return null;
  return new OAuth2Client(clientId, clientSecret, redirectUri);
};

const cleanupExpiredEntries = () => {
  const now = Date.now();
  for (const [key, value] of googleStates) {
    if (value.expiresAt <= now) googleStates.delete(key);
  }
  for (const [key, value] of googleHandoffs) {
    if (value.expiresAt <= now) googleHandoffs.delete(key);
  }
};

const getUserSession = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: { exclude: ["password"] },
    include: [
      { model: UserProfile, as: "profile" },
      {
        model: Role,
        as: "roles",
        attributes: ["id", "role_name", "status"],
        through: { attributes: [] },
        include: [{
          model: Permission,
          as: "permissions",
          attributes: ["id", "permission_name", "group_id", "route_name"],
          through: { attributes: [] },
        }],
      },
    ],
  });

  if (!user || String(user.status || "ACTIVE").toUpperCase() !== "ACTIVE") {
    const error = new Error("This user account is inactive");
    error.status = 403;
    throw error;
  }

  const roles = (user.roles || []).filter((role) => role.status !== false);
  const permissions = [...new Map(
    roles.flatMap((role) => role.permissions || []).map((permission) => [permission.id, permission]),
  ).values()];
  const data = {
    id: user.id,
    username: user.username,
    status: user.status,
    token_version: user.token_version || 0,
    profile: user.profile,
    roles,
    permissions,
  };

  return {
    data,
    token: jwt.sign({ data }, TOKEN_SECRET, { expiresIn: "1d" }),
  };
};

const redirectWithError = (res, errorCode) => {
  const { frontendUrl } = getGoogleConfig();
  return res.redirect(`${frontendUrl}/oauth-callback?error=${encodeURIComponent(errorCode)}`);
};

const beginGoogleLogin = (req, res) => {
  const client = getGoogleClient();
  if (!client) {
    return redirectWithError(res, "google_not_configured");
  }

  cleanupExpiredEntries();
  const state = crypto.randomBytes(32).toString("hex");
  googleStates.set(state, { expiresAt: Date.now() + STATE_TTL_MS });
  res.cookie(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: STATE_TTL_MS,
  });

  const authorizationUrl = client.generateAuthUrl({
    access_type: "offline",
    prompt: "select_account",
    scope: ["openid", "email", "profile"],
    state,
  });
  return res.redirect(authorizationUrl);
};

const googleCallback = async (req, res) => {
  const client = getGoogleClient();
  const { state, code, error } = req.query;
  const savedState = req.cookies?.[GOOGLE_STATE_COOKIE];
  res.clearCookie(GOOGLE_STATE_COOKIE);

  if (error) return redirectWithError(res, "google_sign_in_cancelled");
  if (!client || !state || !code || !savedState || state !== savedState || !googleStates.has(state)) {
    return redirectWithError(res, "google_sign_in_failed");
  }
  googleStates.delete(state);

  try {
    const { tokens } = await client.getToken(code);
    if (!tokens.id_token) return redirectWithError(res, "google_identity_missing");
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: getGoogleConfig().clientId,
    });
    const payload = ticket.getPayload();
    if (!payload?.email || payload.email_verified !== true) {
      return redirectWithError(res, "google_email_not_verified");
    }
    const googleEmail = String(payload.email).trim().toLowerCase();

    const t = await sequelize.transaction();
    try {
      let user = await User.findOne({ where: { username: googleEmail }, transaction: t, lock: t.LOCK.UPDATE });
      if (user && String(user.status || "ACTIVE").toUpperCase() !== "ACTIVE") {
        await t.rollback();
        return redirectWithError(res, "account_inactive");
      }

      if (!user) {
        const nameParts = String(payload.name || googleEmail.split("@")[0]).trim().split(/\s+/);
        const firstName = payload.given_name || nameParts[0] || "Google";
        const lastName = payload.family_name || nameParts.slice(1).join(" ") || "User";
        const temporaryPassword = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 12);
        user = await User.create({ username: googleEmail, password: temporaryPassword, status: "ACTIVE" }, { transaction: t });
        await UserProfile.create({ user_id: user.id, first_name: firstName, last_name: lastName, gender: "", phone: "", address: "", image: payload.picture || null }, { transaction: t });
      } else {
        await user.update({ last_login_at: new Date(), failed_login_attempts: 0, locked_until: null }, { transaction: t });
        const profile = await UserProfile.findOne({ where: { user_id: user.id }, transaction: t });
        if (!profile) {
          const nameParts = String(payload.name || googleEmail.split("@")[0]).trim().split(/\s+/);
          await UserProfile.create({ user_id: user.id, first_name: payload.given_name || nameParts[0] || "Google", last_name: payload.family_name || nameParts.slice(1).join(" ") || "User", gender: "", phone: "", address: "", image: payload.picture || null }, { transaction: t });
        }
      }
      await t.commit();

      const session = await getUserSession(user.id);
      cleanupExpiredEntries();
      const handoffCode = crypto.randomBytes(32).toString("hex");
      googleHandoffs.set(handoffCode, { token: session.token, expiresAt: Date.now() + HANDOFF_TTL_MS });
      const { frontendUrl } = getGoogleConfig();
      return res.redirect(`${frontendUrl}/oauth-callback?code=${encodeURIComponent(handoffCode)}`);
    } catch (transactionError) {
      if (!t.finished) await t.rollback();
      throw transactionError;
    }
  } catch (callbackError) {
    await logError("googleCallback", callbackError, res, { respond: false });
    return redirectWithError(res, callbackError.status === 403 ? "account_inactive" : "google_sign_in_failed");
  }
};

const exchangeGoogleCode = (req, res) => {
  cleanupExpiredEntries();
  const code = String(req.body?.code || "");
  const handoff = googleHandoffs.get(code);
  if (!handoff) {
    return res.status(400).json({ success: false, message: "Google sign-in code is invalid or expired", data: null });
  }
  googleHandoffs.delete(code);
  return res.status(200).json({ success: true, message: "Google sign-in successful", data: null, token: handoff.token });
};

module.exports = { beginGoogleLogin, googleCallback, exchangeGoogleCode };
