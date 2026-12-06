"use client";

import { useMemo, useState } from "react";

export type EmotionLanguage = "id" | "en";
type EmotionWord = { key: string; en: string; id: string };
type EmotionFamily = EmotionWord & { color: string; secondary: (EmotionWord & { leaves: EmotionWord[] })[] };

export const EMOTION_FAMILIES: EmotionFamily[] = [
  { key: "happy", en: "Happy", id: "Senang", color: "#f4d96b", secondary: [
    { key: "joyful", en: "Joyful", id: "Gembira", leaves: [{ key: "cheerful", en: "Cheerful", id: "Ceria" }, { key: "delighted", en: "Delighted", id: "Sangat senang" }, { key: "ecstatic", en: "Ecstatic", id: "Sangat gembira" }, { key: "euphoric", en: "Euphoric", id: "Euforia" }] },
    { key: "content", en: "Content", id: "Puas", leaves: [{ key: "calm", en: "Calm", id: "Tenang" }, { key: "fulfilled", en: "Fulfilled", id: "Merasa utuh" }, { key: "satisfied", en: "Satisfied", id: "Puas hati" }, { key: "comfortable", en: "Comfortable", id: "Nyaman" }] },
    { key: "interested", en: "Interested", id: "Tertarik", leaves: [{ key: "curious", en: "Curious", id: "Penasaran" }, { key: "inquisitive", en: "Inquisitive", id: "Ingin tahu" }, { key: "engaged", en: "Engaged", id: "Terlibat" }] },
    { key: "proud", en: "Proud", id: "Bangga", leaves: [{ key: "confident", en: "Confident", id: "Percaya diri" }, { key: "successful", en: "Successful", id: "Berhasil" }, { key: "accomplished", en: "Accomplished", id: "Berprestasi" }] },
    { key: "accepted", en: "Accepted", id: "Diterima", leaves: [{ key: "valued", en: "Valued", id: "Dihargai" }, { key: "respected", en: "Respected", id: "Dihormati" }, { key: "included", en: "Included", id: "Diikutsertakan" }] },
    { key: "peaceful", en: "Peaceful", id: "Damai", leaves: [{ key: "loving", en: "Loving", id: "Penuh kasih" }, { key: "grateful", en: "Grateful", id: "Bersyukur" }, { key: "thankful", en: "Thankful", id: "Berterima kasih" }, { key: "free", en: "Free", id: "Lega dan bebas" }] },
    { key: "trusting", en: "Trusting", id: "Percaya", leaves: [{ key: "secure", en: "Secure", id: "Merasa aman" }, { key: "optimistic", en: "Optimistic", id: "Optimistis" }, { key: "hopeful", en: "Hopeful", id: "Penuh harapan" }] },
    { key: "playful", en: "Playful", id: "Ceria", leaves: [{ key: "cheeky", en: "Cheeky", id: "Usil" }, { key: "creative", en: "Creative", id: "Kreatif" }, { key: "energetic", en: "Energetic", id: "Berenergi" }] },
  ] },
  { key: "afraid", en: "Afraid", id: "Takut", color: "#edc65f", secondary: [
    { key: "scared", en: "Scared", id: "Ketakutan", leaves: [{ key: "frightened", en: "Frightened", id: "Sangat takut" }, { key: "terrified", en: "Terrified", id: "Ngeri" }, { key: "startled", en: "Startled", id: "Terkejut" }] },
    { key: "anxious", en: "Anxious", id: "Cemas", leaves: [{ key: "worried", en: "Worried", id: "Khawatir" }, { key: "nervous", en: "Nervous", id: "Gugup" }, { key: "uneasy", en: "Uneasy", id: "Gelisah" }, { key: "overwhelmed", en: "Overwhelmed", id: "Kewalahan" }, { key: "stressed", en: "Stressed", id: "Tertekan" }] },
    { key: "insecure", en: "Insecure", id: "Tidak aman", leaves: [{ key: "inadequate", en: "Inadequate", id: "Tidak memadai" }, { key: "inferior", en: "Inferior", id: "Merasa rendah" }, { key: "self_conscious", en: "Self-conscious", id: "Canggung" }] },
    { key: "weak", en: "Weak", id: "Lemah", leaves: [{ key: "helpless", en: "Helpless", id: "Tak berdaya" }, { key: "vulnerable", en: "Vulnerable", id: "Rentan" }, { key: "fragile", en: "Fragile", id: "Rapuh" }] },
    { key: "rejected", en: "Rejected", id: "Ditolak", leaves: [{ key: "excluded", en: "Excluded", id: "Dikucilkan" }, { key: "unwanted", en: "Unwanted", id: "Tidak diinginkan" }, { key: "unloved", en: "Unloved", id: "Tidak dicintai" }] },
    { key: "threatened", en: "Threatened", id: "Terancam", leaves: [{ key: "exposed", en: "Exposed", id: "Terbuka dan rentan" }, { key: "unsafe", en: "Unsafe", id: "Tidak aman" }, { key: "persecuted", en: "Persecuted", id: "Merasa dianiaya" }] },
  ] },
  { key: "angry", en: "Angry", id: "Marah", color: "#e98b91", secondary: [
    { key: "mad", en: "Mad", id: "Kesal", leaves: [{ key: "furious", en: "Furious", id: "Murka" }, { key: "jealous", en: "Jealous", id: "Cemburu" }, { key: "indignant", en: "Indignant", id: "Geram" }] },
    { key: "aggressive", en: "Aggressive", id: "Agresif", leaves: [{ key: "hostile", en: "Hostile", id: "Bermusuhan" }, { key: "provoked", en: "Provoked", id: "Terpancing" }, { key: "infuriated", en: "Infuriated", id: "Murka" }] },
    { key: "frustrated", en: "Frustrated", id: "Frustrasi", leaves: [{ key: "irritated", en: "Irritated", id: "Jengkel" }, { key: "annoyed", en: "Annoyed", id: "Terganggu" }, { key: "agitated", en: "Agitated", id: "Gelisah" }] },
    { key: "bitter", en: "Bitter", id: "Pahit hati", leaves: [{ key: "resentful", en: "Resentful", id: "Kesal berkepanjangan" }, { key: "betrayed", en: "Betrayed", id: "Merasa dikhianati" }, { key: "disrespected", en: "Disrespected", id: "Tidak dihormati" }] },
    { key: "critical", en: "Critical", id: "Kritis", leaves: [{ key: "judgmental", en: "Judgmental", id: "Menghakimi" }, { key: "dismissive", en: "Dismissive", id: "Meremehkan" }, { key: "sarcastic", en: "Sarcastic", id: "Sinis" }] },
    { key: "let_down", en: "Let down", id: "Kecewa", leaves: [{ key: "disappointed", en: "Disappointed", id: "Kecewa" }, { key: "embarrassed", en: "Embarrassed", id: "Malu" }, { key: "humiliated", en: "Humiliated", id: "Dipermalukan" }] },
  ] },
  { key: "sad", en: "Sad", id: "Sedih", color: "#8bc4e8", secondary: [
    { key: "hurt", en: "Hurt", id: "Terluka", leaves: [{ key: "devastated", en: "Devastated", id: "Hancur" }, { key: "rejected", en: "Rejected", id: "Ditolak" }, { key: "betrayed", en: "Betrayed", id: "Merasa dikhianati" }] },
    { key: "lonely", en: "Lonely", id: "Kesepian", leaves: [{ key: "isolated", en: "Isolated", id: "Terasing" }, { key: "abandoned", en: "Abandoned", id: "Ditinggalkan" }, { key: "forgotten", en: "Forgotten", id: "Dilupakan" }] },
    { key: "guilty", en: "Guilty", id: "Bersalah", leaves: [{ key: "ashamed", en: "Ashamed", id: "Malu pada diri" }, { key: "remorseful", en: "Remorseful", id: "Menyesal" }, { key: "regretful", en: "Regretful", id: "Penuh sesal" }] },
    { key: "despairing", en: "Despairing", id: "Putus asa", leaves: [{ key: "powerless", en: "Powerless", id: "Tidak berdaya" }, { key: "hopeless", en: "Hopeless", id: "Hilang harapan" }, { key: "depressed", en: "Depressed", id: "Murung" }] },
    { key: "vulnerable", en: "Vulnerable", id: "Rentan", leaves: [{ key: "fragile", en: "Fragile", id: "Rapuh" }, { key: "exposed", en: "Exposed", id: "Terbuka dan rentan" }, { key: "inferior", en: "Inferior", id: "Merasa rendah" }] },
    { key: "abandoned", en: "Abandoned", id: "Ditinggalkan", leaves: [{ key: "victimized", en: "Victimized", id: "Merasa menjadi korban" }, { key: "unwanted", en: "Unwanted", id: "Tidak diinginkan" }, { key: "neglected", en: "Neglected", id: "Terabaikan" }] },
  ] },
  { key: "disgusted", en: "Disgusted", id: "Jijik", color: "#aaa8a0", secondary: [
    { key: "disapproving", en: "Disapproving", id: "Tidak setuju", leaves: [{ key: "judgmental", en: "Judgmental", id: "Menghakimi" }, { key: "disappointed", en: "Disappointed", id: "Kecewa" }, { key: "uncomfortable", en: "Uncomfortable", id: "Tidak nyaman" }] },
    { key: "disappointed", en: "Disappointed", id: "Kecewa", leaves: [{ key: "appalled", en: "Appalled", id: "Terperanjat" }, { key: "dismayed", en: "Dismayed", id: "Cemas dan kecewa" }, { key: "disillusioned", en: "Disillusioned", id: "Kecewa setelah berharap" }] },
    { key: "awful", en: "Awful", id: "Merasa buruk", leaves: [{ key: "nauseated", en: "Nauseated", id: "Mual" }, { key: "detestable", en: "Detestable", id: "Menjijikkan" }, { key: "repelled", en: "Repelled", id: "Muak" }] },
    { key: "embarrassed", en: "Embarrassed", id: "Malu", leaves: [{ key: "self_conscious", en: "Self-conscious", id: "Canggung" }, { key: "ridiculed", en: "Ridiculed", id: "Diejek" }, { key: "mortified", en: "Mortified", id: "Sangat malu" }] },
    { key: "uncomfortable", en: "Uncomfortable", id: "Tidak nyaman", leaves: [{ key: "withdrawn", en: "Withdrawn", id: "Menarik diri" }, { key: "numb", en: "Numb", id: "Mati rasa" }, { key: "skeptical", en: "Skeptical", id: "Skeptis" }] },
  ] },
  { key: "surprised", en: "Surprised", id: "Terkejut", color: "#b4a2df", secondary: [
    { key: "amazed", en: "Amazed", id: "Takjub", leaves: [{ key: "astonished", en: "Astonished", id: "Terpana" }, { key: "awe", en: "Awe", id: "Kagum" }, { key: "wonderstruck", en: "Wonderstruck", id: "Terpesona" }] },
    { key: "confused", en: "Confused", id: "Bingung", leaves: [{ key: "disoriented", en: "Disoriented", id: "Kehilangan arah" }, { key: "perplexed", en: "Perplexed", id: "Kebingungan" }, { key: "puzzled", en: "Puzzled", id: "Bingung" }] },
    { key: "excited", en: "Excited", id: "Antusias", leaves: [{ key: "eager", en: "Eager", id: "Bersemangat" }, { key: "energetic", en: "Energetic", id: "Berenergi" }, { key: "enthusiastic", en: "Enthusiastic", id: "Antusias" }] },
    { key: "startled", en: "Startled", id: "Kaget", leaves: [{ key: "shocked", en: "Shocked", id: "Terkejut" }, { key: "alarmed", en: "Alarmed", id: "Terkejut dan khawatir" }, { key: "dismayed", en: "Dismayed", id: "Cemas dan kecewa" }] },
  ] },
];

export function emotionLabel(key: string, language: EmotionLanguage = "id") {
  for (const family of EMOTION_FAMILIES) {
    if (family.key === key) return family[language];
    for (const secondary of family.secondary) {
      if (secondary.key === key) return secondary[language];
      const leaf = secondary.leaves.find((emotion) => emotion.key === key);
      if (leaf) return leaf[language];
    }
  }
  return key.replaceAll("_", " ");
}

function point(cx: number, cy: number, r: number, angle: number) {
  const radians = angle * Math.PI / 180;
  return [cx + Math.cos(radians) * r, cy + Math.sin(radians) * r] as const;
}

function sectorPath(index: number, count: number) {
  const cx = 160, cy = 160, inner = 38, outer = 148;
  const start = -90 + index * 360 / count - 360 / count / 2;
  const end = start + 360 / count;
  const [x1, y1] = point(cx, cy, outer, start);
  const [x2, y2] = point(cx, cy, outer, end);
  const [x3, y3] = point(cx, cy, inner, end);
  const [x4, y4] = point(cx, cy, inner, start);
  return `M ${x1} ${y1} A ${outer} ${outer} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${inner} ${inner} 0 0 0 ${x4} ${y4} Z`;
}

export default function EmotionWheel({ name = "emotions" }: { name?: string }) {
  const [language, setLanguage] = useState<EmotionLanguage>("id");
  const [level, setLevel] = useState<1 | 2 | 3>(1);
  const [activeFamilies, setActiveFamilies] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const ordered = useMemo(() => [...new Set(EMOTION_FAMILIES.flatMap((family) => [
    family.key,
    ...family.secondary.flatMap((secondary) => [secondary.key, ...secondary.leaves.map((leaf) => leaf.key)]),
  ]))].filter((key) => selected.includes(key)), [selected]);

  function toggleEmotion(key: string) {
    setSelected((current) => current.includes(key) ? current.filter((value) => value !== key) : [...current, key]);
  }
  function toggleFamily(key: string) {
    if (level === 1) {
      toggleEmotion(key);
      return;
    }
    setActiveFamilies((current) => current.includes(key) ? current.filter((value) => value !== key) : [...EMOTION_FAMILIES.map((family) => family.key).filter((value) => current.includes(value) || value === key)]);
  }
  function toggleSecondary(key: string) {
    setSelected((current) => current.includes(key) ? current.filter((value) => value !== key) : [...current, key]);
    setExpanded((current) => current.includes(key) ? current : [...current, key]);
  }

  const chosenFamilies = activeFamilies.length ? activeFamilies : EMOTION_FAMILIES.filter((family) => selected.includes(family.key)).map((family) => family.key);
  const familiesToShow = level === 1 || chosenFamilies.length === 0 ? EMOTION_FAMILIES : EMOTION_FAMILIES.filter((family) => chosenFamilies.includes(family.key));
  const selectedCount = (familyKey: string) => {
    const family = EMOTION_FAMILIES.find((item) => item.key === familyKey)!;
    return [family.key, ...family.secondary.flatMap((item) => [item.key, ...item.leaves.map((leaf) => leaf.key)])].filter((key) => selected.includes(key)).length;
  };
  const buttonClass = (active: boolean) => `min-h-10 rounded-full border px-3 py-2 text-xs font-medium transition duration-200 ${active ? "border-brand-500 bg-brand-50 text-brand-800 shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:bg-brand-50/60"}`;

  return (
    <fieldset className="space-y-3">
      <legend className="label mb-2">{language === "id" ? "Roda emosi · pilih semua yang sesuai" : "Emotion wheel · choose all that apply"}</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-slate-200 bg-slate-50 p-1" role="group" aria-label="Emotion level">
          {([1, 2, 3] as const).map((value) => <button key={value} type="button" aria-pressed={level === value} onClick={() => setLevel(value)} className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${level === value ? "bg-white text-brand-800 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>{language === "id" ? "Lapisan" : "Level"} {value}</button>)}
        </div>
        <div className="inline-flex rounded-full border border-slate-200 bg-white p-1" role="group" aria-label="Emotion language">
          {([ ["id", "ID"], ["en", "EN"] ] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={language === value} onClick={() => setLanguage(value)} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${language === value ? "bg-brand-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>{label}</button>)}
        </div>
      </div>

      <div className="mx-auto w-full max-w-sm overflow-hidden rounded-full bg-white shadow-[0_12px_32px_rgba(15,23,42,0.10)] ring-1 ring-slate-200/80">
        <svg viewBox="0 0 320 320" role="group" aria-label={`Emotion wheel, level ${level}`} className="block aspect-square h-auto w-full">
          <defs>
            <filter id="emotion-wheel-shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#334155" floodOpacity="0.12" /></filter>
          </defs>
          <circle cx="160" cy="160" r="155" fill="#fbfdff" />
          {EMOTION_FAMILIES.map((family, index) => {
            const angle = -90 + index * 60;
            const [x, y] = point(160, 160, 95, angle);
            const pressed = activeFamilies.includes(family.key) || (level === 1 && selected.includes(family.key));
            const count = selectedCount(family.key);
            return <g key={family.key} role="button" tabIndex={0} aria-label={`${family[language]}${count ? `, ${count} selected` : ""}`} aria-pressed={pressed} onClick={() => toggleFamily(family.key)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleFamily(family.key); } }} className="cursor-pointer outline-none">
              <title>{family[language]}{count ? ` · ${count}` : ""}</title>
              <path d={sectorPath(index, 6)} fill={family.color} fillOpacity={pressed ? 0.98 : 0.72} stroke={pressed ? "#0f766e" : "white"} strokeWidth={pressed ? 4 : 2.5} filter="url(#emotion-wheel-shadow)" className="transition-all duration-300 hover:brightness-[0.98]" />
              <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight={pressed || count ? 700 : 600} fill="#263449" pointerEvents="none">{family[language]}</text>
              {count > 0 && <g pointerEvents="none"><circle cx={point(160, 160, 124, angle)[0]} cy={point(160, 160, 124, angle)[1]} r="10" fill="white" /><text x={point(160, 160, 124, angle)[0]} y={point(160, 160, 124, angle)[1] + 3.5} textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f766e">{count}</text></g>}
            </g>;
          })}
          <circle cx="160" cy="160" r="37" fill="white" stroke="#e2e8f0" strokeWidth="2" />
          <text x="160" y="156" textAnchor="middle" fontSize="9" fontWeight="700" fill="#64748b">LEVEL {level}</text>
          <text x="160" y="171" textAnchor="middle" fontSize="9" fill="#0f766e">{language === "id" ? "pilih emosi" : "choose feelings"}</text>
        </svg>
      </div>

      {level === 1 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {familiesToShow.map((family) => <button key={family.key} type="button" aria-pressed={selected.includes(family.key)} onClick={() => toggleEmotion(family.key)} className={buttonClass(selected.includes(family.key))}><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: family.color }} />{family[language]}{selected.includes(family.key) && <span aria-hidden> ✓</span>}</button>)}
      </div>}

      {level === 2 && <div className="space-y-3">
        <p className="text-xs text-slate-500">{language === "id" ? "Pilih satu atau beberapa emosi yang lebih spesifik. Ketuk bagian roda untuk menyaring keluarga emosi." : "Choose one or more related feelings. Tap the wheel to filter emotion families."}</p>
        {familiesToShow.map((family) => <section key={family.key} className="animate-[fadeIn_.2s_ease-out]">
          <h3 className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-600"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: family.color }} />{family[language]}</h3>
          <div className="flex flex-wrap gap-1.5">{family.secondary.map((emotion) => <button key={emotion.key} type="button" aria-pressed={selected.includes(emotion.key)} onClick={() => toggleSecondary(emotion.key)} className={buttonClass(selected.includes(emotion.key))}>{emotion[language]}{selected.includes(emotion.key) && <span aria-hidden> ✓</span>}</button>)}</div>
        </section>)}
      </div>}

      {level === 3 && <div className="space-y-2">
        <p className="text-xs text-slate-500">{language === "id" ? "Pilih kata yang paling mendekati perasaanmu." : "Choose the words that best match how you feel."}</p>
        {familiesToShow.map((family) => <section key={family.key} className="overflow-hidden rounded-xl border border-slate-200 bg-white/70">
          <h3 className="flex items-center gap-2 border-b border-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: family.color }} />{family[language]}</h3>
          <div className="divide-y divide-slate-100">{family.secondary.map((secondary) => {
            const isOpen = expanded.includes(secondary.key);
            return <div key={secondary.key} className="px-3 py-2">
              <button type="button" aria-expanded={isOpen} onClick={() => setExpanded((current) => isOpen ? current.filter((key) => key !== secondary.key) : [...current, secondary.key])} className="flex w-full items-center justify-between gap-2 text-left text-xs font-medium text-slate-600 hover:text-brand-700">
                <span>{secondary[language]}{selected.includes(secondary.key) && <span className="ml-1 text-brand-700">✓</span>}</span><span aria-hidden className={`transition-transform ${isOpen ? "rotate-90" : ""}`}>›</span>
              </button>
              {isOpen && <div className="mt-2 flex flex-wrap gap-1.5">{secondary.leaves.map((emotion) => <button key={emotion.key} type="button" aria-pressed={selected.includes(emotion.key)} onClick={() => toggleEmotion(emotion.key)} className={`min-h-9 rounded-full border px-3 py-1.5 text-xs transition ${selected.includes(emotion.key) ? "border-brand-500 bg-brand-50 text-brand-800" : "border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-300"}`}>{emotion[language]}{selected.includes(emotion.key) && <span aria-hidden> ✓</span>}</button>)}</div>}
            </div>;
          })}</div>
        </section>)}
      </div>}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
        <div className="flex min-w-0 flex-wrap gap-1.5" aria-live="polite">
          {ordered.length ? ordered.map((key) => <span key={key} className="pill bg-brand-50 text-brand-800">{emotionLabel(key, language)}</span>) : <span className="text-xs text-slate-400">{language === "id" ? "Belum memilih emosi" : "No emotions selected"}</span>}
        </div>
        {ordered.length > 0 && <button type="button" onClick={() => setSelected([])} className="shrink-0 text-xs font-medium text-brand-700 hover:underline">{language === "id" ? "Hapus pilihan" : "Clear"}</button>}
      </div>
      <div className="sr-only" aria-live="polite">{ordered.join(", ")}</div>
      {ordered.map((emotion) => <input key={emotion} type="hidden" name={name} value={emotion} />)}
    </fieldset>
  );
}
