import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { createToken } from "../utils/createToken.js";
import { validateLogin, validateRegistration } from "../utils/validation.js";

function userResponse(user) {
  return { id: user._id, name: user.name, email: user.email, token: createToken(user._id) };
}

export async function register(req, res, next) {
  try {
    const problem = validateRegistration(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const { name, email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({ name: name.trim(), email: normalizedEmail, password: hashedPassword });
    return res.status(201).json(userResponse(user));
  } catch (error) { return next(error); }
}

export async function login(req, res, next) {
  try {
    const problem = validateLogin(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const user = await User.findOne({ email: req.body.email.trim().toLowerCase() }).select("+password");
    if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    return res.json(userResponse(user));
  } catch (error) { return next(error); }
}

export async function me(req, res) {
  return res.json({ id: req.user._id, name: req.user.name, email: req.user.email });
}
