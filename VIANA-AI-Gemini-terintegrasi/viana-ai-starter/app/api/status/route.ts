import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    app: "VIANA AI",
    status: "starter",
    providersConfigured: {
      runpod: Boolean(process.env.RUNPOD_API_KEY && process.env.RUNPOD_ENDPOINT_ID),
      comfyicu: Boolean(process.env.COMFYICU_API_KEY && process.env.COMFYICU_WORKFLOW_ID),
      chat: Boolean(process.env.CHAT_PROVIDER_API_KEY)
    },
    message: "Provider credentials are checked server-side only."
  });
}
