import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bookingId = Number(id);

    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
      return NextResponse.json({ message: "Invalid booking ID." }, { status: 400 });
    }

    const result = await pool.query(
      "DELETE FROM bookings WHERE id = $1 RETURNING id",
      [bookingId]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ message: "Booking not found." }, { status: 404 });
    }

    return NextResponse.json({ message: "Booking deleted." });
  } catch (error) {
    console.error("DELETE /api/bookings/[id]:", error);
    return NextResponse.json({ message: "Could not delete booking." }, { status: 500 });
  }
}
