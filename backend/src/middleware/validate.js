const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body || {}, {
    abortEarly: false,
    allowUnknown: true, 
  });

  if (error) {
    return res.status(400).json({
      message: "Data input tidak valid",
      details: error.details.map((d) => d.message),
    });
  }

  req.body = value;
  next();
};

module.exports = validate;