const uploadImage = require("../middleware/uploadMiddleware");
const express = require("express");
const restaurantController = require("../controllers/restaurantController");
const reviewController = require("../controllers/reviewController");
const { authenticateToken, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();
router.post(
  "/restaurants/:id/image",
  authenticateToken,
  authorizeRoles("owner"),
  uploadImage.single("image"),
  restaurantController.uploadRestaurantImage
);

router.route("/restaurants")
  .get(restaurantController.listRestaurants)
  .post(authenticateToken, authorizeRoles("owner"), restaurantController.createRestaurant);

router.get("/restaurants/mine", authenticateToken, authorizeRoles("owner"), restaurantController.listOwnedRestaurants);
router.get("/restaurants/:id/reviews/me", authenticateToken, authorizeRoles("customer"), reviewController.getMyReview);
router.put("/restaurants/:id/reviews/me", authenticateToken, authorizeRoles("customer"), reviewController.upsertMyReview);

router.route("/restaurants/:id")
  .get(restaurantController.getRestaurant)
  .put(authenticateToken, authorizeRoles("owner"), restaurantController.replaceRestaurant)
  .patch(authenticateToken, authorizeRoles("owner"), restaurantController.updateRestaurant)
  .delete(authenticateToken, authorizeRoles("owner"), restaurantController.deleteRestaurant);

module.exports = router;