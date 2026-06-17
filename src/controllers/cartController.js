const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Coupon = require("../models/Coupon");

// @desc   Get cart
// @route  GET /api/v1/cart
// @access Private
exports.getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate(
      "items.product",
      "name price discountPrice images stock isActive"
    );

    if (!cart) {
      return res.status(200).json({ success: true, data: { items: [], totalAmount: 0, totalItems: 0 } });
    }

    res.status(200).json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
};

// @desc   Add item to cart
// @route  POST /api/v1/cart
// @access Private
exports.addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: "Product nahi mila" });
    }

    if (product.stock < quantity) {
      return res.status(400).json({ success: false, message: `Sirf ${product.stock} item available hain` });
    }

    const price = product.discountPrice > 0 ? product.discountPrice : product.price;

    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId
    );

    if (existingItem) {
      const newQty = existingItem.quantity + quantity;
      if (newQty > product.stock) {
        return res.status(400).json({ success: false, message: "Stock available nahi hai" });
      }
      existingItem.quantity = newQty;
      existingItem.price = price;
    } else {
      cart.items.push({ product: productId, quantity, price });
    }

    await cart.save();
    await cart.populate("items.product", "name price discountPrice images stock");

    res.status(200).json({ success: true, message: "Cart mein add ho gaya", data: cart });
  } catch (err) {
    next(err);
  }
};

// @desc   Update cart item quantity
// @route  PUT /api/v1/cart/:productId
// @access Private
exports.updateCartItem = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json({ success: false, message: "Cart khaali hai" });
    }

    const item = cart.items.find(
      (i) => i.product.toString() === req.params.productId
    );

    if (!item) {
      return res.status(404).json({ success: false, message: "Item cart mein nahi" });
    }

    const product = await Product.findById(req.params.productId);
    if (quantity > product.stock) {
      return res.status(400).json({ success: false, message: `Sirf ${product.stock} stock available hai` });
    }

    item.quantity = quantity;
    await cart.save();

    res.status(200).json({ success: true, data: cart });
  } catch (err) {
    next(err);
  }
};

// @desc   Remove item from cart
// @route  DELETE /api/v1/cart/:productId
// @access Private
exports.removeFromCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: "Cart nahi mila" });
    }

    cart.items = cart.items.filter(
      (item) => item.product.toString() !== req.params.productId
    );

    await cart.save();
    res.status(200).json({ success: true, message: "Item remove ho gaya", data: cart });
  } catch (err) {
    next(err);
  }
};

// @desc   Clear cart
// @route  DELETE /api/v1/cart
// @access Private
exports.clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndDelete({ user: req.user._id });
    res.status(200).json({ success: true, message: "Cart saaf ho gaya" });
  } catch (err) {
    next(err);
  }
};

// @desc   Apply coupon
// @route  POST /api/v1/cart/coupon
// @access Private
exports.applyCoupon = async (req, res, next) => {
  try {
    const { code } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: "Cart khaali hai" });
    }

    const coupon = await Coupon.findOne({ code: code.toUpperCase() });
    if (!coupon) {
      return res.status(404).json({ success: false, message: "Coupon nahi mila" });
    }

    const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const validation = coupon.isValid(subtotal, req.user._id);

    if (!validation.valid) {
      return res.status(400).json({ success: false, message: validation.msg });
    }

    const discount = coupon.calculateDiscount(subtotal);
    cart.coupon = { code: coupon.code, discount };
    await cart.save();

    res.status(200).json({
      success: true,
      message: `Coupon apply ho gaya! ₹${discount} ki discount mili`,
      discount,
      data: cart,
    });
  } catch (err) {
    next(err);
  }
};
