/**
 * GET  /api/saved-trips        — list all saved trips + trend analysis
 * POST /api/saved-trips        — save a new trip report
 * DELETE /api/saved-trips      — delete a trip by id
 */

import { NextRequest, NextResponse } from "next/server";
import {
  getSavedTrips,
  saveTrip,
  deleteTrip,
  getRiskHistory,
  getTrendAnalysis,
} from "@/lib/savedTrips";
import type { RiskCategory } from "@/types";

interface SuccessResponse {
  success: true;
  data: Record<string, unknown>;
  timestamp: string;
}

interface ErrorResponse {
  success: false;
  error: string;
  timestamp: string;
}

type ApiResult = NextResponse<SuccessResponse | ErrorResponse>;

export async function GET(): Promise<ApiResult> {
  const now = new Date().toISOString();
  return NextResponse.json({
    success: true,
    data: {
      trips: getSavedTrips(),
      history: getRiskHistory(),
      trends: getTrendAnalysis(),
    },
    timestamp: now,
  });
}

export async function POST(request: NextRequest): Promise<ApiResult> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const now = new Date().toISOString();

    const required = ["flightNumber", "origin", "destination", "date", "riskScore", "riskLevel", "airline"];
    for (const field of required) {
      if (body[field] === undefined || body[field] === null) {
        return NextResponse.json(
          { success: false, error: `${field} is required.`, timestamp: now },
          { status: 400 },
        );
      }
    }

    const trip = saveTrip({
      flightNumber: body.flightNumber as string,
      origin: body.origin as string,
      destination: body.destination as string,
      date: body.date as string,
      riskScore: body.riskScore as number,
      riskLevel: body.riskLevel as RiskCategory,
      airline: body.airline as string,
    });

    return NextResponse.json({
      success: true,
      data: { trip },
      timestamp: now,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred.", timestamp: new Date().toISOString() },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest): Promise<ApiResult> {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const now = new Date().toISOString();

    if (!id) {
      return NextResponse.json(
        { success: false, error: "id query parameter is required.", timestamp: now },
        { status: 400 },
      );
    }

    const deleted = deleteTrip(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Trip not found.", timestamp: now },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      data: { deleted: true },
      timestamp: now,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred.", timestamp: new Date().toISOString() },
      { status: 500 },
    );
  }
}
