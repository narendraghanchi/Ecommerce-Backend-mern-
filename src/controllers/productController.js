const Product = require("../models/Product");

// @desc   Get all products with filter, sort, search, pagination
// @route  GET /api/v1/products
// @access Public
exports.getProducts = async (req, res, next) => {
  try {
    const { keyword, category, minPrice, maxPrice, rating, sort, page = 1, limit = 12 } = req.query;

    const query = { isActive: true };

    // Search by keyword
    if (keyword) query.name = { $regex: keyword, $options: "i" };

    // Filter by category
    if (category) query.category = category;

    // Filter by price range
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Filter by rating
    if (rating) query.ratings = { $gte: Number(rating) };

    // Sort
    let sortBy = "-createdAt";
    if (sort === "price_asc") sortBy = "price";
    else if (sort === "price_desc") sortBy = "-price";
    else if (sort === "rating") sortBy = "-ratings";
    else if (sort === "popular") sortBy = "-sold";
    else if (sort === "newest") sortBy = "-createdAt";

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Product.countDocuments(query);

    const products = await Product.find(query)
      .populate("category", "name slug")
      .sort(sortBy)
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: products,
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Get single product
// @route  GET /api/v1/products/:id
// @access Public
exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("category", "name slug")
      .populate("reviews.user", "name avatar");

    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: "Product nahi mila" });
    }

    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// @desc   Create product (Admin)
// @route  POST /api/v1/products
// @access Private/Admin
exports.createProduct = async (req, res, next) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// @desc   Update product (Admin)
// @route  PUT /api/v1/products/:id
// @access Private/Admin
exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      return res.status(404).json({ success: false, message: "Product nahi mila" });
    }

    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

// @desc   Delete product (Admin)
// @route  DELETE /api/v1/products/:id
// @access Private/Admin
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product nahi mila" });
    }
    product.isActive = false;
    await product.save();
    res.status(200).json({ success: true, message: "Product delete ho gaya" });
  } catch (err) {
    next(err);
  }
};

// @desc   Add product review
// @route  POST /api/v1/products/:id/review
// @access Private
exports.addReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: "Product nahi mila" });
    }

    // Already reviewed?
    const alreadyReviewed = product.reviews.find(
      (r) => r.user.toString() === req.user._id.toString()
    );

    if (alreadyReviewed) {
      alreadyReviewed.rating = rating;
      alreadyReviewed.comment = comment;
    } else {
      product.reviews.push({
        user: req.user._id,
        name: req.user.name,
        rating: Number(rating),
        comment,
      });
    }

    product.calculateAvgRating();
    await product.save();

    res.status(200).json({ success: true, message: "Review add ho gaya" });
  } catch (err) {
    next(err);
  }
};

// @desc   Get featured products
// @route  GET /api/v1/products/featured
// @access Public
exports.getFeaturedProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isFeatured: true, isActive: true })
      .populate("category", "name")
      .limit(8);
    res.status(200).json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
};

// @desc   Toggle wishlist
// @route  POST /api/v1/products/:id/wishlist
// @access Private
exports.toggleWishlist = async (req, res, next) => {
  try {
    const user = req.user;
    const productId = req.params.id;

    const index = user.wishlist.indexOf(productId);
    let message;

    if (index === -1) {
      user.wishlist.push(productId);
      message = "Wishlist mein add ho gaya";
    } else {
      user.wishlist.splice(index, 1);
      message = "Wishlist se remove ho gaya";
    }

    await user.save();
    res.status(200).json({ success: true, message, wishlist: user.wishlist });
  } catch (err) {
    next(err);
  }
};
