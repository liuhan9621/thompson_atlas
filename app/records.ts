import type { Entry } from "./model";
import F from "./f.json";
import TV from "./tv.json";
import terms from "./terms.json";
const indexTerms:Record<string,string>=terms;
export const seeds: Entry[]=([...F,...TV] as Entry[]).map(e=>({...e,indexTerm:indexTerms[e.id]}));
