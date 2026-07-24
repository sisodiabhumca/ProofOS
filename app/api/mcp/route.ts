import { currentUser } from "@/lib/auth";
import { callMcpTool, mcpTools } from "@/lib/mcp";
import { mcpRequestSchema } from "@/lib/schemas";
import { enforceRateLimit } from "@/lib/rate-limit";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  let requestId: string | number | null = null;
  try {
    if (Number(request.headers.get("content-length") ?? "0") > 150_000) {
      return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Request too large" } }, { status: 413 });
    }
    const rpc = mcpRequestSchema.parse(await request.json());
    requestId = rpc.id ?? null;
    if (rpc.method === "initialize") {
      return Response.json({
        jsonrpc: "2.0",
        id: requestId,
        result: { protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "proofos", version: "0.1.0" } }
      });
    }
    if (rpc.method === "notifications/initialized") return new Response(null, { status: 204 });
    if (rpc.method === "tools/list") {
      return Response.json({ jsonrpc: "2.0", id: requestId, result: { tools: mcpTools } });
    }
    if (rpc.method === "tools/call") {
      const params = rpc.params ?? {};
      const name = typeof params.name === "string" ? params.name : "";
      const owner = await currentUser();
      enforceRateLimit(owner, "mcp-tool-call", 300);
      const result = await callMcpTool(owner, name, params.arguments ?? {});
      return Response.json({
        jsonrpc: "2.0", id: requestId,
        result: { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result }
      });
    }
    return Response.json({ jsonrpc: "2.0", id: requestId, error: { code: -32601, message: "Method not found" } });
  } catch (error) {
    if (error instanceof Error && error.message === "rate_limited") {
      return Response.json(
        { jsonrpc: "2.0", id: requestId, error: { code: -32029, message: "Too many requests" } },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }
    const message = error instanceof Error && error.message === "unknown_tool" ? "Unknown tool" : "Invalid request";
    return Response.json({ jsonrpc: "2.0", id: requestId, error: { code: -32602, message } }, { status: 400 });
  }
}

export async function GET() {
  return Response.json({
    name: "ProofOS MCP Gateway",
    transport: "streamable-http",
    endpoint: "/api/mcp",
    supportedProviders: ["web", "spreadsheet", "github", "sql", "document"]
  });
}
