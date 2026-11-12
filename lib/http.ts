import { NextResponse } from "next/server"

export function jsonError(
  error: string,
  status: number,
  extra?: Record<string, string | number | boolean | null>,
) {
  return NextResponse.json(
    { error, ...extra },
    { status, headers: { "Cache-Control": "no-store" } },
  )
}

export function jsonOk(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })
}
