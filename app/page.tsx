import Atlas from "./Atlas";
import { seeds } from "./records";

export default function Home() {
  return <Atlas entries={seeds} />;
}
