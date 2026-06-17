const Category = require("../models/Category");
const Product = require("../models/Product");

// @desc   Get all categories
// @route  GET /api/v1/categories
// @access Public
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true, parent: null }).populate(
      "subcategories",
      "name slug image"
    );
    res.status(200).json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
};

// @desc   Get single category with products
// @route  GET /api/v1/categories/:slug
// @access Public
exports.getCategory = async (req, res, next) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug }).populate("subcategories");
    if (!category) {
      return res.status(404).json({ success: false, message: "Category nahi mili" });
    }

    const products = await Product.find({ category: category._id, isActive: true })
      .limit(20)
      .sort("-createdAt");

    res.status(200).json({ success: true, data: { category, products } });
  } catch (err) {
    next(err);
  }
};

// @desc   Create category (Admin)
// @route  POST /api/v1/categories
// @access Private/Admin
exports.createCategory = async (req, res, next) => {
  try {
    const category = await Category.create(req.body);
    res.status(201).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
};

// @desc   Update category (Admin)
// @route  PUT /api/v1/categories/:id
// @access Private/Admin
exports.updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!category) {
      return res.status(404).json({ success: false, message: "Category nahi mili" });
    }
    res.status(200).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
};

// @desc   Delete category (Admin)
// @route  DELETE /api/v1/categories/:id
// @access Private/Admin
exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!category) {
      return res.status(404).json({ success: false, message: "Category nahi mili" });
    }
    res.status(200).json({ success: true, message: "Category delete ho gayi" });
  } catch (err) {
    next(err);
  }
};
