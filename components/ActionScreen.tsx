"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import QRCode from "qrcode";
import {
  Download,
  Mail,
  Printer,
  Check,
  ArrowRight,
  X,
  RotateCcw,
  Loader2,
  AlertCircle,
  QrCode,
  Share2,
  Copy,
} from "lucide-react";

interface ActionScreenProps {
  compositeDataUrl: string;
  templateName: string;
  templateId: string;
  caption: string;
  onRestart: () => void;
}

type EmailStatus = "idle" | "sending" | "success" | "error";
type ShareStatus = "idle" | "generating" | "ready" | "error";

export default function ActionScreen({
  compositeDataUrl,
  onRestart,
}: ActionScreenProps) {
  const [emailMode, setEmailMode] = useState(false);
  const [email, setEmail] = useState("");
  const [emailStatus, setEmailStatus] = useState<EmailStatus>("idle");
  const [emailError, setEmailError] = useState("");
  const [printTriggered, setPrintTriggered] = useState(false);

  // QR Share state
  const [shareStatus, setShareStatus] = useState<ShareStatus>("idle");
  const [shareUrl, setShareUrl] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [shareError, setShareError] = useState("");
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const qrTimerRef = useRef<number>(30 * 60); // 30 min countdown
  const [timeLeft, setTimeLeft] = useState("");

  // Generate QR code from URL
  const generateQR = useCallback(async (url: string) => {
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 280,
        margin: 2,
        color: { dark: "#1a1a1a", light: "#ffffff" },
        errorCorrectionLevel: "M",
      });
      setQrDataUrl(dataUrl);
    } catch (err) {
      console.error("QR generation error:", err);
    }
  }, []);

  // Start share flow
  const handleShare = async () => {
    if (shareStatus === "generating") return;

    setShareStatus("generating");
    setShareError("");

    try {
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageDataUrl: compositeDataUrl }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Gagal membuat link.");

      setShareUrl(result.shareUrl);
      setShareStatus("ready");
      setShowQr(true);
      qrTimerRef.current = result.expiresInMinutes * 60;

      await generateQR(result.shareUrl);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan.";
      setShareError(msg);
      setShareStatus("error");
      setTimeout(() => { setShareStatus("idle"); setShareError(""); }, 5000);
    }
  };

  // Countdown timer for QR
  useEffect(() => {
    if (shareStatus !== "ready") return;

    const interval = setInterval(() => {
      qrTimerRef.current -= 1;
      if (qrTimerRef.current <= 0) {
        setShareStatus("idle");
        setShowQr(false);
        clearInterval(interval);
        return;
      }
      const m = Math.floor(qrTimerRef.current / 60);
      const s = qrTimerRef.current % 60;
      setTimeLeft(`${m}:${s.toString().padStart(2, "0")}`);
    }, 1000);

    return () => clearInterval(interval);
  }, [shareStatus]);

  // Copy link
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Native share (mobile)
  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: "Foto dari PhotoBox",
        url: shareUrl,
      });
    } catch {
      // User cancelled
    }
  };

  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = compositeDataUrl;
    link.download = `photobox-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || emailStatus === "sending") return;

    setEmailStatus("sending");
    setEmailError("");

    try {
      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), imageDataUrl: compositeDataUrl }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Gagal mengirim email.");

      setEmailStatus("success");
      setTimeout(() => { setEmailStatus("idle"); setEmailMode(false); setEmail(""); }, 3000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Terjadi kesalahan.";
      setEmailError(message);
      setEmailStatus("error");
      setTimeout(() => { setEmailStatus("idle"); setEmailError(""); }, 5000);
    }
  };

  const handlePrint = () => {
    window.print();
    setPrintTriggered(true);
    setTimeout(() => setPrintTriggered(false), 2500);
  };

  const closeEmailForm = () => {
    setEmailMode(false);
    setEmail("");
    setEmailStatus("idle");
    setEmailError("");
  };

  return (
    <div className="mx-auto w-full max-w-md px-5 py-10">
      {/* Header */}
      <div className="mb-8 text-center">
        <h2 className="text-xl font-extrabold text-gray-800 sm:text-2xl">
          Yeay, foto kamu jadi!
        </h2>
        <p className="mt-1 text-sm text-gray-400">
          Simpan atau bagikan foto kamu.
        </p>
      </div>

      {/* Preview */}
      <div className="mx-auto mb-8 w-full max-w-xs overflow-hidden rounded-2xl border-2 border-pink-100 bg-white shadow-lg print:border-0 print:shadow-none print:max-w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={compositeDataUrl} alt="Hasil foto" className="w-full h-auto" />
      </div>

      {/* QR Code Card (shown after share) */}
      {showQr && qrDataUrl && (
        <div className="mb-6 mx-auto w-full max-w-xs rounded-2xl border-2 border-purple-100 bg-white p-5 shadow-lg animate-in fade-in slide-in-from-top-2 duration-300 print:hidden">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <QrCode className="size-4 text-purple-500" />
              <span className="text-xs font-bold text-gray-700">Scan untuk download</span>
            </div>
            <button
              onClick={() => setShowQr(false)}
              className="text-gray-300 hover:text-gray-500"
            >
              <X className="size-3.5" />
            </button>
          </div>

          {/* QR Image */}
          <div className="flex justify-center mb-3">
            <div className="rounded-xl border-2 border-gray-100 bg-white p-3 shadow-inner">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt="QR Code" className="size-[200px]" />
            </div>
          </div>

          {/* URL + Copy */}
          <div className="flex items-center gap-1.5 rounded-lg bg-gray-50 p-2">
            <span className="flex-1 truncate text-[10px] font-medium text-gray-400">
              {shareUrl}
            </span>
            <button
              onClick={handleCopyLink}
              className={cn(
                "flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold transition-all",
                copied
                  ? "bg-emerald-100 text-emerald-600"
                  : "bg-white text-gray-500 hover:text-purple-500 shadow-sm"
              )}
            >
              {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>

          {/* Share button (mobile) + Timer */}
          <div className="mt-3 flex items-center justify-between">
            {"share" in navigator && (
              <button
                onClick={handleNativeShare}
                className="flex items-center gap-1 text-[10px] font-semibold text-purple-500 hover:text-purple-600"
              >
                <Share2 className="size-3" />
                Bagikan link
              </button>
            )}
            <span className="text-[10px] text-gray-300 ml-auto">
              Berlaku {timeLeft}
            </span>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-2.5 print:hidden">
        {/* Download
        <Button
          id="btn-download"
          onClick={handleDownload}
          size="lg"
          className="w-full gap-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-500 py-6 text-sm font-bold text-white shadow-md hover:shadow-lg hover:from-pink-400 hover:to-purple-400 transition-all hover:scale-[1.01]"
        >
          <Download className="size-[18px]" />
          Download Foto
        </Button> */}

        {/* QR Share */}
        <Button
          id="btn-share-qr"
          onClick={handleShare}
          disabled={shareStatus === "generating"}
          variant="outline"
          size="lg"
          className={cn(
            "w-full gap-2.5 rounded-xl border-2 border-purple-100 bg-white py-6 text-sm font-semibold text-gray-500 shadow-sm transition-all",
            shareStatus === "ready"
              ? "border-purple-200 text-purple-500"
              : "hover:border-purple-200 hover:bg-purple-50/50 hover:text-purple-500"
          )}
        >
          {shareStatus === "generating" ? (
            <Loader2 className="size-[18px] animate-spin" />
          ) : (
            <QrCode className="size-[18px]" />
          )}
          {shareStatus === "generating"
            ? "Membuat QR..."
            : shareStatus === "ready"
            ? "QR Sudah Dibuat"
            : "Bagikan via QR"}
        </Button>

        {shareStatus === "error" && shareError && (
          <div className="flex items-start gap-1.5 px-2">
            <AlertCircle className="size-3.5 text-red-400 mt-0.5 flex-shrink-0" />
            <span className="text-[11px] font-semibold text-red-400">{shareError}</span>
          </div>
        )}

        {/* Email */}
        {!emailMode ? (
          <Button
            id="btn-email"
            onClick={() => setEmailMode(true)}
            variant="outline"
            size="lg"
            className="w-full gap-2.5 rounded-xl border-2 border-pink-100 bg-white py-6 text-sm font-semibold text-gray-500 shadow-sm hover:border-pink-200 hover:bg-pink-50/50 hover:text-pink-500"
          >
            <Mail className="size-[18px]" />
            Kirim ke Email
          </Button>
        ) : (
          <form
            onSubmit={handleEmailSubmit}
            className="flex flex-col gap-2.5 rounded-xl border-2 border-pink-100 bg-white p-4 shadow-sm animate-in fade-in slide-in-from-top-1 duration-200"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-gray-400">Kirim ke email</span>
              <button
                type="button"
                onClick={closeEmailForm}
                disabled={emailStatus === "sending"}
                className="text-gray-300 hover:text-pink-400 disabled:opacity-30"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="flex gap-2">
              <Input
                id="email-input"
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                required
                disabled={emailStatus === "sending"}
                className="flex-1 h-10 rounded-lg border-2 border-pink-100 bg-white text-sm font-medium text-gray-700 placeholder:text-gray-300 focus-visible:border-pink-300 focus-visible:ring-pink-200 disabled:opacity-50"
              />
              <Button
                id="btn-send-email"
                type="submit"
                disabled={emailStatus === "sending" || emailStatus === "success"}
                size="lg"
                className={cn(
                  "rounded-lg px-4 h-10 font-bold transition-all",
                  emailStatus === "success"
                    ? "bg-emerald-500 hover:bg-emerald-500 text-white"
                    : "bg-pink-500 hover:bg-pink-400 text-white"
                )}
              >
                {emailStatus === "sending" ? <Loader2 className="size-4 animate-spin" /> : emailStatus === "success" ? <Check className="size-4" /> : <ArrowRight className="size-4" />}
              </Button>
            </div>
            {emailStatus === "sending" && <span className="text-[11px] font-semibold text-pink-400">Mengirim...</span>}
            {emailStatus === "success" && <span className="text-[11px] font-semibold text-emerald-500">Email berhasil dikirim!</span>}
            {emailStatus === "error" && (
              <div className="flex items-start gap-1.5">
                <AlertCircle className="size-3.5 text-red-400 mt-0.5 flex-shrink-0" />
                <span className="text-[11px] font-semibold text-red-400">{emailError}</span>
              </div>
            )}
          </form>
        )}

        {/* Print */}
        <Button
          id="btn-print"
          onClick={handlePrint}
          variant="outline"
          size="lg"
          className={cn(
            "w-full gap-2.5 rounded-xl border-2 border-pink-100 bg-white py-6 text-sm font-semibold text-gray-500 shadow-sm hover:border-pink-200 hover:bg-pink-50/50 hover:text-pink-500",
            printTriggered && "border-emerald-200 text-emerald-500"
          )}
        >
          <Printer className="size-[18px]" />
          {printTriggered ? "Membuka dialog..." : "Print Foto"}
        </Button>

        <div className="my-1 border-t border-pink-100" />

        <button
          id="btn-restart"
          onClick={onRestart}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-semibold text-gray-300 hover:text-pink-400 transition-colors"
        >
          <RotateCcw className="size-3.5" />
          Mulai dari awal
        </button>
      </div>
    </div>
  );
}
