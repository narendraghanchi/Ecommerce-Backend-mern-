const express = require("express");
const router = express.Router();
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  addReview,
  getFeaturedProducts,
  toggleWishlist,
} = require("../controllers/productController");
const { protect, authorize } = require("../middleware/auth");

router.get("/featured", getFeaturedProducts);
router.get("/", getProducts);
router.get("/:id", getProduct);
router.post("/", protect, authorize("admin"), createProduct);
router.put("/:id", protect, authorize("admin"), updateProduct);
router.delete("/:id", protect, authorize("admin"), deleteProduct);
router.post("/:id/review", protect, addReview);
router.post("/:id/wishlist", protect, toggleWishlist);

module.exports = router;
