const Joi = require("joi");

// 1. AUTH SCHEMAS
const loginSchema = Joi.object({
  identifier: Joi.string().trim().min(3).optional(),
  email: Joi.string().trim().optional(),
  username: Joi.string().trim().optional(),
  password: Joi.string().min(4).required(),
});

// 2. ORDER SCHEMAS (Sesuai payload CreateOrderModal & EditOrderModal)
const createOrderSchema = Joi.object({
  customer_name: Joi.string().trim().min(2).required().messages({
    "string.empty": "Nama pelanggan wajib diisi",
    "any.required": "Nama pelanggan wajib diisi",
  }),
  customer_phone: Joi.string().trim().allow("", null).optional(),
  deadline: Joi.string().trim().allow("", null).optional(),
  items: Joi.array().min(1).optional(),
});

const updateOrderSchema = Joi.object({
  customer_name: Joi.string().trim().min(2).optional(),
  customer_phone: Joi.string().trim().allow("", null).optional(),
  deadline: Joi.string().trim().allow("", null).optional(),
  items: Joi.array().optional(),
});

const updateOrderStatusSchema = Joi.object({
  status: Joi.string().trim().min(2).required().messages({
    "string.empty": "Status pesanan wajib diisi",
    "any.required": "Status pesanan wajib diisi",
  }),
});

// 3. DOCUMENT SCHEMAS (Sesuai payload createDocumentModal)
const createDocumentSchema = Joi.object({
  order_id: Joi.alternatives().try(Joi.number(), Joi.string()).required(),
  type: Joi.string().trim().required(),
  dp_percentage: Joi.number().min(0).max(100).allow(null).optional(),
  notes: Joi.string().trim().allow("", null).optional(),
});

// 4. CATALOG SCHEMAS (Sesuai payload CatalogPage)
const productSchema = Joi.object({
  name: Joi.string().trim().min(2).required(),
  category: Joi.string().trim().allow("", null).optional(),
});

const printConfigSchema = Joi.object({
  print_type: Joi.string().trim().required(),
  position: Joi.string().trim().allow("", null).optional(),
  extra_price: Joi.number().min(0).optional(),
});

const colorSchema = Joi.object({
  name: Joi.string().trim().min(1).required(),
  hex_code: Joi.string().trim().allow("", null).optional(),
});

module.exports = {
  loginSchema,
  createOrderSchema,
  updateOrderSchema,
  updateOrderStatusSchema,
  createDocumentSchema,
  productSchema,
  printConfigSchema,
  colorSchema,
};