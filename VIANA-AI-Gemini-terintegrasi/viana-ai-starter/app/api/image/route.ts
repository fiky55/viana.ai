import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "GEMINI_API_KEY belum dipasang di Vercel." }, { status: 503 });
  try {
    const { prompt } = await request.json();
    if (typeof prompt !== "string" || !prompt.trim()) return NextResponse.json({ error: "Deskripsi gambar wajib diisi." }, { status: 400 });
    const model = process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: `Buat satu gambar orisinal berdasarkan instruksi berikut. Ikuti kebijakan keselamatan dan jangan menambahkan teks kecuali diminta.

${prompt.trim().slice(0, 5000)}` }] }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"] }
      }), cache: "no-store"
    });
    const data = await upstream.json();
    if (!upstream.ok) return NextResponse.json({ error: data?.error?.message || "Gemini gagal membuat gambar." }, { status: upstream.status });
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const image = parts.find((part: any) => part.inlineData?.data);
    const text = parts.find((part: any) => part.text)?.text || "Gambar berhasil dibuat.";
    if (!image) return NextResponse.json({ error: text || "Model tidak mengembalikan gambar. Coba model lain atau periksa akses API." }, { status: 502 });
    return NextResponse.json({ text, image: `data:${image.inlineData.mimeType || "image/png"};base64,${image.inlineData.data}` });
  } catch { return NextResponse.json({ error: "Permintaan gambar gagal diproses." }, { status: 500 }); }
}
