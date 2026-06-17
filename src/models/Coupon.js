const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Coupon code zaroori hai"],
      unique: true,
      uppercase: true,
      trim: true,
    },
    discountType: {
      type: String,
      enum: ["percentage", "fixed"],
      required: true,
    },
    discountValue: {
      type: Number,
      required: true,
      min: [0, "Discount negative nahi ho sakta"],
    },
    minOrderAmount: { type: Number, default: 0 },
    maxDiscount: Number,
    usageLimit: { type: Number, default: 1 },
    usedCount: { type: Number, default: 0 },
    validFrom: { type: Date, default: Date.now },
    validUntil: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
    applicableCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
    usedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

couponSchema.methods.isValid = function (orderAmount, userId) {
  const now = new Date();
  if (!this.isActive) return { valid: false, msg: "Coupon active nahi hai" };
  if (now < this.validFrom || now > this.validUntil)
    return { valid: false, msg: "Coupon expire ho gaya ya abhi valid nahi" };
  if (this.usedCount >= this.usageLimit)
    return { valid: false, msg: "Coupon limit khatam ho gayi" };
  if (orderAmount < this.minOrderAmount)
    return { valid: false, msg: `Minimum order ₹${this.minOrderAmount} ka hona chahiye` };
  if (this.usedBy.includes(userId))
    return { valid: false, msg: "Yeh coupon already use kar chuke ho" };
  return { valid: true };
};

couponSchema.methods.calculateDiscount = function (orderAmount) {
  let discount =
    this.discountType === "percentage"
      ? (orderAmount * this.discountValue) / 100
      : this.discountValue;
  if (this.maxDiscount) discount = Math.min(discount, this.maxDiscount);
  return Math.min(discount, orderAmount);
};

module.exports = mongoose.model("Coupon", couponSchema);
