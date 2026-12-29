import {useState} from "react";
import {Check, Copy, ExternalLink} from "lucide-react";
import {GITHUB_ISSUES_URL, GITHUB_REPO_URL} from "./config";
import {type Draft, type Entry, type Group, groups, topics, types, priorities, priorityLabel, empty} from "./model";
import {RecordBody} from "./Reading";

const MAX_ISSUE_URL_LENGTH = 7000;

function isValidHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function cleanDraft(draft: Draft): Draft {
  return {
    ...draft,
    title: draft.title.trim(),
    indexTerm: draft.indexTerm?.trim() || "",
    statement: draft.statement.trim(),
    definition: draft.definition.trim(),
    by: draft.by.trim(),
    paper: draft.paper.trim(),
    authors: draft.authors.trim(),
    locator: draft.locator.trim(),
    url: draft.url.trim(),
    fulltext: draft.fulltext.trim(),
    history: draft.history.trim(),
    note: draft.note.trim(),
  };
}

function formatIssueMarkdown(draft: Draft, previous?: Entry): string {
  const targetFile = draft.group === "F" ? "app/f.json" : "app/tv.json";
  const recordId = previous?.id ?? `${draft.group}-XXX`;
  const jsonRecord = {
    id: recordId,
    topic: draft.topic,
    title: draft.title,
    statement: draft.statement,
    definition: draft.definition,
    by: draft.by,
    paper: draft.paper,
    authors: draft.authors,
    published: draft.published,
    url: draft.url,
    fulltext: draft.fulltext,
    year: draft.year,
    kind: draft.kind,
    priority: draft.priority,
    history: draft.history,
    locator: draft.locator,
    note: draft.note,
    group: draft.group,
    revision: previous ? `${previous.revision}-revised` : "submitted",
  };

  const lines = [
    "### Submission summary",
    "",
    `- **Type**: ${previous ? `Revision of \`${previous.id}\`` : "New property"}`,
    `- **Group**: \`${draft.group}\``,
    `- **Topic**: ${draft.topic}`,
    `- **Property**: ${draft.title}`,
    ...(draft.indexTerm ? [`- **A–Z index term**: ${draft.indexTerm}`] : []),
    `- **Proof credited to**: ${draft.by} (${draft.year}, ${draft.kind})`,
    `- **Priority evidence**: ${priorityLabel(draft.priority)}`,
    `- **Source paper**: ${draft.paper}`,
    `- **Source authors**: ${draft.authors} (${draft.published})`,
    `- **Theorem locator**: ${draft.locator}`,
    `- **Source URL**: ${draft.url}`,
    ...(draft.fulltext ? [`- **Supporting text URL**: ${draft.fulltext}`] : []),
    ...(draft.history ? [`- **Historical evidence URL**: ${draft.history}`] : []),
    "",
    "### Precise statement",
    "",
    draft.statement,
    "",
    "### Definitions",
    "",
    draft.definition,
  ];

  if (draft.note) {
    lines.push("", "### History, attribution and revisions", "", draft.note);
  }

  lines.push(
    "",
    "<details>",
    `<summary>Structured JSON for maintainers (<code>${targetFile}</code>)</summary>`,
    "",
    "```json",
    JSON.stringify(jsonRecord, null, 2),
    "```",
    ...(draft.indexTerm
      ? [
          "",
          `Index term entry for \`app/terms.json\`:`,
          "```json",
          `"${recordId}": ${JSON.stringify(draft.indexTerm)}`,
          "```",
        ]
      : []),
    "",
    "</details>",
  );

  return lines.join("\n");
}

function buildIssueUrl(title: string, labels: string[], body: string): string {
  const params = new URLSearchParams({
    title,
    labels: labels.join(","),
    body,
  });
  return `${GITHUB_REPO_URL}/issues/new?${params.toString()}`;
}

export function Submission({
  group,
  previous,
  onNotify,
  onWarn,
}: {
  group: Group;
  previous?: Entry;
  onNotify: (message: string) => void;
  onWarn: (message: string) => void;
}) {
  const [draft, set] = useState<Draft>(() => (previous ? {...previous} : {...empty, group}));
  const [preview, show] = useState(false);
  const [copied, setCopied] = useState(false);

  function setValue(name: keyof Draft, v: string) {
    set(prev => ({...prev, [name]: name === "year" || name === "published" ? Number(v) : v}));
  }

  function validate(cleaned: Draft): string | null {
    if (!isValidHttpsUrl(cleaned.url)) {
      return "Source URL must be a valid https:// link.";
    }
    if (cleaned.fulltext && !isValidHttpsUrl(cleaned.fulltext)) {
      return "Supporting text URL must be a valid https:// link.";
    }
    if (cleaned.history && !isValidHttpsUrl(cleaned.history)) {
      return "Historical evidence URL must be a valid https:// link.";
    }
    return null;
  }

  function field(
    name: keyof Draft,
    label: string,
    max: number,
    placeholder = "",
    rows = 0,
    type = "text",
    optional = false,
  ) {
    const attrs = {
      value: draft[name] || "",
      maxLength: max,
      required: !optional,
      placeholder,
      name,
      onChange: (e: {target: {value: string}}) => setValue(name, e.target.value),
    };
    return (
      <label>
        {label}
        {optional ? " (optional)" : ""}
        {rows ? (
          <textarea {...attrs} rows={rows} />
        ) : (
          <input
            {...attrs}
            type={type}
            min={type === "number" ? 1900 : undefined}
            max={type === "number" ? new Date().getFullYear() + 1 : undefined}
          />
        )}
      </label>
    );
  }

  function select(name: "group" | "topic" | "kind" | "priority", label: string, options: readonly string[]) {
    return (
      <label>
        {label}
        <select
          disabled={!!previous && name === "group"}
          name={name}
          value={draft[name]}
          onChange={e => setValue(name, e.target.value)}
        >
          {options.map(g => (
            <option key={g} value={g}>
              {name === "priority" ? priorityLabel(g as Draft["priority"]) : g}
            </option>
          ))}
        </select>
      </label>
    );
  }

  async function handleCopy() {
    const cleaned = cleanDraft(draft);
    const markdown = formatIssueMarkdown(cleaned, previous);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      onWarn("");
      onNotify("Formatted submission copied to clipboard.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onWarn("Could not copy automatically. Please submit directly via GitHub.");
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = cleanDraft(draft);
    const error = validate(cleaned);
    if (error) {
      onWarn(error);
      return;
    }

    onWarn("");
    const title = previous
      ? `[Revision][${previous.id}] ${cleaned.title}`
      : `[New][${cleaned.group}] ${cleaned.title}`;
    const labels = [previous ? "revision" : "submission", cleaned.group];
    const body = formatIssueMarkdown(cleaned, previous);
    const fullUrl = buildIssueUrl(title, labels, body);

    if (fullUrl.length <= MAX_ISSUE_URL_LENGTH) {
      window.open(fullUrl, "_blank", "noopener,noreferrer");
      onNotify("Opened a pre-filled GitHub issue in a new tab.");
      return;
    }

    let copiedBody = false;
    try {
      await navigator.clipboard.writeText(body);
      copiedBody = true;
    } catch {
      copiedBody = false;
    }

    const fallbackUrl = buildIssueUrl(
      title,
      labels,
      "<!-- Paste the copied Markdown from Thompson Atlas here. -->",
    );
    window.open(fallbackUrl, "_blank", "noopener,noreferrer");
    onNotify(
      copiedBody
        ? "This draft is long, so the formatted body was copied to your clipboard. Paste it into the GitHub issue."
        : "This draft exceeds GitHub’s URL limit. Click “Copy Markdown” and paste it into the opened GitHub issue.",
    );
  }

  return (
    <>
      <form className="compose" onSubmit={handleSubmit}>
        <p className="muted">
          {previous
            ? `Edit record ${previous.id} and document what changed. `
            : "Submit one result at a time. "}
          Write in English and enclose inline LaTeX in single dollar signs. Submissions open as public{" "}
          <a href={GITHUB_ISSUES_URL} target="_blank" rel="noopener noreferrer">
            GitHub Issues
          </a>{" "}
          for discussion and review.
        </p>
        <div className="pair">
          {select("group", "Group", groups)}
          {select("topic", "Topic", topics)}
        </div>
        {field("title", "Property", 130, "State the result in one sentence")}
        {field("indexTerm", "A–Z index term", 110, "Short English phrase, e.g. Soficity", 0, "text", true)}
        {field("statement", "Precise statement", 3000, "Include all hypotheses, quantifiers and conclusions", 4)}
        {field("definition", "Definitions", 1800, "Define the terms and notation used above", 3)}
        <h3>Attribution</h3>
        {field("by", "Proof credited to", 230, "e.g. Brown & Geoghegan")}
        <div className="pair">
          {field("year", "Earliest year", 4, "", 0, "number")}
          {select("kind", "Date refers to", types)}
        </div>
        {select("priority", "Priority evidence", priorities)}
        <h3>Source</h3>
        {field("paper", "Original paper or manuscript title", 400)}
        {field("authors", "Source authors", 350)}
        <div className="pair">
          {field("published", "Edition year", 4, "", 0, "number")}
          {field("locator", "Theorem number and page", 270, "e.g. Theorem 4.1, p. 228")}
        </div>
        {field("url", "Source URL", 1100, "https://doi.org/…", 0, "url")}
        {field("fulltext", "Supporting text URL", 1100, "https://arxiv.org/…", 0, "url", true)}
        {field("history", "Historical evidence URL", 1100, "https://…", 0, "url", true)}
        {field(
          "note",
          "History, attribution and revisions",
          1500,
          "Distinguish earlier manuscripts, public announcements, preprints and journal publication. This note will be public.",
          3,
          "text",
          true,
        )}
        <div className="bottomline">
          <div className="line">
            <button type="button" className="secondary" onClick={() => show(!preview)}>
              {preview ? "Hide preview" : "Preview"}
            </button>
            <button type="button" className="secondary" onClick={handleCopy}>
              {copied ? <Check /> : <Copy />}
              {copied ? "Copied" : "Copy Markdown"}
            </button>
          </div>
          <button className="primary" type="submit">
            <ExternalLink />
            Open GitHub Issue
          </button>
        </div>
      </form>
      {preview && (
        <div className="preview">
          <RecordBody e={draft} />
        </div>
      )}
    </>
  );
}
