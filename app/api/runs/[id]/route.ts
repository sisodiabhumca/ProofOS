import { currentUser } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { getRun } from "@/lib/repository";
import { NextResponse } from "next/server";
import { z } from "zod";

const idSchema = z.uuid();

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return NextResponse.json({ run: await getRun(await currentUser(), idSchema.parse(id)) });
  } catch (error) {
    return apiError(error);
  }
}
