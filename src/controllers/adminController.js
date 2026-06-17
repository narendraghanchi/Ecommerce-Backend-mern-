const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");

// @desc   Dashboard stats
// @route  GET /api/v1/admin/dashboard
// @access Private/Admin
exports.getDashboardStats = async (req, res, next) => {
  try {
    const [totalUsers, totalProducts, totalOrders, revenueData] = await Promise.all([
      User.countDocuments({ role: "user" }),
      Product.countDocuments({ isActive: true }),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { isPaid: true } },
        { $group: { _id: null, revenue: { $sum: "$totalPrice" } } },
      ]),
    ]);

    // Last 7 days orders
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentOrders = await Order.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
          revenue: { $sum: "$totalPrice" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Top selling products
    const topProducts = await Product.find({ isActive: true })
      .sort("-sold")
      .limit(5)
      .select("name sold price images");

    // Orders by status
    const ordersByStatus = await Order.aggregate([
      { $group: { _id: "$orderStatus", count: { $sum: 1 } } },
    ]);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalProducts,
          totalOrders,
          totalRevenue: revenueData[0]?.revenue || 0,
        },
        recentOrders,
        topProducts,
        ordersByStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Get all users (Admin)
// @route  GET /api/v1/admin/users
// @access Private/Admin
exports.getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const query = search
      ? { $or: [{ name: { $regex: search, $options: "i" } }, { email: { $regex: search, $options: "i" } }] }
      : {};

    const users = await User.find(query)
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort("-createdAt");

    const total = await User.countDocuments(query);
    res.status(200).json({ success: true, total, data: users });
  } catch (err) {
    next(err);
  }
};

// @desc   Toggle user active status (Admin)
// @route  PUT /api/v1/admin/users/:id/toggle
// @access Private/Admin
exports.toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User nahi mila" });
    }
    user.isActive = !user.isActive;
    await user.save();
    res.status(200).json({
      success: true,
      message: `User ${user.isActive ? "activate" : "deactivate"} ho gaya`,
    });
  } catch (err) {
    next(err);
  }
};
