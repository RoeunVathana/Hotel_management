const {generateKHQR, checkPaymentStatus, verifyKHQR} = require("../controllers/khqr.controller");
const { validate_token } = require("../middlewares/auth");
const khrqRoute = (app) => {
    const authenticated = validate_token();
    app.post('/api/khqr/generate' , authenticated, generateKHQR);        // Generate KHQR QR string
    app.post('/api/khqr/verify' , authenticated, verifyKHQR);            // Verify KHQR string
    app.post('/api/khqr/check-payment' , authenticated, checkPaymentStatus); // Check payment status via Bakong API
}

module.exports = khrqRoute
