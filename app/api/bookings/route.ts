import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export const runtime = "nodejs";

function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isRealTime(value: string) {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [hours, minutes] = value.split(":").map(Number);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

export async function GET() {
  try {
    const result = await pool.query(
      `SELECT id, name, phone, guests,
              TO_CHAR(reservation_date, 'YYYY-MM-DD') AS date,
              TO_CHAR(reservation_time, 'HH24:MI') AS time,
              created_at AS "createdAt"
       FROM bookings
       ORDER BY created_at DESC`
    );

    return NextResponse.json(result.rows.map((row) => ({ ...row, id: Number(row.id) })));
  } catch (error) {
    console.error("GET /api/bookings:", error);
    return NextResponse.json({ message: "Could not load bookings." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const guests = Number(body?.guests);
    const date = body?.date;
    const time = body?.time;

    if (
      !name || name.length > 100 ||
      !/^\d{10}$/.test(phone) ||
      !Number.isInteger(guests) || guests < 1 || guests > 20 ||
      typeof date !== "string" || !isRealDate(date) ||
      typeof time !== "string" || !isRealTime(time)
    ) {
      return NextResponse.json({ message: "Please enter valid booking details." }, { status: 400 });
    }

    const result = await pool.query(
      `INSERT INTO bookings (name, phone, guests, reservation_date, reservation_time)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, phone, guests,
                 TO_CHAR(reservation_date, 'YYYY-MM-DD') AS date,
                 TO_CHAR(reservation_time, 'HH24:MI') AS time,
                 created_at AS "createdAt"`,
      [name, phone, guests, date, time]
    );

    return NextResponse.json(
      { ...result.rows[0], id: Number(result.rows[0].id) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/bookings:", error);
    return NextResponse.json({ message: "Could not create booking." }, { status: 500 });
  }
}
