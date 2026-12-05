import { parseChordPro, transposeChord } from "@/lib/chordpro";

/** Vykreslí ChordPro: akordy nad textem u všech slok. `shift` = posun akordů v půltónech. */
export function SongBody({ body, shift }: { body: string; shift: number }) {
  return (
    <div className="leading-tight">
      {parseChordPro(body).map((line, i) => {
        if (line.type === "empty") return <div key={i} className="h-[1em]" />;
        if (line.type === "comment") return <p key={i} className="my-1 italic opacity-60">{line.text}</p>;
        return (
          <div key={i} className={`flex flex-wrap ${line.chorus ? "border-l-4 border-amber-500 pl-3 font-semibold" : ""}`}>
            {line.segments.map((segment, j) => (
              <span key={j} className="inline-flex flex-col whitespace-pre">
                <span className="min-h-[1.1em] pr-1 text-[0.85em] font-bold text-amber-400">
                  {transposeChord(segment.chord, shift)}
                </span>
                <span>{segment.text || " "}</span>
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
