const {
    authorizeCardPayment,
    authorizeCashPayment,
    completeReservationPayment,
    createPayment,
    deletePayment,
    getAllPayment,
    updatePayment,
} = require("../controllers/Payment.controller");
const { validate_token } = require("../middlewares/auth");

const paymentRoute = (app) => {
    const authenticated = validate_token();
    app.get('/api/payment', authenticated, getAllPayment);
    app.post('/api/payment', authenticated, createPayment);
    app.post('/api/payment/card', authenticated, authorizeCardPayment);
    app.post('/api/payment/cash', authenticated, authorizeCashPayment);
    app.post('/api/payment/complete', authenticated, completeReservationPayment);
    app.put('/api/payment/:id', authenticated, updatePayment);
    app.delete('/api/payment/:id', authenticated, deletePayment);
};

module.exports = paymentRoute;

