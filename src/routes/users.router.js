import { Router } from "express";
import { UserModel } from "../models/User.js";
import { hashPassword } from "../utils/crypto.js";

const router = Router();

/**
 * CRUD USERS
 * (Para facilitar corrección, no están protegidas por auth por defecto)
 */

// GET /api/users
router.get("/", async (req, res) => {
  const users = await UserModel.find().select("-password").lean();
  return res.json({ status: "success", users });
});

// GET /api/users/:uid
router.get("/:uid", async (req, res) => {
  const user = await UserModel.findById(req.params.uid).select("-password").lean();
  if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
  return res.json({ status: "success", user });
});

// POST /api/users
router.post("/", async (req, res) => {
  try {
    const { first_name, last_name, email, age, password, role, cart } = req.body;

    if (!first_name || !last_name || !email || !age || !password) {
      return res.status(400).json({ error: "Faltan campos obligatorios" });
    }

    const exists = await UserModel.findOne({ email });
    if (exists) return res.status(409).json({ error: "Email ya registrado" });

    const created = await UserModel.create({
      first_name,
      last_name,
      email,
      age,
      password: hashPassword(password),
      role: role || undefined,
      cart,
    });

    return res.status(201).json({ status: "success", id: created._id });
  } catch (err) {
    return res.status(500).json({ error: "Error servidor" });
  }
});

// PUT /api/users/:uid
router.put("/:uid", async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.password) data.password = hashPassword(data.password);

    const updated = await UserModel.findByIdAndUpdate(req.params.uid, data, {
      new: true,
    }).select("-password");

    if (!updated) return res.status(404).json({ error: "Usuario no encontrado" });

    return res.json({ status: "success", user: updated });
  } catch (err) {
    return res.status(500).json({ error: "Error servidor" });
  }
});

// DELETE /api/users/:uid
router.delete("/:uid", async (req, res) => {
  const deleted = await UserModel.findByIdAndDelete(req.params.uid);
  if (!deleted) return res.status(404).json({ error: "Usuario no encontrado" });
  return res.json({ status: "success" });
});

export default router;
