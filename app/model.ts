export const groups = ["F", "T", "V"] as const;
export type Group = typeof groups[number];
export const topics = ["Structure","Presentations","Geometry","Cohomology","Actions","Dynamics","Analysis","Amenability","Algorithms","Growth","Subgroups","Generation","Orderings","Automorphisms","Probability","Finiteness","Representations","Approximations","Other"] as const;
export const types = ["Paper","Manuscript","Preprint","Later proof","Announcement"] as const;
export const priorities=["Attributed","Source located","Unresolved"] as const;
export const priorityLabel=(v:typeof priorities[number])=>v==="Unresolved"?"Priority unclear":v;
export const evidence:Record<typeof priorities[number],string>={
  "Attributed":"The cited text explicitly credits the result or documents its discovery.",
  "Source located":"This is the earliest proof located in this search. An earlier proof may exist.",
  "Unresolved":"The original date, author or text remains uncertain. See the historical note."
};
export type Topic = typeof topics[number];
export type Kind = typeof types[number];
export type Source = { paper: string; authors: string; published: number; url: string };
export type Draft = Source & {
  group: Group; topic: Topic; title: string; indexTerm?: string; statement: string; definition: string;
  by: string; year: number; kind: Kind; locator: string; fulltext: string; note: string;
  priority: typeof priorities[number]; history: string;
};
export type Entry = Draft & { id: string; revision: string };
export function propertyTerm(e:Draft){
  const term=e.indexTerm?.trim();
  if(term)return term;
  const title=e.title.trim().replace(/^\$?[FTV]\$? (?:is|has|admits) +/i,"").replace(/^(?:an?|the) +/i,"");
  return title.charAt(0).toUpperCase()+title.slice(1) || e.title;
}
export type Proposal = {
  id: string; entry: string; base: string; payload: Draft; submitted: number;
  status: "pending"|"approved"|"returned"; reason: string | null; decision: number | null;
};
export type Account = {
  signed: boolean; owner: boolean; editor: boolean;
  mine: Proposal[]; queue: Proposal[]; editors: string[];
};
export type View = {account: Account; entries: Entry[]};
export const guest: Account = {signed:false,owner:false,editor:false,mine:[],queue:[],editors:[]};
export const groupInfo = {
  F: {
    label: "Unit interval", space: "[0, 1]",
    text: "F consists of all orientation-preserving piecewise linear homeomorphisms of the closed unit interval with finitely many breakpoints, all dyadic, and all slopes integral powers of 2. The operation is composition.",
    example: "The graph passes through (0, 0), (1/2, 1/4), (3/4, 1/2) and (1, 1). Its successive slopes are 1/2, 1 and 2. It represents a standard generator of F."
  },
  T: {
    label: "Circle", space: "S¹",
    text: "Write the circle as ℝ/ℤ. T consists of orientation-preserving piecewise linear homeomorphisms with finitely many dyadic breakpoints and slopes in the integral powers of 2, carrying the set of dyadic points onto itself.",
    example: "Rotation by one quarter of a turn belongs to T and has order four. The stabilizer of 0 is isomorphic to F."
  },
  V: {
    label: "Cantor set", space: "{0, 1}ℕ",
    text: "View Cantor space as the set of infinite binary sequences. Take two finite prefix codes whose cylinders each partition the space. Replace one set of prefixes according to a bijection onto the other, preserving the entire remaining tail. All such homeomorphisms form V.",
    example: "Exchanging 0w with 1w gives an involution. Each leaf of the tree represents a cylinder of sequences with a common prefix."
  }
};
export const baseText = "A dyadic rational has the form m/2ⁿ with m an integer and n a nonnegative integer. In the tree-pair model, F preserves the linear order of leaves, T preserves their cyclic order and V permits any permutation.";
export const empty: Draft = {group:"F",topic:"Structure",title:"",statement:"",definition:"",by:"",year:new Date().getFullYear(),kind:"Paper",paper:"",authors:"",published:new Date().getFullYear(),url:"",locator:"",fulltext:"",note:"",history:"",priority:"Source located"};


export const cfpPDF="https://www.imo.universite-paris-saclay.fr/~emmanuel.breuillard/Cannon.pdf";
export const paperKey = (e: Source) => e.paper.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g,"");
