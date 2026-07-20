import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PresidentialSeal } from "@/components/PresidentialSeal";

export default function Terms() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="presidential-bg border-b border-accent/30">
        <div className="max-w-4xl mx-auto px-6 py-6 flex items-center gap-3">
          <Link to="/" className="text-primary-foreground/70 hover:text-primary-foreground"><ArrowLeft className="w-5 h-5" /></Link>
          <PresidentialSeal className="w-9 h-9" />
          <div>
            <h1 className="serif text-2xl font-bold text-primary-foreground">Terms of Service</h1>
            <p className="text-xs text-primary-foreground/60">Last updated: {new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}</p>
          </div>
        </div>
      </header>

      <article className="max-w-3xl mx-auto px-6 py-12 space-y-8 leading-relaxed prose prose-neutral">
        <section>
          <p className="text-muted-foreground">
            Welcome to The Oval Office (the "Service"). These Terms of Service ("Terms") govern your access to and use of the Service. By creating an account or using the Service you agree to these Terms. If you do not agree, do not use the Service.
          </p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">1. Nature of the Service</h2>
          <p>The Oval Office is a fictional, AI-driven political simulation intended for entertainment and satire. All characters, dialogue, events, and outcomes are fictionalised portrayals or era-accurate archetypes generated for gameplay. Nothing in the Service is a factual statement about any real person, government, or institution.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">2. Eligibility</h2>
          <p>You must be at least 13 years old (or the minimum digital-consent age in your jurisdiction) to use the Service. Certain themes may be more appropriate for older users. Ultimate features that unlock mature content require you to be 18+.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">3. Accounts & Access Codes</h2>
          <p>Accounts are gated behind one-time access codes issued by administrators. You are responsible for keeping your credentials secure and for all activity on your account. Do not share access codes or accounts. We may revoke access at any time for abuse, fraud, or violation of these Terms.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">4. Acceptable Use</h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>No unlawful, harassing, defamatory, or hateful use of the Service.</li>
            <li>No attempts to extract, harm, or manipulate the AI to produce content targeting real individuals with harassment, threats, or unlawful defamation.</li>
            <li>No scraping, reverse-engineering, or automated access outside published interfaces.</li>
            <li>No circumventing paid or gated features.</li>
          </ul>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">5. AI Content Disclaimer</h2>
          <p>The Service uses large language models to generate dialogue and events. AI output can be inaccurate, offensive, or nonsensical. Do not rely on it for factual, legal, medical, financial, or political guidance. Names of real public figures are used as historical or satirical archetypes; any resemblance to their actual statements or actions is fictional.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">6. Paid Tiers</h2>
          <p>Premium and Ultimate subscriptions unlock additional features. Subscriptions renew until cancelled and are billed through our third-party payment processor. Refunds are handled per the processor's policy and applicable consumer law. We may change pricing with prior notice.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">7. User Content</h2>
          <p>You retain ownership of any custom text, party names, avatars, or banners you create. You grant us a non-exclusive, worldwide, royalty-free licence to store and display that content solely to operate the Service. Do not upload content you do not have the right to use.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">8. Intellectual Property</h2>
          <p>The Service, its code, design, branding, and non-user content are owned by us or our licensors. You may not copy, modify, or redistribute them without permission.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">9. Termination</h2>
          <p>You may delete your account at any time. We may suspend or terminate access for violations of these Terms, at our discretion, with or without notice. Sections that by their nature should survive (IP, disclaimers, liability) will survive termination.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">10. Disclaimers</h2>
          <p>The Service is provided "as is" and "as available" without warranties of any kind, express or implied, to the maximum extent permitted by law.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">11. Limitation of Liability</h2>
          <p>To the maximum extent permitted by law, we are not liable for any indirect, incidental, special, consequential, or punitive damages, or loss of profits, revenue, data, or goodwill arising from your use of the Service. Our total liability is limited to the amount you paid us in the 12 months preceding the claim, or USD 50, whichever is greater.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">12. Changes to the Terms</h2>
          <p>We may update these Terms from time to time. Material changes will be surfaced in-app or by email. Continued use of the Service after changes constitutes acceptance.</p>
        </section>

        <section>
          <h2 className="serif text-2xl font-bold mb-2">13. Contact</h2>
          <p>Questions about these Terms? Contact us at <a className="underline" href="mailto:legal@potus.lovable.app">legal@potus.lovable.app</a>.</p>
        </section>

        <div className="pt-8 border-t text-sm text-muted-foreground">
          See also our <Link to="/privacy" className="underline">Privacy Policy</Link>.
        </div>
      </article>
    </main>
  );
}
