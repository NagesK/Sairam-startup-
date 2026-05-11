"use client";

import { useState } from "react";

type Props = {
  startupId: string;
};

export function DocumentUpload({ startupId }: Props) {
  const [message, setMessage] = useState("");

  async function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const signRes = await fetch("/api/files/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        startupId,
        docType: "OTHER",
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
      }),
    });

    if (!signRes.ok) {
      setMessage("Unable to sign upload request");
      return;
    }

    const signData = await signRes.json();

    const uploadRes = await fetch(signData.signedUrl, {
      method: "PUT",
      headers: {
        "Content-Type": file.type,
      },
      body: file,
    });

    if (!uploadRes.ok) {
      setMessage("Upload failed");
      return;
    }

    const saveRes = await fetch("/api/files", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        startupId,
        docType: "OTHER",
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
        path: signData.path,
      }),
    });

    setMessage(saveRes.ok ? "Uploaded successfully" : "File metadata save failed");
  }

  return (
    <div className="rounded-lg border bg-white p-4">
      <h3 className="mb-2 text-sm font-semibold">Upload Document</h3>
      <input type="file" onChange={onFileChange} accept=".pdf,.png,.jpg,.jpeg" />
      {message ? <p className="mt-2 text-sm text-slate-600">{message}</p> : null}
    </div>
  );
}
