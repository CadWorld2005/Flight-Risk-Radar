/**
 * POST /api/support-query
 *
 * Returns AI-generated support responses, delay advice,
 * alternative routes, and nearby services.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  generateSupportResponse,
  generateDelayAdvice,
  getAlternativeRoutes,
  getNearbyServices,
  type DelayReason,
} from "@/lib/supportEngine";
import { groqChat, type ChatMessage } from "@/lib/groqChat";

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

export async function POST(
  request: NextRequest,
): Promise<NextResponse<SuccessResponse | ErrorResponse>> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const now = new Date().toISOString();
    const action = body.action as string | undefined;

    switch (action) {
      case "chat": {
        const message = body.message as string | undefined;
        if (!message || message.trim().length === 0) {
          return NextResponse.json(
            { success: false, error: "message is required for chat action.", timestamp: now },
            { status: 400 },
          );
        }
        const context = {
          origin: body.origin as string | undefined,
          destination: body.destination as string | undefined,
          flightNumber: body.flightNumber as string | undefined,
        };

        // Parse conversation history if provided
        const rawHistory = Array.isArray(body.history) ? body.history as ChatMessage[] : [];

        // Try Groq AI first, fall back to local keyword engine
        const groqResponse = await groqChat({
          message,
          history: rawHistory,
          context,
        });

        const response = groqResponse ?? generateSupportResponse(message, context);

        return NextResponse.json({
          success: true,
          data: { response, source: groqResponse ? 'groq' : 'local' },
          timestamp: now,
        });
      }

      case "delay-advice": {
        const reason = (body.reason as DelayReason) ?? "unknown";
        const minutes = (body.estimatedDelayMinutes as number) ?? 60;
        const advice = generateDelayAdvice(reason, minutes);
        return NextResponse.json({
          success: true,
          data: { advice },
          timestamp: now,
        });
      }

      case "alternatives": {
        const origin = body.origin as string | undefined;
        const destination = body.destination as string | undefined;
        if (!origin || !destination) {
          return NextResponse.json(
            { success: false, error: "origin and destination are required.", timestamp: now },
            { status: 400 },
          );
        }
        const routes = getAlternativeRoutes(origin, destination);
        return NextResponse.json({
          success: true,
          data: { routes },
          timestamp: now,
        });
      }

      case "nearby-services": {
        const iata = body.iata as string | undefined;
        if (!iata) {
          return NextResponse.json(
            { success: false, error: "iata is required.", timestamp: now },
            { status: 400 },
          );
        }
        const services = getNearbyServices(iata);
        return NextResponse.json({
          success: true,
          data: { services },
          timestamp: now,
        });
      }

      default:
        return NextResponse.json(
          { success: false, error: "action must be one of: chat, delay-advice, alternatives, nearby-services.", timestamp: now },
          { status: 400 },
        );
    }
  } catch {
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred.", timestamp: new Date().toISOString() },
      { status: 500 },
    );
  }
}
