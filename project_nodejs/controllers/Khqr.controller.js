const {
  BakongKHQR,
  khqrData,
  IndividualInfo,
  MerchantInfo,
} = require("bakong-khqr");
const axios = require("axios");
const logError = require("../middlewares/logError");

const checkPaymentStatus = async (req, res) => {
  try {
    const { hash, md5 } = req.body;

    // Check if Bakong API is enabled
    const isBakongApiEnabled = ["true", "1", "yes", "on"].includes(
      String(process.env.BAKONG_API_ENABLED || "").toLowerCase(),
    );

    if (!isBakongApiEnabled) {
      return res.status(400).json({
        success: false,
        message:
          "Bakong API verification is not enabled. Please configure BAKONG_API_TOKEN in .env",
      });
    }

    if (!hash && !md5) {
      return res.status(400).json({
        success: false,
        message: "Hash or MD5 is required",
      });
    }

    // Call Bakong Open API to check transaction status
    const apiUrl =
      process.env.BAKONG_API_URL || "https://api-bakong.nbc.gov.kh";
    const apiToken = process.env.BAKONG_API_TOKEN;

    if (!apiToken) {
      return res.status(500).json({
        success: false,
        message:
          "Bakong API token is missing. Please set BAKONG_API_TOKEN in .env",
      });
    }

    // Determine which endpoint to use based on provided parameter
    const endpoint = hash
      ? "/v1/check_transaction_by_hash"
      : "/v1/check_transaction_by_md5";
    const requestBody = hash ? { hash } : { md5 };

    const response = await axios.post(`${apiUrl}${endpoint}`, requestBody, {
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      timeout: 10000, // 10 seconds timeout
    });

    // Official response format:
    // { responseCode: 0, responseMessage: "...", data: {...} }
    // responseCode: 0 = Success, 1 = Failed

    if (response.data && response.data.responseCode === 0) {
      const transactionData = response.data.data || {};

      return res.status(200).json({
        success: true,
        status: "COMPLETED",
        isCompleted: true,
        data: {
          status: "COMPLETED",
          isCompleted: true,
          hash: transactionData.hash,
          fromAccountId: transactionData.fromAccountId,
          toAccountId: transactionData.toAccountId,
          currency: transactionData.currency,
          amount: transactionData.amount,
          description: transactionData.description,
        },
        message:
          response.data.responseMessage || "Transaction found successfully",
      });
    }

    // responseCode: 1 = Failed
    return res.status(404).json({
      success: false,
      status: "PENDING",
      isCompleted: false,
      message: response.data?.responseMessage || "Transaction not found",
    });
  } catch (error) {
    console.error("Bakong API check payment error:", error.message);

    if (error.response) {
      const statusCode = error.response.status;
      const bakongMessage =
        error.response.data?.responseMessage ||
        error.response.data?.message ||
        "Failed to check payment status";

      const publicMessage =
        statusCode === 401
          ? "Bakong payment verification rejected the API token. Please verify BAKONG_API_TOKEN and BAKONG_API_URL."
          : statusCode === 400 || statusCode === 500
            ? `Bakong payment verification failed: ${bakongMessage}`
            : bakongMessage;

      return res.status(statusCode === 401 ? 502 : statusCode).json({
        success: false,
        message: publicMessage,
        bakong: {
          statusCode,
          responseCode: error.response.data?.responseCode,
          errorCode: error.response.data?.errorCode,
          responseMessage: bakongMessage,
        },
      });
    }

    logError(
      "khqrController - checkPaymentStatus",
      { message: error.message || "Unknown error" },
      res,
    );
  }
};

/**
 * Generate a KHQR QR code string for payment
 * POST /api/khqr/generate
 * Body: { amount, currency, billNumber, storeLabel, terminalLabel }
 */
const generateKHQR = async (req, res) => {
  try {
    const { amount, currency, billNumber } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Amount is required and must be greater than 0",
      });
    }

    // ─── Configure your Bakong account info here ───
    // TODO: Replace with your real Bakong account ID (e.g., "yourname@wing", "yourname@abaa")
    const BAKONG_ACCOUNT_ID =
      process.env.BAKONG_ACCOUNT_ID || "roeun_vathana1@bkrt";
    const MERCHANT_NAME = process.env.MERCHANT_NAME || "test";
    const MERCHANT_CITY = process.env.MERCHANT_CITY || "Phnom Penh";

    // Determine currency (default USD)
    const qrCurrency =
      currency === "KHR" ? khqrData.currency.khr : khqrData.currency.usd;

    const optionalData = {
      currency: qrCurrency,
      amount: parseFloat(amount),
      billNumber: billNumber || `INV-${Date.now()}`,
      mobileNumber: process.env.MERCHANT_PHONE || "",
      storeLabel: process.env.STORE_LABEL || "POS Store",
      terminalLabel: "POS-T1",
      expirationTimestamp: Date.now() + 5 * 60 * 1000, // expires in 5 minutes
    };

    // bakong-khqr v1.x signature: (bakongAccountID, merchantName, merchantCity, optional)
    // currency, amount and expirationTimestamp all live inside `optional`.
    // An amount is what makes the QR *dynamic* (trackable by MD5); without it
    // Bakong returns "System does not support static QR code" on check-payment.
    const individualInfo = new IndividualInfo(
      BAKONG_ACCOUNT_ID,
      MERCHANT_NAME,
      MERCHANT_CITY,
      optionalData,
    );

    const khqr = new BakongKHQR();
    const response = khqr.generateIndividual(individualInfo);

    if (response && response.data) {
      // response.data.qr contains the EMV-compliant KHQR string
      // This string can be encoded into a QR code image for customers to scan
      // with any Bakong-supported banking app (ABA, Wing, ACLEDA, etc.)
      return res.status(200).json({
        success: true,
        data: {
          qr: response.data.qr, // The KHQR string to encode as QR image
          md5: response.data.md5, // MD5 hash for verification
          merchantName: MERCHANT_NAME,
          currency: currency || "USD",
          amount: parseFloat(amount),
        },
        message: "KHQR generated successfully",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to generate KHQR",
    });
  } catch (error) {
    console.error("KHQR generation error:", error);
    logError(
      "khqrController",
      { message: error.message || "Unknown error" },
      res,
    );
  }
};

/**
 * Verify/decode a KHQR string
 * POST /api/khqr/verify
 * Body: { qrString }
 */
const verifyKHQR = async (req, res) => {
  try {
    const { qrString } = req.body;

    if (!qrString) {
      return res.status(400).json({
        success: false,
        message: "QR string is required",
      });
    }

    const isValid = BakongKHQR.verify(qrString).isValid;
    const decoded = BakongKHQR.decode(qrString);

    return res.status(200).json({
      success: true,
      data: {
        isValid,
        decoded,
      },
    });
  } catch (error) {
    console.error("KHQR verify error:", error);
    logError(
      "khqrController",
      { message: error.message || "Unknown error" },
      res,
    );
  }
};

module.exports = {
  generateKHQR,
  verifyKHQR,
  checkPaymentStatus,
};
