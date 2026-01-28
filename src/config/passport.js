import passport from "passport";
import { Strategy as JwtStrategy, ExtractJwt } from "passport-jwt";
import { Strategy as LocalStrategy } from "passport-local";
import { UserModel } from "../models/User.js";
import { isValidPassword } from "../utils/crypto.js";

/**
 * Extrae JWT desde cookie httpOnly "token"
 */
const cookieExtractor = (req) => {
  return req?.cookies?.token || null;
};

export const initializePassport = () => {
  /**
   * Strategy LOCAL: login con email + password (Passport)
   * - usernameField: "email"
   */
  passport.use(
    "login",
    new LocalStrategy(
      { usernameField: "email", passwordField: "password", session: false },
      async (email, password, done) => {
        try {
          const user = await UserModel.findOne({ email });
          if (!user) return done(null, false, { message: "Usuario no encontrado" });

          if (!isValidPassword(password, user.password)) {
            return done(null, false, { message: "Credenciales inválidas" });
          }

          return done(null, user);
        } catch (err) {
          return done(err);
        }
      }
    )
  );

  /**
   * Strategy JWT: auth por token (Bearer o cookie)
   */
  passport.use(
    "jwt",
    new JwtStrategy(
      {
        jwtFromRequest: ExtractJwt.fromExtractors([
          ExtractJwt.fromAuthHeaderAsBearerToken(),
          cookieExtractor,
        ]),
        secretOrKey: process.env.JWT_SECRET,
      },
      async (jwtPayload, done) => {
        try {
          const user = await UserModel.findById(jwtPayload.id).lean();
          if (!user) return done(null, false);
          return done(null, user);
        } catch (err) {
          return done(err);
        }
      }
    )
  );
};
