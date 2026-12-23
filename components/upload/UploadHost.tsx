"use client";
import { useEffect } from "react";
import { Loader2, AlertTriangle } from "lucide-react";
import { useUploadQueue, isActive } from "@/store/upload-queue";
import { BulkUploadModal } from "./BulkUploadModal";
import { ReviewDialog } from "./ReviewDialog";

/** Mounted once for logged-in users: the upload panel plus a pill that shows background progress. */
export function UploadHost() {
  const { jobs, panelOpen, openPanel, openReview, reviewIds } = useUploadQueue();
  const working = jobs.filter((j) => isActive(j.status) || j.status === "queued").length;
  const review = jobs.filter((j) => j.status === "review").length;
  const failed = jobs.filter((j) => j.status === "failed").length;
  const finished = jobs.filter((j) => j.status === "done" || j.status === "review").length;

  // Closing the tab mid-upload would silently lose the rest of the queue.
  useEffect(() => {
    if (working === 0) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [working]);

  const showPill = !panelOpen && reviewIds === null && (working > 0 || review > 0 || failed > 0);

  return (
    <>
      <BulkUploadModal />
      <ReviewDialog />
      {showPill && (
        <button
          type="button"
          onClick={() => (working === 0 && review > 0 ? openReview() : openPanel())}
          className="fixed left-4 bottom-20 md:bottom-6 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold shadow-lg border bg-white"
          style={{ borderColor: "var(--primary)", color: "var(--primary-dark)" }}
        >
          {working > 0 ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertTriangle className="w-4 h-4" />}
          {working > 0
            ? `Adding ${finished + 1} of ${jobs.length}…`
            : review > 0
              ? `${review} piece${review === 1 ? "" : "s"} need a quick look`
              : `${failed} upload${failed === 1 ? "" : "s"} failed — tap to retry`}
        </button>
      )}
    </>
  );
}
