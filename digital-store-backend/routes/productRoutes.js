import express from "express";
import axios from "axios";

const router = express.Router();

// Fetch products from DummyJSON and filter
router.get("/", async (req, res) => {
  try {
    const { data } = await axios.get("https://dummyjson.com/products?limit=50");
    const filtered = data.products.filter((p) =>
      ["fragrances", "skincare", "smartphones", "laptops"].includes(p.category)
    );
    res.json(filtered);
  } catch (err) {
    res.status(500).json({ message: "Error fetching products" });
  }
});

export default router;