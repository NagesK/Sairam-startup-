type DocumentType =
  | "INCORPORATION_CERTIFICATE"
  | "MOU_AGREEMENT"
  | "ITR"
  | "DPIIT"
  | "LOI"
  | "ROC"
  | "COMPANY_PAN"
  | "COMPANY_AADHAR"
  | "GST_CERTIFICATE"
  | "SANCTION_ORDER"
  | "INVESTMENT_PROOF"
  | "GST_PROOF"
  | "PATENTS_PROOF"
  | "COPYRIGHTS_PROOF"
  | "TRADEMARK_PROOF"
  | "OTHER";

type Props = {
  startup: {
    incubateeName: string;
    sector: string | null;
    contactName: string | null;
    contactEmail: string | null;
    isOperational: boolean;
    founderType: string | null;
    documents: Array<{ id: string; docType: DocumentType; fileName: string }>;
  };
};

export function StartupDetail({ startup }: Props) {
  return (
    <div className="space-y-6">
      <section className="rounded-lg border bg-white p-4">
        <h2 className="mb-3 text-base font-semibold">Identity</h2>
        <p>Name: {startup.incubateeName}</p>
        <p>Sector: {startup.sector ?? "-"}</p>
        <p>Founder Type: {startup.founderType ?? "-"}</p>
      </section>

      <section className="rounded-lg border bg-white p-4">
        <h2 className="mb-3 text-base font-semibold">Contact</h2>
        <p>Contact: {startup.contactName ?? "-"}</p>
        <p>Email: {startup.contactEmail ?? "-"}</p>
        <p>Operational: {startup.isOperational ? "Yes" : "No"}</p>
      </section>

      <section className="rounded-lg border bg-white p-4">
        <h2 className="mb-3 text-base font-semibold">Documents</h2>
        <ul className="list-disc pl-6">
          {startup.documents.length === 0 ? <li>No documents uploaded yet.</li> : null}
          {startup.documents.map((doc) => (
            <li key={doc.id}>
              {doc.docType}: {doc.fileName}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
