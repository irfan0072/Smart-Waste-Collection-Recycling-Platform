export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-display text-3xl font-bold text-[#15221b]">Terms & Conditions</h1>
      <p className="text-sm leading-relaxed text-[#58695f]">
        Estimated fees shown during pickup request submission are calculated from estimated weights
        and snapshotted category rates. Final collection fees are calculated automatically after an
        assigned Operator weighs the collected materials.
      </p>
      <p className="text-sm leading-relaxed text-[#58695f]">
        Customers may cancel pickup requests while their status is REQUESTED, APPROVED, or
        SCHEDULED. Once collection starts, cancellation is no longer available.
      </p>
    </div>
  );
}
