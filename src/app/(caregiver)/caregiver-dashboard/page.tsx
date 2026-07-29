import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { getLinkedPatients } from "@/lib/caregiver/queries";
import { CaregiverNav } from "@/components/CaregiverNav";
import { ConnectPatientForm } from "@/components/caregiver/ConnectPatientForm";
import Link from "next/link";
import { AlertTriangle, ChevronRight } from "lucide-react";

export default async function CaregiverDashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  if (session.user.role !== "CAREGIVER") redirect("/dashboard");

  const caregiverId = session.user.id as string;
  const patients = await getLinkedPatients(caregiverId);

  return (
    <div className="min-h-screen bg-gray-50">
      <CaregiverNav />

      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="mb-6 text-3xl font-bold">Your patients</h1>

        {patients.length === 0 ? (
          <div className="mb-8 rounded-2xl border-2 border-dashed border-gray-300 p-8 text-center">
            <p className="text-xl text-gray-700">No patients connected yet.</p>
            <p className="mt-2 text-base text-gray-500">Use the form below to connect to someone you care for.</p>
          </div>
        ) : (
          <ul className="mb-8 flex flex-col gap-3">
            {patients.map((p) => (
              <li key={p.patientId}>
                <Link
                  href={`/caregiver-dashboard/${p.patientId}`}
                  className="flex items-center justify-between rounded-2xl border-2 border-gray-200 bg-white p-5 hover:border-blue-300"
                >
                  <div>
                    <p className="text-xl font-semibold">{p.displayName}</p>
                    <p className="text-base text-gray-500">
                      {p.lastReadingAt
                        ? `Last update ${new Date(p.lastReadingAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
                        : "No updates yet"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {p.unacknowledgedAlertCount > 0 && (
                      <span className="flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-sm font-semibold text-red-800">
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        {p.unacknowledgedAlertCount} alert{p.unacknowledgedAlertCount > 1 ? "s" : ""}
                      </span>
                    )}
                    <ChevronRight className="h-6 w-6 text-gray-400" aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <ConnectPatientForm />
      </main>
    </div>
  );
}
