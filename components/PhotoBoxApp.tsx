"use client";

import React, { useState, useCallback } from "react";
import { AppStep, PhotoTemplate, CapturedPhoto } from "@/lib/types";
import { TEMPLATES } from "@/lib/templates";
import TemplateSelector from "@/components/TemplateSelector";
import CameraCapture from "@/components/CameraCapture";
import PhotoPreview from "@/components/PhotoPreview";
import ActionScreen from "@/components/ActionScreen";

export default function PhotoBoxApp() {
  const [step, setStep] = useState<AppStep>("select");
  const [selectedTemplate, setSelectedTemplate] =
    useState<PhotoTemplate | null>(null);
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>([]);
  const [compositeDataUrl, setCompositeDataUrl] = useState<string | null>(null);
  const [compositeCaption, setCompositeCaption] = useState("");

  const handleTemplateSelect = useCallback((template: PhotoTemplate) => {
    setSelectedTemplate(template);
    setCapturedPhotos([]);
    setCompositeDataUrl(null);
    setCompositeCaption("");
    setStep("capture");
  }, []);

  const handleCaptureComplete = useCallback((photos: CapturedPhoto[]) => {
    setCapturedPhotos(photos);
    setStep("preview");
  }, []);

  const handlePreviewContinue = useCallback(
    (dataUrl: string, _templateName: string, caption: string) => {
      setCompositeDataUrl(dataUrl);
      setCompositeCaption(caption);
      setStep("action");
    },
    []
  );

  const handleRetake = useCallback(() => {
    setCapturedPhotos([]);
    setStep("capture");
  }, []);

  const handleBackToTemplates = useCallback(() => {
    setSelectedTemplate(null);
    setCapturedPhotos([]);
    setCompositeDataUrl(null);
    setStep("select");
  }, []);

  const handleRestart = useCallback(() => {
    setSelectedTemplate(null);
    setCapturedPhotos([]);
    setCompositeDataUrl(null);
    setCompositeCaption("");
    setStep("select");
  }, []);

  const stepIndex =
    step === "select" ? 0 : step === "capture" ? 1 : step === "preview" ? 2 : 3;

  const steps = ["Pilih", "Foto", "Edit", "Simpan"];

  return (
    <main className="min-h-screen">
      {/* Top bar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-pink-100/60 print:hidden">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-3">
          <span className="text-base font-bold text-pink-500 tracking-tight">
            PhotoBox
          </span>

          {/* Steps */}
          <div className="flex items-center gap-1">
            {steps.map((label, i) => (
              <React.Fragment key={label}>
                {i > 0 && (
                  <svg
                    className="size-3 text-pink-200 mx-0.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path strokeLinecap="round" d="M9 5l7 7-7 7" />
                  </svg>
                )}
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-full transition-all ${
                    i === stepIndex
                      ? "bg-pink-100 text-pink-600"
                      : i < stepIndex
                      ? "text-pink-400"
                      : "text-pink-200"
                  }`}
                >
                  {label}
                </span>
              </React.Fragment>
            ))}
          </div>

          {/* Spacer for balance */}
          <div className="w-[60px]" />
        </div>

        {/* Progress */}
        <div className="h-[3px] bg-pink-50">
          <div
            className="h-full rounded-r-full bg-gradient-to-r from-pink-400 to-purple-400 transition-all duration-500"
            style={{ width: `${((stepIndex + 1) / 4) * 100}%` }}
          />
        </div>
      </nav>

      {step === "select" && (
        <TemplateSelector
          templates={TEMPLATES}
          onSelect={handleTemplateSelect}
        />
      )}

      {step === "capture" && selectedTemplate && (
        <CameraCapture
          template={selectedTemplate}
          onComplete={handleCaptureComplete}
          onBack={handleBackToTemplates}
        />
      )}

      {step === "preview" && selectedTemplate && capturedPhotos.length > 0 && (
        <PhotoPreview
          template={selectedTemplate}
          photos={capturedPhotos}
          onContinue={handlePreviewContinue}
          onBack={handleRetake}
        />
      )}

      {step === "action" && compositeDataUrl && selectedTemplate && (
        <ActionScreen
          compositeDataUrl={compositeDataUrl}
          templateName={selectedTemplate.name}
          templateId={selectedTemplate.id}
          caption={compositeCaption}
          onRestart={handleRestart}
        />
      )}
    </main>
  );
}
