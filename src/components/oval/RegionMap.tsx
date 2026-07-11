import { USStateMap } from "./USStateMap";
import { UKRegionMap } from "./UKRegionMap";

interface Props {
  country?: string | null;
  stateApproval: Record<string, number>;
  fallbackApproval?: number;
  onSelect?: (code: string, name: string, value: number) => void;
}

export const RegionMap = ({ country, ...rest }: Props) => {
  if (country === "UK") return <UKRegionMap {...rest} />;
  return <USStateMap {...rest} />;
};
