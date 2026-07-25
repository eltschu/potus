import { LegalLayout, LegalSection } from "@/components/legal/LegalLayout";

const sections: LegalSection[] = [
  { id: "collect", title: "What We Collect", body: (
    <>
      <ul>
        <li><b>Account data:</b> email address, hashed password, and access-code redemption record.</li>
        <li><b>Gameplay data:</b> your campaigns, cabinet, decisions, chat history with in-game characters, and settings.</li>
        <li><b>Billing data:</b> if you subscribe, our payment processor collects payment information. We only receive a subscription status and identifier.</li>
        <li><b>Technical data:</b> minimal server logs (timestamps, error traces) needed to operate the Service.</li>
      </ul>
      <p>We do not collect real names, addresses, phone numbers, or precise location data. We do not sell personal data to anyone. Ever.</p>
    </>
  )},
  { id: "use", title: "How We Use It", body: (
    <ul>
      <li>To create your account, authenticate you, and keep your saves.</li>
      <li>To generate AI responses in-character within your gameplay session.</li>
      <li>To process subscriptions and prevent fraud/abuse.</li>
      <li>To fix bugs, improve gameplay balance, and secure the Service.</li>
    </ul>
  )},
  { id: "ai", title: "AI Processing", body: (
    <p>Gameplay prompts and relevant campaign context are sent to third-party AI providers to generate responses. Prompts may include the fictional dialogue you write, your campaign state, and system instructions. We minimise what is sent. Providers are contractually restricted from using this data to train their public models where such an option is available.</p>
  )},
  { id: "sharing", title: "Sharing", body: (
    <>
      <p>We share data only with:</p>
      <ul>
        <li>Our infrastructure providers (hosting, database, auth).</li>
        <li>Our AI providers, to generate in-game responses.</li>
        <li>Our payment processor, to bill subscriptions.</li>
        <li>Authorities, when required by valid legal process.</li>
      </ul>
    </>
  )},
  { id: "cookies", title: "Cookies & Local Storage", body: (
    <p>We use essential cookies and local storage to keep you signed in and to remember your UI preferences (e.g. selected campaign, theme). We do not run advertising trackers.</p>
  )},
  { id: "retention", title: "Retention", body: (
    <p>We keep account and gameplay data as long as your account is active. If you delete your account, we delete or irreversibly anonymise your personal data within 30 days, except where retention is required by law or for fraud prevention.</p>
  )},
  { id: "rights", title: "Your Rights", body: (
    <p>Depending on where you live, you may have the right to access, correct, export, or delete your personal data, and to object to or restrict certain processing. To exercise any of these rights, email <a href="mailto:privacy@potus.lovable.app">privacy@potus.lovable.app</a>. EU/UK residents have the right to lodge a complaint with their local supervisory authority.</p>
  )},
  { id: "children", title: "Children", body: (
    <p>The Service is not directed to children under 13 (or the applicable digital-consent age). We do not knowingly collect data from them. If you believe a child has provided us data, contact us and we will delete it.</p>
  )},
  { id: "security", title: "Security", body: (
    <p>We use industry-standard measures — encrypted transport, hashed passwords, access controls, and row-level security on our database — to protect your data. No system is perfectly secure; we cannot guarantee absolute security.</p>
  )},
  { id: "transfers", title: "International Transfers", body: (
    <p>Your data may be processed in countries other than where you live, including the United States. We rely on appropriate safeguards (such as standard contractual clauses) where required.</p>
  )},
  { id: "changes", title: "Changes", body: (
    <p>We will update this policy as the Service evolves. Material changes will be surfaced in-app or by email.</p>
  )},
  { id: "contact", title: "Contact", body: (
    <p>Questions? <a href="mailto:privacy@potus.lovable.app">privacy@potus.lovable.app</a>.</p>
  )},
];

export default function Privacy() {
  return (
    <LegalLayout
      eyebrow="Legal — The Oval Office"
      title="Privacy Policy"
      intro={
        <p>
          This Privacy Policy explains what information we collect when you use The Oval Office (the "Service"), how
          we use it, and the choices you have. We keep the data footprint small on purpose.
        </p>
      }
      sections={sections}
      companionLabel="Terms of Service"
      companionTo="/terms"
    />
  );
}
