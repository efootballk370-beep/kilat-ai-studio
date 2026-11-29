import { NextResponse } from "next/server";

const ELEVEN_API = "https://api.elevenlabs.io/v1/text-to-speech";
/** Adam — paling natural untuk narasi bahasa Indonesia pada multilingual v2. */
const DEFAULT_VOICE_ID = "pNInz6obpgDQGcFmaJgB";
const DEFAULT_MODEL = "eleven_multilingual_v2";

export async function POST(request: Request) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "ELEVENLABS_API_KEY belum dikonfigurasi di server." }, { status: 500 });
  let body: { text?: string; voiceId?: string };
  try {
    body = await request.json() as { text?: string; voiceId?: string };
  } catch {
    return NextResponse.json({ error: "Body tidak valid." }, { status: 400 });
  }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (text.length < 2) return NextResponse.json({ error: "Narasi kosong." }, { status: 400 });
  if (text.length > 1200) return NextResponse.json({ error: "Narasi terlalu panjang (maks 1200 karakter per adegan)." }, { status: 400 });

  const voiceId = (typeof body.voiceId === "string" && body.voiceId.length > 10 ? body.voiceId : DEFAULT_VOICE_ID);
  const url = `${ELEVEN_API}/${voiceId}?output_format=mp3_44100_128`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      model_id: DEFAULT_MODEL,
      voice_settings: { stability: 0.45, similarity_boost: 0.75, style: 0.15, use_speaker_boost: true },
    }),
  });
  if (!response.ok) {
    const detail = await response.text();
    return NextResponse.json({ error: `ElevenLabs menolak permintaan (${response.status}): ${detail.slice(0, 200)}` }, { status: 502 });
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  return new Response(new Uint8Array(buffer), {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
  });
}
