const { Customer } = require("../models");
const { Op } = require("sequelize");
const { logError } = require("../middlewares/logError");
const nodemailer = require("nodemailer");
const bcrypt = require("bcrypt");
const crypto = require("crypto");

// Store OTP temporarily (in production, use Redis or database)
const otpStore = new Map();
const OTP_EXPIRE_MS = 5 * 60 * 1000;
const VERIFIED_EXPIRE_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;

const sendOTP = async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "email is required",
      });
    }

    const user = await Customer.findOne({
      where: {
        email: email,
      },
    });

    if (!user) return res.json({ success: true, message: "If the account exists, an OTP will be sent" });

    const previousOtp = otpStore.get(email);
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
      to: email,
      subject: "OTP Verification",
      text: `Your OTP is: ${otp}`,
    };

    await transporter.sendMail(mailOptions);

    otpStore.set(email, {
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
    const { email, otp } = req.body || {};

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "email and OTP are required",
      });
    }

    const user = await Customer.findOne({ where: { email: email } });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const otpData = otpStore.get(email);
    if (!otpData) {
      return res.status(400).json({
        success: false,
        message: "OTP not found. Please request a new OTP",
      });
    }

    if (Date.now() > otpData.otpExpireAt) {
      otpStore.delete(email);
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

    otpStore.set(email, {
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
    const { email, newPassword } = req.body || {};

    if (!email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "email and newPassword are required",
      });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters long" });
    }

    const user = await Customer.findOne({ where: { email: email } });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const otpData = otpStore.get(email);
    if (!otpData || !otpData.verified) {
      return res.status(400).json({
        success: false,
        message: "OTP is not verified",
      });
    }

    if (!otpData.verifiedExpireAt || Date.now() > otpData.verifiedExpireAt) {
      otpStore.delete(email);
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new OTP",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await Customer.update({ password: hashedPassword }, { where: { email } });
    otpStore.delete(email);

    res.json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    logError("resetPassword", error, res);
  }
};

module.exports = { sendOTP, verifyOtp, resetPassword };
