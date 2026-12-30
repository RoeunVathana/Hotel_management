const { User } = require("../models");
const { logError } = require("../middlewares/logError");
const nodemailer = require("nodemailer");
const bcrypt = require("bcrypt");
const crypto = require("crypto");

// Store OTP temporarily (in production, use Redis or database)
const otpStore = new Map();
const OTP_EXPIRE_MS = 50 * 60 * 1000;
const VERIFIED_EXPIRE_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;

const sendOTP = async (req, res) => {
  try {
    const { username } = req.body || {};
    if (!username) {
      return res.status(400).json({
        success: false,
        message: "username is required",
      });
    }

    const user = await User.findOne({
      where: {
        username: username,
      },
    });

    if (!user) return res.json({ success: true, message: "If the account exists, an OTP will be sent" });

    const previousOtp = otpStore.get(username);
    if (previousOtp?.sentAt && Date.now() - previousOtp.sentAt < OTP_COOLDOWN_MS) {
      return res.status(429).json({ success: false, message: "Please wait before requesting another OTP" });
    }

    if (!process.env.EMAIL_USER || !process.env.SEND_PASS) {
      return res.status(503).json({ success: false, message: "Password reset email is not configured" });
    }

    const otp = crypto.randomInt(100000, 1000000);

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.SEND_PASS,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: username,
      subject: "OTP Verification",
      text: `Your OTP is: ${otp}`,
    };

    await transporter.sendMail(mailOptions);

    otpStore.set(username, {
      otp: otp.toString(),
      sentAt: Date.now(),
      otpExpireAt: Date.now() + OTP_EXPIRE_MS,
      verified: false,
      verifiedExpireAt: null,
    });

    res.json({
      success: true,
      message: "OTP sent successfully",
    });
  } catch (error) {
    logError("sendOTP", error, res);
  }
};

const verifyOtp = async (req, res) => {
  try {
    const { username, otp } = req.body || {};

    if (!username || !otp) {
      return res.status(400).json({
        success: false,
        message: "username and OTP are required",
      });
    }

    const user = await User.findOne({ where: { username: username } });
    if (!user) return res.status(400).json({ success: false, message: "Invalid password reset request" });

    const otpData = otpStore.get(username);
    if (!otpData) {
      return res.status(400).json({
        success: false,
        message: "OTP not found. Please request a new OTP",
      });
    }

    if (Date.now() > otpData.otpExpireAt) {
      otpStore.delete(username);
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new OTP",
      });
    }

    if (otpData.otp !== otp.toString()) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    otpStore.set(username, {
      ...otpData,
      verified: true,
      verifiedExpireAt: Date.now() + VERIFIED_EXPIRE_MS,
    });

    res.json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    logError("verifyOtp", error, res);
  }
};

const resetPassword = async (req, res) => {
  try {
    const { username, newPassword } = req.body || {};

    if (!username || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "username and newPassword are required",
      });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters long" });
    }

    const user = await User.findOne({ where: { username: username } });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const otpData = otpStore.get(username);
    if (!otpData || !otpData.verified) {
      return res.status(400).json({
        success: false,
        message: "OTP is not verified",
      });
    }

    if (!otpData.verifiedExpireAt || Date.now() > otpData.verifiedExpireAt) {
      otpStore.delete(username);
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new OTP",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await User.update({ password: hashedPassword, token_version: Number(user.token_version || 0) + 1, failed_login_attempts: 0, locked_until: null }, { where: { username } });
    otpStore.delete(username);

    res.json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    logError("resetPassword", error, res);
  }
};

module.exports = { sendOTP, verifyOtp, resetPassword };
