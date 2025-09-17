const Joi = require('joi');

const registerSchema = Joi.object({
    username: Joi.string().min(3).max(100).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(100).required(),
    phoneNo: Joi.string().pattern(/^[0-9]{10,15}$/).required()
});
const loginSchema = Joi.object({
    email: Joi.string().required(),
    password: Joi.string().required()
});
const cashBookSchema = Joi.object({
    amount: Joi.number().positive().required(),
    type: Joi.string().valid("credit", "debit").required(),
    description: Joi.string().max(255).allow("", null)
});

module.exports.registerSchema = registerSchema;
module.exports.loginSchema = loginSchema;
module.exports.cashBookSchema = cashBookSchema;