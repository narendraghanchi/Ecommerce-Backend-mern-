const User = require("../models/User");

// Token response helper
const sendTokenResponse = (user, statusCode, res) => {
  const token = user.getSignedJwtToken();
  user.password = undefined;

  res.status(statusCode).json({
    success: true,
    token,
    user,
  });
};

// @desc   Register user
// @route  POST /api/v1/auth/register
// @access Public
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: "Email already registered hai" });
    }

    const user = await User.create({ name, email, password, phone });
    sendTokenResponse(user, 201, res);
  } catch (err) {
    next(err);
  }
};

// @desc   Login user
// @route  POST /api/v1/auth/login
// @access Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email aur password dono do" });
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: "Account deactivated hai" });
    }

    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// @desc   Get current logged in user
// @route  GET /api/v1/auth/me
// @access Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate("wishlist", "name price images");
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// @desc   Update profile
// @route  PUT /api/v1/auth/update-profile
// @access Private
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, phone },
      { new: true, runValidators: true }
    );
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

// @desc   Change password
// @route  PUT /api/v1/auth/change-password
// @access Private
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select("+password");

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Current password galat hai" });
    }

    user.password = newPassword;
    await user.save();
    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// @desc   Add/update address
// @route  POST /api/v1/auth/address
// @access Private
exports.addAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const { isDefault, ...addressData } = req.body;

    if (isDefault) {
      user.address.forEach((addr) => (addr.isDefault = false));
    }

    user.address.push({ ...addressData, isDefault: isDefault || false });
    await user.save();
    res.status(200).json({ success: true, data: user.address });
  } catch (err) {
    next(err);
  }
};

// @desc   Logout
// @route  POST /api/v1/auth/logout
// @access Private
exports.logout = (req, res) => {
  res.status(200).json({ success: true, message: "Logout successful" });
};
