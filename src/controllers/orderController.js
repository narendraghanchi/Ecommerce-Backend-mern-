const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Coupon = require("../models/Coupon");

// @desc   Create new order
// @route  POST /api/v1/orders
// @access Private
exports.createOrder = async (req, res, next) => {
  try {
    const { shippingAddress, paymentMethod, notes } = req.body;

    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: "Cart khaali hai" });
    }

    // Stock check karo
    for (const item of cart.items) {
      const product = await Product.findById(item.product._id);
      if (!product || product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `${item.product.name} ka stock available nahi`,
        });
      }
    }

    const orderItems = cart.items.map((item) => ({
      product: item.product._id,
      name: item.product.name,
      image: item.product.images[0]?.url,
      price: item.price,
      quantity: item.quantity,
    }));

    const itemsPrice = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const couponDiscount = cart.coupon?.discount || 0;
    const taxPrice = Math.round((itemsPrice - couponDiscount) * 0.18); // 18% GST
    const shippingPrice = itemsPrice > 500 ? 0 : 50; // Free shipping above ₹500
    const totalPrice = itemsPrice - couponDiscount + taxPrice + shippingPrice;

    const order = await Order.create({
      user: req.user._id,
      orderItems,
      shippingAddress,
      paymentMethod,
      itemsPrice,
      taxPrice,
      shippingPrice,
      totalPrice,
      notes,
      coupon: cart.coupon ? { code: cart.coupon.code, discount: couponDiscount } : undefined,
    });

    // Stock update karo
    for (const item of cart.items) {
      await Product.findByIdAndUpdate(item.product._id, {
        $inc: { stock: -item.quantity, sold: item.quantity },
      });
    }

    // Coupon usage update
    if (cart.coupon?.code) {
      await Coupon.findOneAndUpdate(
        { code: cart.coupon.code },
        { $inc: { usedCount: 1 }, $push: { usedBy: req.user._id } }
      );
    }

    // Cart clear karo
    await Cart.findOneAndDelete({ user: req.user._id });

    res.status(201).json({ success: true, message: "Order place ho gaya!", data: order });
  } catch (err) {
    next(err);
  }
};

// @desc   Get my orders
// @route  GET /api/v1/orders/my
// @access Private
exports.getMyOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const orders = await Order.find({ user: req.user._id })
      .populate("orderItems.product", "name images")
      .sort("-createdAt")
      .skip(skip)
      .limit(Number(limit));

    const total = await Order.countDocuments({ user: req.user._id });

    res.status(200).json({ success: true, total, data: orders });
  } catch (err) {
    next(err);
  }
};

// @desc   Get single order
// @route  GET /api/v1/orders/:id
// @access Private
exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate("user", "name email");

    if (!order) {
      return res.status(404).json({ success: false, message: "Order nahi mila" });
    }

    // Sirf apna order dekh sakta hai (admin except)
    if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Permission nahi hai" });
    }

    res.status(200).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

// @desc   Cancel order
// @route  PUT /api/v1/orders/:id/cancel
// @access Private
exports.cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Order nahi mila" });
    }

    if (!["pending", "confirmed"].includes(order.orderStatus)) {
      return res.status(400).json({ success: false, message: "Yeh order cancel nahi ho sakta" });
    }

    order.orderStatus = "cancelled";
    order.statusHistory.push({ status: "cancelled", note: req.body.reason || "User ne cancel kiya" });
    await order.save();

    // Stock wapas karo
    for (const item of order.orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity, sold: -item.quantity },
      });
    }

    res.status(200).json({ success: true, message: "Order cancel ho gaya", data: order });
  } catch (err) {
    next(err);
  }
};

// =================== ADMIN ===================

// @desc   Get all orders (Admin)
// @route  GET /api/v1/orders
// @access Private/Admin
exports.getAllOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = status ? { orderStatus: status } : {};

    const skip = (page - 1) * limit;
    const total = await Order.countDocuments(query);

    const orders = await Order.find(query)
      .populate("user", "name email")
      .sort("-createdAt")
      .skip(skip)
      .limit(Number(limit));

    const revenue = await Order.aggregate([
      { $match: { isPaid: true } },
      { $group: { _id: null, total: { $sum: "$totalPrice" } } },
    ]);

    res.status(200).json({
      success: true,
      total,
      revenue: revenue[0]?.total || 0,
      data: orders,
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Update order status (Admin)
// @route  PUT /api/v1/orders/:id/status
// @access Private/Admin
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status, trackingNumber, note } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Order nahi mila" });
    }

    order.orderStatus = status;
    order.statusHistory.push({ status, note: note || `Status updated to ${status}` });

    if (trackingNumber) order.trackingNumber = trackingNumber;
    if (status === "delivered") {
      order.isDelivered = true;
      order.deliveredAt = Date.now();
    }
    if (status === "confirmed") {
      order.isPaid = true;
      order.paidAt = Date.now();
    }

    await order.save();
    res.status(200).json({ success: true, message: "Status update ho gaya", data: order });
  } catch (err) {
    next(err);
  }
};
