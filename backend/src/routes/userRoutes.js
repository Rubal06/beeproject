const express = require("express");
const userController = require("../controllers/userController");
const { authenticateToken } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authenticateToken);
router.get("/me/favorites", userController.listFavorites);
router.post("/me/favorites/:restaurantId", userController.addFavorite);
router.delete("/me/favorites/:restaurantId", userController.removeFavorite);

module.exports = router;