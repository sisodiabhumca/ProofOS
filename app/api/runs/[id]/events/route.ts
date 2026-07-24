import { currentUser } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { recordEvent } from "@/lib/repository";
import { enforceRateLimit } from "@/lib/rate-limit";
import { recordEventSchema } from "@/lib/schemas";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const input = recordEventSchema.parse(await request.json());
    const owner = await currentUser();
    enforceRateLimit(owner, "record-event", 300);
    const event = await recordEvent(owner, z.uuid().parse(id), input);
    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
