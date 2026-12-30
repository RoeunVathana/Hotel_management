const developmentSecret = "local-development-secret-change-me";

if (process.env.NODE_ENV === "production" && !process.env.SECRET_KEY) {
  throw new Error("SECRET_KEY must be configured in production");
}

module.exports = {
  TOKEN_SECRET: process.env.SECRET_KEY || developmentSecret,
};
