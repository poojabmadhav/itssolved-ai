"use client";

import { useState, useRef } from "react";
import { Upload, CheckCircle2 } from "lucide-react";
import Link from "next/link";

const LIMITS = { name: 30, tagline: 80, description: 200, builtBy: 40 };

const FIELD_ORDER = ["name", "url", "tagline", "description", "builtBy", "confirmed"] as const;
type FieldName = (typeof FIELD_ORDER)[number];

function Counter({ current, limit }: { current: number; limit: number }) {
  const remaining = limit - current;
  return (
    <span className={`text-xs tabular-nums ${remaining < 10 ? "text-red-400" : "text-black/25"}`}>
      {remaining} left
    </span>
  );
}

function Field({
  label,
  hint,
  counter,
  error,
  children,
}: {
  label: string;
  hint?: string;
  counter?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between items-baseline">
        <label className="text-sm font-semibold text-[#000000]">
          {label}
          {hint && <span className="text-black/30 font-normal ml-2 text-xs">{hint}</span>}
        </label>
        {counter}
      </div>
      {children}
      {error && <p className="text-xs text-red-500 mt-0.5">{error}</p>}
    </div>
  );
}

const inputBase =
  "w-full border px-4 py-3 text-sm text-[#000000] bg-white focus:outline-none transition-colors placeholder:text-black/25";
const inputDefault = "border-black/12 focus:border-[#00C49A]";
const inputInvalid = "border-red-400 focus:border-red-500";

function fieldClass(hasError: boolean) {
  return `${inputBase} ${hasError ? inputInvalid : inputDefault}`;
}

export default function ShowcasePage() {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [builtBy, setBuiltBy] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const submitErrorRef = useRef<HTMLParagraphElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const urlRef = useRef<HTMLInputElement | null>(null);
  const taglineRef = useRef<HTMLInputElement | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null);
  const builtByRef = useRef<HTMLInputElement | null>(null);
  const confirmedRef = useRef<HTMLInputElement | null>(null);

  const refFor = (n: FieldName): HTMLElement | null => {
    switch (n) {
      case "name": return nameRef.current;
      case "url": return urlRef.current;
      case "tagline": return taglineRef.current;
      case "description": return descriptionRef.current;
      case "builtBy": return builtByRef.current;
      case "confirmed": return confirmedRef.current;
    }
  };

  const focusField = (n: FieldName) => {
    const el = refFor(n);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => {
      if (typeof (el as HTMLInputElement).focus === "function") {
        (el as HTMLInputElement).focus({ preventScroll: true });
      }
    }, 250);
  };

  const focusSubmitError = () => {
    const el = submitErrorRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError("");
    if (file.size > 2 * 1024 * 1024) {
      setImageError("Image must be under 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImagePreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "Required";
    if (!url.trim()) e.url = "Required";
    else if (!/^https?:\/\/.+/.test(url.trim())) e.url = "Must be a full URL starting with https://";
    if (!tagline.trim()) e.tagline = "Required";
    if (!description.trim()) e.description = "Required";
    if (!builtBy.trim()) e.builtBy = "Required";
    if (!confirmed) e.confirmed = "Please confirm your product meets all four requirements";
    return e;
  };

  const firstInvalidField = (errs: Record<string, string>): FieldName | null => {
    for (const f of FIELD_ORDER) {
      if (errs[f]) return f;
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      const first = firstInvalidField(errs);
      if (first) focusField(first);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/submit-showcase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url, tagline, description, builtBy }),
      });
      if (!res.ok) {
        let serverField: string | undefined;
        let serverMessage = "Something went wrong. Please try again.";
        try {
          const body = (await res.json()) as { error?: string; field?: string };
          if (body?.error) serverMessage = body.error;
          if (body?.field) serverField = body.field;
        } catch {
          // non-JSON body — fall through with generic message
        }
        if (serverField && (FIELD_ORDER as readonly string[]).includes(serverField)) {
          setErrors((p) => ({ ...p, [serverField as FieldName]: serverMessage }));
          focusField(serverField as FieldName);
        } else {
          setSubmitError(serverMessage);
          window.setTimeout(focusSubmitError, 0);
        }
        return;
      }
      setSubmitted(true);
    } catch {
      setSubmitError("Something went wrong. Please try again.");
      window.setTimeout(focusSubmitError, 0);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-[#FFFFFC] flex-1 flex flex-col items-center justify-center px-6 py-24 text-center">
        <CheckCircle2 className="w-14 h-14 text-[#00C49A] mb-6" />
        <h2 className="text-3xl font-bold text-[#156064] mb-3">Submission received</h2>
        <p className="text-[#000000]/50 max-w-md leading-relaxed mb-8">
          Thanks for submitting <strong className="text-[#000000]/70">{name}</strong>. We&apos;ll review it against our requirements and reach out if it&apos;s a good fit for the site.
        </p>
        <Link href="/" className="text-sm text-[#156064] hover:text-[#00C49A] transition-colors">
          ← Back to home
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FFFFFC] flex-1">

      {/* Form + Preview */}
      <section className="px-6 md:px-10 pt-10 pb-20">
        <div className="max-w-5xl mx-auto">
          <p className="text-[#000000]/50 text-sm leading-relaxed mb-10 max-w-xl">
            You figured out how to solve a real problem 💡 Pass it on so others can benefit from what you built 🙌 If your tool is <span className="text-[#156064] font-medium">free, browser-based, and needs no signup or download</span>, we&apos;d love to showcase it below!
          </p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="grid md:grid-cols-[1fr_300px] gap-12 items-start">

              {/* Left: form fields */}
              <div className="flex flex-col gap-6">

                <Field label="App name" counter={<Counter current={name.length} limit={LIMITS.name} />} error={errors.name}>
                  <input
                    ref={nameRef}
                    type="text"
                    value={name}
                    onChange={(e) => { setName(e.target.value.slice(0, LIMITS.name)); setErrors((p) => ({ ...p, name: "" })); }}
                    placeholder="e.g. Penny Pincher"
                    aria-invalid={Boolean(errors.name)}
                    className={fieldClass(Boolean(errors.name))}
                  />
                </Field>

                <Field label="Product URL" error={errors.url}>
                  <input
                    ref={urlRef}
                    type="url"
                    value={url}
                    onChange={(e) => { setUrl(e.target.value); setErrors((p) => ({ ...p, url: "" })); }}
                    placeholder="https://your-app.com"
                    aria-invalid={Boolean(errors.url)}
                    className={fieldClass(Boolean(errors.url))}
                  />
                </Field>

                <Field label="Tagline" counter={<Counter current={tagline.length} limit={LIMITS.tagline} />} error={errors.tagline}>
                  <input
                    ref={taglineRef}
                    type="text"
                    value={tagline}
                    onChange={(e) => { setTagline(e.target.value.slice(0, LIMITS.tagline)); setErrors((p) => ({ ...p, tagline: "" })); }}
                    placeholder="One punchy line describing what it does"
                    aria-invalid={Boolean(errors.tagline)}
                    className={fieldClass(Boolean(errors.tagline))}
                  />
                </Field>

                <Field label="Description" counter={<Counter current={description.length} limit={LIMITS.description} />} error={errors.description}>
                  <textarea
                    ref={descriptionRef}
                    value={description}
                    onChange={(e) => { setDescription(e.target.value.slice(0, LIMITS.description)); setErrors((p) => ({ ...p, description: "" })); }}
                    placeholder="What does it do? What problem does it solve? Who is it for?"
                    rows={4}
                    aria-invalid={Boolean(errors.description)}
                    className={`${fieldClass(Boolean(errors.description))} resize-none`}
                  />
                </Field>

                <Field label="Built by" counter={<Counter current={builtBy.length} limit={LIMITS.builtBy} />} error={errors.builtBy}>
                  <input
                    ref={builtByRef}
                    type="text"
                    value={builtBy}
                    onChange={(e) => { setBuiltBy(e.target.value.slice(0, LIMITS.builtBy)); setErrors((p) => ({ ...p, builtBy: "" })); }}
                    placeholder="Your name or handle"
                    aria-invalid={Boolean(errors.builtBy)}
                    className={fieldClass(Boolean(errors.builtBy))}
                  />
                </Field>

                {/* Screenshot upload */}
                <Field label="Screenshot" hint="optional">
                  <label className="block border-2 border-dashed border-[#156064]/20 hover:border-[#00C49A]/50 transition-colors cursor-pointer group">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={handleImage}
                    />
                    {imagePreview ? (
                      <img src={imagePreview} alt="Screenshot preview" className="w-full h-40 object-cover object-top" />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2 py-10 text-black/30 group-hover:text-[#00C49A] transition-colors">
                        <Upload className="w-5 h-5" />
                        <span className="text-sm">Click to upload</span>
                      </div>
                    )}
                  </label>
                  <div className="text-xs text-black/30 leading-relaxed">
                    PNG, JPG or WebP · Max 2MB · Recommended <strong className="text-black/40">1200×900px (4:3 landscape)</strong> · Capture the most useful view of your app — dashboard or main feature, not a landing page
                  </div>
                  {imageError && <p className="text-xs text-red-500">{imageError}</p>}
                  {imagePreview && (
                    <button type="button" onClick={removeImage} className="text-xs text-black/30 hover:text-red-400 transition-colors text-left w-fit">
                      Remove image
                    </button>
                  )}
                </Field>

                {/* Confirmation */}
                <div className="flex flex-col gap-1.5 pt-2">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      ref={confirmedRef}
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => { setConfirmed(e.target.checked); setErrors((p) => ({ ...p, confirmed: "" })); }}
                      aria-invalid={Boolean(errors.confirmed)}
                      className="mt-0.5 w-4 h-4 accent-[#00C49A] flex-shrink-0"
                    />
                    <span className="text-sm text-black/55 leading-relaxed">
                      I confirm this product is completely free, works in the browser with no downloads, requires no account, and has no freemium or hidden payment flows.
                    </span>
                  </label>
                  {errors.confirmed && <p className="text-xs text-red-500 ml-7">{errors.confirmed}</p>}
                </div>

                {submitError && (
                  <p ref={submitErrorRef} role="alert" className="text-sm text-red-500">{submitError}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#156064] text-[#FFFFFC] px-8 py-4 text-sm font-semibold tracking-wide hover:bg-[#00C49A] transition-colors disabled:opacity-50 disabled:cursor-not-allowed w-full md:w-auto"
                >
                  {submitting ? "Submitting…" : "Submit for Review"}
                </button>

              </div>

              {/* Right: live preview card */}
              <div className="flex flex-col gap-3 md:sticky md:top-24">
                <p className="text-xs tracking-[0.2em] text-[#156064] uppercase font-semibold">
                  Live preview
                </p>
                <div className="bg-[#156064] shadow-lg">
                  <div className="h-44 bg-[#00C49A] p-3">
                    <div className="w-full h-full overflow-hidden">
                      {imagePreview ? (
                        <img src={imagePreview} alt="" className="w-full h-full object-cover object-top" />
                      ) : (
                        <div className="w-full h-full bg-[#156064]/20 flex items-center justify-center">
                          <span className="text-[#156064]/35 text-xs tracking-wide text-center px-4">
                            Screenshot will appear here
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="mb-4">
                      <span className="text-[10px] tracking-[0.2em] bg-[#F8E16C]/50 text-black px-2.5 py-1 font-bold uppercase">
                        Pending review
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-[#FFFFFC] mb-1 min-h-[1.75rem]">
                      {name || <span className="text-[#FFFFFC]/20 font-normal">App name</span>}
                    </h2>
                    <p className="text-[10px] tracking-[0.12em] text-[#00C49A] uppercase mb-3 min-h-[1rem]">
                      {tagline || <span className="text-[#00C49A]/25">Tagline</span>}
                    </p>
                    <p className="text-xs text-[#FFFFFC]/45 leading-relaxed min-h-[2.5rem]">
                      {description || <span className="text-[#FFFFFC]/15">Description</span>}
                    </p>
                    {builtBy && (
                      <p className="text-[10px] text-[#FFFFFC]/25 mt-4 pt-3 border-t border-[#FFFFFC]/10">
                        Built by {builtBy}
                      </p>
                    )}
                  </div>
                </div>
                <p className="text-xs text-black/25 leading-relaxed">
                  This is how your product will appear on the site once approved.
                </p>
              </div>

            </div>
          </form>
        </div>
      </section>

    </div>
  );
}
