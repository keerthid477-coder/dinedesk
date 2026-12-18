import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { MENU } from "@/lib/menu";

export const runtime = "nodejs";

const paymentMethods = ["UPI", "Credit Card", "Debit Card", "Cash on Delivery"];

export async function GET() {
  try {
    const result = await pool.query(
      `SELECT id, items, total, status,
              payment_status AS "paymentStatus",
              payment_method AS "paymentMethod",
              created_at AS "createdAt"
       FROM orders
       ORDER BY created_at DESC`
    );

    const orders = result.rows.map((row) => ({
      ...row,
      id: Number(row.id),
      total: Number(row.total),
      createdAt: row.createdAt,
    }));

    return NextResponse.json(orders);
  } catch (error) {
    console.error("GET /api/orders:", error);
    return NextResponse.json({ message: "Could not load orders." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { items, paymentMethod } = body ?? {};

    if (!Array.isArray(items) || items.length === 0 || !paymentMethods.includes(paymentMethod)) {
      return NextResponse.json({ message: "Invalid order details." }, { status: 400 });
    }

    const normalizedItems: { id: number; name: string; price: number; quantity: number }[] = [];

    for (const item of items) {
      const menuItem = MENU.find((food) => food.id === Number(item?.id));
      const quantity = Number(item?.quantity);

      if (!menuItem || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return NextResponse.json({ message: "Invalid cart item." }, { status: 400 });
      }

      const existing = normalizedItems.find((entry) => entry.id === menuItem.id);
      if (existing) {
        existing.quantity += quantity;
      } else {
        normalizedItems.push({
          id: menuItem.id,
          name: menuItem.name,
          price: menuItem.price,
          quantity,
        });
      }
    }

    const total = normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const paymentStatus =
      paymentMethod === "Cash on Delivery"
        ? "Pending (Cash on Delivery)"
        : "Demo only - not charged";

    const result = await pool.query(
      `INSERT INTO orders (items, total, payment_status, payment_method)
       VALUES ($1::jsonb, $2, $3, $4)
       RETURNING id, items, total, status,
                 payment_status AS "paymentStatus",
                 payment_method AS "paymentMethod",
                 created_at AS "createdAt"`,
      [JSON.stringify(normalizedItems), total, paymentStatus, paymentMethod]
    );

    const row = result.rows[0];
    return NextResponse.json(
      { ...row, id: Number(row.id), total: Number(row.total) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/orders:", error);
    return NextResponse.json({ message: "Could not place order." }, { status: 500 });
  }
}
