import User from '../models/User.js';
import { registerSchema, loginSchema } from '../validators/auth.validator.js';
import jwt from 'jsonwebtoken';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const isProd = process.env.NODE_ENV === 'production';

const baseCookie = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
};

const genTokens = (id) => ({
  accessToken: jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '15m' }),
  refreshToken: jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' }),
});

const setCookie = (res, token) => res.cookie('refreshToken', token, { ...baseCookie, maxAge: SEVEN_DAYS_MS });
const clearCookie = (res) => res.clearCookie('refreshToken', baseCookie);

const userPayload = (user, accessToken) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  accessToken,
});

const handleErr = (res, err) => {
  if (err.name === 'ZodError') return res.status(400).json({ message: err.errors[0].message });
  res.status(500).json({ message: 'Server error' });
};

export const register = async (req, res) => {
  try {
    const { name, email, password } = registerSchema.parse(req.body);
    if (await User.findOne({ email })) return res.status(400).json({ message: 'User already exists' });
    const user = await User.create({ name, email, passwordHash: password });
    const { accessToken, refreshToken } = genTokens(user._id);
    setCookie(res, refreshToken);
    res.status(201).json(userPayload(user, accessToken));
  } catch (err) { handleErr(res, err); }
};

export const login = async (req, res) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) return res.status(401).json({ message: 'Invalid credentials' });
    const { accessToken, refreshToken } = genTokens(user._id);
    setCookie(res, refreshToken);
    res.json(userPayload(user, accessToken));
  } catch (err) { handleErr(res, err); }
};

export const refresh = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) return res.status(401).json({ message: 'No token' });
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      clearCookie(res);
      return res.status(401).json({ message: 'User not found' });
    }
    const tokens = genTokens(user._id);
    setCookie(res, tokens.refreshToken);
    res.json(userPayload(user, tokens.accessToken));
  } catch {
    clearCookie(res);
    res.status(401).json({ message: 'Invalid token' });
  }
};

export const logout = (_req, res) => {
  clearCookie(res);
  res.json({ message: 'Logged out successfully' });
};
