import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PresidentialSeal } from "@/components/PresidentialSeal";

export default function Privacy() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="presidential-bg border-b border-accent/30">
        <div className="max-w-4xl mx-auto px-6 py-6 flex items-center gap-3">
          <Link to="/" className="text-primary-foreground/70 hover:text-primary-foreground"><ArrowLeft className="w-5 h-5" /></Link>
          <PresidentialSeal className="w-9 h-9" />
          <div>
            <h1 className="serif text-2xl font-bold text-primary-foreground">Privacy Policy</h1>
            <p className="text-xs text-primary-foreground/60">Last updated: {new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}</p>
          </div>
        </div>
      </header>

      <article className="max-w-3xl mx-auto px-6 py-12 space-y-8 leading-relaxed prose prose-neutral">
        <section>
          <p className="text-muted-foreground">
            This Privacy Policy explains what information we collect when you use The Oval Office (the "Service"), how we use it, and the choices you have. We keep the data footprint small on purpose.
          </p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">1. What We Collect</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li><b>Account data:</b> email address, hashed password, and access-code redemption record.</li>
            <li><b>Gameplay data:</b> your campaigns, cabinet, decisions, chat history with in-game characters, and settings.</li>
            <li><b>Billing data:</b> if you subscribe, our payment processor collects payment information. We only receive a subscription status and identifier.</li>
            <li><b>Technical data:</b> minimal server logs (timestamps, error traces) needed to operate the Service.</li>
          </ul>
          <p className="mt-2">We do not collect real names, addresses, phone numbers, or precise location data. We do not sell personal data to anyone. Ever.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">2. How We Use It</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>To create your account, authenticate you, and keep your saves.</li>
            <li>To generate AI responses in-character within your gameplay session.</li>
            <li>To process subscriptions and prevent fraud/abuse.</li>
            <li>To fix bugs, improve gameplay balance, and secure the Service.</li>
          </ul>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">3. AI Processing</h2>
          <p>Gameplay prompts and relevant campaign context are sent to third-party AI providers to generate responses. Prompts may include the fictional dialogue you write, your campaign state, and system instructions. We minimise what is sent. Providers are contractually restricted from using this data to train their public models where such an option is available.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">4. Sharing</h2>
          <p>We share data only with:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>Our infrastructure providers (hosting, database, auth).</li>
            <li>Our AI providers, to generate in-game responses.</li>
            <li>Our payment processor, to bill subscriptions.</li>
            <li>Authorities, when required by valid legal process.</li>
          </ul>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">5. Cookies & Local Storage</h2>
          <p>We use essential cookies and local storage to keep you signed in and to remember your UI preferences (e.g. selected campaign, theme). We do not run advertising trackers.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">6. Retention</h2>
          <p>We keep account and gameplay data as long as your account is active. If you delete your account, we delete or irreversibly anonymise your personal data within 30 days, except where retention is required by law or for fraud prevention.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">7. Your Rights</h2>
          <p>Depending on where you live, you may have the right to access, correct, export, or delete your personal data, and to object to or restrict certain processing. To exercise any of these rights, email <a className="underline" href="mailto:privacy@potus.lovable.app">privacy@potus.lovable.app</a>. EU/UK residents have the right to lodge a complaint with their local supervisory authority.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">8. Children</h2>
          <p>The Service is not directed to children under 13 (or the applicable digital-consent age). We do not knowingly collect data from them. If you believe a child has provided us data, contact us and we will delete it.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">9. Security</h2>
          <p>We use industry-standard measures — encrypted transport, hashed passwords, access controls, and row-level security on our database — to protect your data. No system is perfectly secure; we cannot guarantee absolute security.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">10. International Transfers</h2>
          <p>Your data may be processed in countries other than where you live, including the United States. We rely on appropriate safeguards (such as standard contractual clauses) where required.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">11. Changes</h2>
          <p>We will update this policy as the Service evolves. Material changes will be surfaced in-app or by email.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">12. Contact</h2>
          <p>Questions? <a className="underline" href="mailto:privacy@potus.lovable.app">privacy@potus.lovable.app</a>.</p>
        </section>

        <div className="pt-8 border-t text-sm text-muted-foreground">
          See also our <Link to="/terms" className="underline">Terms of Service</Link>.
        </div>
      </article>
    </main>
  );
}
