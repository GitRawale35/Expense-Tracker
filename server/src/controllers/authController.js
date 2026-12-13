import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { createToken } from "../utils/createToken.js";
import { validateLogin, validatePasswordChange, validateProfilePhoto, validateProfileUpdate, validateRegistration } from "../utils/validation.js";

function userResponse(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role || "user", profilePhoto: user.profilePhoto || "", currency: user.currency || "INR", theme: user.theme || "light", timezone: user.timezone || "Asia/Kolkata", token: createToken(user._id) };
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
    const user = await User.create({ name: name.trim(), email: normalizedEmail, password: hashedPassword, lastLoginAt: new Date() });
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
    if (!user.isActive) return res.status(403).json({ message: "This account is disabled" });
    user.lastLoginAt = new Date();
    await user.save();
    return res.json(userResponse(user));
  } catch (error) { return next(error); }
}

export async function me(req, res) {
  return res.json({ id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role || "user", profilePhoto: req.user.profilePhoto || "", currency: req.user.currency || "INR", theme: req.user.theme || "light", timezone: req.user.timezone || "Asia/Kolkata" });
}

export async function updateProfile(req, res, next) {
  try {
    const problem = validateProfileUpdate(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const email = req.body.email.trim().toLowerCase();
    if (await User.exists({ email, _id: { $ne: req.user._id } })) return res.status(409).json({ message: "An account with this email already exists" });
    req.user.name = req.body.name.trim();
    req.user.email = email;
    if (req.body.currency) req.user.currency = req.body.currency;
    if (req.body.theme) req.user.theme = req.body.theme;
    if (req.body.timezone) req.user.timezone = req.body.timezone;
    await req.user.save();
    return res.json({ id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role || "user", currency: req.user.currency, theme: req.user.theme, timezone: req.user.timezone, profilePhoto: req.user.profilePhoto || "" });
  } catch (error) { return next(error); }
}

export async function changePassword(req, res, next) {
  try {
    const problem = validatePasswordChange(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const user = await User.findById(req.user._id).select("+password");
    if (!(await bcrypt.compare(req.body.currentPassword, user.password))) return res.status(401).json({ message: "Current password is incorrect" });
    user.password = await bcrypt.hash(req.body.newPassword, 12);
    await user.save();
    return res.json({ message: "Password updated" });
  } catch (error) { return next(error); }
}

export async function updateProfilePhoto(req, res, next) {
  try {
    const problem = validateProfilePhoto(req.body);
    if (problem) return res.status(400).json({ message: problem });
    req.user.profilePhoto = req.body.profilePhoto || "";
    await req.user.save();
    return res.json({ profilePhoto: req.user.profilePhoto });
  } catch (error) { return next(error); }
}
