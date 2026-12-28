import { readView } from "./repository";
import Atlas from "./Atlas";
import { chatGPTSignInPath } from "./chatgpt-auth";
export const dynamic="force-dynamic";

export default async function Home(){
  return <Atlas initial={await readView()} login={chatGPTSignInPath("/#submit")} />;
}
