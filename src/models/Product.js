const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name zaroori hai"],
      trim: true,
      maxlength: [200, "Name 200 characters se zyada nahi"],
    },
    slug: { type: String, unique: true },
    description: {
      type: String,
      required: [true, "Description zaroori hai"],
    },
    price: {
      type: Number,
      required: [true, "Price zaroori hai"],
      min: [0, "Price negative nahi ho sakta"],
    },
    discountPrice: {
      type: Number,
      default: 0,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category zaroori hai"],
    },
    brand: { type: String, trim: true },
    images: [
      {
        url: { type: String, required: true },
        alt: String,
      },
    ],
    stock: {
      type: Number,
      required: [true, "Stock zaroori hai"],
      min: [0, "Stock negative nahi ho sakta"],
      default: 0,
    },
    sold: { type: Number, default: 0 },
    ratings: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    reviews: [reviewSchema],
    tags: [String],
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    specifications: [
      {
        key: String,
        value: String,
      },
    ],
    weight: Number,
    dimensions: {
      length: Number,
      width: Number,
      height: Number,
    },
    sku: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

// Slug auto-generate
productSchema.pre("save", function (next) {
  if (this.isModified("name")) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }
  next();
});

// Average rating calculate karo
productSchema.methods.calculateAvgRating = function () {
  if (this.reviews.length === 0) {
    this.ratings = 0;
    this.numReviews = 0;
  } else {
    const total = this.reviews.reduce((sum, r) => sum + r.rating, 0);
    this.ratings = (total / this.reviews.length).toFixed(1);
    this.numReviews = this.reviews.length;
  }
};

// Virtual: discount percentage
productSchema.virtual("discountPercent").get(function () {
  if (this.discountPrice && this.price > 0) {
    return Math.round(((this.price - this.discountPrice) / this.price) * 100);
  }
  return 0;
});

productSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Product", productSchema);
