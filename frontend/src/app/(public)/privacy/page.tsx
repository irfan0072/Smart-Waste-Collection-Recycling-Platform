export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-display text-3xl font-bold text-[#15221b]">Privacy Policy</h1>
      <p className="text-sm leading-relaxed text-[#58695f]">
        EcoLoop stores only the information required to schedule, fulfill, verify, and report your
        waste collection and recycling requests. Passwords are hashed securely, payments are
        verified server-side through Stripe, and uploaded waste/proof images are validated before
        storage.
      </p>
      <p className="text-sm leading-relaxed text-[#58695f]">
        We never sell your personal contact details to third parties. For questions, reach out at{' '}
        <strong>hello@ecoloop.demo</strong>.
      </p>
    </div>
  );
}
