'use client';

import { ChangeEvent, DragEvent, useEffect, useRef, useState } from "react";

type Mode = "Chat AI" | "Text to Image" | "Text to Video" | "Image to Video" | "Prompt Studio";
type Message = { role: "user" | "assistant"; text: string };

const modes: { name: Mode; icon: string; desc: string }[] = [
  { name: "Chat AI", icon: "✦", desc: "Tanya, diskusikan ide, dan susun konsep." },
  { name: "Text to Image", icon: "▧", desc: "Rancang gambar dari deskripsi teks." },
  { name: "Text to Video", icon: "▶", desc: "Rancang konsep video dari teks." },
  { name: "Image to Video", icon: "▣", desc: "Siapkan gerakan untuk gambar pilihanmu." },
  { name: "Prompt Studio", icon: "⌘", desc: "Susun prompt kreatif dan sinematik." }
];

async function fileToPayload(file: File): Promise<{ data: string; mimeType: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("Tidak dapat membaca foto.")); reader.readAsDataURL(file);
  });
  return { data: dataUrl.split(",")[1], mimeType: file.type || "image/jpeg" };
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("Chat AI");
  const [prompt, setPrompt] = useState("");
  const [notice, setNotice] = useState("VIANA AI masih dalam mode antarmuka. Hubungkan provider AI untuk mengaktifkan jawaban dan generasi.");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [sending, setSending] = useState(false);
  const [generatedImage, setGeneratedImage] = useState("");
  const [generatedVideo, setGeneratedVideo] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Halo! Saya VIANA AI. Ceritakan ide atau hal yang ingin kamu kerjakan hari ini." }
  ]);
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function chooseFile(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (selected) {
      if (!selected.type.startsWith("image/")) { setNotice("Pilih file gambar yang valid."); return; }
      if (selected.size > 3 * 1024 * 1024) { setNotice("Ukuran gambar maksimal 3 MB."); return; }
      setFile(selected);
      setNotice("Foto siap dikirim ke Gemini saat kamu menekan Kirim.");
    }
    e.target.value = "";
  }

  function dropFile(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const selected = e.dataTransfer.files?.[0];
    if (selected && selected.type.startsWith("image/")) {
      if (selected.size <= 3 * 1024 * 1024) setFile(selected);
      else setNotice("Ukuran gambar maksimal 3 MB.");
    }
  }

  async function submit() {
    if (sending) return;
    if (!prompt.trim() && !file) { setNotice("Tulis pesan atau pilih foto terlebih dahulu."); return; }
    if (mode === "Text to Image") {
      if (!prompt.trim()) { setNotice("Tulis deskripsi gambar terlebih dahulu."); return; }
      setSending(true); setGeneratedImage(""); setGeneratedVideo(""); setNotice("Gemini sedang membuat gambar...");
      try {
        const response = await fetch("/api/image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
        const data = await response.json(); if (!response.ok) throw new Error(data.error || "Gagal membuat gambar.");
        setGeneratedImage(data.image); setNotice("Gambar berhasil dibuat oleh Gemini."); setPrompt("");
      } catch (error) { setNotice(error instanceof Error ? error.message : "Gagal membuat gambar."); }
      finally { setSending(false); }
      return;
    }
    if (mode === "Text to Video" || mode === "Image to Video") {
      if (!prompt.trim()) { setNotice("Tulis deskripsi gerakan atau adegan video terlebih dahulu."); return; }
      if (mode === "Image to Video" && !file) { setNotice("Pilih foto terlebih dahulu untuk Image to Video."); return; }
      setSending(true); setGeneratedVideo(""); setNotice("Mengirim tugas video ke Gemini. Proses dapat memerlukan beberapa menit...");
      try {
        const image = file ? await fileToPayload(file) : null;
        const response = await fetch("/api/video", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt, image }) });
        const data = await response.json(); if (!response.ok) throw new Error(data.error || "Gagal memulai video.");
        let status = data.status; let attempts = 0;
        while (status !== "completed" && status !== "failed" && attempts < 36) {
          await new Promise(resolve => setTimeout(resolve, 8000));
          const check = await fetch(`/api/video?id=${encodeURIComponent(data.id)}`, { cache: "no-store" });
          const result = await check.json(); if (!check.ok) throw new Error(result.error || "Gagal memeriksa video.");
          status = result.status; attempts++;
          setNotice(status === "completed" ? "Video selesai." : `Gemini sedang membuat video... (${attempts * 8} detik)`);
          if (result.video) setGeneratedVideo(result.video);
          if (status === "failed") throw new Error(result.error || "Pembuatan video gagal.");
        }
        if (status !== "completed") throw new Error("Proses video masih berjalan. Coba periksa kembali beberapa saat lagi.");
        setNotice("Video berhasil dibuat oleh Gemini."); setPrompt("");
      } catch (error) { setNotice(error instanceof Error ? error.message : "Gagal membuat video."); }
      finally { setSending(false); }
      return;
    }

    const userText = prompt.trim();
    const imagePayload = file ? await fileToPayload(file) : null;
    const nextMessages: any[] = [...messages, { role: "user", text: userText, ...(imagePayload ? { image: imagePayload } : {}) }];
    setMessages(nextMessages);
    setPrompt("");
    setSending(true);
    setNotice("VIANA AI sedang menyiapkan jawaban...");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Permintaan AI gagal.");
      setMessages(prev => [...prev, { role: "assistant", text: data.text }]);
      setNotice(file ? "Foto dan pesan berhasil dikirim ke Gemini." : "Terhubung ke Gemini API.");
      if (file) setFile(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Terjadi kesalahan.";
      setNotice(message);
    } finally {
      setSending(false);
    }
  }

  const isImageMode = mode === "Image to Video" || mode === "Chat AI" || mode === "Text to Image";

  return (
    <main className="appShell">
      <aside className="sidebar">
        <div className="brand"><div className="brandMark">✦</div><div><b>VIANA AI</b><small>YOUR AI WORKSPACE</small></div></div>
        <button className="newChat" onClick={() => { setMode("Chat AI"); setMessages([{role:"assistant",text:"Percakapan baru dimulai. Apa yang ingin kamu bahas?"}]); setFile(null); }}>＋ <span>Percakapan baru</span></button>
        <div className="sideLabel">WORKSPACE</div>
        <nav>{modes.map(m => <button key={m.name} className={`navItem ${mode === m.name ? "selected" : ""}`} onClick={() => setMode(m.name)}><span className="navIcon">{m.icon}</span>{m.name}</button>)}</nav>
        <div className="sideBottom"><div className="profile"><div className="profileAvatar">V</div><div><b>Personal workspace</b><small>Mode pribadi</small></div><span className="more">···</span></div><div className="privateNote"><span className="greenDot"/> Ruang kerja pribadi</div></div>
      </aside>

      <section className="mainArea">
        <header className="topbar"><div className="mobileBrand"><span>✦</span> VIANA AI</div><div className="topStatus"><span className="statusDot"/> Personal workspace</div><button className="helpBtn" onClick={() => setNotice("VIANA AI: antarmuka siap. Sambungkan API melalui backend untuk mengaktifkan model.")}>Bantuan</button></header>
        <div className="content">
          <section className="welcome"><div className="welcomeBadge"><span>✦</span> PERSONAL AI STUDIO</div><h1>Apa yang ingin kamu<br/><em>buat hari ini?</em></h1><p>Satu tempat untuk bertanya, mengeksplorasi ide, dan membuat karya kreatif.</p></section>

          <div className="sectionTitle"><div><span className="eyebrow">TOOLS</span><h2>Jelajahi kemampuan</h2></div><span className="toolCount">05 TOOLS</span></div>
          <div className="toolGrid">{modes.map((m, i) => <button key={m.name} className={`toolCard ${mode === m.name ? "activeCard" : ""}`} onClick={() => setMode(m.name)}><div className="toolCardTop"><span className="toolIcon">{m.icon}</span><span className="toolIndex">0{i+1}</span></div><b>{m.name}</b><small>{m.desc}</small></button>)}</div>

          <section className="workspace">
            <div className="workspaceHead"><div><span className="eyebrow">WORKSPACE</span><h2>{mode}</h2></div><span className="demoPill"><i/> GEMINI READY</span></div>
            {mode === "Chat AI" ? <div className="chatMessages">{messages.map((m,i)=><div key={i} className={`message ${m.role}`}><div className="messageAvatar">{m.role === "assistant" ? "✦" : "V"}</div><div><small>{m.role === "assistant" ? "VIANA AI" : "KAMU"}</small><p>{m.text}</p></div></div>)}</div> : <div className="modeIntro"><div className="modeSymbol">{modes.find(m=>m.name===mode)?.icon}</div><div><b>{mode}</b><p>{modes.find(m=>m.name===mode)?.desc} Tulis instruksi untuk menyiapkan proyekmu.</p></div></div>}

            {(generatedImage || generatedVideo) && <div className="uploadArea">{generatedImage && <><img src={generatedImage} alt="Gambar hasil Gemini" style={{maxWidth:"100%",borderRadius:14}}/><a href={generatedImage} download="viana-ai-image.png">Unduh gambar</a></>}{generatedVideo && <><video src={generatedVideo} controls playsInline style={{width:"100%",borderRadius:14}}/><a href={generatedVideo} download="viana-ai-video.mp4">Unduh video</a></>}</div>}
            {isImageMode && <div className="uploadArea" onDragOver={e=>e.preventDefault()} onDrop={dropFile}>
              {preview ? <><div className="previewWrap"><img src={preview} alt="Pratinjau foto yang dipilih"/><div className="previewInfo"><b>{file?.name}</b><small>{file ? `${(file.size/1024/1024).toFixed(2)} MB` : ""} · Pratinjau lokal</small></div><button className="removeFile" onClick={()=>setFile(null)} aria-label="Hapus foto">×</button></div><div className="uploadActions" style={{marginTop:12}}><button onClick={()=>picker.current?.click()}>▧ Ganti dari galeri</button><button onClick={()=>camera.current?.click()}>◎ Ambil ulang foto</button></div></> :
                <><div className="uploadGlyph">＋</div><b>Tambahkan gambar</b><p>Seret foto ke sini atau pilih dari perangkat</p><div className="uploadActions"><button onClick={()=>picker.current?.click()}>▧ Pilih dari galeri</button><button onClick={()=>camera.current?.click()}>◎ Ambil foto</button></div><small>JPG, PNG, WEBP · Maks. 3 MB</small></>}
              <input ref={picker} type="file" accept="image/*" onChange={chooseFile} hidden aria-label="Pilih foto dari galeri"/>
              <input ref={camera} type="file" accept="image/*" capture="environment" onChange={chooseFile} hidden aria-label="Ambil foto dengan kamera"/>
            </div>}

            <div className="inputBox"><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();submit();}}} placeholder={mode==="Chat AI"?"Tanyakan apa saja kepada VIANA AI...":"Jelaskan ide, subjek, suasana, gerakan kamera, dan gaya visual..."} disabled={sending}/><div className="inputTools"><div className="attachButtons"><button title="Pilih foto" onClick={()=>picker.current?.click()}>＋ Lampirkan</button><span>Shift + Enter untuk baris baru</span></div><button className="sendBtn" onClick={submit} disabled={sending}>{sending ? "Memproses…" : "Kirim"} <span>↗</span></button></div></div>
            <p className="notice">{notice}</p>
          </section>
          <footer>VIANA AI <span>·</span> Personal AI Workspace <span>·</span> Preview build</footer>
        </div>
      </section>
    </main>
  );
}
