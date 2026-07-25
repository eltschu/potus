import { Link } from "react-router-dom";
import { LegalLayout, LegalSection } from "@/components/legal/LegalLayout";

const sections: LegalSection[] = [
  { id: "nature", title: "Nature of the Service", body: (
    <p>The Oval Office is a fictional, AI-driven political simulation intended for entertainment and satire. All characters, dialogue, events, and outcomes are fictionalised portrayals or era-accurate archetypes generated for gameplay. Nothing in the Service is a factual statement about any real person, government, or institution.</p>
  )},
  { id: "eligibility", title: "Eligibility", body: (
    <p>You must be at least 13 years old (or the minimum digital-consent age in your jurisdiction) to use the Service. Certain themes may be more appropriate for older users. Ultimate features that unlock mature content require you to be 18+.</p>
  )},
  { id: "accounts", title: "Accounts & Access Codes", body: (
    <p>Accounts are gated behind one-time access codes issued by administrators. You are responsible for keeping your credentials secure and for all activity on your account. Do not share access codes or accounts. We may revoke access at any time for abuse, fraud, or violation of these Terms.</p>
  )},
  { id: "use", title: "Acceptable Use", body: (
    <ul>
      <li>No unlawful, harassing, defamatory, or hateful use of the Service.</li>
      <li>No attempts to extract, harm, or manipulate the AI to produce content targeting real individuals with harassment, threats, or unlawful defamation.</li>
      <li>No scraping, reverse-engineering, or automated access outside published interfaces.</li>
      <li>No circumventing paid or gated features.</li>
    </ul>
  )},
  { id: "ai", title: "AI Content Disclaimer", body: (
    <p>The Service uses large language models to generate dialogue and events. AI output can be inaccurate, offensive, or nonsensical. Do not rely on it for factual, legal, medical, financial, or political guidance. Names of real public figures are used as historical or satirical archetypes; any resemblance to their actual statements or actions is fictional.</p>
  )},
  { id: "paid", title: "Paid Tiers", body: (
    <p>Premium and Ultimate subscriptions unlock additional features. Subscriptions renew until cancelled and are billed through our third-party payment processor. Refunds are handled per the processor's policy and applicable consumer law. We may change pricing with prior notice.</p>
  )},
  { id: "content", title: "User Content", body: (
    <p>You retain ownership of any custom text, party names, avatars, or banners you create. You grant us a non-exclusive, worldwide, royalty-free licence to store and display that content solely to operate the Service. Do not upload content you do not have the right to use.</p>
  )},
  { id: "ip", title: "Intellectual Property", body: (
    <p>The Service, its code, design, branding, and non-user content are owned by us or our licensors. You may not copy, modify, or redistribute them without permission.</p>
  )},
  { id: "termination", title: "Termination", body: (
    <p>You may delete your account at any time. We may suspend or terminate access for violations of these Terms, at our discretion, with or without notice. Sections that by their nature should survive (IP, disclaimers, liability) will survive termination.</p>
  )},
  { id: "disclaimers", title: "Disclaimers", body: (
    <p>The Service is provided "as is" and "as available" without warranties of any kind, express or implied, to the maximum extent permitted by law.</p>
  )},
  { id: "liability", title: "Limitation of Liability", body: (
    <p>To the maximum extent permitted by law, we are not liable for any indirect, incidental, special, consequential, or punitive damages, or loss of profits, revenue, data, or goodwill arising from your use of the Service. Our total liability is limited to the amount you paid us in the 12 months preceding the claim, or USD 50, whichever is greater.</p>
  )},
  { id: "changes", title: "Changes to the Terms", body: (
    <p>We may update these Terms from time to time. Material changes will be surfaced in-app or by email. Continued use of the Service after changes constitutes acceptance.</p>
  )},
  { id: "contact", title: "Contact", body: (
    <p>Questions about these Terms? Contact us at <a href="mailto:legal@potus.lovable.app">legal@potus.lovable.app</a>.</p>
  )},
];

export default function Terms() {
  return (
    <LegalLayout
      eyebrow="Legal — The Oval Office"
      title="Terms of Service"
      intro={
        <p>
          Welcome to The Oval Office (the "Service"). These Terms of Service ("Terms") govern your access to and use of
          the Service. By creating an account or using the Service you agree to these Terms. If you do not agree, do
          not use the Service.
        </p>
      }
      sections={sections}
      companionLabel="Privacy Policy"
      companionTo="/privacy"
    />
  );
}
