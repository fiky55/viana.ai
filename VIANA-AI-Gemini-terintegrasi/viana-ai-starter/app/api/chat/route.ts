import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  if (!apiKey) {
    return NextResponse.json(
      { error: "API Gemini belum dikonfigurasi. Tambahkan GEMINI_API_KEY di Environment Variables hosting." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const contents = messages
      .filter((item: any) => item && ["user", "assistant"].includes(item.role) && typeof item.text === "string")
      .slice(-20)
      .map((item: any) => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [
          ...(typeof item.text === "string" && item.text ? [{ text: item.text.slice(0, 12000) }] : []),
          ...(item.image && typeof item.image.data === "string" && typeof item.image.mimeType === "string"
            ? [{ inlineData: { mimeType: item.image.mimeType, data: item.image.data } }]
            : [])
        ]
      }));

    if (!contents.length || contents[contents.length - 1].role !== "user") {
      return NextResponse.json({ error: "Pesan pengguna tidak ditemukan." }, { status: 400 });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: "Kamu adalah VIANA AI, asisten yang ramah, jelas, dan aman. Jawab dalam bahasa yang digunakan pengguna. Jangan mengaku memiliki kemampuan yang belum tersedia." }]
          },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
        }),
        cache: "no-store"
      }
    );

    const data = await response.json();
    if (!response.ok) {
      const message = data?.error?.message || "Permintaan ke penyedia AI gagal.";
      return NextResponse.json({ error: message }, { status: response.status });
    }

    const answer = data?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      return NextResponse.json({ error: "AI tidak mengembalikan teks. Coba kirim pesan lain." }, { status: 502 });
    }

    return NextResponse.json({ text: answer });
  } catch {
    return NextResponse.json({ error: "Tidak dapat menghubungi layanan AI. Periksa koneksi dan coba lagi." }, { status: 500 });
  }
}
