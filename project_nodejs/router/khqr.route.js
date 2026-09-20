const {generateKHQR, checkPaymentStatus, verifyKHQR} = require("../controllers/khqr.controller");
const khrqRoute = (app) => {
    app.post('/api/khqr/generate' , generateKHQR);        // Generate KHQR QR string
    app.post('/api/khqr/verify' , verifyKHQR);            // Verify KHQR string
    app.post('/api/khqr/check-payment' , checkPaymentStatus); // Check payment status via Bakong API
}

module.exports = khrqRoute      