// Locked official portraits for preset US presidents (Wikimedia Commons, public domain).
const FILES: Record<string, string> = {
  washington: "Gilbert_Stuart_Williamstown_Portrait_of_George_Washington.jpg",
  lincoln: "Abraham_Lincoln_O-77_matte_collodion_print.jpg",
  tr: "President_Roosevelt_-_Pach_Bros.jpg",
  wilson: "President_Woodrow_Wilson_portrait_December_2_1912.jpg",
  fdr: "FDR_1944_Color_Portrait.jpg",
  truman: "TRUMAN_58-766-06_(cropped).jpg",
  eisenhower: "Dwight_D._Eisenhower,_official_photo_portrait,_May_29,_1959.jpg",
  jfk: "John_F._Kennedy,_White_House_color_photo_portrait.jpg",
  lbj: "37_Lyndon_Johnson_3x4.jpg",
  nixon: "Richard_Nixon_presidential_portrait_(1).jpg",
  carter: "JimmyCarterPortrait2.jpg",
  reagan: "Official_Portrait_of_President_Reagan_1981.jpg",
  bush: "George_H._W._Bush_presidential_portrait_(cropped).jpg",
  clinton: "Bill_Clinton.jpg",
  bush_01: "George-W-Bush.jpeg",
  obama: "President_Barack_Obama.jpg",
  trump: "Donald_Trump_official_portrait.jpg",
  biden: "Joe_Biden_presidential_portrait.jpg",
  trump_24: "TrumpPortrait.jpg",
  kanye: "Kanye_West_at_the_2009_Tribeca_Film_Festival_(crop_2).jpg",
};

const PRESET_TO_FILE: Record<string, string> = {
  washington_89: "washington", lincoln_61: "lincoln", tr_01: "tr", wilson_17: "wilson",
  fdr_33: "fdr", fdr_45: "fdr", truman_47: "truman", eisenhower_53: "eisenhower", jfk_61: "jfk",
  lbj_64: "lbj", nixon_69: "nixon", carter_77: "carter", reagan_81: "reagan", bush_89: "bush",
  clinton_93: "clinton", bush_01: "bush_01", obama_09: "obama", trump_17: "trump",
  biden_21: "biden", trump_24: "trump_24", kanye_20: "kanye",
};

export const PORTRAIT_FILES = FILES;

export function presetPortraitUrl(presetKey?: string | null): string | null {
  const f = presetKey ? FILES[PRESET_TO_FILE[presetKey]] : undefined;
  return f ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=400` : null;
}
