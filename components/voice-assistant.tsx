"use client";

import { useEffect, useRef, useState } from "react";
import { Ear, Mic, MicOff, Square, Volume2, X } from "lucide-react";

/* Accessible voice assistant for everyone: reads the site/kit aloud (tr-TR) and takes spoken commands.
   Browser-native (speechSynthesis + SpeechRecognition): no keys, nothing leaves the browser except what the
   browser's own speech service does. */

const INTRO =
  "Merhaba, ben Hoelia'nın sesli asistanıyım. Hoelia, online mağazaların kategori ekipleri için bir satış kiti aracıdır. " +
  "Bir ürün linki yapıştırırsınız. Yaklaşık bir dakikada rakip fiyatları ve stokları canlı toplar, müşteri yorumlarını ve haberleri analiz eder. " +
  "Size kanıtlı bir fiyat önerisi, ürün sayfası metni, görseller ve altyazılı bir video hazırlar. Her rakamın kaynağı gösterilir ve fiyat değişikliği her zaman insan onayıyla yapılır. " +
  "Görseller alt metinli, videolar altyazılıdır. Mikrofona basıp konuşabilirsiniz. Örneğin: nasıl çalışır, özeti oku, fiyat, müşteri, içerik, ya da J B L deyin.";

const HELP = "Şunları söyleyebilirsiniz: nasıl çalışır, özeti oku, fiyat, müşteri, içerik, kaynaklar, PDF, ya da örnek ürün adı: J B L, airfryer, güneş kremi, oyun kolu. Durdurmak için dur deyin.";

type Rec = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function speak(text: string, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "tr-TR";
  u.rate = 1;
  const tr = window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith("tr"));
  if (tr) u.voice = tr;
  if (onEnd) u.onend = onEnd;
  window.speechSynthesis.speak(u);
}

function pageSummary(): string {
  const ozet = document.querySelector('[aria-labelledby="ozet-title"]') as HTMLElement | null;
  if (ozet) return "Satış kitinin özeti. " + ozet.innerText.replace(/Detayı gör/g, "").replace(/\s+/g, " ");
  const h1 = document.querySelector("h1") as HTMLElement | null;
  return (h1 ? h1.innerText + ". " : "") + INTRO;
}

function clickButtonContaining(words: string[]): boolean {
  const btns = Array.from(document.querySelectorAll("button, a")) as HTMLElement[];
  const b = btns.find((el) => words.some((w) => el.innerText.toLowerCase().includes(w)));
  if (b) {
    b.click();
    return true;
  }
  return false;
}

export function VoiceAssistant() {
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [heard, setHeard] = useState("");
  const [status, setStatus] = useState("");
  const recRef = useRef<Rec | null>(null);

  useEffect(() => {
    window.speechSynthesis?.getVoices(); // warm up voice list
  }, []);
  const supported = (() => {
    if (!open || typeof window === "undefined") return { tts: true, stt: true };
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    return { tts: "speechSynthesis" in window, stt: !!(w.SpeechRecognition || w.webkitSpeechRecognition) };
  })();

  const say = (t: string) => {
    setStatus(t);
    setSpeaking(true);
    speak(t, () => setSpeaking(false));
  };

  const go = (hash: string, label: string) => {
    if (document.querySelector('[role="tab"]')) {
      window.location.hash = hash;
      say(`${label} sekmesi açıldı.`);
    } else say("Bu komut bir satış kiti sayfasında çalışır. Önce bir ürün linkiyle kit oluşturun.");
  };

  const handle = (raw: string) => {
    const t = raw.toLocaleLowerCase("tr-TR");
    setHeard(raw);
    if (/(dur|sus|kapat|yeter)/.test(t)) {
      window.speechSynthesis?.cancel();
      setSpeaking(false);
      setStatus("Durduruldu.");
      return;
    }
    if (/(nasıl|anlat|nedir|ne işe|tanıt)/.test(t)) return say(INTRO);
    if (/(özet|oku|cevap)/.test(t)) return say(pageSummary());
    if (/(fiyat|pazar|rakip)/.test(t)) return go("pazar", "Pazar ve fiyat");
    if (/(müşteri|yorum|ses)/.test(t)) return go("ses", "Müşteri sesi");
    if (/(içerik|video|metin|görsel)/.test(t)) return go("icerik", "Satış içeriği");
    if (/(kaynak)/.test(t)) return go("kaynak", "Kaynaklar");
    if (/pdf/.test(t)) return clickButtonContaining(["pdf indir"]) ? say("PDF indiriliyor.") : say("PDF bir kit sayfasında indirilebilir.");
    const examples: [RegExp, string[]][] = [
      [/(jbl|cebiel|hoparlör)/, ["jbl flip 6"]],
      [/(airfryer|fritöz|philips)/, ["airfryer"]],
      [/(güneş|krem|la roche|laroş)/, ["la roche"]],
      [/(oyun kolu|dualsense|sony|playstation)/, ["dualsense"]],
    ];
    for (const [re, words] of examples) {
      if (re.test(t)) {
        return clickButtonContaining(words) ? say("Satış kiti oluşturuluyor. Yaklaşık bir dakika sürer.") : say("Örnek ürünler ana sayfada. Ana sayfaya dönüp tekrar deneyin.");
      }
    }
    if (/(yardım|ne diyebilirim|komut)/.test(t)) return say(HELP);
    say("Anlayamadım. " + HELP);
  };

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const C = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!C) return say("Bu tarayıcı sesli komutu desteklemiyor. Chrome ile deneyin; okuma özelliği yine çalışır.");
    window.speechSynthesis?.cancel();
    const rec = new C();
    rec.lang = "tr-TR";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => handle(e.results[0][0].transcript);
    rec.onerror = (e) => setStatus(e.error === "not-allowed" ? "Mikrofon izni verilmedi." : "Ses alınamadı, tekrar deneyin.");
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    setStatus("Dinliyorum…");
    rec.start();
  };

  return (
    <div className="fixed bottom-24 right-4 z-50 flex flex-col items-end sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="Sesli asistan"
          className="mb-3 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-line bg-white p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass">Herkes için erişilebilir</p>
              <h2 className="font-display text-xl text-navy">Sesli asistan</h2>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Sesli asistanı kapat" className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-page">
              <X size={20} aria-hidden />
            </button>
          </div>
          <p className="mt-1 text-sm text-muted">Okumak istemeyenler için siteyi sesli anlatır; mikrofonla komut verebilirsiniz.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => say(INTRO)} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold text-navy hover:bg-page">
              <Volume2 size={18} aria-hidden /> Siteyi anlat
            </button>
            <button type="button" onClick={() => say(pageSummary())} className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold text-navy hover:bg-page">
              <Ear size={18} aria-hidden /> Bu sayfayı oku
            </button>
            <button
              type="button"
              onClick={toggleMic}
              aria-pressed={listening}
              className={`col-span-2 flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 font-semibold text-white ${listening ? "bg-brick" : "bg-navy"}`}
            >
              {listening ? <MicOff size={20} aria-hidden /> : <Mic size={20} aria-hidden />}
              {listening ? "Dinlemeyi bitir" : "Konuşarak komut ver"}
            </button>
            {speaking && (
              <button type="button" onClick={() => { window.speechSynthesis.cancel(); setSpeaking(false); }} className="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line text-sm text-navy">
                <Square size={16} aria-hidden /> Okumayı durdur
              </button>
            )}
          </div>
          <div aria-live="polite" className="mt-3 min-h-6 text-sm text-ink">
            {heard && <p><span className="font-semibold">Duyulan:</span> “{heard}”</p>}
            {status && <p className="text-muted">{status.length > 140 ? status.slice(0, 140) + "…" : status}</p>}
          </div>
          {!supported.stt && <p className="mt-2 text-xs text-muted">Sesli komut bu tarayıcıda yok (Chrome önerilir); sesli okuma çalışır.</p>}
          {!supported.tts && <p className="mt-2 text-xs text-muted">Bu tarayıcı sesli okumayı desteklemiyor.</p>}
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Sesli asistanı aç: siteyi dinleyin veya konuşarak kullanın"
        className="flex h-14 items-center gap-2 rounded-full bg-navy px-5 font-semibold text-white shadow-lg ring-2 ring-brass-light/60 hover:brightness-110"
      >
        <Volume2 size={22} aria-hidden />
        <span className="hidden sm:inline">Sesli asistan</span>
      </button>
    </div>
  );
}
