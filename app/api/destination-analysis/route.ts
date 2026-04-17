/**
 * POST /api/destination-analysis
 *
 * Returns destination intelligence for a given IATA code or search query.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  getDestinationInsight,
  searchDestinations,
} from "@/lib/destinationEngine";
import type { DestinationInsight } from "@/types";

interface SuccessResponse {
  success: true;
  data: DestinationInsight | DestinationInsight[];
  timestamp: string;
}

interface ErrorResponse {
  success: false;
  error: string;
  timestamp: string;
}

export async function POST(
  request: NextRequest,
): Promise<NextResponse<SuccessResponse | ErrorResponse>> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const now = new Date().toISOString();

    // Search mode
    if (typeof body.query === "string" && body.query.trim().length > 0) {
      const results = searchDestinations(body.query.trim());
      return NextResponse.json({ success: true, data: results, timestamp: now });
    }

    // Single IATA lookup
    if (typeof body.iata === "string" && body.iata.trim().length > 0) {
      const insight = getDestinationInsight(body.iata.trim());
      return NextResponse.json({ success: true, data: insight, timestamp: now });
    }

    return NextResponse.json(
      { success: false, error: "Provide either 'iata' (string) or 'query' (string).", timestamp: now },
      { status: 400 },
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred.", timestamp: new Date().toISOString() },
      { status: 500 },
    );
  }
}
