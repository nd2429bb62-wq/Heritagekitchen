import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { MenuItem, Order, Reservation } from "./db.js";

const orderSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(30),
  email: z.email().optional().or(z.literal("")),
  items: z.array(z.object({
    dishId: z.string().min(1),
    quantity: z.coerce.number().int().min(1).max(20)
  })).min(1).max(50)
});

const reservationSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  email: z.email(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().min(1).max(20),
  guests: z.coerce.number().int().min(1).max(20),
  notes: z.string().trim().max(1000).optional()
});

export function createApp() {
  const app = express();
  const frontendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../frontend");

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({
    origin: process.env.FRONTEND_ORIGIN
      ? process.env.FRONTEND_ORIGIN.split(",").map(origin => origin.trim())
      : true
  }));
  app.use(express.json({ limit: "100kb" }));
  app.use("/api", rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 120,
    standardHeaders: "draft-8",
    legacyHeaders: false
  }));

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

  app.get("/api/menu", async (_req, res, next) => {
    try {
      const dishes = await MenuItem.find({ available: true })
        .select("dishId name description category priceNgN imageUrl -_id")
        .sort({ category: 1, name: 1 });
      res.json(dishes);
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/orders", async (req, res, next) => {
    try {
      const parsed = orderSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid order", details: parsed.error.flatten() });

      const dishIds = [...new Set(parsed.data.items.map(item => item.dishId))];
      const dishes = await MenuItem.find({ dishId: { $in: dishIds }, available: true });
      const dishMap = new Map(dishes.map(dish => [dish.dishId, dish]));
      if (dishes.length !== dishIds.length) return res.status(400).json({ error: "One or more dishes are unavailable" });

      const items = parsed.data.items.map(({ dishId, quantity }) => {
        const dish = dishMap.get(dishId);
        return { dishId, name: dish.name, quantity, unitPriceNgN: dish.priceNgN };
      });
      const totalNgN = items.reduce((total, item) => total + item.unitPriceNgN * item.quantity, 0);
      const order = await Order.create({
        customerName: parsed.data.customerName,
        phone: parsed.data.phone,
        email: parsed.data.email || undefined,
        items,
        totalNgN
      });
      res.status(201).json({ id: order.id, status: order.status, items, totalNgN });
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/orders/:id", async (req, res, next) => {
    try {
      const order = await Order.findById(req.params.id).select("items totalNgN status createdAt");
      if (!order) return res.status(404).json({ error: "Order not found" });
      res.json({ id: order.id, items: order.items, totalNgN: order.totalNgN, status: order.status, createdAt: order.createdAt });
    } catch {
      res.status(404).json({ error: "Order not found" });
    }
  });

  app.post("/api/reservations", async (req, res, next) => {
    try {
      const parsed = reservationSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid reservation", details: parsed.error.flatten() });
      const reservation = await Reservation.create({
        customerName: parsed.data.customerName,
        email: parsed.data.email,
        date: parsed.data.date,
        time: parsed.data.time,
        guests: parsed.data.guests,
        notes: parsed.data.notes
      });
      res.status(201).json({ id: reservation.id, status: reservation.status });
    } catch (error) {
      next(error);
    }
  });

  app.use(express.static(frontendDirectory));
  app.use((error, _req, res, _next) => {
    console.error(error);
    res.status(error.statusCode || 500).json({ error: error.statusCode ? error.message : "Internal server error" });
  });

  return app;
}
