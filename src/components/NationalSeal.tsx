import { PresidentialSeal } from "./PresidentialSeal";
import { UKCrest } from "./UKCrest";

// Renders the correct national emblem for the campaign's country.
export const NationalSeal = ({ country, className }: { country?: string | null; className?: string }) => {
  if (country === "UK") return <UKCrest className={className} />;
  return <PresidentialSeal className={className} />;
};
