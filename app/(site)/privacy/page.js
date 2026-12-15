export const metadata = { title: "Privacy" };

// DRAFT. Have a lawyer check this against the Nigeria Data Protection Act 2023 before launch.
export default function PrivacyPage() {
  return (
    <div className="wrap page-top">
      <article className="prose">
        <h1>Privacy</h1>
        <p className="muted">Last updated: [DATE]. Perennis Fons Holdings Limited is responsible for the personal data described here.</p>
        <h2>What we collect</h2>
        <ul>
          <li>Your name, email address and, if you give it, your phone number.</li>
          <li>Your payments: plan, amount, the USDT transaction ID or the name on the paying account, and any receipt you upload.</li>
          <li>Basic security records, such as failed login attempts and the network address they came from.</li>
        </ul>
        <h2>Why we use it</h2>
        <ul>
          <li>To run your account and give you access to the picks you paid for.</li>
          <li>To check payments and keep a record of them.</li>
          <li>To protect accounts from break-in attempts.</li>
          <li>To email you about your account and payments. We don&apos;t send marketing without asking.</li>
        </ul>
        <h2>Who we share it with</h2>
        <p>Only the services that run the site: Supabase (database and sign-in), Railway (hosting) and Resend (account emails). We don&apos;t sell your data.</p>
        <h2>How long we keep it</h2>
        <p>Account details while your account is open. Payment records for [PERIOD], for accounting. Receipts you upload for [PERIOD].</p>
        <h2>Your rights</h2>
        <p>You can ask to see, correct or delete your data, or object to how we use it. Message us on Telegram. If you are unhappy with our answer you can complain to the Nigeria Data Protection Commission.</p>
        <h2>Cookies</h2>
        <p>We use only the cookies needed to keep you logged in. No advertising or tracking cookies.</p>
      </article>
    </div>
  );
}
