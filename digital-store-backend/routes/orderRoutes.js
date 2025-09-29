import express from "express";
import Order from "../models/Order.js";
import Stripe from "stripe";
import paypal from "paypal-rest-sdk";

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET);

paypal.configure({
  mode: "sandbox", // change to "live" for production
  client_id: process.env.PAYPAL_CLIENT_ID,
  client_secret: process.env.PAYPAL_SECRET,
});

// Stripe Checkout
router.post("/checkout/stripe", async (req, res) => {
  const { items } = req.body;

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    line_items: items.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: { name: item.title },
        unit_amount: item.price * 100,
      },
      quantity: item.qty,
    })),
    mode: "payment",
    success_url: "http://localhost:3000/success",
    cancel_url: "http://localhost:3000/cancel",
  });

  res.json({ url: session.url });
});

// PayPal Checkout
router.post("/checkout/paypal", (req, res) => {
  const { items, total } = req.body;

  const create_payment_json = {
    intent: "sale",
    payer: { payment_method: "paypal" },
    redirect_urls: {
      return_url: "http://localhost:3000/success",
      cancel_url: "http://localhost:3000/cancel",
    },
    transactions: [
      {
        item_list: {
          items: items.map((i) => ({
            name: i.title,
            price: i.price,
            currency: "USD",
            quantity: i.qty,
          })),
        },
        amount: { currency: "USD", total: total.toString() },
        description: "Order from MyStore",
      },
    ],
  };

  paypal.payment.create(create_payment_json, (error, payment) => {
    if (error) {
      res.status(500).json(error);
    } else {
      res.json(payment.links.find((l) => l.rel === "approval_url").href);
    }
  });
});

// Save Order
router.post("/", async (req, res) => {
  const { user, items, total, paymentMethod } = req.body;
  const order = await Order.create({ user, items, total, paymentMethod });
  res.json(order);
});

export default router;