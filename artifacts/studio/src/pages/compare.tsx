import { useState, useEffect } from "react";
import { editPortrait } from "@workspace/api-client-react";
import { BarberHeader } from "@/components/studio-ui";
import { Preparing } from "@/components/consult/review-step";
import { sampleAppointments } from "@/lib/samples";
import { QUESTIONS } from "@/lib/questions";
import { errorMessage } from "@/lib/errors";
const clients = sampleAppointments();
const providers = ["gemini", "openai"] as const;
type Provider = (typeof providers)[number];
type Result = {
  image?: string;
  seconds?: string;
  error?: string;
  began?: number;
};
const example = Object.fromEntries(
  providers.map((p, i) => [
    p,
    {
      image: `${import.meta.env.BASE_URL}samples/test-${p}.jpg`,
      seconds: i ? "11.2" : "10.1",
    },
  ]),
);
async function sampleData(path: string) {
  const response = await fetch(path);
  if (!response.ok) throw Error("The sample could not be loaded.");
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
export default function Compare() {
  const [full, setFull] = useState<string>();
  const [index, setIndex] = useState(2);
  const [cut, setCut] = useState(2);
  const [texture, setTexture] = useState(clients[2].answers.texture);
  const [changes, setChanges] = useState("");
  const [results, setResults] =
    useState<Partial<Record<Provider, Result>>>(example);
  const [showExample, setExample] = useState(true);
  const [scores, setScores] = useState<Record<string, string>>({});
  const client = clients[index];
  const style = client.styles[cut];
  const busy = providers.some((p) => results[p]?.began);
  useEffect(() => {
    window.scrollTo(0, 0);
    const title = document.title;
    document.title = "Compare AI previews | Brandon Moore";
    return () => {
      document.title = title;
    };
  }, []);
  function clear() {
    setResults({});
    setExample(false);
    setScores({});
  }
  async function run(models: readonly Provider[]) {
    if (busy) return;
    setExample(false);
    setScores({});
    const began = Date.now();
    setResults((old) => ({
      ...old,
      ...Object.fromEntries(models.map((p) => [p, { began }])),
    }));
    const source = sampleData(client.photo);
    await Promise.all(
      models.map(async (provider) => {
        try {
          const { image } = await editPortrait({
            provider,
            photo: await source,
            style,
            texture,
            density: client.answers.density,
            changes: changes.trim() || undefined,
          });
          const seconds = ((Date.now() - began) / 1000).toFixed(1);
          setResults((old) => ({ ...old, [provider]: { image, seconds } }));
        } catch (e) {
          setResults((old) => ({
            ...old,
            [provider]: {
              error: errorMessage(e, "Preview unavailable. Try again."),
            },
          }));
        }
      }),
    );
  }
  const field =
    "block mt-1 w-full border-b border-input bg-transparent py-2 text-base";
  return (
    <>
      <BarberHeader chair />
      <dialog
        id="full-preview"
        className="m-auto bg-ink text-ivory"
        onClick={(e) => e.currentTarget.close()}
      >
        <img
          className="max-h-[80dvh] max-w-[90vw] object-contain"
          src={full}
          alt="Enlarged preview"
        />
        <button className="min-h-12 w-full">Close</button>
      </dialog>
      <main className="mx-auto max-w-6xl px-5 pb-20 pt-5 md:px-10">
        <h1 className="display text-[clamp(2.75rem,6vw,5rem)]">
          Compare AI previews
        </h1>
        <p className="mt-3 text-muted-foreground">
          Same portrait, same instructions. Only the image editor changes.
        </p>
        <div className="mt-7 grid items-start gap-8 md:grid-cols-[1fr_2fr]">
          <fieldset disabled={busy} className="min-w-0 space-y-4 text-sm">
            <legend className="mb-2">Sample portrait</legend>
            <div className="flex gap-3">
              {clients.map((person, i) => (
                <button
                  key={person.id}
                  aria-label={person.clientName}
                  aria-pressed={i === index}
                  className="w-16 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-brass-deep"
                  onClick={() => {
                    if (i !== index) {
                      setIndex(i);
                      setCut(i === 2 ? 2 : 0);
                      setTexture(person.answers.texture);
                      clear();
                    }
                  }}
                >
                  <img
                    className="aspect-[4/5] w-full object-cover"
                    src={person.photo}
                    alt={person.clientName}
                  />
                </button>
              ))}
            </div>
            <label className="block">
              Haircut
              <select
                className={field}
                value={cut}
                onChange={(e) => {
                  clear();
                  setCut(+e.target.value);
                }}
              >
                {client.styles.map((s, i) => (
                  <option key={s.name} value={i}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              Hair texture
              <select
                className={field}
                value={texture}
                onChange={(e) => {
                  clear();
                  setTexture(e.target.value);
                }}
              >
                {QUESTIONS[0].options.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="block">
              Additional instructions (optional)
              <input
                className={field}
                maxLength={500}
                placeholder="Leave more length on top"
                value={changes}
                onChange={(e) => {
                  clear();
                  setChanges(e.target.value);
                }}
              />
            </label>
            <button
              className="btn btn-cape w-full text-base"
              onClick={() => void run(providers)}
            >
              {busy ? "Preparing…" : "Generate both previews"}
            </button>
            <p className="text-muted-foreground">
              Sends only the selected sample and instructions to Google and
              OpenAI. Each generation uses Replit credits.
            </p>
          </fieldset>
          <section className="min-w-0">
            <h2 className="font-serif text-2xl">
              {showExample
                ? "Recorded comparison"
                : busy
                  ? "Preparing previews"
                  : results.gemini
                    ? "Your comparison"
                    : "Ready to compare"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {style.name} · {style.beard} · {texture}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {providers.map((p, i) => {
                const r = results[p];
                return (
                  <div key={p} className="min-w-0">
                    <div className="relative aspect-[2/3] overflow-hidden bg-ink text-ivory">
                      {r?.image ? (
                        <button
                          className="size-full cursor-zoom-in"
                          onClick={() => {
                            setFull(r.image);
                            (
                              document.getElementById(
                                "full-preview",
                              ) as HTMLDialogElement
                            ).showModal();
                          }}
                        >
                          <img
                            src={r.image}
                            alt={i ? "GPT Image 2 preview" : "Gemini preview"}
                            className="size-full object-contain"
                          />
                        </button>
                      ) : r?.error ? (
                        <div
                          role="alert"
                          className="absolute inset-0 overflow-auto p-3 text-sm"
                        >
                          {r.error}
                          <button
                            disabled={busy}
                            className="link mt-3"
                            onClick={() => void run([p])}
                          >
                            Retry this model
                          </button>
                        </div>
                      ) : r?.began ? (
                        <>
                          <img
                            src={client.photo}
                            className="size-full object-cover opacity-50"
                            alt=""
                          />
                          <div className="passing-light absolute inset-0 border-l-2 border-brass" />
                          <Preparing began={r.began} />
                        </>
                      ) : (
                        <div className="grid h-full place-items-center text-sm">
                          No preview yet
                        </div>
                      )}
                    </div>
                    <h3 className="mt-2 font-serif text-xl">
                      {i ? "GPT Image 2" : "Gemini"}
                    </h3>
                    <p className="text-sm tabular-nums">
                      {r?.seconds && `${r.seconds} seconds`}
                    </p>
                  </div>
                );
              })}
            </div>
            {providers.every((p) => results[p]?.image) && (
              <div className="mt-6">
                <h3 className="font-serif text-2xl">Which looks closer?</h3>
                <p className="mt-1 mb-3 text-sm text-muted-foreground">
                  Your assessment for this pair. Tap a preview to enlarge it.
                </p>
                {["Hair texture", "Resemblance", "Haircut accuracy"].map(
                  (metric) => (
                    <label
                      key={metric}
                      className="flex items-center justify-between border-t border-border py-2 text-sm"
                    >
                      {metric}
                      <select
                        value={scores[metric] || ""}
                        onChange={(e) =>
                          setScores({ ...scores, [metric]: e.target.value })
                        }
                        className="bg-transparent py-2 text-base"
                      >
                        <option value="">Choose</option>
                        {["Gemini", "GPT Image 2", "Both", "Neither"].map(
                          (t) => (
                            <option key={t}>{t}</option>
                          ),
                        )}
                      </select>
                    </label>
                  ),
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
