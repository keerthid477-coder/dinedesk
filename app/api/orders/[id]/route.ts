import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

async function getId(context: RouteContext) {
  const { id } = await context.params;
  const numericId = Number(id);
  return Number.isSafeInteger(numericId) && numericId > 0 ? numericId : null;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const id = await getId(context);
    if (!id) return NextResponse.json({ message: "Invalid order ID." }, { status: 400 });

    const result = await pool.query(
      `SELECT id, items, total, status,
              payment_status AS "paymentStatus",
              payment_method AS "paymentMethod",
              created_at AS "createdAt"
       FROM orders WHERE id = $1`,
      [id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ message: "Order not found." }, { status: 404 });
    }

    const row = result.rows[0];
    return NextResponse.json({ ...row, id: Number(row.id), total: Number(row.total) });
  } catch (error) {
    console.error("GET /api/orders/[id]:", error);
    return NextResponse.json({ message: "Could not retrieve order." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const id = await getId(context);
    if (!id) return NextResponse.json({ message: "Invalid order ID." }, { status: 400 });

    const body = await request.json();
    const allowed = ["Pending", "Preparing", "Ready", "Completed", "Cancelled"];
    if (!allowed.includes(body?.status)) {
      return NextResponse.json({ message: "Invalid order status." }, { status: 400 });
    }

    const result = await pool.query(
      `UPDATE orders SET status = $1 WHERE id = $2
       RETURNING id, status`,
      [body.status, id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ message: "Order not found." }, { status: 404 });
    }

    return NextResponse.json({ ...result.rows[0], id: Number(result.rows[0].id) });
  } catch (error) {
    console.error("PATCH /api/orders/[id]:", error);
    return NextResponse.json({ message: "Could not update order." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const id = await getId(context);
    if (!id) return NextResponse.json({ message: "Invalid order ID." }, { status: 400 });

    const result = await pool.query("DELETE FROM orders WHERE id = $1 RETURNING id", [id]);
    if (result.rowCount === 0) {
      return NextResponse.json({ message: "Order not found." }, { status: 404 });
    }

    return NextResponse.json({ message: "Order deleted." });
  } catch (error) {
    console.error("DELETE /api/orders/[id]:", error);
    return NextResponse.json({ message: "Could not delete order." }, { status: 500 });
  }
}
