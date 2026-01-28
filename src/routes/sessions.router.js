import { Router } from "express";
import passport from "passport";
import { UserModel } from "../models/User.js";
import { hashPassword } from "../utils/crypto.js";
import { generateToken } from "../utils/jwt.js";

const router = Router();

/**
 * POST /api/sessions/register
 * Crea usuario con password hasheada (bcrypt.hashSync)
 */
router.post("/register", async (req, res) => {
  try {
    const { first_name, last_name, email, age, password } = req.body;

    if (!first_name || !last_name || !email || !age || !password) {
      return res.status(400).json({ error: "Faltan campos obligatorios" });
    }

    const exists = await UserModel.findOne({ email });
    if (exists) return res.status(409).json({ error: "Email ya registrado" });

    const user = await UserModel.create({
      first_name,
      last_name,
      email,
      age,
      password: hashPassword(password),
    });

    return res.status(201).json({ status: "success", userId: user._id });
  } catch (err) {
    return res.status(500).json({ error: "Error servidor" });
  }
});

/**
 * POST /api/sessions/login
 * Login con Passport Local ("login"), genera JWT y lo guarda en cookie httpOnly "token".
 */
router.post("/login", (req, res, next) => {
  passport.authenticate("login", { session: false }, (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      return res.status(401).json({ error: info?.message || "Credenciales inválidas" });
    }

    const token = generateToken({
      id: user._id.toString(),
      role: user.role,
      email: user.email,
    });

    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
      // secure: true, // activar si usás https
    });

    return res.json({ status: "success" });
  })(req, res, next);
});

/**
 * GET /api/sessions/current
 * Valida JWT y devuelve datos asociados al token.
 */
router.get("/current", passport.authenticate("jwt", { session: false }), (req, res) => {
  const safeUser = {
    id: req.user._id,
    first_name: req.user.first_name,
    last_name: req.user.last_name,
    email: req.user.email,
    age: req.user.age,
    role: req.user.role,
    cart: req.user.cart,
  };
  return res.json({ status: "success", user: safeUser });
});

/**
 * POST /api/sessions/logout
 * Borra cookie token
 */
router.post("/logout", (req, res) => {
  res.clearCookie("token");
  return res.json({ status: "success" });
});

export default router;
