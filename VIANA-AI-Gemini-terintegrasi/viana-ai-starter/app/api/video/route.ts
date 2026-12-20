import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "GEMINI_API_KEY belum dipasang di Vercel." }, { status: 503 });
  try {
    const { prompt, image } = await request.json();
    if (typeof prompt !== "string" || !prompt.trim()) return NextResponse.json({ error: "Deskripsi video wajib diisi." }, { status: 400 });
    const model = process.env.GEMINI_VIDEO_MODEL || "gemini-omni-1.2-flash";
    const input: any[] = [{ type: "text", text: prompt.trim().slice(0, 5000) }];
    if (image && typeof image.data === "string" && typeof image.mimeType === "string") {
      input.push({ type: "image", data: image.data, mime_type: image.mimeType });
    }
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey, "Api-Revision": "2026-05-20" },
      body: JSON.stringify({ model, input, background: true, response_format: [{ type: "video", delivery: "inline" }] }), cache: "no-store"
    });
    const data = await upstream.json();
    if (!upstream.ok) return NextResponse.json({ error: data?.error?.message || "Model video tidak tersedia untuk API key/proyek ini." }, { status: upstream.status });
    return NextResponse.json({ id: data.id, status: data.status || "in_progress" });
  } catch { return NextResponse.json({ error: "Tidak dapat memulai pembuatan video." }, { status: 500 }); }
}

export async function GET(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  const id = request.nextUrl.searchParams.get("id");
  if (!apiKey) return NextResponse.json({ error: "GEMINI_API_KEY belum dipasang di Vercel." }, { status: 503 });
  if (!id || !/^[-_a-zA-Z0-9.]+$/.test(id)) return NextResponse.json({ error: "ID proses video tidak valid." }, { status: 400 });
  try {
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/interactions/${encodeURIComponent(id)}`, {
      headers: { "x-goog-api-key": apiKey, "Api-Revision": "2026-05-20" }, cache: "no-store"
    });
    const data = await upstream.json();
    if (!upstream.ok) return NextResponse.json({ error: data?.error?.message || "Gagal memeriksa status video." }, { status: upstream.status });
    const video = data?.steps?.flatMap((step: any) => step.content || []).find((part: any) => part.type === "video" && part.data);
    return NextResponse.json({ status: data.status, video: video ? `data:${video.mime_type || "video/mp4"};base64,${video.data}` : null, error: data.error?.message });
  } catch { return NextResponse.json({ error: "Gagal memeriksa proses video." }, { status: 500 }); }
}
